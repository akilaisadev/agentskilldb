# ADR-0001: Skill Marketplace Architecture

## Context
Users across Claude Code, Google Antigravity, Cursor, Codex, and Gemini CLI need a unified web hub to browse curated `SKILL.md` capabilities, publish new skills with validation, and install any skill into any target agent runtime in one tap.

## Options Considered
1. **Static SPA with hardcoded JSON**: Fast to build, but publishing doesn't persist and `curl | bash` one-tap install endpoints cannot be served dynamically.
2. **Next.js App Router Modular Monolith with File-Backed Registry (`data/skills.json`)**: Serves both the kinetic React frontend and dynamic distribution endpoints (`/api/skills`, `/api/skills/[slug]/raw`, `/api/install/[slug]`, `/api/local-install`) from one deployable.

## Decision
Use **Next.js App Router + TypeScript + Tailwind CSS v4 + Framer Motion** backed by a schema-validated JSON registry (`data/skills.json`) with seeded ecosystem + upgraded Market Research, Social Media Marketing, and NVYLO skills.

## Seams & Invariants
1. **`src/lib/skill-schema.ts`**: Strict Zod parser for `SKILL.md` YAML frontmatter (`name`, `description`), slug normalization, and security/slop validation (rejects missing frontmatter, path traversal slugs, and suspicious shell injection patterns).
2. **`src/lib/agent-targets.ts`**: Pure mapping from target agent ID (`antigravity`, `claude`, `cursor`, `codex`, `gemini`, `universal`) to exact global/project directory paths, one-line CLI install commands, and raw download links.
3. **`src/lib/skill-store.ts`**: Repository layer reading/writing `data/skills.json` safely with atomic writes and deduplication.
4. **API Routes**:
   - `GET /api/skills` & `POST /api/skills` (list, filter, publish validated skill)
   - `GET /api/skills/[slug]/raw` (serves clean `SKILL.md` with `text/markdown` content type)
   - `GET /api/install/[slug]` (serves portable POSIX shell installer supporting `--agent <target>` and `--scope global|project`)
   - `POST /api/local-install` (optional local-machine convenience to write directly into `~/.gemini/config/skills/` or `~/.claude/skills/`, strictly gated to `localhost` / safe slug paths)

## Consequences
- Works out of the box with zero external database setup.
- Every published skill immediately gets its own live `/api/skills/<slug>/raw` and `/api/install/<slug>` endpoint.
