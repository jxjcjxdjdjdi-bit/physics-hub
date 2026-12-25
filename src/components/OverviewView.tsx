import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { SECTIONS, TEMPLATE_MAP } from '../lib/database';
import type {
  GreedyRecommendation,
  SaturationForecast,
  SectionId,
} from '../types/physics';
import { SaturationChart } from './SaturationChart';

function pluralTests(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'тест';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'тести';
  return 'тестів';
}

function pluralTemplates(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'шаблон';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'шаблони';
  return 'шаблонів';
}

interface OverviewViewProps {
  totalTests: number;
  completedTestsCount: number;
  totalTemplates: number;
  coveredCount: number;
  learnedCount: number;
  trickTotalCount: number;
  blindSpotCount: number;
  totalTopicsCount: number;
  recommendation: GreedyRecommendation | null;
  forecast: SaturationForecast;
  fullForecast: SaturationForecast;
  sectionStats: Record<
    SectionId,
    { total: number; covered: number; learned: number; trickCount: number }
  >;
  onMarkTestCompleted: (testId: string) => void;
  onStartVariant: (testId: string) => void;
  onOpenTemplate: (templateId: string) => void;
  onGoToTab: (tab: 'tracker' | 'templates' | 'program') => void;
}

export function OverviewView({
  totalTests,
  completedTestsCount,
  totalTemplates,
  coveredCount,
  learnedCount,
  trickTotalCount,
  blindSpotCount,
  totalTopicsCount,
  recommendation,
  forecast,
  fullForecast,
  sectionStats,
  onMarkTestCompleted,
  onStartVariant,
  onOpenTemplate,
  onGoToTab,
}: OverviewViewProps) {
  const coveragePct =
    totalTemplates > 0 ? Math.round((coveredCount / totalTemplates) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* KPI Strip — Flat, single-level hairline dividers, no card sandwiches */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E6EC]">
        <div className="px-5 py-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Покрито шаблонів
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display tabular-nums text-[28px] font-bold text-slate-900 leading-none tracking-tight">
              {coveredCount}
              <span className="text-base font-semibold text-slate-400 ml-0.5">
                /{totalTemplates}
              </span>
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {coveragePct}% бази · вивчено вручну: {learnedCount}
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            До насичення
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-display tabular-nums text-[28px] font-bold text-[#1D4ED8] leading-none tracking-tight">
              {forecast.alreadySaturated ? 0 : forecast.testsToSaturation}
            </span>
            <span className="text-sm font-medium text-slate-500">
              {pluralTests(forecast.alreadySaturated ? 0 : forecast.testsToSaturation)}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {forecast.alreadySaturated
              ? 'Насичення вже досягнуто'
              : `З нуля: ${fullForecast.testsToSaturation} ${pluralTests(fullForecast.testsToSaturation)}`}
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Пройдено тестів
          </div>
          <div className="mt-1.5">
            <span className="font-display tabular-nums text-[28px] font-bold text-slate-900 leading-none tracking-tight">
              {completedTestsCount}
              <span className="text-base font-semibold text-slate-400 ml-0.5">
                /{totalTests}
              </span>
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            11 НМТ (2023–26) · 34 ЗНО (2007–21)
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Алгебраїчні містки
          </div>
          <div className="mt-1.5">
            <span className="font-display tabular-nums text-[28px] font-bold text-amber-700 leading-none tracking-tight">
              {trickTotalCount}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            перетворень поза готовим довідником
          </div>
        </div>

        <div className="px-5 py-4 col-span-2 lg:col-span-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Білі плями МОН
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display tabular-nums text-[28px] font-bold text-red-700 leading-none tracking-tight">
              {blindSpotCount}
            </span>
            <span className="text-xs font-medium text-slate-500">
              з {totalTopicsCount} підтем
            </span>
          </div>
          <button
            type="button"
            onClick={() => onGoToTab('program')}
            className="mt-1 text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
          >
            Відкрити аудит <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Primary Split Grid (2:1) — Saturation Curve + Next Greedy Test */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8">
          <SaturationChart
            forecast={forecast}
            fullForecast={fullForecast}
            hasProgress={completedTestsCount > 0}
            onSelectTest={() => onGoToTab('tracker')}
          />
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
            <Compass className="w-4 h-4" />
            Greedy-підбір
          </div>

          {recommendation ? (
            <>
              <h2 className="font-display text-[19px] font-bold text-slate-900 mt-2 leading-snug">
                {recommendation.test.title}
              </h2>
              <p className="text-[13px] text-slate-500 mt-1">
                {recommendation.test.totalQuestions} завдань ·{' '}
                {recommendation.test.pages} стор. PDF · всього{' '}
                {recommendation.totalInTest} шаблонів
              </p>

              <div className="mt-4 py-3 border-y border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Нових шаблонів
                  </div>
                  <div className="font-display tabular-nums text-[26px] font-bold text-[#1D4ED8] mt-0.5 leading-none tracking-tight">
                    +{recommendation.newCount}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Покриття після
                  </div>
                  <div className="font-display tabular-nums text-[26px] font-bold text-slate-900 mt-0.5 leading-none tracking-tight">
                    {recommendation.projectedCoveragePct}%
                  </div>
                </div>
              </div>

              {recommendation.newCount > 0 ? (
                <div className="mt-4 flex-1">
                  <div className="text-xs font-semibold text-slate-700 mb-2">
                    Що відкриє вперше
                    {recommendation.trickCountInNew > 0
                      ? ` (${recommendation.trickCountInNew} з алгеброю)`
                      : ''}
                    :
                  </div>
                  <ul className="space-y-1.5">
                    {recommendation.newTemplateIds.slice(0, 5).map((tid) => {
                      const tpl = TEMPLATE_MAP[tid];
                      if (!tpl) return null;
                      return (
                        <li key={tid}>
                          <button
                            type="button"
                            onClick={() => onOpenTemplate(tid)}
                            className="w-full text-left group flex items-start gap-2 text-[12.5px] text-slate-600 hover:text-slate-900 transition-colors"
                          >
                            {tpl.mathTrick ? (
                              <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            ) : (
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0 mt-1.5 mx-1" />
                            )}
                            <span className="group-hover:underline leading-snug line-clamp-2">
                              {tpl.title}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                    {recommendation.newTemplateIds.length > 5 && (
                      <li className="pt-0.5 pl-5">
                        <button
                          type="button"
                          onClick={() => onGoToTab('tracker')}
                          className="text-xs font-medium text-[#1D4ED8] hover:underline"
                        >
                          + ще {recommendation.newTemplateIds.length - 5}{' '}
                          {pluralTemplates(recommendation.newTemplateIds.length - 5)} у цьому тесті
                        </button>
                      </li>
                    )}
                  </ul>
                </div>
              ) : (
                <div className="mt-4 flex-1 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-[13px] text-emerald-900 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    Усі {totalTemplates} шаблонів уже покриті! Цей тест підійде для тренування
                    швидкості та нових декорацій.
                  </span>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onStartVariant(recommendation.test.id)}
                  className="flex-1 min-h-[42px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap"
                >
                  Проходити тест
                </button>
                <button
                  type="button"
                  onClick={() => onMarkTestCompleted(recommendation.test.id)}
                  className="min-h-[42px] px-3.5 py-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Позначити ✓
                </button>
                <button
                  type="button"
                  onClick={() => onGoToTab('tracker')}
                  className="min-h-[42px] px-3 py-2.5 rounded-lg border border-[#E2E6EC] text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  Черга
                </button>
              </div>
            </>
          ) : (
            <div className="mt-6 flex-1 flex flex-col items-center justify-center text-center py-6">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mb-3" />
              <div className="font-display font-bold text-slate-900">
                Усі {totalTests} тестів пройдено
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-[220px]">
                Перевірте «білі плями» офіційної програми, щоб закрити рідкісні
                теоретичні теми.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Section Breakdown + Methodology Notice */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-[17px] font-bold tracking-tight text-slate-900">
              Покриття за розділами фізики
            </h2>
            <button
              type="button"
              onClick={() => onGoToTab('templates')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
            >
              Усі шаблони <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-3.5">
            {SECTIONS.map((sec) => {
              const st = sectionStats[sec.id];
              const covPct = st.total ? Math.round((st.covered / st.total) * 100) : 0;
              const lrnPct = st.total ? Math.round((st.learned / st.total) * 100) : 0;
              return (
                <div key={sec.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
                    <span className="font-semibold text-slate-800">{sec.label}</span>
                    <span className="font-mono-tabular text-xs text-slate-500">
                      покрито <strong className="text-slate-900">{st.covered}/{st.total}</strong> ({covPct}%) · вивчено {st.learned} · містків {st.trickCount}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-slate-100 overflow-hidden relative">
                    <div
                      className="h-full bg-[#93C5FD] rounded-full transition-all duration-300"
                      style={{ width: `${covPct}%` }}
                    />
                    <div
                      className="h-full bg-[#1D4ED8] rounded-full absolute top-0 left-0 transition-all duration-300"
                      style={{ width: `${lrnPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-5 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#93C5FD]" />
              Покрито пройденими тестами
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#1D4ED8]" />
              Позначено як вивчений вручну
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              Як працює аналіз
            </div>
            <ul className="mt-3 space-y-2.5 text-[13px] text-slate-600 leading-relaxed">
              <li>
                <strong className="text-slate-900">1. Шаблон vs декорація:</strong>{' '}
                однакові за фізичною суттю задачі (2007–2026) об’єднано під єдиним ID.
              </li>
              <li>
                <strong className="text-slate-900">2. Алгебраїчний місток:</strong>{' '}
                звірено кожен перехід із 4-сторінковим довідником НМТ — приховані формули виділено окремо.
              </li>
              <li>
                <strong className="text-slate-900">3. Локальний прогрес:</strong>{' '}
                відмітки зберігаються в браузері (<code className="font-mono text-[12px]">localStorage</code>) з експортом у JSON.
              </li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onGoToTab('templates')}
            className="mt-4 w-full text-center px-3.5 py-2 rounded-lg border border-[#E2E6EC] text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Дослідити базу з {totalTemplates} шаблонів
          </button>
        </div>
      </div>
    </div>
  );
}
