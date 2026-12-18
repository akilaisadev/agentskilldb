import { describe, expect, it } from "vitest";
import {
  AGENT_TARGETS,
  buildInstallCommand,
  buildInstallScript,
  buildPackInstallScript,
  getInstallPath,
} from "@/lib/agent-targets";

describe("agent-targets", () => {
  it("defines Antigravity, Claude Code, Cursor, Codex, Gemini CLI, and Universal targets", () => {
    const ids = AGENT_TARGETS.map((t) => t.id);
    expect(ids).toEqual([
      "antigravity",
      "claude",
      "cursor",
      "codex",
      "gemini",
      "universal",
    ]);
  });

  it("resolves accurate project and global paths for Antigravity and Claude Code", () => {
    expect(getInstallPath("antigravity", "mkt-research", "project")).toBe(
      ".agents/skills/mkt-research/SKILL.md",
    );
    expect(getInstallPath("antigravity", "mkt-research", "global")).toBe(
      "~/.gemini/config/skills/mkt-research/SKILL.md",
    );
    expect(getInstallPath("claude", "mkt-research", "project")).toBe(
      ".claude/skills/mkt-research/SKILL.md",
    );
    expect(getInstallPath("claude", "mkt-research", "global")).toBe(
      "~/.claude/skills/mkt-research/SKILL.md",
    );
  });

  it("generates a safe one-tap curl command for any target and origin", () => {
    const cmd = buildInstallCommand({
      slug: "mkt-social-engine",
      agent: "claude",
      scope: "global",
      origin: "http://localhost:3100",
    });
    expect(cmd).toContain("mkdir -p ~/.claude/skills/mkt-social-engine");
    expect(cmd).toContain(
      "http://localhost:3100/api/skills/mkt-social-engine/raw",
    );
  });

  it("generates a POSIX installer script supporting --agent and --scope", () => {
    const script = buildInstallScript("mkt-research", "https://skills.local");
    expect(script).toContain("#!/usr/bin/env sh");
    expect(script).toContain("antigravity)");
    expect(script).toContain("claude)");
    expect(script).toContain("https://skills.local/api/skills/mkt-research/raw");
  });

  it("generates a multi-skill pack installer script", () => {
    const pack = buildPackInstallScript(
      ["mkt-research", "mkt-social-intel"],
      "https://agentskilldb.com",
    );
    expect(pack).toContain("/api/skills/mkt-research/raw");
    expect(pack).toContain("/api/skills/mkt-social-intel/raw");
  });
});
