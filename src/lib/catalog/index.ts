import { SEED_SKILLS } from "../seed-skills";
import type { SkillRecord } from "../skill-schema";
import { NVYLO_BATCH_001 } from "./nvylo-batch-001";
import { NVYLO_BATCH_002 } from "./nvylo-batch-002";
import { NVYLO_BATCH_003 } from "./nvylo-batch-003";
import { NVYLO_BATCH_004 } from "./nvylo-batch-004";
import { NVYLO_BATCH_005 } from "./nvylo-batch-005";
import { NVYLO_BATCH_006 } from "./nvylo-batch-006";
import { NVYLO_BATCH_007 } from "./nvylo-batch-007";
import { NVYLO_BATCH_008 } from "./nvylo-batch-008";
import { NVYLO_BATCH_009 } from "./nvylo-batch-009";
import { NVYLO_BATCH_010 } from "./nvylo-batch-010";
import { NVYLO_BATCH_011 } from "./nvylo-batch-011";
import { NVYLO_BATCH_012 } from "./nvylo-batch-012";
import { NVYLO_BATCH_013 } from "./nvylo-batch-013";
import { NVYLO_BATCH_014 } from "./nvylo-batch-014";
import { NVYLO_BATCH_015 } from "./nvylo-batch-015";
import { NVYLO_BATCH_016 } from "./nvylo-batch-016";
import { NVYLO_BATCH_017 } from "./nvylo-batch-017";
import { NVYLO_BATCH_018 } from "./nvylo-batch-018";
import { NVYLO_BATCH_019 } from "./nvylo-batch-019";
import { NVYLO_BATCH_020 } from "./nvylo-batch-020";
import { NVYLO_BATCH_021 } from "./nvylo-batch-021";
import { NVYLO_BATCH_022 } from "./nvylo-batch-022";
import { NVYLO_BATCH_023 } from "./nvylo-batch-023";
import { NVYLO_BATCH_024 } from "./nvylo-batch-024";
import { NVYLO_BATCH_025 } from "./nvylo-batch-025";
import { NVYLO_BATCH_026 } from "./nvylo-batch-026";
import { NVYLO_BATCH_027 } from "./nvylo-batch-027";
import { NVYLO_BATCH_028 } from "./nvylo-batch-028";
import { NVYLO_BATCH_029 } from "./nvylo-batch-029";
import { NVYLO_BATCH_030 } from "./nvylo-batch-030";
import { NVYLO_BATCH_031 } from "./nvylo-batch-031";
import { NVYLO_BATCH_032 } from "./nvylo-batch-032";
import { NVYLO_BATCH_033 } from "./nvylo-batch-033";
import { NVYLO_BATCH_034 } from "./nvylo-batch-034";
import { NVYLO_BATCH_035 } from "./nvylo-batch-035";
import { NVYLO_BATCH_036 } from "./nvylo-batch-036";
import { NVYLO_BATCH_037 } from "./nvylo-batch-037";
import { NVYLO_BATCH_038 } from "./nvylo-batch-038";
import { NVYLO_BATCH_039 } from "./nvylo-batch-039";
import { NVYLO_BATCH_040 } from "./nvylo-batch-040";

/**
 * Aggregated batches of scanned and NVYLO-standardized TypeScript skills
 * (500 skills per batch module).
 */
export const NVYLO_CATALOG_BATCHES: SkillRecord[][] = [
  NVYLO_BATCH_001,
  NVYLO_BATCH_002,
  NVYLO_BATCH_003,
  NVYLO_BATCH_004,
  NVYLO_BATCH_005,
  NVYLO_BATCH_006,
  NVYLO_BATCH_007,
  NVYLO_BATCH_008,
  NVYLO_BATCH_009,
  NVYLO_BATCH_010,
  NVYLO_BATCH_011,
  NVYLO_BATCH_012,
  NVYLO_BATCH_013,
  NVYLO_BATCH_014,
  NVYLO_BATCH_015,
  NVYLO_BATCH_016,
  NVYLO_BATCH_017,
  NVYLO_BATCH_018,
  NVYLO_BATCH_019,
  NVYLO_BATCH_020,
  NVYLO_BATCH_021,
  NVYLO_BATCH_022,
  NVYLO_BATCH_023,
  NVYLO_BATCH_024,
  NVYLO_BATCH_025,
  NVYLO_BATCH_026,
  NVYLO_BATCH_027,
  NVYLO_BATCH_028,
  NVYLO_BATCH_029,
  NVYLO_BATCH_030,
  NVYLO_BATCH_031,
  NVYLO_BATCH_032,
  NVYLO_BATCH_033,
  NVYLO_BATCH_034,
  NVYLO_BATCH_035,
  NVYLO_BATCH_036,
  NVYLO_BATCH_037,
  NVYLO_BATCH_038,
  NVYLO_BATCH_039,
  NVYLO_BATCH_040,
];

export function getNvyloBatchSkills(): SkillRecord[] {
  return NVYLO_CATALOG_BATCHES.flat();
}

export function getAllCatalogSkills(): SkillRecord[] {
  const seen = new Set<string>();
  const combined: SkillRecord[] = [];
  for (const skill of [...SEED_SKILLS, ...getNvyloBatchSkills()]) {
    if (seen.has(skill.slug)) continue;
    seen.add(skill.slug);
    combined.push(skill);
  }
  return combined;
}
