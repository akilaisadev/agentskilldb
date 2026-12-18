"use client";

import { useCallback, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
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
  const cardRef = useRef<HTMLDivElement>(null);
  const [commandMode, setCommandMode] = useState<"curl" | "script">("script");
  const [copied, setCopied] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installNotice, setInstallNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const rotateX = useSpring(useTransform(mouseY, [0, 1], [5, -5]), {
    stiffness: 260,
    damping: 26,
  });
  const rotateY = useSpring(useTransform(mouseX, [0, 1], [-6, 6]), {
    stiffness: 260,
    damping: 26,
  });

  const sheenX = useTransform(mouseX, [0, 1], ["0%", "100%"]);
  const sheenY = useTransform(mouseY, [0, 1], ["0%", "100%"]);
  const spotlight = useMotionTemplate`radial-gradient(460px circle at ${sheenX} ${sheenY}, rgba(216, 255, 0, 0.14), transparent 65%)`;

  const handleMouseMove = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const rect = cardRef.current?.getBoundingClientRect();
      if (!rect) return;
      mouseX.set((event.clientX - rect.left) / rect.width);
      mouseY.set((event.clientY - rect.top) / rect.height);
    },
    [mouseX, mouseY],
  );

  const handleMouseLeave = useCallback(() => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  }, [mouseX, mouseY]);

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
        setInstallNotice({
          type: "err",
          text: data.error ?? "Local install failed.",
        });
      } else {
        setInstallNotice({
          type: "ok",
          text: `Written to ${data.path}`,
        });
        if (typeof data.installs === "number") {
          onLocalInstallSuccess(skill.slug, data.installs);
        }
      }
    } catch {
      setInstallNotice({
        type: "err",
        text: "Network error reaching local install endpoint.",
      });
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div
      style={{ perspective: 1200 }}
      className="relative w-full"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div
        ref={cardRef}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="relative overflow-hidden rounded-3xl bg-[#111111] p-6 text-white shadow-[0_28px_70px_-18px_rgba(17,17,17,0.42)] sm:p-7"
      >
        <motion.div
          aria-hidden="true"
          style={{ background: spotlight }}
          className="pointer-events-none absolute inset-0"
        />

        {/* Top Drop Header */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#A1A1AA]">
              <Zap className="h-3.5 w-3.5 text-[#D8FF00]" aria-hidden="true" />
              <span>Active Drop</span>
            </div>
            <p className="mt-1 truncate font-display text-2xl font-bold uppercase tracking-tight text-white">
              {skill.name}
            </p>
          </div>

          <div
            role="group"
            aria-label="Installation scope"
            className="inline-flex rounded-full border border-white/10 bg-[#1C1D22] p-1"
          >
            {(["global", "project"] as const).map((item) => {
              const active = scope === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onScopeChange(item)}
                  className={`relative flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF00] ${
                    active ? "text-[#111111]" : "text-[#A1A1AA] hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="dock-scope-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#D8FF00]"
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
          <div className="mb-2 flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Target Agent Runtime</span>
            <span className="font-mono text-white">{activeTarget.vendor}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {AGENT_TARGETS.map((target) => {
              const active = target.id === selectedAgent;
              return (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => onSelectAgent(target.id)}
                  className={`relative rounded-full border px-2 py-2 text-center text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF00] ${
                    active
                      ? "border-[#D8FF00] text-[#111111]"
                      : "border-white/10 bg-[#1C1D22] text-[#A1A1AA] hover:border-white/25 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="hero-agent-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[#D8FF00]"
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
        <div className="relative z-10 mt-4 rounded-2xl border border-white/10 bg-[#1C1D22] p-3">
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#A1A1AA]">
            <span className="rounded-full bg-[#111111] px-2.5 py-0.5 text-white">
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
                  fill="#D8FF00"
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
            <span className="max-w-[56%] truncate rounded-full bg-[#111111] px-2.5 py-0.5 text-[#D8FF00]">
              {installPath}
            </span>
          </div>
        </div>

        {/* One-Tap Command Output */}
        <div className="relative z-10 mt-3 rounded-2xl border border-white/10 bg-[#1C1D22] p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-mono text-xs text-[#A1A1AA]">
              <Terminal className="h-3.5 w-3.5 text-[#D8FF00]" aria-hidden="true" />
              <span>One-Tap CLI Command</span>
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setCommandMode("script")}
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF00] ${
                  commandMode === "script"
                    ? "bg-[#111111] text-[#D8FF00]"
                    : "text-[#A1A1AA] hover:text-white"
                }`}
              >
                1-tap sh
              </button>
              <button
                type="button"
                onClick={() => setCommandMode("curl")}
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF00] ${
                  commandMode === "curl"
                    ? "bg-[#111111] text-[#D8FF00]"
                    : "text-[#A1A1AA] hover:text-white"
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
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#D8FF00] px-5 py-3 text-sm font-bold text-[#111111] transition-colors hover:bg-[#e5ff4d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Copied Command</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy One-Tap Command</span>
              </>
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleLocalInstall}
            disabled={installing}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-[#1C1D22] px-4 py-3 text-sm font-semibold text-white transition-colors hover:border-[#D8FF00] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF00]"
          >
            <Sparkles className="h-4 w-4 text-[#D8FF00]" aria-hidden="true" />
            <span>{installing ? "Installing..." : "Install Locally"}</span>
          </motion.button>

          <a
            href={`/api/skills/${skill.slug}/raw?track=1`}
            download={`${skill.slug}-SKILL.md`}
            aria-label={`Download ${skill.name} SKILL.md`}
            className="inline-flex items-center justify-center rounded-full border border-white/15 bg-[#1C1D22] px-3.5 py-3 text-sm text-white transition-colors hover:border-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF00]"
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
                  ? "border-[#D8FF00]/40 bg-[#D8FF00]/10 text-[#D8FF00]"
                  : "border-[#FF5C33]/40 bg-[#FF5C33]/10 text-[#FF5C33]"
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
