"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Lenis from "lenis";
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
  Download,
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
import {
  getSeededInstallCount,
  type SkillCategory,
  type SkillRecord,
} from "@/lib/skill-schema";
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
  { id: "ai-agents", label: "AI & Agents" },
  { id: "engineering", label: "NVYLO Engineering" },
  { id: "frontend-ui", label: "Frontend & UI" },
  { id: "backend-api", label: "Backend & APIs" },
  { id: "devops-cloud", label: "DevOps & Cloud" },
  { id: "data-analytics", label: "Data & Analytics" },
  { id: "security", label: "Security" },
  { id: "testing-qa", label: "Testing & QA" },
  { id: "mobile", label: "Mobile" },
  { id: "design", label: "Design & Media" },
  { id: "productivity", label: "Docs & Workflow" },
  { id: "finance-sales", label: "Finance & Sales" },
  { id: "custom", label: "Community" },
  { id: "saved", label: "Saved" },
];

const PIPELINE_SLUGS = [
  "mkt-research",
  "mkt-social-intel",
  "mkt-social-engine",
  "mkt-verify-gate",
] as const;

const formatCompact = (n: number) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);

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
          stroke="#2997FF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          whileInView={{ strokeDashoffset: dashOffset }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute font-mono text-[10px] font-semibold text-white">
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

  // Lenis smooth scrolling (skipped for reduced-motion; paused while an overlay is open).
  const lenisRef = useRef<Lenis | null>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.11, anchors: true });
    lenisRef.current = lenis;
    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);
  const overlayOpen = authOpen || publishOpen || inspectedSkill !== null;
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (overlayOpen) lenis.stop();
    else lenis.start();
  }, [overlayOpen]);

  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) lenisRef.current.scrollTo(el, { offset: -8 });
    else el.scrollIntoView({ behavior: "smooth" });
  };
  const scrollToTop = () => {
    if (lenisRef.current) lenisRef.current.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [navHidden, setNavHidden] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const [currentUser, setCurrentUser] = useState<ClientUser | null>(null);
  const [googleOAuthConfigured, setGoogleOAuthConfigured] = useState(false);
  const [studioFallbackEnabled, setStudioFallbackEnabled] = useState(true);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const bookmarksRef = useRef<string[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("http://localhost:3100");

  // Close the account menu when tapping/clicking anywhere else, or pressing Escape.
  useEffect(() => {
    if (!accountMenuOpen) return;
    const onPointerDown = (event: Event) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccountMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("click", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("click", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [accountMenuOpen]);

  // Hide the header while scrolling down, bring it back on any upward scroll.
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastY;
      if (Math.abs(dy) < 8) return;
      setNavHidden(dy > 0 && y > 96);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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

      const savedSlugs = bookmarksRef.current;
      if (targetCat === "saved" && savedSlugs.length === 0) {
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
        if (targetCat === "saved" && savedSlugs.length) {
          params.set("slugs", savedSlugs.join(","));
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
    [query, category, page],
  );

  const savedKey = currentUser?.bookmarks.join(",") ?? "";
  useEffect(() => {
    if (pendingSavesRef.current === 0) bookmarksRef.current = currentUser?.bookmarks ?? [];
  }, [savedKey]); // eslint-disable-line react-hooks/exhaustive-deps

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

  // Only the Saved tab depends on which skills are saved; every other tab stays untouched.
  const didSavedMount = useRef(false);
  useEffect(() => {
    if (!didSavedMount.current) {
      didSavedMount.current = true;
      return;
    }
    if (category === "saved") void fetchCatalogPage();
  }, [savedKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live counts: poll a tiny stats endpoint and patch only the numbers that changed,
  // so cards never re-render or flicker.
  const visibleSlugsKey = skills.map((item) => item.slug).join(",");
  useEffect(() => {
    if (!visibleSlugsKey) return;
    let stopped = false;
    const pull = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/stats?slugs=${encodeURIComponent(visibleSlugsKey)}`, {
          cache: "no-store",
        });
        if (!res.ok || stopped) return;
        const data = (await res.json()) as {
          stats?: Record<string, { saves: number; installs: number }>;
        };
        const latest = data.stats ?? {};
        if (pendingSavesRef.current > 0) return; // our own taps are still in flight
        let gained = 0;
        setSkills((prev) => {
          let changed = false;
          const next = prev.map((item) => {
            const n = latest[item.slug];
            if (n && (n.saves !== item.saves || n.installs !== item.installCount)) {
              changed = true;
              gained += n.saves - (item.saves ?? n.saves);
              return { ...item, saves: n.saves, installCount: n.installs };
            }
            return item;
          });
          return changed ? next : prev;
        });
        setInspectedSkill((prev) => {
          const n = prev ? latest[prev.slug] : undefined;
          return prev && n && (n.saves !== prev.saves || n.installs !== prev.installCount)
            ? { ...prev, saves: n.saves, installCount: n.installs }
            : prev;
        });
        if (gained !== 0) setTotalInstallsGlobal((t) => t + gained);
      } catch {
        // transient network failure: try again on the next tick
      }
    };
    void pull();
    const timer = window.setInterval(pull, 12000);
    const onVisible = () => void pull();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [visibleSlugsKey]);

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
      prev.map((item) =>
        item.slug === slug
          ? {
              ...item,
              installs,
              installCount:
                (item.installCount ?? getSeededInstallCount(item)) + 1,
            }
          : item,
      ),
    );
    setInspectedSkill((prev) =>
      prev && prev.slug === slug
        ? {
            ...prev,
            installs,
            installCount:
              (prev.installCount ?? getSeededInstallCount(prev)) + 1,
          }
        : prev,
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

  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const pendingSavesRef = useRef(0);

  const handleToggleBookmark = (slug: string) => {
    if (!currentUser) {
      setAuthReason("Sign in with Google to save skills to your account.");
      setAuthOpen(true);
      return;
    }
    const wantSaved = !bookmarksRef.current.includes(slug);
    const apply = (list: string[]) =>
      setCurrentUser((prev) => (prev ? { ...prev, bookmarks: list } : prev));

    // Flip instantly (icon and the Saved count) and keep the ref current for rapid taps.
    const optimistic = wantSaved
      ? [slug, ...bookmarksRef.current.filter((b) => b !== slug)]
      : bookmarksRef.current.filter((b) => b !== slug);
    bookmarksRef.current = optimistic;
    apply(optimistic);
    const bump = (d: number) => {
      const patch = <T extends { slug: string; saves?: number }>(item: T): T =>
        item.slug === slug ? { ...item, saves: Math.max(0, (item.saves ?? 0) + d) } : item;
      setSkills((prev) => prev.map(patch));
      setInspectedSkill((prev) => (prev ? patch(prev) : prev));
    };
    bump(wantSaved ? 1 : -1);

    pendingSavesRef.current += 1;
    // One request at a time, in tap order, so a slow reply can never overwrite a newer tap.
    saveQueueRef.current = saveQueueRef.current.then(async () => {
      try {
        const res = await fetch("/api/account/bookmarks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug, saved: wantSaved }),
        });
        if (res.status === 401) {
          setAuthReason("Session expired. Sign in with Google to save skills.");
          setAuthOpen(true);
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { bookmarks?: string[] };
        // Only trust the server's list once nothing newer is waiting behind this request.
        if (pendingSavesRef.current === 1 && Array.isArray(data.bookmarks)) {
          bookmarksRef.current = data.bookmarks;
          apply(data.bookmarks);
        }
      } catch {
        // Undo just this tap, keeping any newer ones.
        bump(wantSaved ? -1 : 1);
        const reverted = wantSaved
          ? bookmarksRef.current.filter((b) => b !== slug)
          : [slug, ...bookmarksRef.current.filter((b) => b !== slug)];
        bookmarksRef.current = reverted;
        apply(reverted);
      } finally {
        pendingSavesRef.current -= 1;
      }
    });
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
      <div className="min-h-screen overflow-x-clip bg-white text-[#1D1D1F]">
        {/* Scroll progress hairline */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left bg-[#0071E3]"
        />

        {/* Header */}
        <header
          className={`sticky top-0 z-40 border-b border-[#E5E5EA] bg-white/95 backdrop-blur transition-transform duration-300 ease-out motion-reduce:transition-none focus-within:translate-y-0 ${
            navHidden && !accountMenuOpen ? "-translate-y-full" : "translate-y-0"
          }`}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-3.5">
            <a
              href="#"
              aria-label="AgentSkillDB home"
              className="flex shrink-0 items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1D1D1F] text-[#2997FF]">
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
              <span className="font-display hidden text-lg font-semibold text-[#1D1D1F] min-[380px]:inline sm:text-xl">
                AgentSkillDB
              </span>
            </a>

            {/* Search */}
            <div className="hidden max-w-md flex-1 items-center rounded-full bg-[#F5F5F7] py-1.5 pl-4 pr-1.5 ring-1 ring-transparent transition-all focus-within:bg-white focus-within:ring-[#1D1D1F] md:flex">
              <input
                type="search"
                aria-label="Quick search skills"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                  if (e.target.value.trim()) {
                    scrollToId("catalog");
                  }
                }}
                placeholder="What agent skill are you looking for?"
                className="min-w-0 flex-1 rounded-full bg-transparent px-2 py-1 text-sm text-[#1D1D1F] placeholder:text-[#6E6E73] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
              />
              <span className="mr-2 rounded-full bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-[#6E6E73]">
                {AGENT_TARGETS.find((a) => a.id === selectedAgent)?.shortLabel}
              </span>
              <a
                href="#catalog"
                aria-label="Jump to search results"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1D1D1F] text-[#2997FF] transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-2 sm:gap-5"
            >
              <a
                href="#growth-pipeline"
                className="hidden text-sm font-semibold text-[#6E6E73] transition-colors hover:text-[#1D1D1F] lg:inline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
              >
                Growth Drop
              </a>
              <a
                href="#catalog"
                className="hidden text-sm font-semibold text-[#6E6E73] transition-colors hover:text-[#1D1D1F] sm:inline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
              >
                Explore
              </a>

              {currentUser ? (
                <div className="relative" ref={accountMenuRef}>
                  <button
                    type="button"
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-2 rounded-full border border-[#E5E5EA] bg-[#F5F5F7] py-1.5 pl-1.5 pr-3 text-xs font-semibold text-[#1D1D1F] transition-colors hover:border-[#1D1D1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                  >
                    {currentUser.avatarUrl ? (
                      <img
                        src={currentUser.avatarUrl}
                        alt={`${currentUser.name} avatar`}
                        className="h-6 w-6 rounded-full object-cover"
                      />
                    ) : (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1D1D1F] font-mono text-[10px] font-semibold text-[#2997FF]">
                        {currentUser.name.slice(0, 2)}
                      </span>
                    )}
                    <span className="hidden max-w-[110px] truncate sm:inline">
                      {currentUser.name}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#6E6E73]" aria-hidden="true" />
                  </button>

                  {accountMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-[#E5E5EA] bg-white p-3 shadow-xl"
                    >
                      <div className="border-b border-[#E5E5EA] pb-2.5">
                        <p className="truncate text-sm font-semibold text-[#1D1D1F]">
                          {currentUser.name}
                        </p>
                        <p className="truncate font-mono text-[11px] text-[#6E6E73]">
                          {currentUser.email}
                        </p>
                        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#F5F5F7] px-2 py-0.5 font-mono text-[10px] font-medium text-[#1D1D1F]">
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
                            scrollToId("catalog");
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                        >
                          <span>Saved Skills</span>
                          <span className="rounded-full bg-[#1D1D1F] px-2 py-0.5 font-mono text-[10px] text-[#2997FF]">
                            {currentUser.bookmarks.length}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#D70015]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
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
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#E5E5EA] bg-white px-3.5 py-2 text-xs font-semibold text-[#1D1D1F] transition-colors hover:border-[#1D1D1F] sm:px-4 sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                >
                  <GoogleMark className="hidden h-3.5 w-3.5 sm:block" />
                  <span>Sign in</span>
                </button>
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setPublishOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#1D1D1F] px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#27272A] sm:px-5 sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F] focus-visible:ring-offset-2"
              >
                <Plus className="hidden h-4 w-4 sm:block" aria-hidden="true" />
                <span>Publish Skill</span>
              </motion.button>
            </nav>
          </div>
        </header>

        <main>
          {/* Hero: one idea, one action, then the product */}
          <section className="border-b border-[#E5E5EA] bg-white">
            <div className="mx-auto max-w-5xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="mx-auto max-w-3xl text-center"
              >
                <h1 className="font-display text-[2.75rem] font-semibold leading-[1.05] text-[#1D1D1F] sm:text-6xl lg:text-7xl">
                  One-tap agent skills for any runtime.
                </h1>

                <p className="mx-auto mt-6 max-w-[52ch] text-lg leading-relaxed text-[#6E6E73] sm:text-xl">
                  Install audited SKILL.md playbooks in Antigravity, Claude
                  Code, Cursor, Codex, or Gemini CLI with a single command.
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                  <a
                    href="#catalog"
                    className="inline-flex min-h-11 items-center rounded-full bg-[#0071E3] px-6 py-2.5 text-base font-medium text-white transition-colors hover:bg-[#0077ED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] focus-visible:ring-offset-2"
                  >
                    Browse skills
                  </a>
                  <button
                    type="button"
                    onClick={() => setPublishOpen(true)}
                    className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-base font-medium text-[#0071E3] transition-colors hover:text-[#0077ED] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3]"
                  >
                    Publish a skill
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.06, ease: "easeOut" }}
                className="mx-auto mt-14 min-w-0 max-w-4xl"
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

              <dl className="mx-auto mt-12 grid max-w-2xl grid-cols-3 gap-6 text-center">
                <div>
                  <dd className="font-display text-2xl text-[#1D1D1F] sm:text-3xl">
                    {totalCatalog.toLocaleString()}
                  </dd>
                  <dt className="mt-1 text-sm text-[#6E6E73]">Skills</dt>
                </div>
                <div>
                  <dd className="font-display text-2xl text-[#1D1D1F] sm:text-3xl">
                    {AGENT_TARGETS.length}
                  </dd>
                  <dt className="mt-1 text-sm text-[#6E6E73]">Runtimes</dt>
                </div>
                <div>
                  <dd className="font-display text-2xl text-[#1D1D1F] sm:text-3xl">
                    {formatCompact(totalInstalls)}
                  </dd>
                  <dt className="mt-1 text-sm text-[#6E6E73]">Saves</dt>
                </div>
              </dl>
            </div>
          </section>

          {/* Featured release */}
          <section
            id="growth-pipeline"
            className="bg-[#F5F5F7] py-16 sm:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#6E6E73]">Featured release</p>
                  <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-[#1D1D1F] sm:text-5xl">
                    Chained Market Research &amp; Social Engine
                  </h2>
                  <p className="mt-3 max-w-[60ch] text-base text-[#6E6E73]">
                    Four consolidated NVYLO-grade marketing skills wired in
                    sequence so buyer quotes flow directly into zero-slop social
                    campaigns.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCategory("growth-stack");
                    scrollToId("catalog");
                  }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#1D1D1F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] focus-visible:ring-offset-2"
                >
                  <span>View growth stack</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-8 grid gap-4 md:grid-cols-3">
                {pipelineSkills.map((item, idx) => (
                  <motion.article
                    key={item.slug}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.3, delay: idx * 0.06 }}
                                        className="flex flex-col justify-between rounded-[20px] bg-white p-6 transition-shadow hover:shadow-[0_6px_24px_rgba(0,0,0,0.08)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#F5F5F7] px-3 py-1 text-xs font-medium text-[#6E6E73]">
                          Stage {idx + 1}
                        </span>
                        <QualityRing score={item.qualityScore} />
                      </div>
                      <h3 className="mt-4 font-display text-xl text-[#1D1D1F]">
                        {item.name}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#6E6E73]">
                        {item.tagline}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDockSlug(item.slug);
                          scrollToTop();
                        }}
                        className="min-h-10 flex-1 rounded-full bg-[#0071E3] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0077ED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] focus-visible:ring-offset-2"
                      >
                        Load in dock
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectedSkill(item)}
                        aria-label={`Inspect ${item.name}`}
                        className="grid h-10 w-10 place-items-center rounded-full bg-[#F5F5F7] text-[#1D1D1F] transition-colors hover:bg-[#E5E5EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3]"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </motion.article>
                ))}
              </div>
            </div>
          </section>

          {/* Skill gallery */}
          <section id="catalog" className="bg-white py-14 sm:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h2 className="font-display text-4xl font-semibold leading-none tracking-tight text-[#1D1D1F] sm:text-5xl">
                    Skill Gallery
                  </h2>
                  <p className="mt-2 text-base text-[#6E6E73]">
                    Browse verified skills and install them in one tap.
                  </p>
                </div>

                {/* Search + Refresh */}
                <div className="flex w-full items-center gap-2 lg:w-auto">
                  <div className="relative flex-1 lg:w-80">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6E73]"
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
                      className="w-full rounded-full border border-[#E5E5EA] bg-[#F5F5F7] py-2.5 pl-10 pr-4 text-sm text-[#1D1D1F] placeholder:text-[#6E6E73] focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={refreshSkills}
                    aria-label="Refresh skill catalog"
                    className="rounded-full border border-[#E5E5EA] bg-[#F5F5F7] p-2.5 text-[#1D1D1F] transition-colors hover:bg-[#E5E5EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              {/* Category filters */}
              <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5EA] pb-5">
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
                        className={`relative rounded-full px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F] ${
                          active
                            ? "text-white"
                            : "bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F]"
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
                            className="absolute inset-0 rounded-full bg-[#1D1D1F]"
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
                    className="font-semibold text-[#6E6E73]"
                  >
                    Install target:
                  </label>
                  <select
                    id="catalog-agent-select"
                    value={selectedAgent}
                    onChange={(e) =>
                      setSelectedAgent(e.target.value as AgentTargetId)
                    }
                    className="max-w-full rounded-full border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2 font-mono text-xs font-medium text-[#1D1D1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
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
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D70015]/40 bg-[#D70015]/10 p-4 text-sm text-[#B91C1C]">
                  <span className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    {fetchError}
                  </span>
                  <button
                    type="button"
                    onClick={refreshSkills}
                    className="rounded-full bg-[#1D1D1F] px-4 py-1.5 text-xs font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                  >
                    Retry Fetch
                  </button>
                </div>
              )}

              {/* Loading Skeletons */}
              {loading && skills.length === 0 && (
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
                  <p className="font-display text-2xl font-semibold text-[#1D1D1F]">
                    {category === "saved" && !currentUser
                      ? "Sign in to view saved skills"
                      : category === "saved"
                        ? "No saved skills yet"
                        : "No matching skills found"}
                  </p>
                  <p className="mt-1 text-sm text-[#6E6E73]">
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
                      className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#1D1D1F] px-5 py-2.5 text-xs font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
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
                      className="mt-5 rounded-full bg-[#1D1D1F] px-5 py-2.5 text-xs font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              )}

              {/* Skill grid */}
              {filteredSkills.length > 0 && (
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
                        {/* Preview frame */}
                        <div
                          className={`group/shot relative aspect-[4/3] w-full min-w-0 overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_22px_45px_-16px_rgba(17,17,17,0.28)] ${
                            isDocked
                              ? "ring-2 ring-[#1D1D1F] ring-offset-2"
                              : "ring-1 ring-[#E5E5EA]"
                          }`}
                        >
                          <SkillShotThumb skill={skill} />
                        </div>

                        {/* Creator row and bookmark */}
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F5F5F7] text-[11px] font-semibold text-[#1D1D1F]">
                              {skill.author.slice(0, 2)}
                            </span>
                            <h3 className="truncate text-sm font-semibold text-[#1D1D1F]">
                              {skill.name}
                            </h3>
                            {skill.verified && (
                              <ShieldCheck
                                className="h-3.5 w-3.5 shrink-0 text-[#1D1D1F]"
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
                              className={`rounded-full p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F] ${
                                isBookmarked
                                  ? "bg-[#0071E3] text-white"
                                  : "text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
                              }`}
                            >
                              <Bookmark
                                className={`h-3.5 w-3.5 ${isBookmarked ? "fill-current" : ""}`}
                                aria-hidden="true"
                              />
                            </button>
                            <span
                              className="font-mono text-xs text-[#6E6E73]"
                              title="Saves"
                              aria-label={`${(skill.saves ?? skill.installs).toLocaleString()} saves`}
                            >
                              {(skill.saves ?? skill.installs).toLocaleString()}
                            </span>
                            <span
                              className="inline-flex items-center gap-1 font-mono text-xs text-[#6E6E73]"
                              title="Installs"
                              aria-label={`${(skill.installCount ?? getSeededInstallCount(skill)).toLocaleString()} installs`}
                            >
                              <Download className="h-3 w-3" aria-hidden="true" />
                              {(skill.installCount ?? getSeededInstallCount(skill)).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            onClick={() => handleCopyOneTap(skill.slug)}
                            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0071E3] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0077ED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] focus-visible:ring-offset-2"
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Add</span>
                              </>
                            )}
                          </motion.button>

                          <button
                            type="button"
                            onClick={() => {
                              setDockSlug(skill.slug);
                              scrollToTop();
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2 text-xs font-semibold text-[#1D1D1F] transition-colors hover:border-[#1D1D1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                          >
                            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Dock</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setInspectedSkill(skill)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E5E5EA] bg-white px-3 py-2 text-xs font-semibold text-[#6E6E73] transition-colors hover:border-[#1D1D1F] hover:text-[#1D1D1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Inspect</span>
                          </button>

                          {isOwner && (
                            <button
                              type="button"
                              aria-label={`Delete ${skill.name}`}
                              onClick={() => handleDeleteOwnedSkill(skill.slug)}
                              className="inline-flex items-center rounded-full border border-[#D70015]/40 bg-[#D70015]/10 p-2 text-[#B91C1C] transition-colors hover:bg-[#D70015] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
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
              {totalMatching > 0 && (
                <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E5EA] pt-6">
                  <p className="font-mono text-xs text-[#6E6E73]">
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
                          scrollToId("catalog");
                        }}
                        className="rounded-full border border-[#E5E5EA] bg-[#F5F5F7] px-4 py-2 text-xs font-semibold text-[#1D1D1F] transition-colors hover:border-[#1D1D1F] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                      >
                        Previous
                      </button>
                      <span className="px-2 font-mono text-xs font-semibold text-[#1D1D1F]">
                        Page {page} / {totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={page >= totalPages}
                        onClick={() => {
                          setPage((p) => Math.min(totalPages, p + 1));
                          scrollToId("catalog");
                        }}
                        className="rounded-full bg-[#1D1D1F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0077ED] hover:text-[#1D1D1F] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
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

        <footer className="border-t border-[#E5E5EA] bg-[#F5F5F7] py-10">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 text-sm text-[#6E6E73] sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="font-medium text-[#1D1D1F]">AgentSkillDB</p>
              <nav aria-label="Runtime directories" className="flex flex-wrap gap-x-5 gap-y-2">
                {AGENT_TARGETS.map((target) => (
                  <a
                    key={target.id}
                    href={`/for/${target.id}`}
                    className="transition-colors hover:text-[#1D1D1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3]"
                  >
                    {target.label}
                  </a>
                ))}
                <a
                  href="/sitemap.xml"
                  className="transition-colors hover:text-[#1D1D1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3]"
                >
                  Sitemap
                </a>
              </nav>
            </div>
            <p>Works with Antigravity, Claude Code, Cursor, Codex, and Gemini CLI.</p>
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
