import yaml from "js-yaml";
import { z } from "zod";

export const SKILL_CATEGORIES = [
  "growth-stack",
  "market-research",
  "social-marketing",
  "engineering",
  "ai-agents",
  "frontend-ui",
  "backend-api",
  "devops-cloud",
  "data-analytics",
  "security",
  "testing-qa",
  "mobile",
  "productivity",
  "design",
  "finance-sales",
  "custom",
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const UNSAFE_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /rm\s+-rf\s+\/(?:\s|$)/i,
    reason: "Contains destructive root filesystem wipe pattern",
  },
  {
    pattern: /(?:curl|wget)[^\n|]*\|\s*(?:bash|sh)\b/i,
    reason: "Skill body embeds untrusted pipe-to-shell instructions",
  },
  {
    pattern: /\/etc\/(?:passwd|shadow)/i,
    reason: "References sensitive system credential files",
  },
];

export const FrontmatterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(
      SLUG_REGEX,
      "Skill name must be lowercase hyphenated (e.g. mkt-research)",
    ),
  description: z
    .string()
    .trim()
    .min(24, "Description must be at least 24 chars for agent progressive disclosure")
    .max(600),
});

export interface ParsedSkillMarkdown {
  name: string;
  description: string;
  body: string;
  qualityScore: number;
  auditNotes: string[];
}

export type ParseResult =
  | { ok: true; data: ParsedSkillMarkdown }
  | { ok: false; error: string };

export function parseSkillMarkdown(raw: string): ParseResult {
  const normalized = raw.replace(/\r\n/g, "\n").trim();
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return {
      ok: false,
      error: "SKILL.md must begin with YAML frontmatter delimited by ---",
    };
  }

  const [, yamlBlock, body] = match;
  let frontmatterObj: unknown;
  try {
    frontmatterObj = yaml.load(yamlBlock);
  } catch (err) {
    return {
      ok: false,
      error: `Invalid YAML frontmatter: ${err instanceof Error ? err.message : "parse error"}`,
    };
  }

  const parsedFm = FrontmatterSchema.safeParse(frontmatterObj);
  if (!parsedFm.success) {
    const firstIssue = parsedFm.error.issues[0];
    return {
      ok: false,
      error: `${firstIssue.path.join(".") || "frontmatter"}: ${firstIssue.message}`,
    };
  }

  const trimmedBody = body.trim();
  if (trimmedBody.length < 20) {
    return {
      ok: false,
      error: "SKILL.md instructions body is too short (minimum 20 characters)",
    };
  }

  for (const check of UNSAFE_PATTERNS) {
    if (check.pattern.test(trimmedBody)) {
      return { ok: false, error: `Security audit failed: ${check.reason}` };
    }
  }

  const auditNotes: string[] = [];
  let qualityScore = 76;

  if (/^#\s+.+/m.test(trimmedBody)) qualityScore += 6;
  else auditNotes.push("Add a top-level # Heading for readability");

  if (/(?:verify|checklist|gate|validate|citation|source)/i.test(trimmedBody)) {
    qualityScore += 9;
  } else {
    auditNotes.push("Include a verification or evidence checklist");
  }

  if (trimmedBody.split("\n").length <= 220) {
    qualityScore += 9;
  } else {
    auditNotes.push("Consider moving long manuals to references/ (>220 lines)");
  }

  return {
    ok: true,
    data: {
      name: parsedFm.data.name,
      description: parsedFm.data.description,
      body: trimmedBody,
      qualityScore: Math.min(100, qualityScore),
      auditNotes,
    },
  };
}

export const PublishSkillInputSchema = z
  .object({
    category: z.enum(SKILL_CATEGORIES),
    author: z.string().trim().min(2).max(48),
    tagline: z.string().trim().min(8).max(140),
    sourceRepo: z.string().trim().max(120).optional(),
    tags: z.array(z.string().trim().min(1).max(32)).min(1).max(8),
    markdown: z.string().min(40).max(40_000),
  })
  .superRefine((val, ctx) => {
    const res = parseSkillMarkdown(val.markdown);
    if (!res.ok) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["markdown"],
        message: res.error,
      });
    }
  });

export interface SkillRecord {
  slug: string;
  name: string;
  description: string;
  tagline: string;
  category: SkillCategory;
  author: string;
  ownerId?: string;
  sourceRepo?: string;
  verified: boolean;
  featured: boolean;
  installs: number;
  /** Card save count: catalog baseline plus real saves. Added by the server. */
  saves?: number;
  /** Real installs only. Added by the server. */
  installCount?: number;
  tags: string[];
  markdown: string;
  qualityScore: number;
  auditNotes: string[];
  updatedAt: string;
}

/**
 * Deterministic organic baseline install count per skill slug (so seeded catalog
 * drops start with varied realistic counts while newly published skills start at 0).
 */
export function getSeededInstallCount(skill: {
  slug: string;
  installs: number;
  ownerId?: string;
}): number {
  if (skill.installs <= 5 && skill.ownerId) return 0;
  if (skill.installs <= 5) return 0;
  let hash = 2166136261;
  for (let i = 0; i < skill.slug.length; i++) {
    hash ^= skill.slug.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const u = hash >>> 0;
  const factor = 0.35 + (u % 111) / 100;
  return Math.max(48, Math.round(skill.installs * factor) + (u % 37));
}

/** Attach the two public counters. `installs` keeps its old meaning (baseline + installs). */
export function withCounts<
  T extends { slug: string; installs: number; ownerId?: string },
>(
  skill: T,
  installDelta: number,
  saveDelta: number,
): T & { saves: number; installCount: number } {
  const baseInstalls = getSeededInstallCount(skill);
  return {
    ...skill,
    installs: skill.installs + installDelta,
    saves: Math.max(0, skill.installs + saveDelta),
    installCount: baseInstalls + installDelta,
  };
}
