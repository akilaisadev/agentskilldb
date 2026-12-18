"use client";

import type { SkillRecord } from "@/lib/skill-schema";

interface SkillShotThumbProps {
  skill: SkillRecord;
}

const PALETTE_BY_CATEGORY = {
  "growth-stack": {
    bg: "#111111",
    surface: "#1C1D22",
    ink: "#FFFFFF",
    muted: "#A1A1AA",
    accent: "#D8FF00",
    secondary: "#FF5C33",
  },
  "market-research": {
    bg: "#F4F4F6",
    surface: "#FFFFFF",
    ink: "#111111",
    muted: "#52525B",
    accent: "#111111",
    secondary: "#D8FF00",
  },
  "social-marketing": {
    bg: "#14151A",
    surface: "#1F2129",
    ink: "#FFFFFF",
    muted: "#A1A1AA",
    accent: "#D8FF00",
    secondary: "#38BDF8",
  },
  engineering: {
    bg: "#ECEEF2",
    surface: "#FFFFFF",
    ink: "#111111",
    muted: "#52525B",
    accent: "#111111",
    secondary: "#FF5C33",
  },
  custom: {
    bg: "#18181B",
    surface: "#27272A",
    ink: "#FFFFFF",
    muted: "#A1A1AA",
    accent: "#D8FF00",
    secondary: "#A78BFA",
  },
} as const;

export function SkillShotThumb({ skill }: SkillShotThumbProps) {
  const pal = PALETTE_BY_CATEGORY[skill.category];
  const isDark =
    skill.category === "growth-stack" ||
    skill.category === "social-marketing" ||
    skill.category === "custom";

  return (
    <div
      style={{ backgroundColor: pal.bg, color: pal.ink }}
      className="relative flex h-full w-full min-w-0 flex-col justify-between overflow-hidden p-5 select-none"
    >
      {/* Subtle geometric backdrop */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
        viewBox="0 0 400 300"
        fill="none"
      >
        {skill.category === "market-research" && (
          <>
            <circle cx="315" cy="85" r="78" stroke={pal.ink} strokeOpacity="0.12" />
            <circle cx="315" cy="85" r="48" stroke={pal.ink} strokeOpacity="0.18" />
            <circle cx="315" cy="85" r="18" fill={pal.secondary} />
          </>
        )}
        {skill.category === "social-marketing" && (
          <>
            <rect x="245" y="130" width="22" height="110" rx="6" fill={pal.surface} />
            <rect x="277" y="95" width="22" height="145" rx="6" fill={pal.surface} />
            <rect x="309" y="50" width="22" height="190" rx="6" fill={pal.accent} />
            <rect x="341" y="110" width="22" height="130" rx="6" fill={pal.surface} />
          </>
        )}
        {skill.category === "growth-stack" && (
          <>
            <path
              d="M40 230 C130 230, 150 90, 240 90 C300 90, 325 145, 365 70"
              stroke={pal.accent}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="240" cy="90" r="6" fill={pal.accent} />
            <circle cx="365" cy="70" r="7" fill={pal.secondary} />
          </>
        )}
        {(skill.category === "engineering" || skill.category === "custom") && (
          <>
            <line x1="0" y1="60" x2="400" y2="60" stroke={pal.ink} strokeOpacity="0.08" />
            <line x1="0" y1="150" x2="400" y2="150" stroke={pal.ink} strokeOpacity="0.08" />
            <line x1="260" y1="0" x2="260" y2="300" stroke={pal.ink} strokeOpacity="0.08" />
            <rect
              x="278"
              y="34"
              width="90"
              height="90"
              rx="18"
              stroke={pal.accent}
              strokeOpacity="0.45"
              strokeWidth="2"
            />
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
          className="rounded-full px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider shadow-xs"
        >
          {skill.category.replace("-", " ")}
        </span>

        <span
          style={{
            backgroundColor: isDark ? pal.accent : "#111111",
            color: isDark ? "#111111" : "#FFFFFF",
          }}
          className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
        >
          {skill.qualityScore}
        </span>
      </div>

      {/* Middle Display Artwork */}
      <div className="relative z-10 my-auto max-w-[85%] pt-3">
        <p className="font-display text-2xl font-bold uppercase leading-[0.95] tracking-tight sm:text-[26px]">
          {skill.name.replace(/-/g, " ")}
        </p>
        <p
          style={{ color: pal.muted }}
          className="mt-2 line-clamp-2 text-xs leading-relaxed"
        >
          {skill.tagline}
        </p>
      </div>

      {/* Bottom Mini Artifact Card */}
      <div
        style={{
          backgroundColor: pal.surface,
          borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(17,17,17,0.08)",
        }}
        className="relative z-10 flex min-w-0 items-center justify-between rounded-xl border px-3 py-2"
      >
        <code
          style={{ color: pal.muted }}
          className="min-w-0 flex-1 truncate font-mono text-[10px]"
        >
          SKILL.md · {skill.tags.slice(0, 2).join(" / ")}
        </code>
        <span
          style={{ color: isDark ? pal.accent : "#111111" }}
          className="ml-2 shrink-0 font-mono text-[10px] font-semibold"
        >
          READY
        </span>
      </div>
    </div>
  );
}
