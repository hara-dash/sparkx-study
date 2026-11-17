/**
 * Optional Google Tasks & Google Calendar Sync Service.
 * Uses Google Identity Services (GIS) OAuth 2.0 Token Client for incremental,
 * voluntary connection without modifying primary Supabase auth.
 */

export interface GoogleSyncTokens {
  accessToken: string;
  expiresAt: number; // Unix timestamp ms
  email?: string;
  connected: boolean;
}

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  htmlLink?: string;
}

export interface GoogleTaskItem {
  id: string;
  title: string;
  notes?: string;
  status: "needsAction" | "completed";
  due?: string;
  completed?: string;
  updated?: string;
}

const STORAGE_KEYS = {
  TOKEN: "spark_google_access_token",
  EXPIRY: "spark_google_token_expiry",
  EMAIL: "spark_google_user_email",
  CONNECTED: "spark_google_sync_connected",
  CLIENT_ID: "spark_google_client_id",
  CALENDAR_CACHE: "spark_google_calendar_cache",
  TASKS_CACHE: "spark_google_tasks_cache",
};

// Default Google Scopes for Study Spark
const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/tasks",
].join(" ");

export function getStoredGoogleSync(): GoogleSyncTokens {
  if (typeof window === "undefined") {
    return { accessToken: "", expiresAt: 0, connected: false };
  }
  try {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN) || "";
    const expiry = Number(localStorage.getItem(STORAGE_KEYS.EXPIRY)) || 0;
    const email = localStorage.getItem(STORAGE_KEYS.EMAIL) || undefined;
    const connected = localStorage.getItem(STORAGE_KEYS.CONNECTED) === "true";
    const isExpired = Date.now() >= expiry - 60_000; // 1 min buffer

    return {
      accessToken: isExpired ? "" : token,
      expiresAt: expiry,
      email,
      connected: connected && !isExpired && !!token,
    };
  } catch {
    return { accessToken: "", expiresAt: 0, connected: false };
  }
}

export function saveGoogleSyncTokens(token: string, expiresInSeconds: number, email?: string) {
  if (typeof window === "undefined") return;
  const expiresAt = Date.now() + expiresInSeconds * 1000;
  localStorage.setItem(STORAGE_KEYS.TOKEN, token);
  localStorage.setItem(STORAGE_KEYS.EXPIRY, String(expiresAt));
  localStorage.setItem(STORAGE_KEYS.CONNECTED, "true");
  if (email) localStorage.setItem(STORAGE_KEYS.EMAIL, email);
  window.dispatchEvent(new Event("spark-google-sync-change"));
}

export function disconnectGoogleSync() {
  if (typeof window === "undefined") return;
  const current = getStoredGoogleSync();
  if (current.accessToken && (window as any).google?.accounts?.oauth2?.revoke) {
    try {
      (window as any).google.accounts.oauth2.revoke(current.accessToken, () => {});
    } catch {}
  }
  localStorage.removeItem(STORAGE_KEYS.TOKEN);
  localStorage.removeItem(STORAGE_KEYS.EXPIRY);
  localStorage.removeItem(STORAGE_KEYS.EMAIL);
  localStorage.setItem(STORAGE_KEYS.CONNECTED, "false");
  localStorage.removeItem(STORAGE_KEYS.CALENDAR_CACHE);
  localStorage.removeItem(STORAGE_KEYS.TASKS_CACHE);
  window.dispatchEvent(new Event("spark-google-sync-change"));
}

/** Dynamically load GIS script if not already present */
export function loadGoogleIdentityScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") return resolve();
    if ((window as any).google?.accounts?.oauth2) return resolve();

    const existing = document.getElementById("google-gsi-client");
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", reject);
      return;
    }

    const script = document.createElement("script");
    script.id = "google-gsi-client";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

/** Request Google OAuth access token voluntarily */
export async function connectGoogleServices(clientId: string): Promise<boolean> {
  if (!clientId || clientId.trim() === "") {
    throw new Error("Google Client ID is not configured. Please add it in Owner Studio or Settings.");
  }

  await loadGoogleIdentityScript();
  const google = (window as any).google;
  if (!google?.accounts?.oauth2) {
    throw new Error("Google Identity Services failed to load. Please check your internet connection.");
  }

  return new Promise((resolve, reject) => {
    try {
      const client = google.accounts.oauth2.initTokenClient({
        client_id: clientId.trim(),
        scope: GOOGLE_SCOPES,
        callback: async (response: any) => {
          if (response.error) {
            const errStr = String(response.error_description || response.error || "");
            if (errStr.includes("access_denied") || errStr.includes("cancel") || errStr.includes("popup_closed")) {
              reject(new Error("Google connection was cancelled."));
              return;
            }
            if (errStr.includes("401") || errStr.includes("invalid_client")) {
              reject(new Error("Invalid Google Client ID. Please check configuration in Owner Studio."));
              return;
            }
            reject(new Error(errStr));
            return;
          }
          if (response.access_token) {
            const expiresIn = response.expires_in ? Number(response.expires_in) : 3600;
            
            // Try fetching user email from Google UserInfo
            let email = "";
            try {
              const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
                headers: { Authorization: `Bearer ${response.access_token}` },
              });
              if (res.ok) {
                const info = await res.json();
                email = info.email || "";
              }
            } catch {}

            saveGoogleSyncTokens(response.access_token, expiresIn, email);
            resolve(true);
          } else {
            reject(new Error("No access token returned from Google."));
          }
        },
      });

      client.requestAccessToken({ prompt: "" });
    } catch (err) {
      reject(err);
    }
  });
}

