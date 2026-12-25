import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Search,
  Sparkles,
} from 'lucide-react';
import { SECTION_MAP, SECTIONS, TEST_MAP, TOPIC_MAP } from '../lib/database';
import { PROCESS_NOTES } from '../data/processNotes';
import { filterTemplates } from '../lib/analytics';
import type {
  MathTrickKind,
  PhysicsTemplate,
  TemplateFilterState,
} from '../types/physics';
import { MathText } from './MathText';

interface TemplatesViewProps {
  templates: PhysicsTemplate[];
  coveredTemplateIds: Set<string>;
  learnedTemplateIds: Set<string>;
  focusTemplateId: string | null;
  onClearFocus: () => void;
  onToggleLearned: (templateId: string) => void;
  onDrillTemplate?: (templateId: string) => void;
  onJumpToQuestion?: (testId: string, qNum: number, templateId: string) => void;
}

const TRICK_KIND_LABELS: Record<MathTrickKind, string> = {
  combination: 'Комбінація формул',
  elimination: 'Виключення / скорочення',
  inversion: 'Обернення / корінь / логарифм',
  scaling: 'Масштабування / степені',
  geometry: 'Геометричний місток',
};

function pluralAppearances(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} поява`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${n} появи`;
  }
  return `${n} появ`;
}

