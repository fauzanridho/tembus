import { NextResponse } from 'next/server';
import { db } from '@/db';
import { modules, targetModules, targetProfiles } from '@/db/schema';
import { slugifyTargetId } from '@/lib/format';
import { getEnrichedTargets } from '@/lib/queries';

export async function GET() {
  try {
    const data = await getEnrichedTargets();
    return NextResponse.json(data);
  } catch (err) {
    console.error('GET /api/targets error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat profil target.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: string;
      badge?: string;
      color?: string;
      description?: string;
      passingNote?: string | null;
      modules?: string[];
      simulators?: string[];
    };

    const name = body.name?.trim();
    const selectedModules = Array.isArray(body.modules)
      ? Array.from(new Set(body.modules.filter((m) => typeof m === 'string' && m.trim())))
      : [];

    if (!name) {
      return NextResponse.json({ error: 'Nama grup target wajib diisi.' }, { status: 400 });
    }
    if (selectedModules.length === 0) {
      return NextResponse.json(
        { error: 'Pilih minimal 1 modul untuk membuat grup target.' },
        { status: 400 }
      );
    }

    const validModules = await db.select({ id: modules.id }).from(modules);
    const validSet = new Set(validModules.map((m) => m.id));
    const filteredModules = selectedModules.filter((id) => validSet.has(id));
    if (filteredModules.length === 0) {
      return NextResponse.json(
        { error: 'Modul yang dipilih tidak ditemukan di katalog.' },
        { status: 400 }
      );
    }

    const allowedSims = new Set(['kraepelin', 'ielts-ws', 'gba', 'intray']);
    const simulators = Array.isArray(body.simulators)
      ? Array.from(new Set(body.simulators.filter((s) => allowedSims.has(s))))
      : [];

    const id = slugifyTargetId(name);
    const targetInsert = db.insert(targetProfiles).values({
      id,
      userId: 'default-user',
      name,
      badge: body.badge?.trim() || 'Custom Grup',
      color: body.color?.trim() || 'indigo',
      description:
        body.description?.trim() ||
        `Paket latihan kustom dengan ${filteredModules.length} modul terpilih.`,
      passingNote: body.passingNote?.trim() || null,
      isCustom: true,
      simulatorsJson: simulators,
    });

    const relInserts = filteredModules.map((moduleId, idx) =>
      db.insert(targetModules).values({
        targetId: id,
        moduleId,
        stageOrder: idx + 1,
      })
    );

    await db.batch([targetInsert, ...relInserts]);

    return NextResponse.json(
      {
        id,
        name,
        badge: body.badge?.trim() || 'Custom Grup',
        color: body.color?.trim() || 'indigo',
        moduleIds: filteredModules,
        simulators,
        isCustom: true,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/targets error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan grup target kustom.' },
      { status: 500 }
    );
  }
}
