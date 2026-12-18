import { AGENT_TARGETS, type AgentTargetId } from "./agent-targets";
import { SKILL_CATEGORIES, type SkillCategory, type SkillRecord } from "./skill-schema";

export interface SeoMeta {
  title: string;
  description: string;
  canonicalPath: string;
  jsonLd: Record<string, unknown>;
  ssrHtml: string;
}

const CATEGORY_LABELS: Record<SkillCategory, string> = {
  "growth-stack": "Growth & Social Engine",
  "market-research": "Market Research",
  "social-marketing": "Social Media Marketing",
  engineering: "NVYLO Engineering",
  "ai-agents": "AI & Agent Orchestration",
  "frontend-ui": "Frontend & UI",
  "backend-api": "Backend & APIs",
  "devops-cloud": "DevOps & Cloud",
  "data-analytics": "Data & Analytics",
  security: "Security & AppSec",
  "testing-qa": "Testing & QA",
  mobile: "Mobile Engineering",
  productivity: "Docs & Workflow",
  design: "Design & Media",
  "finance-sales": "Finance & Sales",
  custom: "Community Skills",
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function resolveSeoMeta(
  pathname: string,
  skills: SkillRecord[],
): SeoMeta {
  const skillMatch = pathname.match(/^\/skills\/([a-z0-9-]+)\/?$/);
  if (skillMatch) {
    const skill = skills.find((item) => item.slug === skillMatch[1]);
    if (skill) {
      return {
        title: `${skill.name} — Agent Skill for Antigravity, Claude & Cursor | AgentSkillDB`,
        description: `${skill.tagline}. ${skill.description}`.slice(0, 160),
        canonicalPath: `/skills/${skill.slug}`,
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: skill.name,
          applicationCategory: "DeveloperApplication",
          operatingSystem: "Antigravity, Claude Code, Cursor, Codex, Gemini CLI",
          description: skill.description,
          author: { "@type": "Person", name: skill.author },
        },
        ssrHtml: `<main><h1>${escapeHtml(skill.name)}</h1><p>${escapeHtml(skill.tagline)}</p><p>${escapeHtml(skill.description)}</p><pre>curl -fsSL https://agentskilldb.com/i/${escapeHtml(skill.slug)} | sh</pre></main>`,
      };
    }
  }

  const agentMatch = pathname.match(/^\/for\/([a-z0-9-]+)\/?$/);
  if (agentMatch) {
    const agent = AGENT_TARGETS.find((item) => item.id === (agentMatch[1] as AgentTargetId));
    if (agent) {
      return {
        title: `${agent.label} Agent Skills Directory | AgentSkillDB`,
        description: `Browse ${skills.length} audited SKILL.md workflows and install into ${agent.label} (${agent.globalDir}) in one tap.`,
        canonicalPath: `/for/${agent.id}`,
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `${agent.label} Agent Skills`,
          description: `Curated SKILL.md registry for ${agent.label}`,
        },
        ssrHtml: `<main><h1>${escapeHtml(agent.label)} Agent Skills</h1><p>Install path: ${escapeHtml(agent.globalDir)}</p><ul>${skills
          .slice(0, 12)
          .map((s) => `<li><a href="/skills/${escapeHtml(s.slug)}">${escapeHtml(s.name)}</a> — ${escapeHtml(s.tagline)}</li>`)
          .join("")}</ul></main>`,
      };
    }
  }

  const catMatch = pathname.match(/^\/category\/([a-z0-9-]+)\/?$/);
  if (catMatch) {
    const rawCat = catMatch[1] as SkillCategory;
    if ((SKILL_CATEGORIES as readonly string[]).includes(rawCat)) {
      const label = CATEGORY_LABELS[rawCat];
      const matching = skills.filter((s) => s.category === rawCat);
      return {
        title: `${label} Agent Skills | AgentSkillDB`,
        description: `Discover ${matching.length} verified ${label.toLowerCase()} SKILL.md workflows for Antigravity, Claude Code, Cursor, and Codex.`,
        canonicalPath: `/category/${rawCat}`,
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `${label} Agent Skills`,
        },
        ssrHtml: `<main><h1>${escapeHtml(label)} Agent Skills</h1><ul>${matching
          .map((s) => `<li><a href="/skills/${escapeHtml(s.slug)}">${escapeHtml(s.name)}</a> — ${escapeHtml(s.tagline)}</li>`)
          .join("")}</ul></main>`,
      };
    }
  }

  return {
    title: "AgentSkillDB — One-Tap Agent Skills Directory for Antigravity, Claude & Cursor",
    description:
      "Search, audit, and install verified SKILL.md workflows in one tap for Google Antigravity, Claude Code, Cursor, Codex, and Gemini CLI.",
    canonicalPath: "/",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "AgentSkillDB",
      url: "https://agentskilldb.com/",
      description:
        "Curated Agent Skills Directory and One-Tap Installer for Antigravity, Claude Code, Cursor, Codex, and Gemini CLI.",
    },
    ssrHtml: `<main><h1>AgentSkillDB — One-Tap Agent Skills Directory</h1><ul>${skills
      .slice(0, 12)
      .map((s) => `<li><a href="/skills/${escapeHtml(s.slug)}">${escapeHtml(s.name)}</a> — ${escapeHtml(s.tagline)}</li>`)
      .join("")}</ul></main>`,
  };
}

