import { SLUG_REGEX } from "./skill-schema";

export type AgentTargetId =
  | "antigravity"
  | "claude"
  | "cursor"
  | "codex"
  | "gemini"
  | "universal";

export type InstallScope = "project" | "global";

export interface AgentTarget {
  id: AgentTargetId;
  label: string;
  shortLabel: string;
  vendor: string;
  projectDir: string;
  globalDir: string;
  badgeColor: string;
}

export const AGENT_TARGETS: readonly AgentTarget[] = [
  {
    id: "antigravity",
    label: "Google Antigravity",
    shortLabel: "Antigravity",
    vendor: "Google",
    projectDir: ".agents/skills",
    globalDir: "~/.gemini/config/skills",
    badgeColor: "#DDFC35",
  },
  {
    id: "claude",
    label: "Claude Code",
    shortLabel: "Claude",
    vendor: "Anthropic",
    projectDir: ".claude/skills",
    globalDir: "~/.claude/skills",
    badgeColor: "#FF5C33",
  },
  {
    id: "cursor",
    label: "Cursor",
    shortLabel: "Cursor",
    vendor: "Anysphere",
    projectDir: ".cursor/skills",
    globalDir: "~/.cursor/skills",
    badgeColor: "#6EE7B7",
  },
  {
    id: "codex",
    label: "OpenAI Codex",
    shortLabel: "Codex",
    vendor: "OpenAI",
    projectDir: ".codex/skills",
    globalDir: "~/.codex/skills",
    badgeColor: "#93C5FD",
  },
  {
    id: "gemini",
    label: "Gemini CLI",
    shortLabel: "Gemini CLI",
    vendor: "Google",
    projectDir: ".gemini/skills",
    globalDir: "~/.gemini/skills",
    badgeColor: "#FDE047",
  },
  {
    id: "universal",
    label: "Universal Agent Spec",
    shortLabel: "Universal",
    vendor: "agentskills.io",
    projectDir: ".agents/skills",
    globalDir: "~/.agents/skills",
    badgeColor: "#F4F2EC",
  },
] as const;

function assertSafeSlug(slug: string): string {
  if (!SLUG_REGEX.test(slug)) {
    throw new Error(`Unsafe skill slug: ${slug}`);
  }
  return slug;
}

export function getTargetMeta(agent: AgentTargetId): AgentTarget {
  const target = AGENT_TARGETS.find((item) => item.id === agent);
  if (!target) {
    throw new Error(`Unsupported agent target: ${agent}`);
  }
  return target;
}

export function getInstallDir(
  agent: AgentTargetId,
  slug: string,
  scope: InstallScope,
): string {
  const safeSlug = assertSafeSlug(slug);
  const meta = getTargetMeta(agent);
  const base = scope === "global" ? meta.globalDir : meta.projectDir;
  return `${base}/${safeSlug}`;
}

export function getInstallPath(
  agent: AgentTargetId,
  slug: string,
  scope: InstallScope,
): string {
  return `${getInstallDir(agent, slug, scope)}/SKILL.md`;
}

export function buildInstallCommand(params: {
  slug: string;
  agent: AgentTargetId;
  scope: InstallScope;
  origin: string;
}): string {
  const safeSlug = assertSafeSlug(params.slug);
  const dir = getInstallDir(params.agent, safeSlug, params.scope);
  const targetFile = `${dir}/SKILL.md`;
  const cleanOrigin = params.origin.replace(/\/+$/, "");
  return `mkdir -p ${dir} && curl -fsSL "${cleanOrigin}/api/skills/${safeSlug}/raw" -o ${targetFile}`;
}

export function buildOneTapScriptCommand(params: {
  slug: string;
  agent: AgentTargetId;
  scope: InstallScope;
  origin: string;
}): string {
  const safeSlug = assertSafeSlug(params.slug);
  const cleanOrigin = params.origin.replace(/\/+$/, "");
  return `curl -fsSL "${cleanOrigin}/api/install/${safeSlug}" | sh -s -- --agent ${params.agent} --scope ${params.scope}`;
}

