import fs from "node:fs/promises";
import path from "node:path";
import { expect, test } from "@playwright/test";

test.describe("SkillForge Full Component & Google Account E2E QA", () => {
  test.afterAll(async () => {
    const dataDir = path.join(process.cwd(), "data");
    try {
      const skillsPath = path.join(dataDir, "skills.json");
      const raw = await fs.readFile(skillsPath, "utf8");
      const list = JSON.parse(raw) as Array<{ slug: string }>;
      const cleaned = list.filter((s) => s.slug !== "viral-launch-auditor");
      await fs.writeFile(skillsPath, JSON.stringify(cleaned, null, 2), "utf8");
    } catch {
      // ignore if absent
    }
    try {
      const usersPath = path.join(dataDir, "users.json");
      const rawU = await fs.readFile(usersPath, "utf8");
      const users = JSON.parse(rawU) as Array<{ email: string }>;
      const cleanedU = users.filter((u) => u.email !== "qa-akila@gmail.com");
      await fs.writeFile(usersPath, JSON.stringify(cleanedU, null, 2), "utf8");
    } catch {
      // ignore if absent
    }
  });

  test("enforces auth guards, Google sign-in, bookmarks, publish/delete, scrolling, and responsive UI", async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const serverErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 500) serverErrors.push(`${res.status()} ${res.url()}`);
    });

    // Fail-closed API checks before authentication
    const unauthBookmark = await request.post("/api/account/bookmarks", {
      data: { slug: "mkt-research" },
    });
    expect(unauthBookmark.status()).toBe(401);

    const unauthDelete = await request.delete("/api/skills/mkt-research");
    expect(unauthDelete.status()).toBe(401);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /One-Tap Agent Skills for Any Runtime/i,
      }),
    ).toBeVisible();

    // Verify unobstructed window scrolling (body must not trap scroll)
    const scrollCheck = await page.evaluate(() => {
      const bodyOverflow = getComputedStyle(document.body).overflowY;
      window.scrollTo(0, 1200);
      const y = window.scrollY;
      window.scrollTo(0, 0);
      return { bodyOverflow, y };
    });
    expect(scrollCheck.bodyOverflow).toBe("visible");
    expect(scrollCheck.y).toBeGreaterThan(800);

    // Switch target to Claude Code and scope to Project on AgentDock
    await page.getByRole("button", { name: "Claude" }).first().click();
    await expect(page.locator("pre").first()).toContainText("--agent claude");
    await page.getByRole("button", { name: "Project", exact: true }).click();
    await expect(page.locator("pre").first()).toContainText("--scope project");

    // Sign in with Google Account (Studio session)
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(
      page.getByRole("dialog", { name: "Sign in with Google" }),
    ).toBeVisible();
    await page.getByLabel("Google Display Name").fill("QA Akila");
    await page.getByLabel("Google Email").fill("qa-akila@gmail.com");
    await page
      .getByRole("dialog", { name: "Sign in with Google" })
      .getByRole("button", { name: "Continue with Google" })
      .click();

    await expect(page.getByRole("button", { name: /QA Akila/i })).toBeVisible();

    // Session persists across reload
    await page.reload();
    await expect(page.getByRole("button", { name: /QA Akila/i })).toBeVisible();

    // Filter Social Marketing, search, and bookmark outlier-post-finder
    await page.getByRole("tab", { name: "Social Marketing" }).click();
    await page.getByLabel("Search skills", { exact: true }).fill("outlier");
    const outlierCard = page
      .locator("#catalog article")
      .filter({ hasText: "outlier-post-finder" });
    await expect(outlierCard).toBeVisible();

    const saveBtn = outlierCard.getByRole("button", {
      name: "Save outlier-post-finder",
    });
    await saveBtn.click();
    await expect(saveBtn).toHaveAttribute("aria-pressed", "true");

    // Inspect drawer opens & closes on Escape
    await outlierCard.getByRole("button", { name: "Inspect" }).click();
    await expect(
      page.getByRole("dialog", { name: "outlier-post-finder" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Saved tab shows bookmarked skill
    await page.getByLabel("Search skills", { exact: true }).fill("");
    await page.getByRole("tab", { name: "Saved" }).click();
    await expect(
      page.getByRole("heading", { level: 3, name: "outlier-post-finder" }),
    ).toBeVisible();

    // Publish new skill while signed in, verify raw/install endpoints & owner delete
    await page.getByRole("button", { name: "Publish Skill" }).first().click();
    await expect(
      page.getByRole("dialog", { name: "Publish Agent Skill" }),
    ).toBeVisible();
    await expect(
      page.getByRole("dialog", { name: "Publish Agent Skill" }),
    ).toContainText("qa-akila@gmail.com");
    await page.getByLabel("Short Tagline").fill("Launch thread & fold auditor");
    await page
      .getByRole("dialog", { name: "Publish Agent Skill" })
      .getByRole("button", { name: "Publish Skill" })
      .click();

    await expect(
      page.getByRole("heading", { level: 3, name: "viral-launch-auditor" }),
    ).toBeVisible();

    const rawRes = await request.get("/api/skills/viral-launch-auditor/raw");
    expect(rawRes.status()).toBe(200);
    expect(await rawRes.text()).toContain("name: viral-launch-auditor");

    const scriptRes = await request.get("/api/install/viral-launch-auditor");
    expect(scriptRes.status()).toBe(200);
    expect(await scriptRes.text()).toContain("#!/usr/bin/env sh");

    const shortInstallRes = await request.get("/i/viral-launch-auditor");
    expect(shortInstallRes.status()).toBe(200);
    expect(await shortInstallRes.text()).toContain("#!/usr/bin/env sh");

    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    expect(await sitemapRes.text()).toContain("/skills/mkt-research");

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain("Sitemap:");

    const badgeRes = await request.get("/badge/mkt-research.svg");
    expect(badgeRes.status()).toBe(200);
    expect(await badgeRes.text()).toContain("AgentSkillDB");

    const healthRes = await request.get("/api/health");
    expect(healthRes.status()).toBe(200);
    expect(await healthRes.json()).toEqual({ ok: true, service: "agentskilldb" });

    const llmsRes = await request.get("/llms.txt");
    expect(llmsRes.status()).toBe(200);
    expect(await llmsRes.text()).toContain("/pack/growth-stack");

    const packRes = await request.get("/pack/growth-stack");
    expect(packRes.status()).toBe(200);
    expect(await packRes.text()).toContain("/api/skills/mkt-research/raw");

    // Delete owned skill from gallery
    await page
      .getByRole("button", { name: "Delete viral-launch-auditor" })
      .click();
    await expect(
      page.getByRole("heading", { level: 3, name: "viral-launch-auditor" }),
    ).toHaveCount(0);

    // Sign out via account menu
    await page.getByRole("button", { name: /QA Akila/i }).click();
    await page.getByRole("menuitem", { name: "Sign Out" }).click();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();

    // Verify SSR SEO deep link opens skill drawer & updates document title
    await page.goto("/skills/outlier-post-finder");
    await expect(page).toHaveTitle(/outlier-post-finder.*AgentSkillDB/);
    await expect(
      page.getByRole("dialog", { name: "outlier-post-finder" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Responsive checks across tablet (768px) and mobile (375px)
    for (const vp of [
      { width: 768, height: 1024 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(vp);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow).toBe(false);
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(serverErrors).toEqual([]);
  });
});
