import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export const SESSION_COOKIE_NAME = "sf_session";
export const OAUTH_COOKIE_NAME = "sf_oauth_pkce";
const DEFAULT_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export type AuthProvider = "google" | "google-studio";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  provider: AuthProvider;
  exp: number;
}

export interface OAuthStatePayload {
  state: string;
  codeVerifier: string;
  exp: number;
}

let cachedSecret: Buffer | null = null;

export async function getSessionSecret(
  secretFile: string = path.join(
    process.env.DATA_DIR || path.join(process.cwd(), "data"),
    ".session-secret",
  ),
): Promise<Buffer> {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return crypto.createHash("sha256").update(process.env.SESSION_SECRET).digest();
  }
  if (cachedSecret) return cachedSecret;

  try {
    const existing = await fs.readFile(secretFile, "utf8");
    const trimmed = existing.trim();
    if (trimmed.length >= 32) {
      cachedSecret = Buffer.from(trimmed, "hex");
      return cachedSecret;
    }
  } catch {
    // Generate and persist a machine-local CSPRNG secret.
  }

  const generated = crypto.randomBytes(32);
  await fs.mkdir(path.dirname(secretFile), { recursive: true });
  await fs.writeFile(secretFile, generated.toString("hex"), {
    encoding: "utf8",
    mode: 0o600,
  });
  cachedSecret = generated;
  return generated;
}

function signPayload(data: object, secret: Buffer): string {
  const encoded = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyPayload<T extends { exp: number }>(
  token: string,
  secret: Buffer,
): T | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest();
  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sig, "base64url");
  } catch {
    return null;
  }

  if (providedSig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(providedSig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as T;
    if (typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createSignedSessionToken(
  input: Omit<SessionPayload, "exp">,
  secret: Buffer,
  ttlMs: number = DEFAULT_TTL_MS,
): string {
  return signPayload({ ...input, exp: Date.now() + ttlMs }, secret);
}

export function verifySignedSessionToken(
  token: string,
  secret: Buffer,
): SessionPayload | null {
  const payload = verifyPayload<SessionPayload>(token, secret);
  if (!payload || !payload.userId || !payload.email) return null;
  return payload;
}

export function createOAuthStateToken(
  input: Omit<OAuthStatePayload, "exp">,
  secret: Buffer,
): string {
  return signPayload({ ...input, exp: Date.now() + 1000 * 60 * 10 }, secret);
}

export function verifyOAuthStateToken(
  token: string,
  secret: Buffer,
): OAuthStatePayload | null {
  const payload = verifyPayload<OAuthStatePayload>(token, secret);
  if (!payload || !payload.state || !payload.codeVerifier) return null;
  return payload;
}

export function parseSessionCookie(
  cookieHeader: string | undefined,
  cookieName: string = SESSION_COOKIE_NAME,
): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const eqIdx = pair.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = pair.slice(0, eqIdx).trim();
    if (key === cookieName) {
      const value = pair.slice(eqIdx + 1).trim();
      return value ? decodeURIComponent(value) : null;
    }
  }
  return null;
}

export function formatSetCookie(
  name: string,
  value: string,
  options?: { maxAgeSec?: number; secure?: boolean },
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (typeof options?.maxAgeSec === "number") {
    parts.push(`Max-Age=${options.maxAgeSec}`);
  }
  if (options?.secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function createPkcePair(): {
  state: string;
  codeVerifier: string;
  codeChallenge: string;
} {
  const state = crypto.randomBytes(24).toString("base64url");
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  return { state, codeVerifier, codeChallenge };
}

export function buildGoogleAuthUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim(),
  );
}