// ─── GOOGLE CALENDAR REST API CALLS ─────────────────────────────────

export async function fetchGoogleCalendarEvents(
  timeMin = new Date(new Date().setHours(0, 0, 0, 0)).toISOString(),
  timeMax = new Date(Date.now() + 7 * 86_400_000).toISOString()
): Promise<GoogleCalendarEvent[]> {
  const sync = getStoredGoogleSync();
  if (!sync.connected || !sync.accessToken) return [];

  try {
    const url = new URL("https://www.googleapis.com/calendar/v3/calendars/primary/events");
    url.searchParams.set("timeMin", timeMin);
    url.searchParams.set("timeMax", timeMax);
    url.searchParams.set("singleEvents", "true");
    url.searchParams.set("orderBy", "startTime");
    url.searchParams.set("maxResults", "50");

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${sync.accessToken}` },
    });

    if (res.status === 401) {
      disconnectGoogleSync();
      return [];
    }
    if (!res.ok) return [];

    const data = await res.json();
    const events: GoogleCalendarEvent[] = data.items || [];
    try {
      localStorage.setItem(STORAGE_KEYS.CALENDAR_CACHE, JSON.stringify(events.slice(0, 30)));
    } catch {}
    return events;
  } catch {
    // Return cached events on offline
    try {
      const cached = localStorage.getItem(STORAGE_KEYS.CALENDAR_CACHE);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  }
}

export async function createGoogleCalendarEvent(event: {
  summary: string;
  description?: string;
  startTime: string; // ISO
  endTime: string;   // ISO
}): Promise<GoogleCalendarEvent | null> {
  const sync = getStoredGoogleSync();
  if (!sync.connected || !sync.accessToken) return null;

  try {
    const res = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${sync.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        summary: event.summary,
        description: event.description || "Scheduled with Study Spark",
        start: { dateTime: event.startTime },
        end: { dateTime: event.endTime },
        reminders: {
          useDefault: false,
          overrides: [
            { method: "popup", minutes: 15 },
            { method: "popup", minutes: 5 },
          ],
        },
      }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// ─── GOOGLE TASKS REST API CALLS ────────────────────────────────────

export async function fetchGoogleTasks(): Promise<GoogleTaskItem[]> {
  const sync = getStoredGoogleSync();
  if (!sync.connected || !sync.accessToken) return [];

  try {
    const url = new URL("https://tasks.googleapis.com/tasks/v1/lists/@default/tasks");
    url.searchParams.set("showCompleted", "true");
    url.searchParams.set("maxResults", "50");

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${sync.accessToken}` },
    });

    if (res.status === 401) {
      disconnectGoogleSync();
      return [];
    }
    if (!res.ok) return [];

    const data = await res.json();
    const tasks: GoogleTaskItem[] = data.items || [];
    try {
      localStorage.setItem(STORAGE_KEYS.TASKS_CACHE, JSON.stringify(tasks.slice(0, 30)));
    } catch {}
    return tasks;
  } catch {
    try {
      const cached = localStorage.getItem(STORAGE_KEYS.TASKS_CACHE);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  }
}

export async function createGoogleTask(task: {
  title: string;
  notes?: string;
  due?: string; // ISO RFC 3339
}): Promise<GoogleTaskItem | null> {
  const sync = getStoredGoogleSync();
  if (!sync.connected || !sync.accessToken) return null;

  try {
    const res = await fetch("https://tasks.googleapis.com/tasks/v1/lists/@default/tasks", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${sync.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: task.title,
        notes: task.notes || "Created from Study Spark",
        due: task.due,
      }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function toggleGoogleTask(taskId: string, completed: boolean): Promise<boolean> {
  const sync = getStoredGoogleSync();
  if (!sync.connected || !sync.accessToken) return false;

  try {
    const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/@default/tasks/${encodeURIComponent(taskId)}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${sync.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        status: completed ? "completed" : "needsAction",
        completed: completed ? new Date().toISOString() : null,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
