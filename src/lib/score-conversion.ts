import type { PerModuleStats } from './types';

export interface SubtestVerdict {
  id: string;
  label: string;
  rawText: string;
  scaledText: string;
  thresholdText: string;
  passed: boolean;
}

export interface ConversionCardData {
  id:
    | 'skd-cpns'
    | 'toefl-itp'
    | 'ielts-reading'
    | 'toeic-business'
    | 'rbb-bumn'
    | 'odp-corporate';
  title: string;
  subtitle: string;
  headlineLabel: string;
  headlineValue: string;
  verdictLabel: string;
  passed: boolean;
  isPartialProjection?: boolean;
  subtests: SubtestVerdict[];
  footnote?: string;
}

const NON_SKD_TARGETS = new Set([
  'btn-odp-it',
  'mandiri-odp-it',
  'rbb-bumn',
  'mnc-global',
  'pcpm-bi',
  'pcam-ojk',
  'bflp-bri-it',
  'odp-bni-it',
  'itdp-bsi',
]);

function aggregateModules(
  perModule: Record<string, PerModuleStats>,
  moduleIds: string[]
): PerModuleStats {
  let earned = 0;
  let max = 0;
  let correct = 0;
  let total = 0;

  for (const id of moduleIds) {
    const st = perModule[id];
    if (!st) continue;
    earned += st.earned;
    max += st.max;
    correct += st.correct;
    total += st.total;
  }

  return { earned, max, correct, total };
}

function mapIeltsReadingBand(accuracyPct: number): number {
  if (accuracyPct >= 95) return 9.0;
  if (accuracyPct >= 88) return 8.5;
  if (accuracyPct >= 80) return 8.0;
  if (accuracyPct >= 73) return 7.5;
  if (accuracyPct >= 65) return 7.0;
  if (accuracyPct >= 55) return 6.5;
  if (accuracyPct >= 45) return 6.0;
  if (accuracyPct >= 35) return 5.5;
  if (accuracyPct >= 25) return 5.0;
  if (accuracyPct >= 15) return 4.5;
  return 4.0;
}

