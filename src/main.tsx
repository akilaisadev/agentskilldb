import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { MarketplaceApp } from "@/components/MarketplaceApp";
import { SEED_SKILLS } from "@/lib/seed-skills";
import type { SkillRecord } from "@/lib/skill-schema";
import "./index.css";

function AppBootstrap() {
  const [skills, setSkills] = useState<SkillRecord[]>(SEED_SKILLS);

  useEffect(() => {
    let active = true;
    fetch("/api/skills", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { skills?: SkillRecord[] } | null) => {
        if (active && data?.skills && data.skills.length > 0) {
          setSkills(data.skills);
        }
      })
      .catch(() => {
        // Keep seeded initial skills if background sync fails
      });
    return () => {
      active = false;
    };
  }, []);

  return <MarketplaceApp initialSkills={skills} />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppBootstrap />
  </StrictMode>,
);
