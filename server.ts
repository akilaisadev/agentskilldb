import crypto from "node:crypto";
import fs from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { z } from "zod";
import {
  AGENT_TARGETS,
  buildInstallScript,
  buildPackInstallScript,
  type AgentTargetId,
} from "./src/lib/agent-targets";
import {
  buildGoogleAuthUrl,
  createOAuthStateToken,
  createPkcePair,
  createSignedSessionToken,
  formatSetCookie,
  getSessionSecret,
  isGoogleOAuthConfigured,
  OAUTH_COOKIE_NAME,
  parseSessionCookie,
  SESSION_COOKIE_NAME,
  verifyOAuthStateToken,
  verifySignedSessionToken,
} from "./src/lib/auth";
import {
  SKILL_CATEGORIES,
  SLUG_REGEX,
  type SkillCategory,
} from "./src/lib/skill-schema";
import {
  buildBadgeSvg,
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  injectSeoIntoHtml,
  resolveSeoMeta,
} from "./src/lib/seo";
import {
  deleteSkillByOwner,
  getSkillBySlug,
  adjustSaveCount,
  incrementSkillInstalls,
  listSkills,
  listSkillsPage,
  publishSkill,
} from "./src/lib/skill-store";
import { summarizeSkill } from "./src/lib/catalog-query";
import {
  getUserById,
  setBookmark,
  toggleBookmark,
  upsertGoogleUser,
  type UserAccount,
} from "./src/lib/user-store";

const PORT = Number(process.env.PORT ?? 3100);
const HOST = process.env.HOST ?? "0.0.0.0";
const DIST_DIR = path.resolve(process.cwd(), "dist");

const AGENT_IDS = AGENT_TARGETS.map((t) => t.id) as [
  AgentTargetId,
  ...AgentTargetId[],
];

const LocalInstallSchema = z.object({
  slug: z.string().regex(SLUG_REGEX),
  agent: z.enum(AGENT_IDS),
  scope: z.enum(["project", "global"]),
});

const StudioGoogleSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().max(120),
});

