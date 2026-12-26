export type QuestionType =
  | 'single_choice'
  | 'weighted_choice'
  | 'multi_select'
  | 'short_answer';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface QuestionOption {
  key: string;
  text: string;
  score?: number;
  image_url?: string | null;
}

export interface AnswerMeta {
  acceptedKeys?: string[]; // untuk multi_select (misal ['A', 'C'])
  acceptedTexts?: string[]; // untuk short_answer (case-insensitive)
}

export interface PerModuleStats {
  earned: number;
  max: number;
  correct: number;
  total: number;
}

export interface ImportQuestionPayload {
  id?: string;
  module: string;
  passage_id?: string | null;
  question_type?: QuestionType;
  subtopic?: string;
  difficulty?: DifficultyLevel;
  prompt: string;
  code_snippet?: string | null;
  image_url?: string | null;
  visual_svg?: string | null;
  audio_script?: string | null;
  audio_url?: string | null;
  options?: QuestionOption[];
  correct_key?: string | null;
  answer_meta?: AnswerMeta | null;
  explanation: string;
  tags?: string[];
  source_batch?: string;
  status?: 'draft' | 'published';
}

export interface ModuleDefinition {
  id: string;
  name: string;
  category: string;
  scoringMode: 'binary' | 'weighted';
  defaultMins: number;
  description: string;
  icon: string;
}

export interface SimulatorDefinition {
  id: 'kraepelin' | 'ielts-ws' | 'gba' | 'intray';
  name: string;
  category: string;
  description: string;
  icon: string;
}

export interface TargetProfileDefinition {
  id: string;
  name: string;
  badge: string;
  color: string;
  description: string;
  passingNote: string;
  modules: string[];
  simulators: string[];
}
