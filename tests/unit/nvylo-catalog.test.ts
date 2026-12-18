import { describe, expect, it } from "vitest";
import {
  getAllCatalogSkills,
  getNvyloBatchSkills,
  NVYLO_CATALOG_BATCHES,
} from "@/lib/catalog";
import { parseSkillMarkdown, SLUG_REGEX } from "@/lib/skill-schema";

describe("nvylo 10,000 skill TypeScript catalog", () => {
  it("contains 20 batches of 500 strictly NVYLO-named skills with valid SKILL.md", () => {
    expect(NVYLO_CATALOG_BATCHES.length).toBe(20);
    for (const batch of NVYLO_CATALOG_BATCHES) {
      expect(batch.length).toBe(500);
    }

    const batchSkills = getNvyloBatchSkills();
    expect(batchSkills.length).toBe(10000);

    const all = getAllCatalogSkills();
    expect(all.length).toBe(10017);

    const seenSlugs = new Set<string>();
    for (const s of all) {
      expect(seenSlugs.has(s.slug)).toBe(false);
      seenSlugs.add(s.slug);
    }

    for (const s of batchSkills) {
      expect(s.slug.startsWith("nvylo-")).toBe(true);
      expect(s.name).toBe(s.slug);
      expect(s.slug.length).toBeLessThanOrEqual(64);
      expect(SLUG_REGEX.test(s.slug)).toBe(true);
      expect(s.author).toBe("nvylo");
      expect(s.sourceRepo).toBe("nvylo/skills");

      const parsed = parseSkillMarkdown(s.markdown);
      expect(parsed.ok, `${s.slug} failed parseSkillMarkdown`).toBe(true);
      if (parsed.ok) {
        expect(parsed.data.name).toBe(s.slug);
      }
    }
  });
});
