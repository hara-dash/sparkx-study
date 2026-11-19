// @ts-nocheck -- pending schema/type alignment after external update
import { useState } from "react";
import { toast } from "sonner";
import {
  Calendar,
  CheckCircle2,
  ListTodo,
  Lock,
  RefreshCw,
  Unlink,
  Settings2,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useIsAdmin } from "@/lib/auth";
import { useConfigKey } from "@/lib/app-config";
import { useSaveConfig } from "@/lib/save-config";
import {
  getStoredGoogleSync,
  connectGoogleServices,
  disconnectGoogleSync,
  type GoogleSyncTokens,
} from "@/lib/google-sync";
import { useScheduleUserSettings } from "@/lib/study-schedule";

interface GoogleSyncModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenAiPlanner?: () => void;
}

export function GoogleSyncModal({
  open,
  onOpenChange,
  onOpenAiPlanner,
}: GoogleSyncModalProps) {
  const isAdmin = useIsAdmin();
  const globalClientId = useConfigKey<string>("google_client_id", "");
  const saveConfig = useSaveConfig();
  const { settings, update: updateSettings } = useScheduleUserSettings();

  const [syncState, setSyncState] = useState<GoogleSyncTokens>(() => getStoredGoogleSync());
  const [busy, setBusy] = useState(false);
  const [customClientId, setCustomClientId] = useState(globalClientId);
  const [showAdminConfig, setShowAdminConfig] = useState(false);

  const effectiveClientId =
    globalClientId ||
    (typeof window !== "undefined"
      ? localStorage.getItem("spark_google_client_id") || ""
      : "");

  const handleConnect = async () => {
    if (!effectiveClientId) {
      if (isAdmin) {
        setShowAdminConfig(true);
        toast.info("Please enter your Google OAuth Client ID below.");
      } else {
        toast.info("Google sync is currently being activated by the administrator.");
      }
      return;
    }

    setBusy(true);
    try {
      await connectGoogleServices(effectiveClientId);
      setSyncState(getStoredGoogleSync());
      toast.success("Connected to Google Calendar & Tasks!");
      onOpenChange(false);
    } catch (err: any) {
      const msg = err instanceof Error ? err.message : String(err || "");
      if (msg.includes("access_denied") || msg.includes("cancel")) {
        toast.info("Google connection was cancelled.");
      } else if (msg.includes("popup_blocked")) {
        toast.error("Please allow popups for Study Spark to link your Google account.");
      } else if (msg.includes("401") || msg.includes("invalid_client")) {
        toast.error("Google Client ID is invalid. Please check configuration in Owner Studio.");
      } else {
        toast.error(msg || "Could not connect to Google.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = () => {
    disconnectGoogleSync();
    setSyncState(getStoredGoogleSync());
    toast.info("Google account disconnected.");
  };

  const handleSaveAdminClientId = () => {
    if (!customClientId.trim()) {
      toast.error("Please enter a valid Google Client ID.");
      return;
    }
    localStorage.setItem("spark_google_client_id", customClientId.trim());
    saveConfig.mutate({
      key: "google_client_id",
      value: customClientId.trim(),
    });
    toast.success("Google Client ID saved!");
    setShowAdminConfig(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl p-6 border-2 border-border/80 shadow-2xl">
        <DialogHeader className="space-y-2 text-left">
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#FC9256] to-[#E5613A] text-white shadow-md">
              <Calendar className="size-5" />
            </div>
            <div>
              <DialogTitle className="font-display text-lg font-black text-foreground">
                Google Calendar & Tasks
              </DialogTitle>
              <DialogDescription className="text-xs font-semibold text-muted-foreground">
                Optional sync for your study schedule and to-dos
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Connection Status Card */}
          {syncState.connected ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                    Connected
                  </span>
                </div>
                {syncState.email && (
                  <span className="text-[11px] font-mono text-muted-foreground truncate max-w-[200px]">
                    {syncState.email}
                  </span>
                )}
              </div>

              {/* Sync Preferences */}
              <div className="space-y-2.5 border-t border-emerald-500/20 pt-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">Google Calendar Events</span>
                  <Switch
                    checked={settings.syncGoogleCalendar}
                    onCheckedChange={(c) => updateSettings({ syncGoogleCalendar: c })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">Google Tasks Import</span>
                  <Switch
                    checked={settings.syncGoogleTasks}
                    onCheckedChange={(c) => updateSettings({ syncGoogleTasks: c })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">15m Pre-Session Alerts</span>
                  <Switch
                    checked={settings.remindBeforeMinutes > 0}
                    onCheckedChange={(c) => updateSettings({ remindBeforeMinutes: c ? 15 : 0 })}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleConnect}
                  disabled={busy}
                  className="flex-1 rounded-xl text-xs font-bold"
                >
                  <RefreshCw className={`size-3.5 mr-1.5 ${busy ? "animate-spin" : ""}`} />
                  Sync Now
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDisconnect}
                  className="rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10"
                >
                  <Unlink className="size-3.5 mr-1" />
                  Disconnect
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              {/* Feature Highlights */}
              <div className="rounded-2xl border border-border/80 bg-muted/30 p-3.5 space-y-2 text-xs">
                <div className="flex items-start gap-2.5">
                  <Calendar className="size-4 text-[#E5613A] shrink-0 mt-0.5" />
                  <p className="text-foreground">
                    <strong className="font-bold">Daily Timeline:</strong> See study sessions alongside your classes and calendar events.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <ListTodo className="size-4 text-[#E5613A] shrink-0 mt-0.5" />
                  <p className="text-foreground">
                    <strong className="font-bold">Focus Timer Tasks:</strong> Your Google Tasks appear in your Pomodoro list.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <Lock className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                  <p className="text-muted-foreground text-[11px]">
                    100% voluntary & private. You can link or unlink anytime with 1 click.
                  </p>
                </div>
              </div>

              {/* Main Connect Button */}
              {effectiveClientId ? (
                <Button
                  onClick={handleConnect}
                  disabled={busy}
                  className="w-full h-12 rounded-2xl bg-[#0B1E46] dark:bg-white text-white dark:text-[#0B1E46] font-display font-black text-sm shadow-md hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2.5"
                >
                  {/* Google 'G' Icon */}
                  <svg className="size-4.5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  {busy ? "Connecting Google…" : "Connect Google Account"}
                </Button>
              ) : (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-center space-y-2">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                    Google Calendar & Tasks integration is being set up for this school hall.
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    In the meantime, use our free <strong>Spark AI Study Planner</strong> to generate daily study blocks!
                  </p>
                  {onOpenAiPlanner && (
                    <Button
                      size="sm"
                      onClick={() => {
                        onOpenChange(false);
                        onOpenAiPlanner();
                      }}
                      className="mt-1 rounded-xl bg-gradient-to-r from-[#FC9256] to-[#E5613A] text-white font-bold text-xs"
                    >
                      <Sparkles className="size-3.5 mr-1" />
                      Open AI Schedule Planner
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Admin Setup Card (Only visible to admin / owner) */}
          {isAdmin && (
            <div className="border-t border-border/80 pt-3">
              <button
                type="button"
                onClick={() => setShowAdminConfig(!showAdminConfig)}
                className="flex items-center justify-between w-full text-[11px] font-bold text-muted-foreground hover:text-foreground transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  <Settings2 className="size-3.5 text-[#E5613A]" />
                  Owner Settings: Google Client ID
                </span>
                <span>{showAdminConfig ? "▲ Hide" : "▼ Configure"}</span>
              </button>

              {showAdminConfig && (
                <div className="mt-2.5 space-y-2 rounded-2xl bg-card border border-border/80 p-3 text-xs">
                  <p className="text-[11px] text-muted-foreground">
                    Paste your Google Cloud Web OAuth 2.0 Client ID here to enable 1-click sync for all your students:
                  </p>
                  <input
                    type="text"
                    value={customClientId}
                    onChange={(e) => setCustomClientId(e.target.value)}
                    placeholder="e.g. 123456789-abcdef.apps.googleusercontent.com"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-mono outline-none focus:ring-2 focus:ring-[#E5613A]"
                  />
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[10px] text-muted-foreground">
                      Authorized origin: <code className="font-mono text-foreground">https://sparkx-study.pages.dev</code>
                    </span>
                    <Button
                      size="sm"
                      onClick={handleSaveAdminClientId}
                      className="rounded-xl bg-[#E5613A] text-white text-xs font-bold"
                    >
                      Save ID
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
