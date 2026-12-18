import { describe, expect, it } from "vitest";
import { SEED_SKILLS } from "@/lib/seed-skills";
import {
  buildBadgeSvg,
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  injectSeoIntoHtml,
  resolveSeoMeta,
} from "@/lib/seo";

describe("seo helpers", () => {
  it("resolves tailored SEO metadata for home, skill, agent, and category paths", () => {
    const home = resolveSeoMeta("/", SEED_SKILLS);
    expect(home.title).toContain("AgentSkillDB");
    expect(home.canonicalPath).toBe("/");

    const skillMeta = resolveSeoMeta("/skills/outlier-post-finder", SEED_SKILLS);
    expect(skillMeta.title).toContain("outlier-post-finder");
    expect(skillMeta.canonicalPath).toBe("/skills/outlier-post-finder");
    expect(skillMeta.ssrHtml).toContain("outlier-post-finder");

    const agentMeta = resolveSeoMeta("/for/antigravity", SEED_SKILLS);
    expect(agentMeta.title).toContain("Google Antigravity");
    expect(agentMeta.canonicalPath).toBe("/for/antigravity");

    const catMeta = resolveSeoMeta("/category/market-research", SEED_SKILLS);
    expect(catMeta.title).toContain("Market Research");
    expect(catMeta.canonicalPath).toBe("/category/market-research");
  });

  it("injects escaped meta tags, JSON-LD, and SSR content into HTML template", () => {
    const template = `<!doctype html><html><head><title>Old</title><meta name="description" content="Old" /></head><body><div id="root"></div></body></html>`;
    const meta = resolveSeoMeta("/skills/mkt-research", SEED_SKILLS);
    const out = injectSeoIntoHtml(template, meta, "https://agentskilldb.com");

    expect(out).toContain("mkt-research");
    expect(out).toContain("https://agentskilldb.com/skills/mkt-research");
    expect(out).toContain("application/ld+json");
    expect(out).toContain("market intelligence");
    expect(out).toContain("<noscript><main>");
    expect(out).not.toContain('<div id="root"><main>');
    expect(out).not.toContain('content="Old"');
  });

  it("generates valid sitemap.xml and robots.txt for all skills and agents", () => {
    const xml = buildSitemapXml(SEED_SKILLS, "https://agentskilldb.com");
    expect(xml).toContain("<urlset");
    expect(xml).toContain("https://agentskilldb.com/skills/mkt-research");
    expect(xml).toContain("https://agentskilldb.com/for/claude");
    expect(xml).toContain("https://agentskilldb.com/category/social-marketing");

    const robots = buildRobotsTxt("https://agentskilldb.com");
    expect(robots).toContain("Sitemap: https://agentskilldb.com/sitemap.xml");

    const llms = buildLlmsTxt(SEED_SKILLS, "https://agentskilldb.com");
    expect(llms).toContain("# AgentSkillDB");
    expect(llms).toContain("/pack/growth-stack");
    expect(llms).toContain("/i/mkt-research");
  });

  it("renders a valid XSS-safe SVG badge for a skill", () => {
    const svg = buildBadgeSvg("mkt-research", 98);
    expect(svg).toContain("<svg");
    expect(svg).toContain("AgentSkillDB");
    expect(svg).toContain("mkt-research");
    expect(svg).toContain("98/100");
  });
});
