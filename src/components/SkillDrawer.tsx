"use client";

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
import type { SkillRecord } from "@/lib/skill-schema";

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
    try {
      const res = await fetch("/api/local-install", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: skill.slug,
          agent: selectedAgent,
          scope,
        }),
      });
      const data = (await res.json()) as {
        installed?: boolean;
        path?: string;
        installs?: number;
        error?: string;
      };
      if (!res.ok || !data.installed) {
        setStatusMsg({
          type: "err",
          text: data.error ?? "Local install failed.",
        });
      } else {
        setStatusMsg({ type: "ok", text: `Installed -> ${data.path}` });
        if (typeof data.installs === "number") {
          onLocalInstallSuccess(skill.slug, data.installs);
        }
      }
    } catch {
      setStatusMsg({ type: "err", text: "Failed to contact local installer." });
    } finally {
      setInstalling(false);
    }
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
            className="fixed inset-0 bg-[#111111]/60 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[#E4E4E7] bg-white text-[#111111] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#E4E4E7] px-6 py-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#F5F5F7] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[#111111]">
                    {skill.category}
                  </span>
                  {skill.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#111111] px-3 py-1 font-mono text-[11px] font-semibold text-[#D8FF00]">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Audit {skill.qualityScore}/100
                    </span>
                  )}
                </div>
                <h2
                  id="drawer-skill-title"
                  className="mt-2.5 truncate font-display text-3xl font-bold uppercase tracking-tight text-[#111111]"
                >
                  {skill.name}
                </h2>
                <p className="mt-1 max-w-[65ch] text-sm text-[#52525B]">
                  {skill.description}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close skill inspector"
                className="rounded-full bg-[#111111] p-2.5 text-white transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="rounded-2xl bg-[#111111] p-5 text-white">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A1AA]">
                  <span>
                    Target path:{" "}
                    <code className="font-mono text-[#D8FF00]">
                      {getInstallPath(selectedAgent, skill.slug, scope)}
                    </code>
                  </span>
                  <span className="font-mono">
                    {skill.installs.toLocaleString()} installs
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1C1D22] px-3 py-2">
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
                      className="shrink-0 rounded-full bg-[#D8FF00] px-3 py-1 text-xs font-bold text-[#111111] hover:bg-[#e5ff4d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      {copiedType === "sh" ? "Copied" : "Copy 1-tap"}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1C1D22] px-3 py-2">
                    <code className="min-w-0 flex-1 truncate font-mono text-xs text-[#A1A1AA]">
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
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-xs text-white hover:border-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF00]"
                    >
                      {copiedType === "raw" ? (
                        <Check className="h-3 w-3 text-[#D8FF00]" aria-hidden="true" />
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
                    className="inline-flex items-center gap-2 rounded-full bg-[#D8FF00] px-4 py-2 text-xs font-bold text-[#111111] hover:bg-[#e5ff4d] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {installing ? "Writing file..." : "Install Locally Now"}
                    </span>
                  </button>

                  <a
                    href={`/api/skills/${skill.slug}/raw?track=1`}
                    download={`${skill.slug}-SKILL.md`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1C1D22] px-4 py-2 text-xs font-semibold text-white hover:border-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF00]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download SKILL.md</span>
                  </a>

                  <a
                    href={`/api/skills/${skill.slug}/raw`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1C1D22] px-4 py-2 text-xs font-semibold text-[#A1A1AA] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF00]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Raw Endpoint</span>
                  </a>
                </div>

                {statusMsg && (
                  <p
                    className={`mt-3 break-all rounded-xl border px-3 py-2 font-mono text-xs ${
                      statusMsg.type === "ok"
                        ? "border-[#D8FF00]/40 bg-[#D8FF00]/10 text-[#D8FF00]"
                        : "border-[#FF5C33]/40 bg-[#FF5C33]/10 text-[#FF5C33]"
                    }`}
                  >
                    {statusMsg.text}
                  </p>
                )}
              </div>

              {/* GitHub README Backlink Badge */}
              <div className="rounded-2xl border border-[#E4E4E7] bg-[#F5F5F7] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#111111]">
                    GitHub README Badge
                  </span>
                  <img
                    src={`/badge/${skill.slug}.svg`}
                    alt={`AgentSkillDB ${skill.name} badge`}
                    className="h-7"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#E4E4E7] bg-white px-3 py-2">
                  <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-[#52525B]">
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
                    className="shrink-0 rounded-full bg-[#111111] px-3 py-1 text-xs font-bold text-white hover:bg-[#D8FF00] hover:text-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                  >
                    {copiedType === "badge" ? "Copied" : "Copy Badge"}
                  </button>
                </div>
              </div>

              {/* Raw SKILL.md viewer */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-[#52525B]">
                  <span className="font-mono font-medium uppercase tracking-wider">
                    SKILL.md Specification
                  </span>
                  <span className="font-mono">
                    {skill.sourceRepo ?? skill.author}
                  </span>
                </div>
                <pre className="max-h-[420px] overflow-auto rounded-2xl border border-[#E4E4E7] bg-[#F5F5F7] p-4 font-mono text-xs leading-relaxed text-[#111111]">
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
