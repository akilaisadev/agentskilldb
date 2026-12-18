export type InstallResult = { type: "ok" | "err" | "info"; text: string; installs?: number };

interface WritableDir {
  name: string;
  getDirectoryHandle(name: string, o: { create: boolean }): Promise<WritableDir>;
  getFileHandle(
    name: string,
    o: { create: boolean },
  ): Promise<{
    createWritable(): Promise<{ write(d: string): Promise<void>; close(): Promise<void> }>;
  }>;
}
type DirectoryPicker = (o?: { mode?: "read" | "readwrite" }) => Promise<WritableDir>;

function downloadMarkdown(slug: string, markdown: string) {
  const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug}-SKILL.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Install a skill onto the user's machine.
 * 1. On a local dev server, POST /api/local-install writes straight into the agent folder.
 * 2. On the hosted site there is no disk, so the person picks their skills folder
 *    (File System Access API) and the page writes <slug>/SKILL.md into it.
 * 3. Browsers without that API get the file downloaded with a move-it hint.
 */
export async function installSkillLocally(args: {
  slug: string;
  agent: string;
  scope: string;
  installPath: string;
  onPickFolder?: (hint: string) => void;
}): Promise<InstallResult> {
  const { slug, agent, scope, installPath } = args;
  try {
    const res = await fetch("/api/local-install", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, agent, scope }),
    });

    if (res.status !== 403) {
      const data = (await res.json()) as {
        installed?: boolean;
        path?: string;
        installs?: number;
        error?: string;
      };
      if (!res.ok || !data.installed) {
        return { type: "err", text: data.error ?? "Install failed. Try Copy command instead." };
      }
      return { type: "ok", text: `Written to ${data.path}`, installs: data.installs };
    }

    // Hosted: write through the browser.
    const rawRes = await fetch(`/api/skills/${slug}/raw?track=1`);
    if (!rawRes.ok) return { type: "err", text: "Couldn't load SKILL.md. Try again in a moment." };
    const markdown = await rawRes.text();

    const picker = (window as unknown as { showDirectoryPicker?: DirectoryPicker })
      .showDirectoryPicker;
    if (!picker) {
      downloadMarkdown(slug, markdown);
      return {
        type: "ok",
        text: `This browser can't write to folders, so SKILL.md was downloaded. Move it to ${installPath}`,
      };
    }

    args.onPickFolder?.(installPath.replace(/\/[^/]+\/SKILL\.md$/, ""));
    let root: WritableDir;
    try {
      root = await picker({ mode: "readwrite" });
    } catch (err) {
      if ((err as { name?: string }).name === "AbortError") {
        return { type: "info", text: "Install cancelled. Nothing was written." };
      }
      throw err;
    }
    const dir = await root.getDirectoryHandle(slug, { create: true });
    const file = await dir.getFileHandle("SKILL.md", { create: true });
    const writable = await file.createWritable();
    await writable.write(markdown);
    await writable.close();
    return { type: "ok", text: `Saved ${slug}/SKILL.md in "${root.name}"` };
  } catch (err) {
    const reason = err instanceof Error && err.message ? ` (${err.message})` : "";
    return {
      type: "err",
      text: `Couldn't save the file${reason}. Use Copy command or the download button.`,
    };
  }
}
