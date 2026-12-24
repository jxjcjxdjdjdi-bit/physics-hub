import type {
  ArchiveGhostInstance,
  ExamTest,
  GreedyRecommendation,
  GreedyStep,
  HibernationRecord,
  MaskingLeader,
  NmtPositionRow,
  NmtSlotTemplateStat,
  PhysicsTemplate,
  ProgramAuditItem,
  ProgramTopic,
  ProgressState,
  SaturationForecast,
  SectionId,
  TemplateFilterState,
  TrendsAnalytics,
  YearSectionBreakdown,
} from '../types/physics';

export function buildTestTemplateMap(
  tests: ExamTest[],
  templates: PhysicsTemplate[],
): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const t of tests) {
    map.set(t.id, new Set<string>());
  }
  for (const tpl of templates) {
    for (const dec of tpl.decorations) {
      let set = map.get(dec.testId);
      if (!set) {
        set = new Set<string>();
        map.set(dec.testId, set);
      }
      set.add(tpl.id);
    }
  }
  return map;
}

export function getCoveredTemplateIds(
  completedTestIds: Iterable<string>,
  tests: ExamTest[],
  templates: PhysicsTemplate[],
): Set<string> {
  const testMap = buildTestTemplateMap(tests, templates);
  const covered = new Set<string>();
  for (const testId of completedTestIds) {
    const ids = testMap.get(testId);
    if (!ids) continue;
    for (const id of ids) covered.add(id);
  }
  return covered;
}

function compareGreedyCandidates(
  a: { test: ExamTest; newCount: number; trickCount: number },
  b: { test: ExamTest; newCount: number; trickCount: number },
): number {
  if (b.newCount !== a.newCount) return b.newCount - a.newCount;
  if (b.trickCount !== a.trickCount) return b.trickCount - a.trickCount;
  // Tie-break: prefer newer NMT exams first, then fewer questions (higher efficiency)
  if (b.test.year !== a.test.year) return b.test.year - a.test.year;
  return a.test.totalQuestions - b.test.totalQuestions;
}

export function getNextGreedyTest(
  completedTestIds: Iterable<string>,
  tests: ExamTest[],
  templates: PhysicsTemplate[],
): GreedyRecommendation | null {
  const completed = new Set(completedTestIds);
  const testMap = buildTestTemplateMap(tests, templates);
  const covered = getCoveredTemplateIds(completed, tests, templates);
  const tplById = new Map(templates.map((t) => [t.id, t]));
  const totalTemplates = templates.length || 1;

  let best: {
    test: ExamTest;
    newTemplateIds: string[];
    newCount: number;
    trickCount: number;
    totalInTest: number;
  } | null = null;

  for (const test of tests) {
    if (completed.has(test.id)) continue;
    const tIds = testMap.get(test.id) ?? new Set<string>();
    const newIds: string[] = [];
    let trickCount = 0;
    for (const id of tIds) {
      if (!covered.has(id)) {
        newIds.push(id);
        if (tplById.get(id)?.mathTrick) trickCount += 1;
      }
    }
    const candidate = {
      test,
      newTemplateIds: newIds,
      newCount: newIds.length,
      trickCount,
      totalInTest: tIds.size,
    };
    if (!best || compareGreedyCandidates(candidate, best) < 0) {
      best = candidate;
    }
  }

  if (!best) return null;

  return {
    test: best.test,
    newTemplateIds: best.newTemplateIds,
    newCount: best.newCount,
    totalInTest: best.totalInTest,
    trickCountInNew: best.trickCount,
    projectedCoveragePct: Math.round(
      ((covered.size + best.newCount) / totalTemplates) * 1000,
    ) / 10,
  };
}

