import { Fragment, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Download,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Upload,
} from 'lucide-react';
import { TEMPLATE_MAP } from '../lib/database';
import type { ExamTest, SaturationForecast } from '../types/physics';

interface TrackerViewProps {
  tests: ExamTest[];
  testTemplateMap: Map<string, Set<string>>;
  completedTestIds: Set<string>;
  coveredTemplateIds: Set<string>;
  forecast: SaturationForecast;
  variantAnswers?: Record<string, Record<string, number>>;
  onToggleTest: (testId: string) => void;
  onStartVariant: (testId: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetProgress: () => void;
  onOpenTemplate: (templateId: string) => void;
}

function pluralQuestions(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} завдання`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${n} завдання`;
  }
  return `${n} завдань`;
}

export function TrackerView({
  tests,
  testTemplateMap,
  completedTestIds,
  coveredTemplateIds,
  forecast,
  variantAnswers,
  onToggleTest,
  onStartVariant,
  onExportJson,
  onImportJson,
  onResetProgress,
  onOpenTemplate,
}: TrackerViewProps) {
  const [viewMode, setViewMode] = useState<'greedy' | 'all'>('greedy');
  const [examFilter, setExamFilter] = useState<'all' | 'NMT' | 'ZNO'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'done'>(
    'all',
  );
  const [query, setQuery] = useState('');
  const [expandedTestId, setExpandedTestId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const testById = useMemo(
    () => new Map(tests.map((t) => [t.id, t])),
    [tests],
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();

    if (viewMode === 'greedy') {
      return forecast.steps
        .map((step) => ({
          test: testById.get(step.testId)!,
          stepNum: step.step as number | null,
          newCount: step.newCount,
          cumulativeCovered: step.cumulativeCovered as number | null,
          coveragePct: step.coveragePct as number | null,
          newTemplateIds: step.newTemplateIds,
          isDone: false,
        }))
        .filter((r) => {
          if (examFilter !== 'all' && r.test.examType !== examFilter)
            return false;
          if (q && !r.test.title.toLowerCase().includes(q)) return false;
          return true;
        });
    }

    return tests
      .map((test) => {
        const tIds = Array.from(testTemplateMap.get(test.id) ?? []);
        const isDone = completedTestIds.has(test.id);
        const newIds = isDone
          ? []
          : tIds.filter((id) => !coveredTemplateIds.has(id));
        return {
          test,
          stepNum: null as number | null,
          newCount: newIds.length,
          cumulativeCovered: null as number | null,
          coveragePct: null as number | null,
          newTemplateIds: newIds,
          isDone,
        };
      })
      .filter((r) => {
        if (examFilter !== 'all' && r.test.examType !== examFilter) return false;
        if (statusFilter === 'done' && !r.isDone) return false;
        if (statusFilter === 'todo' && r.isDone) return false;
        if (q && !r.test.title.toLowerCase().includes(q)) return false;
        return true;
      });
  }, [
    viewMode,
    forecast.steps,
    testById,
    tests,
    testTemplateMap,
    completedTestIds,
    coveredTemplateIds,
    examFilter,
    statusFilter,
    query,
  ]);

  const renderExpandedBody = (
    testId: string,
    testTitle: string,
    allIds: string[],
    newSet: Set<string>,
    answeredCount: number,
  ) => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Шаблони у тесті ({allIds.length})
        </div>
        <button
          type="button"
          onClick={() => onStartVariant(testId)}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          title={`Проходити ${testTitle} у Тренажері`}
        >
          <Play className="w-3.5 h-3.5" />
          <span>
            {answeredCount > 0
              ? `Продовжити у Тренажері (${answeredCount})`
              : 'Розв’язати варіант у Тренажері'}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {allIds.map((tid) => {
          const tpl = TEMPLATE_MAP[tid];
          if (!tpl) return null;
          const dec = tpl.decorations.find((d) => d.testId === testId);
          const isNew = newSet.has(tid);
          return (
            <button
              key={tid}
              type="button"
              onClick={() => onOpenTemplate(tid)}
              className="text-left p-2.5 rounded-lg bg-white border border-[#E2E6EC] hover:border-[#1D4ED8]/50 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular text-[11px] font-semibold text-slate-500">
                  {tid}
                  {dec ? ` · №${dec.qNum}` : ''}
                </span>
                <div className="flex items-center gap-1">
                  {tpl.mathTrick && (
                    <Sparkles className="w-3 h-3 text-amber-600" />
                  )}
                  {isNew && (
                    <span className="text-[10px] font-bold text-[#1D4ED8] bg-blue-50 px-1.5 py-0.5 rounded">
                      Новий
                    </span>
                  )}
                </div>
              </div>
              <div className="text-xs font-semibold text-slate-900 mt-1 line-clamp-2">
                {tpl.title}
              </div>
              {dec && (
                <div className="text-[11px] text-slate-500 mt-1">
                  Декорація: «{dec.decoration}»
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <div className="inline-flex rounded-lg border border-[#E2E6EC] p-0.5 bg-slate-50 max-w-full">
            <button
              type="button"
              onClick={() => setViewMode('greedy')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'greedy'
                  ? 'bg-white text-[#1D4ED8] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Жадібна черга ({forecast.steps.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'all'
                  ? 'bg-white text-[#1D4ED8] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Усі тести ({tests.length})
            </button>
          </div>

          <div className="relative flex-1 min-w-[180px] w-full sm:w-auto sm:max-w-[260px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Пошук тесту або року..."
              className="w-full min-h-[40px] pl-8 pr-3 py-1.5 text-[13px] border border-[#E2E6EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
            />
          </div>

          <select
            value={examFilter}
            onChange={(e) =>
              setExamFilter(e.target.value as 'all' | 'NMT' | 'ZNO')
            }
            className="min-h-[40px] px-3 py-1.5 text-[13px] font-medium border border-[#E2E6EC] rounded-lg bg-white text-slate-700"
          >
            <option value="all">Усі формати</option>
            <option value="NMT">НМТ (2023–2026)</option>
            <option value="ZNO">ЗНО (2007–2021)</option>
          </select>

          {viewMode === 'all' && (
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'todo' | 'done')
              }
              className="min-h-[40px] px-3 py-1.5 text-[13px] font-medium border border-[#E2E6EC] rounded-lg bg-white text-slate-700"
            >
              <option value="all">Усі статуси</option>
              <option value="todo">Непройдені</option>
              <option value="done">Пройдені</option>
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportJson}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E2E6EC] rounded-lg text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Експорт JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E2E6EC] rounded-lg text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Імпорт JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportJson(f);
              e.target.value = '';
            }}
          />

          {confirmReset ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 whitespace-nowrap"
              >
                Підтвердити скидання
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E6EC] text-slate-600 hover:bg-slate-50"
              >
                Скасувати
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#E2E6EC] rounded-lg text-slate-500 hover:text-red-700 hover:border-red-200 transition-colors whitespace-nowrap"
              title="Скинути прогрес"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Скинути
            </button>
          )}
        </div>
      </div>

      {/* Mobile Cards (<768px) */}
      <div className="md:hidden space-y-2.5">
        {rows.length === 0 ? (
          <div className="bg-white border border-[#E2E6EC] rounded-xl p-8 text-center text-sm text-slate-500">
            {viewMode === 'greedy' && forecast.steps.length === 0
              ? `Усі ${tests.length} тестів вже відмічено як пройдені.`
              : 'За заданими фільтрами тестів не знайдено.'}
          </div>
        ) : (
          rows.map((r) => {
            const totalInTest = testTemplateMap.get(r.test.id)?.size ?? 0;
            const isExpanded = expandedTestId === r.test.id;
            const isSatStep =
              viewMode === 'greedy' &&
              r.stepNum === forecast.testsToSaturation &&
              forecast.testsToSaturation > 0;
            const allIds = Array.from(testTemplateMap.get(r.test.id) ?? []);
            const newSet = new Set(r.newTemplateIds);
            const answeredMap = variantAnswers?.[r.test.id];
            const answeredCount = answeredMap
              ? Object.keys(answeredMap).length
              : 0;

            return (
              <div
                key={r.test.id}
                className={`bg-white border border-[#E2E6EC] rounded-xl p-4 space-y-3 ${
                  r.isDone ? 'bg-emerald-50/30' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleTest(r.test.id)}
                    className={`min-w-[40px] min-h-[40px] -m-1.5 flex items-center justify-center rounded-lg transition-colors shrink-0 ${
                      r.isDone
                        ? 'text-emerald-700'
                        : 'text-slate-400 hover:text-[#1D4ED8]'
                    }`}
                    aria-label={`Позначити ${r.test.title}`}
                  >
                    {r.isDone ? (
                      <CheckSquare className="w-5 h-5" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedTestId(isExpanded ? null : r.test.id)
                    }
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-slate-500 font-mono-tabular">
                      {viewMode === 'greedy' && (
                        <span className="font-bold text-slate-700">
                          #{r.stepNum} ·
                        </span>
                      )}
                      <span>
                        {r.test.year} ·{' '}
                        {r.test.examType === 'NMT' ? 'НМТ' : 'ЗНО'}
                      </span>
                      {isSatStep && (
                        <span className="font-sans text-[11px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Точка насичення
                        </span>
                      )}
                    </div>
                    <div className="font-semibold text-[14.5px] text-slate-900 mt-0.5 leading-snug">
                      {r.test.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-x-2">
                      <span>{pluralQuestions(r.test.totalQuestions)}</span>
                      <span>· {totalInTest} шабл.</span>
                      {!r.isDone && r.newCount > 0 && (
                        <span className="text-[#1D4ED8] font-semibold">
                          · +{r.newCount} нових
                        </span>
                      )}
                    </div>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedTestId(isExpanded ? null : r.test.id)
                    }
                    className="min-h-[40px] inline-flex items-center gap-1 text-xs font-semibold text-slate-600"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                    <span>{isExpanded ? 'Сховати шаблони' : 'Шаблони'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onStartVariant(r.test.id)}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {answeredCount > 0
                        ? `Продовжити (${answeredCount})`
                        : 'Проходити'}
                    </span>
                  </button>
                </div>

                {isExpanded && (
                  <div className="pt-3 border-t border-slate-100">
                    {renderExpandedBody(
                      r.test.id,
                      r.test.title,
                      allIds,
                      newSet,
                      answeredCount,
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Tablet & Desktop Data Table (>=768px) */}
      <div className="hidden md:block bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-[#E2E6EC] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-3.5 w-11">Стан</th>
                {viewMode === 'greedy' && (
                  <th className="py-3 px-2.5 w-14">Крок</th>
                )}
                <th className="py-3 px-3.5">Тест</th>
                <th className="py-3 px-2.5 w-24">Формат</th>
                <th className="py-3 px-2.5 w-20 text-right">Шабл.</th>
                <th className="py-3 px-2.5 w-20 text-right">Нових</th>
                {viewMode === 'greedy' && (
                  <th className="py-3 px-2.5 hidden lg:table-cell w-28 text-right">
                    Кумул.
                  </th>
                )}
                <th className="py-3 px-3.5 w-36 text-right">Тренажер</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    {viewMode === 'greedy' && forecast.steps.length === 0
                      ? `Усі ${tests.length} тестів вже відмічено як пройдені.`
                      : 'За заданими фільтрами тестів не знайдено.'}
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const totalInTest = testTemplateMap.get(r.test.id)?.size ?? 0;
                  const isExpanded = expandedTestId === r.test.id;
                  const isSatStep =
                    viewMode === 'greedy' &&
                    r.stepNum === forecast.testsToSaturation &&
                    forecast.testsToSaturation > 0;
                  const isZeroAfterSat =
                    viewMode === 'greedy' && r.newCount === 0;
                  const allIds = Array.from(
                    testTemplateMap.get(r.test.id) ?? [],
                  );
                  const newSet = new Set(r.newTemplateIds);
                  const answeredMap = variantAnswers?.[r.test.id];
                  const answeredCount = answeredMap
                    ? Object.keys(answeredMap).length
                    : 0;

                  return (
                    <Fragment key={r.test.id}>
                      <tr
                        className={`hover:bg-slate-50/80 transition-colors ${
                          r.isDone
                            ? 'bg-emerald-50/30'
                            : isZeroAfterSat
                              ? 'opacity-70'
                              : ''
                        }`}
                      >
                        <td className="py-3 px-3.5 align-middle">
                          <button
                            type="button"
                            onClick={() => onToggleTest(r.test.id)}
                            className={`transition-colors ${
                              r.isDone
                                ? 'text-emerald-700'
                                : 'text-slate-400 hover:text-[#1D4ED8]'
                            }`}
                            aria-label={`Позначити ${r.test.title}`}
                          >
                            {r.isDone ? (
                              <CheckSquare className="w-5 h-5" />
                            ) : (
                              <Square className="w-5 h-5" />
                            )}
                          </button>
                        </td>

                        {viewMode === 'greedy' && (
                          <td className="py-3 px-2.5 align-middle font-mono-tabular font-semibold text-slate-700">
                            #{r.stepNum}
                          </td>
                        )}

                        <td className="py-3 px-3.5 align-middle">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTestId(isExpanded ? null : r.test.id)
                            }
                            className="flex items-start gap-2 text-left group w-full"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            )}
                            <div>
                              <div className="font-semibold text-slate-900 group-hover:text-[#1D4ED8] transition-colors flex flex-wrap items-center gap-2">
                                <span>{r.test.title}</span>
                                {isSatStep && (
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    Точка насичення
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {pluralQuestions(r.test.totalQuestions)} ·{' '}
                                {r.test.pages} стор. PDF
                              </div>
                            </div>
                          </button>
                        </td>

                        <td className="py-3 px-2.5 align-middle font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                          {r.test.year} ·{' '}
                          {r.test.examType === 'NMT' ? 'НМТ' : 'ЗНО'}
                        </td>

                        <td className="py-3 px-2.5 align-middle text-right font-mono-tabular text-slate-700">
                          {totalInTest}
                        </td>

                        <td className="py-3 px-2.5 align-middle text-right font-mono-tabular font-semibold whitespace-nowrap">
                          {r.isDone ? (
                            <span className="text-emerald-700 font-sans text-xs">
                              Пройдено
                            </span>
                          ) : r.newCount > 0 ? (
                            <span className="text-[#1D4ED8]">+{r.newCount}</span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>

                        {viewMode === 'greedy' && (
                          <td className="py-3 px-2.5 hidden lg:table-cell align-middle text-right font-mono-tabular text-xs text-slate-700 whitespace-nowrap">
                            {r.cumulativeCovered}/{forecast.totalTemplates} (
                            {r.coveragePct}%)
                          </td>
                        )}

                        <td className="py-3 px-3.5 align-middle text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onStartVariant(r.test.id)}
                            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1D4ED8]/25 bg-blue-50/70 hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white text-xs font-semibold transition-colors"
                          >
                            <Play className="w-3 h-3" />
                            <span>
                              {answeredCount > 0
                                ? `Далі (${answeredCount})`
                                : 'Проходити'}
                            </span>
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr
                          key={`${r.test.id}-exp`}
                          className="bg-slate-50/60"
                        >
                          <td colSpan={8} className="px-6 py-4">
                            {renderExpandedBody(
                              r.test.id,
                              r.test.title,
                              allIds,
                              newSet,
                              answeredCount,
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
