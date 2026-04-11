export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type ConversationStatus = "pending" | "active" | "completed" | "cancelled";
export type ConversationType = "video" | "voice" | "text";
export type MessageType = "text" | "voice_note" | "call_request";
export type ArticleTopic = "technology" | "health" | "travel" | "business" | "culture" | "sports" | "science" | "food" | "small_talk" | "work_life" | "daily_life";

export interface NotificationPreferences {
  welcome_email: boolean;
  call_notifications: boolean;
  weekly_summary: boolean;
  inactive_reminders: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  welcome_email: true,
  call_notifications: true,
  weekly_summary: true,
  inactive_reminders: true,
};

export interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  native_language: string | null;
  cefr_level: CefrLevel | null;
  timezone: string | null;
  bio: string | null;
  available_hours: Record<string, string[]> | null;
  preferred_topics: ArticleTopic[] | null;
  weekly_calls_target: number;
  rating_avg: number;
  total_calls: number;
  is_online: boolean;
  last_seen_at: string | null;
  notification_preferences: NotificationPreferences;
  created_at: string;
  updated_at: string;
}

export interface PlacementTest {
  id: string;
  user_id: string;
  score: number;
  cefr_result: CefrLevel;
  answers: Record<string, unknown>;
  taken_at: string;
  expires_at: string;
}

export interface Conversation {
  id: string;
  caller_id: string;
  callee_id: string;
  started_at: string | null;
  ended_at: string | null;
  duration_seconds: number | null;
  type: ConversationType;
  article_id: string | null;
  jitsi_room: string | null;
  status: ConversationStatus;
  created_at: string;
}

export interface Review {
  id: string;
  conversation_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface Article {
  id: string;
  cefr_level: CefrLevel;
  topic: ArticleTopic;
  title: string;
  body: string;
  vocabulary: VocabularyItem[];
  discussion_questions: string[];
  word_count: number;
  created_at: string;
}

export interface VocabularyItem {
  word: string;
  definition: string;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  type: MessageType;
  read_at: string | null;
  created_at: string;
}

export interface VocabularyBankEntry {
  id: string;
  user_id: string;
  word: string;
  phonetic: string | null;
  part_of_speech: string | null;
  definition: string;
  example: string | null;
  context: string | null;
  looked_up_count: number;
  created_at: string;
}

export interface PlacementQuestion {
  question: string;
  options: [string, string, string, string];
  correct_index: number;
  cefr_level: CefrLevel;
  category: "grammar" | "vocabulary" | "reading" | "usage";
}

// Supabase Database type for createClient<Database>
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { user_id: string };
        Update: Partial<Profile>;
        Relationships: [];
      };
      placement_tests: {
        Row: PlacementTest;
        Insert: Omit<PlacementTest, "id">;
        Update: Partial<PlacementTest>;
        Relationships: [];
      };
      conversations: {
        Row: Conversation;
        Insert: Partial<Conversation> & { caller_id: string; callee_id: string };
        Update: Partial<Conversation>;
        Relationships: [];
      };
      reviews: {
        Row: Review;
        Insert: Omit<Review, "id" | "created_at">;
        Update: Partial<Review>;
        Relationships: [];
      };
      articles: {
        Row: Article;
        Insert: Omit<Article, "id" | "created_at">;
        Update: Partial<Article>;
        Relationships: [];
      };
      messages: {
        Row: Message;
        Insert: Omit<Message, "id" | "created_at">;
        Update: Partial<Message>;
        Relationships: [];
      };
      vocabulary_bank: {
        Row: VocabularyBankEntry;
        Insert: {
          user_id: string;
          word: string;
          phonetic?: string | null;
          part_of_speech?: string | null;
          definition?: string | null;
          example?: string | null;
          context?: string | null;
          looked_up_count?: number;
        };
        Update: {
          user_id?: string;
          word?: string;
          phonetic?: string | null;
          part_of_speech?: string | null;
          definition?: string | null;
          example?: string | null;
          context?: string | null;
          looked_up_count?: number;
        };
        Relationships: [];
      };
    };
    Views: Record<string, { Row: Record<string, unknown>; Relationships: []; }>;
    Functions: Record<string, { Args: Record<string, unknown>; Returns: unknown }>;
    Enums: Record<string, never>;
  };
}
