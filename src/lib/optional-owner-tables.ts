import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";

// Legacy owner tools already tolerate these optional tables being absent.
// This extension describes their requests; it does not provision tables or grant access.
type OptionalTable<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};
type OptionalOwnerDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Database["public"]["Tables"] & {
      activation_keys: OptionalTable<{
        id: string; key_hash: string; display_prefix: string;
        note: string | null; expires_days: number;
      }>;
      chat_reports: OptionalTable<{
        id: string; message_content: string; violation_type: string;
        severity: number; reviewed: boolean; created_at: string; user_id: string;
      }>;
      chat_bans: OptionalTable<{
        id: string; user_id: string; banned_until: string | null;
        is_permanent: boolean; reason: string | null; created_at: string;
      }>;
      announcements: OptionalTable<{
        id: string; title: string; message: string; target_exam: string;
        is_active: boolean; created_at: string;
      }>;
    };
  };
};

export const optionalOwnerClient = supabase as unknown as SupabaseClient<OptionalOwnerDatabase>;