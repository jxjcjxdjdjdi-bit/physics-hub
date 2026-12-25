import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  FileCode2,
  X,
} from 'lucide-react';
import {
  EXAM_TESTS,
  PHYSICS_TEMPLATES,
  PROGRAM_TOPICS,
} from './lib/database';
import { ALL_TRAINER_TASKS } from './lib/tasksLoader';
import {
  buildTestTemplateMap,
  computeProgramAudit,
  computeSaturationForecast,
  computeSectionStats,
  computeTrendsAnalytics,
  getCoveredTemplateIds,
  getNextGreedyTest,
  validateProgressImport,
} from './lib/analytics';
import { buildStandaloneIndexHtml } from './lib/exportStandaloneHtml';
import {
  createEmptyProgress,
  DEFAULT_STORAGE_PREFIX,
  downloadTextFile,
  initTelegramMiniApp,
  loadProgress,
  loadProgressWithAdapter,
  loadTrainerProgress,
  loadTrainerProgressWithAdapter,
  sanitizeTrainerProgress,
  saveProgress,
  saveProgressWithAdapter,
  saveTrainerProgress,
  saveTrainerProgressWithAdapter,
  syncFromTelegramCloud,
} from './lib/storage';
import type {
  NmtPhysicsModuleProps,
  NmtPhysicsTab,
} from './lib/embed';
import { createEmptyTrainerProgress } from './lib/trainer';
import type { ProgressState, TrainerProgress } from './types/physics';
import { OverviewView } from './components/OverviewView';
import { TrainerView } from './components/TrainerView';
import { TrackerView } from './components/TrackerView';
import { TemplatesView } from './components/TemplatesView';
import { ProgramAuditView } from './components/ProgramAuditView';
import { TrendsView } from './components/TrendsView';

const VALID_TEST_IDS = new Set(EXAM_TESTS.map((t) => t.id));
const VALID_TEMPLATE_IDS = new Set(PHYSICS_TEMPLATES.map((t) => t.id));

const NAV_TABS: { id: NmtPhysicsTab; label: string }[] = [
  { id: 'overview', label: 'Огляд' },
  { id: 'trainer', label: 'Тренажер' },
  { id: 'tracker', label: 'Трекери' },
  { id: 'templates', label: 'Шаблони' },
  { id: 'program', label: 'Програма' },
  { id: 'trends', label: 'Тренди' },
];

