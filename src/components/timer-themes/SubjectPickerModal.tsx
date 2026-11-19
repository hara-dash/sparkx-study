import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { BookOpen } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface SubjectPickerModalProps {
  subject: string;
  subjects: string[];
  onPickSubject?: ((subject: string) => void) | undefined;
  onSaveSubjects?: ((subjects: string[]) => void) | undefined;
  variant?: ("pill" | "badge" | "minimal") | undefined;
  triggerClassName?: string | undefined;
}

export function SubjectPickerModal({
  subject,
  subjects = [],
  onPickSubject,
  onSaveSubjects,
  variant = "pill",
  triggerClassName = "",
}: SubjectPickerModalProps) {
  const [editing, setEditing] = useState(false);
  const [newSubject, setNewSubject] = useState("");

  const handleSave = (list: string[]) => {
    onSaveSubjects?.(list);
    try {
      localStorage.setItem("sprout-subjects", JSON.stringify(list));
    } catch {}
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        {variant === "minimal" ? (
          <button
            className={`flex items-center gap-1 text-xs font-semibold text-cream/70 hover:text-cream transition ${triggerClassName}`}
          >
            <BookOpen className="size-3 text-accent" />
            <span>{subject || "Study"}</span>
            <span className="text-[10px] opacity-60">⌄</span>
          </button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className={`gap-1.5 rounded-full bg-cream/15 px-3 text-xs font-bold text-cream hover:bg-cream/25 hover:text-cream shadow-sm ${triggerClassName}`}
            aria-label="Choose study subject"
          >
            <BookOpen className="size-3.5 shrink-0 text-accent" />
            <span className="truncate max-w-[100px] sm:max-w-[130px]">{subject || "Study"}</span>
            <span aria-hidden="true" className="text-[10px] opacity-60">⌄</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Study subject</DialogTitle>
          <DialogDescription>Choose or edit your subjects.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-foreground">Active Subjects</h3>
            <button
              onClick={() => setEditing((e) => !e)}
              className="text-xs font-extrabold text-brand hover:underline"
            >
              {editing ? "Done Editing" : "Edit List"}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {subjects.map((s, i) =>
              editing ? (
                <div key={i} className="flex items-center gap-1 rounded-full bg-muted border border-border/80 pl-3 pr-1">
                  <input
                    value={s}
                    onChange={(e) => {
                      const list = [...subjects];
                      const old = list[i];
                      list[i] = e.target.value.slice(0, 30);
                      handleSave(list);
                      if (subject === old) onPickSubject?.(list[i] ?? "Study");
                    }}
                    className="w-24 bg-transparent py-1.5 text-xs font-bold outline-none"
                  />
                  <button
                    onClick={() => {
                      if (subjects.length <= 1) return;
                      const list = subjects.filter((_, j) => j !== i);
                      handleSave(list);
                      if (subject === s) onPickSubject?.(list[0] ?? "Study");
                    }}
                    aria-label={`Remove ${s}`}
                    className="grid size-5 place-items-center rounded-full bg-foreground/10 text-xs font-bold hover:bg-destructive hover:text-destructive-foreground transition"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <button
                  key={i}
                  onClick={() => onPickSubject?.(s)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition active:scale-95 ${
                    subject === s
                      ? "bg-brand text-brand-foreground shadow-md"
                      : "bg-muted text-foreground/75 hover:bg-muted/80 hover:text-foreground"
                  }`}
                >
                  {s}
                </button>
              )
            )}
          </div>

          {editing && (
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const v = newSubject.trim().slice(0, 30);
                if (!v || subjects.includes(v)) return;
                handleSave([...subjects, v]);
                setNewSubject("");
              }}
            >
              <input
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Add a new subject..."
                className="flex-1 rounded-2xl bg-muted border border-border/70 px-4 py-2 text-xs font-semibold outline-none placeholder:text-muted-foreground"
              />
              <Button type="submit" size="sm" className="rounded-2xl text-xs font-bold">
                Add
              </Button>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
