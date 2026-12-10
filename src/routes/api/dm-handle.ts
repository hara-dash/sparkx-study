import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { resolveSupabaseUrl, resolveSupabasePublishableKey } from "@/integrations/supabase/client";

const HANDLE_RE = /^[a-z0-9_.]{3,20}$/;
const MAX_DM_PHOTOS = 3;

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

function createAuthedClient(token: string) {
  const url = resolveSupabaseUrl();
  const key = resolveSupabasePublishableKey();
  return createClient(url, key, {
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        h.set("apikey", key);
        h.set("Authorization", `Bearer ${token}`);
        return fetch(input, { ...init, headers: h });
      },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

function extractToken(request: Request): string {
  const authHeader = request.headers.get("authorization") || request.headers.get("Authorization") || "";
  return authHeader.replace(/^bearer\s+/i, "").trim();
}

export interface DmStoryViewer {
  viewerId: string;
  viewerName: string;
  viewedAt: string;
}

export interface DmStoryPayload {
  id: string;
  mediaUrl: string;
  caption?: string;
  createdAt: string;
  expiresAt: string;
  viewers?: DmStoryViewer[];
}

function activeStoryOf(fl: Record<string, any> | null | undefined): DmStoryPayload | null {
  const s = fl?.dm_story as DmStoryPayload | null | undefined;
  if (!s || typeof s.mediaUrl !== "string" || typeof s.expiresAt !== "string") return null;
  if (Date.parse(s.expiresAt) <= Date.now()) return null;
  return s;
}

function dmPhotosOf(fl: Record<string, any> | null | undefined): string[] {
  if (!Array.isArray(fl?.dm_photos)) return [];
  return fl.dm_photos.filter((p): p is string => typeof p === "string" && p.length > 0).slice(0, MAX_DM_PHOTOS);
}

export const Route = createFileRoute("/api/dm-handle")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const token = extractToken(request);
        if (!token) return json(401, { error: "Unauthorized" });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const userClient = createAuthedClient(token);
        const { data: authData } = await userClient.auth.getUser(token);
        const callerId = authData?.user?.id;
        if (!callerId) return json(401, { error: "Unauthorized" });

        const url = new URL(request.url);
        const action = url.searchParams.get("action") || "lookup";

        // Fetch DM photos & active 24h stories for known DM peer IDs (+ self)
        if (action === "peer_profiles") {
          const idsRaw = url.searchParams.get("ids") || "";
          const requestedIds = Array.from(
            new Set([callerId, ...idsRaw.split(",").map((s) => s.trim()).filter(Boolean)]),
          ).slice(0, 60);

          const profilesOut: Record<
            string,
            {
              display_name: string;
              dm_handle: string | null;
              dm_photos: string[];
              dm_story: DmStoryPayload | null;
            }
          > = {};

          for (const client of [supabaseAdmin, userClient]) {
            try {
              const { data: rows, error } = await (client as any)
                .from("profiles")
                .select("id, display_name, focus_layout")
                .in("id", requestedIds);
              if (!error && Array.isArray(rows)) {
                for (const r of rows) {
                  if (!r?.id) continue;
                  const fl = r.focus_layout as Record<string, any> | null;
                  profilesOut[r.id] = {
                    display_name: r.display_name || "Student",
                    dm_handle: typeof fl?.dm_handle === "string" ? fl.dm_handle : null,
                    dm_photos: dmPhotosOf(fl),
                    dm_story: activeStoryOf(fl),
                  };
                }
                break;
              }
            } catch {}
          }

          return json(200, { profiles: profilesOut });
        }

        // Exact @username lookup
        const handle = normalizeHandle(url.searchParams.get("handle") || "");
        if (!HANDLE_RE.test(handle)) {
          return json(400, { error: "Enter a valid @username (3-20 letters, numbers, _ or .)" });
        }

        for (const client of [supabaseAdmin, userClient]) {
          try {
            const { data: rows, error } = await (client as any)
              .from("profiles")
              .select("id, display_name, focus_layout")
              .limit(1000);

            if (!error && Array.isArray(rows)) {
              const match = rows.find((r: any) => {
                const fl = r?.focus_layout as Record<string, any> | null;
                return typeof fl?.dm_handle === "string" && fl.dm_handle.toLowerCase() === handle;
              });
              if (match && match.id !== callerId) {
                const fl = match.focus_layout as Record<string, any> | null;
                return json(200, {
                  found: true,
                  user: {
                    id: match.id,
                    handle,
                    display_name: match.display_name || `@${handle}`,
                    dm_photos: dmPhotosOf(fl),
                  },
                });
              }
              if (match && match.id === callerId) {
                return json(200, { found: false, self: true });
              }
            }
          } catch {}
        }

        return json(200, { found: false });
      },

      POST: async ({ request }) => {
        const token = extractToken(request);
        if (!token) return json(401, { error: "Unauthorized" });

        const userClient = createAuthedClient(token);
        const { data: authData } = await userClient.auth.getUser(token);
        const callerId = authData?.user?.id;
        if (!callerId) return json(401, { error: "Unauthorized" });

        let body: {
          action?: string;
          handle?: string;
          photos?: string[];
          story?: { mediaUrl: string; caption?: string } | null;
          ownerId?: string;
          storyId?: string;
        } = {};
        try {
          body = await request.json();
        } catch {
          return json(400, { error: "Invalid JSON" });
        }

        const action = body.action || "set_handle";

        const { data: mine } = await (userClient as any)
          .from("profiles")
          .select("focus_layout")
          .eq("id", callerId)
          .maybeSingle();

        const fl =
          mine?.focus_layout && typeof mine.focus_layout === "object"
            ? { ...mine.focus_layout }
            : {};

        if (action === "set_photos") {
          const photos = Array.isArray(body.photos)
            ? body.photos.filter((p): p is string => typeof p === "string" && p.length > 0).slice(0, MAX_DM_PHOTOS)
            : [];
          fl.dm_photos = photos;
          const { error: updateErr } = await (userClient as any)
            .from("profiles")
            .update({ focus_layout: fl })
            .eq("id", callerId);
          if (updateErr) return json(500, { error: updateErr.message || "Could not save DM photos" });
          return json(200, { success: true, dm_photos: photos });
        }

        if (action === "view_story" && body.ownerId && body.storyId && body.ownerId !== callerId) {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const reader = process.env["SUPABASE_SERVICE_ROLE_KEY"] ? supabaseAdmin : userClient;
          const { data: viewerProf } = await (userClient as any)
            .from("profiles")
            .select("display_name")
            .eq("id", callerId)
            .maybeSingle();
          const viewerName = viewerProf?.display_name || "Student";

          const { data: ownerProf } = await (reader as any)
            .from("profiles")
            .select("focus_layout")
            .eq("id", body.ownerId)
            .maybeSingle();

          const ownerFl =
            ownerProf?.focus_layout && typeof ownerProf.focus_layout === "object"
              ? { ...ownerProf.focus_layout }
              : null;
          const curStory = activeStoryOf(ownerFl);
          if (ownerFl && curStory && curStory.id === body.storyId) {
            const viewers = Array.isArray(curStory.viewers) ? [...curStory.viewers] : [];
            if (!viewers.some((v) => v.viewerId === callerId)) {
              viewers.unshift({
                viewerId: callerId,
                viewerName,
                viewedAt: new Date().toISOString(),
              });
              ownerFl.dm_story = { ...curStory, viewers: viewers.slice(0, 100) };
              await (reader as any)
                .from("profiles")
                .update({ focus_layout: ownerFl })
                .eq("id", body.ownerId);
            }
          }
          return json(200, { ok: true });
        }

        if (action === "set_story") {
          if (!body.story) {
            fl.dm_story = null;
          } else {
            const now = Date.now();
            fl.dm_story = {
              id: crypto.randomUUID(),
              mediaUrl: String(body.story.mediaUrl || ""),
              caption: body.story.caption ? String(body.story.caption).slice(0, 140) : "",
              createdAt: new Date(now).toISOString(),
              expiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
              viewers: [],
            } satisfies DmStoryPayload;
          }
          const { error: updateErr } = await (userClient as any)
            .from("profiles")
            .update({ focus_layout: fl })
            .eq("id", callerId);
          if (updateErr) return json(500, { error: updateErr.message || "Could not update story" });
          return json(200, { success: true, dm_story: fl.dm_story });
        }

        // Default: set_handle
        const handle = normalizeHandle(body.handle || "");
        if (!HANDLE_RE.test(handle)) {
          return json(400, {
            error: "Username must be 3-20 characters (lowercase letters, numbers, _ or .)",
          });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        for (const client of [supabaseAdmin, userClient]) {
          try {
            const { data: rows, error } = await (client as any)
              .from("profiles")
              .select("id, focus_layout")
              .limit(1000);
            if (!error && Array.isArray(rows)) {
              const takenByOther = rows.some((r: any) => {
                if (!r?.id || r.id === callerId) return false;
                const otherFl = r.focus_layout as Record<string, any> | null;
                return typeof otherFl?.dm_handle === "string" && otherFl.dm_handle.toLowerCase() === handle;
              });
              if (takenByOther) {
                return json(409, { error: `@${handle} is already taken. Try another.` });
              }
              break;
            }
          } catch {}
        }

        fl.dm_handle = handle;
        const { error: updateErr } = await (userClient as any)
          .from("profiles")
          .update({ focus_layout: fl })
          .eq("id", callerId);

        if (updateErr) {
          return json(500, { error: updateErr.message || "Could not save username" });
        }

        return json(200, { success: true, handle });
      },
    },
  },
});
