import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Award,
  BarChart3,
  Bell,
  BellOff,
  Camera,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Flame,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Mic,
  MoreVertical,
  Palette,
  Pencil,
  Plus,
  Reply,
  Search,
  Send,
  ShieldCheck,
  Smile,
  Square,
  SquarePen,
  Star,
  Sticker,
  Tag,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin, useUser, timeAgo, initials } from "@/lib/auth";
import { useMyStats } from "@/lib/stats";
import { getLevelInfo, useUserLevel } from "@/lib/gamification";
import { IMAGE_ACCEPT, uploadImage, useMediaUrl } from "@/lib/media";
import {
  DM_ACCENT_OPTIONS,
  deleteLocalDmThread,
  deleteMessageForEveryone,
  deleteMessageForMe,
  exportDmBackupJson,
  getDmBackupMeta,
  getDmContactMetaMap,
  getDmPreviewText,
  getDmThemePrefs,
  getLocalDmThreads,
  importDmBackupJson,
  markDmsSeen,
  markThreadRead,
  markViewOnceOpened,
  saveDmThemePrefs,
  sendDirectMessage,
  syncRelayedDmsToLocal,
  toggleDmReaction,
  updateDmContactMeta,
  type DmReplyRef,
  type LocalDmMessage,
  type LocalDmThread,
} from "@/lib/dm";
import { toast } from "sonner";

export type Mention = { id: string; name: string };

interface DmStoryViewer {
  viewerId: string;
  viewerName: string;
  viewedAt: string;
}

interface DmStoryPayload {
  id: string;
  mediaUrl: string;
  caption?: string;
  createdAt: string;
  expiresAt: string;
  viewers?: DmStoryViewer[];
}

interface PeerDmProfile {
  display_name: string;
  dm_handle: string | null;
  dm_photos: string[];
  dm_story: DmStoryPayload | null;
}

const DM_PRIVACY_SEEN_PREFIX = "sparkx_dm_privacy_notice_v1_";
const CONTACT_TAG_PRESETS = ["Study Buddy", "Exam Partner", "Friend", "Important"];
const DM_DOODLE_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180' fill='none' stroke='%237C3AED' stroke-width='1.35' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M24 28l6-10 4 7 7-3-7 12z'/%3E%3Ccircle cx='88' cy='26' r='8'/%3E%3Cpath d='M84 26h8M88 22v8'/%3E%3Crect x='132' y='18' width='22' height='16' rx='3'/%3E%3Cpath d='M132 24h22'/%3E%3Cpath d='M20 82c0-7 6-12 14-12s14 5 14 12c0 6-5 11-12 12l-6 5v-5c-6-1-10-6-10-12z'/%3E%3Cpath d='M92 78l4 8 9 1-6 6 2 9-9-4-9 4 2-9-6-6 9-1z'/%3E%3Cpath d='M140 76h18v12a9 9 0 0 1-18 0V76zM158 79h4a3 3 0 0 1 0 6h-4'/%3E%3Cpath d='M28 134l16-16 6 6-16 16-8 2z'/%3E%3Ccircle cx='96' cy='140' r='10'/%3E%3Cellipse cx='96' cy='140' rx='16' ry='5' transform='rotate(-25 96 140)'/%3E%3Cpath d='M138 148v-10a10 10 0 0 1 20 0v10M138 144h-3v6h3M158 144h3v6h-3'/%3E%3C/svg%3E")`;
const QUICK_REACTIONS = ["❤️", "😂", "😮", "😢", "🙏", "🔥", "👍"];
const QUICK_EMOJIS = [
  "😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣",
  "😊", "😇", "🙂", "😉", "😍", "🥰", "😘", "😋",
  "😜", "🤪", "🤨", "🧐", "🤓", "😎", "🥳", "🥹",
  "😭", "😤", "😠", "🤯", "😳", "🥺", "😴", "🤔",
  "🤗", "🫡", "🤫", "🫠", "👍", "👎", "👏", "🙌",
  "🙏", "🤝", "💪", "✌️", "🤞", "🫶", "❤️", "🧡",
  "💜", "💔", "🔥", "💯", "✨", "🎉", "📚", "⚡",
];
const MIMO_STICKERS = [
  { id: "excited", label: "Hyped", url: "/assets/mascot/mimo_excited.jpg" },
  { id: "chai", label: "Chai", url: "/assets/mascot/mimo_chai.jpg" },
  { id: "welcome", label: "Hi!", url: "/assets/mascot/mimo_welcome.jpg" },
  { id: "sleep", label: "Sleepy", url: "/assets/mascot/mimo_sleeping_sticker.png" },
];
const CURATED_GIFS = [
  { label: "Study Hard", tags: "study work focus books reading", url: "https://media.giphy.com/media/13HgwGsXF0aiGY/giphy.gif" },
  { label: "You Got This", tags: "motivate yes win good luck", url: "https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif" },
  { label: "High Five", tags: "high five clap dance happy", url: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif" },
  { label: "Mind Blown", tags: "mind blown wow shocked crazy", url: "https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif" },
  { label: "Coffee Time", tags: "coffee tired morning study late night", url: "https://media.giphy.com/media/3oriO04qxVReM5rJEm/giphy.gif" },
  { label: "Celebrate", tags: "happy party congrats celebration win", url: "https://media.giphy.com/media/g9582DNuQppxC/giphy.gif" },
  { label: "Clap", tags: "clap bravo applause nice well done", url: "https://media.giphy.com/media/l3q2XhfQ8oCkm1Ts4/giphy.gif" },
  { label: "Fire", tags: "fire lit hot awesome amazing", url: "https://media.giphy.com/media/3o7TKr3nzbh5WgCFxe/giphy.gif" },
  { label: "Laugh", tags: "laugh lol haha funny", url: "https://media.giphy.com/media/10JhviFuU2gWD6/giphy.gif" },
  { label: "Thumbs Up", tags: "thumbs up ok yes good agree", url: "https://media.giphy.com/media/111ebonMs90YLu/giphy.gif" },
  { label: "Cry", tags: "cry sad tears emotional", url: "https://media.giphy.com/media/L95W4wv8nnb9K/giphy.gif" },
  { label: "No", tags: "no nope shake head", url: "https://media.giphy.com/media/3o7btT1T9qpQZWhNlK/giphy.gif" },
  { label: "Thinking", tags: "think hmm confused math", url: "https://media.giphy.com/media/3o7buirYcmV5nSwIRW/giphy.gif" },
  { label: "Hi", tags: "hi hello wave hey", url: "https://media.giphy.com/media/ASd0Ukj0y3qMM/giphy.gif" },
  { label: "Love", tags: "love heart cute", url: "https://media.giphy.com/media/3o7TKoWXm3okO1kgHC/giphy.gif" },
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
    return <div className="h-36 w-48 animate-pulse rounded-2xl bg-muted/60" />;
  }
  return <img src={src} alt={alt} className={className || "max-h-64 w-auto rounded-2xl object-cover"} />;
}

async function fileToDataUrl(file: Blob): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

