export type Role = 'owner' | 'employee';
export type Language = 'ur' | 'roman_ur' | 'en';
export type Readiness = 'in_training' | 'suggested_ready' | 'ready' | 'needs_more_training';

export interface User {
  id: string;
  business_id: string;
  name: string;
  email: string;
  role: Role;
  preferred_language: Language;
  job_title: string | null;
  readiness_status: Readiness;
  is_sample: boolean;
  photo_url: string | null;
  phone: string | null;
}

export type Industry = 'retail_clothing' | 'electronics' | 'restaurant' | 'pharmacy' | 'salon' | 'general';

export interface Business {
  id: string;
  name: string;
  industry: Industry;
  city: string | null;
  logo_url: string | null;
  code: string;
  is_sample: boolean;
  owner_name?: string | null;
  policy_count?: number;
}

export interface Policy {
  id: string;
  title: string;
  source: 'typed' | 'upload';
  raw_text: string;
  is_sample: boolean;
  chunk_count: number;
  created_at: string;
}

export interface Persona {
  name: string;
  mood: string;
  goal: string;
  difficulty: string;
}

export type ScenarioStatus = 'pending_approval' | 'approved' | 'rejected';

export interface Scenario {
  id: string;
  type: string;
  title: string;
  situation_ur: string;
  situation_roman: string;
  persona: Persona;
  expected_behaviour: string[];
  policy_quotes: string[];
  status: ScenarioStatus;
  is_sample: boolean;
  approved_at: string | null;
  created_at: string;
  best_score?: number | null;
  video_completed?: boolean;
}

export interface ScenarioType {
  type: string;
  label: string;
  mode: 'urdu_roleplay' | 'english_practice';
}

export interface ChatMessage {
  id: string;
  role: 'ai' | 'employee';
  display_text: string;
  speak_text?: string | null;
  transcript_raw?: string | null;
  created_at: string;
}

export interface TrainingSession {
  id: string;
  scenario_id: string;
  mode: 'urdu_roleplay' | 'english_practice';
  input_mode: 'text' | 'voice' | 'video';
  language: Language;
  status: 'active' | 'completed' | 'evaluated';
  video_url?: string | null;
}

export interface SessionStart {
  session: TrainingSession;
  scenario: Scenario;
  messages: ChatMessage[];
  audioUrl?: string | null;
}

export interface TurnResult {
  employeeTranscript: string;
  employeeMessage: ChatMessage;
  aiReply: { display_text: string; speak_text: string };
  aiMessage: ChatMessage;
  audioUrl?: string | null;
  done: boolean;
}

export interface RubricItem {
  criterion: string;
  score: number;
  max: number;
  comment: string;
}

export interface EnglishFeedback {
  corrections: { original: string; corrected: string; why: string }[];
  vocabulary: { word: string; meaning: string; example: string }[];
  fluency_note?: string | null;
  cefr_level: string;
  next_step: string;
}

export interface Evaluation {
  overall_score: number;
  rubric: RubricItem[];
  strengths: string[];
  improvements: string[];
  better_reply_example: string;
  policy_violations: { what: string; policy_quote: string }[];
  english_feedback: EnglishFeedback | null;
  readiness_suggestion: 'suggested_ready' | 'needs_more_training' | null;
}

export interface SessionResult {
  session: TrainingSession;
  scenario: Scenario;
  messages: ChatMessage[];
  evaluation: Evaluation | null;
}

export interface EmployeeSummary {
  id: string;
  name: string;
  email: string;
  job_title: string | null;
  preferred_language: Language;
  readiness_status: Readiness;
  is_sample: boolean;
  photo_url: string | null;
  pin: string | null;
  sessions_total: number;
  sessions_evaluated: number;
  avg_score: number | null;
  last_score: number | null;
}

export interface EmployeeProgress {
  employee: User;
  sessions: {
    id: string;
    mode: string;
    input_mode: string;
    status: string;
    started_at: string;
    scenario_id: string;
    scenario_title: string;
    scenario_type: string;
    overall_score: number | null;
    policy_violations: { what: string; policy_quote: string }[] | null;
    readiness_suggestion: string | null;
    video_url: string | null;
  }[];
  weakestCriteria: { criterion: string; pct: number; n: number }[];
  topics: { topic: string; avg_score: number; n: number }[];
}

export interface Overview {
  employees: number;
  employees_trained: number;
  sessions_evaluated: number;
  avg_score: number | null;
  scenarios_pending: number;
  scenarios_approved: number;
  awaiting_confirmation: number;
  completion_pct: number;
  weakest_criteria: { criterion: string; pct: number; n: number }[];
  weakest_topics: { topic: string; avg_score: number; n: number }[];
}

export interface StaffInvite {
  employeeId: string;
  name: string;
  pin: string;
  sentBy: 'owner';
  message: string;
  whatsappUrl: string;
}

export interface PracticePriority {
  scenario_id: string;
  title: string;
  note: string;
  best_score: number;
}

export type PolicyLookup =
  | { found: true; display_text: string; speak_text: string; citations: string[] }
  | { found: false; display_text: string; speak_text: string; citations: string[] };

export interface AppConfig {
  aiProvider: 'bedrock' | 'mock';
  voiceProvider: 'aws' | 'browser';
}
