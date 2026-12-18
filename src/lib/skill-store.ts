import fs from "node:fs/promises";
import path from "node:path";
import { SEED_SKILLS } from "./seed-skills";
import {
  parseSkillMarkdown,
  PublishSkillInputSchema,
  SLUG_REGEX,
  type SkillCategory,
  type SkillRecord,
} from "./skill-schema";

const DEFAULT_STORE_PATH = path.join(
  process.env.DATA_DIR || path.join(process.cwd(), "data"),
  "skills.json",
);

export async function ensureStoreFile(
  storePath: string = DEFAULT_STORE_PATH,
): Promise<SkillRecord[]> {
  try {
    const raw = await fs.readFile(storePath, "utf8");
    const parsed = JSON.parse(raw) as SkillRecord[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Seed initial catalog when file does not exist or is unreadable.
  }

  await fs.mkdir(path.dirname(storePath), { recursive: true });
  const tempPath = `${storePath}.tmp-${process.pid}-${Date.now()}`;
  await fs.writeFile(tempPath, JSON.stringify(SEED_SKILLS, null, 2), "utf8");
  await fs.rename(tempPath, storePath);
  return [...SEED_SKILLS];
}

export async function listSkills(
  options?: {
    query?: string;
    category?: SkillCategory | "all";
    storePath?: string;
  },
): Promise<SkillRecord[]> {
  const all = await ensureStoreFile(options?.storePath);
  const q = options?.query?.trim().toLowerCase() ?? "";
  const cat = options?.category ?? "all";

  return all
    .filter((skill) => {
      if (cat !== "all" && skill.category !== cat) return false;
      if (!q) return true;
      const haystack = [
        skill.name,
        skill.tagline,
        skill.description,
        skill.author,
        ...skill.tags,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    })
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return b.installs - a.installs;
    });
}

export async function getSkillBySlug(
  slug: string,
  storePath: string = DEFAULT_STORE_PATH,
): Promise<SkillRecord | null> {
  if (!SLUG_REGEX.test(slug)) return null;
  const all = await ensureStoreFile(storePath);
  return all.find((item) => item.slug === slug) ?? null;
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

  const all = await ensureStoreFile(storePath);
  const slug = parsedMd.data.name;
  const existingIdx = all.findIndex((item) => item.slug === slug);

  if (
    existingIdx >= 0 &&
    all[existingIdx].ownerId &&
    ownerId &&
    all[existingIdx].ownerId !== ownerId
  ) {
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
    ownerId: ownerId ?? (existingIdx >= 0 ? all[existingIdx].ownerId : undefined),
    sourceRepo: validated.data.sourceRepo || "community/published",
    verified: parsedMd.data.qualityScore >= 85,
    featured: existingIdx >= 0 ? all[existingIdx].featured : false,
    installs: existingIdx >= 0 ? all[existingIdx].installs : 1,
    tags: Array.from(new Set(validated.data.tags.map((t) => t.toLowerCase()))),
    markdown: validated.data.markdown.trim() + "\n",
    qualityScore: parsedMd.data.qualityScore,
    auditNotes: parsedMd.data.auditNotes,
    updatedAt: new Date().toISOString(),
  };

  const next =
    existingIdx >= 0
      ? all.map((item, idx) => (idx === existingIdx ? record : item))
      : [record, ...all];

  await fs.mkdir(path.dirname(storePath), { recursive: true });
  const tempPath = `${storePath}.tmp-${process.pid}-${Date.now()}`;
  await fs.writeFile(tempPath, JSON.stringify(next, null, 2), "utf8");
  await fs.rename(tempPath, storePath);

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
  const all = await ensureStoreFile(storePath);
  const target = all.find((item) => item.slug === slug);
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
  const next = all.filter((item) => item.slug !== slug);
  const tempPath = `${storePath}.tmp-${process.pid}-${Date.now()}`;
  await fs.writeFile(tempPath, JSON.stringify(next, null, 2), "utf8");
  await fs.rename(tempPath, storePath);
  return { ok: true };
}

export async function incrementSkillInstalls(
  slug: string,
  storePath: string = DEFAULT_STORE_PATH,
): Promise<SkillRecord | null> {
  if (!SLUG_REGEX.test(slug)) return null;
  const all = await ensureStoreFile(storePath);
  const idx = all.findIndex((item) => item.slug === slug);
  if (idx < 0) return null;

  const updated: SkillRecord = {
    ...all[idx],
    installs: all[idx].installs + 1,
  };
  const next = all.map((item, i) => (i === idx ? updated : item));
  const tempPath = `${storePath}.tmp-${process.pid}-${Date.now()}`;
  await fs.writeFile(tempPath, JSON.stringify(next, null, 2), "utf8");
  await fs.rename(tempPath, storePath);
  return updated;
}
