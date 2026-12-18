"use client";

import { installSkillLocally } from "@/lib/local-install";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  buildInstallCommand,
  buildOneTapScriptCommand,
  getInstallPath,
  type AgentTargetId,
  type InstallScope,
} from "@/lib/agent-targets";
import {
  getSeededInstallCount,
  type SkillRecord,
} from "@/lib/skill-schema";

interface SkillDrawerProps {
  skill: SkillRecord | null;
  selectedAgent: AgentTargetId;
  scope: InstallScope;
  origin: string;
  onClose: () => void;
  onLocalInstallSuccess: (slug: string, installs: number) => void;
}

export function SkillDrawer({
  skill,
  selectedAgent,
  scope,
  origin,
  onClose,
  onLocalInstallSuccess,
}: SkillDrawerProps) {
  const [copiedType, setCopiedType] = useState<"sh" | "raw" | "badge" | null>(null);
  const [installing, setInstalling] = useState(false);
  const [fetchedMarkdown, setFetchedMarkdown] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    setStatusMsg(null);
    setCopiedType(null);
    setFetchedMarkdown(null);
    if (!skill || skill.markdown.trim().length > 0) return;

    let active = true;
    fetch(`/api/skills/${skill.slug}/raw`)
      .then((res) => (res.ok ? res.text() : ""))
      .then((text) => {
        if (active && text) setFetchedMarkdown(text);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [skill?.slug, skill?.markdown]);

  useEffect(() => {
    if (!skill) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [skill, onClose]);

  const handleCopy = async (text: string, type: "sh" | "raw" | "badge") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1600);
    } catch {
      setStatusMsg({ type: "err", text: "Clipboard access denied." });
    }
  };

  const handleLocalInstall = async () => {
    if (!skill) return;
    setInstalling(true);
    setStatusMsg(null);
    const result = await installSkillLocally({
      slug: skill.slug,
      agent: selectedAgent,
      scope,
      installPath: getInstallPath(selectedAgent, skill.slug, scope),
      onPickFolder: (hint) =>
        setStatusMsg({ type: "ok", text: `Choose your skills folder (${hint}) to save into.` }),
    });
    setStatusMsg({ type: result.type === "err" ? "err" : "ok", text: result.text });
    if (typeof result.installs === "number") onLocalInstallSuccess(skill.slug, result.installs);
    setInstalling(false);
  };

  return (
    <AnimatePresence>
      {skill && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-skill-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#1D1D1F]/60 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[#E5E5EA] bg-white text-[#1D1D1F] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E5EA] px-6 py-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#F5F5F7] px-3 py-1 font-mono text-[11px] font-medium text-[#1D1D1F]">
                    {skill.category}
                  </span>
                  {skill.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#1D1D1F] px-3 py-1 font-mono text-[11px] font-semibold text-[#2997FF]">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Audit {skill.qualityScore}/100
                    </span>
                  )}
                </div>
                <h2
                  id="drawer-skill-title"
                  className="mt-2.5 truncate font-display text-3xl font-semibold tracking-tight text-[#1D1D1F]"
                >
                  {skill.name}
                </h2>
                <p className="mt-1 max-w-[65ch] text-sm text-[#6E6E73]">
                  {skill.description}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close skill inspector"
                className="rounded-full bg-[#1D1D1F] p-2.5 text-white transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F] focus-visible:ring-offset-2"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <div data-lenis-prevent className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
              <div className="rounded-2xl bg-[#1D1D1F] p-5 text-white">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A1A6]">
                  <span>
                    Target path:{" "}
                    <code className="font-mono text-[#2997FF]">
                      {getInstallPath(selectedAgent, skill.slug, scope)}
                    </code>
                  </span>
                  <span className="font-mono">
                    {(skill.saves ?? skill.installs).toLocaleString()} saves ·{" "}
                    {(skill.installCount ?? getSeededInstallCount(skill)).toLocaleString()} installs
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#2C2C2E] px-3 py-2">
                    <code className="min-w-0 flex-1 truncate font-mono text-xs text-white">
                      {buildOneTapScriptCommand({
                        slug: skill.slug,
                        agent: selectedAgent,
                        scope,
                        origin,
                      })}
                    </code>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          buildOneTapScriptCommand({
                            slug: skill.slug,
                            agent: selectedAgent,
                            scope,
                            origin,
                          }),
                          "sh",
                        )
                      }
                      className="shrink-0 rounded-full bg-[#0071E3] px-3 py-1 text-xs font-semibold text-white hover:bg-[#0077ED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      {copiedType === "sh" ? "Copied" : "Copy 1-tap"}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#2C2C2E] px-3 py-2">
                    <code className="min-w-0 flex-1 truncate font-mono text-xs text-[#A1A1A6]">
                      {buildInstallCommand({
                        slug: skill.slug,
                        agent: selectedAgent,
                        scope,
                        origin,
                      })}
                    </code>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          buildInstallCommand({
                            slug: skill.slug,
                            agent: selectedAgent,
                            scope,
                            origin,
                          }),
                          "raw",
                        )
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-xs text-white hover:border-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2997FF]"
                    >
                      {copiedType === "raw" ? (
                        <Check className="h-3 w-3 text-[#2997FF]" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{copiedType === "raw" ? "Copied" : "Copy curl"}</span>
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleLocalInstall}
                    disabled={installing}
                    className="inline-flex items-center gap-2 rounded-full bg-[#0071E3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0077ED] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {installing ? "Installing" : "Install locally"}
                    </span>
                  </button>

                  <a
                    href={`/api/skills/${skill.slug}/raw?track=1`}
                    download={`${skill.slug}-SKILL.md`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#2C2C2E] px-4 py-2 text-xs font-semibold text-white hover:border-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2997FF]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download SKILL.md</span>
                  </a>

                  <a
                    href={`/api/skills/${skill.slug}/raw`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#2C2C2E] px-4 py-2 text-xs font-semibold text-[#A1A1A6] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2997FF]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Raw Endpoint</span>
                  </a>
                </div>

                {statusMsg && (
                  <p
                    className={`mt-3 break-all rounded-xl border px-3 py-2 font-mono text-xs ${
                      statusMsg.type === "ok"
                        ? "border-[#2997FF]/40 bg-[#0071E3]/10 text-[#2997FF]"
                        : "border-[#D70015]/40 bg-[#D70015]/10 text-[#D70015]"
                    }`}
                  >
                    {statusMsg.text}
                  </p>
                )}
              </div>

              {/* GitHub README Backlink Badge */}
              <div className="rounded-2xl border border-[#E5E5EA] bg-[#F5F5F7] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#1D1D1F]">
                    GitHub README Badge
                  </span>
                  <img
                    src={`/badge/${skill.slug}.svg`}
                    alt={`AgentSkillDB ${skill.name} badge`}
                    className="h-7"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#E5E5EA] bg-white px-3 py-2">
                  <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-[#6E6E73]">
                    {`[![AgentSkillDB](${origin}/badge/${skill.slug}.svg)](${origin}/skills/${skill.slug})`}
                  </code>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        `[![AgentSkillDB](${origin}/badge/${skill.slug}.svg)](${origin}/skills/${skill.slug})`,
                        "badge",
                      )
                    }
                    className="shrink-0 rounded-full bg-[#1D1D1F] px-3 py-1 text-xs font-semibold text-white hover:bg-[#0077ED] hover:text-[#1D1D1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                  >
                    {copiedType === "badge" ? "Copied" : "Copy Badge"}
                  </button>
                </div>
              </div>

              {/* Raw SKILL.md viewer */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-[#6E6E73]">
                  <span className="font-mono font-medium ">
                    SKILL.md Specification
                  </span>
                  <span className="font-mono">
                    {skill.sourceRepo ?? skill.author}
                  </span>
                </div>
                <pre data-lenis-prevent className="max-h-[420px] overflow-auto rounded-2xl border border-[#E5E5EA] bg-[#F5F5F7] p-4 font-mono text-xs leading-relaxed text-[#1D1D1F]">
                  {skill.markdown || fetchedMarkdown || "Loading SKILL.md specification..."}
                </pre>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
