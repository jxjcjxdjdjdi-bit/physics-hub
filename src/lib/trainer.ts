import type {
  PhysicsTemplate,
  SectionId,
  TemplateTrainerStats,
  TrainerFocusMode,
  TrainerProgress,
  TrainerTask,
} from '../types/physics';

export interface ParsedExplanation {
  given: string;
  trick: string;
  calculation: string;
  isStructured: boolean;
}

export function createEmptyTrainerProgress(): TrainerProgress {
  return {
    score: 0,
    streak: 0,
    bestStreak: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    solvedTaskIds: [],
    templateStats: {},
    variantAnswers: {},
    updatedAt: new Date().toISOString(),
  };
}

export function parseExplanationParts(exp: string): ParsedExplanation {
  const parts = exp
    .split('->')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length >= 3) {
    return {
      given: parts[0],
      trick: parts.slice(1, parts.length - 1).join(' -> '),
      calculation: parts[parts.length - 1],
      isStructured: true,
    };
  }
  return {
    given: exp.trim(),
    trick: '',
    calculation: '',
    isStructured: false,
  };
}

export function getTemplateAccuracy(
  stat: TemplateTrainerStats | undefined,
): number | null {
  if (!stat || stat.attempts <= 0) return null;
  return Math.round((stat.correct / stat.attempts) * 100);
}

export interface TemplatePriorityInput {
  learnedTemplateIds: Set<string>;
  coveredTemplateIds: Set<string>;
  templateStats: Record<string, TemplateTrainerStats>;
}

export function computeTemplatePriority(
  tpl: PhysicsTemplate,
  input: TemplatePriorityInput,
): { priority: number; reasons: string[] } {
  let priority = 0;
  const reasons: string[] = [];
  const isLearned = input.learnedTemplateIds.has(tpl.id);
  const isCovered = input.coveredTemplateIds.has(tpl.id);
  const stat = input.templateStats[tpl.id];
  const accuracy = getTemplateAccuracy(stat);

  if (!isLearned) {
    priority += 100;
    reasons.push('Не вивчено вручну');
  }

  if (!isCovered) {
    priority += 40;
    reasons.push('Поза пройденими тестами');
  }

  if (stat && stat.attempts > 0 && accuracy !== null) {
    if (accuracy < 70) {
      priority += 95 + (70 - accuracy);
      reasons.push(`Низька точність (${accuracy}%)`);
    } else if (accuracy < 85 && !isLearned) {
      priority += 35;
      reasons.push(`Варто закріпити (${accuracy}%)`);
    } else {
      priority -= 40;
    }
  } else {
    priority += 65;
    reasons.push('Ще не тренували');
  }

  if (tpl.mathTrick) {
    priority += 15;
  }

  if (isLearned && accuracy !== null && accuracy >= 80) {
    priority -= 80;
  }

  return { priority, reasons };
}

export interface SelectQueueOptions {
  mode: TrainerFocusMode;
  section: 'all' | SectionId;
  targetTemplateId?: string | null;
  learnedTemplateIds: Set<string>;
  coveredTemplateIds: Set<string>;
  progress: TrainerProgress;
}

export interface RankedTrainerTask {
  task: TrainerTask;
  template: PhysicsTemplate;
  priority: number;
  reasons: string[];
  alreadySolved: boolean;
  accuracy: number | null;
  attempts: number;
}

export function selectTrainerQueue(
  tasks: TrainerTask[],
  templates: PhysicsTemplate[],
  options: SelectQueueOptions,
): RankedTrainerTask[] {
  const tplById = new Map(templates.map((t) => [t.id, t]));
  const solvedSet = new Set(options.progress.solvedTaskIds);

  const enriched: RankedTrainerTask[] = [];

  for (const task of tasks) {
    const template = tplById.get(task.tplId);
    if (!template) continue;

    if (options.section !== 'all' && template.section !== options.section) {
      continue;
    }

    if (
      options.mode === 'template' &&
      options.targetTemplateId &&
      task.tplId !== options.targetTemplateId
    ) {
      continue;
    }

    if (options.mode === 'diagrams' && !task.img) {
      continue;
    }

    const stat = options.progress.templateStats[task.tplId];
    const accuracy = getTemplateAccuracy(stat);
    const attempts = stat?.attempts ?? 0;

    if (options.mode === 'low_accuracy') {
      const isWeak =
        (accuracy !== null && accuracy < 75) ||
        (!options.learnedTemplateIds.has(task.tplId) && attempts === 0);
      if (!isWeak) continue;
    }

    const { priority, reasons } = computeTemplatePriority(template, {
      learnedTemplateIds: options.learnedTemplateIds,
      coveredTemplateIds: options.coveredTemplateIds,
      templateStats: options.progress.templateStats,
    });

    const alreadySolved = solvedSet.has(task.id);
    const effectivePriority =
      priority + (alreadySolved ? -55 : 25) - attempts * 6;

    enriched.push({
      task,
      template,
      priority: effectivePriority,
      reasons,
      alreadySolved,
      accuracy,
      attempts,
    });
  }

  // Fallback: if low_accuracy filter yielded nothing (user mastered everything!), show all section items
  if (enriched.length === 0 && options.mode === 'low_accuracy') {
    return selectTrainerQueue(tasks, templates, {
      ...options,
      mode: 'all',
    });
  }

  enriched.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (a.alreadySolved !== b.alreadySolved) return a.alreadySolved ? 1 : -1;
    if (a.attempts !== b.attempts) return a.attempts - b.attempts;
    return a.task.id.localeCompare(b.task.id);
  });

  return enriched;
}

