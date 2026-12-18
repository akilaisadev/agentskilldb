"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, FileCode2, Upload, X } from "lucide-react";
import {
  parseSkillMarkdown,
  SKILL_CATEGORIES,
  type SkillCategory,
  type SkillRecord,
} from "@/lib/skill-schema";

import type { ClientUser } from "./AuthModal";

const STARTER_SKILL_MD = `---
name: viral-launch-auditor
description: >-
  Audit product launch social threads and landing hooks against real VOC
  objections before publishing to X, LinkedIn, or Product Hunt.
---

# Viral Launch Auditor

**Iron Law:** Never launch vague feature announcements—lead with the sharpest buyer pain point.

## Checklist
1. Verify first 2 lines pass the LinkedIn/X fold without hype words.
2. Confirm at least 1 concrete proof artifact or metric is cited.
3. Run anti-slop filter before marking SHIP.
`;

interface PublishModalProps {
  open: boolean;
  currentUser: ClientUser | null;
  onClose: () => void;
  onPublished: (skill: SkillRecord) => void;
}

export function PublishModal({
  open,
  currentUser,
  onClose,
  onPublished,
}: PublishModalProps) {
  const [category, setCategory] = useState<SkillCategory>("social-marketing");
  const [author, setAuthor] = useState(currentUser?.handle || "akila");
  const [tagline, setTagline] = useState("");
  const [tagsRaw, setTagsRaw] = useState("social, launch, hooks");
  const [markdown, setMarkdown] = useState(STARTER_SKILL_MD);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser?.handle) {
      setAuthor(currentUser.handle);
    }
  }, [currentUser?.handle]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const preview = useMemo(() => parseSkillMarkdown(markdown), [markdown]);

  const handlePublish = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const tags = tagsRaw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          author,
          tagline:
            tagline.trim() ||
            (preview.ok ? preview.data.description.slice(0, 90) : ""),
          tags: tags.length > 0 ? tags : ["agent-skill"],
          markdown,
        }),
      });
      const data = (await res.json()) as {
        skill?: SkillRecord;
        error?: string;
      };
      if (!res.ok || !data.skill) {
        setErrorMsg(data.error ?? "Failed to publish skill.");
      } else {
        onPublished(data.skill);
        onClose();
      }
    } catch {
      setErrorMsg("Network error publishing skill.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#1D1D1F]/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="relative z-10 flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#E5E5EA] bg-white text-[#1D1D1F] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E5EA] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1D1D1F] text-[#2997FF]">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2
                  id="publish-modal-title"
                  className="font-display text-2xl font-semibold tracking-tight text-[#1D1D1F]"
                >
                  Publish Agent Skill
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close publish studio"
                className="rounded-full bg-[#F5F5F7] p-2.5 text-[#1D1D1F] transition-colors hover:bg-[#E5E5EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handlePublish}
              data-lenis-prevent
              className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:grid-cols-12"
            >
              {/* Left Editor */}
              <div className="space-y-4 lg:col-span-7">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pub-category"
                      className="mb-1.5 block text-xs font-semibold text-[#6E6E73]"
                    >
                      Category
                    </label>
                    <select
                      id="pub-category"
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as SkillCategory)
                      }
                      className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2.5 text-sm font-medium text-[#1D1D1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                    >
                      {SKILL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="pub-author"
                      className="mb-1.5 block text-xs font-semibold text-[#6E6E73]"
                    >
                      Author / Handle
                    </label>
                    <input
                      id="pub-author"
                      type="text"
                      required
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="your-handle"
                      className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2.5 text-sm text-[#1D1D1F] placeholder:text-[#6E6E73] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pub-tagline"
                      className="mb-1.5 block text-xs font-semibold text-[#6E6E73]"
                    >
                      Short Tagline
                    </label>
                    <input
                      id="pub-tagline"
                      type="text"
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      placeholder="One-line outcome summary"
                      className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2.5 text-sm text-[#1D1D1F] placeholder:text-[#6E6E73] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pub-tags"
                      className="mb-1.5 block text-xs font-semibold text-[#6E6E73]"
                    >
                      Tags (comma separated)
                    </label>
                    <input
                      id="pub-tags"
                      type="text"
                      value={tagsRaw}
                      onChange={(e) => setTagsRaw(e.target.value)}
                      placeholder="market-research, voc, hooks"
                      className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2.5 text-sm text-[#1D1D1F] placeholder:text-[#6E6E73] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="pub-markdown"
                      className="text-xs font-semibold text-[#6E6E73]"
                    >
                      SKILL.md Source
                    </label>
                    <button
                      type="button"
                      onClick={() => setMarkdown(STARTER_SKILL_MD)}
                      className="font-mono text-xs font-semibold text-[#1D1D1F] underline decoration-[#2997FF] decoration-2 underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                    >
                      Reset Starter Template
                    </button>
                  </div>
                  <textarea
                    id="pub-markdown"
                    rows={12}
                    required
                    value={markdown}
                    onChange={(e) => setMarkdown(e.target.value)}
                    className="w-full rounded-2xl border border-[#E5E5EA] bg-[#F5F5F7] p-3.5 font-mono text-xs leading-relaxed text-[#1D1D1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
                  />
                </div>
              </div>

              {/* Right Live Audit Preview */}
              <div className="flex flex-col justify-between space-y-4 rounded-2xl bg-[#1D1D1F] p-5 text-white lg:col-span-5">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                    <FileCode2
                      className="h-4 w-4 text-[#2997FF]"
                      aria-hidden="true"
                    />
                    <span className="font-mono text-xs text-white">
                      Live NVYLO Gate Validation
                    </span>
                  </div>

                  {currentUser && (
                    <div className="rounded-xl border border-white/10 bg-[#2C2C2E] px-3 py-2 text-xs">
                      <span className="text-[#A1A1A6]">Publishing as </span>
                      <span className="font-semibold text-white">
                        {currentUser.name}
                      </span>{" "}
                      <span className="font-mono text-[11px] text-[#2997FF]">
                        ({currentUser.email})
                      </span>
                    </div>
                  )}

                  {preview.ok ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between rounded-xl border border-[#2997FF]/40 bg-[#0071E3]/10 px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2997FF]">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Schema &amp; Security Passed
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#2997FF]">
                          {preview.data.qualityScore}/100
                        </span>
                      </div>

                      <div className="space-y-1 text-xs">
                        <p className="text-[#A1A1A6]">Resolved Slug</p>
                        <p className="font-mono text-sm font-semibold text-white">
                          {preview.data.name}
                        </p>
                      </div>

                      <div className="space-y-1 text-xs">
                        <p className="text-[#A1A1A6]">One-Tap Endpoint</p>
                        <p className="break-all font-mono text-[11px] text-[#2997FF]">
                          /api/install/{preview.data.name}
                        </p>
                      </div>

                      {preview.data.auditNotes.length > 0 && (
                        <div className="rounded-xl border border-white/10 bg-[#2C2C2E] p-3">
                          <p className="mb-1 text-[11px] font-medium text-[#A1A1A6]">
                            Optional Craft Notes
                          </p>
                          <ul className="space-y-1 text-xs text-white">
                            {preview.data.auditNotes.map((note) => (
                              <li key={note}>• {note}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#D70015]/40 bg-[#D70015]/10 p-3 text-xs text-[#D70015]">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        <span>Validation Error</span>
                      </div>
                      <p className="mt-1">{preview.error}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-3 border-t border-white/10 pt-4">
                  {errorMsg && (
                    <p className="rounded-xl border border-[#D70015]/40 bg-[#D70015]/10 px-3 py-2 text-xs text-[#D70015]">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !preview.ok}
                    className="w-full rounded-full bg-[#0071E3] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0077ED] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    {submitting ? "Publishing Skill..." : "Publish Skill"}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