function DmAvatar({
  photoPath,
  name,
  sizeClass = "size-10",
  textClass = "text-xs",
  accentHex = "#7C3AED",
}: {
  photoPath?: string;
  name: string;
  sizeClass?: string;
  textClass?: string;
  accentHex?: string;
}) {
  const { data: resolved } = useMediaUrl(photoPath);
  const src = resolved || (photoPath && /^(https?:|data:|\/)/.test(photoPath) ? photoPath : undefined);
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-full object-cover border border-border/50`}
      />
    );
  }
  return (
    <div
      style={{ backgroundColor: `${accentHex}22`, color: accentHex }}
      className={`grid ${sizeClass} shrink-0 place-items-center rounded-full ${textClass} font-black`}
    >
      {initials(name)}
    </div>
  );
}

function DmTick({ status }: { status?: LocalDmMessage["status"] }) {
  if (status === "read") {
    return <CheckCheck className="size-3.5 text-emerald-200" aria-label="Read" />;
  }
  if (status === "delivered") {
    return <CheckCheck className="size-3.5 opacity-80" aria-label="Delivered" />;
  }
  return <Check className="size-3.5 opacity-75" aria-label="Sent" />;
}

/**
 * Signal-inspired minimalist 2-pane Direct Messenger.
 */
export function PrivateInbox({ userId }: { userId: string }) {
  const { user } = useUser();
  const isOwner = useIsAdmin();
  const qc = useQueryClient();
  const { data: myStats } = useMyStats(userId);
  const { data: myLevel } = useUserLevel(userId);
  const [studyCardMenuOpen, setStudyCardMenuOpen] = useState(false);
  const [storyMode, setStoryMode] = useState<"photo" | "study_card">("photo");
  const [threads, setThreads] = useState<LocalDmThread[]>(() => getLocalDmThreads(userId));
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const [lookupHandle, setLookupHandle] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [showHandleEditor, setShowHandleEditor] = useState(false);
  const [handleInput, setHandleInput] = useState("");
  const [savingHandle, setSavingHandle] = useState(false);
  const [myHandle, setMyHandle] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(`sparkx_my_dm_handle_${userId}`);
    } catch {
      return null;
    }
  });
  const [draft, setDraft] = useState("");
  const [replyingTo, setReplyingTo] = useState<DmReplyRef | null>(null);
  const [activeMenuMsgId, setActiveMenuMsgId] = useState<string | null>(null);
  const [pickerTab, setPickerTab] = useState<"closed" | "emoji" | "sticker" | "gif">("closed");
  const [attachOpen, setAttachOpen] = useState(false);
  const [gifQuery, setGifQuery] = useState("");
  const [gifUrlInput, setGifUrlInput] = useState("");
  const [viewOnceModal, setViewOnceModal] = useState<{ msgId: string; mediaUrl: string; senderName: string } | null>(null);
  const [sidebarMenuOpen, setSidebarMenuOpen] = useState(false);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const [backupMeta, setBackupMeta] = useState(() => getDmBackupMeta(userId));
  const [recording, setRecording] = useState(false);
  const [recordSecs, setRecordSecs] = useState(0);
  const [profileModal, setProfileModal] = useState<{
    peerId: string;
    name: string;
    handle: string | null;
    photos: string[];
    isSelf: boolean;
  } | null>(null);
  const [photoSlideIdx, setPhotoSlideIdx] = useState(0);
  const [uploadingDmPhoto, setUploadingDmPhoto] = useState(false);
  const [storyViewer, setStoryViewer] = useState<{
    ownerId: string;
    name: string;
    photo?: string;
    story: DmStoryPayload;
    isSelf: boolean;
  } | null>(null);
  const [storyComposerOpen, setStoryComposerOpen] = useState(false);
  const [storyCaption, setStoryCaption] = useState("");
  const [storyFile, setStoryFile] = useState<File | null>(null);
  const [storyPreview, setStoryPreview] = useState<string | null>(null);
  const [postingStory, setPostingStory] = useState(false);
  const [storyReplyText, setStoryReplyText] = useState("");
  const [showViewersList, setShowViewersList] = useState(false);
  const [localMyStory, setLocalMyStory] = useState<DmStoryPayload | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(`sparkx_my_dm_story_${userId}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as DmStoryPayload;
      return Date.parse(parsed.expiresAt) > Date.now() ? parsed : null;
    } catch {
      return null;
    }
  });
  const [contactMeta, setContactMeta] = useState(() => getDmContactMetaMap(userId));
  const [dmTheme, setDmTheme] = useState(() => getDmThemePrefs(userId));
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [renameModal, setRenameModal] = useState<{
    peerId: string;
    originalName: string;
    nickname: string;
    tag: string;
  } | null>(null);
  const dmPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const storyFileInputRef = useRef<HTMLInputElement | null>(null);

  const displayNameOf = (peerId: string, fallback: string) =>
    contactMeta[peerId]?.nickname || fallback;
  const [privacyModalOpen, setPrivacyModalOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(`${DM_PRIVACY_SEEN_PREFIX}${userId}`) !== "1";
    } catch {
      return false;
    }
  });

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
      setContactMeta(getDmContactMetaMap(userId));
      setDmTheme(getDmThemePrefs(userId));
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

  const peerIdsKey = useMemo(
    () => threads.map((t) => t.peerId).sort().join(","),
    [threads],
  );

  const peerProfilesQuery = useQuery({
    queryKey: ["dm-peer-profiles", userId, peerIdsKey],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      if (!token) return {} as Record<string, PeerDmProfile>;
      const res = await fetch(
        `/api/dm-handle?action=peer_profiles&ids=${encodeURIComponent(peerIdsKey)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!res.ok) return {} as Record<string, PeerDmProfile>;
      const json = (await res.json()) as { profiles?: Record<string, PeerDmProfile> };
      return json.profiles || {};
    },
  });

  const peerProfiles = peerProfilesQuery.data || {};
  const myDmProfile = peerProfiles[userId];
  const myDmPhotos = myDmProfile?.dm_photos || [];
  const myDmStory = myDmProfile?.dm_story || localMyStory || null;

  const activeStoriesList = useMemo(() => {
    const list: Array<{ ownerId: string; name: string; photo?: string; story: DmStoryPayload }> = [];
    for (const t of threads) {
      const prof = peerProfiles[t.peerId];
      if (prof?.dm_story) {
        list.push({
          ownerId: t.peerId,
          name: prof.display_name || t.peerName,
          photo: prof.dm_photos?.[0],
          story: prof.dm_story,
        });
      }
    }
    return list;
  }, [threads, peerProfiles]);

  const saveMyDmPhotos = async (nextPhotos: string[]) => {
    const limited = nextPhotos.slice(0, 3);
    const { data: sess } = await supabase.auth.getSession();
    const token = sess.session?.access_token;
    const res = await fetch("/api/dm-handle", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ action: "set_photos", photos: limited }),
    });
    const json = (await res.json()) as { dm_photos?: string[]; error?: string };
    if (!res.ok) throw new Error(json.error || "Could not save photos");
    if (profileModal?.isSelf) {
      setProfileModal({ ...profileModal, photos: json.dm_photos || limited });
    }
    void qc.invalidateQueries({ queryKey: ["dm-peer-profiles", userId] });
  };

  const handleAddDmPhoto = async (file: File | undefined) => {
    if (!file) return;
    if (myDmPhotos.length >= 3) {
      toast.error("You can set up to 3 DM photos");
      return;
    }
    setUploadingDmPhoto(true);
    try {
      let path = "";
      try {
        path = await uploadImage(file, userId, "dm-profile");
      } catch {
        path = await fileToDataUrl(file);
      }
      await saveMyDmPhotos([...myDmPhotos, path]);
      toast.success("DM photo added!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload photo");
    } finally {
      setUploadingDmPhoto(false);
    }
  };

  const handlePostStory = async () => {
    if (!storyFile) return;
    setPostingStory(true);
    try {
      let mediaPath = "";
      try {
        mediaPath = await uploadImage(storyFile, userId, "dm-story");
      } catch {
        mediaPath = await fileToDataUrl(storyFile);
      }
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      const res = await fetch("/api/dm-handle", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: "set_story",
          story: { mediaUrl: mediaPath, caption: storyCaption.trim() },
        }),
      });
      if (!res.ok) throw new Error("Could not post story");
      const resData = (await res.json()) as { dm_story?: DmStoryPayload | null };
      if (resData.dm_story) {
        setLocalMyStory(resData.dm_story);
        try {
          window.localStorage.setItem(`sparkx_my_dm_story_${userId}`, JSON.stringify(resData.dm_story));
        } catch {}
      }
      setStoryComposerOpen(false);
      setStoryFile(null);
      setStoryPreview(null);
      setStoryCaption("");
      void qc.invalidateQueries({ queryKey: ["dm-peer-profiles", userId] });
      toast.success("Post shared for 24h!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not post story");
    } finally {
      setPostingStory(false);
    }
  };

  const handleDeleteMyStory = async () => {
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      await fetch("/api/dm-handle", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action: "set_story", story: null }),
      });
      setLocalMyStory(null);
      try {
        window.localStorage.removeItem(`sparkx_my_dm_story_${userId}`);
      } catch {}
      setStoryViewer(null);
      setShowViewersList(false);
      void qc.invalidateQueries({ queryKey: ["dm-peer-profiles", userId] });
      toast.success("Post removed");
    } catch {
      toast.error("Could not remove story");
    }
  };

  const myHandleQuery = useQuery({
    queryKey: ["my-dm-handle", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("focus_layout")
        .eq("id", userId)
        .maybeSingle();
      const fl = data?.focus_layout as Record<string, unknown> | null;
      const h = typeof fl?.dm_handle === "string" ? fl.dm_handle : null;
      if (h) {
        setMyHandle(h);
        setHandleInput(h);
        try {
          window.localStorage.setItem(`sparkx_my_dm_handle_${userId}`, h);
        } catch {}
      }
      return h;
    },
  });
  void myHandleQuery;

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

  const dismissPrivacyNotice = () => {
    try {
      window.localStorage.setItem(`${DM_PRIVACY_SEEN_PREFIX}${userId}`, "1");
    } catch {}
    setPrivacyModalOpen(false);
  };

  const senderName = (user?.user_metadata?.display_name as string | undefined) || "Community Student";

  const totalSparks = myLevel?.sparks ?? 0;
  const currentStreak = myStats?.current ?? 0;
  const studyDays = myStats?.studyDays ?? 0;
  const levelInfo = getLevelInfo(totalSparks);

  const studyCards = [
    {
      id: "today",
      title: "Study Consistency",
      value: `${studyDays} Study Days`,
      subtitle: myStats?.studiedToday ? "Studied today ✅" : "Ready for today's sprint",
      emoji: "⏱️",
    },
    {
      id: "streak",
      title: "Streak & Sparks",
      value: `${currentStreak}d Streak`,
      subtitle: `${totalSparks.toLocaleString()} Sparks earned`,
      emoji: "🔥",
    },
    {
      id: "level",
      title: `Level ${levelInfo.level} · ${levelInfo.current.name}`,
      value: `${levelInfo.current.icon} ${Math.round(levelInfo.progress)}%`,
      subtitle: "SparkX Progression Rank",
      emoji: "🏆",
    },
  ];

  const handlePostStudyCardStory = async (card: (typeof studyCards)[number]) => {
    setPostingStory(true);
    try {
      const encoded = `study_card:${JSON.stringify(card)}`;
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      const res = await fetch("/api/dm-handle", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: "set_story",
          story: { mediaUrl: encoded, caption: storyCaption.trim() || `${card.emoji} ${card.title}: ${card.value}` },
        }),
      });
      if (!res.ok) throw new Error("Could not post story");
      const resData = (await res.json()) as { dm_story?: DmStoryPayload | null };
      if (resData.dm_story) {
        setLocalMyStory(resData.dm_story);
        try {
          window.localStorage.setItem(`sparkx_my_dm_story_${userId}`, JSON.stringify(resData.dm_story));
        } catch {}
      }
      setStoryComposerOpen(false);
      setStoryCaption("");
      void qc.invalidateQueries({ queryKey: ["dm-peer-profiles", userId] });
      toast.success("Study card shared to your 24h Post!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not post story");
    } finally {
      setPostingStory(false);
    }
  };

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
    if (cancel) audioChunksRef.current = [];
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
    setLookupHandle("");
    setLookupError(null);
  };

  const handleExactLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = lookupHandle.trim().replace(/^@+/, "").toLowerCase();
    if (!clean) return;
    setLookupBusy(true);
    setLookupError(null);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      const res = await fetch(`/api/dm-handle?handle=${encodeURIComponent(clean)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = (await res.json()) as {
        found?: boolean;
        self?: boolean;
        error?: string;
        user?: { id: string; handle: string; display_name: string };
      };
      if (!res.ok) {
        setLookupError(json.error || "Could not find user");
        return;
      }
      if (json.self) {
        setLookupError("That's your own @username!");
        return;
      }
      if (!json.found || !json.user) {
        setLookupError(`No user found with @${clean}`);
        return;
      }
      startChatWith({
        id: json.user.id,
        display_name: `${json.user.display_name} (@${json.user.handle})`,
      });
    } catch {
      setLookupError("Could not look up @username right now");
    } finally {
      setLookupBusy(false);
    }
  };

  const handleSaveMyHandle = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = handleInput.trim().replace(/^@+/, "").toLowerCase();
    if (!clean) return;
    setSavingHandle(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      const res = await fetch("/api/dm-handle", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ handle: clean }),
      });
      const json = (await res.json()) as { success?: boolean; handle?: string; error?: string };
      if (!res.ok || !json.handle) {
        toast.error(json.error || "Could not save @username");
        return;
      }
      setMyHandle(json.handle);
      setHandleInput(json.handle);
      try {
        window.localStorage.setItem(`sparkx_my_dm_handle_${userId}`, json.handle);
      } catch {}
      setShowHandleEditor(false);
      void qc.invalidateQueries({ queryKey: ["my-dm-handle", userId] });
      toast.success(`Your tag is now @${json.handle}`);
    } catch {
      toast.error("Could not save @username");
    } finally {
      setSavingHandle(false);
    }
  };

  const handleDownloadBackup = () => {
    const json = exportDmBackupJson(userId);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sparkx-chats-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSidebarMenuOpen(false);
    toast.success("Chat backup saved!");
  };

  const handleRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    setSidebarMenuOpen(false);
    try {
      const text = await file.text();
      const count = importDmBackupJson(userId, text);
      setThreads(getLocalDmThreads(userId));
      toast.success(`Restored ${count} message${count === 1 ? "" : "s"}`);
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
    <div className="rounded-3xl border border-border/60 bg-card/95 shadow-sm overflow-hidden">
      {/* Hidden backup file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => void handleRestoreFile(e.target.files?.[0])}
      />

      {/* Signal-style Clean 2-Pane Messenger */}
      <div className="grid md:grid-cols-[290px_minmax(0,1fr)] min-h-[500px] h-[72dvh] max-h-[760px]">
        {/* Left Sidebar: Chats List */}
        <aside
          className={`flex flex-col border-r border-border/50 bg-background/40 ${
            activeThread ? "hidden md:flex" : "flex"
          }`}
        >
          {/* Signal Sidebar Header */}
          <div className="flex items-center justify-between px-4 pt-4 pb-2.5 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="font-display text-lg font-black tracking-tight text-foreground">
                SparkX DM
              </h2>
              <button
                type="button"
                onClick={() => setShowHandleEditor((v) => !v)}
                style={{ color: dmTheme.accentHex }}
                className="truncate rounded-full bg-muted/80 hover:bg-muted px-2 py-0.5 text-[10px] font-bold transition"
                title="Set or change your @username tag"
              >
                {myHandle ? `@${myHandle}` : "Set @tag"}
              </button>
            </div>
            <div className="relative flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowNewChat((v) => !v)}
                aria-label="New message"
                title="New message"
                className="grid size-8 place-items-center rounded-full text-foreground/80 hover:bg-muted transition"
              >
                <SquarePen className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarMenuOpen((v) => !v)}
                aria-label="Chat options"
                className="grid size-8 place-items-center rounded-full text-foreground/80 hover:bg-muted transition"
              >
                <MoreVertical className="size-4" />
              </button>

              {sidebarMenuOpen && (
                <div className="absolute right-0 top-10 z-50 w-56 rounded-2xl border border-border bg-background/95 backdrop-blur-md p-1.5 shadow-2xl space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarMenuOpen(false);
                      setPhotoSlideIdx(0);
                      setProfileModal({
                        peerId: userId,
                        name: senderName,
                        handle: myHandle,
                        photos: myDmPhotos,
                        isSelf: true,
                      });
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-muted transition"
                  >
                    <User className="size-3.5 text-muted-foreground" />
                    DM Profile &amp; Photos ({myDmPhotos.length}/3)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarMenuOpen(false);
                      setThemeModalOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-muted transition"
                  >
                    <Palette className="size-3.5 text-muted-foreground" />
                    Chat theme &amp; doodles
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-muted transition"
                  >
                    <Download className="size-3.5 text-muted-foreground" />
                    Export chat backup
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-muted transition"
                  >
                    <Upload className="size-3.5 text-muted-foreground" />
                    Restore from backup
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarMenuOpen(false);
                      setPrivacyModalOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-muted transition"
                  >
                    <ShieldCheck className="size-3.5 text-muted-foreground" />
                    Privacy info
                  </button>
                  {backupMeta.lastBackupAt && (
                    <p className="px-3 py-1 text-[10px] text-muted-foreground">
                      Saved {timeAgo(backupMeta.lastBackupAt)}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Search Pill */}
          <div className="px-3 pb-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search"
                className="w-full rounded-full bg-muted/60 pl-8 pr-3 py-1.5 text-xs outline-none placeholder:text-muted-foreground/70 focus:bg-muted focus:ring-1 focus:ring-border"
              />
            </div>
          </div>

          {/* Telegram-style Compact Stories Strip */}
          <div className="flex items-center gap-2.5 overflow-x-auto px-3 pb-2.5 scrollbar-none">
            <button
              type="button"
              onClick={() => {
                if (myDmStory) {
                  setShowViewersList(false);
                  setStoryViewer({
                    ownerId: userId,
                    name: "My Post",
                    photo: myDmPhotos[0],
                    story: myDmStory,
                    isSelf: true,
                  });
                } else {
                  setStoryComposerOpen(true);
                }
              }}
              className="flex flex-col items-center gap-1 shrink-0 group"
            >
              <div
                className={`relative rounded-full p-[2px] ${
                  myDmStory
                    ? "bg-gradient-to-tr from-brand via-accent to-amber-400"
                    : "border border-dashed border-border"
                }`}
              >
                <DmAvatar photoPath={myDmPhotos[0]} name={senderName} sizeClass="size-9" textClass="text-[11px]" accentHex={dmTheme.accentHex} />
                {!myDmStory && (
                  <span
                    style={{ backgroundColor: dmTheme.accentHex }}
                    className="absolute -bottom-0.5 -right-0.5 grid size-4 place-items-center rounded-full text-white ring-2 ring-card"
                  >
                    <Plus className="size-2.5" />
                  </span>
                )}
              </div>
              <span className="max-w-12 truncate text-[10px] font-medium text-muted-foreground group-hover:text-foreground">
                {myDmStory ? "My post" : "Add post"}
              </span>
            </button>

            {activeStoriesList.map((st) => (
              <button
                key={st.ownerId}
                type="button"
                onClick={async () => {
                  setShowViewersList(false);
                  setStoryViewer({
                    ownerId: st.ownerId,
                    name: st.name,
                    photo: st.photo,
                    story: st.story,
                    isSelf: false,
                  });
                  try {
                    const { data: sess } = await supabase.auth.getSession();
                    const token = sess.session?.access_token;
                    if (token) {
                      void fetch("/api/dm-handle", {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                          Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                          action: "view_story",
                          ownerId: st.ownerId,
                          storyId: st.story.id,
                        }),
                      });
                    }
                  } catch {}
                }}
                className="flex flex-col items-center gap-1 shrink-0 group"
              >
                <div className="rounded-full bg-gradient-to-tr from-brand via-accent to-amber-400 p-[2px]">
                  <div className="rounded-full bg-card p-[1px]">
                    <DmAvatar photoPath={st.photo} name={st.name} sizeClass="size-9" textClass="text-[11px]" />
                  </div>
                </div>
                <span className="max-w-12 truncate text-[10px] font-medium text-foreground/80">
                  {st.name.split(" ")[0]}
                </span>
              </button>
            ))}
          </div>

          {/* Inline @username Tag Editor */}
          {showHandleEditor && (
            <form
              onSubmit={(e) => void handleSaveMyHandle(e)}
              className="mx-3 mb-2 rounded-2xl border border-border/60 bg-card p-2.5 space-y-2 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-foreground">Your @username tag</span>
                <button
                  type="button"
                  onClick={() => setShowHandleEditor(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Share this tag with friends so only people who know it can message you.
              </p>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value)}
                  placeholder="@your_tag"
                  className="flex-1 rounded-xl bg-muted/50 px-2.5 py-1.5 text-xs outline-none focus:ring-1 focus:ring-brand"
                />
                <button
                  type="submit"
                  disabled={savingHandle || !handleInput.trim()}
                  className="rounded-xl bg-brand px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
                >
                  {savingHandle ? "..." : "Save"}
                </button>
              </div>
            </form>
          )}

          {/* Exact @username New Chat Lookup (No public user directory) */}
          {showNewChat && (
            <form
              onSubmit={(e) => void handleExactLookup(e)}
              className="mx-3 mb-2 rounded-2xl border border-border/60 bg-card p-2.5 space-y-2 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-muted-foreground">Start chat by @username</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewChat(false);
                    setLookupError(null);
                  }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  startChatWith({
                    id: userId,
                    display_name: "Saved Messages (You)",
                  })
                }
                className="flex w-full items-center gap-2 rounded-xl border border-border/60 bg-muted/40 px-2.5 py-1.5 text-left text-xs font-bold text-foreground hover:border-brand transition"
              >
                <span className="grid size-6 place-items-center rounded-full bg-brand/15 text-xs">
                  🔖
                </span>
                <span>Saved Messages (Self Chat)</span>
              </button>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={lookupHandle}
                  onChange={(e) => {
                    setLookupHandle(e.target.value);
                    setLookupError(null);
                  }}
                  placeholder="Enter exact @username"
                  autoFocus
                  className="flex-1 rounded-xl bg-muted/50 px-3 py-1.5 text-xs outline-none focus:ring-1 focus:ring-brand"
                />
                <button
                  type="submit"
                  disabled={lookupBusy || !lookupHandle.trim()}
                  className="rounded-xl bg-brand px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
                >
                  {lookupBusy ? "..." : "Chat"}
                </button>
              </div>
              {lookupError && (
                <p className="text-[10px] font-medium text-destructive">{lookupError}</p>
              )}
            </form>
          )}

          {/* Thread Rows */}
          <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
            {filteredThreads.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 px-4 text-center text-muted-foreground">
                <MessageSquare className="size-6 opacity-35 mb-2" />
                <p className="text-xs font-semibold text-foreground/80">No conversations</p>
                <p className="mt-0.5 text-[11px]">Tap the compose icon above to start chatting.</p>
              </div>
            ) : (
              filteredThreads.map((t) => {
                const last = t.messages[t.messages.length - 1];
                const isSelected = t.peerId === selectedPeerId;
                const meta = contactMeta[t.peerId];
                const shownName = displayNameOf(t.peerId, t.peerName);
                return (
                  <button
                    key={t.peerId}
                    type="button"
                    onClick={() => setSelectedPeerId(t.peerId)}
                    className={`w-full flex items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition ${
                      isSelected ? "bg-muted/80" : "hover:bg-muted/40"
                    }`}
                  >
                    <DmAvatar
                      photoPath={peerProfiles[t.peerId]?.dm_photos?.[0]}
                      name={shownName}
                      sizeClass="size-10"
                      textClass="text-xs"
                      accentHex={dmTheme.accentHex}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="truncate text-[13px] font-bold text-foreground">
                            {shownName}
                          </span>
                          {meta?.tag && (
                            <span
                              className="shrink-0 rounded-full px-1.5 py-0.2 text-[9px] font-bold text-white"
                              style={{ backgroundColor: dmTheme.accentHex }}
                            >
                              {meta.tag}
                            </span>
                          )}
                          {meta?.muted && (
                            <BellOff className="size-3 shrink-0 text-muted-foreground" aria-label="Muted" />
                          )}
                        </div>
                        {last && (
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {timeAgo(last.createdAt)}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[11px] text-muted-foreground mt-0.5">
                        {last
                          ? `${last.senderId === userId ? "You: " : ""}${getDmPreviewText(last)}`
                          : "Start a chat"}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Pane: Signal Conversation Canvas */}
        <section className={`flex flex-col min-h-0 relative bg-background/20 ${activeThread ? "flex" : "hidden md:flex"}`}>
          {!activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
              <div className="grid size-14 place-items-center rounded-full bg-muted/60 text-foreground/60 mb-3">
                <Lock className="size-6" />
              </div>
              <p className="text-sm font-bold text-foreground">No chat selected</p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                Pick a conversation or start a new private message.
              </p>
            </div>
          ) : (
            <>
              {/* Signal Chat Header */}
              <div className="relative z-40 flex items-center justify-between gap-2 border-b border-border/50 px-4 py-2.5 bg-card/90 backdrop-blur-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedPeerId(null)}
                    className="md:hidden rounded-full p-1.5 text-muted-foreground hover:bg-muted"
                    aria-label="Back to chats"
                  >
                    <ArrowLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const prof = peerProfiles[activeThread.peerId];
                      setPhotoSlideIdx(0);
                      setProfileModal({
                        peerId: activeThread.peerId,
                        name: activeThread.peerName,
                        handle: prof?.dm_handle || null,
                        photos: prof?.dm_photos || [],
                        isSelf: false,
                      });
                    }}
                    className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-85 transition"
                  >
                    <DmAvatar
                      photoPath={peerProfiles[activeThread.peerId]?.dm_photos?.[0]}
                      name={activeThread.peerName}
                      sizeClass="size-8"
                      textClass="text-xs"
                      accentHex={dmTheme.accentHex}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground leading-tight flex items-center gap-1.5">
                        <span>{displayNameOf(activeThread.peerId, activeThread.peerName)}</span>
                        {contactMeta[activeThread.peerId]?.tag && (
                          <span
                            className="rounded-full px-1.5 py-0.5 text-[9px] font-bold text-white"
                            style={{ backgroundColor: dmTheme.accentHex }}
                          >
                            {contactMeta[activeThread.peerId]?.tag}
                          </span>
                        )}
                        {contactMeta[activeThread.peerId]?.muted && (
                          <BellOff className="size-3 text-muted-foreground shrink-0" />
                        )}
                      </p>
                      <p className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                        <Lock className="size-2.5" /> End-to-device private
                      </p>
                    </div>
                  </button>
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setChatMenuOpen((v) => !v)}
                    aria-label="Conversation menu"
                    className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted transition"
                  >
                    <MoreVertical className="size-4" />
                  </button>
                  {chatMenuOpen && (
                    <div className="absolute right-0 top-10 z-50 w-56 rounded-2xl border border-border bg-background/95 backdrop-blur-md p-1.5 shadow-2xl space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setChatMenuOpen(false);
                          const m = contactMeta[activeThread.peerId];
                          setRenameModal({
                            peerId: activeThread.peerId,
                            originalName: activeThread.peerName,
                            nickname: m?.nickname || "",
                            tag: m?.tag || "",
                          });
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-muted transition"
                      >
                        <Pencil className="size-3.5 text-muted-foreground" /> Rename &amp; give tag
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextMuted = !contactMeta[activeThread.peerId]?.muted;
                          updateDmContactMeta(userId, activeThread.peerId, { muted: nextMuted });
                          setChatMenuOpen(false);
                          toast.success(nextMuted ? "Notifications muted for this chat" : "Notifications unmuted");
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-muted transition"
                      >
                        {contactMeta[activeThread.peerId]?.muted ? (
                          <>
                            <Bell className="size-3.5 text-muted-foreground" /> Unmute notifications
                          </>
                        ) : (
                          <>
                            <BellOff className="size-3.5 text-muted-foreground" /> Mute notifications
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setChatMenuOpen(false);
                          setThemeModalOpen(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-muted transition"
                      >
                        <Palette className="size-3.5 text-muted-foreground" /> Chat theme &amp; doodles
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setChatMenuOpen(false);
                          deleteLocalDmThread(userId, activeThread.peerId);
                          setSelectedPeerId(null);
                          setThreads(getLocalDmThreads(userId));
                          toast.success("Chat cleared");
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10 transition"
                      >
                        <Trash2 className="size-3.5" /> Clear conversation
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Message Stream with Optional Study Doodle Wallpaper */}
              <div className="relative flex-1 overflow-y-auto px-4 py-3 space-y-2">
                {dmTheme.wallpaper === "doodles" && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-[0.065] dark:opacity-[0.09]"
                    style={{
                      backgroundImage: DM_DOODLE_SVG,
                      backgroundRepeat: "repeat",
                      backgroundSize: "180px 180px",
                    }}
                  />
                )}
                <div className="relative z-10 space-y-2">
                {/* Subtle Signal-style privacy pill */}
                <div className="flex justify-center pb-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/60 px-3 py-1 text-[10px] font-medium text-muted-foreground">
                    <Lock className="size-2.5" /> Messages are private &amp; kept on your device
                  </span>
                </div>

                {activeThread.messages.length === 0 ? (
                  <p className="py-10 text-center text-xs text-muted-foreground">
                    Say hello to {activeThread.peerName} 👋
                  </p>
                ) : (
                  activeThread.messages.map((m) => {
                    const isMine = m.senderId === userId;
                    const reactionEntries = Object.entries(m.reactions || {});
                    const menuOpen = activeMenuMsgId === m.id;
                    const kind = m.kind || "text";

                    return (
                      <div key={m.id} className={`group flex flex-col ${isMine ? "items-end" : "items-start"}`}>
                        <div className={`relative flex items-end gap-1 max-w-[82%] ${isMine ? "flex-row-reverse" : "flex-row"}`}>
                          {/* Bubble */}
                          <div
                            style={
                              isMine && !m.deletedForEveryone && kind !== "sticker"
                                ? { backgroundColor: dmTheme.accentHex }
                                : undefined
                            }
                            className={`px-3.5 py-2 text-[13px] ${
                              m.deletedForEveryone
                                ? "rounded-2xl bg-muted/50 border border-border/50 text-muted-foreground italic text-xs"
                                : kind === "sticker"
                                  ? "bg-transparent p-0.5"
                                  : isMine
                                    ? "rounded-[18px] rounded-br-[4px] text-white shadow-xs"
                                    : "rounded-[18px] rounded-bl-[4px] bg-card/95 border border-border/50 text-foreground shadow-2xs"
                            }`}
                          >
                            {/* Quoted Reply */}
                            {!m.deletedForEveryone && m.replyTo && (
                              <div
                                className={`mb-1.5 rounded-xl border-l-2 px-2.5 py-1 text-[11px] ${
                                  isMine
                                    ? "border-white/75 bg-black/15 text-white/90"
                                    : "border-brand bg-background/60 text-muted-foreground"
                                }`}
                              >
                                <p className="font-bold text-[10px]">{m.replyTo.senderName}</p>
                                <p className="truncate">{m.replyTo.preview}</p>
                              </div>
                            )}

                            {/* Body by Kind */}
                            {m.deletedForEveryone && isOwner ? null : m.deletedForEveryone ? (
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
                                <span className="inline-flex items-center gap-1.5 opacity-75 italic text-xs">
                                  <Eye className="size-3.5" /> Opened
                                </span>
                              ) : isMine ? (
                                <span className="inline-flex items-center gap-1.5 font-medium text-xs">
                                  <Flame className="size-3.5" /> Photo (View once)
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openViewOnce(m)}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-brand/15 px-2.5 py-1 text-xs font-bold text-brand hover:bg-brand/25 transition"
                                >
                                  <Flame className="size-3.5" /> View photo
                                </button>
                              )
                            ) : kind === "audio" ? (
                              <div className="flex items-center gap-2">
                                <audio controls src={m.mediaUrl} className="h-8 max-w-[200px]" />
                                {m.audioDurationSec ? (
                                  <span className="text-[10px] opacity-80">{m.audioDurationSec}s</span>
                                ) : null}
                              </div>
                            ) : kind === "study_card" ? (
                              (() => {
                                let card = { emoji: "📊", title: "Study Update", value: m.body, subtitle: "Study SparkX" };
                                try {
                                  if (m.mediaUrl?.startsWith("study_card:")) {
                                    card = JSON.parse(m.mediaUrl.slice("study_card:".length));
                                  }
                                } catch {}
                                return (
                                  <div className="min-w-[180px] rounded-xl bg-black/15 p-2.5 space-y-1">
                                    <div className="flex items-center gap-1.5 text-[11px] font-bold opacity-90">
                                      <span>{card.emoji}</span>
                                      <span>{card.title}</span>
                                    </div>
                                    <p className="font-display text-base font-black">{card.value}</p>
                                    <p className="text-[10px] opacity-80">{card.subtitle}</p>
                                  </div>
                                );
                              })()
                            ) : (
                              <p className="break-words whitespace-pre-wrap leading-snug">{m.body}</p>
                            )}

                            {/* Timestamp & Ticks */}
                            <div
                              className={`mt-1 flex items-center justify-end gap-1 text-[9px] ${
                                kind === "sticker"
                                  ? "text-muted-foreground"
                                  : isMine
                                    ? "text-white/75"
                                    : "text-muted-foreground"
                              }`}
                            >
                              <span>{timeAgo(m.createdAt)}</span>
                              {isMine && !m.deletedForEveryone && <DmTick status={m.status} />}
                            </div>
                          </div>

                          {/* Subtle hover action button */}
                          {!m.deletedForEveryone && (
                            <button
                              type="button"
                              onClick={() => setActiveMenuMsgId(menuOpen ? null : m.id)}
                              className="opacity-50 sm:opacity-0 group-hover:opacity-100 rounded-full p-1 text-muted-foreground hover:bg-muted transition shrink-0"
                              aria-label="Message actions"
                            >
                              <MoreVertical className="size-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Emoji Reactions */}
                        {reactionEntries.length > 0 && (
                          <div className="mt-0.5 flex flex-wrap gap-1 px-1">
                            {reactionEntries.map(([uid, emoji]) => (
                              <button
                                key={uid}
                                type="button"
                                onClick={() => void toggleDmReaction(userId, activeThread.peerId, m.id, emoji)}
                                className="rounded-full border border-border/60 bg-card px-1.5 py-0.5 text-[11px] shadow-xs hover:scale-110 transition"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Quick Action Menu */}
                        {menuOpen && (
                          <div className="mt-1 relative z-50 rounded-2xl border border-border bg-background/95 backdrop-blur-md p-2 shadow-2xl space-y-1.5">
                            <div className="flex items-center gap-1 border-b border-border/50 pb-1.5">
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
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold hover:bg-muted"
                              >
                                <Reply className="size-3" /> Reply
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteMessageForMe(userId, activeThread.peerId, m.id);
                                  setActiveMenuMsgId(null);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:bg-muted"
                              >
                                <Trash2 className="size-3" /> Delete for me
                              </button>
                              {isMine && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void deleteMessageForEveryone(userId, activeThread.peerId, m.id, isOwner);
                                    setActiveMenuMsgId(null);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-destructive hover:bg-destructive/10"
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
              </div>

              {/* Reply Preview Bar */}
              {replyingTo && (
                <div className="flex items-center justify-between gap-2 border-t border-border/50 bg-muted/30 px-4 py-1.5 text-xs">
                  <div className="min-w-0 border-l-2 border-brand pl-2.5">
                    <p className="text-[10px] font-bold text-brand">Replying to {replyingTo.senderName}</p>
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

              {/* Emoji / Sticker / GIF Picker (PC only for Emoji & GIF; mobile uses native keyboard) */}
              {pickerTab !== "closed" && (
                <div className="hidden md:block border-t border-border/50 bg-card p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1">
                      {(["emoji", "sticker", "gif"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setPickerTab(t)}
                          className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize transition ${
                            pickerTab === t ? "bg-brand text-white" : "text-muted-foreground hover:bg-muted"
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
                    <div className="grid grid-cols-8 gap-1 max-h-40 overflow-y-auto pr-1">
                      {QUICK_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setDraft((d) => d + em)}
                          className="grid place-items-center rounded-lg p-1.5 text-lg hover:bg-muted transition"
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
                          className="flex flex-col items-center gap-1 rounded-2xl border border-border/50 p-1.5 hover:border-brand transition"
                        >
                          <img src={st.url} alt={st.label} className="size-12 rounded-xl object-cover" />
                          <span className="text-[9px] font-semibold text-muted-foreground truncate w-full text-center">{st.label}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {pickerTab === "gif" && (
                    <div className="space-y-2">
                      <input
                        type="search"
                        value={gifQuery}
                        onChange={(e) => setGifQuery(e.target.value)}
                        placeholder="Search GIFs (e.g. celebrate, study, laugh, fire)..."
                        className="w-full rounded-full border border-border bg-background px-3 py-1.5 text-xs outline-none focus:border-brand"
                      />
                      <div className="grid grid-cols-3 gap-1.5 max-h-40 overflow-y-auto">
                        {CURATED_GIFS.filter((g) => {
                          const q = gifQuery.trim().toLowerCase();
                          return !q || g.label.toLowerCase().includes(q) || g.tags.toLowerCase().includes(q);
                        }).map((g) => (
                          <button
                            key={g.url}
                            type="button"
                            onClick={() => void sendMut.mutateAsync({ kind: "gif", body: g.label, mediaUrl: g.url })}
                            className="overflow-hidden rounded-xl border border-border/50 hover:border-brand transition"
                            title={g.label}
                          >
                            <img src={g.url} alt={g.label} className="h-16 w-full object-cover" loading="lazy" />
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          value={gifUrlInput}
                          onChange={(e) => setGifUrlInput(e.target.value)}
                          placeholder="Or paste GIF image URL..."
                          className="flex-1 rounded-full border border-border bg-background px-3 py-1 text-[11px] outline-none focus:border-brand"
                        />
                        <button
                          type="button"
                          disabled={!gifUrlInput.trim()}
                          onClick={() => {
                            void sendMut.mutateAsync({ kind: "gif", body: "GIF", mediaUrl: gifUrlInput.trim() });
                            setGifUrlInput("");
                          }}
                          className="rounded-full bg-brand px-3 py-1 text-[11px] font-bold text-white disabled:opacity-50"
                        >
                          Send
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Attach Menu */}
              {attachOpen && (
                <div className="border-t border-border/50 bg-card px-4 py-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-muted/70 px-3 py-1.5 text-xs font-semibold hover:bg-muted transition"
                  >
                    <ImageIcon className="size-3.5 text-brand" /> Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => viewOnceInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-muted/70 px-3 py-1.5 text-xs font-semibold hover:bg-muted transition"
                  >
                    <Flame className="size-3.5 text-amber-500" /> 1-Time View
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachOpen(false);
                      setPickerTab("sticker");
                    }}
                    className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-muted/70 px-3 py-1.5 text-xs font-semibold hover:bg-muted transition"
                  >
                    <Sticker className="size-3.5 text-emerald-500" /> Sticker
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachOpen(false);
                      setStudyCardMenuOpen((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-muted/70 px-3 py-1.5 text-xs font-semibold hover:bg-muted transition"
                  >
                    <BarChart3 className="size-3.5 text-brand" /> Study Card
                  </button>
                </div>
              )}

              {studyCardMenuOpen && (
                <div className="border-t border-border/50 bg-card px-4 py-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-foreground">Share SparkX Progress</span>
                    <button
                      type="button"
                      onClick={() => setStudyCardMenuOpen(false)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {studyCards.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setStudyCardMenuOpen(false);
                          void sendMut.mutateAsync({
                            kind: "study_card",
                            body: `${c.emoji} ${c.title}: ${c.value}`,
                            mediaUrl: `study_card:${JSON.stringify(c)}`,
                          });
                        }}
                        className="rounded-2xl border border-border/60 bg-muted/30 p-2 text-left hover:border-brand transition"
                      >
                        <p className="text-sm">{c.emoji}</p>
                        <p className="mt-0.5 text-[10px] font-bold text-foreground truncate">{c.title}</p>
                        <p className="text-[11px] font-black text-brand truncate">{c.value}</p>
                      </button>
                    ))}
                  </div>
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

              {/* Signal Floating Pill Composer */}
              {recording ? (
                <div className="flex items-center justify-between gap-2 px-4 py-3 bg-card/80">
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-500">
                    <span className="size-2.5 rounded-full bg-rose-500 animate-pulse" />
                    Recording… {recordSecs}s
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => stopRecording(true)}
                      className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => stopRecording(false)}
                      className="inline-flex items-center gap-1 rounded-full bg-brand px-3.5 py-1.5 text-xs font-bold text-white"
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
                  className="flex items-center gap-2 px-3 py-2.5 bg-card/80"
                >
                  <button
                    type="button"
                    onClick={() => setAttachOpen((v) => !v)}
                    aria-label="Attach"
                    className={`grid size-9 shrink-0 place-items-center rounded-full transition ${
                      attachOpen ? "bg-brand/15 text-brand" : "text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <Plus className="size-4" />
                  </button>

                  <div className="relative flex flex-1 items-center rounded-full bg-muted/65 px-3.5 py-2 focus-within:bg-muted focus-within:ring-1 focus-within:ring-border">
                    {!draft && (
                      <span className="pointer-events-none absolute left-3.5 text-xs sm:text-[13px] text-muted-foreground/70 select-none">
                        Message
                      </span>
                    )}
                    <div
                      role="textbox"
                      aria-label="Message"
                      contentEditable
                      suppressContentEditableWarning
                      onInput={(e) => {
                        const el = e.currentTarget;
                        const imgs = Array.from(el.querySelectorAll("img"));
                        if (imgs.length > 0) {
                          for (const img of imgs) {
                            const src = img.getAttribute("src") || "";
                            img.remove();
                            if (src.startsWith("http")) {
                              void sendMut.mutateAsync({ kind: "gif", body: "GIF", mediaUrl: src });
                            } else if (src.startsWith("data:") || src.startsWith("blob:")) {
                              void (async () => {
                                try {
                                  const blob = await (await fetch(src)).blob();
                                  const ext = blob.type.includes("gif") ? "gif" : "png";
                                  const file = new File([blob], `keyboard_${Date.now()}.${ext}`, { type: blob.type || "image/gif" });
                                  const path = await uploadImage(file, userId, "dm");
                                  await sendMut.mutateAsync({
                                    kind: ext === "gif" ? "gif" : "image",
                                    body: ext === "gif" ? "GIF" : "",
                                    mediaUrl: path,
                                  });
                                } catch {
                                  toast.error("Failed to send keyboard media");
                                }
                              })();
                            }
                          }
                        }
                        setDraft(el.innerText.replace(/\n$/, ""));
                      }}
                      onPaste={(e) => {
                        const files = Array.from(e.clipboardData?.files ?? []);
                        const mediaFile = files.find((f) => f.type.startsWith("image/"));
                        if (mediaFile) {
                          e.preventDefault();
                          void (async () => {
                            try {
                              const path = await uploadImage(mediaFile, userId, "dm");
                              const isGif = mediaFile.type.includes("gif");
                              await sendMut.mutateAsync({
                                kind: isGif ? "gif" : "image",
                                body: isGif ? "GIF" : "",
                                mediaUrl: path,
                              });
                            } catch {
                              toast.error("Failed to send pasted GIF/image");
                            }
                          })();
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          if (draft.trim() && !sendMut.isPending) {
                            e.currentTarget.innerText = "";
                            void sendMut.mutateAsync(undefined);
                          }
                        }
                      }}
                      ref={(el) => {
                        if (el && draft === "" && el.innerText.trim() !== "") {
                          el.innerText = "";
                        }
                      }}
                      className="w-full max-h-24 overflow-y-auto bg-transparent text-xs sm:text-[13px] outline-none whitespace-pre-wrap break-words"
                    />
                    <button
                      type="button"
                      onClick={() => setPickerTab((p) => (p === "closed" ? "emoji" : "closed"))}
                      aria-label="Emoji, Stickers & GIFs"
                      className="hidden md:inline-flex ml-2 text-muted-foreground hover:text-foreground transition shrink-0"
                    >
                      <Smile className="size-4" />
                    </button>
                  </div>

                  {draft.trim() ? (
                    <button
                      type="submit"
                      disabled={sendMut.isPending}
                      aria-label="Send message"
                      style={{ backgroundColor: dmTheme.accentHex }}
                      className="grid size-9 shrink-0 place-items-center rounded-full text-white hover:opacity-90 disabled:opacity-50 transition"
                    >
                      <Send className="size-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void startRecording()}
                      aria-label="Record voice message"
                      title="Voice message"
                      style={{ backgroundColor: dmTheme.accentHex }}
                      className="grid size-9 shrink-0 place-items-center rounded-full text-white hover:opacity-90 transition"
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

      {/* Contact Rename & Tag Modal */}
      {renameModal && (
        <div
          className="fixed inset-0 z-[125] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateDmContactMeta(userId, renameModal.peerId, {
                nickname: renameModal.nickname.trim(),
                tag: renameModal.tag.trim(),
              });
              setRenameModal(null);
              toast.success("Contact updated!");
            }}
            className="w-full max-w-sm rounded-3xl border border-border/70 bg-card p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-black text-foreground">
                Rename &amp; Tag Contact
              </h3>
              <button
                type="button"
                onClick={() => setRenameModal(null)}
                className="rounded-full p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-muted-foreground block">
                Nickname (original: {renameModal.originalName})
              </label>
              <input
                type="text"
                value={renameModal.nickname}
                onChange={(e) => setRenameModal({ ...renameModal, nickname: e.target.value })}
                placeholder="Enter custom name..."
                maxLength={32}
                className="w-full rounded-2xl border border-border/70 bg-background px-3.5 py-2 text-xs font-semibold outline-none focus:border-brand"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                <Tag className="size-3" /> Label / Tag
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CONTACT_TAG_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setRenameModal({
                        ...renameModal,
                        tag: renameModal.tag === preset ? "" : preset,
                      })
                    }
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                      renameModal.tag === preset
                        ? "border-transparent text-white"
                        : "border-border bg-background text-muted-foreground hover:bg-muted"
                    }`}
                    style={
                      renameModal.tag === preset
                        ? { backgroundColor: dmTheme.accentHex }
                        : undefined
                    }
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={renameModal.tag}
                onChange={(e) => setRenameModal({ ...renameModal, tag: e.target.value })}
                placeholder="Or type a custom tag..."
                maxLength={18}
                className="w-full rounded-2xl border border-border/70 bg-background px-3.5 py-2 text-xs font-semibold outline-none focus:border-brand"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  updateDmContactMeta(userId, renameModal.peerId, { nickname: "", tag: "" });
                  setRenameModal(null);
                  toast.success("Reset to default name");
                }}
                className="rounded-2xl border border-border px-4 py-2 text-xs font-bold text-muted-foreground hover:bg-muted"
              >
                Reset
              </button>
              <button
                type="submit"
                style={{ backgroundColor: dmTheme.accentHex }}
                className="flex-1 rounded-2xl py-2 text-xs font-bold text-white hover:opacity-90 transition"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Chat Theme Color & Doodle Wallpaper Modal */}
      {themeModalOpen && (
        <div
          className="fixed inset-0 z-[125] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl border border-border/70 bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-black text-foreground">
                Chat Theme &amp; Wallpaper
              </h3>
              <button
                type="button"
                onClick={() => setThemeModalOpen(false)}
                className="rounded-full p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-foreground">Bubble &amp; Accent Color</p>
              <div className="grid grid-cols-3 gap-2">
                {DM_ACCENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      saveDmThemePrefs(userId, { accentHex: opt.hex });
                      toast.success(`Chat color set to ${opt.label}`);
                    }}
                    className={`flex items-center gap-2 rounded-2xl border px-2.5 py-2 text-xs font-bold transition ${
                      dmTheme.accentHex === opt.hex
                        ? "border-foreground bg-muted/60"
                        : "border-border bg-background hover:bg-muted/40"
                    }`}
                  >
                    <span
                      className="size-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: opt.hex }}
                    />
                    <span className="truncate">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-border/50 pt-3">
              <p className="text-xs font-bold text-foreground">Chat Background</p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "doodles", label: "✨ Study Doodles" },
                    { id: "solid", label: "🧼 Minimal Clean" },
                  ] as const
                ).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => saveDmThemePrefs(userId, { wallpaper: w.id })}
                    className={`rounded-2xl border py-2.5 text-xs font-bold transition ${
                      dmTheme.wallpaper === w.id
                        ? "border-transparent text-white"
                        : "border-border bg-background text-muted-foreground hover:bg-muted"
                    }`}
                    style={
                      dmTheme.wallpaper === w.id
                        ? { backgroundColor: dmTheme.accentHex }
                        : undefined
                    }
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setThemeModalOpen(false)}
              style={{ backgroundColor: dmTheme.accentHex }}
              className="w-full rounded-2xl py-2.5 text-xs font-bold text-white hover:opacity-90 transition"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* One-Time Private & On-Device Messaging Popup */}
      {privacyModalOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dm-privacy-title"
        >
          <div className="w-full max-w-sm rounded-3xl border border-border/70 bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand/15 text-brand">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <h3 id="dm-privacy-title" className="font-display text-base font-black text-foreground">
                  Private &amp; On-Device Chats
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Built for your privacy
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>
                Your direct messages, photos, and voice notes are kept privately on your device — not stored in cloud chat logs.
              </p>
              <p>
                Want to keep a copy when switching devices? Open the <strong className="text-foreground">⋮</strong> menu in Chats to export or restore a backup anytime.
              </p>
            </div>

            <button
              type="button"
              onClick={dismissPrivacyNotice}
              className="w-full rounded-2xl bg-brand py-2.5 text-xs font-bold text-white hover:opacity-90 transition"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Telegram-style DM Profile & Multi-Photo Carousel (up to 3 photos) */}
      {profileModal && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl border border-border/70 bg-card overflow-hidden shadow-2xl">
            <div className="relative aspect-[4/3] bg-muted/60 flex items-center justify-center">
              {profileModal.photos.length > 0 ? (
                <>
                  <DmMediaImage
                    path={profileModal.photos[photoSlideIdx] || profileModal.photos[0]}
                    alt={profileModal.name}
                    className="h-full w-full object-cover"
                  />
                  {profileModal.photos.length > 1 && (
                    <>
                      <div className="absolute top-2.5 left-3 right-12 flex gap-1">
                        {profileModal.photos.map((_, idx) => (
                          <div
                            key={idx}
                            className={`h-1 flex-1 rounded-full transition ${
                              idx === photoSlideIdx ? "bg-white" : "bg-white/35"
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPhotoSlideIdx((i) => (i - 1 + profileModal.photos.length) % profileModal.photos.length)
                        }
                        className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-1.5 text-white hover:bg-black/65"
                      >
                        <ChevronLeft className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhotoSlideIdx((i) => (i + 1) % profileModal.photos.length)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-1.5 text-white hover:bg-black/65"
                      >
                        <ChevronRight className="size-4" />
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <div className="grid size-16 place-items-center rounded-full bg-brand/15 text-xl font-black text-brand">
                    {initials(profileModal.name)}
                  </div>
                  <span className="text-xs">No DM photos yet</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setProfileModal(null)}
                className="absolute right-3 top-3 rounded-full bg-black/45 p-1.5 text-white hover:bg-black/70"
                aria-label="Close profile"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div>
                <h3 className="font-display text-base font-black text-foreground">{profileModal.name}</h3>
                {profileModal.handle && (
                  <p className="text-xs font-semibold text-brand">@{profileModal.handle}</p>
                )}
              </div>

              {profileModal.isSelf && (
                <div className="space-y-2.5 border-t border-border/50 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">
                      DM Photos ({profileModal.photos.length}/3)
                    </span>
                    {profileModal.photos.length < 3 && (
                      <button
                        type="button"
                        disabled={uploadingDmPhoto}
                        onClick={() => dmPhotoInputRef.current?.click()}
                        className="inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-[11px] font-bold text-white disabled:opacity-50"
                      >
                        <Camera className="size-3" />
                        {uploadingDmPhoto ? "Adding..." : "Add photo"}
                      </button>
                    )}
                  </div>
                  <input
                    ref={dmPhotoInputRef}
                    type="file"
                    accept={IMAGE_ACCEPT}
                    className="hidden"
                    onChange={(e) => {
                      void handleAddDmPhoto(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  {profileModal.photos.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {profileModal.photos.map((p, idx) => (
                        <div key={p + idx} className="relative rounded-xl overflow-hidden border border-border/60 aspect-square">
                          <DmMediaImage path={p} alt={`Photo ${idx + 1}`} className="h-full w-full object-cover" />
                          <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                            {idx !== 0 && (
                              <button
                                type="button"
                                title="Set as main photo"
                                onClick={() => {
                                  const reordered = [p, ...profileModal.photos.filter((_, i) => i !== idx)];
                                  void saveMyDmPhotos(reordered);
                                  setPhotoSlideIdx(0);
                                }}
                                className="rounded-full bg-black/60 p-1 text-amber-300 hover:bg-black/80"
                              >
                                <Star className="size-2.5 fill-current" />
                              </button>
                            )}
                            <button
                              type="button"
                              title="Remove photo"
                              onClick={() => {
                                const filtered = profileModal.photos.filter((_, i) => i !== idx);
                                void saveMyDmPhotos(filtered);
                                setPhotoSlideIdx(0);
                              }}
                              className="ml-auto rounded-full bg-black/60 p-1 text-white hover:bg-rose-600"
                            >
                              <X className="size-2.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add 24h Story Modal */}
      {storyComposerOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl border border-border/70 bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-black text-foreground">Share a Post</h3>
              <button
                type="button"
                onClick={() => {
                  setStoryComposerOpen(false);
                  setStoryFile(null);
                  setStoryPreview(null);
                }}
                className="rounded-full p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex gap-1.5 rounded-2xl bg-muted/40 p-1">
              <button
                type="button"
                onClick={() => setStoryMode("photo")}
                className={`flex-1 rounded-xl py-1.5 text-xs font-bold transition ${
                  storyMode === "photo" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
                }`}
              >
                📷 Photo
              </button>
              <button
                type="button"
                onClick={() => setStoryMode("study_card")}
                className={`flex-1 rounded-xl py-1.5 text-xs font-bold transition ${
                  storyMode === "study_card" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
                }`}
              >
                🏆 Study Card
              </button>
            </div>

            {storyMode === "photo" ? (
              <>
                <input
                  ref={storyFileInputRef}
                  type="file"
                  accept={IMAGE_ACCEPT}
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setStoryFile(f);
                    setStoryPreview(await fileToDataUrl(f));
                  }}
                />

                {storyPreview ? (
                  <div className="relative overflow-hidden rounded-2xl border border-border/60">
                    <img src={storyPreview} alt="Story preview" className="max-h-60 w-full object-cover" />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => storyFileInputRef.current?.click()}
                    className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/30 text-xs font-semibold text-muted-foreground hover:bg-muted/50 transition"
                  >
                    <Camera className="size-6 text-brand" />
                    <span>Pick a photo (visible for 24h to your DM contacts)</span>
                  </button>
                )}

                <input
                  type="text"
                  value={storyCaption}
                  onChange={(e) => setStoryCaption(e.target.value)}
                  placeholder="Add a caption (optional)..."
                  maxLength={140}
                  className="w-full rounded-2xl border border-border/70 bg-background px-3.5 py-2 text-xs outline-none focus:border-brand"
                />

                <button
                  type="button"
                  disabled={!storyFile || postingStory}
                  onClick={() => void handlePostStory()}
                  className="w-full rounded-2xl bg-brand py-2.5 text-xs font-bold text-white disabled:opacity-50"
                >
                  {postingStory ? "Sharing..." : "Post Story"}
                </button>
              </>
            ) : (
              <div className="space-y-2.5">
                <p className="text-[11px] text-muted-foreground">
                  Tap any live SparkX card to share it as your 24h Story:
                </p>
                {studyCards.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={postingStory}
                    onClick={() => void handlePostStudyCardStory(c)}
                    className="w-full flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-muted/30 p-3 text-left hover:border-brand transition"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{c.emoji}</span>
                      <div>
                        <p className="text-xs font-bold text-foreground">{c.title}</p>
                        <p className="text-[10px] text-muted-foreground">{c.subtitle}</p>
                      </div>
                    </div>
                    <span className="text-xs font-black text-brand">{c.value}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Telegram-style Story Viewer */}
      {storyViewer && (
        <div
          className="fixed inset-0 z-[125] flex flex-col items-center justify-center bg-black/95 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md space-y-3">
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
              <div className="h-full w-full bg-white rounded-full" />
            </div>
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <DmAvatar photoPath={storyViewer.photo} name={storyViewer.name} sizeClass="size-8" textClass="text-xs" />
                <div>
                  <p className="text-xs font-bold">{storyViewer.name}</p>
                  <p className="text-[10px] text-white/60">{timeAgo(storyViewer.story.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {storyViewer.isSelf && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteMyStory()}
                    className="rounded-full bg-white/10 p-2 text-rose-400 hover:bg-white/20"
                    aria-label="Delete story"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStoryViewer(null)}
                  className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                  aria-label="Close story"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-3xl bg-zinc-900">
              {storyViewer.story.mediaUrl.startsWith("study_card:") ? (
                (() => {
                  let card = { emoji: "🏆", title: "Study SparkX", value: "", subtitle: "" };
                  try {
                    card = JSON.parse(storyViewer.story.mediaUrl.slice("study_card:".length));
                  } catch {}
                  return (
                    <div className="flex h-72 flex-col items-center justify-center bg-gradient-to-br from-brand/90 via-accent/80 to-amber-500/90 p-6 text-center text-white">
                      <span className="text-5xl mb-3">{card.emoji}</span>
                      <p className="text-xs font-bold uppercase tracking-wider opacity-85">{card.title}</p>
                      <p className="mt-1 font-display text-3xl font-black">{card.value}</p>
                      <p className="mt-1 text-xs opacity-85">{card.subtitle}</p>
                    </div>
                  );
                })()
              ) : (
                <DmMediaImage
                  path={storyViewer.story.mediaUrl}
                  alt="Story"
                  className="max-h-[65dvh] w-full object-contain"
                />
              )}
              {storyViewer.story.caption && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 text-center text-xs font-medium text-white">
                  {storyViewer.story.caption}
                </div>
              )}
            </div>

            {storyViewer.isSelf ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowViewersList((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 transition"
                  >
                    <Eye className="size-3.5" />
                    <span>Viewed by {storyViewer.story.viewers?.length ?? 0}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStoryViewer(null);
                      setStoryComposerOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-brand px-3.5 py-2 text-xs font-bold text-white hover:opacity-90 transition"
                  >
                    <Plus className="size-3.5" /> New Post
                  </button>
                </div>

                {showViewersList && (
                  <div className="max-h-40 overflow-y-auto rounded-2xl bg-white/10 p-3 text-white space-y-1.5">
                    {!storyViewer.story.viewers?.length ? (
                      <p className="text-center text-[11px] text-white/60">No views yet</p>
                    ) : (
                      storyViewer.story.viewers.map((v) => (
                        <div key={v.viewerId} className="flex items-center justify-between text-xs">
                          <span className="font-semibold">{v.viewerName}</span>
                          <span className="text-[10px] text-white/60">{timeAgo(v.viewedAt)}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!storyReplyText.trim()) return;
                  await sendDirectMessage({
                    senderId: userId,
                    senderName,
                    recipientId: storyViewer.ownerId,
                    recipientName: storyViewer.name,
                    body: `Replied to post: ${storyReplyText.trim()}`,
                  });
                  setStoryReplyText("");
                  setStoryViewer(null);
                  setSelectedPeerId(storyViewer.ownerId);
                  toast.success("Reply sent!");
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={storyReplyText}
                  onChange={(e) => setStoryReplyText(e.target.value)}
                  placeholder={`Reply to ${storyViewer.name}...`}
                  className="flex-1 rounded-full bg-white/10 px-4 py-2 text-xs text-white placeholder:text-white/50 outline-none focus:bg-white/15"
                />
                <button
                  type="submit"
                  disabled={!storyReplyText.trim()}
                  className="grid size-9 place-items-center rounded-full bg-brand text-white disabled:opacity-50"
                >
                  <Send className="size-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}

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
