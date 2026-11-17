import React, { useState } from "react";
import { Sparkles, Calendar, Clock, BookOpen, Check, X, ArrowRight, Loader2, Plus, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createGoogleCalendarEvent, createGoogleTask, getStoredGoogleSync } from "@/lib/google-sync";
import { UnifiedScheduleItem } from "@/lib/study-schedule";

export interface ParsedAiBlock {
  title: string;
  subject: "Physics" | "Chemistry" | "Maths" | "Biology" | "General";
  dayOffset: number; // 0 = today, 1 = tomorrow, etc.
  startHour: number;
  startMinute: number;
  durationMinutes: number;
  tasks: string[];
}

interface AiSchedulePlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  onApplySchedule: (newItems: UnifiedScheduleItem[]) => void;
}

export function AiSchedulePlannerModal({
  isOpen,
  onClose,
  userId,
  onApplySchedule,
}: AiSchedulePlannerModalProps) {
  const [goal, setGoal] = useState("");
  const [daysCount, setDaysCount] = useState(3);
  const [dailyHours, setDailyHours] = useState(2);
  const [preferredTime, setPreferredTime] = useState<"morning" | "afternoon" | "evening" | "any">("evening");
  const [busy, setBusy] = useState(false);
  const [parsedBlocks, setParsedBlocks] = useState<ParsedAiBlock[]>([]);
  const [rawText, setRawText] = useState("");
  const [syncToGoogle, setSyncToGoogle] = useState(false);

  if (!isOpen) return null;

  const googleSync = getStoredGoogleSync();

  const handleGenerate = async (presetGoal?: string) => {
    const targetGoal = presetGoal || goal.trim();
    if (!targetGoal) {
      toast.error("Please enter a subject, chapter, or goal to plan.");
      return;
    }

    setBusy(true);
    setParsedBlocks([]);
    setRawText("");

    try {
      const prompt = `Create a realistic ${daysCount}-day study schedule (${dailyHours} hours/day, preferred time: ${preferredTime}) for: "${targetGoal}".
Include specific study sessions and action items.

CRITICAL: In addition to your encouraging response, please include a JSON codeblock tagged \`\`\`json:study-schedule at the very end with this exact structure:
\`\`\`json:study-schedule
[
  {
    "title": "Chapter or Topic Name",
    "subject": "Physics",
    "dayOffset": 0,
    "startHour": 16,
    "startMinute": 0,
    "durationMinutes": 60,
    "tasks": ["Read NCERT summary", "Solve 20 PYQs"]
  }
]
\`\`\``;

      const { data: sess } = await supabase.auth.getSession();
      const res = await fetch("/api/spark-ai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sess.session?.access_token ?? ""}`,
        },
        body: JSON.stringify({
          messages: [{ role: "user", content: prompt }],
          subject: "Any",
          mode: "Study plan",
          lang: "en",
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error("Spark AI was unable to generate a plan right now.");
      }

      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let fullResponse = "";

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        fullResponse += dec.decode(value, { stream: true });
      }

      setRawText(fullResponse);

      // Attempt parsing JSON codeblock
      const jsonMatch = fullResponse.match(/```json:study-schedule\s*([\s\S]*?)\s*```/);
      if (jsonMatch && jsonMatch[1]) {
        try {
          const parsed: ParsedAiBlock[] = JSON.parse(jsonMatch[1]);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setParsedBlocks(parsed);
          }
        } catch {
          // Fallback to text
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate schedule.");
    } finally {
      setBusy(false);
    }
  };

  const handleApply = async () => {
    if (parsedBlocks.length === 0) return;

    const newItems: UnifiedScheduleItem[] = [];
    const now = new Date();

    for (const b of parsedBlocks) {
      const blockDate = new Date(now);
      blockDate.setDate(blockDate.getDate() + (b.dayOffset || 0));
      blockDate.setHours(b.startHour || 17, b.startMinute || 0, 0, 0);

      const endDate = new Date(blockDate);
      endDate.setMinutes(endDate.getMinutes() + (b.durationMinutes || 60));

      const itemId = `ai_block_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const item: UnifiedScheduleItem = {
        id: itemId,
        source: "spark_ai",
        title: b.title,
        description: b.tasks?.join(" • "),
        startTime: blockDate.toISOString(),
        endTime: endDate.toISOString(),
        dueDate: blockDate.toISOString(),
        completed: false,
        subject: b.subject || "General",
        estimatedMinutes: b.durationMinutes || 60,
      };

      newItems.push(item);

      // Also create sub-tasks in local Supabase tasks
      if (Array.isArray(b.tasks)) {
        for (const subTask of b.tasks) {
          try {
            await supabase.from("tasks").insert({
              id: crypto.randomUUID(),
              user_id: userId,
              title: `${b.title}: ${subTask}`,
            });
          } catch {}
        }
      }

      // If user opted to sync to Google Calendar
      if (syncToGoogle && googleSync.connected) {
        void createGoogleCalendarEvent({
          summary: `📚 ${b.title}`,
          description: b.tasks?.join("\n- "),
          startTime: blockDate.toISOString(),
          endTime: endDate.toISOString(),
        });
      }
    }

    // Save to local schedule blocks storage
    try {
      const saved = localStorage.getItem(`spark_ai_study_blocks_${userId}`);
      const existing: UnifiedScheduleItem[] = saved ? JSON.parse(saved) : [];
      localStorage.setItem(
        `spark_ai_study_blocks_${userId}`,
        JSON.stringify([...existing, ...newItems].slice(-50))
      );
    } catch {}

    onApplySchedule(newItems);
    toast.success(`🎉 Added ${newItems.length} study blocks to your schedule!`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#141416] border border-zinc-800 p-5 sm:p-6 text-zinc-100 shadow-2xl space-y-5">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-orange-500/15 text-orange-400 border border-orange-500/30">
              <Sparkles className="size-4" />
            </div>
            <div>
              <h3 className="font-display font-black text-base sm:text-lg text-white">
                Spark AI Study Planner
              </h3>
              <p className="text-[11px] text-zinc-400">
                Generate personalized revision schedules & study blocks
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Quick Presets */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
            QUICK PRESETS
          </span>
          <div className="flex flex-wrap gap-2">
            {[
              "3-Day Physics Mechanics Sprint",
              "NEET Biology Genetics Revision",
              "JEE Calculus PYQs + Formula Review",
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setGoal(preset);
                  void handleGenerate(preset);
                }}
                disabled={busy}
                className="rounded-full bg-zinc-800/80 hover:bg-zinc-700/80 border border-zinc-700/60 px-3 py-1 text-xs font-semibold text-zinc-300 transition cursor-pointer flex items-center gap-1"
              >
                <span>⚡</span>
                <span>{preset}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Input Form */}
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-300">
              What do you want to study or prepare?
            </label>
            <input
              type="text"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g. Thermodynamics revision & 40 practice problems"
              className="w-full rounded-xl bg-zinc-900 border border-zinc-700/80 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {/* Days Count */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-zinc-400">Days</label>
              <select
                value={daysCount}
                onChange={(e) => setDaysCount(Number(e.target.value))}
                className="w-full rounded-xl bg-zinc-900 border border-zinc-700/80 px-2.5 py-2 text-xs text-white focus:outline-none"
              >
                <option value={1}>1 Day</option>
                <option value={2}>2 Days</option>
                <option value={3}>3 Days</option>
                <option value={5}>5 Days</option>
                <option value={7}>7 Days</option>
              </select>
            </div>

            {/* Daily Hours */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-zinc-400">Hours / Day</label>
              <select
                value={dailyHours}
                onChange={(e) => setDailyHours(Number(e.target.value))}
                className="w-full rounded-xl bg-zinc-900 border border-zinc-700/80 px-2.5 py-2 text-xs text-white focus:outline-none"
              >
                <option value={1}>1 Hour</option>
                <option value={2}>2 Hours</option>
                <option value={3}>3 Hours</option>
                <option value={4}>4 Hours</option>
              </select>
            </div>

            {/* Preferred Time */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-zinc-400">Time Slot</label>
              <select
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value as any)}
                className="w-full rounded-xl bg-zinc-900 border border-zinc-700/80 px-2.5 py-2 text-xs text-white focus:outline-none"
              >
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
                <option value="any">Flexible</option>
              </select>
            </div>
          </div>
        </div>

        {/* Generate Button */}
        <Button
          onClick={() => void handleGenerate()}
          disabled={busy || !goal.trim()}
          className="w-full rounded-2xl font-black text-xs uppercase tracking-wider bg-orange-500 hover:bg-orange-600 text-white py-2.5 h-auto shadow-md shadow-orange-950/40 cursor-pointer flex items-center justify-center gap-2"
        >
          {busy ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Spark AI is crafting your study plan...</span>
            </>
          ) : (
            <>
              <Sparkles className="size-4" />
              <span>Generate Smart Schedule</span>
            </>
          )}
        </Button>

        {/* Parsed Blocks Preview */}
        {parsedBlocks.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-zinc-800">
            <div className="flex items-center justify-between">
              <h4 className="font-display font-black text-sm text-white flex items-center gap-1.5">
                <span>📅 Proposed Study Schedule</span>
                <span className="text-xs text-zinc-400 font-normal">
                  ({parsedBlocks.length} session{parsedBlocks.length === 1 ? "" : "s"})
                </span>
              </h4>

              {googleSync.connected && (
                <label className="flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncToGoogle}
                    onChange={(e) => setSyncToGoogle(e.target.checked)}
                    className="accent-orange-500 rounded"
                  />
                  <span>Sync to Google Calendar</span>
                </label>
              )}
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {parsedBlocks.map((b, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-3 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-orange-500/20 text-orange-400 px-2 py-0.5 text-[10px] font-bold">
                        Day {b.dayOffset + 1} • {b.startHour.toString().padStart(2, "0")}:{b.startMinute.toString().padStart(2, "0")}
                      </span>
                      <span className="rounded-md bg-zinc-800 text-zinc-400 px-1.5 py-0.5 text-[10px] font-semibold">
                        {b.durationMinutes}m
                      </span>
                    </div>

                    <h5 className="font-bold text-xs text-zinc-100 truncate">
                      {b.title}
                    </h5>

                    {b.tasks && b.tasks.length > 0 && (
                      <p className="text-[11px] text-zinc-400 line-clamp-1">
                        Tasks: {b.tasks.join(", ")}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Apply Button */}
            <Button
              onClick={() => void handleApply()}
              className="w-full rounded-2xl font-black text-xs uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 h-auto shadow-md cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Check className="size-4 stroke-[3]" />
              <span>Apply to My Schedule</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