export function computeScoreConversions(
  perModule: Record<string, PerModuleStats> | null | undefined,
  targetId?: string | null
): ConversionCardData[] {
  if (!perModule) return [];
  const moduleKeys = Object.keys(perModule).filter(
    (k) => (perModule[k]?.max ?? 0) > 0
  );
  if (moduleKeys.length === 0) return [];

  const cards: ConversionCardData[] = [];

  // 1. SKD CPNS
  const hasTwk = moduleKeys.includes('twk');
  const hasTkp = moduleKeys.includes('tkp');
  const tiuKeys = moduleKeys.filter((k) => k.startsWith('tiu-'));
  const hasOnlyTiu =
    tiuKeys.length > 0 && moduleKeys.every((k) => k.startsWith('tiu-'));
  const shouldEvaluateSkd =
    targetId === 'cpns-skd-skb' ||
    targetId === 'only-skd' ||
    (!NON_SKD_TARGETS.has(targetId ?? '') && (hasTwk || hasTkp || hasOnlyTiu));

  if (shouldEvaluateSkd && (hasTwk || hasTkp || tiuKeys.length > 0)) {
    const skdDefs = [
      {
        id: 'twk',
        label: 'TWK',
        modules: ['twk'],
        officialCount: 30,
        officialMax: 150,
        pg: 65,
      },
      {
        id: 'tiu',
        label: 'TIU',
        modules: ['tiu-verbal', 'tiu-numerik', 'tiu-figural'],
        officialCount: 35,
        officialMax: 175,
        pg: 80,
      },
      {
        id: 'tkp',
        label: 'TKP',
        modules: ['tkp'],
        officialCount: 45,
        officialMax: 225,
        pg: 166,
      },
    ];

    const present: Array<SubtestVerdict & { projected: number }> = [];
    let isPartialProjection = false;

    for (const def of skdDefs) {
      const agg = aggregateModules(perModule, def.modules);
      if (agg.max <= 0 || agg.total <= 0) continue;

      const isExactFull =
        agg.total === def.officialCount && agg.max === def.officialMax;
      const projected = isExactFull
        ? agg.earned
        : Math.round((agg.earned / agg.max) * def.officialMax);
      if (!isExactFull) isPartialProjection = true;

      present.push({
        id: def.id,
        label: def.label,
        rawText: isExactFull
          ? `${agg.total} soal standar CAT`
          : `Sesi ${agg.earned}/${agg.max} poin (${agg.total} soal)`,
        scaledText: `${projected} / ${def.officialMax}`,
        thresholdText: `PG ≥ ${def.pg}`,
        passed: projected >= def.pg,
        projected,
      });
    }

    if (present.length > 0) {
      const allPassed = present.every((s) => s.passed);
      const isFullThree = present.length === 3;
      const sumProjected = present.reduce((acc, s) => acc + s.projected, 0);

      cards.push({
        id: 'skd-cpns',
        title: 'Ambang Batas SKD CPNS',
        subtitle: 'Acuan standar CAT: TWK ≥ 65, TIU ≥ 80, TKP ≥ 166 (total maks. 550)',
        headlineLabel: isFullThree ? 'Estimasi Skor SKD' : 'Proyeksi Subtes SKD',
        headlineValue: isFullThree
          ? `${sumProjected} / 550`
          : present.map((s) => `${s.label} ${s.projected}`).join(' • '),
        verdictLabel: isFullThree
          ? allPassed
            ? 'Lolos Passing Grade SKD'
            : 'Belum Lolos Passing Grade SKD'
          : allPassed
            ? 'Memenuhi Ambang Batas Subtes'
            : 'Di Bawah Ambang Batas Subtes',
        passed: allPassed,
        isPartialProjection,
        subtests: present.map(({ id, label, rawText, scaledText, thresholdText, passed: subPassed }) => ({
          id,
          label,
          rawText,
          scaledText,
          thresholdText,
          passed: subPassed,
        })),
        footnote: isPartialProjection
          ? 'Proyeksi proporsional dari jumlah soal latihan ke skala tes penuh.'
          : undefined,
      });
    }
  }

  // 2. TOEFL ITP
  const toeflDefs = [
    { id: 'toefl-listening', label: 'Listening', min: 31, span: 37, max: 68 },
    { id: 'toefl-structure', label: 'Structure', min: 31, span: 37, max: 68 },
    { id: 'toefl-reading', label: 'Reading', min: 31, span: 36, max: 67 },
  ];
  const toeflPresent: Array<SubtestVerdict & { scaled: number }> = [];

  for (const def of toeflDefs) {
    const st = perModule[def.id];
    if (!st || st.max <= 0) continue;
    const ratio = Math.min(1, Math.max(0, st.earned / st.max));
    const scaled = Math.round(def.min + ratio * def.span);
    toeflPresent.push({
      id: def.id,
      label: def.label,
      rawText: `${st.correct}/${st.total} benar (${Math.round(ratio * 100)}%)`,
      scaledText: `${scaled} / ${def.max}`,
      thresholdText: 'Target ≥ 45',
      passed: scaled >= 45,
      scaled,
    });
  }

  if (toeflPresent.length > 0) {
    const isFullToefl = toeflPresent.length === 3;
    const totalScore = isFullToefl
      ? Math.min(
          677,
          Math.max(
            310,
            Math.round(
              (toeflPresent.reduce((acc, s) => acc + s.scaled, 0) * 10) / 3
            )
          )
        )
      : Math.min(
          677,
          Math.max(
            310,
            Math.round(
              (toeflPresent.reduce((acc, s) => acc + s.scaled, 0) /
                toeflPresent.length) *
                10
            )
          )
        );

    const targetThreshold =
      targetId === 'itdp-bsi'
        ? 525
        : targetId === 'mandiri-odp-it' ||
            targetId === 'bflp-bri-it' ||
            targetId === 'mnc-global'
          ? 500
          : 450;
    const passed = totalScore >= targetThreshold;

    let verdictLabel = '';
    if (totalScore >= targetThreshold) {
      verdictLabel =
        targetThreshold === 525
          ? 'Tembus Target ITDP BSI (≥ 525)'
          : targetThreshold === 500
            ? 'Tembus Target Kompetitif (≥ 500)'
            : totalScore >= 500
              ? 'Tembus Target Kompetitif (≥ 500)'
              : 'Tembus Standar ODP & BUMN (≥ 450)';
    } else if (totalScore >= 500) {
      verdictLabel = `Tembus 500 • Kurang ${targetThreshold - totalScore} ke ${targetThreshold}`;
    } else if (totalScore >= 450) {
      verdictLabel = `Tembus 450 • Kurang ${targetThreshold - totalScore} ke ${targetThreshold}`;
    } else {
      verdictLabel = `Belum Mencapai Target ${targetThreshold} (−${targetThreshold - totalScore})`;
    }

    cards.push({
      id: 'toefl-itp',
      title: 'Konversi Skor TOEFL ITP',
      subtitle: 'Skala 310–677 dengan acuan umum ODP/BUMN ≥ 450 dan korporat kompetitif ≥ 500',
      headlineLabel: 'Estimasi TOEFL ITP',
      headlineValue: `${totalScore}`,
      verdictLabel,
      passed,
      isPartialProjection: !isFullToefl,
      subtests: toeflPresent.map(({ id, label, rawText, scaledText, thresholdText, passed: subPassed }) => ({
        id,
        label,
        rawText,
        scaledText,
        thresholdText,
        passed: subPassed,
      })),
      footnote: !isFullToefl
        ? `Dihitung dari ${toeflPresent.length} dari 3 seksi TOEFL sebagai proyeksi sementara.`
        : 'Estimasi linier berdasarkan akurasi tiap seksi terhadap rentang resmi ETS.',
    });
  }

  // 3. IELTS Reading
  const ieltsSt = perModule['ielts-reading'];
  if (ieltsSt && ieltsSt.max > 0) {
    const pct = Math.round((ieltsSt.earned / ieltsSt.max) * 100);
    const band = mapIeltsReadingBand(pct);
    const passed = band >= 6.5;

    cards.push({
      id: 'ielts-reading',
      title: 'Estimasi IELTS Reading Band',
      subtitle: 'Acuan umum program MT, beasiswa, dan perusahaan multinasional: Band ≥ 6.5',
      headlineLabel: 'Estimasi IELTS Band',
      headlineValue: `Band ${band.toFixed(1)}`,
      verdictLabel: passed
        ? 'Memenuhi Target Kompetitif (≥ 6.5)'
        : 'Perlu Ditingkatkan ke Band 6.5',
      passed,
      isPartialProjection: ieltsSt.total < 40,
      subtests: [
        {
          id: 'ielts-reading',
          label: 'Reading',
          rawText: `${ieltsSt.correct}/${ieltsSt.total} benar (${pct}%)`,
          scaledText: `Band ${band.toFixed(1)} / 9.0`,
          thresholdText: 'Target ≥ 6.5',
          passed,
        },
      ],
      footnote:
        ieltsSt.total < 40
          ? 'Proyeksi proporsional dari akurasi latihan; tes resmi Reading terdiri dari 40 soal.'
          : undefined,
    });
  }

  // 4. TOEIC Bisnis
  const toeicSt = perModule['toeic-business'];
  if (toeicSt && toeicSt.max > 0) {
    const ratio = Math.min(1, Math.max(0, toeicSt.earned / toeicSt.max));
    const score = Math.min(
      990,
      Math.max(10, Math.round((10 + ratio * 980) / 5) * 5)
    );
    const passed = score >= 605;

    cards.push({
      id: 'toeic-business',
      title: 'Estimasi Skor TOEIC',
      subtitle: 'Acuan standar perbankan/korporat ≥ 605 dan multinasional ≥ 785 (skala 10–990)',
      headlineLabel: 'Estimasi TOEIC',
      headlineValue: `${score}`,
      verdictLabel:
        score >= 785
          ? 'Tembus Target MNC Global (≥ 785)'
          : score >= 605
            ? 'Tembus Standar Korporat (≥ 605)'
            : `Belum Mencapai Target 605 (−${605 - score})`,
      passed,
      isPartialProjection: true,
      subtests: [
        {
          id: 'toeic-business',
          label: 'Business English',
          rawText: `${toeicSt.correct}/${toeicSt.total} benar (${Math.round(ratio * 100)}%)`,
          scaledText: `${score} / 990`,
          thresholdText: 'Target ≥ 605',
          passed,
        },
      ],
      footnote:
        'Estimasi proporsional berdasarkan akurasi sesi latihan TOEIC Bisnis.',
    });
  }

  // 5. RBB BUMN
  const shouldEvaluateRbb =
    targetId === 'rbb-bumn' ||
    (moduleKeys.includes('akhlak') && !cards.some((c) => c.id === 'skd-cpns'));

  if (shouldEvaluateRbb) {
    const rbbDefs = [
      {
        id: 'tkd',
        label: 'TKD',
        modules: ['tiu-verbal', 'tiu-numerik', 'tiu-figural'],
        minPct: 58,
      },
      {
        id: 'akhlak',
        label: 'AKHLAK',
        modules: ['akhlak'],
        minPct: 65,
      },
      {
        id: 'twk',
        label: 'Wawasan Kebangsaan',
        modules: ['twk'],
        minPct: 50,
      },
      {
        id: 'sjt-agility',
        label: 'Learning Agility',
        modules: ['sjt-agility'],
        minPct: 65,
      },
    ];

    const present: SubtestVerdict[] = [];
    let totalEarned = 0;
    let totalMax = 0;

    for (const def of rbbDefs) {
      const agg = aggregateModules(perModule, def.modules);
      if (agg.max <= 0 || agg.total <= 0) continue;
      const pct = Math.round((agg.earned / agg.max) * 100);
      totalEarned += agg.earned;
      totalMax += agg.max;
      present.push({
        id: def.id,
        label: def.label,
        rawText: `${agg.correct}/${agg.total} benar`,
        scaledText: `${pct}%`,
        thresholdText: `Min. ${def.minPct}%`,
        passed: pct >= def.minPct,
      });
    }

    if (present.length > 0) {
      const overallPct =
        totalMax > 0 ? Math.round((totalEarned / totalMax) * 100) : 0;
      const allPassed = present.every((s) => s.passed);
      cards.push({
        id: 'rbb-bumn',
        title: 'Indikator Ambang Batas RBB BUMN',
        subtitle: 'Acuan latihan: TKD ≥ 58%, AKHLAK ≥ 65%, Kebangsaan ≥ 50%, Agility ≥ 65%',
        headlineLabel: 'Rata-rata Tahapan RBB',
        headlineValue: `${overallPct}%`,
        verdictLabel: allPassed
          ? 'Memenuhi Ambang Batas RBB'
          : 'Ada Subtes di Bawah Ambang Batas',
        passed: allPassed,
        subtests: present,
      });
    }
  }

  return cards;
}

export function getPrimaryScoreBadge(
  perModule: Record<string, PerModuleStats> | null | undefined,
  targetId?: string | null
): { label: string; passed: boolean } | null {
  const cards = computeScoreConversions(perModule, targetId);
  if (cards.length === 0) return null;

  const first = cards[0];
  if (first.id === 'skd-cpns') {
    const scoreText = first.headlineValue.replace(' / 550', '');
    return {
      label: `SKD ${scoreText} • ${first.passed ? 'Lolos PG' : 'Belum PG'}`,
      passed: first.passed,
    };
  }
  if (first.id === 'toefl-itp') {
    return {
      label: `TOEFL ~${first.headlineValue}`,
      passed: first.passed,
    };
  }
  if (first.id === 'ielts-reading') {
    return {
      label: `IELTS ${first.headlineValue.replace('Band ', '')}`,
      passed: first.passed,
    };
  }
  if (first.id === 'toeic-business') {
    return {
      label: `TOEIC ~${first.headlineValue}`,
      passed: first.passed,
    };
  }
  if (first.id === 'rbb-bumn') {
    return {
      label: `RBB ${first.passed ? 'Lolos' : 'Belum'}`,
      passed: first.passed,
    };
  }
  return null;
}
