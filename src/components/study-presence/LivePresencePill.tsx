import React from "react";
import { useLiveStudyPeers } from "@/lib/live-study-presence";
import { Users, Flame } from "lucide-react";

interface LivePresencePillProps {
  className?: string;
  showAvatars?: boolean;
}

export function LivePresencePill({
  className = "",
  showAvatars = false,
}: LivePresencePillProps) {
  const peers = useLiveStudyPeers();
  const peerList = Object.values(peers);
  const activeCount = peerList.length;

  if (activeCount === 0) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full bg-muted/40 border border-border/50 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground ${className}`}
      >
        <span className="size-2 rounded-full bg-zinc-400" />
        <span>Focus Room Idle</span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-black text-emerald-400 shadow-xs backdrop-blur-xs ${className}`}
      title={`${activeCount} student${activeCount > 1 ? "s" : ""} currently studying live across circles`}
    >
      <span className="relative flex size-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex rounded-full size-2 bg-emerald-500" />
      </span>
      <span>
        {activeCount} {activeCount === 1 ? "peer" : "peers"} studying live
      </span>
      {peerList[0]?.subject && (
        <span className="hidden sm:inline font-semibold text-emerald-300/80 text-[11px]">
          ({peerList[0].subject})
        </span>
      )}
    </div>
  );
}

export default LivePresencePill;
