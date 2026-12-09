import { dispatchMentions } from "@/lib/mentions";
import { MentionSuggestions, type Mention } from "@/components/Mentions";
import { sendDirectMessage } from "@/lib/dm";
import { FeedbackInbox } from "@/components/FeedbackInbox";
import { useChatRulesAccepted, ChatRulesModal } from "@/components/CommunityModeration";
import { ChatRulesBadge } from "@/components/ChatRulesDialog";
import { useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Ban, Crown, Flag, Heart, ImagePlus, MessageCircle, MoreHorizontal, Search, Send, SlidersHorizontal, Sparkles, Trash2, X } from "lucide-react";
import { IMAGE_ACCEPT, uploadImage, useMediaUrl } from "@/lib/media";
import { supabase } from "@/integrations/supabase/client";
import { useUser, useIsAdmin, initials, timeAgo } from "@/lib/auth";
import { Bubble } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { AchievementImage } from "@/components/Achievement";
import { withProfiles } from "@/lib/public-profiles";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const PAGE = 15;
const REACTIONS = ["🔥", "👏", "💡", "🤝", "😂"] as const;

function PostComments({
  postId,
  blocked,
  onReport,
  onChange,
}: {
  postId: string;
  blocked?: Set<string> | undefined;
  onReport: (commentId: string) => void;
  onChange: () => void;
}) {
  const { user } = useUser();
  const isAdmin = useIsAdmin();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const key = ["post-comments", postId];
  const comments = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("post_comments")
        .select("id, body, created_at, user_id")
        .eq("post_id", postId)
        .order("created_at", { ascending: true })
        .limit(100);
      if (error) throw error;
      return withProfiles(data);
    },
  });
  const done = () => {
    qc.invalidateQueries({ queryKey: key });
    onChange();
  };
  const add = useMutation({
    mutationFn: async () => {
      if (!user || !text.trim()) return;
      const commentBody = text.trim();
      const { error } = await supabase
        .from("post_comments")
        .insert({ post_id: postId, user_id: user.id, body: commentBody.slice(0, 500) });
      if (error) throw error;
      void dispatchMentions({
        text: commentBody,
        senderId: user.id,
        senderName: user.user_metadata?.display_name || "Community Student",
        context: "Community Comment",
        url: "/board",
      });
    },
    onSuccess: () => {
      setText("");
      done();
    },
    onError: (e) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("post_comments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: done,
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="mt-4 space-y-3 border-t border-border pt-4">
      {comments.isLoading && <p className="text-xs text-muted-foreground">Loading comments…</p>}
      {comments.data
        ?.filter((c) => !blocked?.has(c.user_id))
        .map((c) => (
          <div key={c.id} className="flex items-start gap-2">
            <Bubble
              label={c.profiles?.display_name}
              color={c.profiles?.color ?? "brand"}
              src={c.profiles?.avatar_url}
            />
            <div className="min-w-0 flex-1 rounded-xl bg-muted/50 px-3 py-2">
              <p className="text-xs font-extrabold">
                {c.profiles?.display_name ?? "Student"}{" "}
                <span className="font-normal text-muted-foreground">· {timeAgo(c.created_at)}</span>
              </p>
              <p className="break-words whitespace-pre-wrap text-sm">{c.body}</p>
            </div>
            {c.user_id === user?.id || isAdmin ? (
              <Button size="icon" variant="ghost" className="size-7" aria-label="Delete comment" onClick={() => del.mutate(c.id)}>
                <Trash2 className="size-3.5" />
              </Button>
            ) : (
              <Button size="icon" variant="ghost" className="size-7" aria-label="Report comment" onClick={() => onReport(c.id)}>
                <Flag className="size-3.5" />
              </Button>
            )}
          </div>
        ))}
      {comments.data?.length === 0 && <p className="text-xs text-muted-foreground">No comments yet. Be the first!</p>}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate();
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          placeholder="Write a comment…"
          aria-label="Write a comment"
          className="min-w-0 flex-1 rounded-xl border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary"
        />
        <Button type="submit" size="sm" className="rounded-xl" disabled={!text.trim() || add.isPending}>
          <Send />
        </Button>
      </form>
    </div>
  );
}

export function CommunityFeed() {
  const { user } = useUser();
  const [showRulesModal, setShowRulesModal] = useState(false);
  const { accepted: rulesAccepted, loading: rulesLoading, accept: markRulesAccepted } = useChatRulesAccepted(user?.id);
  const isAdmin = useIsAdmin();
  const qc = useQueryClient();
  const owners = useQuery({
    queryKey: ["owner-ids"],
    staleTime: 600_000,
    queryFn: async () => {
      const { data } = await supabase.rpc("owner_ids");
      return new Set<string>((data as unknown as string[]) ?? []);
    },
  });
  const [body, setBody] = useState("");
  const [mention, setMention] = useState<Mention | null>(null);
  const [privateMsg, setPrivateMsg] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const preview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image]);
  const [circleId, setCircleId] = useState("");
  const [flair, setFlair] = useState<Flair>("win");
  const [flairFilter, setFlairFilter] = useState<Flair | "all">("all");
  const [sort, setSort] = useState<"hot" | "new" | "top">("hot");
  const [search, setSearch] = useState("");
  const [circlesOnly, setCirclesOnly] = useState(false);
  const circles = useQuery({
    queryKey: ["my-circles", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("group_members")
        .select("groups(id, name)")
        .eq("user_id", user?.id ?? "");
      if (error) throw error;
      return data.flatMap((row) => (row.groups ? [row.groups] : []));
    },
  });
  const posts = useInfiniteQuery({
    queryKey: ["posts", sort],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data: ranked, error: rankErr } = await supabase.rpc("community_feed", {
        _sort: sort,
        _limit: PAGE,
        _offset: pageParam,
      });
      if (rankErr) throw rankErr;
      const ids = (ranked ?? []).map((r) => r.id);
      if (ids.length === 0) return { rows: [], next: null as number | null };
      const { data, error } = await supabase
        .from("posts")
        .select(
          "id, body, created_at, user_id, flair, group_id, achievement_kind, achievement_value, image_path, groups(name), post_likes(user_id), post_reactions(user_id, emoji), post_comments(count)",
        )
        .in("id", ids);
      if (error) throw error;
      const order = new Map(ids.map((id, i) => [id, i]));
      const rows = (await withProfiles(data)).sort(
        (a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
      );
      return { rows, next: ids.length < PAGE ? null : pageParam + PAGE };
    },
    getNextPageParam: (last) => last.next,
  });
  const blocks = useQuery({
    queryKey: ["my-blocks", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_blocks").select("blocked_id");
      if (error) throw error;
      return new Set(data.map((b) => b.blocked_id));
    },
  });
  const sentinel = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && posts.hasNextPage && !posts.isFetchingNextPage)
        void posts.fetchNextPage();
    }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [posts.hasNextPage, posts.isFetchingNextPage, posts.fetchNextPage]);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["posts"] });
    qc.invalidateQueries({ queryKey: ["board-preview"] });
  };
  const post = useMutation({
    mutationFn: async () => {
      if (!user || (!body.trim() && !image)) return "none";
      if (privateMsg && mention && body.includes(`@${mention.name}`)) {
        await sendDirectMessage({
          senderId: user.id,
          senderName: (user.user_metadata?.display_name as string | undefined) || "Community Student",
          recipientId: mention.id,
          recipientName: mention.name,
          body: body.trim(),
        });
        return "private";
      }
      const image_path = image ? await uploadImage(image, user.id, "posts") : null;
      const postBody = body.trim();
      const { error } = await supabase.from("posts").insert({
        user_id: user.id,
        body: postBody.slice(0, 2000),
        image_path,
        group_id: circleId || null,
        flair,
      });
      if (error) throw error;
      void dispatchMentions({
        text: postBody,
        senderId: user.id,
        senderName: user.user_metadata?.display_name || "Community Student",
        context: circleId ? "Circle Post" : "Community Post",
        url: circleId ? `/circles/${circleId}` : "/board",
      });
      return "public";
    },
    onSuccess: (kind) => {
      setBody("");
      setImage(null);
      setMention(null);
      setPrivateMsg(false);
      if (kind === "private") {
        qc.invalidateQueries({ queryKey: ["private-messages"] });
        toast.success("Private message sent");
        return;
      }
      refresh();
      toast.success("Posted to Community");
    },
    onError: (e) => toast.error(e.message),
  });
  const boost = useMutation({
    mutationFn: async ({ id, liked }: { id: string; liked: boolean }) => {
      if (!user) return;
      const q = liked
        ? supabase.from("post_likes").delete().eq("post_id", id).eq("user_id", user.id)
        : supabase.from("post_likes").insert({ post_id: id, user_id: user.id });
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const react = useMutation({
    mutationFn: async ({ id, emoji, on }: { id: string; emoji: string; on: boolean }) => {
      if (!user) return;
      const { error } = on
        ? await supabase.from("post_reactions").delete().eq("post_id", id).eq("user_id", user.id).eq("emoji", emoji)
        : await supabase.from("post_reactions").insert({ post_id: id, user_id: user.id, emoji });
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("posts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const [openComments, setOpenComments] = useState<string | null>(null);
  const report = useMutation({
    mutationFn: async (target: { post_id?: string; comment_id?: string }) => {
      if (!user) return;
      const { error } = await supabase
        .from("content_reports")
        .insert({ reporter_id: user.id, reason: "inappropriate", ...target });
      if (error) throw error;
    },
    onSuccess: () => toast.success("Thanks — the owner will review this."),
    onError: (e) => toast.error(e.message),
  });
  const block = useMutation({
    mutationFn: async (blocked_id: string) => {
      if (!user) return;
      const { error } = await supabase.from("user_blocks").insert({ blocker_id: user.id, blocked_id });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-blocks"] });
      toast.success("User blocked. You won't see their posts.");
    },
    onError: (e) => toast.error(e.message),
  });
  const visiblePosts = useMemo(() => {
    const circleIds = new Set(circles.data?.map((circle) => circle.id) ?? []);
    const needle = search.trim().toLocaleLowerCase();
    const all = posts.data?.pages.flatMap((p) => p.rows) ?? [];
    return all.filter((item) => {
      if (blocks.data?.has(item.user_id)) return false;
      if (flairFilter !== "all" && item.flair !== flairFilter) return false;
      if (circlesOnly && (!item.group_id || !circleIds.has(item.group_id))) return false;
      if (
        needle &&
        !item.body.toLocaleLowerCase().includes(needle) &&
        !(item.profiles?.display_name ?? "Student").toLocaleLowerCase().includes(needle)
      )
        return false;
      return true;
    });
  }, [posts.data, flairFilter, circlesOnly, circles.data, search, blocks.data]);

  const controls = (
    <aside className="space-y-4" aria-label="Community filters">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search posts or people"
          aria-label="Search community"
          className="w-full rounded-2xl border-2 border-ink/10 bg-card py-3 pl-9 pr-3 text-sm outline-none focus:border-primary"
        />
      </div>
      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold">
          <SlidersHorizontal className="size-3.5" /> Sort
        </p>
        <div className="flex gap-1 rounded-2xl border-2 border-ink/10 bg-card p-1" role="group" aria-label="Sort posts">
          {(
            [
              ["hot", "Hot"],
              ["new", "New"],
              ["top", "Top"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={sort === value ? "default" : "ghost"}
              aria-pressed={sort === value}
              className="flex-1 rounded-xl"
              onClick={() => setSort(value)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-extrabold">Flair</p>
        <div className="flex flex-wrap gap-1.5">
          <FlairChip
            value="all"
            active={flairFilter === "all"}
            onClick={() => setFlairFilter("all")}
          />
          {flairs.map((item) => (
            <FlairChip
              key={item}
              value={item}
              active={flairFilter === item}
              onClick={() => setFlairFilter(item)}
            />
          ))}
        </div>
      </div>
      <label className="flex cursor-pointer items-center justify-between gap-3 border-t-2 border-ink/10 py-3 text-xs font-extrabold">
        My circles only
        <input
          type="checkbox"
          checked={circlesOnly}
          onChange={(event) => setCirclesOnly(event.target.checked)}
          className="size-4 accent-[var(--color-brand)]"
        />
      </label>
    </aside>
  );
  return (
    <div className="social-page space-y-6 pb-2">
      <header className="py-2">
        <p className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase text-brand"><Sparkles className="size-4" /> A little shared momentum</p>
        <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Community.</h1>
        <p className="mt-2 text-sm text-muted-foreground">Small wins look bigger together.</p>
      </header>
      <form
        data-tour="community-dm-composer"
        onSubmit={(e) => {
          e.preventDefault();
          if (!rulesAccepted && !rulesLoading) {
            setShowRulesModal(true);
            return;
          }
          post.mutate();
        }}
        className="social-composer p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label htmlFor="community-post" className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-foreground">
              Share your thoughts 💭
            </label>
            <span className="hidden sm:inline text-xs font-semibold text-muted-foreground/75">
              • wins, questions & ideas
            </span>
          </div>
          <ChatRulesBadge />
        </div>
        <textarea
          id="community-post"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onPaste={(event) => {
            const pasted = Array.from(event.clipboardData.files).find((file) => file.type.startsWith("image/"));
            if (!pasted) return;
            event.preventDefault();
            if (pasted.size > 5 * 1024 * 1024) return void toast.error("Image must be under 5 MB");
            setImage(pasted);
            toast.success(pasted.type === "image/gif" ? "GIF added" : "Picture added");
          }}
          maxLength={2000}
          rows={3}
          placeholder="What moved forward today? Share a study win, doubt, or progress..."
          className="mt-3.5 w-full resize-none rounded-2xl border border-border/75 bg-muted/25 p-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:bg-background focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
        />
        <MentionSuggestions text={body} onPick={(m, next) => { setMention(m); setBody(next); }} />
        {preview && (
          <div className="relative mt-2 inline-block">
            <img src={preview} alt="Selected attachment" className="max-h-48 rounded-xl" />
            <Button
              variant="ghost"
              size="icon"
              type="button"
              aria-label="Remove picture"
              onClick={() => setImage(null)}
              className="absolute right-1 top-1 size-7 rounded-full bg-ink/70 text-cream"
            >
              <X className="size-4" />
            </Button>
          </div>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <label className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border/75 bg-card hover:bg-muted/50 px-3 py-2 text-xs font-bold text-foreground transition shadow-2xs">
            <ImagePlus className="size-4 text-brand" /> Picture
            <input
              type="file"
              accept={IMAGE_ACCEPT}
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                if (!f.type.startsWith("image/")) return void toast.error("Only pictures and GIFs");
                if (f.size > 5 * 1024 * 1024) return void toast.error("Image must be under 5 MB");
                setImage(f);
              }}
            />
          </label>
          <select
            aria-label="Post to circle"
            value={circleId}
            onChange={(e) => setCircleId(e.target.value)}
            className="min-h-10 min-w-0 flex-1 rounded-xl border border-border/75 bg-card px-3 py-2 text-xs font-bold text-foreground transition shadow-2xs focus:border-brand/60 focus:ring-2 focus:ring-brand/10"
          >
            <option value="">Everyone</option>
            {circles.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Post flair"
            value={flair}
            onChange={(event) => setFlair(event.target.value as Flair)}
            className="min-h-10 min-w-0 flex-1 rounded-xl border border-border/75 bg-card px-3 py-2 text-xs font-bold text-foreground transition shadow-2xs focus:border-brand/60 focus:ring-2 focus:ring-brand/10"
          >
            {flairs.map((item) => (
              <option key={item} value={item}>
                {flairLabels[item]}
              </option>
            ))}
          </select>
          {mention && (
            <div className="col-span-2 grid grid-cols-2 gap-1 rounded-xl bg-muted/40 border border-border/60 p-1 text-xs font-extrabold">
              <button type="button" onClick={() => setPrivateMsg(false)} className={`min-h-9 rounded-lg ${!privateMsg ? "bg-card text-ink" : ""}`}>Public post</button>
              <button type="button" onClick={() => setPrivateMsg(true)} className={`min-h-9 rounded-lg ${privateMsg ? "bg-card text-ink" : ""}`}>🔒 Private to {mention.name}</button>
            </div>
          )}
          <Button type="submit" className="h-10 rounded-xl px-5 font-extrabold shadow-sm gap-1.5" disabled={(!body.trim() && !image) || post.isPending}>
            <Send className="size-3.5" /> {privateMsg && mention ? "Send" : "Post"}
          </Button>
        </div>
      </form>
      {showRulesModal && (
        <ChatRulesModal
          onAccept={() => {
            setShowRulesModal(false);
            markRulesAccepted();
            if ((body.trim() || image) && !post.isPending) {
              post.mutate();
            }
          }}
          onDecline={() => setShowRulesModal(false)}
        />
      )}
      <FeedbackInbox />
      {/* Private messages now live in the dedicated DM tab */}
      <div className="lg:hidden">{controls}</div>
      {posts.isLoading && <p className="text-sm text-muted-foreground">Loading community…</p>}
      {posts.isError && (
        <p role="alert" className="text-sm text-destructive">
          Could not load posts.
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-start">
        <div className="space-y-4">
          {visiblePosts.map((item) => {
            const liked = item.post_likes.some((l) => l.user_id === user?.id);
            return (
              <article key={item.id} className="social-card min-w-0 p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <Bubble
                    label={item.profiles?.display_name}
                    color={item.profiles?.color ?? "brand"}
                    src={item.profiles?.avatar_url}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-1.5 break-words text-sm font-extrabold">
                      {item.profiles?.display_name ?? "Student"}
                      {owners.data?.has(item.user_id) && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                          <Crown className="size-3" /> Owner
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.groups?.name ? `${item.groups.name} · ` : ""}
                      {timeAgo(item.created_at)}
                    </p>
                    {item.flair && (
                      <div className="mt-1">
                        <FlairChip
                          value={item.flair as Flair}
                          active={flairFilter === item.flair}
                          onClick={() => setFlairFilter(item.flair as Flair)}
                        />
                      </div>
                    )}
                  </div>
                  {(item.user_id === user?.id || isAdmin) && (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Delete post"
                      title="Delete post"
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(item.id)}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </div>
                {item.body && (
                  <p className="mt-4 break-words whitespace-pre-wrap text-sm leading-relaxed">{item.body}</p>
                )}
                {item.image_path && <PostImage path={item.image_path} />}
                {item.achievement_kind && (
                  <AchievementImage
                    label={
                      item.achievement_kind === "streak"
                        ? `${item.achievement_value} day streak`
                        : item.achievement_kind === "sparks"
                          ? `${item.achievement_value} sparks`
                          : `Level ${item.achievement_value}`
                    }
                  />
                )}
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`rounded-xl border border-border font-extrabold ${liked ? "bg-brand/10 text-primary" : "text-muted-foreground"}`}
                    aria-label={liked ? "Remove boost" : "Boost post"}
                    disabled={boost.isPending}
                    onClick={() => boost.mutate({ id: item.id, liked })}
                  >
                    <Heart fill={liked ? "currentColor" : "none"} /> {item.post_likes.length}
                  </Button>
                  {REACTIONS.map((emoji) => {
                    const count = item.post_reactions.filter((r) => r.emoji === emoji).length;
                    const on = item.post_reactions.some((r) => r.emoji === emoji && r.user_id === user?.id);
                    return (
                      <Button
                        key={emoji}
                        variant="ghost"
                        size="sm"
                        aria-pressed={on}
                        aria-label={`React ${emoji}`}
                        disabled={react.isPending}
                        onClick={() => react.mutate({ id: item.id, emoji, on })}
                        className={`h-8 rounded-xl border px-2 text-xs font-extrabold ${on ? "border-primary bg-brand/10" : "border-border text-muted-foreground"}`}
                      >
                        {emoji}
                        {count > 0 && <span>{count}</span>}
                      </Button>
                    );
                  })}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-xl border border-border font-extrabold text-muted-foreground"
                    onClick={() => setOpenComments((o) => (o === item.id ? null : item.id))}
                  >
                    <MessageCircle /> {item.post_comments?.[0]?.count ?? 0}
                  </Button>
                  {item.user_id !== user?.id && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="ml-auto size-8" aria-label="More options">
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => report.mutate({ post_id: item.id })}>
                          <Flag /> Report post
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => block.mutate(item.user_id)}>
                          <Ban /> Block {item.profiles?.display_name ?? "user"}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
                {openComments === item.id && (
                  <PostComments
                    postId={item.id}
                    blocked={blocks.data}
                    onReport={(comment_id) => report.mutate({ comment_id })}
                    onChange={refresh}
                  />
                )}
              </article>
            );
          })}
          {visiblePosts.length === 0 && !posts.isLoading && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No posts match these filters yet.
            </p>
          )}
          <div ref={sentinel} aria-hidden className="h-1" />
          {posts.isFetchingNextPage && (
            <p className="text-center text-sm text-muted-foreground">Loading more…</p>
          )}
        </div>
        <div className="sticky top-8 hidden lg:block">{controls}</div>
      </div>
    </div>
  );
}

const flairs = ["win", "doubt", "strategy", "mock", "resource", "motivation"] as const;
type Flair = (typeof flairs)[number];
const flairLabels: Record<Flair, string> = {
  win: "Win",
  doubt: "Doubt",
  strategy: "Strategy",
  mock: "Mock",
  resource: "Resource",
  motivation: "Motivation",
};
const flairStyles: Record<Flair, string> = {
  win: "bg-accent text-ink",
  doubt: "bg-mint text-ink",
  strategy: "bg-brand/15 text-brand",
  mock: "bg-ink text-cream",
  resource: "bg-mint/70 text-ink",
  motivation: "bg-accent/60 text-ink",
};

function FlairChip({
  value,
  active,
  onClick,
}: {
  value: Flair | "all";
  active: boolean;
  onClick: () => void;
}) {
  const style = value === "all" ? "bg-card text-ink" : flairStyles[value];
  return (
    <Button
      variant="ghost"
      size="sm"
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`h-7 rounded-full px-3 text-[10px] font-extrabold transition ${style} ${active ? "ring-2 ring-brand" : "ring-1 ring-border"}`}
    >
      {value === "all" ? "All" : flairLabels[value]}
    </Button>
  );
}

function PostImage({ path }: { path: string }) {
  const url = useMediaUrl(path);
  if (!url.data) return <div className="mt-3 h-48 animate-pulse rounded-2xl bg-card" />;
  return (
    <img
      src={url.data}
      alt="Post attachment"
      loading="lazy"
      className="mt-3 max-h-[28rem] w-auto max-w-full rounded-2xl object-contain"
    />
  );
}
