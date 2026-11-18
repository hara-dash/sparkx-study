import React, { useState, useEffect } from "react";
import { WifiOff, CheckCircle2, RefreshCw } from "lucide-react";
import { isOffline, flushQueue } from "@/lib/offline-queue";
import { toast } from "sonner";

export function OfflineBanner() {
  const [offline, setOffline] = useState(() => isOffline());
  const [justReconnected, setJustReconnected] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleOffline = () => {
      setOffline(true);
      setJustReconnected(false);
    };

    const handleOnline = async () => {
      setOffline(false);
      setJustReconnected(true);
      try {
        const synced = await flushQueue();
        if (synced > 0) {
          toast.success(`Synced ${synced} offline session${synced > 1 ? "s" : ""}!`);
        }
      } catch {}
      const timer = setTimeout(() => setJustReconnected(false), 4000);
      return () => clearTimeout(timer);
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  if (!offline && !justReconnected) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[250] pointer-events-none animate-in fade-in slide-in-from-bottom-2 duration-200">
      <div
        className={`pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2 text-xs font-black shadow-lg backdrop-blur-md border ${
          offline
            ? "bg-amber-950/90 border-amber-600/50 text-amber-300"
            : "bg-emerald-950/90 border-emerald-600/50 text-emerald-300"
        }`}
      >
        {offline ? (
          <>
            <WifiOff className="size-3.5 text-amber-400 shrink-0" />
            <span>Offline mode active · All timers & tasks will sync when back online</span>
          </>
        ) : (
          <>
            <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
            <span>Connection restored · Offline changes synced!</span>
          </>
        )}
      </div>
    </div>
  );
}

export default OfflineBanner;
