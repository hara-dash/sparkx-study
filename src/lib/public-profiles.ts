import { supabase } from "@/integrations/supabase/client";
import { resolveDisplayName } from "@/lib/privacy-identities";

export type PublicProfile = { display_name: string; color: string; avatar_url: string | null };

/** Safe cross-user profile lookup (id, name, colour, avatar only). */
export async function fetchPublicProfiles(ids: string[]): Promise<Map<string, PublicProfile>> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return new Map();
  const { data, error } = await supabase
    .from("public_profiles")
    .select("id, display_name, color, avatar_url")
    .in("id", unique);
  if (error) throw error;
  return new Map(
    (data ?? []).flatMap((p) =>
      p.id
        ? [
            [
              p.id,
              {
                display_name: resolveDisplayName(p.display_name, p.id),
                color: p.color ?? "brand",
                avatar_url: p.avatar_url,
              },
            ] as const,
          ]
        : [],
    ),
  );
}

/** Attach `profiles` from public_profiles to rows with a user_id. */
export async function withProfiles<T extends { user_id: string }>(rows: T[]) {
  const map = await fetchPublicProfiles(rows.map((r) => r.user_id));
  return rows.map((r) => ({ ...r, profiles: map.get(r.user_id) ?? null }));
}
