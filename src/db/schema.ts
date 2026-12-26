import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  primaryKey,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import type { QuestionOption, AnswerMeta, PerModuleStats } from '../lib/types';

// 1. Master Katalog Modul Tes (TWK, TIU, TKP, SHL, TOEFL, IELTS, IT, dll.)
export const modules = pgTable('modules', {
  id: text('id').primaryKey(), // e.g., 'twk', 'tiu-numerik', 'it-sql'
  name: text('name').notNull(),
  category: text('category').notNull(), // 'CPNS' | 'Kognitif & CPNS' | 'Corporate & BUMN' | 'Bahasa Inggris' | 'Teknis IT'
  scoringMode: text('scoring_mode').notNull().default('binary'), // 'binary' | 'weighted'
  defaultMins: integer('default_mins').notNull().default(10),
  description: text('description').notNull(),
  icon: text('icon').notNull().default('book-open'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. Passages (Bacaan Panjang TOEFL/IELTS, Tabel SHL, atau Audio Listening)
export const passages = pgTable('passages', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  contentType: text('content_type').notNull().default('text'), // 'text' | 'table' | 'audio'
  content: text('content').notNull(),
  imageUrl: text('image_url'),
  audioUrl: text('audio_url'),
  sourceBatch: text('source_batch').default('builtin-v1'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. Bank Soal Terpusat (Mendukung Gambar, SVG, Kode, Audio, 4 Tipe Soal, & Anti-Duplikat)
export const questions = pgTable(
  'questions',
  {
    id: text('id').primaryKey(),
    moduleId: text('module_id')
      .notNull()
      .references(() => modules.id, { onDelete: 'cascade' }),
    passageId: text('passage_id').references(() => passages.id, {
      onDelete: 'set null',
    }),
    questionType: text('question_type').notNull().default('single_choice'), // 'single_choice' | 'weighted_choice' | 'multi_select' | 'short_answer'
    subtopic: text('subtopic').default('Umum'),
    difficulty: text('difficulty').notNull().default('medium'), // 'easy' | 'medium' | 'hard'
    prompt: text('prompt').notNull(),
    codeSnippet: text('code_snippet'),
    imageUrl: text('image_url'),
    visualSvg: text('visual_svg'),
    audioScript: text('audio_script'),
    audioUrl: text('audio_url'),
    optionsJson: jsonb('options_json').$type<QuestionOption[]>().notNull().default([]),
    correctKey: text('correct_key'), // untuk single_choice / weighted_choice (kunci poin tertinggi)
    answerMetaJson: jsonb('answer_meta_json').$type<AnswerMeta | null>(), // untuk multi_select / short_answer
    explanation: text('explanation').notNull(),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    sourceBatch: text('source_batch').notNull().default('builtin-v1'),
    contentHash: text('content_hash').notNull(), // SHA-256 untuk cegah duplikat saat bulk import
    status: text('status').notNull().default('published'), // 'draft' | 'published'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('questions_content_hash_idx').on(table.contentHash),
    index('questions_module_status_idx').on(table.moduleId, table.status),
    index('questions_source_batch_idx').on(table.sourceBatch),
  ]
);

// 4. Target Profiles (Preset Instansi seperti Bank BTN/Mandiri/CPNS + Custom Group User)
export const targetProfiles = pgTable('target_profiles', {
  id: text('id').primaryKey(),
  userId: text('user_id').default('default-user'),
  name: text('name').notNull(),
  badge: text('badge').notNull().default('Custom Grup'),
  color: text('color').notNull().default('blue'),
  description: text('description').notNull(),
  passingNote: text('passing_note'),
  isCustom: boolean('is_custom').notNull().default(false),
  simulatorsJson: jsonb('simulators_json').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 5. Relasi Many-to-Many Target <-> Modul
export const targetModules = pgTable(
  'target_modules',
  {
    targetId: text('target_id')
      .notNull()
      .references(() => targetProfiles.id, { onDelete: 'cascade' }),
    moduleId: text('module_id')
      .notNull()
      .references(() => modules.id, { onDelete: 'cascade' }),
    stageOrder: integer('stage_order').notNull().default(1),
  },
  (table) => [primaryKey({ columns: [table.targetId, table.moduleId] })]
);

// 6. Riwayat Sesi Ujian / Tryout
export const examAttempts = pgTable(
  'exam_attempts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().default('default-user'),
    targetId: text('target_id'),
    title: text('title').notNull(),
    mode: text('mode').notNull(), // 'study' | 'tryout' | 'mistake_drill'
    moduleIdsJson: jsonb('module_ids_json').$type<string[]>().notNull(),
    earnedScore: integer('earned_score').notNull(),
    maxScore: integer('max_score').notNull(),
    correctCount: integer('correct_count').notNull(),
    totalQuestions: integer('total_questions').notNull(),
    accuracyPct: integer('accuracy_pct').notNull(),
    durationSec: integer('duration_sec').notNull(),
    perModuleJson: jsonb('per_module_json').$type<Record<string, PerModuleStats>>().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('exam_attempts_user_date_idx').on(table.userId, table.createdAt)]
);

// 7. Detail Jawaban per Soal (untuk Bank Kesalahan / Spaced Repetition)
export const attemptAnswers = pgTable(
  'attempt_answers',
  {
    id: text('id').primaryKey(),
    attemptId: text('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    questionId: text('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    moduleId: text('module_id').notNull(),
    subtopic: text('subtopic').default('Umum'),
    userAnswerJson: jsonb('user_answer_json').$type<string | string[] | null>(),
    earnedPoints: integer('earned_points').notNull().default(0),
    maxPoints: integer('max_points').notNull().default(5),
    isCorrect: boolean('is_correct').notNull().default(false),
    timeSpentSec: integer('time_spent_sec').default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('attempt_answers_attempt_idx').on(table.attemptId),
    index('attempt_answers_mistakes_idx').on(table.isCorrect, table.moduleId),
  ]
);

// 8. Log Arena Simulator (Kraepelin, GBA, In-Tray, IELTS Writing/Speaking)
export const simulatorLogs = pgTable(
  'simulator_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().default('default-user'),
    simulatorType: text('simulator_type').notNull(), // 'kraepelin' | 'gba_memory' | 'gba_stroop' | 'intray' | 'ielts_writing'
    summaryScore: integer('summary_score').notNull().default(0),
    payloadJson: jsonb('payload_json').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('simulator_logs_user_type_idx').on(table.userId, table.simulatorType)]
);

// 9. Better Auth Tables (nama export wajib: user, session, account, verification)
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  role: text('role').notNull().default('user'), // 'user' | 'admin'
  activeTargetId: text('active_target_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
});

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 10. Catatan Belajar Pribadi per User
export const studyNotes = pgTable(
  'study_notes',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    moduleId: text('module_id').references(() => modules.id, {
      onDelete: 'set null',
    }),
    questionId: text('question_id').references(() => questions.id, {
      onDelete: 'set null',
    }),
    title: text('title').notNull(),
    content: text('content').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('study_notes_user_updated_idx').on(table.userId, table.updatedAt),
  ]
);
