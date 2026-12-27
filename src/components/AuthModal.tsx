"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { Lock, LogOut, User, X } from "lucide-react";

interface AuthModalProps {
  pilgrimName: string;
  onPilgrimNameChange: (name: string) => void;
  reason?: string | null;
  onClose: () => void;
}

export function AuthModal({
  pilgrimName,
  onPilgrimNameChange,
  reason,
  onClose,
}: AuthModalProps) {
  const { user, isSignedIn } = useUser();
  const { signOut, openSignIn } = useClerk();

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overscroll-contain"
      onClick={onClose}
    >
      <div
        className="temple-card relative w-full max-w-md rounded-3xl p-5 sm:p-6 max-h-[92dvh] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close account modal"
          className="absolute right-4 top-4 z-30 rounded-full bg-black/45 border border-white/15 p-2 text-white/85 hover:text-white hover:bg-white/20 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-5">
          <div
            className="w-14 h-14 mx-auto mb-3 rounded-2xl border flex items-center justify-center"
            style={{
              background: "rgba(255,255,255,0.06)",
              borderColor: "var(--border-color)",
            }}
          >
            {isSignedIn ? (
              <User className="w-6 h-6" style={{ color: "var(--accent-2)" }} />
            ) : (
              <Lock className="w-6 h-6" style={{ color: "var(--accent-2)" }} />
            )}
          </div>
          <h2 className="font-display text-2xl text-gold-gradient">
            {isSignedIn ? "Your Pilgrim Profile" : "Sign In to Continue"}
          </h2>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            {reason ||
              (isSignedIn
                ? "Your check-ins, reflections & earned badges are linked to your account."
                : "Guest mode is view-only. Sign in with Google to save check-ins, reflections & earn shareable badges.")}
          </p>
        </div>

        <div className="space-y-4">
          {isSignedIn && user ? (
            <>
              <div className="rounded-2xl bg-emerald-950/40 border border-emerald-500/35 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {user.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.imageUrl}
                      alt={user.fullName || "User"}
                      className="w-10 h-10 rounded-full border border-white/40"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center text-lg">
                      ॐ
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {user.fullName || user.firstName || "Pilgrim"}
                    </p>
                    <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
                      {user.primaryEmailAddress?.emailAddress}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    signOut();
                    onClose();
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-semibold text-white shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>

              <div>
                <label
                  className="block text-xs uppercase tracking-widest mb-1.5"
                  style={{ color: "var(--accent-2)" }}
                >
                  Display Name on Badges
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--accent-2)" }}
                  />
                  <input
                    type="text"
                    value={pilgrimName}
                    onChange={(e) => onPilgrimNameChange(e.target.value)}
                    placeholder="Your badge name"
                    maxLength={32}
                    className="w-full rounded-xl bg-black/40 border border-white/20 pl-9 pr-3 py-2.5 text-base sm:text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/50"
                  />
                </div>
              </div>

              <button
                onClick={onClose}
                className="theme-btn w-full rounded-xl py-2.5 text-sm font-bold hover:brightness-110 transition cursor-pointer"
              >
                Continue Yatra
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  onClose();
                  openSignIn();
                }}
                className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-white text-[#1F2937] font-semibold text-sm py-3 px-4 hover:bg-white/90 transition shadow-lg cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                Continue with Google / Email
              </button>

              <button
                onClick={onClose}
                className="w-full rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 py-2.5 text-xs font-semibold text-white/80 transition cursor-pointer"
              >
                Keep Viewing in Guest Mode (View Only)
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
