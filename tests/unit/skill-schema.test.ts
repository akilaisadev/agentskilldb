import { describe, expect, it } from "vitest";
import {
  getSeededInstallCount,
  parseSkillMarkdown,
  PublishSkillInputSchema,
  withCounts,
} from "@/lib/skill-schema";

describe("parseSkillMarkdown", () => {
  it("extracts frontmatter name, description, and markdown body", () => {
    const raw = `---
name: mkt-research
description: >-
  Run evidence-backed market research, ICP analysis, and TAM/SAM/SOM sizing.
---

# Market Research Engine

1. Gather verifiable sources before sizing.
`;
    const parsed = parseSkillMarkdown(raw);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.name).toBe("mkt-research");
      expect(parsed.data.description).toContain("evidence-backed market research");
      expect(parsed.data.body).toContain("# Market Research Engine");
    }
  });

  it("rejects markdown missing YAML frontmatter", () => {
    const parsed = parseSkillMarkdown("# No Frontmatter\nJust body text");
    expect(parsed.ok).toBe(false);
  });

  it("rejects unsafe or non-hyphenated skill names", () => {
    const raw = `---
name: ../Bad_Skill Name
description: Invalid name with traversal and spaces.
---
Body`;
    const parsed = parseSkillMarkdown(raw);
    expect(parsed.ok).toBe(false);
  });

  it("rejects overly short descriptions that fail agent progressive disclosure", () => {
    const raw = `---
name: tiny-desc
description: Too short
---
Body`;
    const parsed = parseSkillMarkdown(raw);
    expect(parsed.ok).toBe(false);
  });
});

describe("PublishSkillInputSchema", () => {
  it("validates a complete publish payload", () => {
    const result = PublishSkillInputSchema.safeParse({
      category: "market-research",
      author: "akila",
      tagline: "Evidence-backed market sizing and JTBD mining",
      tags: ["market-research", "voc", "jtbd"],
      markdown: `---
name: voc-miner
description: Use when extracting buyer objections and Jobs-to-be-Done from reviews, transcripts, and Reddit threads.
---

# VOC Miner

Always cite every quote with a source URL.
`,
    });
    expect(result.success).toBe(true);
  });
});

describe("withCounts & seeded install counts", () => {
  it("generates varied non-zero deterministic install counts for catalog skills and starts fresh published skills at 0", () => {
    const a = withCounts({ slug: "nvylo", installs: 4120 }, 0, 0);
    const b = withCounts({ slug: "mkt-research", installs: 2480 }, 0, 0);
    const incremented = withCounts({ slug: "nvylo", installs: 4120 }, 3, 1);
    const fresh = withCounts({ slug: "brand-new", installs: 1, ownerId: "u1" }, 0, 0);

    expect(a.installCount).toBeGreaterThan(1000);
    expect(b.installCount).toBeGreaterThan(500);
    expect(a.installCount).not.toBe(b.installCount);
    expect(a.installCount).toBe(getSeededInstallCount({ slug: "nvylo", installs: 4120 }));
    expect(incremented.installCount).toBe(a.installCount + 3);
    expect(incremented.saves).toBe(4121);
    expect(fresh.installCount).toBe(0);
  });
});
