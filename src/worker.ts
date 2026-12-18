import crypto from "node:crypto";
import { z } from "zod";
import { buildInstallScript, buildPackInstallScript } from "./lib/agent-targets";
import {
  buildGoogleAuthUrl,
  createOAuthStateToken,
  createPkcePair,
  createSignedSessionToken,
  formatSetCookie,
  OAUTH_COOKIE_NAME,
  parseSessionCookie,
  SESSION_COOKIE_NAME,
  verifyOAuthStateToken,
  verifySignedSessionToken,
} from "./lib/auth";
import { SEED_SKILLS } from "./lib/seed-skills";
import {
  buildBadgeSvg,
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  injectSeoIntoHtml,
  resolveSeoMeta,
} from "./lib/seo";
import {
  parseSkillMarkdown,
  PublishSkillInputSchema,
  SKILL_CATEGORIES,
  SLUG_REGEX,
  type SkillCategory,
  type SkillRecord,
} from "./lib/skill-schema";
import type { UserAccount } from "./lib/user-store";

interface KvBinding {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  SKILLS_KV: KvBinding;
  ASSETS: AssetsBinding;
  SESSION_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
}

const BookmarkSchema = z.object({ slug: z.string().regex(SLUG_REGEX) });
const StudioGoogleSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().max(120),
});

function jsonRes(
  payload: unknown,
  status = 200,
  headers?: Record<string, string>,
  setCookies?: string[],
): Response {
  const h = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  if (setCookies) {
    for (const c of setCookies) h.append("Set-Cookie", c);
  }
  return new Response(JSON.stringify(payload), { status, headers: h });
}

async function getKvSecret(env: Env): Promise<Buffer> {
  if (env.SESSION_SECRET && env.SESSION_SECRET.length >= 16) {
    return crypto.createHash("sha256").update(env.SESSION_SECRET).digest();
  }
  const existing = await env.SKILLS_KV.get("session_secret");
  if (existing && existing.length >= 32) {
    return Buffer.from(existing, "hex");
  }
  const generated = crypto.randomBytes(32);
  await env.SKILLS_KV.put("session_secret", generated.toString("hex"));
  return generated;
}

async function loadSkills(env: Env): Promise<SkillRecord[]> {
  const raw = await env.SKILLS_KV.get("skills_v1");
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as SkillRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // re-seed if corrupted
    }
  }
  await env.SKILLS_KV.put("skills_v1", JSON.stringify(SEED_SKILLS));
  return [...SEED_SKILLS];
}

async function saveSkills(env: Env, skills: SkillRecord[]): Promise<void> {
  await env.SKILLS_KV.put("skills_v1", JSON.stringify(skills));
}

