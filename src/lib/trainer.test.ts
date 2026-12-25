import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { EXAM_TESTS, PHYSICS_TEMPLATES } from './database.ts';
import { ALL_TRAINER_TASKS } from './tasksLoader.ts';
import { PROCESS_NOTES } from '../data/processNotes.ts';
import { hasBalancedMathDelimiters, splitMathSegments } from './math.ts';
import { resolveDiagramUrl, type NmtStorageAdapter } from './embed.ts';
import {
  buildVariantQueue,
  computeTemplatePriority,
  computeTrainerSummary,
  computeVariantSummary,
  createEmptyTrainerProgress,
  evaluateTrainerAnswer,
  evaluateVariantAnswer,
  parseExplanationParts,
  resetVariantProgress,
  resolveVariantSlotKey,
  selectTrainerQueue,
} from './trainer.ts';
import {
  loadProgressWithAdapter,
  loadTrainerProgressWithAdapter,
  sanitizeTrainerProgress,
  saveProgressWithAdapter,
  saveTrainerProgressWithAdapter,
} from './storage.ts';

test('sharded tasks cover all 99 templates with valid options, answer bounds, and 3-part exp', () => {
  assert.ok(
    ALL_TRAINER_TASKS.length >= 99,
    `Expected at least 99 tasks across shards, got ${ALL_TRAINER_TASKS.length}`,
  );

  const validTplIds = new Set(PHYSICS_TEMPLATES.map((t) => t.id));
  const coveredTplIds = new Set<string>();
  const seenTaskIds = new Set<string>();

  for (const task of ALL_TRAINER_TASKS) {
    assert.ok(task.id.length > 0, 'Task ID must be non-empty');
    assert.ok(!seenTaskIds.has(task.id), `Duplicate task ID: ${task.id}`);
    seenTaskIds.add(task.id);

    assert.ok(
      validTplIds.has(task.tplId),
      `Task ${task.id} references unknown template ${task.tplId}`,
    );
    coveredTplIds.add(task.tplId);

    assert.ok(task.q.trim().length > 10, `Task ${task.id} question too short`);
    assert.equal(task.opts.length, 4, `Task ${task.id} must have 4 options`);
    const uniqueOpts = new Set(task.opts.map((o) => o.trim()));
    assert.equal(uniqueOpts.size, 4, `Task ${task.id} options must be distinct`);

    assert.ok(
      Number.isInteger(task.ans) && task.ans >= 0 && task.ans < task.opts.length,
      `Task ${task.id} has invalid ans index ${task.ans}`,
    );

    const parsed = parseExplanationParts(task.exp);
    assert.equal(
      parsed.isStructured,
      true,
      `Task ${task.id} exp must follow 3-part 'Дано -> Трюк -> Розрахунок' format: ${task.exp}`,
    );
    assert.ok(parsed.given.length > 0 && parsed.trick.length > 0 && parsed.calculation.length > 0);
  }

  for (const tpl of PHYSICS_TEMPLATES) {
    assert.ok(
      coveredTplIds.has(tpl.id),
      `Template ${tpl.id} is missing a trainer task in src/data/tasks/*.json`,
    );
  }
});

test('all tasks have balanced LaTeX delimiters and every formula compiles cleanly in KaTeX', () => {
  for (const task of ALL_TRAINER_TASKS) {
    const fields = [task.q, ...task.opts, task.exp];
    for (const field of fields) {
      assert.ok(
        hasBalancedMathDelimiters(field),
        `Unbalanced math delimiters in task ${task.id}: ${field}`,
      );
      const segments = splitMathSegments(field);
      for (const seg of segments) {
        if (seg.type !== 'text') {
          assert.doesNotThrow(
            () =>
              katex.renderToString(seg.content, {
                displayMode: seg.type === 'display',
                throwOnError: true,
                strict: 'ignore',
              }),
            `KaTeX error in task ${task.id} formula "${seg.content}"`,
          );
        }
      }
    }
  }
});