export function NmtPhysicsModule({
  embedded = false,
  storage,
  storageKeyPrefix = DEFAULT_STORAGE_PREFIX,
  initialTab = 'overview',
  diagramsBasePath = '/',
  onNavigateHome,
  onStateChange,
  hideStandaloneExport = false,
  className = '',
}: NmtPhysicsModuleProps = {}) {
  const [activeTab, setActiveTab] = useState<NmtPhysicsTab>(initialTab);
  const [focusTemplateId, setFocusTemplateId] = useState<string | null>(null);
  const [drillTemplateId, setDrillTemplateId] = useState<string | null>(null);
  const [focusTestId, setFocusTestId] = useState<string | null>(null);
  const [focusVariantTarget, setFocusVariantTarget] = useState<{
    testId: string;
    qNum?: number;
    templateId?: string;
  } | null>(null);
  const [telegramCloudActive, setTelegramCloudActive] = useState<boolean>(false);

  const [progress, setProgress] = useState<ProgressState>(() =>
    storage
      ? createEmptyProgress()
      : loadProgress(VALID_TEST_IDS, VALID_TEMPLATE_IDS),
  );
  const [trainerProgress, setTrainerProgress] = useState<TrainerProgress>(() =>
    storage
      ? createEmptyTrainerProgress()
      : loadTrainerProgress(VALID_TEMPLATE_IDS),
  );
  // Prevents overwriting host async storage before initial hydration completes
  const [hydrated, setHydrated] = useState<boolean>(() => !storage);
  const [notice, setNotice] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);

  const onStateChangeRef = useRef(onStateChange);
  useEffect(() => {
    onStateChangeRef.current = onStateChange;
  }, [onStateChange]);

  // Hydrate from host storage adapter if provided, otherwise keep standalone localStorage + TMA sync
  useEffect(() => {
    if (storage) {
      let cancelled = false;
      setHydrated(false);
      Promise.all([
        loadProgressWithAdapter(
          storage,
          VALID_TEST_IDS,
          VALID_TEMPLATE_IDS,
          storageKeyPrefix,
        ),
        loadTrainerProgressWithAdapter(
          storage,
          VALID_TEMPLATE_IDS,
          storageKeyPrefix,
        ),
      ]).then(([loadedProgress, loadedTrainer]) => {
        if (cancelled) return;
        setProgress(loadedProgress);
        setTrainerProgress(loadedTrainer);
        setHydrated(true);
      });
      return () => {
        cancelled = true;
      };
    }

    setHydrated(true);
    const hasCloud = initTelegramMiniApp();
    setTelegramCloudActive(hasCloud);
    if (!hasCloud) return;

    let cancelled = false;
    syncFromTelegramCloud(VALID_TEST_IDS, VALID_TEMPLATE_IDS).then(
      ({ progress: cloudProg, trainer: cloudTrainer }) => {
        if (cancelled) return;
        if (cloudProg) {
          setProgress((local) =>
            cloudProg.updatedAt > local.updatedAt ? cloudProg : local,
          );
        }
        if (cloudTrainer) {
          setTrainerProgress((local) =>
            cloudTrainer.updatedAt > local.updatedAt ? cloudTrainer : local,
          );
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [storage, storageKeyPrefix]);

  useEffect(() => {
    if (!hydrated) return;
    if (storage) {
      void saveProgressWithAdapter(storage, progress, storageKeyPrefix);
    } else {
      saveProgress(progress);
    }
  }, [progress, storage, storageKeyPrefix, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (storage) {
      void saveTrainerProgressWithAdapter(
        storage,
        trainerProgress,
        storageKeyPrefix,
      );
    } else {
      saveTrainerProgress(trainerProgress);
    }
  }, [trainerProgress, storage, storageKeyPrefix, hydrated]);

  // Notify host NMT Hub about live progress snapshots
  useEffect(() => {
    if (!hydrated || !onStateChangeRef.current) return;
    const accuracyPct =
      trainerProgress.totalAnswered > 0
        ? Math.round(
            (trainerProgress.totalCorrect / trainerProgress.totalAnswered) * 100,
          )
        : 0;
    onStateChangeRef.current({
      progress,
      trainer: trainerProgress,
      activeTab,
      summary: {
        completedTestsCount: progress.completedTestIds.length,
        totalTestsCount: EXAM_TESTS.length,
        learnedTemplatesCount: progress.learnedTemplateIds.length,
        totalTemplatesCount: PHYSICS_TEMPLATES.length,
        trainerScore: trainerProgress.score,
        trainerAccuracyPct: accuracyPct,
        trainerAnsweredCount: trainerProgress.totalAnswered,
      },
    });
  }, [progress, trainerProgress, activeTab, hydrated]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const completedTestIds = useMemo(
    () => new Set(progress.completedTestIds),
    [progress.completedTestIds],
  );
  const learnedTemplateIds = useMemo(
    () => new Set(progress.learnedTemplateIds),
    [progress.learnedTemplateIds],
  );

  const testTemplateMap = useMemo(
    () => buildTestTemplateMap(EXAM_TESTS, PHYSICS_TEMPLATES),
    [],
  );

  const coveredTemplateIds = useMemo(
    () =>
      getCoveredTemplateIds(
        progress.completedTestIds,
        EXAM_TESTS,
        PHYSICS_TEMPLATES,
      ),
    [progress.completedTestIds],
  );

  const recommendation = useMemo(
    () =>
      getNextGreedyTest(
        progress.completedTestIds,
        EXAM_TESTS,
        PHYSICS_TEMPLATES,
      ),
    [progress.completedTestIds],
  );

  const forecast = useMemo(
    () =>
      computeSaturationForecast(
        progress.completedTestIds,
        EXAM_TESTS,
        PHYSICS_TEMPLATES,
      ),
    [progress.completedTestIds],
  );

  const fullForecast = useMemo(
    () => computeSaturationForecast([], EXAM_TESTS, PHYSICS_TEMPLATES),
    [],
  );

  const sectionStats = useMemo(
    () =>
      computeSectionStats(
        coveredTemplateIds,
        learnedTemplateIds,
        PHYSICS_TEMPLATES,
      ),
    [coveredTemplateIds, learnedTemplateIds],
  );

  const programAudit = useMemo(
    () =>
      computeProgramAudit(
        PROGRAM_TOPICS,
        PHYSICS_TEMPLATES,
        learnedTemplateIds,
      ),
    [learnedTemplateIds],
  );

  const trickTotalCount = useMemo(
    () => PHYSICS_TEMPLATES.filter((t) => t.mathTrick !== null).length,
    [],
  );

  const trendsAnalytics = useMemo(
    () => computeTrendsAnalytics(EXAM_TESTS, PHYSICS_TEMPLATES),
    [],
  );

  const toggleTest = (testId: string) => {
    setProgress((prev) => {
      const next = new Set(prev.completedTestIds);
      if (next.has(testId)) next.delete(testId);
      else next.add(testId);
      return {
        ...prev,
        completedTestIds: Array.from(next),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const markTestCompleted = (testId: string) => {
    setProgress((prev) => {
      if (prev.completedTestIds.includes(testId)) return prev;
      return {
        ...prev,
        completedTestIds: [...prev.completedTestIds, testId],
        updatedAt: new Date().toISOString(),
      };
    });
    setNotice({
      kind: 'ok',
      text: 'Тест позначено як пройдений. Greedy-підбір і крива оновлені.',
    });
  };

  const toggleLearned = (templateId: string) => {
    setProgress((prev) => {
      const next = new Set(prev.learnedTemplateIds);
      if (next.has(templateId)) next.delete(templateId);
      else next.add(templateId);
      return {
        ...prev,
        learnedTemplateIds: Array.from(next),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleExportJson = () => {
    downloadTextFile(
      'nmt-physics-progress.json',
      JSON.stringify({ ...progress, trainer: trainerProgress }, null, 2),
      'application/json;charset=utf-8',
    );
    setNotice({
      kind: 'ok',
      text: 'Прогрес експортовано у nmt-physics-progress.json.',
    });
  };

  const handleImportJson = async (file: File) => {
    const raw = await file.text();
    const res = validateProgressImport(raw, VALID_TEST_IDS, VALID_TEMPLATE_IDS);
    if (!res.ok) {
      setNotice({ kind: 'error', text: res.error });
      return;
    }
    setProgress(res.state);
    try {
      const parsedRaw = JSON.parse(raw) as {
        trainer?: Partial<TrainerProgress>;
      };
      if (parsedRaw && parsedRaw.trainer) {
        setTrainerProgress(
          sanitizeTrainerProgress(parsedRaw.trainer, VALID_TEMPLATE_IDS),
        );
      }
    } catch {
      // Ignore optional trainer payload if malformed
    }
    setNotice({
      kind: 'ok',
      text: `Імпортовано: ${res.state.completedTestIds.length} тестів та ${res.state.learnedTemplateIds.length} вивчених шаблонів.`,
    });
  };

  const handleResetProgress = () => {
    setProgress(createEmptyProgress());
    setNotice({ kind: 'ok', text: 'Увесь прогрес тестів скинуто.' });
  };

  const handleResetTrainer = () => {
    setTrainerProgress(createEmptyTrainerProgress());
    setNotice({ kind: 'ok', text: 'Статистику тренажера скинуто.' });
  };

  const handleDownloadStandalone = () => {
    const html = buildStandaloneIndexHtml();
    downloadTextFile('index.html', html, 'text/html;charset=utf-8');
    setNotice({
      kind: 'ok',
      text: 'Автономний файл index.html збережено (працює без бекенду).',
    });
  };

  const handleOpenTemplate = (templateId: string) => {
    setFocusTemplateId(templateId);
    setActiveTab('templates');
  };

  const handleDrillTemplate = (templateId: string) => {
    setDrillTemplateId(templateId);
    setActiveTab('trainer');
  };

  const handleStartVariant = (testId: string) => {
    setFocusVariantTarget(null);
    setFocusTestId(testId);
    setActiveTab('trainer');
  };

  const handleJumpToQuestion = (
    testId: string,
    qNum: number,
    templateId: string,
  ) => {
    setFocusTestId(null);
    setFocusVariantTarget({ testId, qNum, templateId });
    setActiveTab('trainer');
  };

  const showExportButton = !hideStandaloneExport && !embedded;

  return (
    <div
      className={`${
        embedded ? 'min-h-0' : 'min-h-screen'
      } flex flex-col bg-[#F6F7F9] text-[#0F172A] overflow-x-hidden ${className}`}
    >
      {/* Top navigation header (sticky in standalone, compact inline in embedded mode) */}
      <header
        className={`${
          embedded ? 'rounded-t-xl border-x border-t' : 'sticky top-0 z-30 border-b'
        } bg-white border-[#E2E6EC]`}
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 lg:h-16 flex items-center justify-between gap-3 lg:gap-6">
          {/* Zone 1: Back to Hub (optional) + Brand Wordmark */}
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            {onNavigateHome && (
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-[#E2E6EC] text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap"
                title="Повернутися до НМТ Хабу"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Хаб</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
            >
              <span className="w-8 h-8 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center">
                <Compass className="w-4 h-4" />
              </span>
              <span className="flex items-baseline gap-2">
                <span className="font-display text-[15px] font-bold tracking-tight text-slate-900">
                  НМТ Фізика
                </span>
                <span className="hidden xl:inline text-xs font-medium text-slate-400">
                  · Шаблони 2007–2026
                </span>
              </span>
            </button>
          </div>

          {/* Zone 2 (Desktop): Single-line Nav Tabs */}
          <nav
            className="hidden lg:flex items-center gap-0.5 h-full"
            aria-label="Головна навігація"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-full px-3.5 text-[13.5px] font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-[#1D4ED8] text-[#1D4ED8]'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action (hidden when embedded in NMT Hub by default) */}
          {showExportButton ? (
            <button
              type="button"
              onClick={handleDownloadStandalone}
              className="inline-flex items-center gap-1.5 bg-[#0F172A] hover:bg-slate-800 text-white text-xs sm:text-[13px] font-semibold px-3 sm:px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0"
              title="Завантажити повністю автономний файл index.html"
            >
              <FileCode2 className="w-4 h-4" />
              <span>
                <span className="hidden sm:inline">Експорт </span>index.html
              </span>
            </button>
          ) : (
            <span className="hidden lg:inline-block text-xs font-semibold text-slate-400 whitespace-nowrap">
              Модуль хабу
            </span>
          )}
        </div>

        {/* Phone (3x2 grid) & Tablet (single row) Nav — all 6 tabs immediately visible */}
        <nav
          className="lg:hidden grid grid-cols-3 sm:flex sm:items-center border-t border-[#E2E6EC] px-2 sm:px-4"
          aria-label="Мобільна навігація"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] sm:min-h-[44px] px-2 sm:px-3.5 text-[12.5px] sm:text-[13px] font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 text-center ${
                  isActive
                    ? 'border-[#1D4ED8] text-[#1D4ED8]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Subtle inline toast */}
      {notice && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-[13px] font-medium shadow-sm ${
              notice.kind === 'ok'
                ? 'bg-white border-emerald-200 text-emerald-900'
                : 'bg-white border-red-200 text-red-900'
            }`}
          >
            <CheckCircle2
              className={`w-4 h-4 shrink-0 ${
                notice.kind === 'ok' ? 'text-emerald-600' : 'text-red-600'
              }`}
            />
            <span className="leading-snug">{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="ml-1 text-slate-400 hover:text-slate-600"
              aria-label="Закрити"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-7">
        {/* Compact View Heading */}
        <div className="mb-5 sm:mb-6">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {activeTab === 'overview' && 'Огляд підготовки та прогноз насичення'}
            {activeTab === 'trainer' && 'Інтерактивний тренажер за шаблонами'}
            {activeTab === 'tracker' && 'Трекер тестів НМТ і ЗНО (2007–2026)'}
            {activeTab === 'templates' && 'База унікальних фізичних шаблонів'}
            {activeTab === 'program' && 'Аудит офіційної програми НМТ («білі плями»)'}
            {activeTab === 'trends' && 'Тренди та аналітика років (2007–2026)'}
          </h1>
          <p className="text-[13.5px] text-slate-500 mt-1">
            {activeTab === 'overview' &&
              `${EXAM_TESTS.length} тестів · ${PHYSICS_TEMPLATES.length} унікальних шаблонів · звірка з 4-сторінковим довідником та програмою МОН № 696`}
            {activeTab === 'trainer' &&
              `Адаптивний підбір ${ALL_TRAINER_TASKS.length} задач (включно з графіками й схемами) · розбір за формулами та алгебраїчними містками.`}
            {activeTab === 'tracker' &&
              'Відмічайте пройдені тести — алгоритм миттєво перерахує оптимальний наступний крок.'}
            {activeTab === 'templates' &&
              'Фільтруйте за розділом, вивченістю або наявністю прихованих алгебраїчних перетворень поза довідником.'}
            {activeTab === 'program' &&
              'Зіставлення усіх підтем офіційної програми ЗНО/НМТ із реальними задачами 2007–2026 років.'}
            {activeTab === 'trends' &&
              'Динамічна аналітика «сплячок» шаблонів, декорацій, еволюції розділів та структури завдань НМТ №1–20.'}
          </p>
        </div>

        {!hydrated ? (
          <div className="bg-white border border-[#E2E6EC] rounded-xl p-10 text-center text-sm text-slate-500">
            Завантаження прогресу зі сховища…
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewView
                totalTests={EXAM_TESTS.length}
                completedTestsCount={progress.completedTestIds.length}
                totalTemplates={PHYSICS_TEMPLATES.length}
                coveredCount={coveredTemplateIds.size}
                learnedCount={progress.learnedTemplateIds.length}
                trickTotalCount={trickTotalCount}
                blindSpotCount={programAudit.blindSpotCount}
                totalTopicsCount={PROGRAM_TOPICS.length}
                recommendation={recommendation}
                forecast={forecast}
                fullForecast={fullForecast}
                sectionStats={sectionStats}
                onMarkTestCompleted={markTestCompleted}
                onStartVariant={handleStartVariant}
                onOpenTemplate={handleOpenTemplate}
                onGoToTab={setActiveTab}
              />
            )}

            {activeTab === 'trainer' && (
              <TrainerView
                tasks={ALL_TRAINER_TASKS}
                templates={PHYSICS_TEMPLATES}
                tests={EXAM_TESTS}
                completedTestIds={completedTestIds}
                coveredTemplateIds={coveredTemplateIds}
                learnedTemplateIds={learnedTemplateIds}
                progress={trainerProgress}
                telegramCloudActive={telegramCloudActive}
                storageLabel={storage ? 'Сховище НМТ Хабу' : undefined}
                diagramsBasePath={diagramsBasePath}
                focusTemplateId={drillTemplateId}
                focusTestId={focusTestId}
                focusVariantTarget={focusVariantTarget}
                onClearFocusTemplate={() => setDrillTemplateId(null)}
                onClearFocusTest={() => {
                  setFocusTestId(null);
                  setFocusVariantTarget(null);
                }}
                onUpdateProgress={setTrainerProgress}
                onResetTrainer={handleResetTrainer}
                onToggleLearned={toggleLearned}
                onMarkTestCompleted={markTestCompleted}
                onOpenTemplate={handleOpenTemplate}
              />
            )}

            {activeTab === 'tracker' && (
              <TrackerView
                tests={EXAM_TESTS}
                testTemplateMap={testTemplateMap}
                completedTestIds={completedTestIds}
                coveredTemplateIds={coveredTemplateIds}
                forecast={forecast}
                variantAnswers={trainerProgress.variantAnswers}
                onToggleTest={toggleTest}
                onStartVariant={handleStartVariant}
                onExportJson={handleExportJson}
                onImportJson={handleImportJson}
                onResetProgress={handleResetProgress}
                onOpenTemplate={handleOpenTemplate}
              />
            )}

            {activeTab === 'templates' && (
              <TemplatesView
                templates={PHYSICS_TEMPLATES}
                coveredTemplateIds={coveredTemplateIds}
                learnedTemplateIds={learnedTemplateIds}
                focusTemplateId={focusTemplateId}
                onClearFocus={() => setFocusTemplateId(null)}
                onToggleLearned={toggleLearned}
                onDrillTemplate={handleDrillTemplate}
                onJumpToQuestion={handleJumpToQuestion}
              />
            )}

            {activeTab === 'program' && (
              <ProgramAuditView
                items={programAudit.items}
                coveredCount={programAudit.coveredCount}
                partialCount={programAudit.partialCount}
                blindSpotCount={programAudit.blindSpotCount}
                coveragePct={programAudit.coveragePct}
                onOpenTemplate={handleOpenTemplate}
              />
            )}

            {activeTab === 'trends' && (
              <TrendsView
                analytics={trendsAnalytics}
                onOpenTemplate={handleOpenTemplate}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