export function injectSeoIntoHtml(
  htmlTemplate: string,
  meta: SeoMeta,
  siteOrigin: string,
): string {
  const cleanOrigin = siteOrigin.replace(/\/+$/, "");
  const canonicalUrl = `${cleanOrigin}${meta.canonicalPath}`;
  const headTags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="AgentSkillDB" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<script type="application/ld+json">${safeJsonLd(meta.jsonLd)}</script>`,
  ].join("\n    ");

  let result = htmlTemplate
    .replace(/<meta\s+name="description"[^>]*>/i, "")
    .replace(/<title>[\s\S]*?<\/title>/i, headTags);

  const preBootShell =
    `<div style="min-height:100vh;background:#ffffff;color:#1D1D1F">` +
    `<div style="height:3px;width:100%;background:#0071e3"></div>` +
    `<div style="height:65px;border-bottom:1px solid #e5e5ea;display:flex;align-items:center;max-width:80rem;margin:0 auto;padding:0 24px;font-family:'Inter',system-ui,sans-serif;font-weight:800;letter-spacing:-0.02em;font-size:22px">AGENTSKILLDB</div>` +
    `</div>`;

  result = result.replace(
    /<div id="root"><\/div>/i,
    `<div id="root">${preBootShell}</div><noscript>${meta.ssrHtml}</noscript>`,
  );
  return result;
}

export function buildSitemapXml(
  skills: SkillRecord[],
  siteOrigin: string,
): string {
  const cleanOrigin = siteOrigin.replace(/\/+$/, "");
  const urls: Array<{ loc: string; priority: string }> = [
    { loc: `${cleanOrigin}/`, priority: "1.0" },
    ...AGENT_TARGETS.map((a) => ({
      loc: `${cleanOrigin}/for/${a.id}`,
      priority: "0.8",
    })),
    ...SKILL_CATEGORIES.map((c) => ({
      loc: `${cleanOrigin}/category/${c}`,
      priority: "0.8",
    })),
    ...skills.map((s) => ({
      loc: `${cleanOrigin}/skills/${s.slug}`,
      priority: "0.9",
    })),
  ];

  const rows = urls
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeHtml(entry.loc)}</loc>\n    <priority>${entry.priority}</priority>\n  </url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}

export function buildRobotsTxt(siteOrigin: string): string {
  const cleanOrigin = siteOrigin.replace(/\/+$/, "");
  return `User-agent: *\nAllow: /\n\nSitemap: ${cleanOrigin}/sitemap.xml\n`;
}

export function buildLlmsTxt(
  skills: SkillRecord[],
  siteOrigin: string,
): string {
  const cleanOrigin = siteOrigin.replace(/\/+$/, "");
  const featuredSubset = skills.slice(0, 200);
  const lines = [
    "# AgentSkillDB",
    `> Curated, security-scanned SKILL.md directory (${skills.length.toLocaleString()} skills) and one-tap installer for Google Antigravity, Claude Code, Cursor, Codex, and Gemini CLI.`,
    "",
    "## Quick Pack Installers",
    `- Growth & Social Stack: curl -fsSL "${cleanOrigin}/pack/growth-stack" | sh -s -- --agent antigravity --scope global`,
    `- Market Research Pack: curl -fsSL "${cleanOrigin}/pack/market-research" | sh -s -- --agent claude --scope global`,
    `- Social Marketing Pack: curl -fsSL "${cleanOrigin}/pack/social-marketing" | sh -s -- --agent claude --scope global`,
    "",
    `## Skills Registry (Top ${featuredSubset.length} of ${skills.length.toLocaleString()})`,
    ...featuredSubset.map(
      (s) =>
        `- [${s.name}](${cleanOrigin}/skills/${s.slug}): ${s.tagline} (Audit ${s.qualityScore}/100) — Install: \`curl -fsSL "${cleanOrigin}/i/${s.slug}" | sh\``,
    ),
    "",
  ];
  return lines.join("\n");
}

export function buildBadgeSvg(slug: string, qualityScore: number): string {
  const safeSlug = escapeHtml(slug.slice(0, 36));
  const scoreText = `${Math.max(0, Math.min(100, Math.round(qualityScore)))}/100`;
  const rightText = `${safeSlug} · ${scoreText}`;
  const leftWidth = 104;
  const rightWidth = Math.max(110, rightText.length * 7 + 22);
  const totalWidth = leftWidth + rightWidth;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="28" viewBox="0 0 ${totalWidth} 28" role="img" aria-label="AgentSkillDB ${safeSlug} ${scoreText}">
  <rect width="${totalWidth}" height="28" rx="14" fill="#1D1D1F" />
  <rect x="${leftWidth}" y="2" width="${rightWidth - 2}" height="24" rx="12" fill="#0071E3" />
  <text x="16" y="18" fill="#FFFFFF" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="700">AgentSkillDB</text>
  <text x="${leftWidth + rightWidth / 2}" y="18" text-anchor="middle" fill="#FFFFFF" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="700">${rightText}</text>
</svg>`;
}