test('all 99 templates have PDF-grounded process notes and valid KaTeX formulas', () => {
  for (const tpl of PHYSICS_TEMPLATES) {
    const note = PROCESS_NOTES[tpl.id];
    assert.ok(note && note.trim().length > 25, `Missing or too short PROCESS_NOTES entry for ${tpl.id}`);
    const fields = [
      note,
      ...tpl.refFormulas,
      tpl.mathTrick?.summary ?? '',
      tpl.mathTrick?.derivation ?? '',
      ...tpl.steps,
    ];
    for (const field of fields) {
      assert.ok(hasBalancedMathDelimiters(field), `Unbalanced delimiters in ${tpl.id}: ${field}`);
      for (const seg of splitMathSegments(field)) {
        if (seg.type !== 'text') {
          assert.doesNotThrow(
            () =>
              katex.renderToString(seg.content, {
                displayMode: seg.type === 'display',
                throwOnError: true,
                strict: 'ignore',
              }),
            `KaTeX error in ${tpl.id} formula "${seg.content}"`,
          );
        }
      }
    }
  }
});

test('splitMathSegments handles inline, display, currency, and unmatched delimiters safely', () => {
  assert.deepEqual(splitMathSegments('Ціна $50 або $100 без формули'), [
    { type: 'text', content: 'Ціна $50 або $100 без формули' },
  ]);
  assert.deepEqual(splitMathSegments('Формула $E = mc^2$ та блок $$v = \\frac{s}{t}$$'), [
    { type: 'text', content: 'Формула ' },
    { type: 'inline', content: 'E = mc^2' },
    { type: 'text', content: ' та блок ' },
    { type: 'display', content: 'v = \\frac{s}{t}' },
  ]);
  assert.deepEqual(splitMathSegments('Незакритий $x^2 залишок'), [
    { type: 'text', content: 'Незакритий $x^2 залишок' },
  ]);
});

test('selectTrainerQueue prioritizes unfamiliar and low-accuracy templates over mastered ones', () => {
  const mech01 = PHYSICS_TEMPLATES.find((t) => t.id === 'MECH-01')!;
  const mech02 = PHYSICS_TEMPLATES.find((t) => t.id === 'MECH-02')!;

  const pMastered = computeTemplatePriority(mech01, {
    learnedTemplateIds: new Set(['MECH-01']),
    coveredTemplateIds: new Set(['MECH-01']),
    templateStats: {
      'MECH-01': { attempts: 3, correct: 3, lastAnsweredAt: '2026-01-01T00:00:00Z' },
    },
  });

  const pWeak = computeTemplatePriority(mech02, {
    learnedTemplateIds: new Set(['MECH-01']),
    coveredTemplateIds: new Set(['MECH-01']),
    templateStats: {
      'MECH-02': { attempts: 2, correct: 0, lastAnsweredAt: '2026-01-01T00:00:00Z' },
    },
  });

  assert.ok(
    pWeak.priority > pMastered.priority,
    'Unlearned + 0% accuracy template must rank significantly higher than mastered template',
  );

  const progress = createEmptyTrainerProgress();
  progress.solvedTaskIds = ['m01'];
  progress.templateStats['MECH-01'] = {
    attempts: 2,
    correct: 2,
    lastAnsweredAt: '2026-01-01T00:00:00Z',
  };
  progress.templateStats['MECH-02'] = {
    attempts: 2,
    correct: 0,
    lastAnsweredAt: '2026-01-01T00:00:00Z',
  };

  const queue = selectTrainerQueue(ALL_TRAINER_TASKS, PHYSICS_TEMPLATES, {
    mode: 'smart_gaps',
    section: 'mechanics',
    learnedTemplateIds: new Set(['MECH-01']),
    coveredTemplateIds: new Set(['MECH-01']),
    progress,
  });

  assert.ok(queue.length > 0);
  assert.equal(queue[0].template.id, 'MECH-02', 'Weak unlearned template should lead smart queue');
  const m01Idx = queue.findIndex((item) => item.task.id === 'm01');
  const m02Idx = queue.findIndex((item) => item.task.id === 'm02');
  assert.ok(m02Idx < m01Idx, 'Unsolved weak task m02 must precede already-mastered m01');
});

