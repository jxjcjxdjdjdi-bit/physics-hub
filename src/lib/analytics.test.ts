import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXAM_TESTS,
  PHYSICS_TEMPLATES,
  PROGRAM_TOPICS,
  SECTIONS,
} from './database.ts';
import {
  buildTestTemplateMap,
  computeProgramAudit,
  computeSaturationForecast,
  computeSectionStats,
  computeTrendsAnalytics,
  filterTemplates,
  getCoveredTemplateIds,
  getNextGreedyTest,
  validateProgressImport,
} from './analytics.ts';
import { buildStandaloneIndexHtml } from './exportStandaloneHtml.ts';

test('dataset integrity: unique IDs and valid foreign keys across all 45 tests', () => {
  const testIds = new Set(EXAM_TESTS.map((t) => t.id));
  const topicIds = new Set(PROGRAM_TOPICS.map((t) => t.id));
  const tplIds = new Set<string>();

  assert.equal(SECTIONS.length, 5, 'Must contain all 5 official physics sections');
  assert.equal(EXAM_TESTS.length, 45, 'Must contain all 45 ZNO/NMT tests (2007–2026)');
  assert.equal(PHYSICS_TEMPLATES.length, 99, 'Must preserve 77 original templates and add 22 new templates');

  for (const tpl of PHYSICS_TEMPLATES) {
    assert.ok(!tplIds.has(tpl.id), `Duplicate template ID: ${tpl.id}`);
    tplIds.add(tpl.id);
    assert.ok(tpl.topicIds.length > 0, `Template ${tpl.id} must link to at least one program topic`);
    for (const tid of tpl.topicIds) {
      assert.ok(topicIds.has(tid), `Template ${tpl.id} references unknown topic ${tid}`);
    }
    assert.ok(tpl.decorations.length > 0, `Template ${tpl.id} must have at least one decoration`);
    for (const dec of tpl.decorations) {
      assert.ok(testIds.has(dec.testId), `Template ${tpl.id} references unknown test ${dec.testId}`);
    }
  }

  const testMap = buildTestTemplateMap(EXAM_TESTS, PHYSICS_TEMPLATES);
  for (const exam of EXAM_TESTS) {
    const count = testMap.get(exam.id)?.size ?? 0;
    assert.ok(count > 0, `Test ${exam.id} must contain at least one mapped template`);
  }
});

test('getNextGreedyTest picks maximum marginal template gain and skips completed tests', () => {
  const testMap = buildTestTemplateMap(EXAM_TESTS, PHYSICS_TEMPLATES);
  const first = getNextGreedyTest([], EXAM_TESTS, PHYSICS_TEMPLATES);
  assert.ok(first !== null);

  const maxPossible = Math.max(...EXAM_TESTS.map((t) => testMap.get(t.id)?.size ?? 0));
  assert.equal(first.newCount, maxPossible);

  const second = getNextGreedyTest([first.test.id], EXAM_TESTS, PHYSICS_TEMPLATES);
  assert.ok(second !== null);
  assert.notEqual(second.test.id, first.test.id);
  const firstSet = testMap.get(first.test.id)!;
  for (const tid of second.newTemplateIds) {
    assert.ok(!firstSet.has(tid), 'Second greedy recommendation must only count uncovered templates');
  }

  const allDone = getNextGreedyTest(
    EXAM_TESTS.map((t) => t.id),
    EXAM_TESTS,
    PHYSICS_TEMPLATES,
  );
  assert.equal(allDone, null);
});

test('computeSaturationForecast is monotonic and reaches exact saturation step', () => {
  const forecast = computeSaturationForecast([], EXAM_TESTS, PHYSICS_TEMPLATES);
  assert.equal(forecast.baselineCovered, 0);
  assert.equal(forecast.totalTemplates, PHYSICS_TEMPLATES.length);
  assert.equal(forecast.alreadySaturated, false);
  assert.ok(forecast.testsToSaturation > 0 && forecast.testsToSaturation <= EXAM_TESTS.length);

  let prev = 0;
  for (const step of forecast.steps) {
    assert.ok(step.cumulativeCovered >= prev);
    assert.equal(step.cumulativeCovered - prev, step.newCount);
    prev = step.cumulativeCovered;
    if (step.step > forecast.testsToSaturation) {
      assert.equal(step.newCount, 0, 'After saturation step, marginal new templates must be 0');
    }
  }
  assert.equal(prev, PHYSICS_TEMPLATES.length);

  // Verify already saturated when all covering tests are completed
  const coveringTests = forecast.steps
    .slice(0, forecast.testsToSaturation)
    .map((s) => s.testId);
  const postForecast = computeSaturationForecast(coveringTests, EXAM_TESTS, PHYSICS_TEMPLATES);
  assert.equal(postForecast.alreadySaturated, true);
  assert.equal(postForecast.testsToSaturation, 0);
  assert.equal(postForecast.baselineCovered, PHYSICS_TEMPLATES.length);
});

