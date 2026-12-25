import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Ghost,
  Layers,
  Sparkles,
} from 'lucide-react';
import { SECTION_MAP, SECTIONS } from '../lib/database';
import type { SectionId, TrendsAnalytics } from '../types/physics';

interface TrendsViewProps {
  analytics: TrendsAnalytics;
  onOpenTemplate: (templateId: string) => void;
}

const SECTION_COLORS: Record<SectionId, string> = {
  mechanics: '#1D4ED8',
  molecular: '#D97706',
  electro: '#047857',
  waves_optics: '#7C3AED',
  quantum_relativity: '#DC2626',
};

const SECTION_ORDER: SectionId[] = [
  'mechanics',
  'molecular',
  'electro',
  'waves_optics',
  'quantum_relativity',
];

export function TrendsView({ analytics, onOpenTemplate }: TrendsViewProps) {
  const defaultYear =
    analytics.yearEvolution[analytics.yearEvolution.length - 1]?.year ?? 2026;
  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);
  const [matrixMode, setMatrixMode] = useState<'all' | 'hard'>('all');
  const [sectionFilter, setSectionFilter] = useState<SectionId | 'all'>('all');
  const [showExtraSlots, setShowExtraSlots] = useState(false);

  const activeYearData = useMemo(
    () =>
      analytics.yearEvolution.find((y) => y.year === selectedYear) ??
      analytics.yearEvolution[analytics.yearEvolution.length - 1] ??
      null,
    [analytics.yearEvolution, selectedYear],
  );

  const visibleMatrixRows = useMemo(() => {
    const base =
      matrixMode === 'hard'
        ? analytics.nmtMatrix.filter((r) => r.isHardSlot)
        : showExtraSlots
          ? [...analytics.nmtMatrix, ...analytics.nmtExtraPositions]
          : analytics.nmtMatrix;

    if (sectionFilter === 'all') return base;
    return base.filter((row) => row.sectionCounts[sectionFilter] > 0);
  }, [
    analytics.nmtMatrix,
    analytics.nmtExtraPositions,
    matrixMode,
    sectionFilter,
    showExtraSlots,
  ]);

  const { longestHibernation, topHibernations, maskingKing, topMasking, archiveGhosts } =
    analytics;

  // Chart geometry for 2007–2026 100% stacked bar chart
  const chartW = 1040;
  const chartH = 292;
  const padL = 44;
  const padR = 16;
  const padT = 30;
  const padB = 42;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const yearsCount = Math.max(1, analytics.yearEvolution.length);
  const slotW = plotW / yearsCount;
  const barW = Math.min(34, slotW * 0.66);

  const nmtStartIndex = analytics.yearEvolution.findIndex(
    (y) => y.examType === 'NMT',
  );
  const transitionX =
    nmtStartIndex > 0 ? padL + nmtStartIndex * slotW : null;

  return (
    <div className="space-y-6">
      {/* 1. Automatic Insights Strip (3 Cards) */}
      <section
        aria-label="Автоматичні інсайти"
        className="grid grid-cols-1 lg:grid-cols-3 gap-5"
      >
        {/* Card 1: Longest Hibernation */}
        <article className="bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Найдовша «сплячка»</span>
              <Clock className="w-4 h-4 text-[#1D4ED8]" />
            </div>

            {longestHibernation ? (
              <>
                <div className="mt-2.5 flex items-baseline gap-2.5">
                  <span className="font-display text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                    +{longestHibernation.gapYears} р.
                  </span>
                  <span className="text-xs font-medium text-slate-500 font-mono-tabular">
                    {longestHibernation.fromYear} → {longestHibernation.toYear}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenTemplate(longestHibernation.templateId)}
                  className="mt-3 text-left group inline-flex items-start gap-1.5 text-[14px] font-semibold text-slate-900 hover:text-[#1D4ED8] transition-colors"
                >
                  <span>
                    <span className="font-mono-tabular text-xs text-slate-400 mr-1.5">
                      {longestHibernation.templateId}
                    </span>
                    {longestHibernation.title}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 mt-1 shrink-0 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                </button>

                <p className="mt-1.5 text-[12.5px] text-slate-500 leading-relaxed">
                  {longestHibernation.fromYear} («{longestHibernation.fromDecoration}») →{' '}
                  {longestHibernation.toYear} («{longestHibernation.toDecoration}»)
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-slate-500">Недостатньо даних.</p>
            )}
          </div>

          {topHibernations.length > 1 && (
            <div className="mt-4 pt-3 border-t border-[#E2E6EC]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Топ архівних камбеків
              </div>
              <ul className="divide-y divide-slate-100 text-[12.5px]">
                {topHibernations.slice(1, 4).map((item) => (
                  <li
                    key={item.templateId}
                    className="py-1.5 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenTemplate(item.templateId)}
                      className="text-left text-slate-700 hover:text-[#1D4ED8] truncate"
                      title={item.title}
                    >
                      <span className="font-mono-tabular text-[11px] text-slate-400 mr-1">
                        {item.templateId}
                      </span>
                      {item.title}
                    </button>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-700 shrink-0">
                      +{item.gapYears} р. ({item.fromYear}→{item.toYear})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>

        {/* Card 2: Masking King */}
        <article className="bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Король маскування</span>
              <Sparkles className="w-4 h-4 text-[#D97706]" />
            </div>

            {maskingKing ? (
              <>
                <div className="mt-2.5 flex items-baseline gap-2.5">
                  <span className="font-display text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {maskingKing.uniqueDecorationsCount}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    унікальних декорацій · {maskingKing.totalAppearances} появ
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenTemplate(maskingKing.templateId)}
                  className="mt-3 text-left group inline-flex items-start gap-1.5 text-[14px] font-semibold text-slate-900 hover:text-[#1D4ED8] transition-colors"
                >
                  <span>
                    <span className="font-mono-tabular text-xs text-slate-400 mr-1.5">
                      {maskingKing.templateId}
                    </span>
                    {maskingKing.title}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 mt-1 shrink-0 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                </button>

                <p className="mt-1.5 text-[12.5px] text-slate-500 leading-relaxed">
                  Сюжети: {maskingKing.sampleDecorations.join(' · ')}
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-slate-500">Недостатньо даних.</p>
            )}
          </div>

          {topMasking.length > 1 && (
            <div className="mt-4 pt-3 border-t border-[#E2E6EC]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Наступні лідери за сюжетами
              </div>
              <ul className="divide-y divide-slate-100 text-[12.5px]">
                {topMasking.slice(1, 4).map((item) => (
                  <li
                    key={item.templateId}
                    className="py-1.5 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenTemplate(item.templateId)}
                      className="text-left text-slate-700 hover:text-[#1D4ED8] truncate"
                      title={item.title}
                    >
                      <span className="font-mono-tabular text-[11px] text-slate-400 mr-1">
                        {item.templateId}
                      </span>
                      {item.title}
                    </button>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-700 shrink-0">
                      {item.uniqueDecorationsCount} / {item.totalAppearances} появ
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>

        {/* Card 3: Archive Ghosts (2023–2026) */}
        <article className="bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold uppercase tracking-wider text-slate-400">
              <span>«Архівні примари» (2023–2026)</span>
              <Ghost className="w-4 h-4 text-[#7C3AED]" />
            </div>

            <div className="mt-2.5 flex items-baseline gap-2.5">
              <span className="font-display text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                {archiveGhosts.avgPerTest.toFixed(1)}
              </span>
              <span className="text-xs font-medium text-slate-500">
                задач на тест НМТ у середньому
              </span>
            </div>

            <p className="mt-2.5 text-[12.5px] text-slate-600 leading-relaxed">
              Зафіксовано{' '}
              <span className="font-semibold text-slate-900 tabular-nums">
                {archiveGhosts.totalGhostTasks}
              </span>{' '}
              камбеків після паузи &gt;5 років у{' '}
              <span className="font-semibold text-slate-900 tabular-nums">
                {archiveGhosts.testsWithGhostsCount}
              </span>{' '}
              із{' '}
              <span className="font-semibold text-slate-900 tabular-nums">
                {archiveGhosts.nmtTestsCount}
              </span>{' '}
              тестів НМТ.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-[#E2E6EC]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Найсвіжіші камбеки &gt;5 років
            </div>
            {archiveGhosts.instances.length > 0 ? (
              <ul className="divide-y divide-slate-100 text-[12.5px]">
                {archiveGhosts.instances.slice(0, 4).map((inst) => (
                  <li
                    key={`${inst.testId}-${inst.qNum}-${inst.templateId}`}
                    className="py-1.5 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenTemplate(inst.templateId)}
                      className="text-left text-slate-700 hover:text-[#1D4ED8] truncate"
                      title={`${inst.title} · ${inst.decoration}`}
                    >
                      <span className="font-mono-tabular text-[11px] text-slate-400 mr-1">
                        {inst.year} №{inst.qNum}
                      </span>
                      {inst.title}
                    </button>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-700 shrink-0">
                      +{inst.gapYears} р. ({inst.prevYear})
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">
                Камбеків з паузою понад 5 років у 2023–2026 не виявлено.
              </p>
            )}
          </div>
        </article>
      </section>

      {/* 2. Evolution of Sections (2007–2026) */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
                Еволюція розділів фізики по роках (2007–2026)
              </h2>
            </div>
            <p className="text-[13px] text-slate-500 mt-1">
              Частка кожного розділу у відсотках від загальної кількості задач за рік · натисніть на рік для деталізації
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
            {SECTIONS.map((sec) => (
              <span key={sec.id} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: SECTION_COLORS[sec.id] }}
                />
                <span>{sec.shortLabel}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full min-w-[780px] h-auto select-none"
            role="img"
            aria-label="Графік еволюції часток розділів фізики з 2007 по 2026 рік"
          >
            {/* Horizontal grid lines */}
            {[0, 25, 50, 75, 100].map((pct) => {
              const y = padT + plotH * (1 - pct / 100);
              return (
                <g key={pct}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={chartW - padR}
                    y2={y}
                    stroke="#E2E6EC"
                    strokeDasharray={pct === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="#64748B"
                    className="font-mono-tabular"
                  >
                    {pct}%
                  </text>
                </g>
              );
            })}

            {/* ZNO -> NMT Transition Divider */}
            {transitionX !== null && (
              <g>
                <line
                  x1={transitionX}
                  y1={padT - 12}
                  x2={transitionX}
                  y2={padT + plotH}
                  stroke="#0F172A"
                  strokeWidth="1.25"
                  strokeDasharray="4 4"
                />
                <text
                  x={transitionX - 8}
                  y={padT - 16}
                  textAnchor="end"
                  fontSize="11"
                  fontWeight="600"
                  fill="#475569"
                >
                  ЗНО (2007–2021)
                </text>
                <text
                  x={transitionX + 8}
                  y={padT - 16}
                  textAnchor="start"
                  fontSize="11"
                  fontWeight="700"
                  fill="#1D4ED8"
                >
                  НМТ (2023–2026)
                </text>
              </g>
            )}

            {/* Stacked Year Bars */}
            {analytics.yearEvolution.map((yr, idx) => {
              const cx = padL + idx * slotW + slotW / 2;
              const bx = cx - barW / 2;
              const isSelected = activeYearData?.year === yr.year;
              let yCursor = padT + plotH;

              return (
                <g
                  key={yr.year}
                  className="cursor-pointer"
                  onClick={() => setSelectedYear(yr.year)}
                  onMouseEnter={() => setSelectedYear(yr.year)}
                >
                  {/* Hover hit target */}
                  <rect
                    x={padL + idx * slotW}
                    y={padT}
                    width={slotW}
                    height={plotH + 28}
                    fill="transparent"
                  />

                  {SECTION_ORDER.map((secId) => {
                    const count = yr.counts[secId];
                    if (!count || yr.totalTasks === 0) return null;
                    const segH = (count / yr.totalTasks) * plotH;
                    yCursor -= segH;
                    return (
                      <rect
                        key={secId}
                        x={bx}
                        y={yCursor}
                        width={barW}
                        height={Math.max(1, segH)}
                        fill={SECTION_COLORS[secId]}
                        opacity={isSelected ? 1 : 0.88}
                      >
                        <title>
                          {yr.year} ({yr.examType}) · {SECTION_MAP[secId].shortLabel}: {count} із {yr.totalTasks} ({yr.shares[secId]}%)
                        </title>
                      </rect>
                    );
                  })}

                  {isSelected && (
                    <rect
                      x={bx - 2}
                      y={padT - 2}
                      width={barW + 4}
                      height={plotH + 4}
                      fill="none"
                      stroke="#0F172A"
                      strokeWidth="1.75"
                      rx="3"
                    />
                  )}

                  <text
                    x={cx}
                    y={padT + plotH + 18}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight={isSelected ? '700' : '500'}
                    fill={isSelected ? '#0F172A' : yr.examType === 'NMT' ? '#1D4ED8' : '#64748B'}
                    className="font-mono-tabular"
                  >
                    {yr.year}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Year Inspection Strip */}
        {activeYearData && (
          <div className="mt-4 pt-4 border-t border-[#E2E6EC] flex flex-wrap items-center justify-between gap-4">
            <div className="text-[13px]">
              <span className="font-display font-bold text-slate-900 mr-2 tabular-nums">
                {activeYearData.year} рік
              </span>
              <span className="text-slate-500">
                {activeYearData.examType === 'NMT' ? 'Формат НМТ' : 'Формат ЗНО'} ·{' '}
                {activeYearData.testsCount} тест(ів) ·{' '}
                <span className="font-mono-tabular text-slate-700 font-semibold">
                  {activeYearData.totalTasks}
                </span>{' '}
                розібраних задач
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px]">
              {SECTION_ORDER.map((secId) => (
                <div key={secId} className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: SECTION_COLORS[secId] }}
                  />
                  <span className="text-slate-600">
                    {SECTION_MAP[secId].shortLabel}:
                  </span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {activeYearData.shares[secId]}%
                  </span>
                  <span className="font-mono-tabular text-slate-400">
                    ({activeYearData.counts[secId]})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. NMT Structure Matrix (Positions #1–20) */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
              Матриця структури НМТ (Позиції №1–20)
            </h2>
            <p className="text-[13px] text-slate-500 mt-0.5">
              Розподіл шаблонів за номерами завдань у сучасних тестах НМТ (2023–2026,{' '}
              {archiveGhosts.nmtTestsCount} тестів) · клік по шаблону відкриває його розбір
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 max-w-full">
            <div className="inline-flex flex-wrap rounded-lg border border-[#E2E6EC] p-0.5 bg-slate-50 max-w-full">
              <button
                type="button"
                onClick={() => setMatrixMode('all')}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  matrixMode === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Усі №1–20
              </button>
              <button
                type="button"
                onClick={() => setMatrixMode('hard')}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  matrixMode === 'hard'
                    ? 'bg-white text-[#B45309] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Складні №15–20
              </button>
            </div>

            {analytics.nmtExtraPositions.length > 0 && matrixMode === 'all' && (
              <button
                type="button"
                onClick={() => setShowExtraSlots((v) => !v)}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  showExtraSlots
                    ? 'bg-blue-50 border-blue-200 text-[#1D4ED8]'
                    : 'bg-white border-[#E2E6EC] text-slate-600 hover:text-slate-900'
                }`}
              >
                {showExtraSlots ? 'Сховати №21–22' : '+ №21–22 (НМТ-2026)'}
              </button>
            )}

            <select
              value={sectionFilter}
              onChange={(e) =>
                setSectionFilter(e.target.value as SectionId | 'all')
              }
              aria-label="Фільтр матриці за розділом"
              className="min-h-[38px] px-3 py-1.5 text-xs font-medium border border-[#E2E6EC] rounded-lg bg-white text-slate-700"
            >
              <option value="all">Усі розділи</option>
              {SECTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shortLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-[#E2E6EC] text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-5 w-32">Позиція</th>
                <th className="py-3 px-4 w-24 text-right">Появ</th>
                <th className="py-3 px-4 w-56">Профіль розділів</th>
                <th className="py-3 px-5">Найчастіші шаблони на позиції</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC] text-[13px]">
              {visibleMatrixRows.map((row) => {
                const visibleTemplates =
                  sectionFilter === 'all'
                    ? row.templates
                    : row.templates.filter((t) => t.section === sectionFilter);

                return (
                  <tr
                    key={row.qNum}
                    className={`hover:bg-slate-50/70 transition-colors ${
                      row.isHardSlot ? 'bg-amber-50/25' : ''
                    }`}
                  >
                    <td className="py-3.5 px-5 align-top whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular font-bold text-slate-900">
                          №{row.qNum}
                        </span>
                        {row.isHardSlot && (
                          <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                            складна
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top text-right font-mono-tabular text-slate-600">
                      {row.totalAppearances}
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-100 flex">
                        {row.totalAppearances > 0 &&
                          SECTION_ORDER.map((secId) => {
                            const c = row.sectionCounts[secId];
                            if (!c) return null;
                            const pct = (c / row.totalAppearances) * 100;
                            return (
                              <div
                                key={secId}
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: SECTION_COLORS[secId],
                                }}
                                title={`${SECTION_MAP[secId].shortLabel}: ${c}`}
                              />
                            );
                          })}
                      </div>
                      {row.dominantSection && (
                        <div className="mt-1.5 text-[11.5px] text-slate-500 truncate">
                          Домінує: {SECTION_MAP[row.dominantSection].shortLabel} (
                          {Math.round(
                            (row.sectionCounts[row.dominantSection] /
                              Math.max(1, row.totalAppearances)) *
                              100,
                          )}
                          %)
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-5 align-top">
                      <div className="flex flex-wrap gap-1.5">
                        {visibleTemplates.map((tpl) => (
                          <button
                            key={tpl.templateId}
                            type="button"
                            onClick={() => onOpenTemplate(tpl.templateId)}
                            title={
                              tpl.examples.length > 0
                                ? `Приклади: ${tpl.examples.join(', ')}`
                                : tpl.title
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E2E6EC] bg-white hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-xs text-slate-700 transition-colors"
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: SECTION_COLORS[tpl.section] }}
                            />
                            <span className="font-mono-tabular text-[11px] text-slate-400">
                              {tpl.templateId}
                            </span>
                            <span className="font-medium max-w-[260px] truncate">
                              {tpl.title}
                            </span>
                            <span className="font-mono-tabular font-semibold text-slate-900">
                              ×{tpl.count}
                            </span>
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