export function TemplatesView({
  templates,
  coveredTemplateIds,
  learnedTemplateIds,
  focusTemplateId,
  onClearFocus,
  onToggleLearned,
  onDrillTemplate,
  onJumpToQuestion,
}: TemplatesViewProps) {
  const [filters, setFilters] = useState<TemplateFilterState>({
    query: '',
    section: 'all',
    status: 'all',
    algebra: 'all',
  });
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    return focusTemplateId ? new Set([focusTemplateId]) : new Set(['MECH-09', 'EL-09']);
  });
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!focusTemplateId) return;
    setFilters({ query: '', section: 'all', status: 'all', algebra: 'all' });
    setExpandedIds((prev) => new Set([...prev, focusTemplateId]));
    const timer = window.setTimeout(() => {
      cardRefs.current[focusTemplateId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      onClearFocus();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [focusTemplateId, onClearFocus]);

  const filtered = useMemo(
    () =>
      filterTemplates(
        templates,
        filters,
        coveredTemplateIds,
        learnedTemplateIds,
      ),
    [templates, filters, coveredTemplateIds, learnedTemplateIds],
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setExpandedIds(new Set(filtered.map((t) => t.id)));
  const collapseAll = () => setExpandedIds(new Set());

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] w-full sm:w-auto">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={filters.query}
              onChange={(e) =>
                setFilters((f) => ({ ...f, query: e.target.value }))
              }
              placeholder="Пошук за назвою, формулою, декорацією (напр. «Атвуда», «U²/R», «літак»)..."
              className="w-full min-h-[42px] pl-9 pr-3 py-2 text-[13px] border border-[#E2E6EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
            />
          </div>

          <select
            value={filters.section}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                section: e.target.value as TemplateFilterState['section'],
              }))
            }
            className="min-h-[42px] px-3 py-2 text-[13px] font-medium border border-[#E2E6EC] rounded-lg bg-white text-slate-700"
          >
            <option value="all">Усі розділи</option>
            {SECTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortLabel}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                status: e.target.value as TemplateFilterState['status'],
              }))
            }
            className="min-h-[42px] px-3 py-2 text-[13px] font-medium border border-[#E2E6EC] rounded-lg bg-white text-slate-700"
          >
            <option value="all">Усі статуси</option>
            <option value="learned">Вивчено вручну</option>
            <option value="unlearned">Не вивчено</option>
            <option value="covered">Покрито тестами</option>
            <option value="uncovered">Ще не покрито тестами</option>
          </select>

          <select
            value={filters.algebra}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                algebra: e.target.value as TemplateFilterState['algebra'],
              }))
            }
            className="min-h-[42px] px-3 py-2 text-[13px] font-medium border border-[#E2E6EC] rounded-lg bg-white text-slate-700"
          >
            <option value="all">Уся алгебра</option>
            <option value="trick">Є прихована алгебра</option>
            <option value="direct">Лише пряма формула</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="font-mono-tabular">
            Знайдено: <strong className="text-slate-900">{filtered.length}</strong> з{' '}
            {templates.length} шаблонів
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={expandAll}
              className="font-semibold text-slate-600 hover:text-[#1D4ED8]"
            >
              Розгорнути всі
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="font-semibold text-slate-600 hover:text-[#1D4ED8]"
            >
              Згорнути всі
            </button>
            {(filters.query ||
              filters.section !== 'all' ||
              filters.status !== 'all' ||
              filters.algebra !== 'all') && (
              <button
                type="button"
                onClick={() =>
                  setFilters({
                    query: '',
                    section: 'all',
                    status: 'all',
                    algebra: 'all',
                  })
                }
                className="font-semibold text-[#1D4ED8] hover:underline"
              >
                Очистити фільтри
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Template List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-12 text-center">
          <div className="font-display font-bold text-slate-900">
            Жодного шаблону не знайдено
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Спробуй інше ключове слово або скинь фільтри розділу та алгебри.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((tpl) => {
            const isOpen = expandedIds.has(tpl.id);
            const isLearned = learnedTemplateIds.has(tpl.id);
            const isCovered = coveredTemplateIds.has(tpl.id);
            const sec = SECTION_MAP[tpl.section];

            return (
              <div
                key={tpl.id}
                ref={(el) => {
                  cardRefs.current[tpl.id] = el;
                }}
                className={`bg-white border rounded-xl transition-colors ${
                  isOpen
                    ? 'border-[#1D4ED8]/40'
                    : 'border-[#E2E6EC] hover:border-slate-300'
                }`}
              >
                {/* Header Row */}
                <button
                  type="button"
                  onClick={() => toggleExpand(tpl.id)}
                  className="w-full text-left px-5 py-4 flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-1" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-mono-tabular font-semibold text-slate-700">
                          {tpl.id}
                        </span>
                        <span>·</span>
                        <span>{sec.shortLabel}</span>
                        <span>·</span>
                        <span className="tabular-nums">
                          {pluralAppearances(tpl.decorations.length)} у тестах
                        </span>
                        {isCovered && (
                          <>
                            <span>·</span>
                            <span className="text-[#1D4ED8] font-medium">
                              Покрито тестами
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-[15px] font-bold text-slate-900 mt-0.5 leading-snug">
                        {tpl.title}
                      </h3>
                      {!isOpen && tpl.mathTrick && (
                        <div className="mt-1 text-xs text-amber-800 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                          <span className="truncate">
                            <MathText text={tpl.mathTrick.summary} />
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {tpl.mathTrick ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                        <Sparkles className="w-3 h-3" />
                        Місток
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-50 text-slate-600 border border-slate-200 whitespace-nowrap">
                        Пряма
                      </span>
                    )}
                    {isLearned && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                        <CheckCircle2 className="w-3 h-3" />
                        Вивчено
                      </span>
                    )}
                  </div>
                </button>

                {/* Expanded Body */}
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 border-t border-slate-100 space-y-4">
                    {/* Reference vs Hidden Algebra */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3">
                      <div className="rounded-lg bg-slate-50 border border-[#E2E6EC] p-3.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Є в довіднику НМТ (4 стор.)
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {tpl.refFormulas.map((f, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center text-[13.5px] bg-white border border-[#E2E6EC] rounded-lg px-2.5 py-1.5 text-slate-900"
                            >
                              <MathText text={f} />
                            </span>
                          ))}
                        </div>
                      </div>

                      {tpl.mathTrick ? (
                        <div className="rounded-lg bg-amber-50/80 border border-amber-200 p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                              <Sparkles className="w-3.5 h-3.5" />
                              Алгебраїчний місток
                            </span>
                            <span className="text-[11px] font-medium text-amber-700">
                              {TRICK_KIND_LABELS[tpl.mathTrick.kind]}
                            </span>
                          </div>
                          <div className="mt-1.5 text-[13px] font-semibold text-amber-950">
                            <MathText text={tpl.mathTrick.summary} />
                          </div>
                          <div className="mt-2 text-[13px] text-amber-950 bg-white/80 border border-amber-200/80 rounded-lg px-3 py-2 leading-relaxed overflow-x-auto">
                            <MathText text={tpl.mathTrick.derivation} />
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-lg bg-blue-50/50 border border-blue-100 p-3.5 flex items-center">
                          <p className="text-[13px] text-slate-700">
                            <strong className="text-slate-900">
                              Прихованої алгебри немає:
                            </strong>{' '}
                            розв’язується прямою підстановкою у формулу з
                            довідкового аркуша або за якісним правилом.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Abstract Physical Process Intuition (from PDF notes) */}
                    {PROCESS_NOTES[tpl.id] && (
                      <div className="rounded-lg bg-blue-50/60 border border-blue-200/70 px-3.5 py-3">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                          <BookOpen className="w-3.5 h-3.5" />
                          Суть фізичного процесу
                        </div>
                        <p className="mt-1 text-[13px] text-slate-800 leading-relaxed">
                          <MathText text={PROCESS_NOTES[tpl.id]} />
                        </p>
                      </div>
                    )}

                    {/* Step-by-step algorithm */}
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Універсальний покроковий алгоритм
                      </div>
                      <ol className="space-y-1.5 text-[13px] text-slate-700 list-decimal list-inside">
                        {tpl.steps.map((step, i) => (
                          <li key={i} className="leading-relaxed">
                            <MathText text={step} />
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Decorations */}
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Декорації у тестах ({tpl.decorations.length})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {tpl.decorations.map((dec, idx) => {
                          const exam = TEST_MAP[dec.testId];
                          const label = `${exam ? exam.shortTitle : dec.testId} · №${dec.qNum}`;
                          if (onJumpToQuestion) {
                            return (
                              <button
                                key={`${dec.testId}-${dec.qNum}-${idx}`}
                                type="button"
                                onClick={() =>
                                  onJumpToQuestion(dec.testId, dec.qNum, tpl.id)
                                }
                                title={`Перейти до запитання ${label} у тренажері`}
                                className="group w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#E2E6EC] bg-white hover:border-[#1D4ED8] hover:bg-blue-50/40 transition-colors text-xs text-left flex items-start justify-between gap-2 cursor-pointer"
                              >
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-900 group-hover:text-[#1D4ED8] transition-colors">
                                    «{dec.decoration}»
                                  </div>
                                  <div className="text-slate-500 mt-0.5 font-mono-tabular">
                                    {label}
                                    {dec.note ? ` · ${dec.note}` : ''}
                                  </div>
                                </div>
                                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D4ED8] shrink-0 mt-0.5 transition-colors" />
                              </button>
                            );
                          }
                          return (
                            <div
                              key={`${dec.testId}-${dec.qNum}-${idx}`}
                              className="px-3 py-2 rounded-lg border border-[#E2E6EC] bg-white text-xs"
                            >
                              <div className="font-semibold text-slate-900">
                                «{dec.decoration}»
                              </div>
                              <div className="text-slate-500 mt-0.5 font-mono-tabular">
                                {label}
                                {dec.note ? ` · ${dec.note}` : ''}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Footer: Program topics + Learned Toggle */}
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">
                          Теми програми МОН:{' '}
                        </span>
                        {tpl.topicIds
                          .map((id) => TOPIC_MAP[id]?.title ?? id)
                          .join(' · ')}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {onDrillTemplate && (
                          <button
                            type="button"
                            onClick={() => onDrillTemplate(tpl.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E6EC] text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50/50 transition-colors whitespace-nowrap"
                          >
                            Тренувати
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleLearned(tpl.id)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                            isLearned
                              ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                              : 'border border-[#E2E6EC] text-slate-800 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {isLearned ? 'Позначено як вивчений' : 'Позначити вивченим'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
