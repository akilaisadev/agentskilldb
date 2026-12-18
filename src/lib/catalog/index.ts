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
