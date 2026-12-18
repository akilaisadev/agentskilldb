import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  getSkillBySlug,
  incrementSkillInstalls,
  listSkills,
  publishSkill,
} from "@/lib/skill-store";

const tempDirs: string[] = [];

async function makeTempStore(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "skill-store-"));
  tempDirs.push(dir);
  return path.join(dir, "skills.json");
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })),
  );
});

describe("skill-store", () => {
  it("seeds all curated skills and filters by category and search query", async () => {
    const storePath = await makeTempStore();
    const all = await listSkills({ storePath });
    expect(all.length).toBeGreaterThanOrEqual(14);

    const social = await listSkills({ category: "social-marketing", storePath });
    expect(social.every((s) => s.category === "social-marketing")).toBe(true);
    expect(social.some((s) => s.slug === "outlier-post-finder")).toBe(true);

    const filtered = await listSkills({ query: "reddit", storePath });
    expect(filtered.some((s) => s.slug === "customer-research")).toBe(true);
  });

  it("publishes a new validated skill and persists it across reads", async () => {
    const storePath = await makeTempStore();
    const result = await publishSkill(
      {
        category: "social-marketing",
        author: "akila",
        tagline: "TikTok hook retention analyzer",
        tags: ["tiktok", "hooks"],
        markdown: `---
name: tiktok-hook-lab
description: Use when auditing the first 3 seconds of short-form video scripts for retention drop-offs.
---

# TikTok Hook Lab

1. Inspect visual & spoken hook contrast.
2. Verify pattern interrupt by second 4.
`,
      },
      storePath,
    );

    expect(result.ok).toBe(true);
    const fetched = await getSkillBySlug("tiktok-hook-lab", storePath);
    expect(fetched?.slug).toBe("tiktok-hook-lab");
    expect(fetched?.qualityScore).toBeGreaterThanOrEqual(85);

    const incremented = await incrementSkillInstalls("tiktok-hook-lab", storePath);
    expect(incremented?.installs).toBe(2);
  });
});
