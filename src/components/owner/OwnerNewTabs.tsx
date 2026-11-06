import { useState, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Eye,
  Heart,
  QrCode,
  CreditCard,
  Copy,
  Check,
  Pause,
  Play,
  Trash2,
  Key,
  Clock,
  Users,
  UserCheck,
  UserX,
  Search,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
} from "lucide-react";

const card = "rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60";

/* ─────────────────────────────────────────────────────────────────────────
   FREEMIUM TOGGLE
   Controls whether Materials & SparkPrepEngine pages are gated.
   When OFF → everyone sees everything for free (default state).
───────────────────────────────────────────────────────────────────────── */

export function FreemiumAdmin() {
  const qc = useQueryClient();
  const [previewFree, setPreviewFree] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    setPreviewFree(
      localStorage.getItem("study-spark-owner-preview-free") === "true" ||
      localStorage.getItem("study-spark-force-lock") === "true"
    );
  }, []);

  function togglePreview(val: boolean) {
    setPreviewFree(val);
    if (val) {
      localStorage.setItem("study-spark-owner-preview-free", "true");
      localStorage.setItem("study-spark-force-lock", "true");
      toast.info("Free Tier Student Mode ON: all gates (Materials & SparkPrep) are now locked.");
    } else {
      localStorage.removeItem("study-spark-owner-preview-free");
      localStorage.setItem("study-spark-force-lock", "false");
      toast.info("Normal Owner View restored.");
    }
    void qc.invalidateQueries({ queryKey: ["premium-status"] });
    void qc.invalidateQueries({ queryKey: ["my-premium-status"] });
  }

  async function handleResetToFree() {
    setResetting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        localStorage.removeItem(`study_spark_premium_${user.id}`);
        await supabase
          .from("profiles")
          .update({
            focus_layout: {
              premium_tier: "free",
              premium_expires_at: null,
            },
          } as any)
          .eq("id", user.id);
      }
      localStorage.setItem("study-spark-owner-preview-free", "true");
      localStorage.setItem("study-spark-force-lock", "true");
      setPreviewFree(true);
      void qc.invalidateQueries({ queryKey: ["premium-status"] });
      void qc.invalidateQueries({ queryKey: ["my-premium-status"] });
      toast.success("Account reset to Free Tier! Materials and SparkPrep are now locked.");
    } catch (e) {
      toast.error("Failed to reset: " + (e instanceof Error ? e.message : String(e)));
    } finally {
      setResetting(false);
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
              When <span className="font-bold text-mint">OFF (Free Mode)</span>, all students can
              access all Study Materials and SparkPrep Mock Tests completely free without any
              activation key.
            </p>
            <p className="mt-1 text-sm text-ink/55">
              When <span className="font-bold text-brand">ON</span> — Materials & SparkPrepEngine pages
              are gated. Free users see blurred previews and an activation modal. They must enter a key
              generated by you to unlock access.
            </p>
          </div>
          <Switch
            checked={freemiumOn}
            onCheckedChange={(val) => toggle.mutate(val)}
            disabled={toggle.isPending || config.isLoading}
          />
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-ink/5 p-3 text-xs font-semibold text-ink/65">
          <span className="size-2 rounded-full bg-brand animate-pulse" />
          <span>
            Current Status:{" "}
            <strong className={freemiumOn ? "text-brand" : "text-mint"}>
              {freemiumOn ? "Freemium Active (Keys Enforced)" : "Free Access for Everyone (No Keys Required)"}
            </strong>
          </span>
        </div>
      </div>

      <div className={card}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-display font-black text-ink">👁️ Test as Free User</p>
            <p className="mt-1 text-sm text-ink/55">
              Since you are logged in as Owner, you normally bypass all gates. Toggle this switch to
              simulate what a non-paying student sees right now.
            </p>
          </div>
          <Switch checked={previewFree} onCheckedChange={togglePreview} />
        </div>

        <div className="mt-4 pt-4 border-t border-ink/5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-ink">Reset My Account Status</p>
            <p className="text-[11px] text-ink/50">
              Wipes any active VIP test keys from this device and sets profile tier back to free student.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={resetting}
            onClick={handleResetToFree}
            className="rounded-xl font-bold text-xs"
          >
            {resetting ? "Resetting..." : "Reset to Free Tier"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   DONATIONS & STUDENT SUPPORT ADMIN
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
  const [supportEmail, setSupportEmail] = useState("studysparkx@yahoo.com");

  useEffect(() => {
    if (config.data) {
      setEnabled(raw["enabled"] !== false);
      const m = raw["primaryMethod"];
      if (m === "upi" || m === "link" || m === "qr" || m === "both") {
        setMethod(m);
      }
      setUpiId(typeof raw["upiId"] === "string" ? raw["upiId"] : "");
      setUpiName(typeof raw["upiName"] === "string" && raw["upiName"] ? raw["upiName"] : "Study Spark");
      setPaymentLink(typeof raw["paymentLink"] === "string" ? raw["paymentLink"] : "");
      setQrUrl(typeof raw["qrUrl"] === "string" ? raw["qrUrl"] : "");
      setMessage(typeof raw["message"] === "string" ? raw["message"] : "");
      if (Array.isArray(raw["suggestedAmounts"])) {
        setAmounts((raw["suggestedAmounts"] as number[]).join(", "));
      }
      setSupportEmail(
        typeof raw["supportEmail"] === "string" && raw["supportEmail"]
          ? raw["supportEmail"]
          : "studysparkx@yahoo.com",
      );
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
        supportEmail: supportEmail.trim() || "studysparkx@yahoo.com",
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
              Choose how students can donate or support Study Spark. Replaces external bot links with
              your direct chosen payment methods.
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
              <p className="mt-1 text-[11px] text-ink/40">
                Students will contact this address for payment confirmation, receipts, and support tickets.
              </p>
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
   ACTIVATION KEYS MANAGER (STORED IN APP_CONFIG + POSTGRES TABLE SYNC)
   - Unlimited Custom Shelf Life (Owner chooses ANY number of days or lifetime)
   - Usage limits (Single-use, multi-use, or unlimited)
   - Individual Pause / Resume controls per key
   - Global Freeze Switch to halt all activations site-wide
───────────────────────────────────────────────────────────────────────── */

export interface StoredActivationKey {
  id: string;
  key_hash: string;
  display_prefix: string;
  note: string | null;
  expires_days: number;
  is_used: boolean;
  is_paused: boolean;
  max_uses: number; // 1 = single use, >1 = limited, 0 = unlimited
  use_count: number;
  used_by: string[];
  used_at: string | null;
  created_at: string;
}

function generateKey(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const group = () =>
    Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `SPKX-${group()}-${group()}-${group()}-${group()}`;
}

export function KeysAdmin() {
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const [expireDays, setExpireDays] = useState<number>(365);
  const [customDays, setCustomDays] = useState<string>("");
  const [useMode, setUseMode] = useState<"single" | "limited" | "unlimited">("single");
  const [customMaxUses, setCustomMaxUses] = useState<string>("5");
  const [generated, setGenerated] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "paused" | "used">("all");

  // Fetch keys from app_config (guaranteed to exist across Supabase environments)
  const keysQuery = useQuery({
    queryKey: ["app-config-activation-keys"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("key,value")
        .in("key", ["system_activation_keys", "keys_global_paused"]);
      if (error) throw error;
      const map = Object.fromEntries(data.map((r) => [r.key, r.value]));
      const list = (Array.isArray(map["system_activation_keys"]) ? map["system_activation_keys"] : []) as StoredActivationKey[];
      const globalPaused = map["keys_global_paused"] === true;
      return { list, globalPaused };
    },
  });

  const keysList = keysQuery.data?.list ?? [];
  const globalPaused = keysQuery.data?.globalPaused ?? false;

  // Fetch all student profiles to discover verified key redemptions
  const profilesQuery = useQuery({
    queryKey: ["owner-all-profiles-keys"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, avatar_url, focus_layout, created_at");
      if (error) throw error;
      return (data ?? []) as Array<{
        id: string;
        display_name: string | null;
        avatar_url: string | null;
        created_at: string;
        focus_layout: Record<string, unknown> | null;
      }>;
    },
    staleTime: 5000,
  });

  const { studentsByKeyId, studentsByKeyHash, totalUniqueStudents } = useMemo(() => {
    const byId = new Map<string, Array<{ id: string; display_name: string; avatar_url: string | null; redeemed_at?: string }>>();
    const byHash = new Map<string, Array<{ id: string; display_name: string; avatar_url: string | null; redeemed_at?: string }>>();
    const uniqueIds = new Set<string>();

    const allProfiles = profilesQuery.data ?? [];

    for (const p of allProfiles) {
      const fl = (p.focus_layout && typeof p.focus_layout === "object" ? p.focus_layout : {}) as Record<string, unknown>;
      const kId = (fl.premium_key_id as string) || null;
      const kHash = (fl.premium_key_hash as string) || null;
      const tier = (fl.premium_tier as string) || null;
      const redeemedAt = (fl.premium_redeemed_at as string) || (fl.premium_activated_at as string) || p.created_at;

      if (tier === "premium" && (kId || kHash)) {
        uniqueIds.add(p.id);
        const info = {
          id: p.id,
          display_name: p.display_name || "Student (" + p.id.slice(0, 6) + ")",
          avatar_url: p.avatar_url,
          redeemed_at: redeemedAt,
        };
        if (kId) {
          const arr = byId.get(kId) || [];
          byId.set(kId, [...arr, info]);
        }
        if (kHash) {
          const arr = byHash.get(kHash) || [];
          byHash.set(kHash, [...arr, info]);
        }
      }
    }
    return { studentsByKeyId: byId, studentsByKeyHash: byHash, totalUniqueStudents: uniqueIds.size };
  }, [profilesQuery.data]);

  function getRedeemedStudentsForKey(k: StoredActivationKey) {
    const list1 = studentsByKeyId.get(k.id) || [];
    const list2 = studentsByKeyHash.get(k.key_hash) || [];
    const map = new Map<string, { id: string; display_name: string; avatar_url: string | null; redeemed_at?: string }>();

    [...list1, ...list2].forEach((s) => map.set(s.id, s));

    if (Array.isArray(k.used_by)) {
      k.used_by.forEach((uid) => {
        if (!map.has(uid)) {
          const prof = profilesQuery.data?.find((p) => p.id === uid);
          map.set(uid, {
            id: uid,
            display_name: prof?.display_name || "Student (" + uid.slice(0, 6) + ")",
            avatar_url: prof?.avatar_url || null,
            redeemed_at: k.used_at || undefined,
          });
        }
      });
    }

    return Array.from(map.values());
  }

  // Revoke a student's redeemed access
  const revokeStudent = useMutation({
    mutationFn: async ({ studentId, keyId }: { studentId: string; keyId: string }) => {
      // 1. Reset student's profile focus_layout
      const { data: prof } = await supabase.from("profiles").select("focus_layout").eq("id", studentId).maybeSingle();
      const fl = (prof?.focus_layout && typeof prof.focus_layout === "object" ? prof.focus_layout : {}) as Record<string, unknown>;
      delete fl["premium_tier"];
      delete fl["premium_key_id"];
      delete fl["premium_key_hash"];
      delete fl["premium_expires_at"];
      fl["premium_tier"] = "free";

      await supabase.from("profiles").update({ focus_layout: fl } as any).eq("id", studentId);

      // 2. Remove student from key in system_activation_keys
      const updatedKeys = keysList.map((k) => {
        if (k.id === keyId) {
          const newUsedBy = (k.used_by || []).filter((uid) => uid !== studentId);
          return {
            ...k,
            used_by: newUsedBy,
            use_count: Math.max(0, newUsedBy.length),
            is_used: k.max_uses > 0 && newUsedBy.length >= k.max_uses,
          };
        }
        return k;
      });

      await supabase.from("app_config").upsert({
        key: "system_activation_keys",
        value: updatedKeys,
        updated_at: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      toast.success("Student access revoked.");
      void qc.invalidateQueries({ queryKey: ["app-config-activation-keys"] });
      void qc.invalidateQueries({ queryKey: ["owner-all-profiles-keys"] });
      void qc.invalidateQueries({ queryKey: ["premium-status"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to revoke student"),
  });

  // Sync Redemptions Mutation: Syncs discovered profile redemptions into app_config
  const syncRedemptions = useMutation({
    mutationFn: async () => {
      let changed = false;
      const updatedKeys = keysList.map((k) => {
        const students = getRedeemedStudentsForKey(k);
        const studentIds = students.map((s) => s.id);
        const mergedUsedBy = Array.from(new Set([...(k.used_by || []), ...studentIds]));
        const newCount = Math.max(k.use_count || 0, mergedUsedBy.length);
        const isUsed = k.max_uses > 0 && newCount >= k.max_uses;

        if (newCount !== (k.use_count || 0) || mergedUsedBy.length !== (k.used_by?.length || 0)) {
          changed = true;
          return {
            ...k,
            used_by: mergedUsedBy,
            use_count: newCount,
            is_used: isUsed,
            used_at: k.used_at || new Date().toISOString(),
          };
        }
        return k;
      });

      if (changed) {
        await supabase.from("app_config").upsert({
          key: "system_activation_keys",
          value: updatedKeys,
          updated_at: new Date().toISOString(),
        });
      }
      return changed;
    },
    onSuccess: (changed) => {
      if (changed) {
        toast.success("Key redemption counts synchronized!");
        void qc.invalidateQueries({ queryKey: ["app-config-activation-keys"] });
      } else {
        toast.info("All key redemptions are already up-to-date.");
      }
    },
  });

  // Auto-sync redemptions when owner loads keys page
  useEffect(() => {
    if (keysList.length > 0 && profilesQuery.data && profilesQuery.data.length > 0) {
      const needsSync = keysList.some((k) => {
        const students = getRedeemedStudentsForKey(k);
        return students.length > (k.use_count || 0);
      });
      if (needsSync && !syncRedemptions.isPending) {
        syncRedemptions.mutate();
      }
    }
  }, [keysList, profilesQuery.data]);

  // Toggle global pause on all keys
  const toggleGlobalPause = useMutation({
    mutationFn: async (newVal: boolean) => {
      const { error } = await supabase.from("app_config").upsert({
        key: "keys_global_paused",
        value: newVal,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: (_, newVal) => {
      toast.success(newVal ? "All key activations paused." : "Key activations resumed.");
      void qc.invalidateQueries({ queryKey: ["app-config-activation-keys"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to toggle pause"),
  });

  // Create key mutation
  const createKey = useMutation({
    mutationFn: async ({
      key,
      note,
      days,
      maxUses,
    }: {
      key: string;
      note: string;
      days: number;
      maxUses: number;
    }) => {
      const encoder = new TextEncoder();
      const data = encoder.encode(key);
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

      const newKeyObj: StoredActivationKey = {
        id: "key-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
        key_hash: hashHex,
        display_prefix: key.slice(0, 9) + "…",
        note: note.trim() || null,
        expires_days: days,
        is_used: false,
        is_paused: false,
        max_uses: maxUses,
        use_count: 0,
        used_by: [],
        used_at: null,
        created_at: new Date().toISOString(),
      };

      const updated = [newKeyObj, ...keysList];

      // Save to app_config
      const { error: appConfigErr } = await supabase.from("app_config").upsert({
        key: "system_activation_keys",
        value: updated,
        updated_at: new Date().toISOString(),
      });
      if (appConfigErr) throw appConfigErr;

      // Also attempt writing to activation_keys table if it exists (dual write)
      try {
        await supabase.from("activation_keys").insert({
          key_hash: hashHex,
          display_prefix: key.slice(0, 9) + "…",
          note: note.trim() || null,
          expires_days: days,
        });
      } catch {
        // Table might not exist yet; safe to ignore
      }

      return key;
    },
    onSuccess: (key) => {
      setGenerated((prev) => [key, ...prev]);
      toast.success("Key created! Copy it now — it won't be shown again.");
      setNote("");
      void qc.invalidateQueries({ queryKey: ["app-config-activation-keys"] });
      void qc.invalidateQueries({ queryKey: ["activation-keys"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to create key"),
  });

  // Toggle individual key pause
  const togglePauseKey = useMutation({
    mutationFn: async ({ id, paused }: { id: string; paused: boolean }) => {
      const updated = keysList.map((k) => (k.id === id ? { ...k, is_paused: paused } : k));
      const { error } = await supabase.from("app_config").upsert({
        key: "system_activation_keys",
        value: updated,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: (_, { paused }) => {
      toast.success(paused ? "Key paused. Students cannot use this key." : "Key resumed.");
      void qc.invalidateQueries({ queryKey: ["app-config-activation-keys"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to update key"),
  });

  // Delete / Revoke key
  const deleteKey = useMutation({
    mutationFn: async (id: string) => {
      const updated = keysList.filter((k) => k.id !== id);
      const { error } = await supabase.from("app_config").upsert({
        key: "system_activation_keys",
        value: updated,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Key revoked and deleted.");
      void qc.invalidateQueries({ queryKey: ["app-config-activation-keys"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to delete key"),
  });

  // Calculate effective validity days
  const effectiveDays =
    customDays.trim() !== "" && !isNaN(Number(customDays)) && Number(customDays) > 0
      ? Math.round(Number(customDays))
      : expireDays;

  // Calculate effective max uses
  const effectiveMaxUses =
    useMode === "single"
      ? 1
      : useMode === "unlimited"
      ? 0
      : Math.max(2, parseInt(customMaxUses, 10) || 5);

  async function handleGenerate(count: number = 1) {
    for (let i = 0; i < count; i++) {
      const key = generateKey();
      await createKey.mutateAsync({
        key,
        note: count > 1 ? `${note.trim()} [Batch ${i + 1}/${count}]` : note,
        days: effectiveDays,
        maxUses: effectiveMaxUses,
      });
    }
  }

  async function copyKey(key: string) {
    await navigator.clipboard.writeText(key);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  const totalKeys = keysList.length;
  const activeKeys = keysList.filter((k) => !k.is_paused && !k.is_used).length;
  const pausedKeys = keysList.filter((k) => !!k.is_paused).length;
  const totalRedemptions = keysList.reduce((acc, k) => {
    const students = getRedeemedStudentsForKey(k);
    return acc + Math.max(k.use_count || 0, (k.used_by || []).length, students.length);
  }, 0);

  // Filtering
  const filteredKeys = keysList.filter((k) => {
    const students = getRedeemedStudentsForKey(k);
    const realCount = Math.max(k.use_count || 0, (k.used_by || []).length, students.length);
    const isRedeemed = k.is_used || (k.max_uses > 0 && realCount >= k.max_uses) || realCount > 0;

    if (search.trim()) {
      const term = search.toLowerCase();
      const matchPrefix = k.display_prefix.toLowerCase().includes(term);
      const matchNote = k.note ? k.note.toLowerCase().includes(term) : false;
      const matchStudent = students.some(
        (s) => s.display_name.toLowerCase().includes(term) || s.id.toLowerCase().includes(term),
      );
      if (!matchPrefix && !matchNote && !matchStudent) return false;
    }
    if (filter === "active") return !k.is_paused && !isRedeemed;
    if (filter === "paused") return !!k.is_paused;
    if (filter === "used") return isRedeemed;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Ash Founding VIP Portal Quick Link */}
      <div className="rounded-3xl border-2 border-amber-500/40 bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-amber-500/5 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-600 font-black text-lg">
            👑
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-ink">Ash #001 VIP Special Portal</span>
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-black text-amber-600 uppercase">
                Route: /ash
              </span>
            </div>
            <p className="text-xs text-ink/60 mt-0.5">
              Dedicated portal for founding VIP member Ash (₹500 → ₹19 with promo FIRSTONE, UPI QR & 7-day key).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="/ash"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs px-4 py-2 shadow-sm transition-all"
          >
            Open /ash Portal <ExternalLink className="size-3.5" />
          </a>
        </div>
      </div>

      {/* Global Freeze Alert / Toggle */}
      <div className={card}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <p className="font-display font-black text-ink">🔑 Key Activation Engine</p>
              {globalPaused && (
                <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[11px] font-black text-brand uppercase">
                  All Keys Frozen
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-ink/55">
              Generate single-use or multi-use activation codes for students. You can choose any custom
              shelf life, pause keys at any time, or freeze activations site-wide.
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs font-bold text-ink/60 block mb-1">Pause All</span>
            <Switch
              checked={globalPaused}
              onCheckedChange={(v) => toggleGlobalPause.mutate(v)}
              disabled={toggleGlobalPause.isPending}
            />
          </div>
        </div>
      </div>

      {/* Real-time Metrics Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-card p-4 ring-1 ring-border/60 shadow-sm space-y-1">
          <p className="text-[11px] font-black text-ink/50 uppercase tracking-wider">Total Keys</p>
          <p className="text-2xl font-black text-ink">{totalKeys}</p>
          <p className="text-[10px] text-ink/40">Generated in system</p>
        </div>
        <div className="rounded-2xl bg-card p-4 ring-1 ring-border/60 shadow-sm space-y-1">
          <p className="text-[11px] font-black text-mint uppercase tracking-wider">Active Keys</p>
          <p className="text-2xl font-black text-mint">{activeKeys}</p>
          <p className="text-[10px] text-ink/40">Ready to redeem</p>
        </div>
        <div className="rounded-2xl bg-card p-4 ring-1 ring-border/60 shadow-sm space-y-1">
          <p className="text-[11px] font-black text-brand uppercase tracking-wider">Paused Keys</p>
          <p className="text-2xl font-black text-brand">{pausedKeys}</p>
          <p className="text-[10px] text-ink/40">Usage blocked</p>
        </div>
        <div className="rounded-2xl bg-card p-4 ring-1 ring-border/60 shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-black text-accent uppercase tracking-wider">Redeemed</p>
            <button
              type="button"
              onClick={() => syncRedemptions.mutate()}
              disabled={syncRedemptions.isPending}
              title="Sync key redemption counts"
              className="text-ink/40 hover:text-brand transition"
            >
              <RefreshCw className={`size-3 ${syncRedemptions.isPending ? "animate-spin" : ""}`} />
            </button>
          </div>
          <p className="text-2xl font-black text-ink">{totalRedemptions}</p>
          <p className="text-[10px] text-ink/40">
            {totalUniqueStudents} verified student{totalUniqueStudents === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {/* Generator Card */}
      <div className={card}>
        <p className="font-display font-black text-ink text-sm">✨ Generate New Activation Key</p>

        <div className="mt-4 space-y-4">
          {/* Note / Label */}
          <div>
            <label className="text-xs font-bold text-ink/70">Note / Student Label (Optional)</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. 'Scholarship recipient', 'Batch 2026', 'Given to Aryan'"
              className="mt-1 w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm text-ink placeholder:text-ink/30 focus:border-brand focus:outline-none font-semibold"
            />
          </div>

          {/* Shelf Life / Validity */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-ink/70 flex items-center gap-1.5">
                <Clock className="size-3.5 text-brand" />
                Shelf Life / Validity Duration
              </label>
              <span className="text-xs font-black text-brand">
                {effectiveDays >= 9999 ? "Lifetime Access" : `${effectiveDays} Days`}
              </span>
            </div>

            {/* Presets */}
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                { label: "7 Days", d: 7 },
                { label: "30 Days", d: 30 },
                { label: "60 Days", d: 60 },
                { label: "90 Days", d: 90 },
                { label: "180 Days", d: 180 },
                { label: "365 Days (1 Yr)", d: 365 },
                { label: "Lifetime", d: 9999 },
              ].map((p) => (
                <button
                  key={p.d}
                  type="button"
                  onClick={() => {
                    setExpireDays(p.d);
                    setCustomDays("");
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                    expireDays === p.d && customDays === ""
                      ? "bg-brand text-white shadow-sm"
                      : "bg-ink/5 text-ink hover:bg-ink/10"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Custom Days Input */}
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs font-semibold text-ink/60 whitespace-nowrap">Or Custom:</span>
              <input
                type="number"
                min="1"
                max="99999"
                value={customDays}
                onChange={(e) => setCustomDays(e.target.value)}
                placeholder="Enter any days (e.g. 14, 45, 500, 730)"
                className="w-full max-w-[260px] rounded-xl border border-ink/10 bg-ink/5 px-3 py-1.5 text-xs font-bold outline-none focus:border-brand"
              />
              <span className="text-xs font-bold text-ink/40">days</span>
            </div>
          </div>

          {/* Usage Limit Mode */}
          <div>
            <label className="text-xs font-bold text-ink/70 flex items-center gap-1.5">
              <Users className="size-3.5 text-brand" />
              Redemption Limit (How many students can use it?)
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[
                { id: "single", label: "Single Use (1 Student)" },
                { id: "limited", label: "Multi-Use Limit" },
                { id: "unlimited", label: "Unlimited Redemptions" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setUseMode(m.id as "single" | "limited" | "unlimited")}
                  className={`rounded-2xl p-2.5 text-xs font-bold transition-all ${
                    useMode === m.id
                      ? "bg-brand text-white shadow-sm"
                      : "bg-ink/5 text-ink hover:bg-ink/10"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {useMode === "limited" && (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs font-semibold text-ink/60">Limit to:</span>
                <input
                  type="number"
                  min="2"
                  max="1000"
                  value={customMaxUses}
                  onChange={(e) => setCustomMaxUses(e.target.value)}
                  placeholder="5"
                  className="w-24 rounded-xl border border-ink/10 bg-ink/5 px-3 py-1.5 text-xs font-bold outline-none focus:border-brand"
                />
                <span className="text-xs text-ink/40">students maximum</span>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 pt-2">
            <Button
              onClick={() => handleGenerate(1)}
              disabled={createKey.isPending}
              className="flex-1 rounded-2xl py-6 font-display font-black text-sm"
            >
              {createKey.isPending ? "Generating..." : "Generate 1 Key"}
            </Button>
            <Button
              onClick={() => handleGenerate(5)}
              disabled={createKey.isPending}
              variant="outline"
              className="rounded-2xl py-6 font-display font-bold text-xs"
              title="Generate a batch of 5 keys"
            >
              Batch (5 Keys)
            </Button>
          </div>
        </div>

        {/* Newly Generated Keys display */}
        {generated.length > 0 && (
          <div className="mt-5 rounded-2xl bg-brand/10 p-4 border border-brand/20 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black text-brand flex items-center gap-1.5">
                <Key className="size-3.5" />
                ⚠️ Copy these keys now — plain codes cannot be retrieved later:
              </p>
              <button
                type="button"
                onClick={() => setGenerated([])}
                className="text-[11px] font-bold text-ink/40 hover:text-ink"
              >
                Clear
              </button>
            </div>
            {generated.map((k) => (
              <div
                key={k}
                className="flex items-center justify-between rounded-xl bg-white/80 p-2.5 shadow-sm"
              >
                <code className="font-mono text-sm font-black text-ink">{k}</code>
                <button
                  type="button"
                  onClick={() => copyKey(k)}
                  className="ml-3 inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-xs font-black text-white shrink-0 hover:bg-brand/90"
                >
                  {copied === k ? (
                    <>
                      <Check className="size-3" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="size-3" /> Copy
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Keys List & Management */}
      <div className={card}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-display font-black text-ink text-sm">Active & Past Keys ({keysList.length})</p>
            <p className="text-xs text-ink/45">Pause or unpause individual keys to control usage.</p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: "All" },
              { id: "active", label: "Active" },
              { id: "paused", label: "Paused" },
              { id: "used", label: "Redeemed" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id as typeof filter)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                  filter === f.id
                    ? "bg-ink text-white"
                    : "bg-ink/5 text-ink/65 hover:bg-ink/10"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="mt-3 relative">
          <Search className="absolute left-3 top-2.5 size-3.5 text-ink/30" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search keys by label or prefix…"
            className="w-full rounded-xl border border-ink/10 bg-ink/5 pl-9 pr-4 py-2 text-xs font-semibold outline-none focus:border-brand"
          />
        </div>

        {keysQuery.isLoading && <p className="mt-4 text-xs text-ink/40">Loading keys…</p>}

        {filteredKeys.length === 0 && !keysQuery.isLoading && (
          <p className="mt-4 text-xs text-ink/40">No keys match your search or filter.</p>
        )}

        <div className="mt-4 space-y-2">
          {filteredKeys.map((k) => {
            const redeemedStudents = getRedeemedStudentsForKey(k);
            const realCount = Math.max(k.use_count || 0, (k.used_by || []).length, redeemedStudents.length);
            const isRedeemed = k.is_used || (k.max_uses > 0 && realCount >= k.max_uses) || realCount > 0;
            const isPaused = !!k.is_paused;

            return (
              <div
                key={k.id}
                className={`rounded-2xl p-4 transition border ${
                  isPaused
                    ? "bg-brand/5 border-brand/20 opacity-85"
                    : isRedeemed
                    ? "bg-mint/5 border-mint/25 shadow-sm"
                    : "bg-white border-ink/10 shadow-sm"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-black text-ink">{k.display_prefix}</span>
                      {/* Status Pill */}
                      {isPaused ? (
                        <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-black text-brand flex items-center gap-1">
                          <Pause className="size-2.5" /> PAUSED
                        </span>
                      ) : isRedeemed ? (
                        <span className="rounded-full bg-mint/20 px-2 py-0.5 text-[10px] font-black text-mint flex items-center gap-1">
                          <Check className="size-2.5" /> REDEEMED
                        </span>
                      ) : (
                        <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] font-black text-ink/60">
                          ACTIVE
                        </span>
                      )}

                      {/* Uses counter */}
                      <span className="text-[11px] font-extrabold text-ink/75">
                        {k.max_uses === 0
                          ? `${realCount} uses (Unlimited)`
                          : `${realCount} / ${k.max_uses} used`}
                      </span>
                    </div>

                    {k.note && <p className="mt-0.5 text-xs text-ink/75 font-semibold">{k.note}</p>}

                    <div className="mt-1 flex items-center gap-2 text-[11px] text-ink/40 flex-wrap">
                      <span>
                        Validity: {k.expires_days >= 9999 ? "Lifetime" : `${k.expires_days} days`}
                      </span>
                      <span>·</span>
                      <span>Created: {new Date(k.created_at).toLocaleDateString()}</span>
                      {k.used_at && (
                        <>
                          <span>·</span>
                          <span>Last used: {new Date(k.used_at).toLocaleDateString()}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {/* Pause / Resume Button */}
                    <Button
                      size="sm"
                      variant={isPaused ? "default" : "outline"}
                      onClick={() => togglePauseKey.mutate({ id: k.id, paused: !isPaused })}
                      disabled={togglePauseKey.isPending}
                      className={`rounded-xl text-xs font-bold ${
                        isPaused ? "bg-brand text-white hover:bg-brand/90" : "text-ink/80"
                      }`}
                    >
                      {isPaused ? (
                        <>
                          <Play className="size-3 mr-1" /> Resume
                        </>
                      ) : (
                        <>
                          <Pause className="size-3 mr-1" /> Pause
                        </>
                      )}
                    </Button>

                    {/* Delete / Revoke */}
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm("Revoke and delete this key permanently?")) {
                          deleteKey.mutate(k.id);
                        }
                      }}
                      disabled={deleteKey.isPending}
                      className="p-2 text-ink/35 hover:text-brand rounded-xl hover:bg-ink/5 transition"
                      title="Delete Key"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                {/* Redeemed Students List */}
                {redeemedStudents.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-ink/10 space-y-2">
                    <p className="text-[11px] font-black uppercase text-mint flex items-center gap-1.5">
                      <UserCheck className="size-3.5 text-mint" />
                      Redeemed by {redeemedStudents.length} student{redeemedStudents.length === 1 ? "" : "s"}:
                    </p>
                    <div className="space-y-1.5">
                      {redeemedStudents.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between rounded-xl bg-ink/5 px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="size-6 rounded-full bg-brand/10 text-brand font-black grid place-items-center text-[10px] shrink-0">
                              {s.display_name.slice(0, 1).toUpperCase()}
                            </span>
                            <span className="font-bold text-ink truncate">{s.display_name}</span>
                            <span className="text-[10px] text-ink/40 font-mono shrink-0">
                              (ID: {s.id.slice(0, 8)})
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] text-ink/45">
                              {s.redeemed_at ? new Date(s.redeemed_at).toLocaleDateString() : "Active"}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Revoke premium access for ${s.display_name}?`)) {
                                  revokeStudent.mutate({ studentId: s.id, keyId: k.id });
                                }
                              }}
                              disabled={revokeStudent.isPending}
                              className="text-[10px] font-bold text-destructive hover:underline ml-1"
                            >
                              Revoke
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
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
