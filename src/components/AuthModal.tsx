"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, ShieldCheck, X } from "lucide-react";

export interface ClientUser {
  id: string;
  email: string;
  name: string;
  handle: string;
  avatarUrl?: string;
  provider: "google" | "google-studio";
  bookmarks: string[];
}

interface AuthModalProps {
  open: boolean;
  googleOAuthConfigured: boolean;
  studioFallbackEnabled: boolean;
  reasonMessage?: string | null;
  onClose: () => void;
  onSignedIn: (user: ClientUser) => void;
}

export function GoogleMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AuthModal({
  open,
  googleOAuthConfigured,
  studioFallbackEnabled,
  reasonMessage,
  onClose,
  onSignedIn,
}: AuthModalProps) {
  const [name, setName] = useState("Akila Dev");
  const [email, setEmail] = useState("akila@gmail.com");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleStudioSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/studio-google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        user?: ClientUser;
        error?: string;
      };
      if (!res.ok || !data.authenticated || !data.user) {
        setErrorMsg(data.error ?? "Google Studio sign-in failed.");
      } else {
        onSignedIn(data.user);
        onClose();
      }
    } catch {
      setErrorMsg("Network error signing into Google account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#111111]/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[#E4E4E7] bg-white p-6 text-[#111111] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-[#F5F5F7] px-3 py-1 font-mono text-[11px] font-semibold text-[#111111]">
                  <GoogleMark className="h-3.5 w-3.5" />
                  <span>AgentSkillDB Account</span>
                </div>
                <h2
                  id="auth-modal-title"
                  className="mt-3 font-display text-3xl font-extrabold uppercase tracking-tight text-[#111111]"
                >
                  Sign in with Google
                </h2>
                <p className="mt-1 text-sm text-[#52525B]">
                  Bookmark favorite skills, bind your author identity when
                  publishing, and manage your drops.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close sign in dialog"
                className="rounded-full bg-[#F5F5F7] p-2 text-[#111111] transition-colors hover:bg-[#E4E4E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {reasonMessage && (
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-[#E4E4E7] bg-[#F5F5F7] px-3.5 py-2.5 text-xs font-medium text-[#111111]">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{reasonMessage}</span>
              </div>
            )}

            <div className="mt-5 space-y-4">
              {googleOAuthConfigured ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Live Google OAuth 2.0 PKCE active</span>
                  </div>
                  <a
                    href="/api/auth/google/start"
                    className="flex w-full items-center justify-center gap-2.5 rounded-full bg-[#111111] px-5 py-3 text-sm font-bold text-white transition-transform hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                  >
                    <GoogleMark className="h-4 w-4" />
                    <span>Continue with Google</span>
                  </a>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-[#111111] p-4 text-xs text-white">
                    <p className="font-mono font-semibold text-[#D8FF00]">
                      Google OAuth Studio Mode
                    </p>
                    <p className="mt-1 text-[#A1A1AA]">
                      Set{" "}
                      <code className="font-mono text-white">
                        GOOGLE_CLIENT_ID
                      </code>{" "}
                      and{" "}
                      <code className="font-mono text-white">
                        GOOGLE_CLIENT_SECRET
                      </code>{" "}
                      for live OAuth redirect, or use a verified localhost
                      Google Studio session below.
                    </p>
                  </div>

                  {studioFallbackEnabled ? (
                    <form onSubmit={handleStudioSignIn} className="space-y-3">
                      <div>
                        <label
                          htmlFor="auth-google-name"
                          className="mb-1 block text-xs font-semibold text-[#52525B]"
                        >
                          Google Display Name
                        </label>
                        <input
                          id="auth-google-name"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Akila Dev"
                          className="w-full rounded-xl border border-[#E4E4E7] bg-[#F5F5F7] px-3.5 py-2.5 text-sm text-[#111111] focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="auth-google-email"
                          className="mb-1 block text-xs font-semibold text-[#52525B]"
                        >
                          Google Email
                        </label>
                        <input
                          id="auth-google-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@gmail.com"
                          className="w-full rounded-xl border border-[#E4E4E7] bg-[#F5F5F7] px-3.5 py-2.5 text-sm text-[#111111] focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                        />
                      </div>

                      {errorMsg && (
                        <div className="flex items-center gap-2 rounded-xl border border-[#FF5C33]/40 bg-[#FF5C33]/10 px-3 py-2 text-xs text-[#B91C1C]">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errorMsg}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex w-full items-center justify-center gap-2.5 rounded-full bg-[#111111] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#27272A] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                      >
                        <GoogleMark className="h-4 w-4" />
                        <span>
                          {submitting
                            ? "Signing in..."
                            : "Continue with Google"}
                        </span>
                      </button>
                    </form>
                  ) : (
                    <p className="text-xs text-[#52525B]">
                      Google OAuth credentials are required on non-localhost
                      deployments.
                    </p>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
