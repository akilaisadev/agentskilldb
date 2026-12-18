import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  MarketplaceApp,
  type CatalogStatsMeta,
} from "@/components/MarketplaceApp";
import { SEED_SKILLS } from "@/lib/seed-skills";
import { withCounts, type SkillRecord } from "@/lib/skill-schema";
import "./index.css";

interface ApiSkillsBootResponse {
  skills?: SkillRecord[];
  total?: number;
  totalCatalog?: number;
  totalInstalls?: number;
  totalPages?: number;
}

const INITIAL_BOOT_SKILLS = SEED_SKILLS.map((s) => withCounts(s, 0, 0));

function AppBootstrap() {
  const [skills, setSkills] = useState<SkillRecord[]>(INITIAL_BOOT_SKILLS);
  const [statsMeta, setStatsMeta] = useState<CatalogStatsMeta | undefined>(
    undefined,
  );

  useEffect(() => {
    let active = true;
    fetch("/api/skills?page=1&limit=48", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ApiSkillsBootResponse | null) => {
        if (active && data?.skills && data.skills.length > 0) {
          setSkills(data.skills);
          setStatsMeta({
            totalCatalog: data.totalCatalog ?? data.skills.length,
            totalMatching: data.total ?? data.skills.length,
            totalInstalls:
              data.totalInstalls ??
              data.skills.reduce((sum, s) => sum + s.installs, 0),
            totalPages: data.totalPages ?? 1,
          });
        }
      })
      .catch(() => {
        // Keep seeded initial skills if background sync fails
      });
    return () => {
      active = false;
    };
  }, []);

  return <MarketplaceApp initialSkills={skills} initialStats={statsMeta} />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppBootstrap />
  </StrictMode>,
);
