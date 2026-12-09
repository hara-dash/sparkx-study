import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  Download,
  HardDrive,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useUser, timeAgo, initials } from "@/lib/auth";
import {
  deleteLocalDmThread,
  exportDmBackupJson,
  getDmBackupMeta,
  getLocalDmThreads,
  importDmBackupJson,
  markDmsSeen,
  sendDirectMessage,
  syncRelayedDmsToLocal,
  type LocalDmThread,
} from "@/lib/dm";
import { toast } from "sonner";

export type Mention = { id: string; name: string };

/** Returns the "@partial" being typed at the end of the text, if any. */
export function mentionQuery(text: string): string | null {
  const m = /(?:^|\s)@([\p{L}\p{N}_ ]{1,30})$/u.exec(text);
  return m?.[1] ? m[1].trimStart() : null;
}

export function MentionSuggestions({ text, onPick }: { text: string; onPick: (m: Mention, next: string) => void }) {
  const q = mentionQuery(text);
  const people = useQuery({
    queryKey: ["mention-search", q],
    enabled: Boolean(q && q.length >= 1),
    staleTime: 30_000,
    queryFn: async () => {
      const { data } = await supabase.from("public_profiles").select("id, display_name").ilike("display_name", `${q}%`).limit(6);
      return (data ?? []).filter((p): p is { id: string; display_name: string } => Boolean(p.id && p.display_name));
    },
  });
  if (!q || !people.data?.length) return null;
  return (
    <div role="listbox" aria-label="Mention someone" className="mt-1 max-h-56 overflow-auto rounded-xl border border-border bg-card p-1 text-ink shadow-lg">
      {people.data.map((p) => (
        <button key={p.id} type="button" role="option" aria-selected={false}
          className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-bold hover:bg-muted"
          onClick={() => onPick({ id: p.id, name: p.display_name }, text.slice(0, text.length - q.length - 1) + `@${p.display_name} `)}>
          @{p.display_name}
        </button>
      ))}
    </div>
  );
}

/**
 * WhatsApp / Signal / Instagram-style 2-pane DM Messenger.
 * Stores all chats locally on the user's device, with 1-click JSON / Drive-ready backup & restore.
 */
