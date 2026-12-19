// Database types for the schema in supabase/migrations.
// Hand-written to match the migrations. Once the Supabase project exists, regenerate with:
//   npx supabase gen types typescript --project-id <id> > src/lib/supabase/types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type AttemptContext = "diagnostic" | "practice" | "post_test";
export type SessionType = "diagnostic" | "practice" | "post_test";
export type AiLogKind = "hint" | "explanation";

type Table<Row, Required extends keyof Row, Optional extends keyof Row = Exclude<keyof Row, Required>> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Pick<Row, Optional>>;
  Update: Partial<Row>;
  Relationships: [];
};

export type FacilitatorRow = {
  id: string;
  email: string;
  name: string | null;
  organisation: string | null;
  created_at: string;
};
export type GroupRow = {
  id: string;
  facilitator_id: string;
  name: string;
  created_at: string;
  post_test_open: boolean;
  assigned_topic_id: number | null;
};
export type PupilRow = { id: string; group_id: string; code: string; display_label: string; created_at: string };
export type TopicRow = { id: number; slug: string; name: string; sort_order: number };
export type TemplateRow = {
  id: string;
  topic_id: number;
  difficulty: number;
  generator_key: string;
  explanation_style: string | null;
  active: boolean;
};
export type SessionRow = {
  id: string;
  pupil_id: string;
  type: SessionType;
  started_at: string;
  completed_at: string | null;
  score: number | null;
};
export type AttemptRow = {
  id: string;
  pupil_id: string;
  session_id: string | null;
  template_id: string;
  params: Json;
  answer_given: string;
  correct: boolean;
  hints_used: number;
  ms_taken: number | null;
  context: AttemptContext;
  created_at: string;
  session_item_id: string | null;
};
export type MasteryRow = {
  pupil_id: string;
  topic_id: number;
  score: number;
  attempts_count: number;
  updated_at: string;
};
export type AiLogRow = {
  id: string;
  attempt_id: string | null;
  kind: AiLogKind;
  prompt: string;
  output: string;
  created_at: string;
};

export type SessionItemRow = {
  id: string;
  session_id: string;
  position: number;
  template_id: string;
  topic_id: number;
  difficulty: number;
  params: Json;
  hints_served: number;
  shown_at: string | null;
  created_at: string;
};
export type DemoAccountRow = { user_id: string; created_at: string };
export type AiCacheRow = { cache_key: string; kind: AiLogKind; output: Json; created_at: string };

export type Database = {
  public: {
    Tables: {
      facilitators: Table<FacilitatorRow, "id" | "email">;
      groups: Table<GroupRow, "facilitator_id" | "name">;
      pupils: Table<PupilRow, "group_id" | "code" | "display_label">;
      topics: Table<TopicRow, "id" | "slug" | "name" | "sort_order">;
      templates: Table<TemplateRow, "topic_id" | "difficulty" | "generator_key">;
      sessions: Table<SessionRow, "pupil_id" | "type">;
      attempts: Table<AttemptRow, "pupil_id" | "template_id" | "params" | "answer_given" | "correct" | "context">;
      mastery: Table<MasteryRow, "pupil_id" | "topic_id">;
      ai_logs: Table<AiLogRow, "kind" | "prompt" | "output">;
      session_items: Table<
        SessionItemRow,
        "session_id" | "position" | "template_id" | "topic_id" | "difficulty" | "params"
      >;
      ai_cache: Table<AiCacheRow, "cache_key" | "kind" | "output">;
      demo_accounts: Table<DemoAccountRow, "user_id">;
    };
    Views: { [_ in never]: never };
    Functions: {
      is_my_pupil: { Args: { p_pupil_id: string }; Returns: boolean };
    };
    Enums: {
      attempt_context: AttemptContext;
      session_type: SessionType;
      ai_log_kind: AiLogKind;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