test('evaluateTrainerAnswer updates score, streak, solved tasks, and accuracy summary', () => {
  const sampleTask = ALL_TRAINER_TASKS.find((t) => t.id === 'el09')!;
  let progress = createEmptyTrainerProgress();

  const res1 = evaluateTrainerAnswer(progress, sampleTask, sampleTask.ans, '2026-05-01T10:00:00Z');
  assert.equal(res1.isCorrect, true);
  assert.equal(res1.pointsAwarded, 10);
  assert.equal(res1.nextProgress.streak, 1);
  assert.equal(res1.templateAccuracy, 100);
  assert.ok(res1.nextProgress.solvedTaskIds.includes('el09'));
  progress = res1.nextProgress;

  const wrongIdx = (sampleTask.ans + 1) % 4;
  const res2 = evaluateTrainerAnswer(progress, sampleTask, wrongIdx, '2026-05-01T10:01:00Z');
  assert.equal(res2.isCorrect, false);
  assert.equal(res2.pointsAwarded, 0);
  assert.equal(res2.nextProgress.streak, 0);
  assert.equal(res2.nextProgress.bestStreak, 1);
  assert.equal(res2.templateAccuracy, 50);
  assert.ok(!res2.nextProgress.solvedTaskIds.includes('el09'));

  const summary = computeTrainerSummary(res2.nextProgress, PHYSICS_TEMPLATES, new Set());
  assert.equal(summary.overallAccuracy, 50);
  assert.equal(summary.weakTemplatesCount, 1);
  assert.equal(summary.weakTemplates[0].template.id, sampleTask.tplId);
});

test('buildVariantQueue, evaluateVariantAnswer, computeVariantSummary, and resetVariantProgress work for whole NMT tests', () => {
  const nmtTests = EXAM_TESTS.filter((t) => t.examType === 'NMT');
  assert.equal(nmtTests.length, 11);

  for (const testItem of nmtTests) {
    const slots = buildVariantQueue(testItem.id, ALL_TRAINER_TASKS, PHYSICS_TEMPLATES);
    assert.ok(slots.length >= 15, `NMT test ${testItem.id} should produce >= 15 ordered slots, got ${slots.length}`);
    const slotKeys = new Set(slots.map((s) => s.slotKey));
    assert.equal(slotKeys.size, slots.length, `Slot keys must be unique in test ${testItem.id}`);
    for (let i = 1; i < slots.length; i++) {
      assert.ok(slots[i].qNum >= slots[i - 1].qNum, `Slots must be sorted by qNum in ${testItem.id}`);
    }
  }

  const v26 = buildVariantQueue('2026_1', ALL_TRAINER_TASKS, PHYSICS_TEMPLATES);
  assert.equal(v26.length, 22);
  let progress = createEmptyTrainerProgress();

  // Answer first slot right and second slot wrong
  const eval1 = evaluateVariantAnswer(progress, '2026_1', v26[0].slotKey, v26[0].task, v26[0].task.ans);
  progress = eval1.nextProgress;
  const wrongIdx = (v26[1].task.ans + 1) % 4;
  const eval2 = evaluateVariantAnswer(progress, '2026_1', v26[1].slotKey, v26[1].task, wrongIdx);
  progress = eval2.nextProgress;

  const summary = computeVariantSummary(v26, progress.variantAnswers?.['2026_1']);
  assert.equal(summary.total, 22);
  assert.equal(summary.answeredCount, 2);
  assert.equal(summary.correctCount, 1);
  assert.equal(summary.wrongCount, 1);
  assert.equal(summary.accuracyPct, 50);
  assert.equal(summary.isComplete, false);
  assert.equal(summary.weakTemplates.length, 1);
  assert.equal(summary.weakTemplates[0].id, v26[1].template.id);

  const reset = resetVariantProgress(progress, '2026_1');
  assert.equal(reset.variantAnswers?.['2026_1'], undefined);

  assert.equal(resolveVariantSlotKey(v26, v26[5].qNum, v26[5].template.id), v26[5].slotKey);
  assert.equal(resolveVariantSlotKey(v26, v26[0].qNum, null), v26[0].slotKey);
  assert.equal(resolveVariantSlotKey(v26, 999, 'NOPE'), null);
});

test('sanitizeTrainerProgress strips invalid templates and clamps corrupted numbers and variantAnswers', () => {
  const validTpls = new Set(PHYSICS_TEMPLATES.map((t) => t.id));
  const sanitized = sanitizeTrainerProgress(
    {
      score: -50,
      streak: 3,
      bestStreak: 5,
      totalAnswered: 4,
      totalCorrect: 2,
      solvedTaskIds: ['m01', 'm01'],
      templateStats: {
        'MECH-01': { attempts: 3, correct: 10, lastAnsweredAt: '2026-01-01T00:00:00Z' },
        'FAKE-99': { attempts: 5, correct: 5, lastAnsweredAt: '2026-01-01T00:00:00Z' },
      },
      variantAnswers: {
        '2026_1': { '1': 2, '2': 99, 'bad': -1 },
      },
    },
    validTpls,
  );

  assert.equal(sanitized.score, 0);
  assert.deepEqual(sanitized.solvedTaskIds, ['m01']);
  assert.equal(sanitized.templateStats['FAKE-99'], undefined);
  assert.equal(sanitized.templateStats['MECH-01'].correct, 3);
  assert.deepEqual(sanitized.variantAnswers?.['2026_1'], { '1': 2 });
});