export function PrivateInbox({ userId }: { userId: string }) {
  const { user } = useUser();
  const qc = useQueryClient();
  const [threads, setThreads] = useState<LocalDmThread[]>(() => getLocalDmThreads(userId));
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const [peopleSearch, setPeopleSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [showBackupPanel, setShowBackupPanel] = useState(false);
  const [backupMeta, setBackupMeta] = useState(() => getDmBackupMeta(userId));
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    markDmsSeen(userId);
    const refreshLocal = () => {
      setThreads(getLocalDmThreads(userId));
      setBackupMeta(getDmBackupMeta(userId));
    };
    window.addEventListener("sparkx-dm-updated", refreshLocal);
    return () => window.removeEventListener("sparkx-dm-updated", refreshLocal);
  }, [userId]);

  // Sync relayed messages from Supabase onto local device (and purge delivered relay rows)
  const syncQuery = useQuery({
    queryKey: ["private-messages", userId],
    refetchInterval: 20_000,
    queryFn: async () => {
      const next = await syncRelayedDmsToLocal(userId);
      markDmsSeen(userId);
      setThreads(next);
      return next;
    },
  });
  void syncQuery;

  // People search for "New Chat"
  const peopleQuery = useQuery({
    queryKey: ["dm-people-search", peopleSearch],
    enabled: showNewChat && peopleSearch.trim().length >= 1,
    staleTime: 20_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("public_profiles")
        .select("id, display_name")
        .ilike("display_name", `%${peopleSearch.trim()}%`)
        .limit(8);
      return (data ?? []).filter(
        (p): p is { id: string; display_name: string } =>
          Boolean(p.id && p.display_name && p.id !== userId),
      );
    },
  });

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((t) => t.peerName.toLowerCase().includes(q));
  }, [threads, searchQuery]);

  const activeThread = useMemo(
    () => threads.find((t) => t.peerId === selectedPeerId) ?? null,
    [threads, selectedPeerId],
  );

  // Auto-select first thread on desktop when available
  useEffect(() => {
    if (!selectedPeerId && threads.length > 0 && typeof window !== "undefined" && window.innerWidth >= 768) {
      setSelectedPeerId(threads[0].peerId);
    }
  }, [threads, selectedPeerId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages.length]);

  const sendMut = useMutation({
    mutationFn: async () => {
      if (!activeThread) throw new Error("Select a chat first");
      await sendDirectMessage({
        senderId: userId,
        senderName: (user?.user_metadata?.display_name as string | undefined) || "Community Student",
        recipientId: activeThread.peerId,
        recipientName: activeThread.peerName,
        body: draft,
      });
    },
    onSuccess: () => {
      setDraft("");
      setThreads(getLocalDmThreads(userId));
      void qc.invalidateQueries({ queryKey: ["private-messages", userId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const startChatWith = (person: { id: string; display_name: string }) => {
    const existing = threads.find((t) => t.peerId === person.id);
    if (!existing) {
      setThreads((prev) => [
        { peerId: person.id, peerName: person.display_name, messages: [], lastUpdated: Date.now() },
        ...prev,
      ]);
    }
    setSelectedPeerId(person.id);
    setShowNewChat(false);
    setPeopleSearch("");
  };

  const handleDownloadBackup = () => {
    const json = exportDmBackupJson(userId);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sparkx-dm-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Chat backup downloaded! Save it to Google Drive or your device.");
  };

  const handleRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const count = importDmBackupJson(userId, text);
      setThreads(getLocalDmThreads(userId));
      toast.success(`Restored ${count} message${count === 1 ? "" : "s"} to this device!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not restore backup");
    }
  };

  return (
    <div className="rounded-3xl border border-border/80 bg-card shadow-sm overflow-hidden">
      {/* Top Messenger Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-muted/30 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="grid size-8 place-items-center rounded-xl bg-brand/15 text-brand">
            <Lock className="size-4" />
          </div>
          <div>
            <h2 className="font-display text-sm sm:text-base font-black text-foreground leading-tight">
              Direct Messages
            </h2>
            <p className="text-[10px] text-muted-foreground font-medium">
              Stored privately on this device • Zero DB clutter
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowBackupPanel((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
              showBackupPanel
                ? "border-brand bg-brand/10 text-brand"
                : "border-border bg-background/70 text-muted-foreground hover:text-foreground"
            }`}
          >
            <HardDrive className="size-3.5" />
            <span className="hidden sm:inline">Device &amp; Drive Backup</span>
            <span className="sm:hidden">Backup</span>
          </button>
          <button
            type="button"
            onClick={() => setShowNewChat((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl bg-brand px-3 py-1.5 text-[11px] font-black text-cream hover:opacity-90 transition"
          >
            <Plus className="size-3.5" /> New Chat
          </button>
        </div>
      </div>

      {/* Optional Backup Drawer */}
      {showBackupPanel && (
        <div className="border-b border-border/70 bg-brand/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-foreground">
              Local-First Chat Storage &amp; Drive Backup
            </p>
            <p className="text-[11px] text-muted-foreground">
              Chats stay on your browser/device. Export a <code>.json</code> backup anytime to save in Google Drive or restore on another device.
              {backupMeta.lastBackupAt && ` Last backup: ${timeAgo(backupMeta.lastBackupAt)}.`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3 py-1.5 text-[11px] font-bold text-cream hover:opacity-90 transition"
            >
              <Download className="size-3.5" /> Export Backup
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-[11px] font-bold text-foreground hover:bg-muted transition"
            >
              <Upload className="size-3.5" /> Restore
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => void handleRestoreFile(e.target.files?.[0])}
            />
          </div>
        </div>
      )}

      {/* New Chat Picker */}
      {showNewChat && (
        <div className="border-b border-border/70 bg-muted/20 p-3 space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={peopleSearch}
              onChange={(e) => setPeopleSearch(e.target.value)}
              placeholder="Search a student by name to start a chat..."
              autoFocus
              className="w-full rounded-xl border border-border bg-background pl-8 pr-3 py-2 text-xs font-medium outline-none focus:border-brand"
            />
          </div>
          {peopleQuery.data && peopleQuery.data.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {peopleQuery.data.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => startChatWith(p)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-bold hover:border-brand hover:text-brand transition"
                >
                  <span className="grid size-5 place-items-center rounded-full bg-brand/15 text-[10px] font-black text-brand">
                    {initials(p.display_name)}
                  </span>
                  {p.display_name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2-Pane Messenger Layout */}
      <div className="grid md:grid-cols-[260px_minmax(0,1fr)] min-h-[420px] max-h-[65dvh]">
        {/* Left Pane: Conversation List */}
        <aside
          className={`border-r border-border/70 flex flex-col bg-muted/15 ${
            activeThread ? "hidden md:flex" : "flex"
          }`}
        >
          <div className="p-2.5 border-b border-border/60">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats..."
                className="w-full rounded-xl bg-background/80 border border-border/70 pl-8 pr-2.5 py-1.5 text-xs outline-none focus:border-brand"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border/40">
            {filteredThreads.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground space-y-2">
                <MessageSquare className="size-6 mx-auto text-brand/40" />
                <p className="font-bold text-foreground">No chats yet</p>
                <p className="text-[11px]">Tap New Chat above to message someone privately.</p>
              </div>
            ) : (
              filteredThreads.map((t) => {
                const last = t.messages[t.messages.length - 1];
                const isSelected = t.peerId === selectedPeerId;
                return (
                  <button
                    key={t.peerId}
                    type="button"
                    onClick={() => setSelectedPeerId(t.peerId)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition ${
                      isSelected ? "bg-brand/12 border-l-2 border-l-brand" : "hover:bg-muted/50"
                    }`}
                  >
                    <div className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/15 text-xs font-black text-brand">
                      {initials(t.peerName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-extrabold text-foreground">
                          {t.peerName}
                        </span>
                        {last && (
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {timeAgo(last.createdAt)}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[11px] text-muted-foreground mt-0.5">
                        {last
                          ? `${last.senderId === userId ? "You: " : ""}${last.body}`
                          : "Start a conversation..."}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Pane: Active Chat Box */}
        <section className={`flex flex-col min-h-0 ${activeThread ? "flex" : "hidden md:flex"}`}>
          {!activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
              <div className="grid size-12 place-items-center rounded-2xl bg-brand/10 text-brand mb-3">
                <MessageSquare className="size-6" />
              </div>
              <p className="text-sm font-black text-foreground">Your Private Chats</p>
              <p className="mt-1 max-w-xs text-xs">
                Select a conversation on the left or click <strong>New Chat</strong> to send a private message.
              </p>
            </div>
          ) : (
            <>
              {/* Active Chat Header */}
              <div className="flex items-center justify-between gap-2 border-b border-border/70 px-3.5 py-2.5 bg-card">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedPeerId(null)}
                    className="md:hidden rounded-lg p-1 text-muted-foreground hover:bg-muted"
                    aria-label="Back to chats"
                  >
                    <ArrowLeft className="size-4" />
                  </button>
                  <div className="grid size-8 shrink-0 place-items-center rounded-full bg-brand/15 text-xs font-black text-brand">
                    {initials(activeThread.peerName)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-foreground">
                      {activeThread.peerName}
                    </p>
                    <p className="text-[10px] text-emerald-500 font-semibold">
                      Local Device Chat
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  title="Delete this chat from device"
                  onClick={() => {
                    deleteLocalDmThread(userId, activeThread.peerId);
                    setSelectedPeerId(null);
                    setThreads(getLocalDmThreads(userId));
                    toast.success("Chat cleared from this device");
                  }}
                  className="rounded-lg p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>

              {/* Chat Bubbles */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-2 bg-muted/10">
                {activeThread.messages.length === 0 ? (
                  <p className="py-10 text-center text-xs text-muted-foreground">
                    Say hi to {activeThread.peerName}! Messages are saved on your device.
                  </p>
                ) : (
                  activeThread.messages.map((m) => {
                    const isMine = m.senderId === userId;
                    return (
                      <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs shadow-xs ${
                            isMine
                              ? "bg-brand text-cream rounded-br-sm"
                              : "bg-card border border-border/70 text-foreground rounded-bl-sm"
                          }`}
                        >
                          <p className="break-words whitespace-pre-wrap leading-relaxed">{m.body}</p>
                          <div
                            className={`mt-1 flex items-center justify-end gap-1 text-[9px] ${
                              isMine ? "text-cream/75" : "text-muted-foreground"
                            }`}
                          >
                            <span>{timeAgo(m.createdAt)}</span>
                            {isMine && <Check className="size-2.5" />}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (draft.trim() && !sendMut.isPending) sendMut.mutate();
                }}
                className="flex items-center gap-2 border-t border-border/70 p-2.5 bg-card"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${activeThread.peerName}...`}
                  className="flex-1 rounded-full border border-border/80 bg-background px-4 py-2 text-xs outline-none focus:border-brand"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sendMut.isPending}
                  aria-label="Send message"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-brand text-cream hover:opacity-90 disabled:opacity-50 transition"
                >
                  <Send className="size-3.5" />
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