test('computeProgramAudit accurately separates covered topics and blind spots', () => {
  const audit = computeProgramAudit(PROGRAM_TOPICS, PHYSICS_TEMPLATES, new Set());
  assert.equal(audit.items.length, PROGRAM_TOPICS.length);
  assert.ok(audit.coveredCount > 25, 'Should have substantial covered topics');
  assert.equal(audit.blindSpotCount, 8, 'Should detect exact 8 remaining blind spots from official program');
  assert.equal(
    audit.coveredCount + audit.partialCount + audit.blindSpotCount,
    PROGRAM_TOPICS.length,
  );
});

test('filterTemplates and section stats handle all filter combinations', () => {
  const covered = getCoveredTemplateIds(['2026_1'], EXAM_TESTS, PHYSICS_TEMPLATES);
  const learned = new Set(['MECH-01', 'EL-09']);

  const trickOnly = filterTemplates(
    PHYSICS_TEMPLATES,
    { query: '', section: 'all', status: 'all', algebra: 'trick' },
    covered,
    learned,
  );
  assert.ok(trickOnly.length > 0 && trickOnly.every((t) => t.mathTrick !== null));

  const learnedElectro = filterTemplates(
    PHYSICS_TEMPLATES,
    { query: '', section: 'electro', status: 'learned', algebra: 'all' },
    covered,
    learned,
  );
  assert.deepEqual(
    learnedElectro.map((t) => t.id),
    ['EL-09'],
  );

  const searchDec = filterTemplates(
    PHYSICS_TEMPLATES,
    { query: 'авіаносця', section: 'all', status: 'all', algebra: 'all' },
    covered,
    learned,
  );
  assert.equal(searchDec.length, 1);
  assert.equal(searchDec[0].id, 'MECH-02');

  const stats = computeSectionStats(covered, learned, PHYSICS_TEMPLATES);
  const totalSum = Object.values(stats).reduce((a, b) => a + b.total, 0);
  assert.equal(totalSum, PHYSICS_TEMPLATES.length);
});

test('validateProgressImport validates JSON strictly and strips unknown IDs', () => {
  const validTests = new Set(EXAM_TESTS.map((t) => t.id));
  const validTpls = new Set(PHYSICS_TEMPLATES.map((t) => t.id));

  assert.equal(validateProgressImport('not json', validTests, validTpls).ok, false);
  assert.equal(validateProgressImport('{"foo": 1}', validTests, validTpls).ok, false);

  const res = validateProgressImport(
    JSON.stringify({
      completedTestIds: ['2026_1', 'unknown_id', '2026_1'],
      learnedTemplateIds: ['MECH-01', 'BAD-99'],
    }),
    validTests,
    validTpls,
  );
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.deepEqual(res.state.completedTestIds, ['2026_1']);
    assert.deepEqual(res.state.learnedTemplateIds, ['MECH-01']);
  }
});

