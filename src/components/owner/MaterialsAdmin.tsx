import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2, MessageSquare, Check, Sparkles, Send, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useExamList } from "@/lib/exam-catalog";
import { useConfirmAction } from "@/lib/confirm-action";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/auth";
import { getStealthCodename } from "@/lib/privacy-identities";

const box = "space-y-3 rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60";
const field = "min-w-0 rounded-lg border border-border bg-background p-2 text-sm";
const CATS = ["Notes", "Books", "Practice", "Revision", "Other"] as const;

export function MaterialsAdmin() {
  const qc = useQueryClient();
  const confirm = useConfirmAction();
  const exams = useExamList();
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [cat, setCat] = useState<(typeof CATS)[number]>("Notes");
  const [exam, setExam] = useState("");
  const [subject, setSubject] = useState("");
  const [tags, setTags] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const list = useQuery({
    queryKey: ["owner-materials"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("materials")
        .select("id, title, category, exam_id, visible, opens, file_path, link_url")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

  const requests = useQuery({
    queryKey: ["material-requests"],
    queryFn: async () => {
      // 1. Try querying feedback with kind material_request or page /materials
      try {
        const { data, error } = await supabase
          .from("feedback")
          .select("id, kind, body, created_at, reply, replied_at, anonymous, page, status, user_id")
          .or("kind.eq.material_request,page.ilike.%materials%")
          .order("created_at", { ascending: false })
          .limit(50);
        if (!error && data) {
          const userIds = Array.from(new Set(data.map((d) => d.user_id).filter(Boolean)));
          const profileMap: Record<string, string> = {};
          if (userIds.length > 0) {
            const { data: profs } = await supabase.from("profiles").select("id, display_name").in("id", userIds);
            (profs ?? []).forEach((p) => {
              if (p.id) profileMap[p.id] = p.display_name || "Student";
            });
          }
          return data.map((d) => ({
            ...d,
            sender_name: d.anonymous ? getStealthCodename(d.user_id) : profileMap[d.user_id] ?? "Student",
          }));
        }
      } catch (e) {
        console.warn("Could not load material requests:", e);
      }
      return [];
    },
  });

  const replyRequest = useMutation({
    mutationFn: async ({ id, text }: { id: string; text: string }) => {
      if (!text.trim()) throw new Error("Reply text is required");
      let answered = false;
      try {
        const { error } = await supabase.rpc("admin_reply_feedback", { _id: id, _text: text.trim() });
        if (!error) answered = true;
      } catch {}

      if (!answered) {
        const { error } = await supabase
          .from("feedback")
          .update({
            reply: text.trim(),
            replied_at: new Date().toISOString(),
            status: "done",
          })
          .eq("id", id);
        if (error) throw error;
      }
    },
    onSuccess: (_d, { id }) => {
      setReplyDrafts((d) => ({ ...d, [id]: "" }));
      toast.success("Reply delivered to student");
      void qc.invalidateQueries({ queryKey: ["material-requests"] });
      void qc.invalidateQueries({ queryKey: ["feedback-inbox"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to reply"),
  });

  const markRequestDone = useMutation({
    mutationFn: async (id: string) => {
      let updated = false;
      try {
        const { error } = await supabase.rpc("admin_feedback_status", { _id: id, _status: "done" });
        if (!error) updated = true;
      } catch {}

      if (!updated) {
        const { error } = await supabase.from("feedback").update({ status: "done" }).eq("id", id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Request marked as handled");
      void qc.invalidateQueries({ queryKey: ["material-requests"] });
      void qc.invalidateQueries({ queryKey: ["feedback-inbox"] });
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      if (!title.trim()) throw new Error("Title is required");
      let file_path: string | null = null;
      if (file) {
        const ext = file.name.split(".").pop() ?? "pdf";
        const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: upErr } = await supabase.storage.from("materials").upload(path, file, { upsert: false });
        if (upErr) throw upErr;
        file_path = path;
      }
      const { error } = await supabase.from("materials").insert({
        title: title.trim(),
        description: desc.trim() || null,
        category: cat,
        exam_id: exam || null,
        subject: subject.trim() || null,
        tags: tags.trim(),
        link_url: url.trim() || null,
        file_path,
        visible: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Material added to library");
      setTitle("");
      setDesc("");
      setUrl("");
      setSubject("");
      setTags("");
      setFile(null);
      setFileKey((k) => k + 1);
      void qc.invalidateQueries({ queryKey: ["owner-materials"] });
      void qc.invalidateQueries({ queryKey: ["materials"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not add material"),
  });

  const toggle = useMutation({
    mutationFn: async ({ id, visible }: { id: string; visible: boolean }) => {
      const { error } = await supabase.from("materials").update({ visible }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["owner-materials"] });
      void qc.invalidateQueries({ queryKey: ["materials"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update"),
  });

  const del = useMutation({
    mutationFn: async ({ id, file_path }: { id: string; file_path: string | null }) => {
      if (file_path) {
        await supabase.storage.from("materials").remove([file_path]);
      }
      const { error } = await supabase.from("materials").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Material deleted");
      void qc.invalidateQueries({ queryKey: ["owner-materials"] });
      void qc.invalidateQueries({ queryKey: ["materials"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete"),
  });

  return (
    <div className="space-y-4">
      {/* Student Requests & Feedback Section */}
      <section className={box}>
        <div className="flex items-center justify-between border-b border-border/70 pb-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <MessageSquare className="size-4 text-brand" /> Student Material Requests & Feedback ({requests.data?.length ?? 0})
            </h2>
            <p className="text-xs font-semibold text-muted-foreground mt-0.5">
              Requests submitted by students from the Materials page or feedback forms.
            </p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => void qc.invalidateQueries({ queryKey: ["material-requests"] })}
            className="text-xs font-bold"
          >
            Refresh
          </Button>
        </div>

        {requests.isPending ? (
          <p className="py-4 text-center text-xs text-muted-foreground">Loading requests…</p>
        ) : (requests.data?.length ?? 0) === 0 ? (
          <p className="py-4 text-center text-xs font-semibold text-muted-foreground">
            No material requests pending right now. When students request notes or PDFs, they will appear here.
          </p>
        ) : (
          <ul className="space-y-3">
            {requests.data!.map((req) => (
              <li
                key={req.id}
                className={`rounded-2xl border p-3.5 space-y-2 text-xs ${
                  req.status === "new" ? "border-brand/40 bg-brand/5" : "border-border/60 bg-background/50"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-bold text-ink">
                    {req.sender_name} · <span className="text-muted-foreground font-semibold">{timeAgo(req.created_at)} ago</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                      req.status === "new" ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
                <p className="whitespace-pre-line text-ink font-medium break-words bg-cream/40 p-2.5 rounded-xl border border-border/40">
                  {req.body}
                </p>

                {req.reply && (
                  <div className="rounded-xl bg-brand/10 p-2 text-[11px] text-ink font-medium">
                    <span className="font-extrabold text-brand flex items-center gap-1">
                      <CheckCircle2 className="size-3" /> Sent Reply:
                    </span>
                    <p className="mt-0.5">{req.reply}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const match = req.body.match(/Title\/Topic:\s*([^\n]+)/);
                      if (match?.[1]) setTitle(match[1]);
                      const subMatch = req.body.match(/Subject:\s*([^\n]+)/);
                      if (subMatch?.[1]) setSubject(subMatch[1]);
                      toast.info("Pre-filled upload form with requested topic!");
                    }}
                    className="rounded-lg bg-cream px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-ink/5 transition"
                  >
                    Pre-fill upload form ↑
                  </button>
                  <input
                    value={replyDrafts[req.id] ?? ""}
                    onChange={(e) => setReplyDrafts((d) => ({ ...d, [req.id]: e.target.value }))}
                    placeholder="Reply to student…"
                    className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs outline-none focus:border-brand"
                  />
                  <Button
                    size="sm"
                    disabled={replyRequest.isPending || !(replyDrafts[req.id] ?? "").trim()}
                    onClick={() => replyRequest.mutate({ id: req.id, text: replyDrafts[req.id] ?? "" })}
                    className="rounded-lg bg-brand text-xs font-bold text-brand-foreground h-7 px-3"
                  >
                    <Send className="size-3 mr-1" /> Reply
                  </Button>
                  {req.status !== "done" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => markRequestDone.mutate(req.id)}
                      className="rounded-lg text-xs font-bold h-7 px-2.5"
                    >
                      <Check className="size-3 mr-1" /> Done
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Add Material Section */}
      <section className={box}>
        <h2 className="font-display text-lg font-bold">Add material</h2>
        <div className="grid grid-cols-2 gap-2">
          <input className={`${field} col-span-2`} placeholder="Title" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
          <input className={`${field} col-span-2`} placeholder="Short description (optional)" maxLength={200} value={desc} onChange={(e) => setDesc(e.target.value)} />
          <select className={field} value={cat} onChange={(e) => setCat(e.target.value as typeof cat)} aria-label="Category">
            {CATS.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className={field} value={exam} onChange={(e) => setExam(e.target.value)} aria-label="Exam">
            <option value="">All exams</option>
            {(exams.data ?? []).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
          <input className={field} placeholder="Subject (optional)" maxLength={40} value={subject} onChange={(e) => setSubject(e.target.value)} />
          <input className={field} placeholder="Search tags" maxLength={120} value={tags} onChange={(e) => setTags(e.target.value)} />
          <input className={`${field} col-span-2`} placeholder="Link (https://…) — or upload a file below" value={url} onChange={(e) => setUrl(e.target.value)} />
          <input key={fileKey} className={`${field} col-span-2`} type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} aria-label="Upload a PDF or image" />
        </div>
        <Button size="sm" disabled={add.isPending} onClick={() => add.mutate()}>{add.isPending ? "Saving…" : "Add material"}</Button>
        <p className="text-xs text-muted-foreground">Files stay private — students open them through a link that expires after 1 hour. Only upload material you have the right to share.</p>
      </section>

      {/* Library Section */}
      <section className={box}>
        <h2 className="font-display text-lg font-bold">Library ({list.data?.length ?? 0})</h2>
        {list.data?.length === 0 && <p className="text-sm text-muted-foreground">Nothing yet — students see default cards until you add something.</p>}
        <ul className="divide-y divide-border text-sm">
          {(list.data ?? []).map((m) => (
            <li key={m.id} className="flex items-center gap-2 py-2">
              <span className="min-w-0 flex-1 truncate">
                <b>{m.title}</b>{" "}
                <span className="text-xs text-muted-foreground">{m.category} · {m.exam_id ?? "all"} · {m.opens} opens · {m.file_path ? "file" : "link"}</span>
              </span>
              <label className="flex items-center gap-1 text-xs font-bold">
                <input type="checkbox" checked={m.visible} onChange={(e) => toggle.mutate({ id: m.id, visible: e.target.checked })} /> shown
              </label>
              <Button size="icon" variant="ghost" aria-label={`Delete ${m.title}`}
                onClick={async () => { if (await confirm(`Delete "${m.title}"?`)) del.mutate({ id: m.id, file_path: m.file_path }); }}>
                <Trash2 className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
