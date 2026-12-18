"use client";

import type { SkillRecord } from "@/lib/skill-schema";

interface SkillShotThumbProps {
  skill: SkillRecord;
}

const TONE = {
  bg: "#F5F5F7",
  surface: "#FFFFFF",
  ink: "#1D1D1F",
  muted: "#6E6E73",
  accent: "#0071E3",
  secondary: "#1D1D1F",
};

// One calm tonal palette for every category: the artwork differs, the chrome doesn't.
const PALETTE_BY_CATEGORY = {
  "growth-stack": TONE,
  "market-research": TONE,
  "social-marketing": TONE,
  engineering: TONE,
  "ai-agents": TONE,
  "frontend-ui": TONE,
  "backend-api": TONE,
  "devops-cloud": TONE,
  "data-analytics": TONE,
  security: TONE,
  "testing-qa": TONE,
  mobile: TONE,
  productivity: TONE,
  design: TONE,
  "finance-sales": TONE,
  custom: TONE,
} as const;

export function SkillShotThumb({ skill }: SkillShotThumbProps) {
  const pal = PALETTE_BY_CATEGORY[skill.category];
  const isDark = false;

  return (
    <div
      style={{ backgroundColor: pal.bg, color: pal.ink }}
      className="relative flex h-full w-full min-w-0 flex-col justify-between overflow-hidden p-5 select-none"
    >
      {/* Contained right-edge decorative motif (never crosses text or badges) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-10 h-36 w-28 opacity-25"
        viewBox="0 0 112 144"
        fill="none"
      >
        {(skill.category === "market-research" ||
          skill.category === "data-analytics" ||
          skill.category === "finance-sales") && (
          <>
            <circle cx="84" cy="64" r="46" stroke={pal.ink} strokeOpacity="0.18" />
            <circle cx="84" cy="64" r="28" stroke={pal.ink} strokeOpacity="0.24" />
            <circle cx="84" cy="64" r="10" fill={pal.secondary} />
          </>
        )}
        {(skill.category === "social-marketing" ||
          skill.category === "design" ||
          skill.category === "productivity") && (
          <>
            <rect x="20" y="76" width="14" height="52" rx="4" fill={pal.surface} />
            <rect x="42" y="54" width="14" height="74" rx="4" fill={pal.surface} />
            <rect x="64" y="24" width="14" height="104" rx="4" fill={pal.accent} />
            <rect x="86" y="62" width="14" height="66" rx="4" fill={pal.surface} />
          </>
        )}
        {(skill.category === "growth-stack" ||
          skill.category === "ai-agents" ||
          skill.category === "security") && (
          <>
            <path
              d="M10 118 C38 118, 48 56, 74 56 C90 56, 98 76, 106 34"
              stroke={pal.accent}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="74" cy="56" r="5" fill={pal.accent} />
            <circle cx="106" cy="34" r="5" fill={pal.secondary} />
          </>
        )}
        {(skill.category === "engineering" ||
          skill.category === "frontend-ui" ||
          skill.category === "backend-api" ||
          skill.category === "devops-cloud" ||
          skill.category === "testing-qa" ||
          skill.category === "mobile" ||
          skill.category === "custom") && (
          <>
            <rect
              x="30"
              y="26"
              width="66"
              height="66"
              rx="14"
              stroke={pal.accent}
              strokeOpacity="0.4"
              strokeWidth="2"
            />
            <circle cx="63" cy="59" r="8" fill={pal.secondary} fillOpacity="0.7" />
          </>
        )}
      </svg>

      {/* Top Specimen Header */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span
          style={{
            backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "#FFFFFF",
            color: pal.ink,
          }}
          className="rounded-full px-2.5 py-1 font-mono text-[10px] font-medium shadow-xs"
        >
          {skill.category.replace("-", " ")}
        </span>

        <span
          style={{
            backgroundColor: isDark ? pal.accent : "#1D1D1F",
            color: isDark ? "#1D1D1F" : "#FFFFFF",
          }}
          className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
        >
          {skill.qualityScore}
        </span>
      </div>

      {/* Middle Display Artwork */}
      <div className="relative z-10 my-auto max-w-[74%] pt-2">
        <p className="font-display text-2xl font-semibold leading-[0.95] tracking-tight sm:text-[26px]">
          {skill.name.replace(/-/g, " ")}
        </p>
        <p
          style={{ color: pal.muted }}
          className="mt-2 line-clamp-2 text-xs leading-relaxed"
        >
          {skill.tagline}
        </p>
      </div>

      {/* Bottom Artifact Bar (crossfades cleanly on shot hover without overlapping) */}
      <div
        style={{
          backgroundColor: pal.surface,
          borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(17,17,17,0.08)",
        }}
        className="relative z-10 flex min-w-0 items-center justify-between rounded-xl border px-3 py-2"
      >
        <code
          style={{ color: pal.muted }}
          className="min-w-0 flex-1 truncate font-mono text-[10px] transition-opacity duration-150 group-hover/shot:hidden"
        >
          SKILL.md · {skill.tags.slice(0, 2).join(" / ")}
        </code>
        <span
          style={{ color: pal.ink }}
          className="hidden min-w-0 flex-1 truncate font-mono text-[10px] font-medium group-hover/shot:block"
        >
          {skill.sourceRepo ?? skill.author}
        </span>

        <span
          style={{ color: isDark ? pal.accent : "#1D1D1F" }}
          className="ml-2 shrink-0 font-mono text-[10px] font-semibold"
        >
          {(skill.saves ?? skill.installs).toLocaleString()}
        </span>
      </div>
    </div>
  );
}
