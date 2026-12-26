import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { MODULES } from '../data/modules';
import { PRESET_TARGETS } from '../data/targets';
import type { ImportQuestionPayload } from '../lib/types';

function hashQuestion(moduleId: string, prompt: string): string {
  return crypto
    .createHash('sha256')
    .update(`${moduleId}::${prompt.trim().toLowerCase()}`)
    .digest('hex');
}

async function seed() {
  const { db } = await import('./index');
  const { modules, passages, questions, targetProfiles, targetModules } =
    await import('./schema');

  console.log('Seeding Tembus database...');

  // 1. Seed Modules (upsert copywriting & metadata without touching relations)
  for (const m of MODULES) {
    await db
      .insert(modules)
      .values({
        id: m.id,
        name: m.name,
        category: m.category,
        scoringMode: m.scoringMode,
        defaultMins: m.defaultMins,
        description: m.description,
        icon: m.icon,
      })
      .onConflictDoUpdate({
        target: modules.id,
        set: {
          name: m.name,
          category: m.category,
          scoringMode: m.scoringMode,
          defaultMins: m.defaultMins,
          description: m.description,
          icon: m.icon,
        },
      });
  }

  // 2. Seed Preset Target Profiles & Target-Module Relations
  for (const t of PRESET_TARGETS) {
    await db
      .insert(targetProfiles)
      .values({
        id: t.id,
        name: t.name,
        badge: t.badge,
        color: t.color,
        description: t.description,
        passingNote: t.passingNote,
        isCustom: false,
        simulatorsJson: t.simulators,
      })
      .onConflictDoUpdate({
        target: targetProfiles.id,
        set: {
          name: t.name,
          badge: t.badge,
          color: t.color,
          description: t.description,
          passingNote: t.passingNote,
          simulatorsJson: t.simulators,
        },
      });

    for (let i = 0; i < t.modules.length; i++) {
      await db
        .insert(targetModules)
        .values({
          targetId: t.id,
          moduleId: t.modules[i],
          stageOrder: i + 1,
        })
        .onConflictDoNothing();
    }
  }

  // 3. Seed Passages & Questions from JSON (idempotent via content_hash)
  const raw = fs.readFileSync(
    path.join(process.cwd(), 'src/data/seed-questions.json'),
    'utf-8'
  );
  const data = JSON.parse(raw) as {
    passages?: Array<{
      id: string;
      title: string;
      content_type?: string;
      content: string;
      image_url?: string | null;
      audio_url?: string | null;
    }>;
    questions: ImportQuestionPayload[];
  };

  for (const p of data.passages ?? []) {
    await db
      .insert(passages)
      .values({
        id: p.id,
        title: p.title,
        contentType: p.content_type ?? 'text',
        content: p.content,
        imageUrl: p.image_url ?? null,
        audioUrl: p.audio_url ?? null,
      })
      .onConflictDoNothing();
  }

  let insertedCount = 0;
  let skippedCount = 0;
  for (let i = 0; i < data.questions.length; i++) {
    const q = data.questions[i];
    const contentHash = hashQuestion(q.module, q.prompt);
    const res = await db
      .insert(questions)
      .values({
        id: q.id ?? `q_${contentHash.slice(0, 12)}`,
        moduleId: q.module,
        passageId: q.passage_id ?? null,
        questionType: q.question_type ?? 'single_choice',
        subtopic: q.subtopic ?? 'Umum',
        difficulty: q.difficulty ?? 'medium',
        prompt: q.prompt,
        codeSnippet: q.code_snippet ?? null,
        imageUrl: q.image_url ?? null,
        visualSvg: q.visual_svg ?? null,
        audioScript: q.audio_script ?? null,
        audioUrl: q.audio_url ?? null,
        optionsJson: q.options ?? [],
        correctKey: q.correct_key ?? null,
        answerMetaJson: q.answer_meta ?? null,
        explanation: q.explanation,
        tags: q.tags ?? [],
        sourceBatch: q.source_batch ?? 'builtin-v1',
        contentHash,
        status: q.status ?? 'published',
      })
      .onConflictDoNothing()
      .returning({ id: questions.id });

    if (res.length > 0) insertedCount++;
    else skippedCount++;
  }

  console.log(
    `Seed selesai! (${MODULES.length} modul, ${PRESET_TARGETS.length} target, ${data.passages?.length ?? 0} passage, ${insertedCount} soal baru, ${skippedCount} duplikat dilewati).`
  );
}

seed().catch((err) => {
  console.error('Seed gagal:', err);
  process.exit(1);
});
