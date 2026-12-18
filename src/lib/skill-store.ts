import fs from "node:fs/promises";
import path from "node:path";
import { getAllCatalogSkills } from "./catalog";
import {
  filterAndSortSkills,
  paginateSkills,
  type CatalogPageResult,
  type CatalogQueryOptions,
} from "./catalog-query";
import { SEED_SKILLS } from "./seed-skills";
import {
  parseSkillMarkdown,
  PublishSkillInputSchema,
  SLUG_REGEX,
  withCounts,
  type SkillCategory,
  type SkillRecord,
} from "./skill-schema";

const DEFAULT_STORE_PATH = path.join(
  process.env.DATA_DIR || path.join(process.cwd(), "data"),
  "skills.json",
);

function getInstallCountsPath(storePath: string): string {
  return path.join(path.dirname(storePath), "install-counts.json");
}

let cachedCatalogMap: Map<string, SkillRecord> | null = null;
let cachedCatalogList: SkillRecord[] | null = null;

function getCatalogBase(): { list: SkillRecord[]; map: Map<string, SkillRecord> } {
  if (!cachedCatalogList || !cachedCatalogMap) {
    cachedCatalogList = getAllCatalogSkills();
    cachedCatalogMap = new Map(cachedCatalogList.map((s) => [s.slug, s]));
  }
  return { list: cachedCatalogList, map: cachedCatalogMap };
}

