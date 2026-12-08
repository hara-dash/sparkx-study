import { supabase } from "@/integrations/supabase/client";

export const VAPID_PUBLIC_KEY =
  "BBTKGaShSz5B_mu03e3_bqgvelmZ8aX186lGC8hN98V-HJr1dux_hPOMXxweYoKbZThQYhzOpzz5mqQ6iK_ghvk";

export interface StoredDeviceSub {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  deviceLabel?: string;
  updated_at?: string;
}

function detectDeviceLabel(): string {
  if (typeof navigator === "undefined") return "Browser";
  const ua = navigator.userAgent || "";
  const os = /Android/i.test(ua)
    ? "Android"
    : /iPhone|iPad|iPod/i.test(ua)
    ? "iOS"
    : /Windows/i.test(ua)
    ? "Windows"
    : /Mac/i.test(ua)
    ? "Mac"
    : /Linux/i.test(ua)
    ? "Linux"
    : "Device";
  const browser = /Edg/i.test(ua)
    ? "Edge"
    : /Chrome/i.test(ua)
    ? "Chrome"
    : /Firefox/i.test(ua)
    ? "Firefox"
    : /Safari/i.test(ua)
    ? "Safari"
    : "Browser";
  return `${os} · ${browser}`;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export async function getCurrentPushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;
  try {
    const reg =
      (await navigator.serviceWorker.getRegistration("/sw-push.js")) ||
      (await navigator.serviceWorker.getRegistration());
    if (!reg) return null;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function subscribeToWebPush(userId: string): Promise<{ ok: boolean; error?: string }> {
  if (!isWebPushSupported()) {
    return { ok: false, error: "Browser does not support background push notifications." };
  }
  try {
    if (Notification.permission !== "granted") {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        return { ok: false, error: "Notification permission was denied." };
      }
    }

    const reg = await navigator.serviceWorker.register("/sw-push.js", { scope: "/" });
    await navigator.serviceWorker.ready;

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      });
    }

    const json = sub.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      return { ok: false, error: "Incomplete push subscription keys." };
    }

    const deviceSub: StoredDeviceSub = {
      endpoint: json.endpoint,
      keys: {
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
      },
      deviceLabel: detectDeviceLabel(),
      updated_at: new Date().toISOString(),
    };

    const { data: prof, error: readErr } = await supabase
      .from("profiles")
      .select("focus_layout")
      .eq("id", userId)
      .maybeSingle();

    if (readErr) return { ok: false, error: readErr.message };

    const curFl =
      prof?.focus_layout && typeof prof.focus_layout === "object"
        ? { ...(prof.focus_layout as Record<string, unknown>) }
        : {};

    const prevSubs = Array.isArray((curFl as any).web_push_subs)
      ? ((curFl as any).web_push_subs as StoredDeviceSub[])
      : [];

    const mergedSubs = [
      deviceSub,
      ...prevSubs.filter((s) => s && s.endpoint && s.endpoint !== deviceSub.endpoint),
    ].slice(0, 6);

    curFl.web_push_sub = deviceSub;
    curFl.web_push_subs = mergedSubs;

    const { error } = await supabase
      .from("profiles")
      .update({ focus_layout: curFl as any })
      .eq("id", userId);

    if (error) return { ok: false, error: error.message };
    try {
      localStorage.setItem(`sparkx_web_push_on_${userId}`, "true");
    } catch {}
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to enable push" };
  }
}
