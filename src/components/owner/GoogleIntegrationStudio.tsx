import React, { useState, useEffect } from "react";
import { Link2, Save, Key, Sparkles, CheckCircle2, AlertCircle, ExternalLink, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useConfigKey } from "@/lib/app-config";
import { useSaveConfig } from "@/lib/save-config";

export function GoogleIntegrationStudio() {
  const savedClientId = useConfigKey<string>("google_client_id", "");
  const savedEnabled = useConfigKey<boolean>("google_sync_enabled", true);
  const save = useSaveConfig();

  const [clientId, setClientId] = useState(savedClientId);
  const [enabled, setEnabled] = useState(savedEnabled);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    setClientId(savedClientId);
    setEnabled(savedEnabled);
    setIsDirty(false);
  }, [savedClientId, savedEnabled]);

  const handleSave = async () => {
    try {
      await Promise.all([
        save.mutateAsync({ key: "google_client_id", value: clientId.trim() }),
        save.mutateAsync({ key: "google_sync_enabled", value: enabled }),
      ]);
      if (typeof window !== "undefined") {
        localStorage.setItem("spark_google_client_id", clientId.trim());
      }
      setIsDirty(false);
      toast.success("Google Calendar & Tasks configuration saved successfully!");
    } catch {
      toast.error("Failed to save Google integration settings.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="rounded-3xl border-2 border-brand/30 bg-card p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-blue-500/15 text-blue-500 px-3 py-1 text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
              <Link2 className="size-3.5" /> Google Sync & AI Scheduler
            </span>
            {isDirty && (
              <span className="rounded-full bg-amber-500/15 text-amber-500 px-2.5 py-0.5 text-[11px] font-black border border-amber-500/30 animate-pulse">
                Unsaved Changes
              </span>
            )}
          </div>
          <h2 className="font-display text-2xl font-black text-foreground">
            Google Tasks, Calendar & AI Scheduler
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
            Configure Google Workspace integration allowing students to voluntarily sync Google Tasks & Calendar events with Study Spark, and enable Spark AI study planning.
          </p>
        </div>

        <Button
          onClick={() => void handleSave()}
          disabled={!isDirty || save.isPending}
          className="rounded-2xl font-black text-xs uppercase tracking-wider bg-brand hover:bg-brand/90 text-white shadow-md px-5 py-2.5 h-auto cursor-pointer flex items-center gap-2 shrink-0"
        >
          <Save className="size-4" />
          <span>{save.isPending ? "Saving..." : "Save Settings"}</span>
        </Button>
      </div>

      {/* Configuration Card */}
      <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm space-y-6">
        {/* Enable / Disable Toggle */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-muted/20 border border-border/60">
          <div className="space-y-0.5">
            <h4 className="font-display font-black text-sm text-foreground">
              Enable Google Sync & Timelines
            </h4>
            <p className="text-xs text-muted-foreground">
              When enabled, students can see the optional "Connect Google" button in their Today Plan.
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => {
                setEnabled(e.target.checked);
                setIsDirty(true);
              }}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand" />
          </label>
        </div>

        {/* Client ID Input */}
        <div className="space-y-2">
          <label className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
            <Key className="size-3.5 text-brand" />
            <span>Google OAuth 2.0 Web Client ID</span>
          </label>
          <input
            type="text"
            value={clientId}
            onChange={(e) => {
              setClientId(e.target.value);
              setIsDirty(true);
            }}
            placeholder="e.g. 1234567890-abcdefg.apps.googleusercontent.com"
            className="w-full rounded-2xl bg-muted/20 border border-border px-4 py-3 text-xs font-mono text-foreground placeholder-muted-foreground focus:outline-none focus:border-brand"
          />
          <p className="text-[11px] text-muted-foreground">
            Created in Google Cloud Console Credentials as an OAuth 2.0 Client ID for Web Applications.
          </p>
        </div>

        {/* Setup Instructions Accordion */}
        <div className="rounded-2xl bg-muted/30 border border-border/80 p-5 space-y-3">
          <h4 className="font-display font-black text-sm text-foreground flex items-center gap-2">
            <ShieldCheck className="size-4 text-emerald-500" />
            <span>Quick 3-Minute Google Cloud Setup Guide</span>
          </h4>
          <ol className="space-y-2 text-xs text-muted-foreground list-decimal pl-4 leading-relaxed">
            <li>
              Go to the{" "}
              <a
                href="https://console.cloud.google.com/apis/credentials"
                target="_blank"
                rel="noreferrer"
                className="text-brand font-bold underline inline-flex items-center gap-0.5"
              >
                Google Cloud Console Credentials <ExternalLink className="size-3" />
              </a>{" "}
              and select or create your project.
            </li>
            <li>
              Enable the <strong>Google Calendar API</strong> and <strong>Google Tasks API</strong> in "APIs & Services &gt; Library".
            </li>
            <li>
              Under "Credentials", click <strong>Create Credentials &gt; OAuth client ID</strong> (Application type: <em>Web application</em>).
            </li>
            <li>
              Add your Authorized JavaScript origins:
              <br />
              <code className="text-[11px] bg-muted px-2 py-0.5 rounded font-mono text-foreground">
                https://sparkx-study.pages.dev
              </code>
              <br />
              <code className="text-[11px] bg-muted px-2 py-0.5 rounded font-mono text-foreground">
                http://localhost:5173
              </code>
            </li>
            <li>
              Copy the resulting <strong>Client ID</strong> and paste it into the field above!
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
