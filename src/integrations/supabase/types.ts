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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      albums: {
        Row: {
          author_id: string
          cover_path: string | null
          created_at: string
          description: string | null
          id: string
          price_eur: number
          title: string
          tracks: Json
          updated_at: string
        }
        Insert: {
          author_id: string
          cover_path?: string | null
          created_at?: string
          description?: string | null
          id?: string
          price_eur?: number
          title: string
          tracks?: Json
          updated_at?: string
        }
        Update: {
          author_id?: string
          cover_path?: string | null
          created_at?: string
          description?: string | null
          id?: string
          price_eur?: number
          title?: string
          tracks?: Json
          updated_at?: string
        }
        Relationships: []
      }
      atelier_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          kind: string
          room: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          kind: string
          room?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          kind?: string
          room?: string
          user_id?: string
        }
        Relationships: []
      }
      book_downloads: {
        Row: {
          book_id: string
          buyer_id: string
          created_at: string
          id: string
          ip: string | null
        }
        Insert: {
          book_id: string
          buyer_id: string
          created_at?: string
          id?: string
          ip?: string | null
        }
        Update: {
          book_id?: string
          buyer_id?: string
          created_at?: string
          id?: string
          ip?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "book_downloads_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      book_purchases: {
        Row: {
          amount_eur: number
          book_id: string
          buyer_id: string
          created_at: string
          downloads_used: number
          id: string
        }
        Insert: {
          amount_eur?: number
          book_id: string
          buyer_id: string
          created_at?: string
          downloads_used?: number
          id?: string
        }
        Update: {
          amount_eur?: number
          book_id?: string
          buyer_id?: string
          created_at?: string
          downloads_used?: number
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_purchases_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      books: {
        Row: {
          cover_path: string | null
          created_at: string
          description: string | null
          file_path: string
          id: string
          max_downloads: number
          owner_id: string
          price_eur: number
          title: string
          updated_at: string
        }
        Insert: {
          cover_path?: string | null
          created_at?: string
          description?: string | null
          file_path: string
          id?: string
          max_downloads?: number
          owner_id: string
          price_eur?: number
          title: string
          updated_at?: string
        }
        Update: {
          cover_path?: string | null
          created_at?: string
          description?: string | null
          file_path?: string
          id?: string
          max_downloads?: number
          owner_id?: string
          price_eur?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          post_id: string
        }
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          post_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          updated_at: string
          user_a: string
          user_b: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          updated_at?: string
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          updated_at?: string
          user_a?: string
          user_b?: string
        }
        Relationships: []
      }
      course_sessions: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          duration_minutes: number
          id: string
          is_published: boolean
          kind: string
          level: string
          location: string | null
          starts_at: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_minutes?: number
          id?: string
          is_published?: boolean
          kind: string
          level?: string
          location?: string | null
          starts_at: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_minutes?: number
          id?: string
          is_published?: boolean
          kind?: string
          level?: string
          location?: string | null
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      direct_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
          updated_at: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
          updated_at?: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "direct_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      directory_profiles: {
        Row: {
          avatar_emoji: string | null
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          id: string
          is_premium_artist: boolean
          is_premium_fan: boolean
          profile_type: string | null
          username: string | null
        }
        Insert: {
          avatar_emoji?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          is_premium_artist?: boolean
          is_premium_fan?: boolean
          profile_type?: string | null
          username?: string | null
        }
        Update: {
          avatar_emoji?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          is_premium_artist?: boolean
          is_premium_fan?: boolean
          profile_type?: string | null
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "directory_profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "directory_profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_registrations: {
        Row: {
          created_at: string
          email: string
          event_id: string
          full_name: string
          id: string
          message: string | null
          phone: string | null
          seats: number
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          event_id: string
          full_name: string
          id?: string
          message?: string | null
          phone?: string | null
          seats?: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          event_id?: string
          full_name?: string
          id?: string
          message?: string | null
          phone?: string | null
          seats?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          address: string | null
          author_id: string
          capacity: number
          created_at: string
          description: string | null
          ends_at: string | null
          id: string
          is_published: boolean
          location: string | null
          poster_path: string | null
          price_eur: number
          starts_at: string
          title: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          author_id: string
          capacity?: number
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          is_published?: boolean
          location?: string | null
          poster_path?: string | null
          price_eur?: number
          starts_at: string
          title: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          author_id?: string
          capacity?: number
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          is_published?: boolean
          location?: string | null
          poster_path?: string | null
          price_eur?: number
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      favorites: {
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
            foreignKeyName: "favorites_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          actor_label: string
          created_at: string
          id: string
          metadata: Json | null
          new_status: string | null
          previous_status: string | null
          reason: string | null
          target_id: string
          target_label: string | null
          target_type: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          actor_label?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          new_status?: string | null
          previous_status?: string | null
          reason?: string | null
          target_id: string
          target_label?: string | null
          target_type: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_label?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          new_status?: string | null
          previous_status?: string | null
          reason?: string | null
          target_id?: string
          target_label?: string | null
          target_type?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_eur: number
          created_at: string
          currency: string
          id: string
          kind: string
          metadata: Json
          provider: string
          provider_ref: string | null
          status: string
          target_id: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          amount_eur: number
          created_at?: string
          currency?: string
          id?: string
          kind: string
          metadata?: Json
          provider?: string
          provider_ref?: string | null
          status?: string
          target_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount_eur?: number
          created_at?: string
          currency?: string
          id?: string
          kind?: string
          metadata?: Json
          provider?: string
          provider_ref?: string | null
          status?: string
          target_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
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
      post_premium_body: {
        Row: {
          body: string
          created_at: string
          post_id: string
          updated_at: string
        }
        Insert: {
          body: string
          created_at?: string
          post_id: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          post_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_premium_body_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_unlocks: {
        Row: {
          post_id: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          post_id: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          post_id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_unlocks_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string
          content: string | null
          cover_path: string | null
          created_at: string
          hidden: boolean
          id: string
          media_path: string | null
          premium: boolean
          price_eur: number
          title: string
          type: Database["public"]["Enums"]["media_type"]
          updated_at: string
        }
        Insert: {
          author_id: string
          content?: string | null
          cover_path?: string | null
          created_at?: string
          hidden?: boolean
          id?: string
          media_path?: string | null
          premium?: boolean
          price_eur?: number
          title: string
          type: Database["public"]["Enums"]["media_type"]
          updated_at?: string
        }
        Update: {
          author_id?: string
          content?: string | null
          cover_path?: string | null
          created_at?: string
          hidden?: boolean
          id?: string
          media_path?: string | null
          premium?: boolean
          price_eur?: number
          title?: string
          type?: Database["public"]["Enums"]["media_type"]
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_emoji: string | null
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string
          id: string
          is_premium_artist: boolean
          is_premium_fan: boolean
          onboarded: boolean
          preferred_currency: string
          premium_artist_since: string | null
          premium_fan_since: string | null
          profile_type: string | null
          trial_ends_at: string | null
          trial_started_at: string | null
          updated_at: string
          username: string | null
          wallet_balance_eur: number
        }
        Insert: {
          avatar_emoji?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          id: string
          is_premium_artist?: boolean
          is_premium_fan?: boolean
          onboarded?: boolean
          preferred_currency?: string
          premium_artist_since?: string | null
          premium_fan_since?: string | null
          profile_type?: string | null
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
          username?: string | null
          wallet_balance_eur?: number
        }
        Update: {
          avatar_emoji?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          id?: string
          is_premium_artist?: boolean
          is_premium_fan?: boolean
          onboarded?: boolean
          preferred_currency?: string
          premium_artist_since?: string | null
          premium_fan_since?: string | null
          profile_type?: string | null
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
          username?: string | null
          wallet_balance_eur?: number
        }
        Relationships: []
      }
      reel_likes: {
        Row: {
          created_at: string
          reel_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          reel_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          reel_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reel_likes_reel_id_fkey"
            columns: ["reel_id"]
            isOneToOne: false
            referencedRelation: "reels"
            referencedColumns: ["id"]
          },
        ]
      }
      reels: {
        Row: {
          caption: string | null
          created_at: string
          duration_seconds: number
          id: string
          likes_count: number
          updated_at: string
          user_id: string
          video_path: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          duration_seconds: number
          id?: string
          likes_count?: number
          updated_at?: string
          user_id: string
          video_path: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          duration_seconds?: number
          id?: string
          likes_count?: number
          updated_at?: string
          user_id?: string
          video_path?: string
        }
        Relationships: []
      }
      ticket_types: {
        Row: {
          created_at: string
          description: string | null
          event_id: string
          id: string
          name: string
          price_eur: number
          quota: number
          sales_end: string | null
          sales_start: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          event_id: string
          id?: string
          name: string
          price_eur?: number
          quota?: number
          sales_end?: string | null
          sales_start?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          event_id?: string
          id?: string
          name?: string
          price_eur?: number
          quota?: number
          sales_end?: string | null
          sales_start?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_types_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          amount_eur: number
          buyer_id: string
          code: string
          created_at: string
          event_id: string
          holder_name: string | null
          id: string
          payment_id: string | null
          status: string
          ticket_type_id: string | null
          updated_at: string
          used_at: string | null
          validated_by: string | null
        }
        Insert: {
          amount_eur?: number
          buyer_id: string
          code?: string
          created_at?: string
          event_id: string
          holder_name?: string | null
          id?: string
          payment_id?: string | null
          status?: string
          ticket_type_id?: string | null
          updated_at?: string
          used_at?: string | null
          validated_by?: string | null
        }
        Update: {
          amount_eur?: number
          buyer_id?: string
          code?: string
          created_at?: string
          event_id?: string
          holder_name?: string | null
          id?: string
          payment_id?: string | null
          status?: string
          ticket_type_id?: string | null
          updated_at?: string
          used_at?: string | null
          validated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tickets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_ticket_type_id_fkey"
            columns: ["ticket_type_id"]
            isOneToOne: false
            referencedRelation: "ticket_types"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount_eur: number
          amount_in_currency: number | null
          artist_id: string | null
          created_at: string
          currency: string
          id: string
          kind: string
          method: string | null
          payer_id: string | null
          post_id: string | null
        }
        Insert: {
          amount_eur?: number
          amount_in_currency?: number | null
          artist_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          kind: string
          method?: string | null
          payer_id?: string | null
          post_id?: string | null
        }
        Update: {
          amount_eur?: number
          amount_in_currency?: number | null
          artist_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          kind?: string
          method?: string | null
          payer_id?: string | null
          post_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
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
          avatar_emoji: string | null
          avatar_url: string | null
          bio: string | null
          created_at: string | null
          display_name: string | null
          id: string | null
          username: string | null
        }
        Insert: {
          avatar_emoji?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          display_name?: string | null
          id?: string | null
          username?: string | null
        }
        Update: {
          avatar_emoji?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          display_name?: string | null
          id?: string | null
          username?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      checkout_confirm: {
        Args: { _payment_id: string; _provider_ref?: string; _user_id: string }
        Returns: Json
      }
      checkout_start: {
        Args: {
          _currency?: string
          _kind: string
          _provider?: string
          _qty?: number
          _target_id: string
          _user_id: string
        }
        Returns: {
          amount_eur: number
          payment_id: string
        }[]
      }
      has_post_access: { Args: { _post_id: string }; Returns: boolean }
      resolve_price: {
        Args: { _kind: string; _qty: number; _target_id: string }
        Returns: number
      }
      svc_complete_onboarding: {
        Args: { _profile_type: string; _user_id: string }
        Returns: Json
      }
      svc_delete_user_account: { Args: { _user_id: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "slameur" | "chanteur" | "fan"
      media_type: "text" | "audio" | "video"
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
      app_role: ["admin", "slameur", "chanteur", "fan"],
      media_type: ["text", "audio", "video"],
    },
  },
} as const
