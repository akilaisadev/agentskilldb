import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  getUserById,
  setBookmark,
  toggleBookmark,
  upsertGoogleUser,
} from "@/lib/user-store";

const tempDirs: string[] = [];

async function makeTempUsersFile(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "user-store-"));
  tempDirs.push(dir);
  return path.join(dir, "users.json");
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })),
  );
});

describe("user-store", () => {
  it("upserts a Google account user and persists profile fields", async () => {
    const storePath = await makeTempUsersFile();
    const user = await upsertGoogleUser(
      {
        email: "Akila@Example.com",
        name: "Akila Dev",
        avatarUrl: "https://lh3.googleusercontent.com/a/avatar",
        provider: "google",
        googleSub: "sub-999",
      },
      storePath,
    );

    expect(user.email).toBe("akila@example.com");
    expect(user.handle).toBe("akila");
    expect(user.bookmarks).toEqual([]);

    const fetched = await getUserById(user.id, storePath);
    expect(fetched?.name).toBe("Akila Dev");
  });

  it("toggles skill bookmarks idempotently per user", async () => {
    const storePath = await makeTempUsersFile();
    const user = await upsertGoogleUser(
      {
        email: "creator@example.com",
        name: "Creator",
        provider: "google-studio",
      },
      storePath,
    );

    const added = await toggleBookmark(user.id, "mkt-research", storePath);
    expect(added?.bookmarks).toEqual(["mkt-research"]);

    const removed = await toggleBookmark(user.id, "mkt-research", storePath);
    expect(removed?.bookmarks).toEqual([]);
  });

  it("sets bookmarks explicitly so repeated or reordered requests never flip state", async () => {
    const storePath = await makeTempUsersFile();
    const user = await upsertGoogleUser(
      { email: "dev@gmail.com", name: "Dev", provider: "google", googleSub: "sub-2" },
      storePath,
    );

    await setBookmark(user.id, "a-skill", true, storePath);
    await setBookmark(user.id, "b-skill", true, storePath);
    const again = await setBookmark(user.id, "b-skill", true, storePath);
    expect(again?.bookmarks).toEqual(["b-skill", "a-skill"]);

    const removed = await setBookmark(user.id, "a-skill", false, storePath);
    expect(removed?.bookmarks).toEqual(["b-skill"]);
    const removedAgain = await setBookmark(user.id, "a-skill", false, storePath);
    expect(removedAgain?.bookmarks).toEqual(["b-skill"]);
  });
});
