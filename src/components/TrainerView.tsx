import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  Eye,
  Flame,
  HardDrive,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  Sparkles,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import { SECTION_MAP, SECTIONS } from '../lib/database';
import { resolveDiagramUrl } from '../lib/embed';
import { PROCESS_NOTES } from '../data/processNotes';
import {
  buildVariantQueue,
  computeTrainerSummary,
  computeVariantSummary,
  evaluateTrainerAnswer,
  evaluateVariantAnswer,
  getTemplateAccuracy,
  parseExplanationParts,
  resetVariantProgress,
  resolveVariantSlotKey,
  selectTrainerQueue,
} from '../lib/trainer';
import type {
  ExamTest,
  PhysicsTemplate,
  SectionId,
  TrainerFocusMode,
  TrainerProgress,
  TrainerTask,
} from '../types/physics';
import { MathText } from './MathText';

const OPTION_LETTERS = ['А', 'Б', 'В', 'Г'] as const;

interface TrainerViewProps {
  tasks: TrainerTask[];
  templates: PhysicsTemplate[];
  tests: ExamTest[];
  completedTestIds: Set<string>;
  coveredTemplateIds: Set<string>;
  learnedTemplateIds: Set<string>;
  progress: TrainerProgress;
  telegramCloudActive: boolean;
  storageLabel?: string;
  diagramsBasePath?: string;
  focusTemplateId: string | null;
  focusTestId: string | null;
  focusVariantTarget?: { testId: string; qNum?: number; templateId?: string } | null;
  onClearFocusTemplate: () => void;
  onClearFocusTest: () => void;
  onUpdateProgress: (next: TrainerProgress) => void;
  onResetTrainer: () => void;
  onToggleLearned: (templateId: string) => void;
  onMarkTestCompleted: (testId: string) => void;
  onOpenTemplate: (templateId: string) => void;
}

