"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
} from "framer-motion";
import {
  AlertCircle,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  Eye,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import {
  AGENT_TARGETS,
  buildOneTapScriptCommand,
  type AgentTargetId,
  type InstallScope,
} from "@/lib/agent-targets";
import type { SkillCategory, SkillRecord } from "@/lib/skill-schema";
import { AgentDock } from "./AgentDock";
import { AuthModal, GoogleMark, type ClientUser } from "./AuthModal";
import { PublishModal } from "./PublishModal";
import { SkillDrawer } from "./SkillDrawer";
import { SkillShotThumb } from "./SkillShotThumb";

export interface CatalogStatsMeta {
  totalCatalog: number;
  totalMatching: number;
  totalInstalls: number;
  totalPages: number;
}

interface MarketplaceAppProps {
  initialSkills: SkillRecord[];
  initialStats?: CatalogStatsMeta;
}

type FilterTabId = SkillCategory | "all" | "saved";

const CATEGORY_TABS: Array<{ id: FilterTabId; label: string }> = [
  { id: "all", label: "All Skills" },
  { id: "growth-stack", label: "Upgraded Growth Stack" },
  { id: "market-research", label: "Market Research" },
  { id: "social-marketing", label: "Social Marketing" },
  { id: "engineering", label: "NVYLO Engineering" },
  { id: "custom", label: "Community" },
  { id: "saved", label: "Saved" },
];

const PIPELINE_SLUGS = [
  "mkt-research",
  "mkt-social-intel",
  "mkt-social-engine",
  "mkt-verify-gate",
] as const;

function QualityRing({ score }: { score: number }) {
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (score / 100) * circumference;

  return (
    <div
      className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center"
      title={`NVYLO Audit Score: ${score}/100`}
    >
      <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="3"
        />
        <motion.circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke="#D8FF00"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          whileInView={{ strokeDashoffset: dashOffset }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute font-mono text-[10px] font-bold text-white">
        {score}
      </span>
    </div>
  );
}

const PAGE_SIZE = 48;

export function MarketplaceApp({
  initialSkills,
  initialStats,
}: MarketplaceAppProps) {
  const [skills, setSkills] = useState<SkillRecord[]>(initialSkills);
  const [selectedAgent, setSelectedAgent] =
    useState<AgentTargetId>("antigravity");
  const [scope, setScope] = useState<InstallScope>("global");
  const [category, setCategory] = useState<FilterTabId>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialStats?.totalPages ?? 1);
  const [totalMatching, setTotalMatching] = useState(
    initialStats?.totalMatching ?? initialSkills.length,
  );
  const [totalCatalog, setTotalCatalog] = useState(
    initialStats?.totalCatalog ?? initialSkills.length,
  );
  const [totalInstallsGlobal, setTotalInstallsGlobal] = useState(
    initialStats?.totalInstalls ??
      initialSkills.reduce((sum, item) => sum + item.installs, 0),
  );
  const [dockSlug, setDockSlug] = useState<string>(
    initialSkills[0]?.slug ?? "mkt-research",
  );
  const [inspectedSkill, setInspectedSkill] = useState<SkillRecord | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<ClientUser | null>(null);
  const [googleOAuthConfigured, setGoogleOAuthConfigured] = useState(false);
  const [studioFallbackEnabled, setStudioFallbackEnabled] = useState(true);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("http://localhost:3100");

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (query === "" && category === "all" && page === 1 && initialStats) {
      setSkills(initialSkills);
      setTotalPages(initialStats.totalPages);
      setTotalMatching(initialStats.totalMatching);
      setTotalCatalog(initialStats.totalCatalog);
      setTotalInstallsGlobal(initialStats.totalInstalls);
    }
  }, [initialSkills, initialStats, query, category, page]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
      const path = window.location.pathname;
      const skillMatch = path.match(/^\/skills\/([a-z0-9-]+)\/?$/);
      if (skillMatch) {
        const targetSlug = skillMatch[1];
        const found = initialSkills.find((s) => s.slug === targetSlug);
        if (found) {
          setDockSlug(found.slug);
          setInspectedSkill(found);
        } else {
          fetch(`/api/skills/${targetSlug}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { skill?: SkillRecord } | null) => {
              if (data?.skill) {
                setDockSlug(data.skill.slug);
                setInspectedSkill(data.skill);
              }
            })
            .catch(() => {});
        }
      }
      const agentMatch = path.match(/^\/for\/([a-z0-9-]+)\/?$/);
      if (agentMatch) {
        const target = AGENT_TARGETS.find((a) => a.id === agentMatch[1]);
        if (target) setSelectedAgent(target.id);
      }
      const catMatch = path.match(/^\/category\/([a-z0-9-]+)\/?$/);
      if (catMatch) {
        const foundCat = CATEGORY_TABS.find((t) => t.id === catMatch[1]);
        if (foundCat) setCategory(foundCat.id);
      }
    }
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            authenticated?: boolean;
            user?: ClientUser | null;
            googleOAuthConfigured?: boolean;
            studioFallbackEnabled?: boolean;
          } | null,
        ) => {
          if (!data) return;
          setCurrentUser(data.user ?? null);
          setGoogleOAuthConfigured(Boolean(data.googleOAuthConfigured));
          setStudioFallbackEnabled(data.studioFallbackEnabled !== false);
        },
      )
      .catch(() => {});
  }, []);

  const fetchCatalogPage = useCallback(
    async (opts?: { q?: string; cat?: FilterTabId; p?: number }) => {
      const targetQ = opts?.q ?? query;
      const targetCat = opts?.cat ?? category;
      const targetPage = opts?.p ?? page;

      if (targetCat === "saved" && (!currentUser || currentUser.bookmarks.length === 0)) {
        setSkills([]);
        setTotalMatching(0);
        setTotalPages(1);
        return;
      }

      setLoading(true);
      setFetchError(null);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: String(PAGE_SIZE),
          category: targetCat,
        });
        if (targetQ.trim()) params.set("q", targetQ.trim());
        if (targetCat === "saved" && currentUser?.bookmarks.length) {
          params.set("slugs", currentUser.bookmarks.join(","));
        }
        const res = await fetch(`/api/skills?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
          skills: SkillRecord[];
          total?: number;
          totalCatalog?: number;
          totalInstalls?: number;
          totalPages?: number;
        };
        setSkills(data.skills);
        setTotalMatching(data.total ?? data.skills.length);
        if (typeof data.totalCatalog === "number") {
          setTotalCatalog(data.totalCatalog);
        }
        if (typeof data.totalInstalls === "number") {
          setTotalInstallsGlobal(data.totalInstalls);
        }
        setTotalPages(data.totalPages ?? 1);
      } catch {
        setFetchError("Could not refresh the marketplace catalog.");
      } finally {
        setLoading(false);
      }
    },
    [query, category, page, currentUser],
  );

  const refreshSkills = useCallback(() => {
    void fetchCatalogPage();
  }, [fetchCatalogPage]);

  const didQueryMount = useRef(false);

  useEffect(() => {
    if (!didQueryMount.current) {
      didQueryMount.current = true;
      return;
    }
    const timer = setTimeout(() => {
      void fetchCatalogPage();
    }, 120);
    return () => clearTimeout(timer);
  }, [query, category, page, fetchCatalogPage]);

  const filteredSkills = skills;

  const dockSkill = useMemo(
    () =>
      skills.find((s) => s.slug === dockSlug) ??
      initialSkills.find((s) => s.slug === dockSlug) ??
      skills[0] ??
      initialSkills[0],
    [skills, initialSkills, dockSlug],
  );

  const pipelineSkills = useMemo(
    () =>
      PIPELINE_SLUGS.map(
        (slug) =>
          skills.find((s) => s.slug === slug) ??
          initialSkills.find((s) => s.slug === slug),
      ).filter((s): s is SkillRecord => Boolean(s)),
    [skills, initialSkills],
  );

  const totalInstalls = totalInstallsGlobal;

  const handleCopyOneTap = async (slug: string) => {
    const cmd = buildOneTapScriptCommand({
      slug,
      agent: selectedAgent,
      scope,
      origin,
    });
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 1600);
    } catch {
      setDockSlug(slug);
    }
  };

  const handleLocalInstallSuccess = (slug: string, installs: number) => {
    setSkills((prev) =>
      prev.map((item) => (item.slug === slug ? { ...item, installs } : item)),
    );
    setInspectedSkill((prev) =>
      prev && prev.slug === slug ? { ...prev, installs } : prev,
    );
  };

  const handlePublished = (created: SkillRecord) => {
    setSkills((prev) => {
      const exists = prev.some((item) => item.slug === created.slug);
      if (!exists) {
        setTotalCatalog((c) => c + 1);
        setTotalMatching((c) => c + 1);
      }
      return exists
        ? prev.map((item) => (item.slug === created.slug ? created : item))
        : [created, ...prev];
    });
    setDockSlug(created.slug);
    setCategory("all");
    setQuery("");
    setPage(1);
  };

  const handleToggleBookmark = async (slug: string) => {
    if (!currentUser) {
      setAuthReason("Sign in with Google to save skills to your account.");
      setAuthOpen(true);
      return;
    }
    try {
      const res = await fetch("/api/account/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (res.status === 401) {
        setAuthReason("Session expired. Sign in with Google to save skills.");
        setAuthOpen(true);
        return;
      }
      const data = (await res.json()) as { bookmarks?: string[] };
      if (res.ok && Array.isArray(data.bookmarks)) {
        setCurrentUser((prev) =>
          prev ? { ...prev, bookmarks: data.bookmarks! } : prev,
        );
      }
    } catch {
      // ignore transient bookmark network failure
    }
  };

  const handleDeleteOwnedSkill = async (slug: string) => {
    try {
      const res = await fetch(`/api/skills/${slug}`, { method: "DELETE" });
      if (!res.ok) return;
      setSkills((prev) => prev.filter((item) => item.slug !== slug));
      if (dockSlug === slug) {
        setDockSlug("mkt-research");
      }
    } catch {
      // ignore transient delete network failure
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setCurrentUser(null);
    setAccountMenuOpen(false);
    if (category === "saved") setCategory("all");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-clip bg-white text-[#111111]">
        {/* Top Nike Volt scroll progress hairline */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left bg-[#D8FF00]"
        />

        {/* Dribbble-style Clean White Header */}
        <header className="sticky top-0 z-40 border-b border-[#E4E4E7] bg-white/95">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
            <a
              href="#"
              className="flex shrink-0 items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#111111] text-[#D8FF00]">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M5 17L11 7L14.5 12.5L19 6"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="19" cy="17" r="2.2" fill="#FFFFFF" />
                </svg>
              </span>
              <span className="font-display text-2xl font-extrabold uppercase tracking-tight text-[#111111]">
                AgentSkillDB
              </span>
            </a>

            {/* Centered Dribbble Search Pill */}
            <div className="hidden max-w-md flex-1 items-center rounded-full bg-[#F5F5F7] py-1.5 pl-4 pr-1.5 ring-1 ring-transparent transition-all focus-within:bg-white focus-within:ring-[#111111] md:flex">
              <input
                type="search"
                aria-label="Quick search skills"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                  if (e.target.value.trim()) {
                    document
                      .getElementById("catalog")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                placeholder="What agent skill are you looking for?"
                className="min-w-0 flex-1 rounded-full bg-transparent px-2 py-1 text-sm text-[#111111] placeholder:text-[#71717A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
              />
              <span className="mr-2 rounded-full bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-[#52525B]">
                {AGENT_TARGETS.find((a) => a.id === selectedAgent)?.shortLabel}
              </span>
              <a
                href="#catalog"
                aria-label="Jump to search results"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#111111] text-[#D8FF00] transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-3 sm:gap-5"
            >
              <a
                href="#growth-pipeline"
                className="hidden text-sm font-semibold text-[#52525B] transition-colors hover:text-[#111111] lg:inline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
              >
                Growth Drop
              </a>
              <a
                href="#catalog"
                className="hidden text-sm font-semibold text-[#52525B] transition-colors hover:text-[#111111] sm:inline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
              >
                Explore
              </a>

              {currentUser ? (
                <div className="relative">
                  <button
                    type="button"
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-[#F5F5F7] py-1.5 pl-1.5 pr-3 text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                  >
                    {currentUser.avatarUrl ? (
                      <img
                        src={currentUser.avatarUrl}
                        alt={`${currentUser.name} avatar`}
                        className="h-6 w-6 rounded-full object-cover"
                      />
                    ) : (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#111111] font-mono text-[10px] font-bold uppercase text-[#D8FF00]">
                        {currentUser.name.slice(0, 2)}
                      </span>
                    )}
                    <span className="hidden max-w-[110px] truncate sm:inline">
                      {currentUser.name}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#52525B]" aria-hidden="true" />
                  </button>

                  {accountMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-[#E4E4E7] bg-white p-3 shadow-xl"
                    >
                      <div className="border-b border-[#E4E4E7] pb-2.5">
                        <p className="truncate text-sm font-bold text-[#111111]">
                          {currentUser.name}
                        </p>
                        <p className="truncate font-mono text-[11px] text-[#52525B]">
                          {currentUser.email}
                        </p>
                        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#F5F5F7] px-2 py-0.5 font-mono text-[10px] font-medium text-[#111111]">
                          <GoogleMark className="h-3 w-3" />
                          {currentUser.provider === "google"
                            ? "Google OAuth"
                            : "Google Studio Session"}
                        </span>
                      </div>

                      <div className="mt-2 space-y-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setCategory("saved");
                            setAccountMenuOpen(false);
                            document
                              .getElementById("catalog")
                              ?.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F5F5F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                        >
                          <span>Saved Skills</span>
                          <span className="rounded-full bg-[#111111] px-2 py-0.5 font-mono text-[10px] text-[#D8FF00]">
                            {currentUser.bookmarks.length}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FF5C33]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                        >
                          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthReason(null);
                    setAuthOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-bold text-[#111111] transition-colors hover:border-[#111111] sm:px-4 sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                >
                  <GoogleMark className="h-3.5 w-3.5" />
                  <span>Sign in</span>
                </button>
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setPublishOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#27272A] sm:px-5 sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4 text-[#D8FF00]" aria-hidden="true" />
                <span>Publish Skill</span>
              </motion.button>
            </nav>
          </div>
        </header>

        <main>
          {/* Nike × Dribbble Editorial Split Hero */}
          <section className="editorial-grid relative overflow-hidden border-b border-[#E4E4E7] bg-white">
            <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="min-w-0 space-y-6 lg:col-span-6"
              >
                {/* Dribbble-style Segmented Mode Pill */}
                <div className="inline-flex items-center gap-1 rounded-full bg-[#F5F5F7] p-1">
                  <span className="rounded-full bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#111111] shadow-xs">
                    One-Tap Install
                  </span>
                  <button
                    type="button"
                    onClick={() => setPublishOpen(true)}
                    className="rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#52525B] transition-colors hover:text-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                  >
                    Publish Studio
                  </button>
                </div>

                <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.94] tracking-tight text-[#111111] sm:text-6xl lg:text-7xl">
                  One-Tap Agent Skills for Any Runtime
                </h1>

                <p className="max-w-[54ch] text-base leading-relaxed text-[#52525B] sm:text-lg">
                  Publish audited SKILL.md playbooks and drop them straight into
                  Google Antigravity, Claude Code, Cursor, Codex, or Gemini CLI
                  with a single command or local click.
                </p>

                <div className="flex flex-wrap gap-3">
                  <a
                    href="#catalog"
                    className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-7 py-3.5 text-sm font-bold text-white transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                  >
                    <span>Browse Skills</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setPublishOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-[#F5F5F7] px-6 py-3.5 text-sm font-bold text-[#111111] transition-colors hover:border-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>Open Publish Studio</span>
                  </button>
                </div>

                {/* Editorial Telemetry Row */}
                <div className="grid grid-cols-3 gap-6 border-t border-[#E4E4E7] pt-6">
                  <div>
                    <p className="font-display text-3xl font-extrabold text-[#111111]">
                      {totalCatalog.toLocaleString()}
                    </p>
                    <p className="text-xs font-medium text-[#52525B]">
                      Audited Drops
                    </p>
                  </div>
                  <div>
                    <p className="font-display text-3xl font-extrabold text-[#111111]">
                      {AGENT_TARGETS.length}
                    </p>
                    <p className="text-xs font-medium text-[#52525B]">
                      Agent Runtimes
                    </p>
                  </div>
                  <div>
                    <p className="font-display text-3xl font-extrabold text-[#111111]">
                      {totalInstalls.toLocaleString()}
                    </p>
                    <p className="text-xs font-medium text-[#52525B]">
                      Total Installs
                    </p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.08, ease: "easeOut" }}
                className="min-w-0 lg:col-span-6"
              >
                {dockSkill && (
                  <AgentDock
                    skill={dockSkill}
                    selectedAgent={selectedAgent}
                    onSelectAgent={setSelectedAgent}
                    scope={scope}
                    onScopeChange={setScope}
                    origin={origin}
                    onLocalInstallSuccess={handleLocalInstallSuccess}
                  />
                )}
              </motion.div>
            </div>
          </section>

          {/* Inverted Pitch-Black Nike Campaign Chapter */}
          <section
            id="growth-pipeline"
            className="bg-[#111111] py-14 text-white sm:py-16"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#1C1D22] px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[#D8FF00]">
                    Featured Release
                  </span>
                  <h2 className="mt-3 font-display text-4xl font-extrabold uppercase leading-none tracking-tight text-white sm:text-5xl">
                    Chained Market Research &amp; Social Engine
                  </h2>
                  <p className="mt-2 max-w-[62ch] text-sm text-[#A1A1AA]">
                    Four consolidated NVYLO-grade marketing skills wired in
                    sequence so buyer quotes flow directly into zero-slop social
                    campaigns.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCategory("growth-stack");
                    document
                      .getElementById("catalog")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#D8FF00] px-5 py-2.5 text-xs font-bold text-[#111111] transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>Filter Growth Stack</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {pipelineSkills.map((item, idx) => (
                  <motion.article
                    key={item.slug}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.3, delay: idx * 0.06 }}
                    whileHover={{ y: -4 }}
                    className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#1C1D22] p-5 transition-colors hover:border-[#D8FF00]/60"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#111111] px-3 py-1 font-mono text-[11px] font-semibold text-[#D8FF00]">
                          Stage {idx + 1}
                        </span>
                        <QualityRing score={item.qualityScore} />
                      </div>
                      <h3 className="mt-4 font-display text-2xl font-bold uppercase tracking-tight text-white">
                        {item.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                        {item.tagline}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setDockSlug(item.slug);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="flex-1 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#111111] transition-colors hover:bg-[#D8FF00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF00]"
                      >
                        Load in Dock
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectedSkill(item)}
                        aria-label={`Inspect ${item.name}`}
                        className="rounded-full border border-white/15 bg-[#111111] p-2 text-white transition-colors hover:border-[#D8FF00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF00]"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </motion.article>
                ))}
              </div>
            </div>
          </section>

          {/* Dribbble Shot Gallery Index */}
          <section id="catalog" className="bg-white py-14 sm:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h2 className="font-display text-4xl font-extrabold uppercase leading-none tracking-tight text-[#111111] sm:text-5xl">
                    Skill Gallery
                  </h2>
                  <p className="mt-2 text-sm text-[#52525B]">
                    Browse verified skills like design shots, preview specs, and
                    deploy to any runtime in one tap.
                  </p>
                </div>

                {/* Search + Refresh */}
                <div className="flex w-full items-center gap-2 lg:w-auto">
                  <div className="relative flex-1 lg:w-80">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      aria-label="Search skills"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Search market research, tiktok, peach..."
                      className="w-full rounded-full border border-[#E4E4E7] bg-[#F5F5F7] py-2.5 pl-10 pr-4 text-sm text-[#111111] placeholder:text-[#71717A] focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={refreshSkills}
                    aria-label="Refresh skill catalog"
                    className="rounded-full border border-[#E4E4E7] bg-[#F5F5F7] p-2.5 text-[#111111] transition-colors hover:bg-[#E4E4E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              {/* Dribbble Pill Filter Bar */}
              <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] pb-5">
                <div
                  role="tablist"
                  aria-label="Skill categories"
                  className="flex flex-wrap gap-2"
                >
                  {CATEGORY_TABS.map((tab) => {
                    const active = category === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setCategory(tab.id);
                          setPage(1);
                        }}
                        className={`relative rounded-full px-4 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${
                          active
                            ? "text-white"
                            : "bg-[#F5F5F7] text-[#52525B] hover:text-[#111111]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="category-tab"
                            transition={{
                              type: "spring",
                              stiffness: 400,
                              damping: 30,
                            }}
                            className="absolute inset-0 rounded-full bg-[#111111]"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex max-w-full flex-wrap items-center gap-2 text-xs">
                  <label
                    htmlFor="catalog-agent-select"
                    className="font-semibold text-[#52525B]"
                  >
                    Install target:
                  </label>
                  <select
                    id="catalog-agent-select"
                    value={selectedAgent}
                    onChange={(e) =>
                      setSelectedAgent(e.target.value as AgentTargetId)
                    }
                    className="max-w-full rounded-full border border-[#E4E4E7] bg-[#F5F5F7] px-3.5 py-2 font-mono text-xs font-medium text-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                  >
                    {AGENT_TARGETS.map((target) => (
                      <option key={target.id} value={target.id}>
                        {target.label} ({scope})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Error State */}
              {fetchError && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FF5C33]/40 bg-[#FF5C33]/10 p-4 text-sm text-[#B91C1C]">
                  <span className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    {fetchError}
                  </span>
                  <button
                    type="button"
                    onClick={refreshSkills}
                    className="rounded-full bg-[#111111] px-4 py-1.5 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                  >
                    Retry Fetch
                  </button>
                </div>
              )}

              {/* Loading Skeletons */}
              {loading && (
                <div
                  className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3"
                  aria-busy="true"
                >
                  {[0, 1, 2].map((card) => (
                    <div
                      key={card}
                      className="aspect-[4/3] animate-pulse rounded-2xl bg-[#F5F5F7]"
                    />
                  ))}
                </div>
              )}

              {/* Empty State */}
              {!loading && filteredSkills.length === 0 && (
                <div className="mt-8 rounded-3xl bg-[#F5F5F7] p-12 text-center">
                  <p className="font-display text-2xl font-bold uppercase text-[#111111]">
                    {category === "saved" && !currentUser
                      ? "Sign in to view saved skills"
                      : category === "saved"
                        ? "No saved skills yet"
                        : "No matching skills found"}
                  </p>
                  <p className="mt-1 text-sm text-[#52525B]">
                    {category === "saved" && !currentUser
                      ? "Connect your Google account to bookmark skills across sessions."
                      : category === "saved"
                        ? "Tap the bookmark button on any skill card to save it here."
                        : "Try clearing your search query or switching back to all categories."}
                  </p>
                  {category === "saved" && !currentUser ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthReason(null);
                        setAuthOpen(true);
                      }}
                      className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                    >
                      <GoogleMark className="h-3.5 w-3.5" />
                      <span>Sign in with Google</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setCategory("all");
                      }}
                      className="mt-5 rounded-full bg-[#111111] px-5 py-2.5 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              )}

              {/* Dribbble 3-Column Visual Shot Grid */}
              {!loading && filteredSkills.length > 0 && (
                <div className="mt-8 grid gap-x-7 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredSkills.map((skill) => {
                    const isCopied = copiedSlug === skill.slug;
                    const isDocked = dockSlug === skill.slug;
                    const isBookmarked =
                      currentUser?.bookmarks.includes(skill.slug) ?? false;
                    const isOwner = Boolean(
                      currentUser &&
                        skill.ownerId &&
                        skill.ownerId === currentUser.id,
                    );
                    return (
                      <article
                        key={skill.slug}
                        className="flex min-w-0 flex-col"
                      >
                        {/* 4:3 Dribbble Shot Media Frame */}
                        <div
                          className={`group/shot relative aspect-[4/3] w-full min-w-0 overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_22px_45px_-16px_rgba(17,17,17,0.28)] ${
                            isDocked
                              ? "ring-2 ring-[#111111] ring-offset-2"
                              : "ring-1 ring-[#E4E4E7]"
                          }`}
                        >
                          <SkillShotThumb skill={skill} />
                        </div>

                        {/* Dribbble Compact Creator Row + Bookmark */}
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#111111] font-mono text-[11px] font-bold uppercase text-[#D8FF00]">
                              {skill.author.slice(0, 2)}
                            </span>
                            <h3 className="truncate text-sm font-bold text-[#111111]">
                              {skill.name}
                            </h3>
                            {skill.verified && (
                              <ShieldCheck
                                className="h-3.5 w-3.5 shrink-0 text-[#111111]"
                                aria-label="Verified skill"
                              />
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              aria-label={`Save ${skill.name}`}
                              aria-pressed={isBookmarked}
                              onClick={() => handleToggleBookmark(skill.slug)}
                              className={`rounded-full p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${
                                isBookmarked
                                  ? "bg-[#111111] text-[#D8FF00]"
                                  : "text-[#52525B] hover:bg-[#F5F5F7] hover:text-[#111111]"
                              }`}
                            >
                              <Bookmark
                                className={`h-3.5 w-3.5 ${isBookmarked ? "fill-current" : ""}`}
                                aria-hidden="true"
                              />
                            </button>
                            <span className="font-mono text-xs text-[#52525B]">
                              {skill.installs.toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            onClick={() => handleCopyOneTap(skill.slug)}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#111111] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#D8FF00] hover:text-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>1-Tap Add</span>
                              </>
                            )}
                          </motion.button>

                          <button
                            type="button"
                            onClick={() => {
                              setDockSlug(skill.slug);
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E4E4E7] bg-[#F5F5F7] px-3 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                          >
                            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Dock</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setInspectedSkill(skill)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-semibold text-[#52525B] transition-colors hover:border-[#111111] hover:text-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Inspect</span>
                          </button>

                          {isOwner && (
                            <button
                              type="button"
                              aria-label={`Delete ${skill.name}`}
                              onClick={() => handleDeleteOwnedSkill(skill.slug)}
                              className="inline-flex items-center rounded-full border border-[#FF5C33]/40 bg-[#FF5C33]/10 p-2 text-[#B91C1C] transition-colors hover:bg-[#FF5C33] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Catalog Pagination Controls */}
              {!loading && totalMatching > 0 && (
                <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#E4E4E7] pt-6">
                  <p className="font-mono text-xs text-[#52525B]">
                    Showing {(page - 1) * PAGE_SIZE + 1}–
                    {Math.min(page * PAGE_SIZE, totalMatching)} of{" "}
                    {totalMatching.toLocaleString()} skills
                  </p>
                  {totalPages > 1 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => {
                          setPage((p) => Math.max(1, p - 1));
                          document
                            .getElementById("catalog")
                            ?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="rounded-full border border-[#E4E4E7] bg-[#F5F5F7] px-4 py-2 text-xs font-bold text-[#111111] transition-colors hover:border-[#111111] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                      >
                        Previous
                      </button>
                      <span className="px-2 font-mono text-xs font-semibold text-[#111111]">
                        Page {page} / {totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={page >= totalPages}
                        onClick={() => {
                          setPage((p) => Math.min(totalPages, p + 1));
                          document
                            .getElementById("catalog")
                            ?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="rounded-full bg-[#111111] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#D8FF00] hover:text-[#111111] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </main>

        <footer className="border-t border-[#E4E4E7] bg-[#111111] py-10 text-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 text-xs text-[#A1A1AA] sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="font-mono text-white">
                AgentSkillDB (agentskilldb.com) — Built with NVYLO Architecture &amp; Verification Gates
              </p>
              <nav aria-label="Runtime directories" className="flex flex-wrap gap-3 font-mono">
                {AGENT_TARGETS.map((target) => (
                  <a
                    key={target.id}
                    href={`/for/${target.id}`}
                    className="hover:text-[#D8FF00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF00]"
                  >
                    /{target.id}
                  </a>
                ))}
                <a
                  href="/sitemap.xml"
                  className="hover:text-[#D8FF00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8FF00]"
                >
                  sitemap.xml
                </a>
              </nav>
            </div>
            <p className="font-mono text-[#71717A]">
              Compatible with Antigravity, Claude Code, Cursor, Codex, and Gemini CLI
            </p>
          </div>
        </footer>

        <SkillDrawer
          skill={inspectedSkill}
          selectedAgent={selectedAgent}
          scope={scope}
          origin={origin}
          onClose={() => {
            setInspectedSkill(null);
            if (
              typeof window !== "undefined" &&
              window.location.pathname.startsWith("/skills/")
            ) {
              window.history.replaceState(null, "", "/");
            }
          }}
          onLocalInstallSuccess={handleLocalInstallSuccess}
        />

        <PublishModal
          open={publishOpen}
          currentUser={currentUser}
          onClose={() => setPublishOpen(false)}
          onPublished={handlePublished}
        />

        <AuthModal
          open={authOpen}
          googleOAuthConfigured={googleOAuthConfigured}
          studioFallbackEnabled={studioFallbackEnabled}
          reasonMessage={authReason}
          onClose={() => setAuthOpen(false)}
          onSignedIn={(user) => {
            setCurrentUser(user);
            setAuthReason(null);
          }}
        />
      </div>
    </MotionConfig>
  );
}