export function computeSaturationForecast(
  completedTestIds: Iterable<string>,
  tests: ExamTest[],
  templates: PhysicsTemplate[],
): SaturationForecast {
  const completed = new Set(completedTestIds);
  const testMap = buildTestTemplateMap(tests, templates);
  const covered = getCoveredTemplateIds(completed, tests, templates);
  const tplById = new Map(templates.map((t) => [t.id, t]));
  const totalTemplates = templates.length;
  const baselineCovered = covered.size;

  const remaining = new Set(
    tests.filter((t) => !completed.has(t.id)).map((t) => t.id),
  );
  const testById = new Map(tests.map((t) => [t.id, t]));

  const steps: GreedyStep[] = [];
  let testsToSaturation = 0;

  while (remaining.size > 0) {
    let best: {
      test: ExamTest;
      newIds: string[];
      newCount: number;
      trickCount: number;
    } | null = null;

    for (const testId of remaining) {
      const test = testById.get(testId)!;
      const tIds = testMap.get(testId) ?? new Set<string>();
      const newIds: string[] = [];
      let trickCount = 0;
      for (const id of tIds) {
        if (!covered.has(id)) {
          newIds.push(id);
          if (tplById.get(id)?.mathTrick) trickCount += 1;
        }
      }
      const candidate = { test, newIds, newCount: newIds.length, trickCount };
      if (!best || compareGreedyCandidates(candidate, best) < 0) {
        best = candidate;
      }
    }

    if (!best) break;
    remaining.delete(best.test.id);
    for (const id of best.newIds) covered.add(id);

    const stepNum = steps.length + 1;
    steps.push({
      step: stepNum,
      testId: best.test.id,
      shortTitle: best.test.shortTitle,
      title: best.test.title,
      examType: best.test.examType,
      year: best.test.year,
      newTemplateIds: best.newIds,
      newCount: best.newCount,
      cumulativeCovered: covered.size,
      totalTemplates,
      coveragePct:
        totalTemplates > 0
          ? Math.round((covered.size / totalTemplates) * 1000) / 10
          : 0,
    });

    if (best.newCount > 0) {
      testsToSaturation = stepNum;
    }
  }

  return {
    baselineCovered,
    totalTemplates,
    testsToSaturation,
    alreadySaturated: testsToSaturation === 0,
    steps,
  };
}

export function computeSectionStats(
  coveredTemplateIds: Set<string>,
  learnedTemplateIds: Set<string>,
  templates: PhysicsTemplate[],
): Record<
  SectionId,
  { total: number; covered: number; learned: number; trickCount: number }
> {
  const init = () => ({ total: 0, covered: 0, learned: 0, trickCount: 0 });
  const result: Record<
    SectionId,
    { total: number; covered: number; learned: number; trickCount: number }
  > = {
    mechanics: init(),
    molecular: init(),
    electro: init(),
    waves_optics: init(),
    quantum_relativity: init(),
  };

  for (const tpl of templates) {
    const bucket = result[tpl.section];
    bucket.total += 1;
    if (coveredTemplateIds.has(tpl.id)) bucket.covered += 1;
    if (learnedTemplateIds.has(tpl.id)) bucket.learned += 1;
    if (tpl.mathTrick) bucket.trickCount += 1;
  }

  return result;
}

export function computeProgramAudit(
  topics: ProgramTopic[],
  templates: PhysicsTemplate[],
  learnedTemplateIds: Set<string>,
): {
  items: ProgramAuditItem[];
  coveredCount: number;
  partialCount: number;
  blindSpotCount: number;
  coveragePct: number;
} {
  const items: ProgramAuditItem[] = topics.map((topic) => {
    const matching = templates.filter((tpl) => tpl.topicIds.includes(topic.id));
    const appearanceCount = matching.reduce(
      (sum, tpl) => sum + tpl.decorations.length,
      0,
    );
    const learnedCount = matching.filter((tpl) =>
      learnedTemplateIds.has(tpl.id),
    ).length;

    let status: ProgramAuditItem['status'];
    if (matching.length === 0 || topic.blindSpot || Boolean(topic.blindSpotReason)) {
      status = 'blind_spot';
    } else if (appearanceCount <= 2) {
      status = 'partial';
    } else {
      status = 'covered';
    }

    return {
      topic,
      templateIds: matching.map((m) => m.id),
      learnedCount,
      appearanceCount,
      status,
    };
  });

  const coveredCount = items.filter((i) => i.status === 'covered').length;
  const partialCount = items.filter((i) => i.status === 'partial').length;
  const blindSpotCount = items.filter((i) => i.status === 'blind_spot').length;
  const total = items.length || 1;

  return {
    items,
    coveredCount,
    partialCount,
    blindSpotCount,
    coveragePct: Math.round(((coveredCount + partialCount) / total) * 1000) / 10,
  };
}

