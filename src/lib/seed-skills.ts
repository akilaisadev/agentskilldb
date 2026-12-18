import type { SkillRecord } from "./skill-schema";

const NOW = "2026-12-18T10:30:00.000Z";

export const SEED_SKILLS: SkillRecord[] = [
  {
    slug: "mkt-research",
    name: "mkt-research",
    description:
      "Upgraded evidence-backed market research, JTBD synthesis, competitor teardowns, and assumption-labeled TAM/SAM/SOM sizing for Antigravity and Claude.",
    tagline: "Zero-hallucination market intelligence & JTBD engine",
    category: "growth-stack",
    author: "nvylo-growth",
    sourceRepo: "nvylo/growth-suite",
    verified: true,
    featured: true,
    installs: 2480,
    tags: ["market-research", "jtbd", "tam-sam-som", "evidence-gate"],
    qualityScore: 98,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: mkt-research
description: >-
  Run evidence-backed market research, ICP analysis, competitor teardowns, and
  assumption-labeled TAM/SAM/SOM sizing. Use when validating a market, pricing,
  or positioning before writing copy or building product.
---

# Market Research & Evidence Engine

**Iron Law:** Never invent market sizes, competitor prices, or buyer pain points. Every factual claim carries \`[SOURCE: url|file]\` or \`[ESTIMATE: formula]\`.

## Keyless-First Data Tiering
1. **Tier 1 (APIs/MCP)**: Use Firecrawl, Apify, or Tavily if keys are configured.
2. **Tier 2 (Web/Browser)**: Inspect G2, Reddit, HN, pricing pages, and docs directly.
3. **Tier 3 (Offline)**: Synthesize pasted call transcripts, reviews, and support CSVs.

## Execution Workflow
1. Read \`.agents/marketing-context/product-marketing.md\` if present.
2. Extract verbatim Voice-of-Customer (VOC) pain points & switching triggers into \`.agents/marketing-context/voc-bank.md\`.
3. Build Competitive Matrix (honest strengths, real weaknesses, pricing model, ICP mismatch).
4. Compute bottom-up TAM/SAM/SOM with explicit conservative / base / upside assumptions.

## Verification Checklist
- [ ] Zero unsourced statistics or vague "growing rapidly" filler.
- [ ] At least 5 verbatim buyer quotes logged with source links.
- [ ] Deliverable ends with concrete positioning wedges to test.
`,
  },
  {
    slug: "mkt-social-intel",
    name: "mkt-social-intel",
    description:
      "Social intelligence radar combining outlier post detection, comment mining, ad-library teardown, and video transcript extraction across TikTok, IG, YouTube, X, and LinkedIn.",
    tagline: "Outlier hooks, comment mining & ad-library teardowns",
    category: "growth-stack",
    author: "nvylo-growth",
    sourceRepo: "nvylo/growth-suite",
    verified: true,
    featured: true,
    installs: 2140,
    tags: ["outlier-posts", "comment-mining", "ad-library", "social-intel"],
    qualityScore: 97,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: mkt-social-intel
description: >-
  Extract winning content mechanics, outlier hooks, comment objections, and
  active competitor ad patterns across TikTok, Instagram, YouTube, Reddit, X,
  and LinkedIn.
---

# Social Intelligence Radar

Analyze what actually outperforms a creator's baseline rather than sorting by vanity views.

## Core Modules
1. **Outlier Post Detection**: Compare engagement/views against the creator's trailing 20-post median to isolate 3x+ structural outliers.
2. **Comment Mining**: Pull recurring buyer objections, "how did you do X?" questions, and exact slang into \`voc-bank.md\`.
3. **Ad Library Teardown**: Cluster active Meta, LinkedIn, and Google ads by hook archetype, offer angle, CTA, and longevity (long-running = profitable).
4. **Transcript Intelligence**: Extract 3-second opening hooks, proof transitions, and retention loops from video transcripts.

## Verification Checklist
- [ ] Every outlier table includes baseline median vs outlier multiplier.
- [ ] Exact verbatim quotes preserved without sanitizing buyer language.
- [ ] Outputs actionable hook templates ready for \`mkt-social-engine\`.
`,
  },
  {
    slug: "mkt-social-engine",
    name: "mkt-social-engine",
    description:
      "Platform-native social media strategy and content atomization engine that turns VOC quotes and research into zero-slop posts for LinkedIn, X, TikTok, and Reddit.",
    tagline: "VOC-grounded social calendars & zero-slop content atoms",
    category: "growth-stack",
    author: "nvylo-growth",
    sourceRepo: "nvylo/growth-suite",
    verified: true,
    featured: true,
    installs: 1960,
    tags: ["social-content", "atomization", "linkedin", "tiktok", "x"],
    qualityScore: 96,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: mkt-social-engine
description: >-
  Plan platform-native social strategies and atomize research or long-form assets
  into high-retention LinkedIn posts, X threads, TikTok/Reels scripts, and Reddit
  discussions without AI writing clichés.
---

# Platform-Native Social Engine

Never draft social copy in a vacuum. Ground every post in verified buyer phrasing and platform distribution mechanics.

## Mandatory Pre-Flight
1. Load \`.agents/marketing-context/brand-voice.md\` and \`voc-bank.md\`.
2. Enforce the 40/25/25/10 pillar split: 40% proof/how-to, 25% contrarian/POV, 25% buyer-story/teardown, 10% direct offer.

## Platform Mechanics
- **LinkedIn**: Front-load tension in the first 190 chars before the fold; avoid outbound links in body text.
- **X / Threads**: One sharp idea per post; open with a specific number, artifact, or counter-intuitive claim.
- **Short-Form Video**: Write spoken 3-second hook + visual beat + mid-video pattern interrupt.

## Anti-Slop Gate
Reject drafts containing: "In today's fast-paced world", "It's not X, it's Y", "delve", "game-changer", or forced "Agree?" engagement bait. Verify with \`mkt-verify-gate\`.
`,
  },
  {
    slug: "mkt-verify-gate",
    name: "mkt-verify-gate",
    description:
      "Pre-publish marketing auditor gate returning SHIP, FIX, or BLOCK by checking citation traceability, AI writing clichés, platform fold limits, and claim accuracy.",
    tagline: "SHIP / FIX / BLOCK auditor for research & social copy",
    category: "growth-stack",
    author: "nvylo-growth",
    sourceRepo: "nvylo/growth-suite",
    verified: true,
    featured: false,
    installs: 1520,
    tags: ["auditor", "anti-slop", "verification", "qa-gate"],
    qualityScore: 99,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: mkt-verify-gate
description: >-
  Audit marketing research reports, landing copy, and social media posts before
  shipping. Returns SHIP, FIX, or BLOCK with exact line-level fixes.
---

# Marketing Verification Gate

**Iron Law:** No campaign or research report ships without passing evidence and voice checks.

## Audit Checks
1. **Evidence Check**: Any market size, percentage, or competitor claim without \`[SOURCE: ...]\` or \`[ESTIMATE: ...]\` triggers **BLOCK**.
2. **AI-Slop Scan**: Flag cliché phrases ("unlock", "elevate", "it's not X, it's Y", "let's dive in", emoji-bullet spam, excessive em-dashes).
3. **Platform Fit**: Verify LinkedIn hooks fit under 210 chars before fold and CTAs match brand voice.

## Output Verdict
Emit \`STATUS: SHIP | FIX | BLOCK\` followed by exact findings and rewritten replacements.
`,
  },
  {
    slug: "customer-research",
    name: "customer-research",
    description:
      "Synthesize customer interviews, G2 reviews, support tickets, surveys, and Reddit/HN discussions into Jobs-to-be-Done and Voice-of-Customer quote banks.",
    tagline: "Mine interviews, reviews & Reddit for JTBD and VOC quotes",
    category: "market-research",
    author: "coreyhaines31",
    sourceRepo: "coreyhaines31/marketingskills",
    verified: true,
    featured: true,
    installs: 3890,
    tags: ["voc", "jtbd", "interviews", "g2", "reddit"],
    qualityScore: 94,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: customer-research
description: >-
  Run, analyze, or synthesize customer research from transcripts, surveys,
  reviews, support tickets, and online communities to extract JTBD, pain points,
  and verbatim customer language.
---

# Customer Research & VOC Synthesis

Turn raw qualitative feedback into structured messaging ammo.

## Workflow
1. Check \`.agents/product-marketing.md\` for current ICP assumptions.
2. Categorize raw quotes by: Trigger Event, Desired Outcome, Friction/Objection, and Switching Cost.
3. Preserve exact customer phrasing—never paraphrase gritty complaints into corporate jargon.
4. Output a ranked VOC Quote Bank with frequency counts and messaging implications.

## Verification
Confirm every theme is backed by at least 2 direct customer quotes or ticket references.
`,
  },
  {
    slug: "market-research",
    name: "market-research",
    description:
      "Consulting-grade market intelligence using Porter's Five Forces, PESTLE, SWOT, TAM/SAM/SOM sizing, BCG Matrix, and competitive positioning maps.",
    tagline: "Porter's Five Forces, PESTLE, SWOT & TAM/SAM/SOM reports",
    category: "market-research",
    author: "thatrebeccarae",
    sourceRepo: "thatrebeccarae/claude-marketing",
    verified: true,
    featured: false,
    installs: 2710,
    tags: ["porters-five-forces", "pestle", "swot", "strategy"],
    qualityScore: 92,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: market-research
description: >-
  Generate consulting-grade market research reports using Porter's Five Forces,
  PESTLE, SWOT, TAM/SAM/SOM sizing, BCG Matrix, and competitive positioning maps.
---

# Strategic Market Research

Deliver boardroom-ready market diagnostics with clear strategic trade-offs.

## Analytical Frameworks
1. **Macro Scan (PESTLE)**: Regulatory, economic, tech-shift, and behavioral tailwinds/headwinds.
2. **Industry Structure (Porter's Five Forces)**: Buyer power, supplier leverage, threat of substitutes, new entrants, rivalry intensity.
3. **Market Sizing (TAM/SAM/SOM)**: Document top-down benchmarks alongside bottom-up unit economics.
4. **Positioning Map**: Plot top 5 competitors on the 2 axes buyers care about most.

## Verification
Ensure strategic recommendations tie directly to quantified findings in the sizing and rivalry sections.
`,
  },
  {
    slug: "market-research-reports",
    name: "market-research-reports",
    description:
      "Build evidence-traceable market research briefs with explicit citation tables, sensitivity bands, and assumption-driven sizing models.",
    tagline: "Evidence-traceable research briefs & sizing sensitivity",
    category: "market-research",
    author: "kalarislabs",
    sourceRepo: "kalarislabs/research-agent-skills",
    verified: true,
    featured: false,
    installs: 1640,
    tags: ["citations", "market-sizing", "sensitivity", "reports"],
    qualityScore: 95,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: market-research-reports
description: >-
  Author evidence-traceable market research reports with assumption-driven
  market sizing scenarios and full source citation ledgers.
---

# Evidence-Traceable Market Research Reports

Separate observed facts from modeling assumptions in every report.

## Rules
1. Tag every quantitative claim with its primary source URL, publication date, and sample scope.
2. Present market sizing in 3 explicit scenarios (Conservative / Base / Aggressive) with formula inputs shown.
3. Flag stale data (>18 months old) in a Risk & Caveats table.

## Verification
Run a final citation audit: zero orphaned numbers in the executive summary.
`,
  },
  {
    slug: "competitor-analysis",
    name: "competitor-analysis",
    description:
      "Benchmark competitor features, pricing tiers, positioning gaps, and build honest X-vs-Y and alternative comparison pages.",
    tagline: "Honest competitor teardowns & X-vs-Y comparison matrices",
    category: "market-research",
    author: "coreyhaines31",
    sourceRepo: "coreyhaines31/marketingskills",
    verified: true,
    featured: false,
    installs: 3120,
    tags: ["competitors", "pricing", "comparison-pages", "positioning"],
    qualityScore: 93,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: competitor-analysis
description: >-
  Benchmark competitors on features, pricing, positioning, and SEO gaps, and
  structure honest comparison or alternative pages grounded in product context.
---

# Competitor Analysis & Alternative Teardowns

Honesty builds buyer trust—acknowledge where competitors excel so evaluators believe your differentiators.

## Steps
1. Read \`.agents/product-marketing.md\` to anchor positioning.
2. Compare workflow fit, pricing model, onboarding speed, and real trade-offs (skip shallow checkmark tables).
3. Identify underserved buyer segments and migration triggers.

## Verification
Verify every competitor pricing tier and feature claim against current public docs before outputting.
`,
  },
  {
    slug: "apify-market-research",
    name: "apify-market-research",
    description:
      "Automate multi-platform web data extraction for competitor monitoring, review mining, and live SERP/market trend tracking.",
    tagline: "Automated multi-platform scraping for market intelligence",
    category: "market-research",
    author: "apify",
    sourceRepo: "apify/agent-skills",
    verified: true,
    featured: false,
    installs: 1875,
    tags: ["apify", "scraping", "serp", "reviews"],
    qualityScore: 91,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: apify-market-research
description: >-
  Run automated web extraction workflows for competitor tracking, review
  aggregation, and SERP trend analysis using Apify actors or fallback fetchers.
---

# Automated Market Research Scraping

Collect structured datasets from public directories, app stores, and search results.

## Steps
1. Define target URLs, extraction schema (fields, types), and deduplication keys.
2. Execute actor or structured crawl; normalize dates, ratings, and pricing currencies.
3. Export clean JSON/CSV summary plus top statistical takeaways.

## Verification
Check row count, null rate (<5% on key fields), and timestamp freshness before synthesis.
`,
  },
  {
    slug: "outlier-post-finder",
    name: "outlier-post-finder",
    description:
      "Identify posts, Reels, Shorts, and tweets that beat a creator's median baseline to surface repeatable viral hook mechanics.",
    tagline: "Spot 3x+ baseline outperformers across short & text feeds",
    category: "social-marketing",
    author: "ScrapeCreators",
    sourceRepo: "ScrapeCreators/social-media-research-skills",
    verified: true,
    featured: true,
    installs: 2890,
    tags: ["outliers", "hooks", "tiktok", "reels", "youtube"],
    qualityScore: 94,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: outlier-post-finder
description: >-
  Surface social posts, Reels, Shorts, and threads that significantly outperform
  a creator's normal baseline and extract repeatable hook structures.
---

# Outlier Post Finder

Raw view counts mislead when comparing mega-accounts to niche creators. Measure lift against the creator's own baseline.

## Steps
1. Compute trailing median views/engagement across recent 20–30 posts per creator.
2. Flag posts with >= 3.0x baseline lift as structural outliers.
3. Break down opening 3-second hook, visual format, topic tension, and CTA pattern.

## Verification
Include source URLs, baseline median, outlier score, and 3 adaptable hook templates.
`,
  },
  {
    slug: "comment-mining",
    name: "comment-mining",
    description:
      "Deep-mine TikTok, YouTube, Instagram, Reddit, and LinkedIn comment threads to extract buying intent, objections, and exact audience phrasing.",
    tagline: "Extract buying intent & objections from social comments",
    category: "social-marketing",
    author: "ScrapeCreators",
    sourceRepo: "ScrapeCreators/social-media-research-skills",
    verified: true,
    featured: false,
    installs: 2340,
    tags: ["comment-mining", "audience-language", "objections", "social-listening"],
    qualityScore: 93,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: comment-mining
description: >-
  Analyze social media comment sections across TikTok, YouTube, Instagram,
  Reddit, X, and LinkedIn to capture objections, questions, and buying intent.
---

# Social Comment Mining

Comment sections hold unfiltered buyer intent that polished surveys miss.

## Steps
1. Pull top comments sorted by likes and replies on outlier niche videos/posts.
2. Cluster into: High-Intent Buying Questions, Skepticism/Objections, Feature Requests, and Competitor Mentions.
3. Output verbatim quote table with source post URLs and suggested reply/content angles.

## Verification
Ensure quotes remain verbatim and exclude bot/spam noise.
`,
  },
  {
    slug: "ad-library-teardown",
    name: "ad-library-teardown",
    description:
      "Dissect active and long-running ads across Meta, Google, and LinkedIn Ad Libraries to reverse-engineer winning offers, hooks, and creative clusters.",
    tagline: "Reverse-engineer winning Meta, Google & LinkedIn ads",
    category: "social-marketing",
    author: "ScrapeCreators",
    sourceRepo: "ScrapeCreators/social-media-research-skills",
    verified: true,
    featured: false,
    installs: 2610,
    tags: ["meta-ads", "linkedin-ads", "creative-strategy", "hooks"],
    qualityScore: 94,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: ad-library-teardown
description: >-
  Inspect active and historical ads in Meta, Google, and LinkedIn ad libraries
  to extract hooks, primary copy formulas, offers, CTAs, and creative test ideas.
---

# Ad Library Creative Teardown

Longevity is the best public proxy for ad profitability.

## Steps
1. Collect active ads for 3–5 category competitors, noting start dates and format mix (UGC, static, founder-led, demo).
2. Group ads by core angle (pain agitation, social proof, mechanism reveal, offer urgency).
3. Synthesize a Creative Matrix + 5 high-conviction ad test briefs.

## Verification
Tag every ad insight with advertiser name, format, and active duration.
`,
  },
  {
    slug: "social-content",
    name: "social-content",
    description:
      "Plan and draft platform-native LinkedIn, X, Instagram, and TikTok posts by atomizing long-form assets while stripping generic AI writing tells.",
    tagline: "Atomize blogs & launches into zero-slop platform posts",
    category: "social-marketing",
    author: "coreyhaines31",
    sourceRepo: "coreyhaines31/marketingskills",
    verified: true,
    featured: false,
    installs: 3450,
    tags: ["linkedin", "x-threads", "copywriting", "anti-ai-slop"],
    qualityScore: 95,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: social-content
description: >-
  Create, format, and optimize platform-native social content for LinkedIn, X,
  Instagram, and TikTok while enforcing brand context and avoiding AI clichés.
---

# Social Content Atomizer

Turn one core insight, launch, or case study into 5–10 native channel pieces.

## Steps
1. Read \`.agents/brand.md\` or \`.agents/product-marketing.md\` before drafting.
2. Open every post with a concrete metric, contrarian observation, or lived scenario.
3. Strip AI clichés ("It's not X, it's Y", broetry spacing, forced "Thoughts?" endings).

## Verification
Check tone parity against brand voice samples and confirm platform character budgets.
`,
  },
  {
    slug: "social-media-strategy",
    name: "social-media-strategy",
    description:
      "Architect multi-channel organic social strategies with 40/25/25/10 content pillars, cadence calendars, community loops, and quality audit scoring.",
    tagline: "Content pillar architecture & multi-channel calendars",
    category: "social-marketing",
    author: "thatrebeccarae",
    sourceRepo: "thatrebeccarae/claude-marketing",
    verified: true,
    featured: false,
    installs: 2190,
    tags: ["strategy", "content-calendar", "pillars", "community"],
    qualityScore: 92,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: social-media-strategy
description: >-
  Build platform-specific organic social media strategies, content pillar mixes,
  community engagement loops, and weekly publishing calendars.
---

# Organic Social Media Strategy

Align channel selection and cadence to where your ICP actually discovers tools.

## Steps
1. Select 1 primary discovery channel and 1 depth/community channel (avoid spreading thin across 6 networks).
2. Map weekly slots across the 40/25/25/10 pillar mix (Educational, POV, Proof/Case, Direct Offer).
3. Define engagement rituals (comment replies, creator collabs, dark-social share triggers).

## Verification
Confirm calendar workload matches realistic weekly production capacity.
`,
  },
  {
    slug: "peach-browser",
    name: "peach-browser",
    description:
      "Control the user's live Peach Browser over devbrowser MCP to navigate pages, inspect DOM, run QA checks, take screenshots, and record demos.",
    tagline: "Live Peach Browser automation, QA checks & demo capture",
    category: "engineering",
    author: "akila",
    sourceRepo: "local/devbrowser",
    verified: true,
    featured: true,
    installs: 1840,
    tags: ["peach-browser", "qa", "browser-automation", "screenshots"],
    qualityScore: 98,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: peach-browser
description: >-
  Control the user's Peach Browser (Dev Browser) to open pages, read them,
  click, type, take screenshots, run QA checks and record demos. Use when the
  task needs a real browser the user can watch or a live page check.
---

# Peach Browser Control

Peach is the user's live browser connected over the \`devbrowser\` MCP server (\`mcp/devbrowser-mcp.mjs\`).

## Core Workflow
1. Use \`browser_navigate\` + \`browser_look\` (low-token semantic outline) for simple reads.
2. Use Code Mode (\`browser_api\` + \`browser_code\`) for multi-step loops and extraction.
3. Run \`peach.pageChecks({ limit: 20 })\` and \`peach.console()\` for live QA verification.
4. Use \`browser_screenshot\` to verify visual craft before shipping.
`,
  },
  {
    slug: "nvylo",
    name: "nvylo",
    description:
      "Master engineering director routing software work across architecture, UI/UX craft, TDD, AppSec, Playwright E2E, and verification gates.",
    tagline: "Principal engineering router & strict quality gates",
    category: "engineering",
    author: "nvylo",
    sourceRepo: "nvylo/skills",
    verified: true,
    featured: true,
    installs: 4120,
    tags: ["orchestration", "tdd", "architecture", "verify-gate"],
    qualityScore: 100,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: nvylo
description: >-
  Master engineering director for the NVYLO Software Engineering Skill Studio.
  Use when starting a non-trivial feature, project, bugfix, or full-stack build.
---

# NVYLO Engineering Director

Route work across specialized divisions and enforce hard quality gates so nothing ships untested or visually generic.

## Execution Pipeline
1. Clarify & lock spec (\`nvylo-grill\`).
2. Architect module seams & contracts (\`nvylo-architect\`).
3. Lock tokens & anti-slop layout before UI code (\`nvylo-design-system\`, \`nvylo-ui-ux\`).
4. Build test-first (\`nvylo-tdd\`).
5. Verify live browser flows & final evidence (\`nvylo-e2e-qa\`, \`nvylo-verify-gate\`).
`,
  },
  {
    slug: "nvylo-ui-ux",
    name: "nvylo-ui-ux",
    description:
      "Anti-AI-slop UI/UX craft director enforcing intentional color tokens, distinctive layouts, real UX states, motion discipline, and WCAG 2.2 AA.",
    tagline: "Anti-AI-slop visual craft & WCAG 2.2 AA auditor",
    category: "engineering",
    author: "nvylo",
    sourceRepo: "nvylo/skills",
    verified: true,
    featured: false,
    installs: 3670,
    tags: ["ui-ux", "anti-slop", "a11y", "design-craft"],
    qualityScore: 99,
    auditNotes: [],
    updatedAt: NOW,
    markdown: `---
name: nvylo-ui-ux
description: >-
  Anti-AI-slop UI/UX design director and accessibility auditor. Enforce
  distinctive visual craft, real UX states, motion discipline, and WCAG 2.2 AA.
---

# NVYLO UI/UX Craft & Anti-Slop Director

Reject generic SaaS templates and ship intentional, accessible, tactile interfaces.

## Mandatory Checklist
- 4-6 semantic color tokens; never generic purple-indigo template gradients.
- Real \`loading\`, \`empty\`, \`error\`, and \`overflow\` states on every data view.
- Keyboard \`focus-visible\` rings, single \`<h1>\`, semantic landmarks, \`prefers-reduced-motion\`.

## Verification
Run \`ui_slop_check.py\` and verify at 375px mobile and 1280px desktop.
`,
  },
];
