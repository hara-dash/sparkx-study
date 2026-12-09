import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Download,
  Eye,
  Flame,
  HardDrive,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Mic,
  MoreVertical,
  Plus,
  Reply,
  Search,
  Send,
  Smile,
  Square,
  Sticker,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useUser, timeAgo, initials } from "@/lib/auth";
import { IMAGE_ACCEPT, uploadImage, useMediaUrl } from "@/lib/media";
import {
  deleteLocalDmThread,
  deleteMessageForEveryone,
  deleteMessageForMe,
  exportDmBackupJson,
  getDmBackupMeta,
  getDmPreviewText,
  getLocalDmThreads,
  importDmBackupJson,
  markDmsSeen,
  markThreadRead,
  markViewOnceOpened,
  sendDirectMessage,
  syncRelayedDmsToLocal,
  toggleDmReaction,
  type DmReplyRef,
  type LocalDmMessage,
  type LocalDmThread,
} from "@/lib/dm";
import { toast } from "sonner";

export type Mention = { id: string; name: string };

const QUICK_REACTIONS = ["❤️", "😂", "😮", "😢", "🙏", "🔥", "👍"];
const QUICK_EMOJIS = ["😀", "😂", "🥹", "🔥", "💯", "🎉", "❤️", "🙏", "👏", "📚", "⚡", "🐾"];
const MIMO_STICKERS = [
  { id: "excited", label: "Hyped Mimo", url: "/assets/mascot/mimo_excited.jpg" },
  { id: "chai", label: "Chai Break", url: "/assets/mascot/mimo_chai.jpg" },
  { id: "welcome", label: "Hi!", url: "/assets/mascot/mimo_welcome.jpg" },
  { id: "sleep", label: "Sleepy", url: "/assets/mascot/mimo_sleeping_sticker.png" },
];
const CURATED_GIFS = [
  { label: "Study Hard", url: "https://media.giphy.com/media/13HgwGsXF0aiGY/giphy.gif" },
  { label: "You Got This", url: "https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif" },
  { label: "High Five", url: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif" },
  { label: "Mind Blown", url: "https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif" },
  { label: "Coffee Time", url: "https://media.giphy.com/media/3oriO04qxVReM5rJEm/giphy.gif" },
  { label: "Celebrate", url: "https://media.giphy.com/media/g9582DNuQppxC/giphy.gif" },
];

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

function DmMediaImage({ path, alt, className }: { path?: string; alt: string; className?: string }) {
  const { data: resolved } = useMediaUrl(path);
  const src = resolved || (path && /^(https?:|data:|\/)/.test(path) ? path : undefined);
  if (!src) {
    return <div className="h-36 w-48 animate-pulse rounded-xl bg-muted/60" />;
  }
  return <img src={src} alt={alt} className={className || "max-h-60 w-auto rounded-xl object-cover"} />;
}

async function fileToDataUrl(file: Blob): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

function DmTick({ status }: { status?: LocalDmMessage["status"] }) {
  if (status === "read") {
    return <CheckCheck className="size-3.5 text-sky-400" aria-label="Read" />;
  }
  if (status === "delivered") {
    return <CheckCheck className="size-3.5 opacity-75" aria-label="Delivered" />;
  }
  return <Check className="size-3.5 opacity-70" aria-label="Sent" />;
}

export function PrivateInbox({ userId }: { userId: string }) {
  const { user } = useUser();
  const qc = useQueryClient();
  const [threads, setThreads] = useState<LocalDmThread[]>(() => getLocalDmThreads(userId));
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const [peopleSearch, setPeopleSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [replyingTo, setReplyingTo] = useState<DmReplyRef | null>(null);
  const [activeMenuMsgId, setActiveMenuMsgId] = useState<string | null>(null);
  const [pickerTab, setPickerTab] = useState<"closed" | "emoji" | "sticker" | "gif">("closed");
  const [attachOpen, setAttachOpen] = useState(false);
  const [gifUrlInput, setGifUrlInput] = useState("");
  const [viewOnceModal, setViewOnceModal] = useState<{ msgId: string; mediaUrl: string; senderName: string } | null>(null);
  const [showBackupPanel, setShowBackupPanel] = useState(false);
  const [backupMeta, setBackupMeta] = useState(() => getDmBackupMeta(userId));
  const [recording, setRecording] = useState(false);
  const [recordSecs, setRecordSecs] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const viewOnceInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    markDmsSeen(userId);
    const refreshLocal = () => {
      setThreads(getLocalDmThreads(userId));
      setBackupMeta(getDmBackupMeta(userId));
    };
    window.addEventListener("sparkx-dm-updated", refreshLocal);
    return () => window.removeEventListener("sparkx-dm-updated", refreshLocal);
  }, [userId]);

  const syncQuery = useQuery({
    queryKey: ["private-messages", userId],
    refetchInterval: 15_000,
    queryFn: async () => {
      const next = await syncRelayedDmsToLocal(userId);
      markDmsSeen(userId);
      setThreads(next);
      return next;
    },
  });
  void syncQuery;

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

  useEffect(() => {
    if (!selectedPeerId && threads.length > 0 && typeof window !== "undefined" && window.innerWidth >= 768) {
      setSelectedPeerId(threads[0].peerId);
    }
  }, [threads, selectedPeerId]);

  useEffect(() => {
    if (selectedPeerId) {
      void markThreadRead(userId, selectedPeerId);
    }
  }, [userId, selectedPeerId, activeThread?.messages.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages.length]);

  const senderName = (user?.user_metadata?.display_name as string | undefined) || "Community Student";

  const sendMut = useMutation({
    mutationFn: async (opts?: {
      kind?: LocalDmMessage["kind"];
      body?: string;
      mediaUrl?: string;
      audioDurationSec?: number;
    }) => {
      if (!activeThread) throw new Error("Select a chat first");
      const kind = opts?.kind || "text";
      const body = opts?.body !== undefined ? opts.body : draft;
      await sendDirectMessage({
        senderId: userId,
        senderName,
        recipientId: activeThread.peerId,
        recipientName: activeThread.peerName,
        kind,
        body,
        mediaUrl: opts?.mediaUrl,
        audioDurationSec: opts?.audioDurationSec,
        replyTo: replyingTo || undefined,
      });
    },
    onSuccess: (_d, vars) => {
      if (!vars?.kind || vars.kind === "text") setDraft("");
      setReplyingTo(null);
      setPickerTab("closed");
      setAttachOpen(false);
      setThreads(getLocalDmThreads(userId));
      void qc.invalidateQueries({ queryKey: ["private-messages", userId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handlePhotoPick = async (file: File | undefined, viewOnce: boolean) => {
    if (!file || !activeThread) return;
    setAttachOpen(false);
    try {
      let mediaPath = "";
      try {
        mediaPath = await uploadImage(file, userId, "dm");
      } catch {
        mediaPath = await fileToDataUrl(file);
      }
      await sendMut.mutateAsync({
        kind: viewOnce ? "view_once_image" : "image",
        body: draft.trim(),
        mediaUrl: mediaPath,
      });
      if (draft.trim()) setDraft("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send photo");
    }
  };

  const startRecording = async () => {
    if (recording || !activeThread) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recordTimerRef.current) clearInterval(recordTimerRef.current);
        const chunks = audioChunksRef.current;
        const duration = recordSecs;
        setRecording(false);
        setRecordSecs(0);
        if (chunks.length === 0) return;
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        const dataUrl = await fileToDataUrl(blob);
        await sendMut.mutateAsync({
          kind: "audio",
          body: "",
          mediaUrl: dataUrl,
          audioDurationSec: Math.max(1, duration),
        });
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSecs(0);
      recordTimerRef.current = setInterval(() => {
        setRecordSecs((s) => s + 1);
      }, 1000);
    } catch {
      toast.error("Microphone access denied or unavailable");
    }
  };

  const stopRecording = (cancel = false) => {
    if (!recorderRef.current) return;
    if (cancel) {
      audioChunksRef.current = [];
    }
    try {
      recorderRef.current.stop();
    } catch {
      setRecording(false);
      setRecordSecs(0);
    }
  };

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
    toast.success("Chat backup downloaded!");
  };

  const handleRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const count = importDmBackupJson(userId, text);
      setThreads(getLocalDmThreads(userId));
      toast.success(`Restored ${count} message${count === 1 ? "" : "s"}!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not restore backup");
    }
  };

  const openViewOnce = (msg: LocalDmMessage) => {
    if (!msg.mediaUrl || msg.viewedOnce || !activeThread) return;
    setViewOnceModal({
      msgId: msg.id,
      mediaUrl: msg.mediaUrl,
      senderName: activeThread.peerName,
    });
  };

  const closeViewOnce = () => {
    if (viewOnceModal && activeThread) {
      void markViewOnceOpened(userId, activeThread.peerId, viewOnceModal.msgId);
    }
    setViewOnceModal(null);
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
              Messages
            </h2>
            <p className="text-[10px] text-muted-foreground font-medium">
              Private 1-on-1 study chats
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
            <span>Backup</span>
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
            <p className="text-xs font-extrabold text-foreground">Chat Backup</p>
            <p className="text-[11px] text-muted-foreground">
              Save a copy of your chats or restore them anytime.
              {backupMeta.lastBackupAt && ` Last backup: ${timeAgo(backupMeta.lastBackupAt)}.`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3 py-1.5 text-[11px] font-bold text-cream hover:opacity-90 transition"
            >
              <Download className="size-3.5" /> Export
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
      <div className="grid md:grid-cols-[260px_minmax(0,1fr)] min-h-[440px] max-h-[68dvh]">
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
                          ? `${last.senderId === userId ? "You: " : ""}${getDmPreviewText(last)}`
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
        <section className={`flex flex-col min-h-0 relative ${activeThread ? "flex" : "hidden md:flex"}`}>
          {!activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
              <div className="grid size-12 place-items-center rounded-2xl bg-brand/10 text-brand mb-3">
                <MessageSquare className="size-6" />
              </div>
              <p className="text-sm font-black text-foreground">Your Private Chats</p>
              <p className="mt-1 max-w-xs text-xs">
                Select a conversation on the left or click <strong>New Chat</strong> to message someone.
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
                      Private chat
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  title="Clear this chat"
                  onClick={() => {
                    deleteLocalDmThread(userId, activeThread.peerId);
                    setSelectedPeerId(null);
                    setThreads(getLocalDmThreads(userId));
                    toast.success("Chat cleared");
                  }}
                  className="rounded-lg p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>

              {/* Chat Bubbles */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-muted/10">
                {activeThread.messages.length === 0 ? (
                  <p className="py-10 text-center text-xs text-muted-foreground">
                    Say hi to {activeThread.peerName}! 👋
                  </p>
                ) : (
                  activeThread.messages.map((m) => {
                    const isMine = m.senderId === userId;
                    const reactionEntries = Object.entries(m.reactions || {});
                    const menuOpen = activeMenuMsgId === m.id;
                    const kind = m.kind || "text";

                    return (
                      <div key={m.id} className={`group flex flex-col ${isMine ? "items-end" : "items-start"}`}>
                        <div className={`relative flex items-end gap-1.5 max-w-[85%] ${isMine ? "flex-row-reverse" : "flex-row"}`}>
                          {/* Bubble */}
                          <div
                            className={`rounded-2xl px-3.5 py-2 text-xs shadow-xs ${
                              m.deletedForEveryone
                                ? "bg-muted/60 border border-border/50 text-muted-foreground italic"
                                : kind === "sticker"
                                  ? "bg-transparent shadow-none p-1"
                                  : isMine
                                    ? "bg-brand text-cream rounded-br-sm"
                                    : "bg-card border border-border/70 text-foreground rounded-bl-sm"
                            }`}
                          >
                            {/* Quoted Reply */}
                            {!m.deletedForEveryone && m.replyTo && (
                              <div
                                className={`mb-1.5 rounded-xl border-l-2 px-2.5 py-1 text-[11px] ${
                                  isMine
                                    ? "border-cream/70 bg-black/15 text-cream/90"
                                    : "border-brand bg-muted/60 text-muted-foreground"
                                }`}
                              >
                                <p className="font-bold text-[10px]">{m.replyTo.senderName}</p>
                                <p className="truncate">{m.replyTo.preview}</p>
                              </div>
                            )}

                            {/* Body by Kind */}
                            {m.deletedForEveryone ? (
                              <span>🚫 This message was deleted</span>
                            ) : kind === "sticker" ? (
                              <img
                                src={m.mediaUrl}
                                alt="Sticker"
                                className="size-24 rounded-2xl object-cover shadow-sm"
                              />
                            ) : kind === "gif" ? (
                              <img
                                src={m.mediaUrl}
                                alt="GIF"
                                className="max-h-48 w-auto rounded-xl object-cover"
                              />
                            ) : kind === "image" ? (
                              <div className="space-y-1.5">
                                <DmMediaImage path={m.mediaUrl} alt="Photo" />
                                {m.body && <p className="break-words whitespace-pre-wrap">{m.body}</p>}
                              </div>
                            ) : kind === "view_once_image" ? (
                              m.viewedOnce ? (
                                <span className="inline-flex items-center gap-1.5 opacity-75 italic">
                                  <Eye className="size-3.5" /> Photo opened
                                </span>
                              ) : isMine ? (
                                <span className="inline-flex items-center gap-1.5 font-semibold">
                                  <Flame className="size-3.5" /> Photo (View once)
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openViewOnce(m)}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-brand/15 px-2.5 py-1 text-xs font-bold text-brand hover:bg-brand/25 transition"
                                >
                                  <Flame className="size-3.5" /> View once photo
                                </button>
                              )
                            ) : kind === "audio" ? (
                              <div className="flex items-center gap-2">
                                <audio controls src={m.mediaUrl} className="h-8 max-w-[200px]" />
                                {m.audioDurationSec ? (
                                  <span className="text-[10px] opacity-75">{m.audioDurationSec}s</span>
                                ) : null}
                              </div>
                            ) : (
                              <p className="break-words whitespace-pre-wrap leading-relaxed">{m.body}</p>
                            )}

                            {/* Timestamp & WhatsApp Ticks */}
                            <div
                              className={`mt-1 flex items-center justify-end gap-1 text-[9px] ${
                                kind === "sticker"
                                  ? "text-muted-foreground"
                                  : isMine
                                    ? "text-cream/80"
                                    : "text-muted-foreground"
                              }`}
                            >
                              <span>{timeAgo(m.createdAt)}</span>
                              {isMine && !m.deletedForEveryone && <DmTick status={m.status} />}
                            </div>
                          </div>

                          {/* Hover/Tap Action Trigger */}
                          {!m.deletedForEveryone && (
                            <button
                              type="button"
                              onClick={() => setActiveMenuMsgId(menuOpen ? null : m.id)}
                              className="opacity-60 sm:opacity-0 group-hover:opacity-100 rounded-full p-1 text-muted-foreground hover:bg-muted transition shrink-0"
                              aria-label="Message actions"
                            >
                              <MoreVertical className="size-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Emoji Reaction Chips */}
                        {reactionEntries.length > 0 && (
                          <div className="mt-0.5 flex flex-wrap gap-1 px-1">
                            {reactionEntries.map(([uid, emoji]) => (
                              <button
                                key={uid}
                                type="button"
                                onClick={() => void toggleDmReaction(userId, activeThread.peerId, m.id, emoji)}
                                className="rounded-full border border-border/70 bg-card px-1.5 py-0.5 text-[11px] shadow-xs hover:scale-110 transition"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Quick Action Menu (React, Reply, Delete for me / everyone) */}
                        {menuOpen && (
                          <div className="mt-1 z-20 rounded-2xl border border-border bg-card p-2 shadow-lg space-y-1.5">
                            <div className="flex items-center gap-1 border-b border-border/60 pb-1.5">
                              {QUICK_REACTIONS.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => {
                                    void toggleDmReaction(userId, activeThread.peerId, m.id, emoji);
                                    setActiveMenuMsgId(null);
                                  }}
                                  className="rounded-lg p-1 text-sm hover:bg-muted transition"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                            <div className="flex flex-wrap gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyingTo({
                                    id: m.id,
                                    senderName: isMine ? "You" : activeThread.peerName,
                                    preview: getDmPreviewText(m),
                                    kind,
                                  });
                                  setActiveMenuMsgId(null);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold hover:bg-muted"
                              >
                                <Reply className="size-3" /> Reply
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteMessageForMe(userId, activeThread.peerId, m.id);
                                  setActiveMenuMsgId(null);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-muted-foreground hover:bg-muted"
                              >
                                <Trash2 className="size-3" /> Delete for me
                              </button>
                              {isMine && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void deleteMessageForEveryone(userId, activeThread.peerId, m.id);
                                    setActiveMenuMsgId(null);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-destructive hover:bg-destructive/10"
                                >
                                  <Trash2 className="size-3" /> Delete for everyone
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Reply Preview Bar */}
              {replyingTo && (
                <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-muted/40 px-3 py-1.5 text-xs">
                  <div className="min-w-0 border-l-2 border-brand pl-2">
                    <p className="text-[10px] font-extrabold text-brand">Replying to {replyingTo.senderName}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{replyingTo.preview}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(null)}
                    className="rounded-full p-1 text-muted-foreground hover:bg-muted"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              )}

              {/* Emoji / Sticker / GIF Picker Drawer */}
              {pickerTab !== "closed" && (
                <div className="border-t border-border/70 bg-card p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1">
                      {(["emoji", "sticker", "gif"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setPickerTab(t)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition ${
                            pickerTab === t ? "bg-brand text-cream" : "text-muted-foreground hover:bg-muted"
                          }`}
                        >
                          {t === "gif" ? "GIF" : `${t}s`}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPickerTab("closed")}
                      className="rounded-full p-1 text-muted-foreground hover:bg-muted"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>

                  {pickerTab === "emoji" && (
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setDraft((d) => d + em)}
                          className="rounded-lg p-1.5 text-lg hover:bg-muted transition"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  )}

                  {pickerTab === "sticker" && (
                    <div className="grid grid-cols-4 gap-2">
                      {MIMO_STICKERS.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => void sendMut.mutateAsync({ kind: "sticker", body: st.label, mediaUrl: st.url })}
                          className="flex flex-col items-center gap-1 rounded-xl border border-border/60 p-1.5 hover:border-brand transition"
                        >
                          <img src={st.url} alt={st.label} className="size-12 rounded-xl object-cover" />
                          <span className="text-[9px] font-bold text-muted-foreground truncate w-full text-center">{st.label}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {pickerTab === "gif" && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-1.5 max-h-36 overflow-y-auto">
                        {CURATED_GIFS.map((g) => (
                          <button
                            key={g.url}
                            type="button"
                            onClick={() => void sendMut.mutateAsync({ kind: "gif", body: g.label, mediaUrl: g.url })}
                            className="overflow-hidden rounded-xl border border-border/60 hover:border-brand transition"
                          >
                            <img src={g.url} alt={g.label} className="h-16 w-full object-cover" />
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          value={gifUrlInput}
                          onChange={(e) => setGifUrlInput(e.target.value)}
                          placeholder="Or paste GIF image URL..."
                          className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] outline-none focus:border-brand"
                        />
                        <button
                          type="button"
                          disabled={!gifUrlInput.trim()}
                          onClick={() => {
                            void sendMut.mutateAsync({ kind: "gif", body: "GIF", mediaUrl: gifUrlInput.trim() });
                            setGifUrlInput("");
                          }}
                          className="rounded-lg bg-brand px-2.5 py-1 text-[11px] font-bold text-cream disabled:opacity-50"
                        >
                          Send
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Attach Menu Popover */}
              {attachOpen && (
                <div className="border-t border-border/70 bg-card px-3 py-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-muted/60 px-3 py-1.5 text-xs font-bold hover:bg-muted transition"
                  >
                    <ImageIcon className="size-3.5 text-brand" /> Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => viewOnceInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-muted/60 px-3 py-1.5 text-xs font-bold hover:bg-muted transition"
                  >
                    <Flame className="size-3.5 text-amber-500" /> 1-Time View Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachOpen(false);
                      setPickerTab("sticker");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-muted/60 px-3 py-1.5 text-xs font-bold hover:bg-muted transition"
                  >
                    <Sticker className="size-3.5 text-emerald-500" /> Sticker
                  </button>
                </div>
              )}

              <input
                ref={photoInputRef}
                type="file"
                accept={IMAGE_ACCEPT}
                className="hidden"
                onChange={(e) => {
                  void handlePhotoPick(e.target.files?.[0], false);
                  e.target.value = "";
                }}
              />
              <input
                ref={viewOnceInputRef}
                type="file"
                accept={IMAGE_ACCEPT}
                className="hidden"
                onChange={(e) => {
                  void handlePhotoPick(e.target.files?.[0], true);
                  e.target.value = "";
                }}
              />

              {/* Minimalistic WhatsApp-style Composer */}
              {recording ? (
                <div className="flex items-center justify-between gap-2 border-t border-border/70 px-3 py-2.5 bg-card">
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-500">
                    <span className="size-2.5 rounded-full bg-rose-500 animate-pulse" />
                    Recording voice note… {recordSecs}s
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => stopRecording(true)}
                      className="rounded-full border border-border px-3 py-1.5 text-xs font-bold text-muted-foreground hover:bg-muted"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => stopRecording(false)}
                      className="inline-flex items-center gap-1 rounded-full bg-brand px-3.5 py-1.5 text-xs font-black text-cream"
                    >
                      <Square className="size-3 fill-current" /> Send
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (draft.trim() && !sendMut.isPending) void sendMut.mutateAsync(undefined);
                  }}
                  className="flex items-center gap-1.5 border-t border-border/70 p-2 bg-card"
                >
                  <button
                    type="button"
                    onClick={() => setAttachOpen((v) => !v)}
                    aria-label="Attach photo or sticker"
                    className={`grid size-9 shrink-0 place-items-center rounded-full transition ${
                      attachOpen ? "bg-brand/15 text-brand" : "text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <Plus className="size-4" />
                  </button>

                  <div className="flex flex-1 items-center rounded-full border border-border/80 bg-background px-3 py-1.5 focus-within:border-brand">
                    <button
                      type="button"
                      onClick={() => setPickerTab((p) => (p === "closed" ? "emoji" : "closed"))}
                      aria-label="Emoji, Stickers & GIFs"
                      className="mr-2 text-muted-foreground hover:text-brand transition shrink-0"
                    >
                      <Smile className="size-4" />
                    </button>
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={`Message ${activeThread.peerName}...`}
                      className="w-full bg-transparent text-xs outline-none"
                    />
                  </div>

                  {draft.trim() ? (
                    <button
                      type="submit"
                      disabled={sendMut.isPending}
                      aria-label="Send message"
                      className="grid size-9 shrink-0 place-items-center rounded-full bg-brand text-cream hover:opacity-90 disabled:opacity-50 transition"
                    >
                      <Send className="size-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void startRecording()}
                      aria-label="Record voice message"
                      title="Record voice note"
                      className="grid size-9 shrink-0 place-items-center rounded-full bg-brand text-cream hover:opacity-90 transition"
                    >
                      <Mic className="size-4" />
                    </button>
                  )}
                </form>
              )}
            </>
          )}
        </section>
      </div>

      {/* 1-Time View Photo Fullscreen Modal */}
      {viewOnceModal && (
        <div
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-black/95 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="mb-3 flex w-full max-w-lg items-center justify-between text-white">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Flame className="size-4 text-amber-400" />
              <span>{viewOnceModal.senderName} • View once</span>
            </div>
            <button
              type="button"
              onClick={closeViewOnce}
              className="rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
              aria-label="Close photo"
            >
              <X className="size-4" />
            </button>
          </div>
          <DmMediaImage
            path={viewOnceModal.mediaUrl}
            alt="View once photo"
            className="max-h-[75dvh] max-w-full rounded-2xl object-contain"
          />
          <p className="mt-3 text-[11px] text-white/60">
            This photo disappears after you close it.
          </p>
        </div>
      )}
    </div>
  );
}
