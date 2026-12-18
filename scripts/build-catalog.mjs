import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "public", "catalog");
const BUCKETS_DIR = path.join(OUT_DIR, "buckets");
const BUCKET_SIZE = 250;

async function main() {
  const catalogMod = await import(
    pathToFileURL(path.join(ROOT, "src", "lib", "catalog", "index.ts")).href
  );
  const seedMod = await import(
    pathToFileURL(path.join(ROOT, "src", "lib", "seed-skills.ts")).href
  );

  const seedSkills = seedMod.SEED_SKILLS;
  const batchSkills = catalogMod.getNvyloBatchSkills();

  const seenBatch = new Set();
  for (const s of batchSkills) {
    if (!s.slug.startsWith("nvylo-") || !s.name.startsWith("nvylo-")) {
      throw new Error(`Invalid NVYLO name in catalog batch: ${s.slug} / ${s.name}`);
    }
    if (s.author !== "nvylo" || s.sourceRepo !== "nvylo/skills") {
      throw new Error(`Non-NVYLO attribution in ${s.slug}: ${s.author} / ${s.sourceRepo}`);
    }
    if (seenBatch.has(s.slug)) {
      throw new Error(`Duplicate slug in NVYLO batches: ${s.slug}`);
    }
    seenBatch.add(s.slug);
  }

  const allSkills = catalogMod.getAllCatalogSkills();
  await fs.rm(OUT_DIR, { recursive: true, force: true });
  await fs.mkdir(BUCKETS_DIR, { recursive: true });

  const slugMap = {};
  const summaries = [];

  for (let i = 0; i < allSkills.length; i += BUCKET_SIZE) {
    const bucketIdx = Math.floor(i / BUCKET_SIZE);
    const bucketName = `b-${String(bucketIdx).padStart(3, "0")}.json`;
    const slice = allSkills.slice(i, i + BUCKET_SIZE);
    await fs.writeFile(path.join(BUCKETS_DIR, bucketName), JSON.stringify(slice));

    for (const s of slice) {
      slugMap[s.slug] = bucketName;
      summaries.push({
        slug: s.slug,
        name: s.name,
        description:
          s.description.length > 140
            ? `${s.description.slice(0, 137)}...`
            : s.description,
        tagline:
          s.tagline.length > 110
            ? `${s.tagline.slice(0, 107)}...`
            : s.tagline,
        category: s.category,
        author: s.author,
        sourceRepo: s.sourceRepo,
        verified: s.verified,
        featured: s.featured,
        installs: s.installs,
        tags: s.tags.slice(0, 4),
        qualityScore: s.qualityScore,
        updatedAt: s.updatedAt,
      });
    }
  }

  await fs.writeFile(path.join(OUT_DIR, "index.json"), JSON.stringify(summaries));
  await fs.writeFile(path.join(OUT_DIR, "slug-map.json"), JSON.stringify(slugMap));

  console.log(
    `Built catalog shards: ${allSkills.length} total (${seedSkills.length} seed + ${batchSkills.length} nvylo) across ${Math.ceil(allSkills.length / BUCKET_SIZE)} buckets`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
