import React, { useState, useEffect } from "react";
import {
  DEVTOOLS_OPEN_EVENT,
  DEVTOOLS_CLOSE_EVENT,
  getDevToolsStrikes,
  isOwnerDebugBypass,
  isDevToolCurrentlyOpen,
} from "@/lib/anti-tamper";
import { useIsAdmin } from "@/lib/auth";
import { ShieldAlert, BookOpen } from "lucide-react";

export function AntiTamperGuard() {
  const isAdmin = useIsAdmin();
  const [state, setState] = useState<{ detected: boolean; strikes: number }>({
    detected: false,
    strikes: 0,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleDevToolsOpen = (e: Event) => {
      if (isAdmin || isOwnerDebugBypass()) return;
      const customEvent = e as CustomEvent<{ strikes: number }>;
      const currentStrikes = customEvent.detail?.strikes || getDevToolsStrikes();
      setState({
        detected: true,
        strikes: currentStrikes,
      });
    };

    const handleDevToolsClose = () => {
      setState((prev) => ({ ...prev, detected: false }));
    };

    window.addEventListener(DEVTOOLS_OPEN_EVENT, handleDevToolsOpen);
    window.addEventListener(DEVTOOLS_CLOSE_EVENT, handleDevToolsClose);
    return () => {
      window.removeEventListener(DEVTOOLS_OPEN_EVENT, handleDevToolsOpen);
      window.removeEventListener(DEVTOOLS_CLOSE_EVENT, handleDevToolsClose);
    };
  }, [isAdmin]);

  // NEVER block the app owner or anyone in Lovable / localhost
  if (isAdmin || isOwnerDebugBypass() || !state.detected) return null;

  const isRepeated = state.strikes > 1;

  const handleDismiss = () => {
    if (isDevToolCurrentlyOpen()) {
      return;
    }
    setState((prev) => ({ ...prev, detected: false }));
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      className="fixed inset-0 z-[9999999] bg-[#050508]/98 backdrop-blur-3xl flex flex-col items-center justify-center text-center px-6 select-none animate-in fade-in zoom-in-95 duration-200"
    >
      <div className="max-w-md w-full flex flex-col items-center justify-center">
        {isRepeated ? (
          <>
            {/* Middle Finger for persistent inspect attempts */}
            <div
              className="text-[120px] leading-none mb-6 select-none animate-bounce"
              role="img"
              aria-label="middle finger"
            >
              🖕
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 border border-rose-500/30 px-3 py-1 text-xs font-black uppercase tracking-wider text-rose-500 mb-4">
              <ShieldAlert className="size-4" /> Tamper Attempt #{state.strikes}
            </span>

            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight mb-3">
              Really? Don't Even Dare.
            </h1>

            <p className="text-zinc-400 text-sm sm:text-base leading-relaxed mb-8 max-w-sm">
              You already know what's here. Stop trying to inspect, scrape, or replicate this app.
              Close developer tools and go study.
            </p>
          </>
        ) : (
          <>
            {/* Warning Stop Sign for first inspection attempt */}
            <div
              className="text-[100px] leading-none mb-6 select-none animate-pulse"
              role="img"
              aria-label="stop"
            >
              🚫
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-xs font-black uppercase tracking-wider text-amber-500 mb-4">
              <ShieldAlert className="size-4" /> Developer Tools Blocked
            </span>

            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-3">
              Codebase Protected
            </h1>

            <p className="text-zinc-400 text-sm sm:text-base leading-relaxed mb-8 max-w-sm">
              This application is guarded against inspection and reverse engineering.
              Close developer tools to resume your study session.
            </p>
          </>
        )}

        <button
          type="button"
          onClick={handleDismiss}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-rose-600 hover:from-orange-600 hover:to-rose-700 text-white font-black text-sm px-8 py-4 shadow-lg shadow-orange-500/25 transition active:scale-95 cursor-pointer"
        >
          <BookOpen className="size-4" />
          Close DevTools &amp; Go Study
        </button>

        <p className="text-[11px] text-zinc-600 font-medium mt-6">
          Study Spark Security Protocol • Zero-Inspection Policy
        </p>
      </div>
    </div>
  );
}