export function filterTemplates(
  templates: PhysicsTemplate[],
  filters: TemplateFilterState,
  coveredIds: Set<string>,
  learnedIds: Set<string>,
): PhysicsTemplate[] {
  const q = filters.query.trim().toLowerCase();

  return templates.filter((tpl) => {
    if (filters.section !== 'all' && tpl.section !== filters.section) {
      return false;
    }

    if (filters.status === 'learned' && !learnedIds.has(tpl.id)) return false;
    if (filters.status === 'unlearned' && learnedIds.has(tpl.id)) return false;
    if (filters.status === 'covered' && !coveredIds.has(tpl.id)) return false;
    if (filters.status === 'uncovered' && coveredIds.has(tpl.id)) return false;

    if (filters.algebra === 'trick' && !tpl.mathTrick) return false;
    if (filters.algebra === 'direct' && tpl.mathTrick) return false;

    if (!q) return true;

    const haystack = [
      tpl.id,
      tpl.title,
      ...tpl.refFormulas,
      ...tpl.steps,
      tpl.mathTrick?.summary ?? '',
      tpl.mathTrick?.derivation ?? '',
      ...tpl.decorations.map((d) => d.decoration),
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
}

export function validateProgressImport(
  raw: string,
  validTestIds: Set<string>,
  validTemplateIds: Set<string>,
): { ok: true; state: ProgressState } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Файл не є коректним JSON.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Очікується JSON-об’єкт із прогресом.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.completedTestIds) || !Array.isArray(obj.learnedTemplateIds)) {
    return {
      ok: false,
      error: 'У файлі відсутні поля completedTestIds або learnedTemplateIds.',
    };
  }

  const completedTestIds = Array.from(
    new Set(
      obj.completedTestIds.filter(
        (id): id is string => typeof id === 'string' && validTestIds.has(id),
      ),
    ),
  );
  const learnedTemplateIds = Array.from(
    new Set(
      obj.learnedTemplateIds.filter(
        (id): id is string => typeof id === 'string' && validTemplateIds.has(id),
      ),
    ),
  );

  return {
    ok: true,
    state: {
      version: 1,
      completedTestIds,
      learnedTemplateIds,
      updatedAt:
        typeof obj.updatedAt === 'string'
          ? obj.updatedAt
          : new Date().toISOString(),
    },
  };
}

const ORDERED_SECTIONS: SectionId[] = [
  'mechanics',
  'molecular',
  'electro',
  'waves_optics',
  'quantum_relativity',
];

function createEmptySectionRecord(): Record<SectionId, number> {
  return {
    mechanics: 0,
    molecular: 0,
    electro: 0,
    waves_optics: 0,
    quantum_relativity: 0,
  };
}

