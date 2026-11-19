import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Download, Trash2, EyeOff, ShieldCheck, UserCheck, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { deleteMyAccount } from "@/lib/account.functions";
import { useLang } from "@/lib/i18n";
import { useUser } from "@/lib/auth";
import { getStealthCodename } from "@/lib/privacy-identities";
import { IncognitoAvatarIcon } from "@/components/avatar/IncognitoAvatarIcon";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";

export function PrivacySettings({ userId }: { userId?: string | undefined }) {
  const { lang, setLang, t } = useLang();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { user } = useUser();
  const deleteAccount = useServerFn(deleteMyAccount);

  const effectiveUserId = userId || user?.id;
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");

  const stealthCodename = getStealthCodename(effectiveUserId);

  const q = useQuery({
    queryKey: ["privacy", effectiveUserId],
    enabled: Boolean(effectiveUserId),
    queryFn: async () => {
      if (!effectiveUserId) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("is_private, hide_from_focus_room")
        .eq("id", effectiveUserId)
        .maybeSingle();
      if (error) throw error;
      return data ?? { is_private: false, hide_from_focus_room: false };
    },
  });

  const save = useMutation({
    mutationFn: async (patch: { is_private?: boolean; hide_from_focus_room?: boolean }) => {
      if (!effectiveUserId) throw new Error("Not authenticated");
      try {
        await supabase.rpc("ensure_profile");
      } catch {}
      const { error } = await supabase.from("profiles").update(patch).eq("id", effectiveUserId);
      if (error) throw error;
      return patch;
    },
    onSuccess: (patch) => {
      void qc.invalidateQueries({ queryKey: ["privacy", effectiveUserId] });
      void qc.invalidateQueries({ queryKey: ["profile"] });
      void qc.invalidateQueries({ queryKey: ["public-profiles"] });
      void qc.invalidateQueries({ queryKey: ["my-live-profile"] });
      if (patch.is_private !== undefined) {
        toast.success(
          patch.is_private
            ? `Stealth Mode activated: Other learners will see you as "${stealthCodename}" with an incognito avatar.`
            : "Public profile active: Your real username and photo are visible to others."
        );
      } else {
        toast.success("Privacy preferences updated");
      }
    },
    onError: () => toast.error("Could not save privacy settings"),
  });

  const download = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("export_my_data");
      if (error) throw error;
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `study-spark-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    onError: () => toast.error("Could not export your data"),
  });

  const remove = useMutation({
    mutationFn: async () => {
      await deleteAccount({ data: { confirmation: "DELETE" } });
      await qc.cancelQueries();
      qc.clear();
      if (effectiveUserId) {
        for (const key of Object.keys(localStorage)) {
          if (key.includes(effectiveUserId)) localStorage.removeItem(key);
        }
      }
      await supabase.auth.signOut();
      await navigate({ to: "/auth", replace: true });
    },
    onError: (e) => toast.error(e.message),
  });

  const isPrivate = q.data?.is_private ?? false;
  const hideFocus = q.data?.hide_from_focus_room ?? false;

  return (
    <div className="mt-4 space-y-6 border-t border-border pt-4">
      {/* Language Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-card p-4">
        <div>
          <h3 className="font-display text-sm font-bold">{t("language")}</h3>
          <p className="text-xs text-muted-foreground">Select your interface display language</p>
        </div>
        <div className="flex gap-1" role="group" aria-label="Language">
          <Button size="sm" variant={lang === "en" ? "default" : "outline"} onClick={() => setLang("en")}>
            English
          </Button>
          <Button size="sm" variant={lang === "hi" ? "default" : "outline"} onClick={() => setLang("hi")}>
            हिन्दी
          </Button>
        </div>
      </div>

      {/* Stealth & Incognito Identity Card */}
      <div className="rounded-3xl border border-border/80 bg-card p-5 space-y-4 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-2xl bg-brand/10 text-brand">
              <EyeOff className="size-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-extrabold flex items-center gap-2">
                Stealth & Incognito Mode
                {isPrivate && (
                  <span className="rounded-full bg-brand/15 px-2.5 py-0.5 text-[10px] font-black text-brand tracking-wide uppercase">
                    Active
                  </span>
                )}
              </h3>
              <p className="text-xs text-muted-foreground">
                Conceal your real identity on public leaderboards and global rankings.
              </p>
            </div>
          </div>
          <Switch
            id="private-profile"
            checked={isPrivate}
            disabled={q.isLoading || save.isPending}
            onCheckedChange={(value) => save.mutate({ is_private: value })}
            aria-label="Toggle Stealth Mode"
          />
        </div>

        {/* Live Identity Preview */}
        <div className="rounded-2xl border border-dashed border-border/80 bg-cream/40 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="relative grid size-10 place-items-center rounded-full bg-brand text-cream shadow-xs">
              <IncognitoAvatarIcon className="size-6 text-cream" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <Sparkles className="size-3 text-accent" /> Your Public Stealth Codename
              </p>
              <p className="font-display text-sm font-extrabold text-ink">
                {stealthCodename}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-muted-foreground hidden sm:inline">
            {isPrivate ? "Visible to others" : "Preview only"}
          </span>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          {isPrivate ? (
            <span className="text-brand font-semibold flex items-center gap-1.5">
              <ShieldCheck className="size-4 shrink-0" />
              Stealth active: Strangers only see your cool Incognito Logo and codename ({stealthCodename}). Only members in circles you join can view your real name.
            </span>
          ) : (
            <span className="flex items-center gap-1.5">
              <UserCheck className="size-4 shrink-0 text-muted-foreground" />
              Standard mode: Your display name and profile picture appear on public leaderboards.
            </span>
          )}
        </p>
      </div>

      {/* Focus Room Privacy */}
      <div className="rounded-3xl border border-border/80 bg-card p-5 space-y-2 shadow-xs">
        <div className="flex items-center justify-between gap-4">
          <div>
            <label htmlFor="hide-focus" className="font-display text-sm font-extrabold cursor-pointer">
              {t("hideFocus")}
            </label>
            <p className="text-xs text-muted-foreground">
              Don&apos;t broadcast live study presence to other students in the shared Focus Room.
            </p>
          </div>
          <Switch
            id="hide-focus"
            checked={hideFocus}
            disabled={q.isLoading || save.isPending}
            onCheckedChange={(value) => save.mutate({ hide_from_focus_room: value })}
          />
        </div>
      </div>

      {q.isError && (
        <p role="alert" className="text-sm text-destructive font-medium">
          Could not load privacy settings. Please check your network connection.
        </p>
      )}

      {/* Account Data & Danger Zone */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="outline"
          size="sm"
          disabled={download.isPending}
          onClick={() => download.mutate()}
          className="rounded-2xl gap-2 font-bold"
        >
          <Download className="size-4" />
          {t("download")}
        </Button>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => setOpen(true)}
          className="rounded-2xl gap-2 font-bold"
        >
          <Trash2 className="size-4" />
          {t("deleteAccount")}
        </Button>
      </div>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteAccount")}?</AlertDialogTitle>
            <AlertDialogDescription>
              Your account, photos, sessions, and private data will be permanently removed. Community posts and comments remain under [Deleted user]. Type DELETE to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            aria-label="Type DELETE to confirm"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            autoComplete="off"
            placeholder="Type DELETE"
          />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>{t("cancel")}</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={confirmation !== "DELETE" || remove.isPending}
              onClick={() => remove.mutate()}
            >
              {remove.isPending ? "Deleting…" : t("deleteAccount")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
