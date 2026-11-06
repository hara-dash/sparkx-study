import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useExamList } from "@/lib/exam-catalog";
import { useConfirmAction } from "@/lib/confirm-action";
import { Button } from "@/components/ui/button";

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

  const list = useQuery({
    queryKey: ["owner-materials"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("materials")
        .select("id, title, category, exam_id, visible, opens, file_path, link_url")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["owner-materials"] });
    void qc.invalidateQueries({ queryKey: ["materials"] });
  };
  const err = (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed");

  const add = useMutation({
    mutationFn: async () => {
      if (!title.trim()) throw new Error("Give it a title");
      if (!url.trim() && !file) throw new Error("Add a link or choose a file");
      if (url.trim() && !/^https:\/\//.test(url.trim())) throw new Error("Links must start with https://");
      let path: string | null = null;
      if (file) {
        if (file.size > 20_000_000) throw new Error("File must be under 20 MB");
        if (!/^(application\/pdf|image\/(png|jpe?g|webp))$/.test(file.type)) throw new Error("Use a PDF, PNG, JPG or WebP");
        path = `${crypto.randomUUID()}-${file.name.replace(/[^A-Za-z0-9._-]/g, "_").slice(-60)}`;
        const up = await supabase.storage.from("materials").upload(path, file, { contentType: file.type });
        if (up.error) throw up.error;
      }
      const { error } = await supabase.from("materials").insert({
        title: title.trim().slice(0, 80),
        description: desc.trim().slice(0, 200) || null,
        category: cat,
        exam_id: exam || null,
        subject: subject.trim().slice(0, 40) || null,
        tags: tags.trim().slice(0, 120),
        link_url: url.trim() || null,
        file_path: path,
      });
      if (error) {
        if (path) await supabase.storage.from("materials").remove([path]);
        throw error;
      }
    },
    onSuccess: () => {
      toast.success("Material added");
      setTitle(""); setDesc(""); setUrl(""); setFile(null); setSubject(""); setTags(""); setFileKey((k) => k + 1);
      refresh();
    },
    onError: err,
  });
  const toggle = useMutation({
    mutationFn: async ({ id, visible }: { id: string; visible: boolean }) => {
      const { error } = await supabase.from("materials").update({ visible }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: err,
  });
  const del = useMutation({
    mutationFn: async (m: { id: string; file_path: string | null }) => {
      if (m.file_path) await supabase.storage.from("materials").remove([m.file_path]);
      const { error } = await supabase.from("materials").delete().eq("id", m.id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: err,
  });

  return (
    <div className="space-y-4">
      <section className={box}>
        <h2 className="font-display text-lg">Add material</h2>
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
      <section className={box}>
        <h2 className="font-display text-lg">Library ({list.data?.length ?? 0})</h2>
        {list.data?.length === 0 && <p className="text-sm text-muted-foreground">Nothing yet — students see the default Telegram cards until you add something.</p>}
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
