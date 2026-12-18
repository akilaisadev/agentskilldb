"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Loader2, ShieldCheck, X } from "lucide-react";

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

const FIELD =
  "w-full rounded-xl border border-[#D4D4D8] bg-white px-3.5 py-3 text-sm text-[#1D1D1F] placeholder:text-[#6E6E73] transition-colors hover:border-[#A1A1A6] focus-visible:border-[#1D1D1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]/20 aria-[invalid=true]:border-[#B91C1C]";

const PRIMARY_CTA =
  "flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-[#1D1D1F] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#27272A] active:bg-black disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F] focus-visible:ring-offset-2";

export function AuthModal({
  open,
  googleOAuthConfigured,
  studioFallbackEnabled,
  reasonMessage,
  onClose,
  onSignedIn,
}: AuthModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const errorId = useId();

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusables = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled])',
        ) ?? [],
      );
    // Focus the first form field (or the CTA) rather than the close button.
    const t = window.setTimeout(() => {
      const list = focusables();
      (list.find((el) => el.tagName === "INPUT") ?? list[1] ?? list[0])?.focus();
    }, 30);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const list = focusables();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  const handleStudioSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/studio-google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        user?: ClientUser;
        error?: string;
      };
      if (!res.ok || !data.authenticated || !data.user) {
        setErrorMsg(
          data.error ?? "Google sign-in didn't go through. Check your details and try again.",
        );
      } else {
        onSignedIn(data.user);
        onClose();
      }
    } catch {
      setErrorMsg("Can't reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto p-0 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#1D1D1F]/70 backdrop-blur-sm"
          />

          <motion.div
            ref={panelRef}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-t-[28px] bg-white text-[#1D1D1F] shadow-[0_24px_80px_rgba(0,0,0,0.25)] sm:rounded-[28px]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in dialog"
              className="absolute right-3 top-3 z-20 grid h-11 w-11 place-items-center rounded-full bg-[#F5F5F7] text-[#1D1D1F] transition-colors hover:bg-[#E5E5EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D1D1F]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="p-7 pt-9 sm:p-9">
              <h2
                id="auth-modal-title"
                className="pr-10 font-display text-3xl leading-tight"
              >
                Sign in with Google
              </h2>
              <p className="mt-2 text-base leading-relaxed text-[#6E6E73]">
                Save skills, publish under your own name, and manage what you&apos;ve published.
              </p>

              {reasonMessage && (
                <div
                  role="status"
                  className="mt-4 flex items-start gap-2 rounded-xl bg-[#F5F5F7] px-3.5 py-2.5 text-sm text-[#1D1D1F]"
                >
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{reasonMessage}</span>
                </div>
              )}

              <div className="mt-6">
                {googleOAuthConfigured ? (
                  <a href="/api/auth/google/start" className={PRIMARY_CTA}>
                    <GoogleMark className="h-5 w-5" />
                    <span>Continue with Google</span>
                  </a>
                ) : studioFallbackEnabled ? (
                  <form onSubmit={handleStudioSignIn} className="space-y-4" noValidate={false}>
                    <p className="rounded-xl border border-dashed border-[#A1A1A6] px-3.5 py-2.5 text-xs leading-relaxed text-[#6E6E73]">
                      <span className="font-semibold text-[#1D1D1F]">Local test sign-in.</span>{" "}
                      Real Google OAuth is off because <code className="font-mono text-[#1D1D1F]">GOOGLE_CLIENT_ID</code>{" "}
                      and <code className="font-mono text-[#1D1D1F]">GOOGLE_CLIENT_SECRET</code> aren&apos;t set.
                    </p>

                    <div>
                      <label htmlFor="auth-google-name" className="mb-1.5 block text-sm font-semibold text-[#1D1D1F]">
                        Google Display Name
                      </label>
                      <input
                        id="auth-google-name"
                        type="text"
                        required
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        aria-invalid={!!errorMsg}
                        aria-describedby={errorMsg ? errorId : undefined}
                        className={FIELD}
                      />
                    </div>

                    <div>
                      <label htmlFor="auth-google-email" className="mb-1.5 block text-sm font-semibold text-[#1D1D1F]">
                        Google Email
                      </label>
                      <input
                        id="auth-google-email"
                        type="email"
                        required
                        autoComplete="email"
                        inputMode="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@gmail.com"
                        aria-invalid={!!errorMsg}
                        aria-describedby={errorMsg ? errorId : undefined}
                        className={FIELD}
                      />
                    </div>

                    <div id={errorId} role="alert" aria-live="assertive">
                      {errorMsg && (
                        <div className="flex items-start gap-2 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errorMsg}</span>
                        </div>
                      )}
                    </div>

                    <button type="submit" disabled={submitting} aria-busy={submitting} className={PRIMARY_CTA}>
                      {submitting ? (
                        <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                      ) : (
                        <GoogleMark className="h-5 w-5" />
                      )}
                      <span>{submitting ? "Signing you in" : "Continue with Google"}</span>
                    </button>
                  </form>
                ) : (
                  <div role="alert" className="flex items-start gap-2 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-3 text-sm text-[#991B1B]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Sign-in is unavailable: this deployment has no Google OAuth credentials configured.
                    </span>
                  </div>
                )}
              </div>
              <p className="mt-5 text-center text-xs text-[#6E6E73]">
                We only read your name, email and avatar. No password is stored.
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