export function buildInstallScript(slug: string, origin: string): string {
  const safeSlug = assertSafeSlug(slug);
  const cleanOrigin = origin.replace(/\/+$/, "");
  return `#!/usr/bin/env sh
set -eu

AGENT="antigravity"
SCOPE="project"

while [ $# -gt 0 ]; do
  case "$1" in
    --agent)
      AGENT="\${2:-antigravity}"
      shift 2
      ;;
    --scope)
      SCOPE="\${2:-project}"
      shift 2
      ;;
    *)
      shift
      ;;
  esac
done

case "$AGENT" in
  antigravity)
    BASE_PROJECT=".agents/skills"
    BASE_GLOBAL="$HOME/.gemini/config/skills"
    ;;
  claude)
    BASE_PROJECT=".claude/skills"
    BASE_GLOBAL="$HOME/.claude/skills"
    ;;
  cursor)
    BASE_PROJECT=".cursor/skills"
    BASE_GLOBAL="$HOME/.cursor/skills"
    ;;
  codex)
    BASE_PROJECT=".codex/skills"
    BASE_GLOBAL="$HOME/.codex/skills"
    ;;
  gemini)
    BASE_PROJECT=".gemini/skills"
    BASE_GLOBAL="$HOME/.gemini/skills"
    ;;
  universal)
    BASE_PROJECT=".agents/skills"
    BASE_GLOBAL="$HOME/.agents/skills"
    ;;
  *)
    echo "Unknown agent: $AGENT" >&2
    exit 1
    ;;
esac

if [ "$SCOPE" = "global" ]; then
  TARGET_DIR="$BASE_GLOBAL/${safeSlug}"
else
  TARGET_DIR="$BASE_PROJECT/${safeSlug}"
fi

mkdir -p "$TARGET_DIR"
curl -fsSL "${cleanOrigin}/api/skills/${safeSlug}/raw" -o "$TARGET_DIR/SKILL.md"
echo "Installed ${safeSlug} -> $TARGET_DIR/SKILL.md"
`;
}

export function buildPackInstallScript(
  slugs: string[],
  origin: string,
): string {
  const safeSlugs = slugs.map((s) => assertSafeSlug(s));
  const cleanOrigin = origin.replace(/\/+$/, "");
  const fetchSteps = safeSlugs
    .map(
      (s) =>
        `mkdir -p "$BASE_DIR/${s}"\ncurl -fsSL "${cleanOrigin}/api/skills/${s}/raw" -o "$BASE_DIR/${s}/SKILL.md"\necho "Installed ${s} -> $BASE_DIR/${s}/SKILL.md"`,
    )
    .join("\n");

  return `#!/usr/bin/env sh
set -eu

AGENT="antigravity"
SCOPE="project"

while [ $# -gt 0 ]; do
  case "$1" in
    --agent)
      AGENT="\${2:-antigravity}"
      shift 2
      ;;
    --scope)
      SCOPE="\${2:-project}"
      shift 2
      ;;
    *)
      shift
      ;;
  esac
done

case "$AGENT" in
  antigravity)
    BASE_PROJECT=".agents/skills"
    BASE_GLOBAL="$HOME/.gemini/config/skills"
    ;;
  claude)
    BASE_PROJECT=".claude/skills"
    BASE_GLOBAL="$HOME/.claude/skills"
    ;;
  cursor)
    BASE_PROJECT=".cursor/skills"
    BASE_GLOBAL="$HOME/.cursor/skills"
    ;;
  codex)
    BASE_PROJECT=".codex/skills"
    BASE_GLOBAL="$HOME/.codex/skills"
    ;;
  gemini)
    BASE_PROJECT=".gemini/skills"
    BASE_GLOBAL="$HOME/.gemini/skills"
    ;;
  universal)
    BASE_PROJECT=".agents/skills"
    BASE_GLOBAL="$HOME/.agents/skills"
    ;;
  *)
    echo "Unknown agent: $AGENT" >&2
    exit 1
    ;;
esac

if [ "$SCOPE" = "global" ]; then
  BASE_DIR="$BASE_GLOBAL"
else
  BASE_DIR="$BASE_PROJECT"
fi

${fetchSteps}
`;
}