export interface AnswerEvaluationResult {
  isCorrect: boolean;
  pointsAwarded: number;
  nextProgress: TrainerProgress;
  templateStat: TemplateTrainerStats;
  templateAccuracy: number;
}

export function evaluateTrainerAnswer(
  prev: TrainerProgress,
  task: TrainerTask,
  selectedOptionIndex: number,
  nowIso = new Date().toISOString(),
): AnswerEvaluationResult {
  const isCorrect = selectedOptionIndex === task.ans;
  const nextStreak = isCorrect ? prev.streak + 1 : 0;
  const streakBonus = isCorrect ? Math.min(5, Math.max(0, nextStreak - 1)) : 0;
  const pointsAwarded = isCorrect ? 10 + streakBonus : 0;

  const existingStat = prev.templateStats[task.tplId] ?? {
    attempts: 0,
    correct: 0,
    lastAnsweredAt: nowIso,
  };

  const nextStat: TemplateTrainerStats = {
    attempts: existingStat.attempts + 1,
    correct: existingStat.correct + (isCorrect ? 1 : 0),
    lastAnsweredAt: nowIso,
  };

  const nextSolved = isCorrect
    ? Array.from(new Set([...prev.solvedTaskIds, task.id]))
    : prev.solvedTaskIds.filter((id) => id !== task.id);

  const nextProgress: TrainerProgress = {
    score: prev.score + pointsAwarded,
    streak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    totalAnswered: prev.totalAnswered + 1,
    totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
    solvedTaskIds: nextSolved,
    templateStats: {
      ...prev.templateStats,
      [task.tplId]: nextStat,
    },
    variantAnswers: prev.variantAnswers ?? {},
    updatedAt: nowIso,
  };

  return {
    isCorrect,
    pointsAwarded,
    nextProgress,
    templateStat: nextStat,
    templateAccuracy: getTemplateAccuracy(nextStat) ?? 0,
  };
}

export interface TrainerSummaryStats {
  overallAccuracy: number;
  practicedTemplatesCount: number;
  weakTemplatesCount: number;
  unfamiliarTemplatesCount: number;
  solvedTasksCount: number;
  weakTemplates: {
    template: PhysicsTemplate;
    attempts: number;
    correct: number;
    accuracy: number;
  }[];
}

