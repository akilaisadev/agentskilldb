import { SKILL_CATEGORIES, type SkillCategory, type SkillRecord } from "./skill-schema";

export interface CatalogQueryOptions {
  query?: string;
  category?: SkillCategory | "all" | "saved";
  slugs?: string[];
  page?: number;
  limit?: number;
}

export interface CatalogPageResult {
  skills: SkillRecord[];
  count: number;
  total: number;
  totalCatalog: number;
  totalInstalls: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function filterAndSortSkills(
  all: SkillRecord[],
  options?: {
    query?: string;
    category?: SkillCategory | "all" | "saved";
    slugs?: string[];
  },
): SkillRecord[] {
  const q = options?.query?.trim().toLowerCase() ?? "";
  const cat = options?.category ?? "all";
  const slugSet = options?.slugs ? new Set(options.slugs) : null;

  return all
    .filter((skill) => {
      if (slugSet && !slugSet.has(skill.slug)) return false;
      if (
        cat !== "all" &&
        cat !== "saved" &&
        (SKILL_CATEGORIES as readonly string[]).includes(cat) &&
        skill.category !== cat
      ) {
        return false;
      }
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
      if (Boolean(a.ownerId) !== Boolean(b.ownerId)) return a.ownerId ? -1 : 1;
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return b.installs - a.installs;
    });
}

export function paginateSkills(
  all: SkillRecord[],
  options?: CatalogQueryOptions,
): CatalogPageResult {
  const limit = Math.max(1, Math.min(200, Math.floor(options?.limit ?? 48)));
  const filtered = filterAndSortSkills(all, options);
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.max(1, Math.min(totalPages, Math.floor(options?.page ?? 1)));
  const offset = (page - 1) * limit;
  const slice = filtered.slice(offset, offset + limit);
  const totalInstalls = all.reduce((sum, s) => sum + s.installs, 0);

  return {
    skills: slice,
    count: slice.length,
    total,
    totalCatalog: all.length,
    totalInstalls,
    page,
    limit,
    totalPages,
  };
}

export function summarizeSkill(skill: SkillRecord): SkillRecord {
  return {
    ...skill,
    markdown: "",
    auditNotes: [],
  };
}