async function loadUsers(env: Env): Promise<UserAccount[]> {
  const raw = await env.SKILLS_KV.get("users_v1");
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as UserAccount[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveUsers(env: Env, users: UserAccount[]): Promise<void> {
  await env.SKILLS_KV.put("users_v1", JSON.stringify(users));
}

async function resolveWorkerUser(
  request: Request,
  env: Env,
): Promise<UserAccount | null> {
  const token = parseSessionCookie(
    request.headers.get("cookie") ?? undefined,
    SESSION_COOKIE_NAME,
  );
  if (!token) return null;
  const secret = await getKvSecret(env);
  const payload = verifySignedSessionToken(token, secret);
  if (!payload) return null;
  const users = await loadUsers(env);
  return users.find((u) => u.id === payload.userId) ?? null;
}

function makeHandle(email: string, name: string): string {
  const local = email.split("@")[0] || name;
  return (
    local
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32) || "builder"
  );
}

const workerHandler = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method;
    const isHttps = url.protocol === "https:";
    const isLocalHost =
      url.hostname === "localhost" || url.hostname === "127.0.0.1";
    const googleConfigured = Boolean(
      env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim(),
    );

    if (pathname === "/api/health" && method === "GET") {
      return jsonRes({ ok: true, service: "agentskilldb", runtime: "cloudflare-workers" });
    }

    if (pathname === "/api/auth/session" && method === "GET") {
      const user = await resolveWorkerUser(request, env);
      return jsonRes({
        authenticated: Boolean(user),
        user,
        googleOAuthConfigured: googleConfigured,
        studioFallbackEnabled: isLocalHost,
      });
    }

    if (pathname === "/api/auth/google/start" && method === "GET") {
      if (!googleConfigured) {
        return jsonRes(
          { error: "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not set." },
          400,
        );
      }
      const secret = await getKvSecret(env);
      const { state, codeVerifier, codeChallenge } = createPkcePair();
      const stateCookie = createOAuthStateToken({ state, codeVerifier }, secret);
      const authUrl = buildGoogleAuthUrl({
        clientId: env.GOOGLE_CLIENT_ID!.trim(),
        redirectUri: `${url.origin}/api/auth/google/callback`,
        state,
        codeChallenge,
      });
      return new Response(null, {
        status: 302,
        headers: {
          Location: authUrl,
          "Set-Cookie": formatSetCookie(OAUTH_COOKIE_NAME, stateCookie, {
            maxAgeSec: 600,
            secure: isHttps,
          }),
        },
      });
    }

    if (pathname === "/api/auth/google/callback" && method === "GET") {
      if (!googleConfigured) {
        return jsonRes({ error: "Google OAuth is not configured" }, 400);
      }
      const code = url.searchParams.get("code");
      const stateParam = url.searchParams.get("state");
      const rawCookie = parseSessionCookie(
        request.headers.get("cookie") ?? undefined,
        OAUTH_COOKIE_NAME,
      );
      const secret = await getKvSecret(env);
      const stored = rawCookie ? verifyOAuthStateToken(rawCookie, secret) : null;
      if (!code || !stateParam || !stored) {
        return jsonRes({ error: "Invalid OAuth state or code" }, 400);
      }
      const a = Buffer.from(stateParam, "utf8");
      const b = Buffer.from(stored.state, "utf8");
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return jsonRes({ error: "OAuth CSRF state mismatch" }, 403);
      }

      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: env.GOOGLE_CLIENT_ID!.trim(),
          client_secret: env.GOOGLE_CLIENT_SECRET!.trim(),
          code,
          code_verifier: stored.codeVerifier,
          grant_type: "authorization_code",
          redirect_uri: `${url.origin}/api/auth/google/callback`,
        }),
      });
      if (!tokenRes.ok) {
        return jsonRes({ error: "Google token exchange failed" }, 502);
      }
      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) {
        return jsonRes({ error: "Missing Google access token" }, 502);
      }

      const profileRes = await fetch(
        "https://openidconnect.googleapis.com/v1/userinfo",
        { headers: { Authorization: `Bearer ${tokenJson.access_token}` } },
      );
      if (!profileRes.ok) {
        return jsonRes({ error: "Failed to load Google profile" }, 502);
      }
      const profile = (await profileRes.json()) as {
        sub?: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
        picture?: string;
      };
      if (!profile.email || !profile.email_verified) {
        return jsonRes({ error: "Verified Google email required" }, 403);
      }

      const users = await loadUsers(env);
      const email = profile.email.trim().toLowerCase();
      const now = new Date().toISOString();
      const idx = users.findIndex(
        (u) => (profile.sub && u.googleSub === profile.sub) || u.email === email,
      );
      let user: UserAccount;
      if (idx >= 0) {
        user = {
          ...users[idx],
          email,
          name: profile.name || users[idx].name,
          avatarUrl: profile.picture ?? users[idx].avatarUrl,
          provider: "google",
          googleSub: profile.sub ?? users[idx].googleSub,
          updatedAt: now,
        };
        users[idx] = user;
      } else {
        user = {
          id: `usr_${crypto.randomBytes(8).toString("hex")}`,
          email,
          name: profile.name || email.split("@")[0],
          handle: makeHandle(email, profile.name || email),
          avatarUrl: profile.picture,
          provider: "google",
          googleSub: profile.sub,
          bookmarks: [],
          createdAt: now,
          updatedAt: now,
        };
        users.unshift(user);
      }
      await saveUsers(env, users);

      const sessionToken = createSignedSessionToken(
        {
          userId: user.id,
          email: user.email,
          name: user.name,
          provider: "google",
        },
        secret,
      );
      const h = new Headers({ Location: "/" });
      h.append(
        "Set-Cookie",
        formatSetCookie(SESSION_COOKIE_NAME, sessionToken, {
          maxAgeSec: 60 * 60 * 24 * 7,
          secure: isHttps,
        }),
      );
      h.append(
        "Set-Cookie",
        formatSetCookie(OAUTH_COOKIE_NAME, "", { maxAgeSec: 0, secure: isHttps }),
      );
      return new Response(null, { status: 302, headers: h });
    }

    if (pathname === "/api/auth/studio-google" && method === "POST") {
      if (!isLocalHost) {
        return jsonRes(
          { error: "Studio Google sign-in is restricted to localhost" },
          403,
        );
      }
      const body = await request.json().catch(() => null);
      const parsed = StudioGoogleSchema.safeParse(body);
      if (!parsed.success) {
        return jsonRes({ error: "Provide valid name and Google email" }, 422);
      }
      const users = await loadUsers(env);
      const email = parsed.data.email.trim().toLowerCase();
      const now = new Date().toISOString();
      const idx = users.findIndex((u) => u.email === email);
      const user: UserAccount =
        idx >= 0
          ? { ...users[idx], name: parsed.data.name, updatedAt: now }
          : {
              id: `usr_${crypto.randomBytes(8).toString("hex")}`,
              email,
              name: parsed.data.name,
              handle: makeHandle(email, parsed.data.name),
              provider: "google-studio",
              bookmarks: [],
              createdAt: now,
              updatedAt: now,
            };
      if (idx >= 0) users[idx] = user;
      else users.unshift(user);
      await saveUsers(env, users);
      const secret = await getKvSecret(env);
      const token = createSignedSessionToken(
        {
          userId: user.id,
          email: user.email,
          name: user.name,
          provider: "google-studio",
        },
        secret,
      );
      return jsonRes(
        { authenticated: true, user },
        200,
        undefined,
        [
          formatSetCookie(SESSION_COOKIE_NAME, token, {
            maxAgeSec: 60 * 60 * 24 * 7,
            secure: isHttps,
          }),
        ],
      );
    }

    if (pathname === "/api/auth/logout" && method === "POST") {
      return jsonRes(
        { authenticated: false, user: null },
        200,
        undefined,
        [formatSetCookie(SESSION_COOKIE_NAME, "", { maxAgeSec: 0, secure: isHttps })],
      );
    }

    if (pathname === "/api/account/bookmarks" && method === "POST") {
      const user = await resolveWorkerUser(request, env);
      if (!user) return jsonRes({ error: "Sign in required" }, 401);
      const body = await request.json().catch(() => null);
      const parsed = BookmarkSchema.safeParse(body);
      if (!parsed.success) return jsonRes({ error: "Invalid slug" }, 400);
      const skills = await loadSkills(env);
      if (!skills.some((s) => s.slug === parsed.data.slug)) {
        return jsonRes({ error: "Skill not found" }, 404);
      }
      const users = await loadUsers(env);
      const idx = users.findIndex((u) => u.id === user.id);
      if (idx < 0) return jsonRes({ error: "User not found" }, 404);
      const exists = users[idx].bookmarks.includes(parsed.data.slug);
      users[idx].bookmarks = exists
        ? users[idx].bookmarks.filter((b) => b !== parsed.data.slug)
        : [parsed.data.slug, ...users[idx].bookmarks];
      users[idx].updatedAt = new Date().toISOString();
      await saveUsers(env, users);
      return jsonRes({ bookmarks: users[idx].bookmarks, user: users[idx] });
    }

    if (pathname === "/api/local-install" && method === "POST") {
      return jsonRes(
        {
          error:
            "Local disk write is only available on localhost CLI sessions. Copy the 1-tap curl command above.",
        },
        403,
      );
    }

    if (pathname === "/api/skills" && method === "GET") {
      const q = url.searchParams.get("q")?.trim().toLowerCase() ?? "";
      const rawCat = url.searchParams.get("category") ?? "all";
      const all = await loadSkills(env);
      const filtered = all
        .filter((s) => {
          if (
            rawCat !== "all" &&
            (SKILL_CATEGORIES as readonly string[]).includes(rawCat) &&
            s.category !== rawCat
          ) {
            return false;
          }
          if (!q) return true;
          return [s.name, s.tagline, s.description, s.author, ...s.tags]
            .join(" ")
            .toLowerCase()
            .includes(q);
        })
        .sort((a, b) =>
          a.featured !== b.featured ? (a.featured ? -1 : 1) : b.installs - a.installs,
        );
      return jsonRes({ skills: filtered, count: filtered.length });
    }

    if (pathname === "/api/skills" && method === "POST") {
      const body = await request.json().catch(() => null);
      const validated = PublishSkillInputSchema.safeParse(body);
      if (!validated.success) {
        const issue = validated.error.issues[0];
        return jsonRes(
          { error: `${issue.path.join(".") || "input"}: ${issue.message}` },
          422,
        );
      }
      const parsedMd = parseSkillMarkdown(validated.data.markdown);
      if (!parsedMd.ok) return jsonRes({ error: parsedMd.error }, 422);

      const user = await resolveWorkerUser(request, env);
      const all = await loadSkills(env);
      const slug = parsedMd.data.name;
      const idx = all.findIndex((s) => s.slug === slug);
      if (
        idx >= 0 &&
        all[idx].ownerId &&
        user?.id &&
        all[idx].ownerId !== user.id
      ) {
        return jsonRes({ error: "Forbidden: another account owns this skill" }, 403);
      }

      const record: SkillRecord = {
        slug,
        name: slug,
        description: parsedMd.data.description,
        tagline: validated.data.tagline,
        category: validated.data.category,
        author: validated.data.author,
        ownerId: user?.id ?? (idx >= 0 ? all[idx].ownerId : undefined),
        sourceRepo: validated.data.sourceRepo || "community/published",
        verified: parsedMd.data.qualityScore >= 85,
        featured: idx >= 0 ? all[idx].featured : false,
        installs: idx >= 0 ? all[idx].installs : 1,
        tags: Array.from(new Set(validated.data.tags.map((t) => t.toLowerCase()))),
        markdown: validated.data.markdown.trim() + "\n",
        qualityScore: parsedMd.data.qualityScore,
        auditNotes: parsedMd.data.auditNotes,
        updatedAt: new Date().toISOString(),
      };
      if (idx >= 0) all[idx] = record;
      else all.unshift(record);
      await saveSkills(env, all);
      return jsonRes({ skill: record }, 201);
    }

    const delMatch = pathname.match(/^\/api\/skills\/([a-z0-9-]+)$/);
    if (delMatch && method === "DELETE") {
      const user = await resolveWorkerUser(request, env);
      if (!user) return jsonRes({ error: "Authentication required" }, 401);
      const all = await loadSkills(env);
      const target = all.find((s) => s.slug === delMatch[1]);
      if (!target) return jsonRes({ error: "Skill not found" }, 404);
      if (!target.ownerId || target.ownerId !== user.id) {
        return jsonRes({ error: "Forbidden" }, 403);
      }
      await saveSkills(
        env,
        all.filter((s) => s.slug !== delMatch[1]),
      );
      return jsonRes({ deleted: true, slug: delMatch[1] });
    }

    const rawMatch = pathname.match(/^\/api\/skills\/([a-z0-9-]+)\/raw$/);
    if (rawMatch && method === "GET") {
      const all = await loadSkills(env);
      const idx = all.findIndex((s) => s.slug === rawMatch[1]);
      if (idx < 0) return jsonRes({ error: "Skill not found" }, 404);
      if (url.searchParams.get("track") === "1") {
        all[idx] = { ...all[idx], installs: all[idx].installs + 1 };
        await saveSkills(env, all);
      }
      return new Response(all[idx].markdown, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": `inline; filename="${all[idx].slug}-SKILL.md"`,
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      });
    }

    const installMatch = pathname.match(/^\/(?:api\/install|i)\/([a-z0-9-]+)$/);
    if (installMatch && method === "GET") {
      const all = await loadSkills(env);
      const idx = all.findIndex((s) => s.slug === installMatch[1]);
      if (idx < 0) {
        return new Response("# Skill not found\nexit 1\n", {
          status: 404,
          headers: { "Content-Type": "text/x-shellscript; charset=utf-8" },
        });
      }
      all[idx] = { ...all[idx], installs: all[idx].installs + 1 };
      await saveSkills(env, all);
      return new Response(buildInstallScript(all[idx].slug, url.origin), {
        status: 200,
        headers: {
          "Content-Type": "text/x-shellscript; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    const packMatch = pathname.match(/^\/pack\/([a-z0-9-]+)$/);
    if (packMatch && method === "GET") {
      const cat = packMatch[1] as SkillCategory;
      if (!(SKILL_CATEGORIES as readonly string[]).includes(cat)) {
        return new Response("# Pack category not found\nexit 1\n", {
          status: 404,
          headers: { "Content-Type": "text/x-shellscript; charset=utf-8" },
        });
      }
      const all = await loadSkills(env);
      const slugs = all.filter((s) => s.category === cat).map((s) => s.slug);
      return new Response(buildPackInstallScript(slugs, url.origin), {
        status: 200,
        headers: {
          "Content-Type": "text/x-shellscript; charset=utf-8",
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      });
    }

    if (pathname === "/llms.txt" && method === "GET") {
      const all = await loadSkills(env);
      return new Response(buildLlmsTxt(all, url.origin), {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      });
    }

    if (pathname === "/robots.txt" && method === "GET") {
      return new Response(buildRobotsTxt(url.origin), {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, s-maxage=300",
        },
      });
    }

    if (pathname === "/sitemap.xml" && method === "GET") {
      const all = await loadSkills(env);
      return new Response(buildSitemapXml(all, url.origin), {
        status: 200,
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      });
    }

    const badgeMatch = pathname.match(/^\/badge\/([a-z0-9-]+)\.svg$/);
    if (badgeMatch && method === "GET") {
      const all = await loadSkills(env);
      const skill = all.find((s) => s.slug === badgeMatch[1]);
      if (!skill) return jsonRes({ error: "Skill not found" }, 404);
      return new Response(buildBadgeSvg(skill.slug, skill.qualityScore), {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      });
    }

    if (pathname.startsWith("/api/")) {
      return jsonRes({ error: "API endpoint not found" }, 404);
    }

    if (pathname === "/favicon.ico") {
      const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><rect width="28" height="28" rx="14" fill="#111111"/><path d="M6 19L12.5 8.5L16.5 14.5L22 7.5" fill="none" stroke="#D8FF00" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="22" cy="19.5" r="2.2" fill="#FFFFFF"/></svg>`;
      return new Response(icon, {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Cache-Control": "public, max-age=86400",
        },
      });
    }

    // Serve static assets under /assets/ directly
    if (pathname.startsWith("/assets/")) {
      return env.ASSETS.fetch(request);
    }

    // Dynamic SSR SEO injection on SPA HTML shell
    const templateRes = await env.ASSETS.fetch(
      new Request(new URL("/index.html", url.origin)),
    );
    const template = await templateRes.text();
    const all = await loadSkills(env);
    const meta = resolveSeoMeta(pathname, all);
    const html = injectSeoIntoHtml(template, meta, url.origin);
    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  },
};

export default workerHandler;
