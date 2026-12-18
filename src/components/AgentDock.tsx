"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  Download,
  FolderGit2,
  Globe,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { installSkillLocally } from "@/lib/local-install";
import {
  AGENT_TARGETS,
  buildInstallCommand,
  buildOneTapScriptCommand,
  getInstallPath,
  type AgentTargetId,
  type InstallScope,
} from "@/lib/agent-targets";
import type { SkillRecord } from "@/lib/skill-schema";

interface AgentDockProps {
  skill: SkillRecord;
  selectedAgent: AgentTargetId;
  onSelectAgent: (agent: AgentTargetId) => void;
  scope: InstallScope;
  onScopeChange: (scope: InstallScope) => void;
  origin: string;
  onLocalInstallSuccess: (slug: string, installs: number) => void;
}

export function AgentDock({
  skill,
  selectedAgent,
  onSelectAgent,
  scope,
  onScopeChange,
  origin,
  onLocalInstallSuccess,
}: AgentDockProps) {
  const [commandMode, setCommandMode] = useState<"curl" | "script">("script");
  const [copied, setCopied] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installNotice, setInstallNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const activeTarget =
    AGENT_TARGETS.find((t) => t.id === selectedAgent) ?? AGENT_TARGETS[0];

  const installPath = getInstallPath(selectedAgent, skill.slug, scope);
  const commandText =
    commandMode === "script"
      ? buildOneTapScriptCommand({
          slug: skill.slug,
          agent: selectedAgent,
          scope,
          origin,
        })
      : buildInstallCommand({
          slug: skill.slug,
          agent: selectedAgent,
          scope,
          origin,
        });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(commandText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setInstallNotice({
        type: "err",
        text: "Clipboard unavailable; select and copy the command manually.",
      });
    }
  };

  const handleLocalInstall = async () => {
    setInstalling(true);
    setInstallNotice(null);
    const result = await installSkillLocally({
      slug: skill.slug,
      agent: selectedAgent,
      scope,
      installPath,
      onPickFolder: (hint) =>
        setInstallNotice({ type: "ok", text: `Choose your skills folder (${hint}) to save into.` }),
    });
    setInstallNotice(result.type === "err" ? { type: "err", text: result.text } : { type: "ok", text: result.text });
    if (typeof result.installs === "number") onLocalInstallSuccess(skill.slug, result.installs);
    setInstalling(false);
  };

  return (
    <div className="relative w-full">
      <motion.div className="relative overflow-hidden rounded-[28px] bg-[#1D1D1F] p-6 text-white sm:p-8">

        {/* Top Drop Header */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#A1A1A6]">
              <Zap className="h-3.5 w-3.5 text-[#2997FF]" aria-hidden="true" />
              <span>Active Drop</span>
            </div>
            <p className="mt-1 truncate font-display text-2xl font-semibold tracking-tight text-white">
              {skill.name}
            </p>
          </div>

          <div
            role="group"
            aria-label="Installation scope"
            className="inline-flex rounded-full border border-white/10 bg-[#2C2C2E] p-1"
          >
            {(["global", "project"] as const).map((item) => {
              const active = scope === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onScopeChange(item)}
                  className={`relative flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2997FF] ${
                    active ? "text-white" : "text-[#A1A1A6] hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="dock-scope-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#0071E3]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1">
                    {item === "global" ? (
                      <Globe className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <FolderGit2 className="h-3 w-3" aria-hidden="true" />
                    )}
                    {item === "global" ? "Global" : "Project"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Agent Target Selector */}
        <div className="relative z-10 mt-4">
          <div className="mb-2 flex items-center justify-between text-xs text-[#A1A1A6]">
            <span>Target Agent Runtime</span>
            <span className="font-mono text-white">{activeTarget.vendor}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 min-[400px]:grid-cols-3 sm:grid-cols-6">
            {AGENT_TARGETS.map((target) => {
              const active = target.id === selectedAgent;
              return (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => onSelectAgent(target.id)}
                  className={`relative rounded-full border px-2 py-2 text-center text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2997FF] ${
                    active
                      ? "border-[#0071E3] text-white"
                      : "border-white/10 bg-[#2C2C2E] text-[#A1A1A6] hover:border-white/25 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="hero-agent-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[#0071E3]"
                    />
                  )}
                  <span className="relative z-10 block truncate">
                    {target.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Kinetic Signal Pipeline */}
        <div className="relative z-10 mt-4 rounded-2xl border border-white/10 bg-[#2C2C2E] p-3">
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#A1A1A6]">
            <span className="rounded-full bg-[#1D1D1F] px-2.5 py-0.5 text-white">
              SKILL.md
            </span>
            <div className="relative h-4 flex-1 overflow-hidden">
              <svg
                className="h-full w-full"
                viewBox="0 0 200 16"
                fill="none"
                aria-hidden="true"
              >
                <line
                  x1="4"
                  y1="8"
                  x2="196"
                  y2="8"
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <motion.circle
                  key={`${selectedAgent}-${scope}-${skill.slug}`}
                  r="3.5"
                  cy="8"
                  fill="#2997FF"
                  initial={{ cx: 8, opacity: 0.4 }}
                  animate={{ cx: [8, 192], opacity: [0.4, 1, 0.4] }}
                  transition={{
                    duration: 1.4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              </svg>
            </div>
            <span className="max-w-[56%] truncate rounded-full bg-[#1D1D1F] px-2.5 py-0.5 text-[#2997FF]">
              {installPath}
            </span>
          </div>
        </div>

        {/* One-Tap Command Output */}
        <div className="relative z-10 mt-3 rounded-2xl border border-white/10 bg-[#2C2C2E] p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-mono text-xs text-[#A1A1A6]">
              <Terminal className="h-3.5 w-3.5 text-[#2997FF]" aria-hidden="true" />
              <span>Install command</span>
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setCommandMode("script")}
                className={`whitespace-nowrap rounded-full px-2.5 py-1 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2997FF] ${
                  commandMode === "script"
                    ? "bg-[#1D1D1F] text-[#2997FF]"
                    : "text-[#A1A1A6] hover:text-white"
                }`}
              >
                1-tap sh
              </button>
              <button
                type="button"
                onClick={() => setCommandMode("curl")}
                className={`whitespace-nowrap rounded-full px-2.5 py-1 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2997FF] ${
                  commandMode === "curl"
                    ? "bg-[#1D1D1F] text-[#2997FF]"
                    : "text-[#A1A1A6] hover:text-white"
                }`}
              >
                curl raw
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.pre
              key={`${commandMode}-${selectedAgent}-${scope}-${skill.slug}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="overflow-x-auto whitespace-pre-wrap break-all font-mono text-xs leading-relaxed text-white"
            >
              {commandText}
            </motion.pre>
          </AnimatePresence>
        </div>

        {/* Action Strip */}
        <div className="relative z-10 mt-4 flex flex-wrap gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleCopy}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#0071E3] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0077ED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy command</span>
              </>
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleLocalInstall}
            disabled={installing}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-[#2C2C2E] px-4 py-3 text-sm font-semibold text-white transition-colors hover:border-[#2997FF] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2997FF]"
          >
            <Sparkles className="h-4 w-4 text-[#2997FF]" aria-hidden="true" />
            <span>{installing ? "Installing" : "Install locally"}</span>
          </motion.button>

          <a
            href={`/api/skills/${skill.slug}/raw?track=1`}
            download={`${skill.slug}-SKILL.md`}
            aria-label={`Download ${skill.name} SKILL.md`}
            className="inline-flex items-center justify-center rounded-full border border-white/15 bg-[#2C2C2E] px-3.5 py-3 text-sm text-white transition-colors hover:border-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2997FF]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <AnimatePresence>
          {installNotice && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className={`relative z-10 mt-3 overflow-hidden break-all rounded-xl border px-3.5 py-2 font-mono text-xs ${
                installNotice.type === "ok"
                  ? "border-[#2997FF]/40 bg-[#0071E3]/10 text-[#2997FF]"
                  : "border-[#FF6B6B]/40 bg-[#FF6B6B]/10 text-[#FF8A80]"
              }`}
            >
              {installNotice.text}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
