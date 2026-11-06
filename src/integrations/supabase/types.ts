export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      account_subjects: {
        Row: {
          color: string
          id: string
          name: string
          sort_order: number
          user_id: string
        }
        Insert: {
          color?: string
          id?: string
          name: string
          sort_order?: number
          user_id: string
        }
        Update: {
          color?: string
          id?: string
          name?: string
          sort_order?: number
          user_id?: string
        }
        Relationships: []
      }
      ad_savers: {
        Row: {
          covers_date: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          covers_date: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Update: {
          covers_date?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_audit: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          detail: Json | null
          id: string
        }
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          detail?: Json | null
          id?: string
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          detail?: Json | null
          id?: string
        }
        Relationships: []
      }
      ai_usage: {
        Row: {
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      app_config: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      badges: {
        Row: {
          created_at: string | null
          description: string
          icon: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string | null
          description: string
          icon: string
          id: string
          name: string
        }
        Update: {
          created_at?: string | null
          description?: string
          icon?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      circle_invites: {
        Row: {
          created_at: string
          group_id: string
          token: string
        }
        Insert: {
          created_at?: string
          group_id: string
          token?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_invites_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: true
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          comment_id: string | null
          created_at: string
          id: string
          message_id: string | null
          post_id: string | null
          reason: string
          reporter_id: string
          status: string
        }
        Insert: {
          comment_id?: string | null
          created_at?: string
          id?: string
          message_id?: string | null
          post_id?: string | null
          reason?: string
          reporter_id?: string
          status?: string
        }
        Update: {
          comment_id?: string | null
          created_at?: string
          id?: string
          message_id?: string | null
          post_id?: string | null
          reason?: string
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_pages: {
        Row: {
          blocks: Json
          id: string
          in_nav: boolean
          published: boolean
          slug: string
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          blocks?: Json
          id?: string
          in_nav?: boolean
          published?: boolean
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          blocks?: Json
          id?: string
          in_nav?: boolean
          published?: boolean
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_quests: {
        Row: {
          completed_at: string | null
          created_at: string | null
          current: number
          id: string
          is_completed: boolean | null
          quest_date: string
          quest_type: string
          reward_sparks: number
          target: number
          template_id: string | null
          title: string | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          current?: number
          id?: string
          is_completed?: boolean | null
          quest_date?: string
          quest_type?: string
          reward_sparks?: number
          target?: number
          template_id?: string | null
          title?: string | null
          user_id?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          current?: number
          id?: string
          is_completed?: boolean | null
          quest_date?: string
          quest_type?: string
          reward_sparks?: number
          target?: number
          template_id?: string | null
          title?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_quests_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "quest_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_chapters: {
        Row: {
          chapter_key: string
          class_level: number
          exam_id: string
          note: string | null
          sort_order: number
          subject_key: string
          subject_name: string
          title: string
        }
        Insert: {
          chapter_key: string
          class_level?: number
          exam_id: string
          note?: string | null
          sort_order?: number
          subject_key: string
          subject_name: string
          title: string
        }
        Update: {
          chapter_key?: string
          class_level?: number
          exam_id?: string
          note?: string | null
          sort_order?: number
          subject_key?: string
          subject_name?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_chapters_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      exams: {
        Row: {
          category: string
          default_date: string | null
          id: string
          name: string
          official_url: string | null
          sort_order: number
          subjects: string[]
        }
        Insert: {
          category?: string
          default_date?: string | null
          id: string
          name: string
          official_url?: string | null
          sort_order?: number
          subjects?: string[]
        }
        Update: {
          category?: string
          default_date?: string | null
          id?: string
          name?: string
          official_url?: string | null
          sort_order?: number
          subjects?: string[]
        }
        Relationships: []
      }
      feedback: {
        Row: {
          anonymous: boolean
          body: string
          created_at: string
          id: string
          kind: string
          page: string | null
          replied_at: string | null
          reply: string | null
          status: string
          user_id: string
        }
        Insert: {
          anonymous?: boolean
          body: string
          created_at?: string
          id?: string
          kind?: string
          page?: string | null
          replied_at?: string | null
          reply?: string | null
          status?: string
          user_id?: string
        }
        Update: {
          anonymous?: boolean
          body?: string
          created_at?: string
          id?: string
          kind?: string
          page?: string | null
          replied_at?: string | null
          reply?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      group_members: {
        Row: {
          group_id: string
          joined_at: string
          user_id: string
        }
        Insert: {
          group_id: string
          joined_at?: string
          user_id: string
        }
        Update: {
          group_id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          avatar_path: string | null
          created_at: string
          description: string
          emoji: string
          id: string
          is_listed: boolean
          is_official: boolean
          listing_requested: boolean
          name: string
          owner_id: string | null
          weekly_goal_hours: number | null
        }
        Insert: {
          avatar_path?: string | null
          created_at?: string
          description?: string
          emoji?: string
          id?: string
          is_listed?: boolean
          is_official?: boolean
          listing_requested?: boolean
          name: string
          owner_id?: string | null
          weekly_goal_hours?: number | null
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          description?: string
          emoji?: string
          id?: string
          is_listed?: boolean
          is_official?: boolean
          listing_requested?: boolean
          name?: string
          owner_id?: string | null
          weekly_goal_hours?: number | null
        }
        Relationships: []
      }
      inbox_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inbox_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      materials: {
        Row: {
          category: string
          created_at: string
          description: string | null
          exam_id: string | null
          file_path: string | null
          id: string
          link_url: string | null
          opens: number
          sort_order: number
          subject: string | null
          tags: string
          title: string
          visible: boolean
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          exam_id?: string | null
          file_path?: string | null
          id?: string
          link_url?: string | null
          opens?: number
          sort_order?: number
          subject?: string | null
          tags?: string
          title: string
          visible?: boolean
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          exam_id?: string | null
          file_path?: string | null
          id?: string
          link_url?: string | null
          opens?: number
          sort_order?: number
          subject?: string | null
          tags?: string
          title?: string
          visible?: boolean
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          created_at: string
          group_id: string
          id: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          group_id: string
          id?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          group_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          image_path: string | null
          kind: string
          link_url: string | null
          title: string
        }
        Insert: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          image_path?: string | null
          kind?: string
          link_url?: string | null
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          image_path?: string | null
          kind?: string
          link_url?: string | null
          title?: string
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          author_deleted: boolean
          body: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          author_deleted?: boolean
          body: string
          created_at?: string
          id?: string
          post_id: string
          user_id?: string
        }
        Update: {
          author_deleted?: boolean
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_reactions: {
        Row: {
          created_at: string
          emoji: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emoji: string
          post_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          emoji?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          achievement_key: string | null
          achievement_kind: string | null
          achievement_value: number | null
          author_deleted: boolean
          body: string
          created_at: string
          flair: string | null
          group_id: string | null
          id: string
          image_path: string | null
          user_id: string
        }
        Insert: {
          achievement_key?: string | null
          achievement_kind?: string | null
          achievement_value?: number | null
          author_deleted?: boolean
          body: string
          created_at?: string
          flair?: string | null
          group_id?: string | null
          id?: string
          image_path?: string | null
          user_id: string
        }
        Update: {
          achievement_key?: string | null
          achievement_kind?: string | null
          achievement_value?: number | null
          author_deleted?: boolean
          body?: string
          created_at?: string
          flair?: string | null
          group_id?: string | null
          id?: string
          image_path?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      private_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          sender_id?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      profile_field_values: {
        Row: {
          field_key: string
          updated_at: string
          user_id: string
          value: string
        }
        Insert: {
          field_key: string
          updated_at?: string
          user_id?: string
          value: string
        }
        Update: {
          field_key?: string
          updated_at?: string
          user_id?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_field_values_field_key_fkey"
            columns: ["field_key"]
            isOneToOne: false
            referencedRelation: "profile_fields"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "profile_field_values_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_fields: {
        Row: {
          key: string
          kind: string
          label: string
          options: string[]
          sort_order: number
          visible: boolean
        }
        Insert: {
          key: string
          kind?: string
          label: string
          options?: string[]
          sort_order?: number
          visible?: boolean
        }
        Update: {
          key?: string
          kind?: string
          label?: string
          options?: string[]
          sort_order?: number
          visible?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          banned: boolean
          color: string
          created_at: string
          custom_exam_date: string | null
          custom_exam_name: string | null
          daily_target_hours: number
          display_name: string
          exam_choice: string
          focus_layout: Json
          hide_from_focus_room: boolean
          id: string
          is_private: boolean
          muted_until: string | null
          notifications_seen_at: string | null
          onboarded_at: string | null
          timezone: string | null
          weekly_target_hours: number
        }
        Insert: {
          avatar_url?: string | null
          banned?: boolean
          color?: string
          created_at?: string
          custom_exam_date?: string | null
          custom_exam_name?: string | null
          daily_target_hours?: number
          display_name?: string
          exam_choice?: string
          focus_layout?: Json
          hide_from_focus_room?: boolean
          id: string
          is_private?: boolean
          muted_until?: string | null
          notifications_seen_at?: string | null
          onboarded_at?: string | null
          timezone?: string | null
          weekly_target_hours?: number
        }
        Update: {
          avatar_url?: string | null
          banned?: boolean
          color?: string
          created_at?: string
          custom_exam_date?: string | null
          custom_exam_name?: string | null
          daily_target_hours?: number
          display_name?: string
          exam_choice?: string
          focus_layout?: Json
          hide_from_focus_room?: boolean
          id?: string
          is_private?: boolean
          muted_until?: string | null
          notifications_seen_at?: string | null
          onboarded_at?: string | null
          timezone?: string | null
          weekly_target_hours?: number
        }
        Relationships: []
      }
      quest_templates: {
        Row: {
          active: boolean
          created_at: string
          id: string
          reward_sparks: number
          target: number
          title: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          reward_sparks?: number
          target?: number
          title: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          reward_sparks?: number
          target?: number
          title?: string
        }
        Relationships: []
      }
      resources: {
        Row: {
          added_by: string | null
          category: string
          created_at: string
          id: string
          link: string
          subject: string
          title: string
        }
        Insert: {
          added_by?: string | null
          category?: string
          created_at?: string
          id?: string
          link: string
          subject?: string
          title: string
        }
        Update: {
          added_by?: string | null
          category?: string
          created_at?: string
          id?: string
          link?: string
          subject?: string
          title?: string
        }
        Relationships: []
      }
      session_notes: {
        Row: {
          created_at: string
          distractions: number
          id: string
          note: string | null
          rating: number | null
          session_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          distractions?: number
          id?: string
          note?: string | null
          rating?: number | null
          session_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          distractions?: number
          id?: string
          note?: string | null
          rating?: number | null
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      streak_freezes: {
        Row: {
          covers_date: string | null
          id: string
          month: string
          used_at: string | null
          user_id: string
        }
        Insert: {
          covers_date?: string | null
          id?: string
          month: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          covers_date?: string | null
          id?: string
          month?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      study_sessions: {
        Row: {
          chapter_key: string | null
          ended_at: string
          exam_key: string | null
          flagged: boolean
          id: string
          is_active: boolean
          last_activity_at: string
          last_seen_at: string | null
          mode: string
          seconds: number
          source: string
          started_at: string | null
          subject: string
          task_id: string | null
          user_id: string
        }
        Insert: {
          chapter_key?: string | null
          ended_at?: string
          exam_key?: string | null
          flagged?: boolean
          id?: string
          is_active?: boolean
          last_activity_at?: string
          last_seen_at?: string | null
          mode?: string
          seconds?: number
          source?: string
          started_at?: string | null
          subject?: string
          task_id?: string | null
          user_id: string
        }
        Update: {
          chapter_key?: string | null
          ended_at?: string
          exam_key?: string | null
          flagged?: boolean
          id?: string
          is_active?: boolean
          last_activity_at?: string
          last_seen_at?: string | null
          mode?: string
          seconds?: number
          source?: string
          started_at?: string | null
          subject?: string
          task_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_sessions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "study_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      syllabus_custom: {
        Row: {
          class_level: number
          created_at: string
          exam_key: string
          id: string
          sort_order: number
          subject_key: string
          subject_name: string | null
          title: string
          user_id: string
        }
        Insert: {
          class_level?: number
          created_at?: string
          exam_key: string
          id?: string
          sort_order?: number
          subject_key: string
          subject_name?: string | null
          title: string
          user_id?: string
        }
        Update: {
          class_level?: number
          created_at?: string
          exam_key?: string
          id?: string
          sort_order?: number
          subject_key?: string
          subject_name?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      syllabus_hidden: {
        Row: {
          chapter_key: string
          created_at: string
          exam_key: string
          id: string
          user_id: string
        }
        Insert: {
          chapter_key: string
          created_at?: string
          exam_key: string
          id?: string
          user_id?: string
        }
        Update: {
          chapter_key?: string
          created_at?: string
          exam_key?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      syllabus_progress: {
        Row: {
          chapter_key: string
          exam_key: string
          id: string
          last_revision_at: string | null
          next_revision_at: string | null
          revision_stage: number
          stars: number
          updated_at: string
          user_id: string
        }
        Insert: {
          chapter_key: string
          exam_key: string
          id?: string
          last_revision_at?: string | null
          next_revision_at?: string | null
          revision_stage?: number
          stars?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          chapter_key?: string
          exam_key?: string
          id?: string
          last_revision_at?: string | null
          next_revision_at?: string | null
          revision_stage?: number
          stars?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          created_at: string
          done: boolean
          done_at: string | null
          id: string
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          done?: boolean
          done_at?: string | null
          id?: string
          title: string
          user_id?: string
        }
        Update: {
          created_at?: string
          done?: boolean
          done_at?: string | null
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      user_badges: {
        Row: {
          badge_id: string
          id: string
          unlocked_at: string | null
          user_id: string
        }
        Insert: {
          badge_id: string
          id?: string
          unlocked_at?: string | null
          user_id: string
        }
        Update: {
          badge_id?: string
          id?: string
          unlocked_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        Insert: {
          blocked_id: string
          blocker_id?: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
      }
      user_levels: {
        Row: {
          created_at: string | null
          id: string
          level: number
          prestige: number
          sparks: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          level?: number
          prestige?: number
          sparks?: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          level?: number
          prestige?: number
          sparks?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_profiles: {
        Row: {
          avatar_url: string | null
          color: string | null
          display_name: string | null
          id: string | null
          is_private: boolean | null
        }
        Relationships: []
      }
    }
    Functions: {
      _audience_ids: { Args: { _audience: string }; Returns: string[] }
      active_study_session: {
        Args: never
        Returns: {
          id: string
          started_at: string
        }[]
      }
      admin_audience_count: { Args: { _audience: string }; Returns: number }
      admin_broadcast: {
        Args: { _audience: string; _text: string }
        Returns: number
      }
      admin_daily_active: {
        Args: { _days?: number }
        Returns: {
          active: number
          day: string
          hours: number
        }[]
      }
      admin_feedback_inbox: {
        Args: never
        Returns: {
          anonymous: boolean
          body: string
          created_at: string
          id: string
          kind: string
          page: string
          reply: string
          sender_name: string
          status: string
        }[]
      }
      admin_feedback_status: {
        Args: { _id: string; _status: string }
        Returns: undefined
      }
      admin_field_export: {
        Args: never
        Returns: {
          display_name: string
          field_label: string
          value: string
        }[]
      }
      admin_reply_feedback: {
        Args: { _id: string; _text: string }
        Returns: undefined
      }
      admin_reports: {
        Args: never
        Returns: {
          comment_id: string
          created_at: string
          id: string
          message_id: string
          post_id: string
          reason: string
          status: string
          target_body: string
          target_user: string
        }[]
      }
      admin_resolve_report: {
        Args: { _remove: boolean; _report: string }
        Returns: undefined
      }
      admin_send_message: {
        Args: { _text: string; _user: string }
        Returns: undefined
      }
      admin_set_role: {
        Args: {
          _on: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user: string
        }
        Returns: undefined
      }
      admin_stats: {
        Args: never
        Returns: {
          active_30d: number
          active_7d: number
          active_today: number
          hours_7d: number
          hours_total: number
          new_30d: number
          new_7d: number
          users_total: number
        }[]
      }
      admin_user_detail: { Args: { _user: string }; Returns: Json }
      admin_user_progress: {
        Args: never
        Returns: {
          display_name: string
          exam_choice: string
          joined_at: string
          last_studied: string
          sparks: number
          today_seconds: number
          total_seconds: number
          user_id: string
          week_seconds: number
        }[]
      }
      award_badges: { Args: never; Returns: string[] }
      award_study_rewards: {
        Args: { _seconds: number; _user: string }
        Returns: undefined
      }
      can_manage_circle: { Args: { _group: string }; Returns: boolean }
      can_view_learner: { Args: { _user: string }; Returns: boolean }
      circle_visible: { Args: { _group: string }; Returns: boolean }
      claim_ad_saver: { Args: { _day?: string }; Returns: string }
      close_stale_study_sessions: {
        Args: { _user: string }
        Returns: undefined
      }
      community_feed: {
        Args: { _limit: number; _offset: number; _sort: string }
        Returns: {
          id: string
          score: number
        }[]
      }
      complete_onboarding: {
        Args: {
          _date: string
          _exam: string
          _goal: number
          _skip?: boolean
          _subjects: string[]
        }
        Returns: undefined
      }
      delete_circle_as_admin: {
        Args: { _circle_id: string }
        Returns: undefined
      }
      delete_or_shorten_study_session: {
        Args: { _id: string; _new_seconds: number }
        Returns: number
      }
      discard_study_session: { Args: { _timer_id: string }; Returns: undefined }
      ensure_profile: { Args: never; Returns: undefined }
      export_my_data: { Args: never; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      heartbeat_study_session: {
        Args: { _timer_id: string }
        Returns: undefined
      }
      is_member: { Args: { _group: string; _user: string }; Returns: boolean }
      is_silenced: { Args: { _user: string }; Returns: boolean }
      is_staff: { Args: never; Returns: boolean }
      join_circle_invite: { Args: { _token: string }; Returns: string }
      leaderboard: {
        Args: { _period: string; _user_ids?: string[] }
        Returns: {
          flame: number
          seconds: number
          spark_days: number
          sparks: number
          user_id: string
        }[]
      }
      leaderboard_with_movement: {
        Args: { _period: string; _user_ids?: string[] }
        Returns: {
          flame: number
          previous_rank: number
          seconds: number
          spark_days: number
          sparks: number
          user_id: string
        }[]
      }
      link_session_task: {
        Args: { _task_id: string; _timer_id: string }
        Returns: undefined
      }
      live_focus_sessions: {
        Args: never
        Returns: {
          started_at: string
          subject: string
          user_id: string
        }[]
      }
      log_manual_study_session: {
        Args: {
          _day: string
          _seconds: number
          _started_time?: string
          _subject: string
        }
        Returns: string
      }
      log_offline_study_session: {
        Args: {
          _day: string
          _seconds: number
          _started_time?: string
          _subject: string
        }
        Returns: string
      }
      log_study_session:
        | {
            Args: {
              _mode: string
              _seconds: number
              _subject: string
              _timer_id: string
            }
            Returns: number
          }
        | {
            Args: {
              _chapter_key: string
              _exam_key: string
              _mode: string
              _seconds: number
              _subject: string
              _timer_id: string
            }
            Returns: number
          }
      moderate_user: {
        Args: { _action: string; _user: string }
        Returns: undefined
      }
      my_chapter_totals: {
        Args: { _exam: string }
        Returns: {
          chapter_key: string
          seconds: number
        }[]
      }
      my_daily_totals: {
        Args: { _days?: number; _tz?: string }
        Returns: {
          day: string
          seconds: number
        }[]
      }
      my_stats: {
        Args: { _tz?: string }
        Returns: {
          best_streak: number
          current_streak: number
          month_seconds: number
          saved_days: number
          saver_ready: boolean
          study_days: number
          today_seconds: number
          total_seconds: number
          week_seconds: number
        }[]
      }
      owner_ids: { Args: never; Returns: string[] }
      period_start: { Args: { _period: string }; Returns: string }
      prepare_account_deletion: { Args: { _user: string }; Returns: undefined }
      preview_circle_invite: {
        Args: { _token: string }
        Returns: {
          description: string
          id: string
          name: string
        }[]
      }
      progress_daily_quest: {
        Args: { _amount?: number; _quest_id: string }
        Returns: {
          awarded: number
          current: number
          is_completed: boolean
          target: number
        }[]
      }
      record_study_activity: { Args: { _timer_id: string }; Returns: undefined }
      send_feedback: {
        Args: {
          _anonymous?: boolean
          _body: string
          _kind: string
          _page?: string
        }
        Returns: string
      }
      start_study_timer: { Args: never; Returns: string }
      study_calendar: {
        Args: { _month: string }
        Returns: {
          day: string
          seconds: number
          session_count: number
        }[]
      }
      study_day_detail: {
        Args: { _day: string }
        Returns: {
          seconds: number
          session_count: number
          subject: string
        }[]
      }
      study_timeline: {
        Args: { _day: string; _tz?: string }
        Returns: {
          ended_at: string
          id: string
          seconds: number
          started_at: string
          subject: string
        }[]
      }
      subject_breakdown: {
        Args: { _period: string; _user_id: string }
        Returns: {
          seconds: number
          subject: string
        }[]
      }
      sync_daily_quests: { Args: never; Returns: undefined }
      telegram_url: { Args: never; Returns: string }
      track_material_open: { Args: { _id: string }; Returns: undefined }
      use_streak_freeze: { Args: { _day?: string }; Returns: string }
      user_tz: { Args: { _user: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
