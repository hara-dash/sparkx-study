import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Eye, Heart, QrCode, CreditCard, Copy, Check } from "lucide-react";

const card = "rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60";

/* ─────────────────────────────────────────────────────────────────────────
   FREEMIUM TOGGLE
   Controls whether Materials & SparkPrepEngine pages are gated.
   When OFF → everyone sees everything for free (default state).
───────────────────────────────────────────────────────────────────────── */

export function FreemiumAdmin() {
  const qc = useQueryClient();
  const [previewFree, setPreviewFree] = useState(false);

  useEffect(() => {
    setPreviewFree(localStorage.getItem("study-spark-owner-preview-free") === "true");
  }, []);

  function togglePreview(val: boolean) {
    setPreviewFree(val);
    if (val) {
      localStorage.setItem("study-spark-owner-preview-free", "true");
      toast.info("Previewing as Free User: you can now test the blur gate on Materials and Mocks.");
    } else {
      localStorage.removeItem("study-spark-owner-preview-free");
      toast.info("Normal Owner View restored.");
    }
  }

  const config = useQuery({
    queryKey: ["app-config-raw"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("key,value")
        .in("key", ["freemium_enabled", "activation_keys_count"]);
      if (error) throw error;
      return Object.fromEntries(data.map((r) => [r.key, r.value]));
    },
  });

  const freemiumRaw = config.data?.["freemium_enabled"];
  const freemiumOn =
    freemiumRaw === true ||
    freemiumRaw === "true" ||
    (typeof freemiumRaw === "object" && freemiumRaw !== null && (freemiumRaw as Record<string, unknown>).enabled === true);

  const toggle = useMutation({
    mutationFn: async (newVal: boolean) => {
      const { error } = await supabase.from("app_config").upsert({
        key: "freemium_enabled",
        value: newVal,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: (_, newVal) => {
      toast.success(
        newVal
          ? "Freemium mode ON — Materials & SparkPrep are now gated for non-premium users."
          : "Freemium mode OFF — All users have full free access.",
      );
      void qc.invalidateQueries({ queryKey: ["app-config"] });
      void qc.invalidateQueries({ queryKey: ["app-config-raw"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to update"),
  });

  return (
    <div className="space-y-4">
      <div className={card}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-display font-black text-ink">💰 Freemium Master Switch</p>
            <p className="mt-1 text-sm text-ink/55">
              When <span className="font-bold text-mint">OFF</span> — all users access everything 100% free.
              <br />
              When <span className="font-bold text-brand">ON</span> — Materials & SparkPrepEngine pages are blurred until a user redeems an activation key.
            </p>
            <div
              className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold ${
                freemiumOn
                  ? "bg-brand/15 text-brand"
                  : "bg-mint/20 text-mint"
              }`}
            >
              {freemiumOn ? "🔒 Freemium ACTIVE" : "✅ 100% Free Mode Active"}
            </div>
          </div>
          <Switch
            checked={!!freemiumOn}
            disabled={toggle.isPending || config.isLoading}
            onCheckedChange={(v) => toggle.mutate(v)}
          />
        </div>
      </div>

      {/* Owner preview switch */}
      <div className={card}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-accent/20 grid place-items-center text-ink">
              <Eye className="size-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-ink">Owner Test: Preview as Free User</p>
              <p className="text-xs text-ink/50">
                Because you are the owner, you normally bypass all gates. Turn this on to experience the exact lock & blur free students see.
              </p>
            </div>
          </div>
          <Switch
            checked={previewFree}
            onCheckedChange={togglePreview}
          />
        </div>
      </div>

      <div className={card}>
        <p className="font-display font-black text-ink text-sm">ℹ️ Gated Pages Summary</p>
        <div className="mt-3 space-y-2">
          {[
            { page: "Materials", route: "/materials", status: "Premium only when ON" },
            {
              page: "SparkPrepEngine (Mocks & PYQs)",
              route: "Inside Exam Hub (JEE/NEET)",
              status: "Premium only when ON",
            },
          ].map((item) => (
            <div
              key={item.page}
              className="flex items-center justify-between rounded-2xl bg-ink/5 px-4 py-3"
            >
              <div>
                <p className="text-sm font-bold text-ink">{item.page}</p>
                <p className="text-xs text-ink/40">{item.route}</p>
              </div>
              <span className="rounded-full bg-accent/20 px-2.5 py-1 text-xs font-bold text-ink/70">
                {item.status}
              </span>
            </div>
          ))}
          <p className="text-xs text-ink/40 pt-1 px-1">
            Focus sessions, Study Circles, Streaks, Leaderboard, and Chapter Checklist are always free.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   DONATIONS & PAYMENTS ADMIN
   Owner can select how users can donate / support Study Spark
───────────────────────────────────────────────────────────────────────── */

export function DonationsAdmin() {
  const qc = useQueryClient();

  const config = useQuery({
    queryKey: ["app-config-donations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("key,value")
        .eq("key", "donations_config")
        .maybeSingle();
      if (error) throw error;
      return (data?.value ?? {}) as Record<string, unknown>;
    },
  });

  const raw = config.data ?? {};
  const [enabled, setEnabled] = useState(true);
  const [method, setMethod] = useState<"upi" | "link" | "qr" | "both">("upi");
  const [upiId, setUpiId] = useState("");
  const [upiName, setUpiName] = useState("");
  const [paymentLink, setPaymentLink] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  const [message, setMessage] = useState("");
  const [amounts, setAmounts] = useState("49, 99, 199, 499");

  useEffect(() => {
    if (config.data) {
      setEnabled(raw.enabled !== false);
      setMethod((["upi", "link", "qr", "both"].includes(raw.primaryMethod as string) ? raw.primaryMethod : "upi") as "upi" | "link" | "qr" | "both");
      setUpiId(typeof raw.upiId === "string" ? raw.upiId : "");
      setUpiName(typeof raw.upiName === "string" ? raw.upiName : "Study Spark");
      setPaymentLink(typeof raw.paymentLink === "string" ? raw.paymentLink : "");
      setQrUrl(typeof raw.qrUrl === "string" ? raw.qrUrl : "");
      setMessage(typeof raw.message === "string" ? raw.message : "");
      if (Array.isArray(raw.suggestedAmounts)) {
        setAmounts((raw.suggestedAmounts as number[]).join(", "));
      }
    }
  }, [config.data]);

  const save = useMutation({
    mutationFn: async () => {
      const parsedAmounts = amounts
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => !isNaN(n) && n > 0);

      const payload = {
        enabled,
        primaryMethod: method,
        upiId: upiId.trim(),
        upiName: upiName.trim() || "Study Spark",
        paymentLink: paymentLink.trim(),
        qrUrl: qrUrl.trim(),
        message: message.trim(),
        suggestedAmounts: parsedAmounts.length ? parsedAmounts : [49, 99, 199, 499],
      };

      const { error } = await supabase.from("app_config").upsert({
        key: "donations_config",
        value: payload,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Donation & Payment settings saved!");
      void qc.invalidateQueries({ queryKey: ["app-config"] });
      void qc.invalidateQueries({ queryKey: ["app-config-donations"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to save settings"),
  });

  return (
    <div className="space-y-4">
      <div className={card}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-display font-black text-ink">💖 Student Donations & Support</p>
            <p className="mt-1 text-sm text-ink/55">
              Choose how students can donate or support Study Spark. Replaces external bot links with your direct chosen payment methods.
            </p>
          </div>
          <Switch checked={enabled} onCheckedChange={setEnabled} />
        </div>

        {enabled && (
          <div className="mt-5 space-y-4 border-t border-ink/5 pt-4">
            <div>
              <label className="text-xs font-bold text-ink/70">Payment Method Options</label>
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: "upi", label: "UPI ID / App" },
                  { id: "link", label: "Payment Link" },
                  { id: "qr", label: "UPI QR Code" },
                  { id: "both", label: "All Methods" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id as "upi" | "link" | "qr" | "both")}
                    className={`rounded-2xl p-3 text-xs font-bold transition-all ${
                      method === m.id
                        ? "bg-brand text-white shadow-sm"
                        : "bg-ink/5 text-ink hover:bg-ink/10"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* UPI ID fields */}
            {(method === "upi" || method === "both" || method === "qr") && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-ink/70">Your UPI ID (VPA)</label>
                  <input
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. yourname@okhdfcbank or merchant@upi"
                    className="mt-1 w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm font-semibold outline-none focus:border-brand"
                  />
                  <p className="mt-1 text-[11px] text-ink/40">Students can pay via GPay, PhonePe, Paytm, BHIM</p>
                </div>
                <div>
                  <label className="text-xs font-bold text-ink/70">Account / Display Name</label>
                  <input
                    value={upiName}
                    onChange={(e) => setUpiName(e.target.value)}
                    placeholder="e.g. Study Spark Foundation"
                    className="mt-1 w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm font-semibold outline-none focus:border-brand"
                  />
                </div>
              </div>
            )}

            {/* QR Code image link */}
            {(method === "qr" || method === "both") && (
              <div>
                <label className="text-xs font-bold text-ink/70">QR Code Image Link (Optional)</label>
                <input
                  value={qrUrl}
                  onChange={(e) => setQrUrl(e.target.value)}
                  placeholder="https://example.com/my-upi-qr.jpg (hosted image URL)"
                  className="mt-1 w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm font-semibold outline-none focus:border-brand"
                />
              </div>
            )}

            {/* Direct Gateway / Donation Link */}
            {(method === "link" || method === "both") && (
              <div>
                <label className="text-xs font-bold text-ink/70">Payment / Donation Page Link</label>
                <input
                  value={paymentLink}
                  onChange={(e) => setPaymentLink(e.target.value)}
                  placeholder="https://rzp.io/l/studyspark or https://buymeacoffee.com/username"
                  className="mt-1 w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm font-semibold outline-none focus:border-brand"
                />
                <p className="mt-1 text-[11px] text-ink/40">Razorpay, Stripe, Ko-fi, BuyMeACoffee, or custom gateway link</p>
              </div>
            )}

            {/* Suggested amounts */}
            <div>
              <label className="text-xs font-bold text-ink/70">Suggested Donation Amounts (₹, comma-separated)</label>
              <input
                value={amounts}
                onChange={(e) => setAmounts(e.target.value)}
                placeholder="49, 99, 199, 499"
                className="mt-1 w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm font-semibold outline-none focus:border-brand"
              />
            </div>

            {/* Support & query contact email */}
            <div>
              <label className="text-xs font-bold text-ink/70">Support & Donation Query Email</label>
              <input
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                placeholder="studysparkx@yahoo.com"
                className="mt-1 w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm font-semibold outline-none focus:border-brand"
              />
              <p className="mt-1 text-[11px] text-ink/40">Students will contact this address for payment confirmation, receipts, and support tickets.</p>
            </div>

            {/* Note to students */}
            <div>
              <label className="text-xs font-bold text-ink/70">Custom Note to Students</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Study Spark is student-run and ad-free. Your support keeps servers and mock test databases running."
                rows={2}
                className="mt-1 w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm font-semibold outline-none focus:border-brand resize-none"
              />
            </div>

            <Button
              onClick={() => save.mutate()}
              disabled={save.isPending}
              className="w-full rounded-2xl py-6 font-display font-black text-sm"
            >
              {save.isPending ? "Saving..." : "Save Donation Settings"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   ACTIVATION KEYS MANAGER
───────────────────────────────────────────────────────────────────────── */

function generateKey(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const group = () =>
    Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `SPKX-${group()}-${group()}-${group()}-${group()}`;
}

export function KeysAdmin() {
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const [expireDays, setExpireDays] = useState(365);
  const [generated, setGenerated] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  const keys = useQuery({
    queryKey: ["activation-keys"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activation_keys")
        .select("id, display_prefix, is_used, used_at, note, created_at, expires_days")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  const createKey = useMutation({
    mutationFn: async ({ key, note, days }: { key: string; note: string; days: number }) => {
      const encoder = new TextEncoder();
      const data = encoder.encode(key);
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

      const { error } = await supabase.from("activation_keys").insert({
        key_hash: hashHex,
        display_prefix: key.slice(0, 9) + "…",
        note: note.trim() || null,
        expires_days: days,
      });
      if (error) throw error;
      return key;
    },
    onSuccess: (key) => {
      setGenerated((prev) => [key, ...prev]);
      toast.success("Key created! Copy it now — it won't be shown again.");
      setNote("");
      void qc.invalidateQueries({ queryKey: ["activation-keys"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to create key"),
  });

  async function handleGenerate() {
    const key = generateKey();
    createKey.mutate({ key, note, days: expireDays });
  }

  async function copyKey(key: string) {
    await navigator.clipboard.writeText(key);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="space-y-4">
      <div className={card}>
        <p className="font-display font-black text-ink">🔑 Generate Activation Key</p>
        <p className="mt-1 text-sm text-ink/50">
          Keys are single-use. They are stored hashed — once you leave this page, they cannot be recovered, so copy immediately.
        </p>
        <div className="mt-4 space-y-3">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Label (e.g. 'Given to Rahul – Batch 1')"
            className="w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm text-ink placeholder:text-ink/30 focus:border-brand focus:outline-none"
          />
          <div className="flex gap-2 items-center">
            <label className="text-xs font-bold text-ink/60 whitespace-nowrap">Expires after:</label>
            {[30, 90, 180, 365].map((d) => (
              <button
                key={d}
                onClick={() => setExpireDays(d)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition-all ${
                  expireDays === d ? "bg-ink text-cream" : "bg-ink/8 text-ink"
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
          <Button
            onClick={handleGenerate}
            disabled={createKey.isPending}
            className="w-full rounded-2xl"
          >
            {createKey.isPending ? "Generating…" : "Generate Key"}
          </Button>
        </div>

        {generated.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-xs font-bold text-brand">⚠️ Copy these now — won't be shown again:</p>
            {generated.map((key) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-2xl bg-brand/10 px-4 py-3"
              >
                <code className="font-mono text-sm font-bold text-ink">{key}</code>
                <button
                  onClick={() => copyKey(key)}
                  className="ml-3 rounded-full bg-brand px-3 py-1 text-xs font-bold text-white shrink-0"
                >
                  {copied === key ? "Copied!" : "Copy"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={card}>
        <p className="font-display font-black text-ink text-sm">Key History</p>
        {keys.isLoading && <p className="mt-3 text-sm text-ink/40">Loading…</p>}
        {(keys.data ?? []).length === 0 && !keys.isLoading && (
          <p className="mt-3 text-sm text-ink/40">No keys generated yet.</p>
        )}
        <div className="mt-3 space-y-2">
          {(keys.data ?? []).map((k) => (
            <div
              key={k.id}
              className="flex items-center justify-between rounded-2xl bg-ink/5 px-4 py-3"
            >
              <div>
                <p className="font-mono text-sm font-bold text-ink">{k.display_prefix}</p>
                {k.note && <p className="text-xs text-ink/50">{k.note}</p>}
                <p className="text-xs text-ink/35">
                  Expires {k.expires_days}d · Created {new Date(k.created_at).toLocaleDateString()}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                  k.is_used ? "bg-ink/10 text-ink/40" : "bg-mint/20 text-mint"
                }`}
              >
                {k.is_used ? "Used" : "Active"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   MODERATION PANEL
───────────────────────────────────────────────────────────────────────── */

export function ModerationAdmin() {
  const qc = useQueryClient();

  const reports = useQuery({
    queryKey: ["chat-reports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chat_reports")
        .select("id, message_content, violation_type, severity, reviewed, created_at, user_id")
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return data;
    },
  });

  const bans = useQuery({
    queryKey: ["chat-bans"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chat_bans")
        .select("id, user_id, banned_until, is_permanent, reason, created_at")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
  });

  const markReviewed = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("chat_reports").update({ reviewed: true }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Marked as reviewed");
      void qc.invalidateQueries({ queryKey: ["chat-reports"] });
    },
  });

  const liftBan = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("chat_bans").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Ban lifted");
      void qc.invalidateQueries({ queryKey: ["chat-bans"] });
    },
  });

  const unreviewed = (reports.data ?? []).filter((r) => !r.reviewed);
  const activeBans = (bans.data ?? []).filter(
    (b) => b.is_permanent || (b.banned_until && new Date(b.banned_until) > new Date()),
  );

  return (
    <div className="space-y-4">
      <div className={card}>
        <div className="flex items-center justify-between">
          <p className="font-display font-black text-ink">⚠️ Flagged Messages</p>
          {unreviewed.length > 0 && (
            <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold text-white">
              {unreviewed.length} new
            </span>
          )}
        </div>
        {unreviewed.length === 0 && (
          <p className="mt-3 text-sm text-ink/40">No unreviewed reports. All clear ✅</p>
        )}
        <div className="mt-3 space-y-2">
          {unreviewed.map((r) => (
            <div key={r.id} className="rounded-2xl bg-brand/8 px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-brand uppercase tracking-wide">
                    {r.violation_type} · severity {r.severity}
                  </p>
                  <p className="mt-1 text-sm text-ink line-clamp-2 break-words">
                    "{r.message_content}"
                  </p>
                  <p className="mt-1 text-xs text-ink/40">{new Date(r.created_at).toLocaleString()}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => markReviewed.mutate(r.id)}
                  className="shrink-0 rounded-xl text-xs"
                >
                  Dismiss
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={card}>
        <p className="font-display font-black text-ink">🚫 Active Restrictions</p>
        {activeBans.length === 0 && (
          <p className="mt-3 text-sm text-ink/40">No active bans or restrictions.</p>
        )}
        <div className="mt-3 space-y-2">
          {activeBans.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between rounded-2xl bg-ink/5 px-4 py-3"
            >
              <div>
                <p className="text-sm font-bold text-ink font-mono">{b.user_id.slice(0, 8)}…</p>
                <p className="text-xs text-ink/50">
                  {b.is_permanent ? "🔴 Permanent ban" : `Until ${new Date(b.banned_until!).toLocaleString()}`}
                </p>
                {b.reason && <p className="text-xs text-ink/40">Reason: {b.reason}</p>}
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => liftBan.mutate(b.id)}
                className="rounded-xl text-xs"
              >
                Lift
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   ANNOUNCEMENTS
───────────────────────────────────────────────────────────────────────── */

export function AnnouncementsAdmin() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [targetExam, setTargetExam] = useState("all");

  const announcements = useQuery({
    queryKey: ["announcements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("announcements")
        .select("id, title, message, target_exam, is_active, created_at")
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      if (!title.trim() || !message.trim()) throw new Error("Title and message required");
      const { error } = await supabase.from("announcements").insert({
        title: title.trim(),
        message: message.trim(),
        target_exam: targetExam,
        is_active: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Announcement pushed!");
      setTitle("");
      setMessage("");
      void qc.invalidateQueries({ queryKey: ["announcements"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const toggleActive = useMutation({
    mutationFn: async ({ id, val }: { id: string; val: boolean }) => {
      const { error } = await supabase.from("announcements").update({ is_active: val }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["announcements"] }),
  });

  return (
    <div className="space-y-4">
      <div className={card}>
        <p className="font-display font-black text-ink">📢 Push Announcement</p>
        <div className="mt-4 space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement title"
            className="w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm text-ink placeholder:text-ink/30 focus:border-brand focus:outline-none"
          />
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Message to users…"
            rows={3}
            className="w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm text-ink placeholder:text-ink/30 focus:border-brand focus:outline-none resize-none"
          />
          <div className="flex flex-wrap gap-2 items-center">
            <label className="text-xs font-bold text-ink/60">Target:</label>
            {["all", "JEE", "NEET", "UPSC", "GATE"].map((exam) => (
              <button
                key={exam}
                onClick={() => setTargetExam(exam)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition-all ${
                  targetExam === exam ? "bg-ink text-cream" : "bg-ink/8 text-ink"
                }`}
              >
                {exam === "all" ? "All users" : exam}
              </button>
            ))}
          </div>
          <Button
            onClick={() => create.mutate()}
            disabled={create.isPending || !title.trim() || !message.trim()}
            className="w-full rounded-2xl"
          >
            {create.isPending ? "Pushing…" : "Push Announcement"}
          </Button>
        </div>
      </div>

      <div className={card}>
        <p className="font-display font-black text-ink text-sm">Recent Announcements</p>
        {(announcements.data ?? []).length === 0 && (
          <p className="mt-3 text-sm text-ink/40">No announcements yet.</p>
        )}
        <div className="mt-3 space-y-2">
          {(announcements.data ?? []).map((a) => (
            <div
              key={a.id}
              className="flex items-start justify-between gap-3 rounded-2xl bg-ink/5 px-4 py-3"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-ink">{a.title}</p>
                <p className="text-xs text-ink/50 mt-0.5 line-clamp-1">{a.message}</p>
                <p className="text-xs text-ink/35">
                  {a.target_exam === "all" ? "All users" : a.target_exam} ·{" "}
                  {new Date(a.created_at).toLocaleDateString()}
                </p>
              </div>
              <Switch
                checked={!!a.is_active}
                onCheckedChange={(v) => toggleActive.mutate({ id: a.id, val: v })}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