export function computeTrainerSummary(
  progress: TrainerProgress,
  templates: PhysicsTemplate[],
  learnedTemplateIds: Set<string>,
): TrainerSummaryStats {
  const overallAccuracy =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;

  let practicedTemplatesCount = 0;
  let unfamiliarTemplatesCount = 0;
  const weakTemplates: TrainerSummaryStats['weakTemplates'] = [];

  for (const tpl of templates) {
    const st = progress.templateStats[tpl.id];
    const acc = getTemplateAccuracy(st);
    if (st && st.attempts > 0 && acc !== null) {
      practicedTemplatesCount += 1;
      if (acc < 75) {
        weakTemplates.push({
          template: tpl,
          attempts: st.attempts,
          correct: st.correct,
          accuracy: acc,
        });
      }
    } else if (!learnedTemplateIds.has(tpl.id)) {
      unfamiliarTemplatesCount += 1;
    }
  }

  weakTemplates.sort(
    (a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts,
  );

  return {
    overallAccuracy,
    practicedTemplatesCount,
    weakTemplatesCount: weakTemplates.length,
    unfamiliarTemplatesCount,
    solvedTasksCount: progress.solvedTaskIds.length,
    weakTemplates,
  };
}

export interface VariantTaskSlot {
  slotKey: string;
  qNum: number;
  decoration: string;
  note?: string;
  template: PhysicsTemplate;
  task: TrainerTask;
  isExactVariantTask: boolean;
}

export function buildVariantQueue(
  testId: string,
  tasks: TrainerTask[],
  templates: PhysicsTemplate[],
): VariantTaskSlot[] {
  const rawSlots: {
    qNum: number;
    decoration: string;
    note?: string;
    template: PhysicsTemplate;
  }[] = [];

  for (const tpl of templates) {
    for (const dec of tpl.decorations) {
      if (dec.testId === testId) {
        rawSlots.push({
          qNum: dec.qNum,
          decoration: dec.decoration,
          note: dec.note,
          template: tpl,
        });
      }
    }
  }

  rawSlots.sort(
    (a, b) => a.qNum - b.qNum || a.template.id.localeCompare(b.template.id),
  );

  const tasksByTpl = new Map<string, TrainerTask[]>();
  for (const task of tasks) {
    const list = tasksByTpl.get(task.tplId);
    if (list) list.push(task);
    else tasksByTpl.set(task.tplId, [task]);
  }

  const usedTaskIds = new Set<string>();
  const qNumCounts = new Map<number, number>();
  const result: VariantTaskSlot[] = [];

  for (const slot of rawSlots) {
    const candidates = tasksByTpl.get(slot.template.id) ?? [];
    if (candidates.length === 0) continue;

    // 1. Exact task matching testId + qNum
    let picked = candidates.find(
      (t) => t.testId === testId && t.qNum === slot.qNum,
    );
    const isExactVariantTask = Boolean(picked);

    // 2. Task matching testId
    if (!picked) {
      picked = candidates.find(
        (t) => t.testId === testId && !usedTaskIds.has(t.id),
      );
    }

    // 3. Unused task for this template
    if (!picked) {
      picked = candidates.find((t) => !usedTaskIds.has(t.id));
    }

    // 4. Fallback to first candidate for this template
    if (!picked) {
      picked = candidates[0];
    }

    usedTaskIds.add(picked.id);
    const countForQ = qNumCounts.get(slot.qNum) ?? 0;
    qNumCounts.set(slot.qNum, countForQ + 1);
    const slotKey =
      countForQ === 0 ? `${slot.qNum}` : `${slot.qNum}_${slot.template.id}`;

    result.push({
      slotKey,
      qNum: slot.qNum,
      decoration: slot.decoration,
      note: slot.note,
      template: slot.template,
      task: picked,
      isExactVariantTask,
    });
  }

  return result;
}

export function resolveVariantSlotKey(
  slots: VariantTaskSlot[],
  qNum?: number | null,
  templateId?: string | null,
): string | null {
  if (slots.length === 0) return null;
  if (typeof qNum === 'number') {
    if (templateId) {
      const exact = slots.find(
        (slot) => slot.qNum === qNum && slot.template.id === templateId,
      );
      if (exact) return exact.slotKey;
    }
    const byNum = slots.find((slot) => slot.qNum === qNum);
    if (byNum) return byNum.slotKey;
  }
  if (templateId) {
    const byTpl = slots.find((slot) => slot.template.id === templateId);
    if (byTpl) return byTpl.slotKey;
  }
  return null;
}

export function evaluateVariantAnswer(
  prev: TrainerProgress,
  testId: string,
  slotKey: string,
  task: TrainerTask,
  selectedOptionIndex: number,
  nowIso = new Date().toISOString(),
): AnswerEvaluationResult {
  const base = evaluateTrainerAnswer(prev, task, selectedOptionIndex, nowIso);
  const prevVariant = prev.variantAnswers?.[testId] ?? {};

  return {
    ...base,
    nextProgress: {
      ...base.nextProgress,
      variantAnswers: {
        ...(prev.variantAnswers ?? {}),
        [testId]: {
          ...prevVariant,
          [slotKey]: selectedOptionIndex,
        },
      },
    },
  };
}

export function resetVariantProgress(
  prev: TrainerProgress,
  testId: string,
  nowIso = new Date().toISOString(),
): TrainerProgress {
  const nextVariants = { ...(prev.variantAnswers ?? {}) };
  delete nextVariants[testId];
  return {
    ...prev,
    variantAnswers: nextVariants,
    updatedAt: nowIso,
  };
}

export interface VariantSummary {
  total: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  accuracyPct: number;
  isComplete: boolean;
  weakTemplates: PhysicsTemplate[];
}

export function computeVariantSummary(
  slots: VariantTaskSlot[],
  answers: Record<string, number> | undefined,
): VariantSummary {
  const total = slots.length;
  let answeredCount = 0;
  let correctCount = 0;
  let wrongCount = 0;
  const weakSet = new Map<string, PhysicsTemplate>();

  for (const slot of slots) {
    const chosen = answers?.[slot.slotKey];
    if (typeof chosen !== 'number') continue;
    answeredCount += 1;
    if (chosen === slot.task.ans) {
      correctCount += 1;
    } else {
      wrongCount += 1;
      weakSet.set(slot.template.id, slot.template);
    }
  }

  const accuracyPct =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  return {
    total,
    answeredCount,
    correctCount,
    wrongCount,
    accuracyPct,
    isComplete: total > 0 && answeredCount === total,
    weakTemplates: Array.from(weakSet.values()),
  };
}