export function computeTrendsAnalytics(
  tests: ExamTest[],
  templates: PhysicsTemplate[],
): TrendsAnalytics {
  const testById = new Map(tests.map((t) => [t.id, t]));
  const resolveYear = (testId: string): number => {
    const found = testById.get(testId);
    if (found) return found.year;
    return Number.parseInt(testId.split('_')[0] || '0', 10) || 0;
  };

  // 1. Longest hibernation ("сплячка") & template appearance years index
  const templateYearsMap = new Map<string, number[]>();
  const hibernations: HibernationRecord[] = [];

  for (const tpl of templates) {
    const byYear = new Map<number, { qNum: number; decoration: string }[]>();
    for (const dec of tpl.decorations) {
      const y = resolveYear(dec.testId);
      if (!y) continue;
      let list = byYear.get(y);
      if (!list) {
        list = [];
        byYear.set(y, list);
      }
      list.push({ qNum: dec.qNum, decoration: dec.decoration.trim() });
    }

    const years = Array.from(byYear.keys()).sort((a, b) => a - b);
    templateYearsMap.set(tpl.id, years);

    if (years.length >= 2) {
      let bestGap = 0;
      let bestFrom = years[0];
      let bestTo = years[1];
      for (let i = 1; i < years.length; i += 1) {
        const prevY = years[i - 1];
        const currY = years[i];
        const gap = currY - prevY;
        if (gap > bestGap || (gap === bestGap && currY > bestTo)) {
          bestGap = gap;
          bestFrom = prevY;
          bestTo = currY;
        }
      }

      if (bestGap > 0) {
        const fromList = byYear.get(bestFrom) ?? [];
        const toList = byYear.get(bestTo) ?? [];
        hibernations.push({
          templateId: tpl.id,
          title: tpl.title,
          section: tpl.section,
          gapYears: bestGap,
          fromYear: bestFrom,
          toYear: bestTo,
          fromDecoration: fromList[0]?.decoration ?? '—',
          toDecoration: toList[0]?.decoration ?? '—',
          totalAppearances: tpl.decorations.length,
        });
      }
    }
  }

  hibernations.sort(
    (a, b) =>
      b.gapYears - a.gapYears ||
      b.toYear - a.toYear ||
      a.templateId.localeCompare(b.templateId),
  );
  const topHibernations = hibernations.slice(0, 5);
  const longestHibernation = topHibernations[0] ?? null;

  // 2. Masking king (most unique decorations)
  const maskingLeaders: MaskingLeader[] = templates
    .map((tpl) => {
      const uniqueMap = new Map<string, string>();
      for (const dec of tpl.decorations) {
        const trimmed = dec.decoration.trim();
        const norm = trimmed.toLowerCase();
        if (norm && !uniqueMap.has(norm)) {
          uniqueMap.set(norm, trimmed);
        }
      }
      return {
        templateId: tpl.id,
        title: tpl.title,
        section: tpl.section,
        uniqueDecorationsCount: uniqueMap.size,
        totalAppearances: tpl.decorations.length,
        sampleDecorations: Array.from(uniqueMap.values()).slice(0, 6),
      };
    })
    .sort(
      (a, b) =>
        b.uniqueDecorationsCount - a.uniqueDecorationsCount ||
        b.totalAppearances - a.totalAppearances ||
        a.templateId.localeCompare(b.templateId),
    );

  const topMasking = maskingLeaders.slice(0, 5);
  const maskingKing = topMasking[0] ?? null;

  // 3. Archive ghosts in fresh NMT tests (year >= 2023, absent > 5 years before test year)
  const nmtTests = tests
    .filter((t) => t.year >= 2023)
    .sort((a, b) => b.year - a.year || a.testNumber - b.testNumber);
  const nmtTestIds = new Set(nmtTests.map((t) => t.id));

  const ghostsByTest = new Map<string, number>();
  for (const t of nmtTests) ghostsByTest.set(t.id, 0);

  const ghostInstances: ArchiveGhostInstance[] = [];
  for (const tpl of templates) {
    const years = templateYearsMap.get(tpl.id) ?? [];
    for (const dec of tpl.decorations) {
      if (!nmtTestIds.has(dec.testId)) continue;
      const test = testById.get(dec.testId);
      if (!test) continue;

      let prevYear = -1;
      for (const y of years) {
        if (y < test.year) prevYear = y;
        else break;
      }
      if (prevYear === -1) continue;

      const gapYears = test.year - prevYear;
      if (gapYears > 5) {
        ghostsByTest.set(test.id, (ghostsByTest.get(test.id) ?? 0) + 1);
        ghostInstances.push({
          templateId: tpl.id,
          title: tpl.title,
          section: tpl.section,
          testId: test.id,
          testShortTitle: test.shortTitle,
          year: test.year,
          qNum: dec.qNum,
          prevYear,
          gapYears,
          decoration: dec.decoration.trim(),
        });
      }
    }
  }

  ghostInstances.sort(
    (a, b) =>
      b.gapYears - a.gapYears ||
      b.year - a.year ||
      a.qNum - b.qNum ||
      a.templateId.localeCompare(b.templateId),
  );

  const perTestBreakdown = nmtTests.map((t) => ({
    testId: t.id,
    shortTitle: t.shortTitle,
    year: t.year,
    ghostCount: ghostsByTest.get(t.id) ?? 0,
  }));

  const totalGhostTasks = ghostInstances.length;
  const nmtTestsCount = nmtTests.length;
  const testsWithGhostsCount = perTestBreakdown.filter(
    (r) => r.ghostCount > 0,
  ).length;
  const avgPerTest =
    nmtTestsCount > 0
      ? Math.round((totalGhostTasks / nmtTestsCount) * 100) / 100
      : 0;
  const maxGapYears = ghostInstances[0]?.gapYears ?? 0;

  // 4. Year evolution of physics sections (2007-2026)
  const testsByYear = new Map<number, ExamTest[]>();
  for (const t of tests) {
    let arr = testsByYear.get(t.year);
    if (!arr) {
      arr = [];
      testsByYear.set(t.year, arr);
    }
    arr.push(t);
  }

  const sectionEventsByTest = new Map<string, SectionId[]>();
  for (const tpl of templates) {
    for (const dec of tpl.decorations) {
      let arr = sectionEventsByTest.get(dec.testId);
      if (!arr) {
        arr = [];
        sectionEventsByTest.set(dec.testId, arr);
      }
      arr.push(tpl.section);
    }
  }

  const sortedYears = Array.from(testsByYear.keys()).sort((a, b) => a - b);
  const yearEvolution: YearSectionBreakdown[] = sortedYears.map((year) => {
    const testsInYear = testsByYear.get(year) ?? [];
    const counts = createEmptySectionRecord();
    for (const test of testsInYear) {
      const secs = sectionEventsByTest.get(test.id) ?? [];
      for (const s of secs) {
        counts[s] += 1;
      }
    }
    const totalTasks = ORDERED_SECTIONS.reduce(
      (sum, s) => sum + counts[s],
      0,
    );
    const shares = createEmptySectionRecord();
    if (totalTasks > 0) {
      for (const s of ORDERED_SECTIONS) {
        shares[s] = Math.round((counts[s] / totalTasks) * 1000) / 10;
      }
    }
    return {
      year,
      examType: testsInYear.some((t) => t.examType === 'NMT') ? 'NMT' : 'ZNO',
      testsCount: testsInYear.length,
      totalTasks,
      counts,
      shares,
    };
  });

  // 5. NMT structure matrix (positions 1..20 + optional 21..22 from 2026)
  type SlotEntry = { tpl: PhysicsTemplate; decoration: string };
  const slotMap = new Map<number, SlotEntry[]>();
  for (const tpl of templates) {
    for (const dec of tpl.decorations) {
      if (!nmtTestIds.has(dec.testId)) continue;
      let arr = slotMap.get(dec.qNum);
      if (!arr) {
        arr = [];
        slotMap.set(dec.qNum, arr);
      }
      arr.push({ tpl, decoration: dec.decoration.trim() });
    }
  }

  const buildPositionRow = (qNum: number): NmtPositionRow => {
    const entries = slotMap.get(qNum) ?? [];
    const sectionCounts = createEmptySectionRecord();
    const tplAgg = new Map<
      string,
      {
        templateId: string;
        title: string;
        section: SectionId;
        count: number;
        examplesSet: Set<string>;
      }
    >();

    for (const entry of entries) {
      sectionCounts[entry.tpl.section] += 1;
      let item = tplAgg.get(entry.tpl.id);
      if (!item) {
        item = {
          templateId: entry.tpl.id,
          title: entry.tpl.title,
          section: entry.tpl.section,
          count: 0,
          examplesSet: new Set<string>(),
        };
        tplAgg.set(entry.tpl.id, item);
      }
      item.count += 1;
      if (entry.decoration) item.examplesSet.add(entry.decoration);
    }

    let dominantSection: SectionId | null = null;
    let bestSecCount = 0;
    for (const s of ORDERED_SECTIONS) {
      if (sectionCounts[s] > bestSecCount) {
        bestSecCount = sectionCounts[s];
        dominantSection = s;
      }
    }

    const slotTemplates: NmtSlotTemplateStat[] = Array.from(tplAgg.values())
      .map((item) => ({
        templateId: item.templateId,
        title: item.title,
        section: item.section,
        count: item.count,
        examples: Array.from(item.examplesSet).slice(0, 4),
      }))
      .sort(
        (a, b) =>
          b.count - a.count || a.title.localeCompare(b.title),
      );

    return {
      qNum,
      isHardSlot: qNum >= 15 && qNum <= 20,
      totalAppearances: entries.length,
      dominantSection,
      sectionCounts,
      templates: slotTemplates,
    };
  };

  const nmtMatrix: NmtPositionRow[] = Array.from({ length: 20 }, (_, i) =>
    buildPositionRow(i + 1),
  );
  const extraQNums = Array.from(slotMap.keys())
    .filter((q) => q >= 21)
    .sort((a, b) => a - b);
  const nmtExtraPositions: NmtPositionRow[] = extraQNums.map((q) =>
    buildPositionRow(q),
  );

  return {
    longestHibernation,
    topHibernations,
    maskingKing,
    topMasking,
    archiveGhosts: {
      nmtTestsCount,
      totalGhostTasks,
      avgPerTest,
      testsWithGhostsCount,
      maxGapYears,
      instances: ghostInstances,
      perTestBreakdown,
    },
    yearEvolution,
    nmtMatrix,
    nmtExtraPositions,
  };
}