async function readInstallDeltas(storePath: string): Promise<Record<string, number>> {
  try {
    const raw = await fs.readFile(getInstallCountsPath(storePath), "utf8");
    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function getSaveCountsPath(storePath: string): string {
  return path.join(path.dirname(storePath), "save-counts.json");
}

async function readSaveDeltas(storePath: string): Promise<Record<string, number>> {
  try {
    const parsed = JSON.parse(await fs.readFile(getSaveCountsPath(storePath), "utf8"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export async function adjustSaveCount(
  slug: string,
  diff: number,
  storePath: string = DEFAULT_STORE_PATH,
): Promise<void> {
  if (!SLUG_REGEX.test(slug) || diff === 0) return;
  const deltas = await readSaveDeltas(storePath);
  deltas[slug] = (deltas[slug] ?? 0) + diff;
  await writeAtomic(getSaveCountsPath(storePath), JSON.stringify(deltas));
}

async function writeAtomic(filePath: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  await fs.writeFile(tempPath, content, "utf8");
  await fs.rename(tempPath, filePath);
}

async function readCustomSkills(storePath: string): Promise<SkillRecord[]> {
  try {
    const raw = await fs.readFile(storePath, "utf8");
    const parsed = JSON.parse(raw) as SkillRecord[];
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // No custom skills persisted yet.
  }
  return [];
}

export async function ensureStoreFile(
  storePath: string = DEFAULT_STORE_PATH,
): Promise<SkillRecord[]> {
  const { list: baseList } = getCatalogBase();
  const baseSource = storePath === DEFAULT_STORE_PATH ? baseList : SEED_SKILLS;

  const custom = await readCustomSkills(storePath);
  const deltas = await readInstallDeltas(storePath);
  const saveDeltas = await readSaveDeltas(storePath);

  const bySlug = new Map<string, SkillRecord>();
  for (const s of baseSource) {
    bySlug.set(s.slug, withCounts(s, deltas[s.slug] ?? 0, saveDeltas[s.slug] ?? 0));
  }
  for (const s of custom) {
    bySlug.set(s.slug, withCounts(s, deltas[s.slug] ?? 0, saveDeltas[s.slug] ?? 0));
  }

  return Array.from(bySlug.values());
}

export async function listSkills(
  options?: {
    query?: string;
    category?: SkillCategory | "all" | "saved";
    slugs?: string[];
    storePath?: string;
  },
): Promise<SkillRecord[]> {
  const all = await ensureStoreFile(options?.storePath);
  return filterAndSortSkills(all, {
    query: options?.query,
    category: options?.category,
    slugs: options?.slugs,
  });
}

export async function listSkillsPage(
  options?: CatalogQueryOptions & { storePath?: string },
): Promise<CatalogPageResult> {
  const all = await ensureStoreFile(options?.storePath);
  return paginateSkills(all, options);
}

export async function getSkillBySlug(
  slug: string,
  storePath: string = DEFAULT_STORE_PATH,
): Promise<SkillRecord | null> {
  if (!SLUG_REGEX.test(slug)) return null;
  const custom = await readCustomSkills(storePath);
  const customFound = custom.find((s) => s.slug === slug);
  const deltas = await readInstallDeltas(storePath);
  const delta = deltas[slug] ?? 0;
  const saveDelta = (await readSaveDeltas(storePath))[slug] ?? 0;
  if (customFound) return withCounts(customFound, delta, saveDelta);

  const baseSource =
    storePath === DEFAULT_STORE_PATH
      ? getCatalogBase().map.get(slug)
      : SEED_SKILLS.find((s) => s.slug === slug);
  if (!baseSource) return null;
  return withCounts(baseSource, delta, saveDelta);
}

export async function publishSkill(
  rawInput: unknown,
  storePath: string = DEFAULT_STORE_PATH,
  ownerId?: string,
): Promise<{ ok: true; skill: SkillRecord } | { ok: false; error: string }> {
  const validated = PublishSkillInputSchema.safeParse(rawInput);
  if (!validated.success) {
    const issue = validated.error.issues[0];
    return {
      ok: false,
      error: `${issue.path.join(".") || "input"}: ${issue.message}`,
    };
  }

  const parsedMd = parseSkillMarkdown(validated.data.markdown);
  if (!parsedMd.ok) {
    return { ok: false, error: parsedMd.error };
  }

  const slug = parsedMd.data.name;
  const custom = await readCustomSkills(storePath);
  const customIdx = custom.findIndex((item) => item.slug === slug);
  const existing = await getSkillBySlug(slug, storePath);

  if (existing?.ownerId && ownerId && existing.ownerId !== ownerId) {
    return {
      ok: false,
      error: "Forbidden: another account owns this skill slug",
    };
  }

  const record: SkillRecord = {
    slug,
    name: slug,
    description: parsedMd.data.description,
    tagline: validated.data.tagline,
    category: validated.data.category,
    author: validated.data.author,
    ownerId: ownerId ?? existing?.ownerId,
    sourceRepo: validated.data.sourceRepo || "community/published",
    verified: parsedMd.data.qualityScore >= 85,
    featured: existing ? existing.featured : false,
    installs: existing ? existing.installs : 1,
    tags: Array.from(new Set(validated.data.tags.map((t) => t.toLowerCase()))),
    markdown: validated.data.markdown.trim() + "\n",
    qualityScore: parsedMd.data.qualityScore,
    auditNotes: parsedMd.data.auditNotes,
    updatedAt: new Date().toISOString(),
  };

  const nextCustom =
    customIdx >= 0
      ? custom.map((item, idx) => (idx === customIdx ? record : item))
      : [record, ...custom];

  await writeAtomic(storePath, JSON.stringify(nextCustom, null, 2));
  return { ok: true, skill: record };
}

export async function deleteSkillByOwner(
  slug: string,
  ownerId: string,
  storePath: string = DEFAULT_STORE_PATH,
): Promise<{ ok: true } | { ok: false; status: 403 | 404; error: string }> {
  if (!SLUG_REGEX.test(slug)) {
    return { ok: false, status: 404, error: "Skill not found" };
  }
  const target = await getSkillBySlug(slug, storePath);
  if (!target) {
    return { ok: false, status: 404, error: "Skill not found" };
  }
  if (!target.ownerId || target.ownerId !== ownerId) {
    return {
      ok: false,
      status: 403,
      error: "Forbidden: only the skill owner can remove it",
    };
  }
  const custom = await readCustomSkills(storePath);
  const nextCustom = custom.filter((item) => item.slug !== slug);
  await writeAtomic(storePath, JSON.stringify(nextCustom, null, 2));
  return { ok: true };
}

export async function incrementSkillInstalls(
  slug: string,
  storePath: string = DEFAULT_STORE_PATH,
): Promise<SkillRecord | null> {
  if (!SLUG_REGEX.test(slug)) return null;
  const target = await getSkillBySlug(slug, storePath);
  if (!target) return null;

  const deltas = await readInstallDeltas(storePath);
  deltas[slug] = (deltas[slug] ?? 0) + 1;
  await writeAtomic(getInstallCountsPath(storePath), JSON.stringify(deltas));

  return {
    ...target,
    installs: target.installs + 1,
    installCount: (target.installCount ?? 0) + 1,
  };
}
