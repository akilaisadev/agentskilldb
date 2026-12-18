import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { AuthProvider } from "./auth";

const DEFAULT_USERS_PATH = path.join(
  process.env.DATA_DIR || path.join(process.cwd(), "data"),
  "users.json",
);

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  handle: string;
  avatarUrl?: string;
  provider: AuthProvider;
  googleSub?: string;
  bookmarks: string[];
  createdAt: string;
  updatedAt: string;
}

async function readUsers(storePath: string): Promise<UserAccount[]> {
  try {
    const raw = await fs.readFile(storePath, "utf8");
    const parsed = JSON.parse(raw) as UserAccount[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeUsers(
  users: UserAccount[],
  storePath: string,
): Promise<void> {
  await fs.mkdir(path.dirname(storePath), { recursive: true });
  const tempPath = `${storePath}.tmp-${process.pid}-${Date.now()}`;
  await fs.writeFile(tempPath, JSON.stringify(users, null, 2), "utf8");
  await fs.rename(tempPath, storePath);
}

function makeHandle(email: string, name: string): string {
  const local = email.split("@")[0] || name;
  const cleaned = local
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned.slice(0, 32) || "builder";
}

export async function upsertGoogleUser(
  input: {
    email: string;
    name: string;
    avatarUrl?: string;
    provider: AuthProvider;
    googleSub?: string;
  },
  storePath: string = DEFAULT_USERS_PATH,
): Promise<UserAccount> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const users = await readUsers(storePath);
  const now = new Date().toISOString();

  const existingIdx = users.findIndex(
    (u) =>
      (input.googleSub && u.googleSub === input.googleSub) ||
      u.email === normalizedEmail,
  );

  if (existingIdx >= 0) {
    const existing = users[existingIdx];
    const updated: UserAccount = {
      ...existing,
      email: normalizedEmail,
      name: input.name.trim() || existing.name,
      avatarUrl: input.avatarUrl ?? existing.avatarUrl,
      provider: input.provider,
      googleSub: input.googleSub ?? existing.googleSub,
      updatedAt: now,
    };
    const next = users.map((u, idx) => (idx === existingIdx ? updated : u));
    await writeUsers(next, storePath);
    return updated;
  }

  const created: UserAccount = {
    id: `usr_${crypto.randomBytes(8).toString("hex")}`,
    email: normalizedEmail,
    name: input.name.trim(),
    handle: makeHandle(normalizedEmail, input.name),
    avatarUrl: input.avatarUrl,
    provider: input.provider,
    googleSub: input.googleSub,
    bookmarks: [],
    createdAt: now,
    updatedAt: now,
  };

  await writeUsers([created, ...users], storePath);
  return created;
}

export async function getUserById(
  userId: string,
  storePath: string = DEFAULT_USERS_PATH,
): Promise<UserAccount | null> {
  const users = await readUsers(storePath);
  return users.find((u) => u.id === userId) ?? null;
}

export async function toggleBookmark(
  userId: string,
  slug: string,
  storePath: string = DEFAULT_USERS_PATH,
): Promise<UserAccount | null> {
  const users = await readUsers(storePath);
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;

  const user = users[idx];
  const exists = user.bookmarks.includes(slug);
  const bookmarks = exists
    ? user.bookmarks.filter((item) => item !== slug)
    : [slug, ...user.bookmarks];

  const updated: UserAccount = {
    ...user,
    bookmarks,
    updatedAt: new Date().toISOString(),
  };

  const next = users.map((u, i) => (i === idx ? updated : u));
  await writeUsers(next, storePath);
  return updated;
}

/** Idempotent save/unsave: the final state is what the caller asked for, never a flip. */
export async function setBookmark(
  userId: string,
  slug: string,
  saved: boolean,
  storePath: string = DEFAULT_USERS_PATH,
): Promise<UserAccount | null> {
  const users = await readUsers(storePath);
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const user = users[idx];
  const without = user.bookmarks.filter((item) => item !== slug);
  const updated: UserAccount = {
    ...user,
    bookmarks: saved ? [slug, ...without] : without,
    updatedAt: new Date().toISOString(),
  };
  await writeUsers(
    users.map((u, i) => (i === idx ? updated : u)),
    storePath,
  );
  return updated;
}