test('all diagram tasks reference real non-empty raw and annotated SVG pairs and diagrams mode filters correctly', () => {
  const diagramTasks = ALL_TRAINER_TASKS.filter((t) => Boolean(t.img));
  assert.ok(diagramTasks.length >= 10, `Expected >= 10 diagram tasks, got ${diagramTasks.length}`);

  const publicRoot = path.join(process.cwd(), 'public');
  for (const task of diagramTasks) {
    assert.ok(task.img && task.imgExp, `Diagram task ${task.id} must have both img and imgExp`);
    assert.notEqual(task.img, task.imgExp, `Diagram task ${task.id} raw and annotated images must differ`);

    const rawPath = path.join(publicRoot, task.img);
    const annPath = path.join(publicRoot, task.imgExp);
    assert.ok(fs.existsSync(rawPath), `Missing raw SVG: ${rawPath}`);
    assert.ok(fs.existsSync(annPath), `Missing annotated SVG: ${annPath}`);

    const rawContent = fs.readFileSync(rawPath, 'utf8');
    const annContent = fs.readFileSync(annPath, 'utf8');
    assert.ok(rawContent.includes('<svg') && rawContent.length > 200, `Invalid raw SVG: ${rawPath}`);
    assert.ok(annContent.includes('<svg') && annContent.length > rawContent.length, `Annotated SVG must extend raw SVG: ${annPath}`);
  }

  const queue = selectTrainerQueue(ALL_TRAINER_TASKS, PHYSICS_TEMPLATES, {
    mode: 'diagrams',
    section: 'all',
    learnedTemplateIds: new Set(),
    coveredTemplateIds: new Set(),
    progress: createEmptyTrainerProgress(),
  });
  assert.equal(queue.length, diagramTasks.length);
  assert.ok(queue.every((item) => Boolean(item.task.img && item.task.imgExp)));
});

test('async NmtStorageAdapter persists and isolates keys by prefix and resolveDiagramUrl normalizes paths', async () => {
  const store = new Map<string, string>();
  const adapter: NmtStorageAdapter = {
    getItem: async (k) => store.get(k) ?? null,
    setItem: async (k, v) => {
      store.set(k, v);
    },
    removeItem: async (k) => {
      store.delete(k);
    },
  };

  const validTests = new Set(EXAM_TESTS.map((t) => t.id));
  const validTpls = new Set(PHYSICS_TEMPLATES.map((t) => t.id));

  await saveProgressWithAdapter(
    adapter,
    {
      version: 1,
      completedTestIds: ['2026_1'],
      learnedTemplateIds: ['MECH-03'],
      updatedAt: '2026-06-01T12:00:00Z',
    },
    'hub_phy_',
  );

  const trainerSample = createEmptyTrainerProgress();
  trainerSample.score = 45;
  trainerSample.solvedTaskIds = ['DG-MECH03-1'];
  await saveTrainerProgressWithAdapter(adapter, trainerSample, 'hub_phy_');

  assert.ok(store.has('hub_phy_templates_progress_v1'));
  assert.ok(store.has('hub_phy_trainer_progress_v1'));

  const loadedProg = await loadProgressWithAdapter(adapter, validTests, validTpls, 'hub_phy_');
  const loadedOther = await loadProgressWithAdapter(adapter, validTests, validTpls, 'other_');
  const loadedTr = await loadTrainerProgressWithAdapter(adapter, validTpls, 'hub_phy_');

  assert.deepEqual(loadedProg.completedTestIds, ['2026_1']);
  assert.deepEqual(loadedProg.learnedTemplateIds, ['MECH-03']);
  assert.deepEqual(loadedOther.completedTestIds, []);
  assert.equal(loadedTr.score, 45);
  assert.deepEqual(loadedTr.solvedTaskIds, ['DG-MECH03-1']);

  assert.equal(resolveDiagramUrl('diagrams/mech03-vx-raw.svg'), '/diagrams/mech03-vx-raw.svg');
  assert.equal(resolveDiagramUrl('/diagrams/mech03-vx-raw.svg', '/nmt-hub/physics'), '/nmt-hub/physics/diagrams/mech03-vx-raw.svg');
  assert.equal(resolveDiagramUrl('https://cdn.example.com/a.svg', '/sub/'), 'https://cdn.example.com/a.svg');
});
