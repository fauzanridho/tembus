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

interface SeedFileData {
  passages?: Array<{
    id: string;
    title: string;
    content_type?: string;
    content: string;
    image_url?: string | null;
    audio_url?: string | null;
    source_batch?: string;
  }>;
  questions: ImportQuestionPayload[];
}

function collectSeedFiles(): Array<{ name: string; fullPath: string }> {
  const cliArgs = process.argv.slice(2).filter(Boolean);
  if (cliArgs.length > 0) {
    return cliArgs.map((arg) => {
      const fullPath = path.isAbsolute(arg) ? arg : path.resolve(process.cwd(), arg);
      if (!fs.existsSync(fullPath)) {
        throw new Error(`File seed tidak ditemukan: ${fullPath}`);
      }
      return { name: path.relative(process.cwd(), fullPath), fullPath };
    });
  }

  const files: Array<{ name: string; fullPath: string }> = [];
  const seedQuestionsPath = path.join(process.cwd(), 'src/data/seed-questions.json');
  if (fs.existsSync(seedQuestionsPath)) {
    files.push({
      name: 'seed-questions.json',
      fullPath: seedQuestionsPath,
    });
  }

  const banksDir = path.join(process.cwd(), 'src/data/banks');
  if (fs.existsSync(banksDir)) {
    const bankFiles = fs
      .readdirSync(banksDir)
      .filter((f) => f.endsWith('.json'))
      .sort();
    for (const f of bankFiles) {
      files.push({ name: `banks/${f}`, fullPath: path.join(banksDir, f) });
    }
  }

  return files;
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

  // 3. Collect Passages & Questions from CLI args or local JSON files if present
  const files = collectSeedFiles();
  if (files.length === 0) {
    console.log(
      `Seed selesai! (${MODULES.length} modul & ${PRESET_TARGETS.length} target disinkronkan; tidak ada file JSON soal lokal baru yang ditemukan).`
    );
    return;
  }

  const allPassages: NonNullable<SeedFileData['passages']> = [];
  const allQuestions: Array<{ file: string; q: ImportQuestionPayload }> = [];

  for (const file of files) {
    const raw = fs.readFileSync(file.fullPath, 'utf-8');
    const parsed = JSON.parse(raw) as SeedFileData | ImportQuestionPayload[];
    const data: SeedFileData = Array.isArray(parsed)
      ? { questions: parsed }
      : parsed;
    for (const p of data.passages ?? []) {
      allPassages.push(p);
    }
    for (const q of data.questions ?? []) {
      allQuestions.push({ file: file.name, q });
    }
  }

  // Batch insert unique passages
  const seenPassages = new Set<string>();
  const passageValues = allPassages
    .filter((p) => {
      if (seenPassages.has(p.id)) return false;
      seenPassages.add(p.id);
      return true;
    })
    .map((p) => ({
      id: p.id,
      title: p.title,
      contentType: p.content_type ?? 'text',
      content: p.content,
      imageUrl: p.image_url ?? null,
      audioUrl: p.audio_url ?? null,
      sourceBatch: p.source_batch ?? 'builtin-v1',
    }));

  if (passageValues.length > 0) {
    await db.insert(passages).values(passageValues).onConflictDoNothing();
  }

  // Deduplicate questions in-memory by contentHash
  const seenHashes = new Set<string>();
  const questionRows: Array<typeof questions.$inferInsert> = [];
  const perFileCount = new Map<string, number>();
  let inMemoryDupes = 0;

  for (const { file, q } of allQuestions) {
    const contentHash = hashQuestion(q.module, q.prompt);
    if (seenHashes.has(contentHash)) {
      inMemoryDupes++;
      continue;
    }
    seenHashes.add(contentHash);
    perFileCount.set(file, (perFileCount.get(file) ?? 0) + 1);

    questionRows.push({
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
    });
  }

  // Insert questions in fast chunks of 25
  const CHUNK_SIZE = 25;
  let insertedCount = 0;
  for (let i = 0; i < questionRows.length; i += CHUNK_SIZE) {
    const chunk = questionRows.slice(i, i + CHUNK_SIZE);
    const res = await db
      .insert(questions)
      .values(chunk)
      .onConflictDoNothing()
      .returning({ id: questions.id });
    insertedCount += res.length;
  }

  const dbSkipped = questionRows.length - insertedCount;

  console.log('--- Ringkasan File Sumber ---');
  for (const [f, count] of perFileCount.entries()) {
    console.log(`  ${f}: ${count} soal`);
  }
  console.log(
    `Seed selesai! (${MODULES.length} modul, ${PRESET_TARGETS.length} target, ${passageValues.length} passage, ${insertedCount} soal baru masuk, ${dbSkipped + inMemoryDupes} duplikat dilewati).`
  );
}

seed().catch((err) => {
  console.error('Seed gagal:', err);
  process.exit(1);
});