test('buildStandaloneIndexHtml produces valid self-contained HTML with 45 tests and 99 templates', () => {
  const html = buildStandaloneIndexHtml();
  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.includes('<title>НМТ Фізика · Аналізатор шаблонів 2007–2026</title>'));

  const dataMatch = html.match(/<script id="nmt-data" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(dataMatch && dataMatch[1], 'Must embed nmt-data JSON payload');
  const parsed = JSON.parse(dataMatch[1]);
  assert.equal(parsed.tests.length, 45);
  assert.equal(parsed.templates.length, 99);
  assert.equal(parsed.topics.length, 58);
  assert.ok(Array.isArray(parsed.tasks) && parsed.tasks.length >= 99, 'Standalone HTML must embed sharded trainer tasks');

  const scriptMatch = html.match(/<script>\n(\(function\(\)[\s\S]*)<\/script>/);
  assert.ok(scriptMatch && scriptMatch[1], 'Standalone HTML must include main inline script');
  assert.doesNotThrow(() => new Function(scriptMatch[1]));

  assert.ok(html.includes('data-tab="trainer"'), 'Standalone HTML must include Trainer tab button');
  assert.ok(html.includes('id="view-trainer"'), 'Standalone HTML must include Trainer view container');
  assert.ok(html.includes('data-tab="trends"'), 'Standalone HTML must include Trends tab button');
  assert.ok(html.includes('id="view-trends"'), 'Standalone HTML must include Trends view container');
  assert.ok(html.includes('computeTrends'), 'Standalone HTML must include dynamic Trends computation');
  assert.ok(html.includes('fmtMath'), 'Standalone HTML must include offline LaTeX HTML formatter');
  assert.ok(html.includes('getVariantSlots'), 'Standalone HTML must include whole-variant Trainer mode');
  assert.ok(html.includes('data-jump-test'), 'Standalone HTML must include clickable decoration jump buttons');
  assert.equal(Object.keys(parsed.processNotes || {}).length, 99, 'Standalone HTML must embed 99 process notes');

  // Execute texToHtml / fmtMath extracted from the standalone script to verify escaping works at runtime
  const texFnMatch = scriptMatch[1].match(/function texToHtml\(tex\)[\s\S]*?function fmtMath\(str\)[\s\S]*?return out;\n  \}/);
  assert.ok(texFnMatch && texFnMatch[0], 'Standalone script must define texToHtml and fmtMath');
  const runFmtMath = new Function('esc', `${texFnMatch[0]}\nreturn fmtMath;`)(
    (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
  );
  const rendered = runFmtMath('$\\frac{U^2}{R} + \\Delta E_0 \\cdot 10^{-3}\\text{ Дж}$');
  assert.ok(rendered.includes('math-frac'), 'fmtMath must render \\frac into math-frac span');
  assert.ok(rendered.includes('Δ'), 'fmtMath must convert \\Delta to Δ');
  assert.ok(rendered.includes('<sup>2</sup>') && rendered.includes('<sup>-3</sup>'), 'fmtMath must convert exponents');
  assert.ok(rendered.includes('<sub>0</sub>'), 'fmtMath must convert subscripts');
  assert.ok(!rendered.includes('\\frac') && !rendered.includes('\\Delta') && !rendered.includes('\\text'), 'fmtMath must not leave raw TeX commands');
});

test('computeTrendsAnalytics computes hibernations, masking king, archive ghosts, evolution, and NMT matrix', () => {
  const trends = computeTrendsAnalytics(EXAM_TESTS, PHYSICS_TEMPLATES);

  // 1. Hibernation gaps
  assert.ok(trends.longestHibernation !== null, 'Must find longest hibernation template');
  assert.ok(trends.longestHibernation.gapYears > 5, 'Longest hibernation gap must exceed 5 years');
  assert.ok(
    trends.longestHibernation.fromYear < trends.longestHibernation.toYear,
    'Hibernation fromYear must precede toYear',
  );
  assert.ok(trends.topHibernations.length > 0);
  for (let i = 1; i < trends.topHibernations.length; i++) {
    assert.ok(
      trends.topHibernations[i - 1].gapYears >= trends.topHibernations[i].gapYears,
      'topHibernations must be sorted descending by gapYears',
    );
  }

  // 2. Masking king
  assert.ok(trends.maskingKing !== null, 'Must find masking king template');
  assert.ok(
    trends.maskingKing.uniqueDecorationsCount >= 5,
    'Masking king should have at least 5 unique decorations',
  );
  for (let i = 1; i < trends.topMasking.length; i++) {
    assert.ok(
      trends.topMasking[i - 1].uniqueDecorationsCount >=
        trends.topMasking[i].uniqueDecorationsCount,
      'topMasking must be sorted descending by uniqueDecorationsCount',
    );
  }

  // 3. Archive ghosts (2023-2026)
  assert.equal(trends.archiveGhosts.nmtTestsCount, 11, 'Must evaluate all 11 NMT tests (2023–2026)');
  assert.ok(trends.archiveGhosts.totalGhostTasks > 0, 'Must detect archive ghost comebacks in NMT');
  assert.ok(trends.archiveGhosts.avgPerTest >= 0);
  for (const inst of trends.archiveGhosts.instances) {
    assert.ok(inst.year >= 2023, 'Archive ghost instances must belong to NMT 2023–2026');
    assert.ok(inst.gapYears > 5, 'Archive ghost gap must be strictly greater than 5 years');
  }

  // 4. Year evolution (2007-2026, 19 distinct exam years)
  assert.equal(trends.yearEvolution.length, 19, 'Must cover all 19 distinct exam years (no 2022)');
  for (let i = 0; i < trends.yearEvolution.length; i++) {
    const row = trends.yearEvolution[i];
    if (i > 0) {
      assert.ok(row.year > trends.yearEvolution[i - 1].year, 'Years must be strictly ascending');
    }
    const countSum = Object.values(row.counts).reduce((a, b) => a + b, 0);
    assert.equal(countSum, row.totalTasks, `Section counts must sum to totalTasks for ${row.year}`);
    const shareSum = Object.values(row.shares).reduce((a, b) => a + b, 0);
    assert.ok(
      shareSum >= 99.5 && shareSum <= 100.5,
      `Section shares must sum to ~100% for ${row.year} (got ${shareSum})`,
    );
  }

  // 5. NMT matrix (positions 1-20 + extra 21-22)
  assert.equal(trends.nmtMatrix.length, 20, 'NMT matrix must have positions 1..20');
  for (let i = 0; i < 20; i++) {
    const slot = trends.nmtMatrix[i];
    assert.equal(slot.qNum, i + 1);
    assert.equal(slot.isHardSlot, i + 1 >= 15, 'Slots 15..20 must be flagged isHardSlot');
  }
  assert.ok(
    trends.nmtExtraPositions.every((p) => p.qNum >= 21),
    'Extra positions must only contain qNum >= 21',
  );
});