const BookmarkSchema = z.object({
  slug: z.string().regex(SLUG_REGEX),
  saved: z.boolean().optional(),
});

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function sendJson(
  res: http.ServerResponse,
  status: number,
  payload: unknown,
  extraHeaders?: Record<string, string | string[]>,
): void {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function isLocalRequest(host: string): boolean {
  return (
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("[::1]")
  );
}

async function readJsonBody(req: http.IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 200_000) throw new Error("Payload too large");
    chunks.push(buf);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function resolveAuthenticatedUser(
  req: http.IncomingMessage,
): Promise<UserAccount | null> {
  const rawToken = parseSessionCookie(req.headers.cookie, SESSION_COOKIE_NAME);
  if (!rawToken) return null;
  const secret = await getSessionSecret();
  const payload = verifySignedSessionToken(rawToken, secret);
  if (!payload) return null;
  return getUserById(payload.userId);
}

function resolveLocalDir(
  agent: AgentTargetId,
  slug: string,
  scope: "project" | "global",
): string {
  const home = os.homedir();
  const baseMap: Record<AgentTargetId, { project: string; global: string }> = {
    antigravity: {
      project: path.join(process.cwd(), ".agents", "skills"),
      global: path.join(home, ".gemini", "config", "skills"),
    },
    claude: {
      project: path.join(process.cwd(), ".claude", "skills"),
      global: path.join(home, ".claude", "skills"),
    },
    cursor: {
      project: path.join(process.cwd(), ".cursor", "skills"),
      global: path.join(home, ".cursor", "skills"),
    },
    codex: {
      project: path.join(process.cwd(), ".codex", "skills"),
      global: path.join(home, ".codex", "skills"),
    },
    gemini: {
      project: path.join(process.cwd(), ".gemini", "skills"),
      global: path.join(home, ".gemini", "skills"),
    },
    universal: {
      project: path.join(process.cwd(), ".agents", "skills"),
      global: path.join(home, ".agents", "skills"),
    },
  };

  const root = baseMap[agent][scope];
  const resolved = path.resolve(root, slug);
  if (!resolved.startsWith(path.resolve(root) + path.sep)) {
    throw new Error("Invalid install target path");
  }
  return resolved;
}

const server = http.createServer(async (req, res) => {
  try {
    const rawHost =
      (req.headers["x-forwarded-host"] as string | undefined)?.split(",")[0]?.trim() ||
      req.headers.host ||
      `127.0.0.1:${PORT}`;
    const proto =
      (req.headers["x-forwarded-proto"] as string | undefined)?.split(",")[0]?.trim() ===
      "https"
        ? "https"
        : "http";
    const isHttps = proto === "https";
    const host = rawHost;
    const url = new URL(req.url ?? "/", `${proto}://${rawHost}`);
    const pathname = url.pathname;
    const method = req.method ?? "GET";

    if (pathname === "/api/health" && method === "GET") {
      return sendJson(res, 200, { ok: true, service: "agentskilldb" });
    }

    // Auth: Session status
    if (pathname === "/api/auth/session" && method === "GET") {
      const user = await resolveAuthenticatedUser(req);
      return sendJson(res, 200, {
        authenticated: Boolean(user),
        user,
        googleOAuthConfigured: isGoogleOAuthConfigured(),
        studioFallbackEnabled: isLocalRequest(host),
      });
    }

    // Auth: Real Google OAuth 2.0 PKCE start
    if (pathname === "/api/auth/google/start" && method === "GET") {
      if (!isGoogleOAuthConfigured()) {
        return sendJson(res, 400, {
          error:
            "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not configured on this server.",
        });
      }
      const secret = await getSessionSecret();
      const { state, codeVerifier, codeChallenge } = createPkcePair();
      const stateCookie = createOAuthStateToken({ state, codeVerifier }, secret);
      const redirectUri = `${url.origin}/api/auth/google/callback`;
      const authUrl = buildGoogleAuthUrl({
        clientId: process.env.GOOGLE_CLIENT_ID!.trim(),
        redirectUri,
        state,
        codeChallenge,
      });
      res.writeHead(302, {
        Location: authUrl,
        "Set-Cookie": formatSetCookie(OAUTH_COOKIE_NAME, stateCookie, {
          maxAgeSec: 600,
          secure: isHttps,
        }),
      });
      return res.end();
    }

    // Auth: Real Google OAuth 2.0 callback
    if (pathname === "/api/auth/google/callback" && method === "GET") {
      if (!isGoogleOAuthConfigured()) {
        return sendJson(res, 400, { error: "Google OAuth is not configured" });
      }
      const code = url.searchParams.get("code");
      const stateParam = url.searchParams.get("state");
      const rawOAuthCookie = parseSessionCookie(
        req.headers.cookie,
        OAUTH_COOKIE_NAME,
      );
      const secret = await getSessionSecret();
      const storedState = rawOAuthCookie
        ? verifyOAuthStateToken(rawOAuthCookie, secret)
        : null;

      if (!code || !stateParam || !storedState) {
        return sendJson(res, 400, { error: "Invalid OAuth state or code" });
      }

      const a = Buffer.from(stateParam, "utf8");
      const b = Buffer.from(storedState.state, "utf8");
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return sendJson(res, 403, { error: "OAuth CSRF state mismatch" });
      }

      const redirectUri = `${url.origin}/api/auth/google/callback`;
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
          client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
          code,
          code_verifier: storedState.codeVerifier,
          grant_type: "authorization_code",
          redirect_uri: redirectUri,
        }),
        signal: AbortSignal.timeout(10_000),
      });

      if (!tokenRes.ok) {
        return sendJson(res, 502, {
          error: "Failed to exchange Google authorization code",
        });
      }
      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) {
        return sendJson(res, 502, { error: "Missing Google access token" });
      }

      const profileRes = await fetch(
        "https://openidconnect.googleapis.com/v1/userinfo",
        {
          headers: { Authorization: `Bearer ${tokenJson.access_token}` },
          signal: AbortSignal.timeout(10_000),
        },
      );
      if (!profileRes.ok) {
        return sendJson(res, 502, { error: "Failed to load Google profile" });
      }
      const profile = (await profileRes.json()) as {
        sub?: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
        picture?: string;
      };
      if (!profile.email || !profile.email_verified) {
        return sendJson(res, 403, {
          error: "Google account email must be verified",
        });
      }

      const user = await upsertGoogleUser({
        email: profile.email,
        name: profile.name || profile.email.split("@")[0],
        avatarUrl: profile.picture,
        provider: "google",
        googleSub: profile.sub,
      });

      const sessionToken = createSignedSessionToken(
        {
          userId: user.id,
          email: user.email,
          name: user.name,
          provider: "google",
        },
        secret,
      );

      res.writeHead(302, {
        Location: "/",
        "Set-Cookie": [
          formatSetCookie(SESSION_COOKIE_NAME, sessionToken, {
            maxAgeSec: 60 * 60 * 24 * 7,
            secure: isHttps,
          }),
          formatSetCookie(OAUTH_COOKIE_NAME, "", { maxAgeSec: 0, secure: isHttps }),
        ],
      });
      return res.end();
    }

    // Auth: Localhost-only Studio Google Sign-In fallback (when OAuth client ID/secret are not set)
    if (pathname === "/api/auth/studio-google" && method === "POST") {
      if (!isLocalRequest(host)) {
        return sendJson(res, 403, {
          error: "Studio Google sign-in is restricted to localhost sessions",
        });
      }
      let body: unknown;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: "Invalid JSON body" });
      }
      const parsed = StudioGoogleSchema.safeParse(body);
      if (!parsed.success) {
        return sendJson(res, 422, {
          error: "Provide a valid display name and Google email address",
        });
      }

      const user = await upsertGoogleUser({
        email: parsed.data.email,
        name: parsed.data.name,
        provider: "google-studio",
      });
      const secret = await getSessionSecret();
      const sessionToken = createSignedSessionToken(
        {
          userId: user.id,
          email: user.email,
          name: user.name,
          provider: "google-studio",
        },
        secret,
      );

      return sendJson(
        res,
        200,
        { authenticated: true, user },
        {
          "Set-Cookie": formatSetCookie(SESSION_COOKIE_NAME, sessionToken, {
            maxAgeSec: 60 * 60 * 24 * 7,
          }),
        },
      );
    }

    // Auth: Logout
    if (pathname === "/api/auth/logout" && method === "POST") {
      return sendJson(
        res,
        200,
        { authenticated: false, user: null },
        {
          "Set-Cookie": formatSetCookie(SESSION_COOKIE_NAME, "", {
            maxAgeSec: 0,
          }),
        },
      );
    }

    // Account: Toggle skill bookmark (authenticated)
    if (pathname === "/api/stats" && method === "GET") {
      const slugs = (url.searchParams.get("slugs") ?? "")
        .split(",")
        .map((v) => v.trim())
        .filter((v) => SLUG_REGEX.test(v))
        .slice(0, 60);
      const stats: Record<string, { saves: number; installs: number }> = {};
      for (const slug of slugs) {
        const found = await getSkillBySlug(slug);
        if (found) stats[slug] = { saves: found.saves ?? found.installs, installs: found.installCount ?? 0 };
      }
      res.setHeader("Cache-Control", "no-store");
      return sendJson(res, 200, { stats });
    }

    if (pathname === "/api/account/bookmarks" && method === "POST") {
      const user = await resolveAuthenticatedUser(req);
      if (!user) {
        return sendJson(res, 401, {
          error: "Sign in with Google to save skills to your account",
        });
      }
      let body: unknown;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: "Invalid JSON body" });
      }
      const parsed = BookmarkSchema.safeParse(body);
      if (!parsed.success) {
        return sendJson(res, 400, { error: "Invalid skill slug" });
      }
      const skill = await getSkillBySlug(parsed.data.slug);
      if (!skill) {
        return sendJson(res, 404, { error: "Skill not found" });
      }
      const updatedUser =
        parsed.data.saved === undefined
          ? await toggleBookmark(user.id, skill.slug)
          : await setBookmark(user.id, skill.slug, parsed.data.saved);
      const nowSaved = updatedUser?.bookmarks.includes(skill.slug) ?? false;
      await adjustSaveCount(
        skill.slug,
        Number(nowSaved) - Number(user.bookmarks.includes(skill.slug)),
      );
      return sendJson(res, 200, {
        bookmarks: updatedUser?.bookmarks ?? user.bookmarks,
        user: updatedUser,
      });
    }

    // Skills: List & Publish
    if (pathname === "/api/skills" && method === "GET") {
      const query = url.searchParams.get("q") ?? undefined;
      const rawCategory = url.searchParams.get("category") ?? "all";
      const category: SkillCategory | "all" | "saved" =
        rawCategory === "all" ||
        rawCategory === "saved" ||
        (SKILL_CATEGORIES as readonly string[]).includes(rawCategory)
          ? (rawCategory as SkillCategory | "all" | "saved")
          : "all";
      const rawSlugs = url.searchParams.get("slugs");
      const slugs = rawSlugs
        ? rawSlugs
            .split(",")
            .map((s) => s.trim())
            .filter((s) => SLUG_REGEX.test(s))
        : undefined;
      const pageNum = Number(url.searchParams.get("page") ?? "1") || 1;
      const limitNum = Number(url.searchParams.get("limit") ?? "48") || 48;
      const result = await listSkillsPage({
        query,
        category,
        slugs,
        page: pageNum,
        limit: limitNum,
      });
      return sendJson(res, 200, {
        ...result,
        skills: result.skills.map(summarizeSkill),
      });
    }

    const singleMatch = pathname.match(/^\/api\/skills\/([a-z0-9-]+)$/);
    if (singleMatch && method === "GET") {
      const skill = await getSkillBySlug(singleMatch[1]);
      if (!skill) return sendJson(res, 404, { error: "Skill not found" });
      return sendJson(res, 200, { skill });
    }

    if (pathname === "/api/skills" && method === "POST") {
      let body: unknown;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: "Invalid JSON body" });
      }
      const user = await resolveAuthenticatedUser(req);
      const result = await publishSkill(body, undefined, user?.id);
      if (!result.ok) {
        const status = result.error.startsWith("Forbidden:") ? 403 : 422;
        return sendJson(res, status, { error: result.error });
      }
      return sendJson(res, 201, { skill: result.skill });
    }

    // Skills: Delete owned skill (authenticated + IDOR check)
    const deleteMatch = pathname.match(/^\/api\/skills\/([a-z0-9-]+)$/);
    if (deleteMatch && method === "DELETE") {
      const user = await resolveAuthenticatedUser(req);
      if (!user) {
        return sendJson(res, 401, { error: "Authentication required" });
      }
      const resDel = await deleteSkillByOwner(deleteMatch[1], user.id);
      if (!resDel.ok) {
        return sendJson(res, resDel.status, { error: resDel.error });
      }
      return sendJson(res, 200, { deleted: true, slug: deleteMatch[1] });
    }

    const rawMatch = pathname.match(/^\/api\/skills\/([a-z0-9-]+)\/raw$/);
    if (rawMatch && method === "GET") {
      const slug = rawMatch[1];
      const skill = await getSkillBySlug(slug);
      if (!skill) return sendJson(res, 404, { error: "Skill not found" });
      if (url.searchParams.get("track") === "1") {
        await incrementSkillInstalls(slug);
      }
      res.writeHead(200, {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `inline; filename="${skill.slug}-SKILL.md"`,
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      });
      return res.end(skill.markdown);
    }

    // SEO & Agent Discovery: llms.txt, robots.txt, sitemap.xml, badge SVGs, /i/<slug>, and /pack/<category>
    if (pathname === "/llms.txt" && method === "GET") {
      const skills = await listSkills();
      res.writeHead(200, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      });
      return res.end(buildLlmsTxt(skills, url.origin));
    }

    if (pathname === "/robots.txt" && method === "GET") {
      res.writeHead(200, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, s-maxage=300",
      });
      return res.end(buildRobotsTxt(url.origin));
    }

    if (pathname === "/sitemap.xml" && method === "GET") {
      const skills = await listSkills();
      res.writeHead(200, {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      });
      return res.end(buildSitemapXml(skills, url.origin));
    }

    const badgeMatch = pathname.match(/^\/badge\/([a-z0-9-]+)\.svg$/);
    if (badgeMatch && method === "GET") {
      const skill = await getSkillBySlug(badgeMatch[1]);
      if (!skill) return sendJson(res, 404, { error: "Skill not found" });
      res.writeHead(200, {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      });
      return res.end(buildBadgeSvg(skill.slug, skill.qualityScore));
    }

    const packMatch = pathname.match(/^\/pack\/([a-z0-9-]+)$/);
    if (packMatch && method === "GET") {
      const cat = packMatch[1] as SkillCategory;
      if (!(SKILL_CATEGORIES as readonly string[]).includes(cat)) {
        res.writeHead(404, { "Content-Type": "text/x-shellscript; charset=utf-8" });
        return res.end("# Pack category not found\nexit 1\n");
      }
      const skills = await listSkills({ category: cat });
      const script = buildPackInstallScript(
        skills.slice(0, 50).map((s) => s.slug),
        url.origin,
      );
      res.writeHead(200, {
        "Content-Type": "text/x-shellscript; charset=utf-8",
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      });
      return res.end(script);
    }

    const installMatch = pathname.match(/^\/(?:api\/install|i)\/([a-z0-9-]+)$/);
    if (installMatch && method === "GET") {
      const slug = installMatch[1];
      const skill = await getSkillBySlug(slug);
      if (!skill) {
        res.writeHead(404, { "Content-Type": "text/x-shellscript; charset=utf-8" });
        return res.end("# Skill not found\nexit 1\n");
      }
      await incrementSkillInstalls(slug);
      const script = buildInstallScript(skill.slug, url.origin);
      res.writeHead(200, {
        "Content-Type": "text/x-shellscript; charset=utf-8",
        "Cache-Control": "no-store",
      });
      return res.end(script);
    }

    if (pathname === "/api/local-install" && method === "POST") {
      if (!isLocalRequest(host)) {
        return sendJson(res, 403, {
          error: "Direct disk install is restricted to localhost studio sessions",
        });
      }
      let body: unknown;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: "Invalid JSON body" });
      }
      const parsed = LocalInstallSchema.safeParse(body);
      if (!parsed.success) {
        return sendJson(res, 400, { error: "Invalid install request parameters" });
      }
      const skill = await getSkillBySlug(parsed.data.slug);
      if (!skill) return sendJson(res, 404, { error: "Skill not found" });

      const targetDir = resolveLocalDir(
        parsed.data.agent,
        skill.slug,
        parsed.data.scope,
      );
      const targetFile = path.join(targetDir, "SKILL.md");
      await fs.mkdir(targetDir, { recursive: true });
      await fs.writeFile(targetFile, skill.markdown, "utf8");
      const updated = await incrementSkillInstalls(skill.slug);
      return sendJson(res, 200, {
        installed: true,
        path: targetFile,
        installs: updated?.installs ?? skill.installs + 1,
      });
    }

    if (pathname === "/favicon.ico" && method === "GET") {
      const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><rect width="28" height="28" rx="14" fill="#1D1D1F"/><path d="M6 19L12.5 8.5L16.5 14.5L22 7.5" fill="none" stroke="#2997FF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="22" cy="19.5" r="2.2" fill="#FFFFFF"/></svg>`;
      res.writeHead(200, {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=86400",
      });
      return res.end(icon);
    }

    if (pathname.startsWith("/api/")) {
      return sendJson(res, 404, { error: "API endpoint not found" });
    }

    // Static assets from dist/ with dynamic SEO HTML injection for page routes
    const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    let filePath = path.resolve(DIST_DIR, relPath);
    if (!filePath.startsWith(DIST_DIR)) {
      return sendJson(res, 403, { error: "Forbidden" });
    }
    let isSpaPage = pathname === "/";
    try {
      const stat = await fs.stat(filePath);
      if (stat.isDirectory()) {
        filePath = path.join(DIST_DIR, "index.html");
        isSpaPage = true;
      }
    } catch {
      filePath = path.join(DIST_DIR, "index.html");
      isSpaPage = true;
    }
    const ext = path.extname(filePath).toLowerCase();
    const content = await fs.readFile(filePath);
    if (isSpaPage || ext === ".html") {
      const skills = await listSkills();
      const meta = resolveSeoMeta(pathname, skills);
      const html = injectSeoIntoHtml(content.toString("utf8"), meta, url.origin);
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      });
      return res.end(html);
    }
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] ?? "application/octet-stream",
    });
    return res.end(content);
  } catch (err) {
    return sendJson(res, 500, {
      error: err instanceof Error ? err.message : "Internal server error",
    });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`AgentSkillDB listening on http://${HOST}:${PORT}`);
});
