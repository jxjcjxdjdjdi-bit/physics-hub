/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  FileCode2,
  X,
} from 'lucide-react';
import { EXAM_TESTS } from './data/tests';
import { PROGRAM_TOPICS } from './data/program';
import { PHYSICS_TEMPLATES } from './data/templates';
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
  downloadTextFile,
  loadProgress,
  saveProgress,
} from './lib/storage';
import type { ProgressState } from './types/physics';
import { OverviewView } from './components/OverviewView';
import { TrackerView } from './components/TrackerView';
import { TemplatesView } from './components/TemplatesView';
import { ProgramAuditView } from './components/ProgramAuditView';
import { TrendsView } from './components/TrendsView';

type ActiveTab = 'overview' | 'tracker' | 'templates' | 'program' | 'trends';

const VALID_TEST_IDS = new Set(EXAM_TESTS.map((t) => t.id));
const VALID_TEMPLATE_IDS = new Set(PHYSICS_TEMPLATES.map((t) => t.id));

const NAV_TABS: { id: ActiveTab; label: string }[] = [
  { id: 'overview', label: 'Огляд' },
  { id: 'tracker', label: 'Трекери' },
  { id: 'templates', label: 'Шаблони' },
  { id: 'program', label: 'Програма' },
  { id: 'trends', label: 'Тренди' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [focusTemplateId, setFocusTemplateId] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressState>(() =>
    loadProgress(VALID_TEST_IDS, VALID_TEMPLATE_IDS),
  );
  const [notice, setNotice] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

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
      JSON.stringify(progress, null, 2),
      'application/json;charset=utf-8',
    );
    setNotice({ kind: 'ok', text: 'Прогрес експортовано у nmt-physics-progress.json.' });
  };

  const handleImportJson = async (file: File) => {
    const raw = await file.text();
    const res = validateProgressImport(raw, VALID_TEST_IDS, VALID_TEMPLATE_IDS);
    if (!res.ok) {
      setNotice({ kind: 'error', text: res.error });
      return;
    }
    setProgress(res.state);
    setNotice({
      kind: 'ok',
      text: `Імпортовано: ${res.state.completedTestIds.length} тестів та ${res.state.learnedTemplateIds.length} вивчених шаблонів.`,
    });
  };

  const handleResetProgress = () => {
    setProgress(createEmptyProgress());
    setNotice({ kind: 'ok', text: 'Увесь прогрес скинуто.' });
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#0F172A]">
      {/* Strictly 3-zone top bar on desktop; stacked brand/action + 4-tab row on mobile */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E2E6EC]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-6">
          {/* Zone 1: Brand Wordmark */}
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
              <span className="hidden lg:inline text-xs font-medium text-slate-400">
                · Шаблони 2007–2026
              </span>
            </span>
          </button>

          {/* Zone 2 (Desktop): Single-line Nav Tabs */}
          <nav
            className="hidden md:flex items-center gap-1 h-full"
            aria-label="Головна навігація"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-full px-4 text-[13.5px] font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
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

          {/* Zone 3: Single Primary Action Button */}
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
        </div>

        {/* Mobile Nav Row */}
        <nav
          className="md:hidden grid grid-cols-5 border-t border-[#E2E6EC]"
          aria-label="Мобільна навігація"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 text-[13px] font-semibold border-b-2 transition-colors whitespace-nowrap text-center ${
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
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-7">
        {/* Compact View Heading */}
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            {activeTab === 'overview' && 'Огляд підготовки та прогноз насичення'}
            {activeTab === 'tracker' && 'Трекер тестів НМТ і ЗНО (2007–2026)'}
            {activeTab === 'templates' && 'База унікальних фізичних шаблонів'}
            {activeTab === 'program' && 'Аудит офіційної програми НМТ («білі плями»)'}
            {activeTab === 'trends' && 'Тренди та аналітика років (2007–2026)'}
          </h1>
          <p className="text-[13.5px] text-slate-500 mt-1">
            {activeTab === 'overview' &&
              `${EXAM_TESTS.length} тестів · ${PHYSICS_TEMPLATES.length} унікальних шаблонів · звірка з 4-сторінковим довідником та програмою МОН № 696`}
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
            onOpenTemplate={handleOpenTemplate}
            onGoToTab={setActiveTab}
          />
        )}

        {activeTab === 'tracker' && (
          <TrackerView
            tests={EXAM_TESTS}
            testTemplateMap={testTemplateMap}
            completedTestIds={completedTestIds}
            coveredTemplateIds={coveredTemplateIds}
            forecast={forecast}
            onToggleTest={toggleTest}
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
      </main>
    </div>
  );
}