export function TrainerView({
  tasks,
  templates,
  tests,
  completedTestIds,
  coveredTemplateIds,
  learnedTemplateIds,
  progress,
  telegramCloudActive,
  storageLabel,
  diagramsBasePath = '/',
  focusTemplateId,
  focusTestId,
  focusVariantTarget,
  onClearFocusTemplate,
  onClearFocusTest,
  onUpdateProgress,
  onResetTrainer,
  onToggleLearned,
  onMarkTestCompleted,
  onOpenTemplate,
}: TrainerViewProps) {
  const initialTestId = focusVariantTarget?.testId ?? focusTestId;
  const [mode, setMode] = useState<TrainerFocusMode>(() =>
    initialTestId ? 'variant' : focusTemplateId ? 'template' : 'smart_gaps',
  );
  const [section, setSection] = useState<'all' | SectionId>('all');
  const [targetTemplateId, setTargetTemplateId] = useState<string | null>(
    focusTemplateId,
  );
  const [selectedTestId, setSelectedTestId] = useState<string>(
    () => initialTestId ?? tests[0]?.id ?? '2026_1',
  );
  const [activeSlotKey, setActiveSlotKey] = useState<string | null>(null);
  const [pendingSlotTarget, setPendingSlotTarget] = useState<{
    testId: string;
    qNum?: number;
    templateId?: string;
  } | null>(() =>
    focusVariantTarget && (focusVariantTarget.qNum || focusVariantTarget.templateId)
      ? focusVariantTarget
      : null,
  );
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [lockedQueuePos, setLockedQueuePos] = useState<number | null>(null);
  const [lastAwarded, setLastAwarded] = useState<number>(0);
  const [hintTemplateId, setHintTemplateId] = useState<string | null>(null);
  const [showAnnotatedDiagram, setShowAnnotatedDiagram] = useState<boolean>(true);

  const diagramTasksCount = useMemo(
    () => tasks.filter((t) => Boolean(t.img)).length,
    [tasks],
  );

  const hintTemplate = useMemo(
    () =>
      hintTemplateId
        ? (templates.find((t) => t.id === hintTemplateId) ?? null)
        : null,
    [hintTemplateId, templates],
  );

  useEffect(() => {
    if (!hintTemplateId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHintTemplateId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hintTemplateId]);

  useEffect(() => {
    setShowAnnotatedDiagram(true);
  }, [activeTaskId, activeSlotKey]);

  useEffect(() => {
    if (!focusTemplateId) return;
    setTargetTemplateId(focusTemplateId);
    setMode('template');
    setSection('all');
    setActiveTaskId(null);
    setSelectedOption(null);
    setLockedQueuePos(null);
    onClearFocusTemplate();
  }, [focusTemplateId, onClearFocusTemplate]);

  useEffect(() => {
    const incomingTestId = focusVariantTarget?.testId ?? focusTestId;
    if (!incomingTestId) return;
    setSelectedTestId(incomingTestId);
    setMode('variant');
    setActiveSlotKey(null);
    setPendingSlotTarget(
      focusVariantTarget && (focusVariantTarget.qNum || focusVariantTarget.templateId)
        ? focusVariantTarget
        : null,
    );
    setLastAwarded(0);
    onClearFocusTest();
  }, [focusTestId, focusVariantTarget, onClearFocusTest]);

  const nmtTests = useMemo(
    () => tests.filter((t) => t.examType === 'NMT'),
    [tests],
  );
  const znoTests = useMemo(
    () => tests.filter((t) => t.examType === 'ZNO'),
    [tests],
  );

  const selectedTestMeta = useMemo(
    () => tests.find((t) => t.id === selectedTestId) ?? tests[0] ?? null,
    [tests, selectedTestId],
  );

  const variantSlots = useMemo(
    () =>
      mode === 'variant' && selectedTestMeta
        ? buildVariantQueue(selectedTestMeta.id, tasks, templates)
        : [],
    [mode, selectedTestMeta, tasks, templates],
  );

  const variantAnswersForTest = useMemo(
    () =>
      selectedTestMeta ? (progress.variantAnswers?.[selectedTestMeta.id] ?? {}) : {},
    [progress.variantAnswers, selectedTestMeta],
  );

  const variantSummary = useMemo(
    () => computeVariantSummary(variantSlots, variantAnswersForTest),
    [variantSlots, variantAnswersForTest],
  );

  useEffect(() => {
    if (mode !== 'variant' || variantSlots.length === 0) return;
    if (pendingSlotTarget && pendingSlotTarget.testId === selectedTestId) {
      const targetKey = resolveVariantSlotKey(
        variantSlots,
        pendingSlotTarget.qNum,
        pendingSlotTarget.templateId,
      );
      setActiveSlotKey(targetKey ?? variantSlots[0].slotKey);
      setPendingSlotTarget(null);
      return;
    }
    if (
      activeSlotKey &&
      variantSlots.some((slot) => slot.slotKey === activeSlotKey)
    ) {
      return;
    }
    const firstUnanswered =
      variantSlots.find(
        (slot) => typeof variantAnswersForTest[slot.slotKey] !== 'number',
      ) ?? variantSlots[0];
    setActiveSlotKey(firstUnanswered.slotKey);
  }, [mode, variantSlots, activeSlotKey, variantAnswersForTest, pendingSlotTarget, selectedTestId]);

  const activeVariantSlotIdx = useMemo(() => {
    if (variantSlots.length === 0) return 0;
    const idx = variantSlots.findIndex((s) => s.slotKey === activeSlotKey);
    return idx >= 0 ? idx : 0;
  }, [variantSlots, activeSlotKey]);

  const activeVariantSlot =
    mode === 'variant' && variantSlots.length > 0
      ? variantSlots[activeVariantSlotIdx]
      : null;

  const queue = useMemo(
    () =>
      mode === 'variant'
        ? []
        : selectTrainerQueue(tasks, templates, {
            mode,
            section,
            targetTemplateId,
            learnedTemplateIds,
            coveredTemplateIds,
            progress,
          }),
    [
      tasks,
      templates,
      mode,
      section,
      targetTemplateId,
      learnedTemplateIds,
      coveredTemplateIds,
      progress,
    ],
  );

  const summary = useMemo(
    () => computeTrainerSummary(progress, templates, learnedTemplateIds),
    [progress, templates, learnedTemplateIds],
  );

  const currentItem = useMemo(() => {
    if (mode === 'variant' || queue.length === 0) return null;
    if (activeTaskId) {
      const found = queue.find((item) => item.task.id === activeTaskId);
      if (found) return found;
    }
    return queue[0];
  }, [mode, queue, activeTaskId]);

  const currentIdx = useMemo(() => {
    if (!currentItem) return 0;
    const idx = queue.findIndex((i) => i.task.id === currentItem.task.id);
    return idx >= 0 ? idx : 0;
  }, [queue, currentItem]);

  useEffect(() => {
    if (mode !== 'variant' && currentItem && !activeTaskId) {
      setActiveTaskId(currentItem.task.id);
    }
  }, [mode, currentItem, activeTaskId]);

  const activeTask =
    mode === 'variant'
      ? (activeVariantSlot?.task ?? null)
      : (currentItem?.task ?? null);
  const activeTemplate =
    mode === 'variant'
      ? (activeVariantSlot?.template ?? null)
      : (currentItem?.template ?? null);

  const currentSelectedOption =
    mode === 'variant'
      ? activeVariantSlot &&
        typeof variantAnswersForTest[activeVariantSlot.slotKey] === 'number'
        ? variantAnswersForTest[activeVariantSlot.slotKey]
        : null
      : selectedOption;

  const handleSelectOption = (optionIndex: number) => {
    if (mode === 'variant') {
      if (!activeVariantSlot || !selectedTestMeta) return;
      if (typeof variantAnswersForTest[activeVariantSlot.slotKey] === 'number') {
        return;
      }
      const res = evaluateVariantAnswer(
        progress,
        selectedTestMeta.id,
        activeVariantSlot.slotKey,
        activeVariantSlot.task,
        optionIndex,
      );
      setLastAwarded(res.pointsAwarded);
      onUpdateProgress(res.nextProgress);
      return;
    }

    if (!currentItem || selectedOption !== null) return;
    setLockedQueuePos(currentIdx + 1);
    setSelectedOption(optionIndex);
    setActiveTaskId(currentItem.task.id);
    const result = evaluateTrainerAnswer(
      progress,
      currentItem.task,
      optionIndex,
    );
    setLastAwarded(result.pointsAwarded);
    onUpdateProgress(result.nextProgress);
  };

  const handleNextTask = () => {
    if (mode === 'variant') {
      if (variantSlots.length === 0) return;
      const nextIdx = (activeVariantSlotIdx + 1) % variantSlots.length;
      setActiveSlotKey(variantSlots[nextIdx].slotKey);
      setLastAwarded(0);
      return;
    }
    if (queue.length === 0) return;
    const currentId = currentItem?.task.id;
    const candidate = queue.find((item) => item.task.id !== currentId) ?? queue[0];
    setSelectedOption(null);
    setLockedQueuePos(null);
    setLastAwarded(0);
    setActiveTaskId(candidate.task.id);
  };

  const handlePrevVariantSlot = () => {
    if (variantSlots.length === 0) return;
    const prevIdx =
      (activeVariantSlotIdx - 1 + variantSlots.length) % variantSlots.length;
    setActiveSlotKey(variantSlots[prevIdx].slotKey);
    setLastAwarded(0);
  };

  const handleModeChange = (nextMode: TrainerFocusMode) => {
    setMode(nextMode);
    if (nextMode !== 'template') {
      setTargetTemplateId(null);
    }
    setSelectedOption(null);
    setLockedQueuePos(null);
    setLastAwarded(0);
    setActiveTaskId(null);
    if (nextMode === 'variant') {
      setActiveSlotKey(null);
    }
  };

  const handleDrillSpecificTemplate = (tplId: string) => {
    setTargetTemplateId(tplId);
    setMode('template');
    setSection('all');
    setSelectedOption(null);
    setLockedQueuePos(null);
    setLastAwarded(0);
    setActiveTaskId(null);
  };

  const parsedExp = activeTask ? parseExplanationParts(activeTask.exp) : null;

  const isAnswered = currentSelectedOption !== null;
  const isCurrentCorrect =
    isAnswered && activeTask ? currentSelectedOption === activeTask.ans : false;
  const isLearnedCurrent = activeTemplate
    ? learnedTemplateIds.has(activeTemplate.id)
    : false;
  const currentStat = activeTemplate
    ? progress.templateStats[activeTemplate.id]
    : undefined;
  const currentAccuracy = getTemplateAccuracy(currentStat);

  const isTestCompleted = selectedTestMeta
    ? completedTestIds.has(selectedTestMeta.id)
    : false;

  return (
    <div className="space-y-5">
      {/* Compact KPI Strip */}
      <div className="bg-[#E2E6EC] border border-[#E2E6EC] rounded-xl overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-px">
        <div className="bg-white px-4 sm:px-5 py-3.5 sm:py-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Бали та серія
          </div>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <span className="font-display tabular-nums text-[24px] sm:text-[26px] font-bold text-slate-900 leading-none tracking-tight">
              {progress.score}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 tabular-nums">
              <Flame className="w-3.5 h-3.5" />
              {progress.streak} поспіль
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            Рекорд серії: {progress.bestStreak}
          </div>
        </div>

        <div className="bg-white px-4 sm:px-5 py-3.5 sm:py-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Точність відповідей
          </div>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <span className="font-display tabular-nums text-[24px] sm:text-[26px] font-bold text-[#1D4ED8] leading-none tracking-tight">
              {progress.totalAnswered > 0 ? `${summary.overallAccuracy}%` : '—'}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {progress.totalCorrect}/{progress.totalAnswered} вірно
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            Задач у базі: {tasks.length} ({templates.length} шаблонів)
          </div>
        </div>

        <div className="bg-white px-4 sm:px-5 py-3.5 sm:py-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Охоплення тренажером
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display tabular-nums text-[24px] sm:text-[26px] font-bold text-slate-900 leading-none tracking-tight">
              {summary.practicedTemplatesCount}
              <span className="text-base font-semibold text-slate-400 ml-0.5">
                /{templates.length}
              </span>
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            Слабких (&lt;75%): {summary.weakTemplatesCount} · Нових:{' '}
            {summary.unfamiliarTemplatesCount}
          </div>
        </div>

        <div className="bg-white px-4 sm:px-5 py-3.5 sm:py-4 flex flex-col justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Синхронізація
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-slate-800">
              {storageLabel ? (
                <>
                  <Cloud className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <span>{storageLabel}</span>
                </>
              ) : telegramCloudActive ? (
                <>
                  <Cloud className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <span>Telegram Cloud</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>Локально (браузер)</span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onResetTrainer();
              setSelectedOption(null);
              setLastAwarded(0);
              setActiveTaskId(null);
              setActiveSlotKey(null);
            }}
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-red-700 transition-colors self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Скинути тренажер
          </button>
        </div>
      </div>

      {/* Mode & Variant / Section Selector Bar */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleModeChange('smart_gaps')}
            className={`min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap ${
              mode === 'smart_gaps'
                ? 'bg-[#1D4ED8] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
            }`}
          >
            Розумний підбір
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('variant')}
            className={`min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
              mode === 'variant'
                ? 'bg-[#1D4ED8] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Варіант НМТ
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('low_accuracy')}
            className={`min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap ${
              mode === 'low_accuracy'
                ? 'bg-[#1D4ED8] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
            }`}
          >
            Прогалини
          </button>
          {diagramTasksCount > 0 && (
            <button
              type="button"
              onClick={() => handleModeChange('diagrams')}
              className={`min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                mode === 'diagrams'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              З графіками ({diagramTasksCount})
            </button>
          )}
          <button
            type="button"
            onClick={() => handleModeChange('all')}
            className={`min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap ${
              mode === 'all'
                ? 'bg-[#1D4ED8] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
            }`}
          >
            Усі {tasks.length}
          </button>
          {mode === 'template' && targetTemplateId && (
            <button
              type="button"
              onClick={() => handleModeChange('smart_gaps')}
              className="min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg text-[13px] font-semibold bg-amber-50 border border-amber-200 text-amber-900 whitespace-nowrap"
            >
              Шаблон {targetTemplateId} ×
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          {mode === 'variant' ? (
            <select
              aria-label="Обрати варіант тесту"
              value={selectedTestMeta?.id ?? ''}
              onChange={(e) => {
                setSelectedTestId(e.target.value);
                setActiveSlotKey(null);
                setLastAwarded(0);
              }}
              className="w-full md:min-w-[260px] min-h-[44px] sm:min-h-[40px] px-3 py-2 text-[13px] font-medium border border-[#E2E6EC] rounded-lg bg-white text-slate-800"
            >
              <optgroup label="НМТ (2023–2026)">
                {nmtTests.map((t) => {
                  const ansMap = progress.variantAnswers?.[t.id];
                  const ansCount = ansMap ? Object.keys(ansMap).length : 0;
                  return (
                    <option key={t.id} value={t.id}>
                      {t.shortTitle}
                      {ansCount > 0 ? ` (${ansCount} відп.)` : ''}
                      {completedTestIds.has(t.id) ? ' ✓' : ''}
                    </option>
                  );
                })}
              </optgroup>
              <optgroup label="ЗНО (2007–2021)">
                {znoTests.map((t) => {
                  const ansMap = progress.variantAnswers?.[t.id];
                  const ansCount = ansMap ? Object.keys(ansMap).length : 0;
                  return (
                    <option key={t.id} value={t.id}>
                      {t.shortTitle}
                      {ansCount > 0 ? ` (${ansCount} відп.)` : ''}
                      {completedTestIds.has(t.id) ? ' ✓' : ''}
                    </option>
                  );
                })}
              </optgroup>
            </select>
          ) : (
            <select
              aria-label="Фільтр за розділом фізики"
              value={section}
              onChange={(e) => {
                setSection(e.target.value as 'all' | SectionId);
                setSelectedOption(null);
                setActiveTaskId(null);
              }}
              className="w-full md:w-auto min-h-[44px] sm:min-h-[40px] px-3 py-2 text-[13px] font-medium border border-[#E2E6EC] rounded-lg bg-white text-slate-700"
            >
              <option value="all">Усі розділи фізики</option>
              {SECTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shortLabel}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Whole-Variant Progress & Numbered Question Stepper */}
      {mode === 'variant' && selectedTestMeta && (
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base sm:text-[17px] font-bold text-slate-900">
                  {selectedTestMeta.title}
                </h2>
                {isTestCompleted && (
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3" />
                    У Трекері ✓
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Розібрано у базі: {variantSummary.total} завдань · Виконано:{' '}
                <strong className="text-slate-900">
                  {variantSummary.answeredCount}/{variantSummary.total}
                </strong>{' '}
                · Вірно:{' '}
                <strong className="text-emerald-700">
                  {variantSummary.correctCount}
                </strong>
                {variantSummary.answeredCount > 0 &&
                  ` (${variantSummary.accuracyPct}%)`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isTestCompleted && (
                <button
                  type="button"
                  onClick={() => onMarkTestCompleted(selectedTestMeta.id)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  Позначити пройденим у Трекері
                </button>
              )}
              {variantSummary.answeredCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProgress(
                      resetVariantProgress(progress, selectedTestMeta.id),
                    );
                    setActiveSlotKey(variantSlots[0]?.slotKey ?? null);
                    setLastAwarded(0);
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E6EC] text-xs font-semibold text-slate-600 hover:text-red-700 hover:border-red-200 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Скинути варіант
                </button>
              )}
            </div>
          </div>

          {/* Question Slots Strip */}
          <div className="flex flex-wrap gap-1.5">
            {variantSlots.map((slot) => {
              const chosen = variantAnswersForTest[slot.slotKey];
              const answeredSlot = typeof chosen === 'number';
              const rightSlot = answeredSlot && chosen === slot.task.ans;
              const isCurrent = activeVariantSlot?.slotKey === slot.slotKey;

              let cls =
                'bg-white border-[#E2E6EC] text-slate-700 hover:border-[#1D4ED8]';
              if (answeredSlot) {
                cls = rightSlot
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                  : 'bg-red-50 border-red-400 text-red-800';
              }
              if (isCurrent) {
                cls += ' ring-2 ring-[#1D4ED8] ring-offset-1 font-bold';
              }

              return (
                <button
                  key={slot.slotKey}
                  type="button"
                  onClick={() => {
                    setActiveSlotKey(slot.slotKey);
                    setLastAwarded(0);
                  }}
                  title={`Завдання №${slot.qNum}: ${slot.decoration} (${slot.template.id})`}
                  className={`min-w-[40px] min-h-[40px] px-2 rounded-lg border font-mono-tabular text-xs transition-all ${cls}`}
                >
                  {slot.qNum}
                </button>
              );
            })}
          </div>

          {/* Completion Summary Banner */}
          {variantSummary.isComplete && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-emerald-950">
                  Варіант завершено: {variantSummary.correctCount} з{' '}
                  {variantSummary.total} вірно ({variantSummary.accuracyPct}%)
                </div>
                <div className="text-xs text-emerald-900 mt-0.5">
                  {variantSummary.weakTemplates.length > 0
                    ? `Потребують повторення: ${variantSummary.weakTemplates.map((t) => t.id).join(', ')}`
                    : 'Бездоганно! Усі завдання цього варіанта розв’язано правильно.'}
                </div>
              </div>
              {!isTestCompleted && (
                <button
                  type="button"
                  onClick={() => onMarkTestCompleted(selectedTestMeta.id)}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap"
                >
                  Зарахувати у Трекер ✓
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Problem Stage */}
        <div className="lg:col-span-8 bg-white border border-[#E2E6EC] rounded-xl p-4 sm:p-6">
          {activeTask && activeTemplate ? (
            <>
              {/* Kicker metadata row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                  <span className="font-mono-tabular font-bold text-[#1D4ED8]">
                    {activeTemplate.id}
                  </span>
                  <span>·</span>
                  <span>{SECTION_MAP[activeTemplate.section].shortLabel}</span>
                  <span>·</span>
                  <span className="tabular-nums">
                    {currentAccuracy !== null
                      ? `Точність: ${currentAccuracy}% (${currentStat?.correct}/${currentStat?.attempts})`
                      : 'Перша спроба'}
                  </span>
                  {isLearnedCurrent && (
                    <>
                      <span>·</span>
                      <span className="text-emerald-700 font-semibold">
                        Вивчено
                      </span>
                    </>
                  )}
                </div>

                <div className="font-mono-tabular text-xs text-slate-500">
                  {mode === 'variant' && activeVariantSlot ? (
                    <span>
                      №{activeVariantSlot.qNum} ({activeVariantSlotIdx + 1}/
                      {variantSlots.length})
                    </span>
                  ) : (
                    <span>
                      Задача #{activeTask.id} ·{' '}
                      {isAnswered && lockedQueuePos !== null
                        ? lockedQueuePos
                        : currentIdx + 1}
                      /{queue.length}
                    </span>
                  )}
                </div>
              </div>

              {/* Decoration / Template Title Context */}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">
                  {activeTemplate.title}
                </span>
                {mode === 'variant' && activeVariantSlot && (
                  <span className="text-slate-500">
                    · Сюжет: «{activeVariantSlot.decoration}»
                    {!activeVariantSlot.isExactVariantTask &&
                      ' (тренувальний аналог шаблону)'}
                  </span>
                )}
              </div>

              {/* Question Text with safe LaTeX rendering */}
              <h2 className="mt-2.5 font-display text-[16.5px] sm:text-[18px] font-bold text-slate-900 leading-snug">
                <MathText text={activeTask.q} />
              </h2>

              {/* Clean Exam-Style Diagram (no hints or solution overlays) */}
              {activeTask.img && (
                <figure className="mt-3 rounded-xl border border-[#E2E6EC] bg-white p-2 overflow-hidden">
                  <img
                    src={resolveDiagramUrl(activeTask.img, diagramsBasePath)}
                    alt={`Рисунок до умови задачі ${activeTask.id}`}
                    className="max-h-[205px] sm:max-h-[235px] w-auto max-w-full mx-auto block"
                    loading="eager"
                  />
                  <figcaption className="mt-1.5 text-[11.5px] text-slate-400 text-center">
                    Чистий рисунок умови (як у зошиті НМТ, без підказок)
                  </figcaption>
                </figure>
              )}

              {/* Answer Options */}
              <div className="mt-5 space-y-2.5">
                {activeTask.opts.map((optText, idx) => {
                  const isChosen = currentSelectedOption === idx;
                  const isRightOpt = activeTask.ans === idx;

                  let buttonClass =
                    'border-[#E2E6EC] bg-white hover:border-[#1D4ED8] hover:bg-blue-50/30 text-slate-900';
                  let letterClass =
                    'bg-slate-100 text-slate-700 border-slate-200';

                  if (isAnswered) {
                    if (isRightOpt) {
                      buttonClass =
                        'border-emerald-500 bg-emerald-50/70 text-emerald-950';
                      letterClass =
                        'bg-emerald-600 text-white border-emerald-600';
                    } else if (isChosen && !isRightOpt) {
                      buttonClass =
                        'border-red-400 bg-red-50/70 text-red-950';
                      letterClass = 'bg-red-600 text-white border-red-600';
                    } else {
                      buttonClass =
                        'border-slate-200 bg-slate-50/50 text-slate-500';
                      letterClass =
                        'bg-slate-100 text-slate-400 border-slate-200';
                    }
                  }

                  return (
                    <button
                      key={`${activeTask.id}-${idx}`}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full min-h-[48px] px-3.5 sm:px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${buttonClass}`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg border text-xs font-bold flex items-center justify-center shrink-0 ${letterClass}`}
                        >
                          {OPTION_LETTERS[idx]}
                        </span>
                        <span className="text-[14.5px] font-medium leading-snug min-w-0 break-words">
                          <MathText text={optText} />
                        </span>
                      </span>

                      {isAnswered && isRightOpt && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                          <span className="hidden sm:inline">Вірно</span>
                        </span>
                      )}
                      {isAnswered && isChosen && !isRightOpt && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 shrink-0">
                          <XCircle className="w-4 h-4" />
                          <span className="hidden sm:inline">Помилка</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Instant Verification Feedback & 3-Step PDF-Grounded Explanation */}
              {isAnswered && parsedExp && (
                <div className="mt-5 pt-5 border-t border-slate-200 space-y-4">
                  <div
                    className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 ${
                      isCurrentCorrect
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-red-50 border-red-200 text-red-900'
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-2 text-sm font-bold min-w-0">
                      {isCurrentCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5 sm:mt-0" />
                          <span>
                            Правильна відповідь!
                            {lastAwarded > 0 ? ` (+${lastAwarded} балів)` : ''}
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5 sm:mt-0" />
                          <span className="min-w-0 break-words">
                            Невірно. Правильно:{' '}
                            {OPTION_LETTERS[activeTask.ans]} (
                            <MathText text={activeTask.opts[activeTask.ans]} />)
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleLearned(activeTemplate.id)}
                      className={`min-h-[38px] text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap ${
                        isLearnedCurrent
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-white border-slate-300 text-slate-800 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                      }`}
                    >
                      {isLearnedCurrent
                        ? 'Вивчено ✓'
                        : 'Позначити вивченим'}
                    </button>
                  </div>

                  {/* Structured 3-Part Explanation + Annotated Diagram + Abstract Process Intuition */}
                  <div className="rounded-xl border border-[#E2E6EC] bg-slate-50/70 p-4 space-y-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Розбір за методикою та формулами PDF
                    </div>

                    {activeTask.img && activeTask.imgExp && (
                      <div className="rounded-xl border border-[#E2E6EC] bg-white p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                            <Layers className="w-3.5 h-3.5 text-[#1D4ED8]" />
                            <span>
                              {showAnnotatedDiagram
                                ? 'Рисунок із домальовками та розбором'
                                : 'Чистий рисунок умови'}
                            </span>
                          </div>
                          <div className="inline-flex rounded-lg border border-[#E2E6EC] p-0.5 bg-slate-50 text-xs font-semibold">
                            <button
                              type="button"
                              onClick={() => setShowAnnotatedDiagram(false)}
                              className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                                !showAnnotatedDiagram
                                  ? 'bg-white text-slate-900 shadow-xs'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              <Eye className="w-3 h-3" />
                              Чистий
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowAnnotatedDiagram(true)}
                              className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                                showAnnotatedDiagram
                                  ? 'bg-[#1D4ED8] text-white'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              <Layers className="w-3 h-3" />
                              З домальовками
                            </button>
                          </div>
                        </div>
                        <img
                          src={resolveDiagramUrl(
                            showAnnotatedDiagram
                              ? activeTask.imgExp
                              : activeTask.img,
                            diagramsBasePath,
                          )}
                          alt={
                            showAnnotatedDiagram
                              ? `Рисунок із домальовками до задачі ${activeTask.id}`
                              : `Чистий рисунок до задачі ${activeTask.id}`
                          }
                          className="max-h-[280px] w-auto max-w-full mx-auto block rounded-lg"
                        />
                      </div>
                    )}

                    {PROCESS_NOTES[activeTemplate.id] && (
                      <div className="rounded-lg bg-blue-50/70 border border-blue-200/80 px-3.5 py-2.5">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                          <BookOpen className="w-3.5 h-3.5" />
                          Як це працює (суть процесу)
                        </div>
                        <p className="mt-1 text-[13.5px] text-slate-800 leading-relaxed">
                          <MathText text={PROCESS_NOTES[activeTemplate.id]} />
                        </p>
                      </div>
                    )}

                    {parsedExp.isStructured ? (
                      <div className="space-y-2.5 text-[13.5px]">
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            1. Дано / Суть шаблону
                          </div>
                          <div className="mt-0.5 text-slate-800 leading-relaxed">
                            <MathText text={parsedExp.given} />
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-200/80">
                          <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                            {activeTemplate.mathTrick && (
                              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                            )}
                            2. Алгебраїчний місток / Трюк
                          </div>
                          <div className="mt-0.5 text-slate-900 font-medium leading-relaxed">
                            <MathText text={parsedExp.trick} />
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-200/80">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                            3. Кінцевий розрахунок
                          </div>
                          <div className="mt-0.5 text-[13.5px] text-slate-900 bg-white border border-[#E2E6EC] rounded-lg px-3 py-2.5 leading-relaxed overflow-x-auto">
                            <MathText text={parsedExp.calculation} />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-[13.5px] text-slate-800 leading-relaxed">
                        <MathText text={activeTask.exp} />
                      </div>
                    )}
                  </div>

                  {/* Next & Prev / Template Card Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {mode === 'variant' && (
                        <button
                          type="button"
                          onClick={handlePrevVariantSlot}
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E6EC] text-[13px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                        >
                          <ArrowLeft className="w-4 h-4" />
                          <span>Попереднє</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setHintTemplateId(activeTemplate.id)}
                        className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#E2E6EC] text-[13px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                      >
                        Картка {activeTemplate.id}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleNextTask}
                      className="min-h-[44px] inline-flex items-center gap-2 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors whitespace-nowrap ml-auto"
                    >
                      <span>
                        {mode === 'variant'
                          ? 'Наступне завдання'
                          : 'Наступна задача'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {!isAnswered && (
                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() => setHintTemplateId(activeTemplate.id)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-[#1D4ED8]"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Підказка: теорія шаблону {activeTemplate.id}
                  </button>
                  <div className="flex items-center gap-3">
                    {mode === 'variant' && (
                      <button
                        type="button"
                        onClick={handlePrevVariantSlot}
                        className="min-h-[36px] font-semibold text-slate-600 hover:text-slate-900"
                      >
                        ← Попереднє
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleNextTask}
                      className="min-h-[36px] font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Пропустити →
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center">
              <Award className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
              <div className="font-display font-bold text-slate-900">
                Задачі за цим фільтром відсутні
              </div>
              <p className="text-sm text-slate-500 mt-1">
                Змініть режим або оберіть інший тест, щоб продовжити тренування.
              </p>
            </div>
          )}
        </div>

        {/* Right Analytics & Weak-Template Sidebar */}
        <div className="lg:col-span-4 space-y-5">
          {mode === 'variant' && selectedTestMeta ? (
            <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                <ClipboardCheck className="w-4 h-4" />
                Паспорт варіанта
              </div>
              <div className="mt-2.5 text-[13px] text-slate-600 leading-relaxed">
                Завдання впорядковані точно за номерами №1–{variantSlots.length}{' '}
                у реальному тесті. Після кожної відповіді показується формула та
                прихований алгебраїчний місток.
              </div>
              {activeVariantSlot?.template.mathTrick && (
                <div className="mt-3 rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950">
                  <div className="font-bold text-amber-800 uppercase tracking-wider text-[10.5px]">
                    Фокус поточного номера
                  </div>
                  <div className="mt-1">
                    <MathText text={activeVariantSlot.template.mathTrick.summary} />
                  </div>
                </div>
              )}
            </div>
          ) : (
            currentItem && (
              <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                  <Target className="w-4 h-4" />
                  Чому обрано цей шаблон
                </div>
                <div className="mt-2.5 text-[13px] text-slate-600 leading-relaxed">
                  Алгоритм ранжує задачі так, щоб першими траплялися невивчені
                  шаблони, «білі плями» за тестами та теми з низькою точністю.
                </div>
                {currentItem.reasons.length > 0 ? (
                  <ul className="mt-3 space-y-1.5 text-[13px] text-slate-800">
                    {currentItem.reasons.map((r, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] shrink-0" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="mt-3 text-xs font-medium text-emerald-700">
                    Режим повторення закріпленого матеріалу.
                  </div>
                )}
              </div>
            )
          )}

          <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Слабкі місця ({summary.weakTemplatesCount})
              </div>
              <span className="text-xs text-slate-400">Точність &lt; 75%</span>
            </div>

            {summary.weakTemplates.length > 0 ? (
              <div className="mt-3 divide-y divide-slate-100">
                {summary.weakTemplates.slice(0, 6).map((item) => (
                  <button
                    key={item.template.id}
                    type="button"
                    onClick={() =>
                      handleDrillSpecificTemplate(item.template.id)
                    }
                    className="w-full py-2.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-mono-tabular text-xs font-bold text-slate-800">
                        {item.template.id}
                      </div>
                      <div className="text-xs text-slate-600 truncate">
                        {item.template.title}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono-tabular text-xs font-bold text-red-700">
                        {item.accuracy}%
                      </div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {item.correct}/{item.attempts}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-[13px] text-slate-500 leading-relaxed">
                {progress.totalAnswered === 0
                  ? 'Почніть розв’язувати задачі — тут з’являться шаблони, де трапляються помилки.'
                  : 'Критичних провалів не виявлено: точність по всіх опрацьованих шаблонах ≥ 75%.'}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Inline Template Theory Hint Modal (stays on Trainer tab!) */}
      {hintTemplate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/45 backdrop-blur-[1px]"
          onClick={() => setHintTemplateId(null)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="hint-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-white border border-[#E2E6EC] rounded-2xl shadow-xl"
          >
            <div className="sticky top-0 z-10 bg-white border-b border-[#E2E6EC] px-5 py-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono-tabular font-bold text-[#1D4ED8]">
                    {hintTemplate.id}
                  </span>
                  <span>·</span>
                  <span>{SECTION_MAP[hintTemplate.section].shortLabel}</span>
                  {hintTemplate.mathTrick && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-amber-800 font-semibold">
                        <Sparkles className="w-3 h-3 text-amber-600" />
                        Алгебраїчний місток
                      </span>
                    </>
                  )}
                </div>
                <h3
                  id="hint-modal-title"
                  className="mt-1 font-display text-base sm:text-lg font-bold text-slate-900 leading-snug"
                >
                  {hintTemplate.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setHintTemplateId(null)}
                aria-label="Закрити підказку"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {PROCESS_NOTES[hintTemplate.id] && (
                <div className="rounded-xl bg-blue-50/75 border border-blue-200/80 px-4 py-3">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                    <BookOpen className="w-3.5 h-3.5" />
                    Суть фізичного процесу
                  </div>
                  <p className="mt-1 text-[13.5px] text-slate-800 leading-relaxed">
                    <MathText text={PROCESS_NOTES[hintTemplate.id]} />
                  </p>
                </div>
              )}

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Формули з довідника НМТ
                </div>
                <div className="flex flex-wrap gap-2">
                  {hintTemplate.refFormulas.map((formula, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-50 border border-[#E2E6EC] text-[14px] text-slate-900"
                    >
                      <MathText text={formula} />
                    </span>
                  ))}
                </div>
              </div>

              {hintTemplate.mathTrick && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    Алгебраїчний місток (поза готовим довідником)
                  </div>
                  <div className="text-[13.5px] font-semibold text-amber-950">
                    <MathText text={hintTemplate.mathTrick.summary} />
                  </div>
                  <div className="text-[13.5px] text-slate-900 bg-white/80 border border-amber-200/70 rounded-lg px-3 py-2 overflow-x-auto">
                    <MathText text={hintTemplate.mathTrick.derivation} />
                  </div>
                </div>
              )}

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Покроковий алгоритм розв’язання
                </div>
                <ol className="space-y-1.5 text-[13.5px] text-slate-800 list-decimal pl-5 leading-relaxed">
                  {hintTemplate.steps.map((step, i) => (
                    <li key={i}>
                      <MathText text={step} />
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="sticky bottom-0 bg-slate-50 border-t border-[#E2E6EC] px-5 py-3 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const id = hintTemplate.id;
                  setHintTemplateId(null);
                  onOpenTemplate(id);
                }}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                Відкрити в базі шаблонів →
              </button>
              <button
                type="button"
                onClick={() => setHintTemplateId(null)}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
              >
                Закрити (Esc)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
