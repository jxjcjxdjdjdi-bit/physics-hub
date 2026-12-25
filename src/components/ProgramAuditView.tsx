import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react';
import { SECTIONS, TEMPLATE_MAP } from '../lib/database';
import type { ProgramAuditItem, SectionId } from '../types/physics';

interface ProgramAuditViewProps {
  items: ProgramAuditItem[];
  coveredCount: number;
  partialCount: number;
  blindSpotCount: number;
  coveragePct: number;
  onOpenTemplate: (templateId: string) => void;
}

function pluralBlindSpots(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} біла пляма`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${n} білі плями`;
  }
  return `${n} білих плям`;
}

function pluralAppearances(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} поява`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${n} появи`;
  }
  return `${n} появ`;
}

export function ProgramAuditView({
  items,
  coveredCount,
  partialCount,
  blindSpotCount,
  coveragePct,
  onOpenTemplate,
}: ProgramAuditViewProps) {
  const [sectionFilter, setSectionFilter] = useState<'all' | SectionId>('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'covered' | 'partial' | 'blind_spot'
  >('all');

  const filtered = useMemo(
    () =>
      items.filter((i) => {
        if (sectionFilter !== 'all' && i.topic.section !== sectionFilter)
          return false;
        if (statusFilter !== 'all' && i.status !== statusFilter) return false;
        return true;
      }),
    [items, sectionFilter, statusFilter],
  );

  const grouped = useMemo(() => {
    return SECTIONS.map((sec) => ({
      section: sec,
      rows: filtered.filter((i) => i.topic.section === sec.id),
    })).filter((g) => g.rows.length > 0);
  }, [filtered]);

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E6EC]">
        <div className="px-5 py-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Покриття програми
          </div>
          <div className="font-display tabular-nums text-[28px] font-bold leading-none tracking-tight text-slate-900 mt-1.5">
            {coveragePct}%
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            Наказ МОН № 696 від 26.06.2018
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            Закрито шаблонами
          </div>
          <div className="font-display tabular-nums text-[28px] font-bold leading-none tracking-tight text-emerald-700 mt-1.5">
            {coveredCount}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            регулярні завдання (3+ появи)
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
            Слабке покриття
          </div>
          <div className="font-display tabular-nums text-[28px] font-bold leading-none tracking-tight text-amber-700 mt-1.5">
            {partialCount}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            поодинокі задачі (1–2 появи)
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-red-700">
            Білі плями
          </div>
          <div className="font-display tabular-nums text-[28px] font-bold leading-none tracking-tight text-red-700 mt-1.5">
            {blindSpotCount}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            не траплялися в 2007–2026 рр.
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={sectionFilter}
            onChange={(e) =>
              setSectionFilter(e.target.value as 'all' | SectionId)
            }
            className="min-h-[40px] px-3 py-1.5 text-[13px] font-medium border border-[#E2E6EC] rounded-lg bg-white text-slate-700 w-full sm:w-auto"
          >
            <option value="all">Усі 5 розділів програми</option>
            {SECTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortLabel}
              </option>
            ))}
          </select>

          <div className="inline-flex flex-wrap rounded-lg border border-[#E2E6EC] p-0.5 bg-slate-50 max-w-full">
            {(
              [
                ['all', `Усі (${items.length})`],
                ['covered', `Закриті (${coveredCount})`],
                ['partial', `Рідкі (${partialCount})`],
                ['blind_spot', `Білі плями (${blindSpotCount})`],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === val
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-500">
          Клік по шаблону відкриє його розбір і формули
        </div>
      </div>

      {/* Grouped Program Sections */}
      <div className="space-y-4">
        {grouped.map(({ section, rows }) => (
          <div
            key={section.id}
            className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-slate-50/80 border-b border-[#E2E6EC] flex items-center justify-between">
              <h3 className="font-display text-[15px] font-bold text-slate-900">
                {section.order}. {section.label}
              </h3>
              <span className="font-mono-tabular text-xs text-slate-500">
                {(() => {
                  const gaps = rows.filter((r) => r.status === 'blind_spot').length;
                  return gaps > 0 ? pluralBlindSpots(gaps) : 'усі підтеми покрито';
                })()}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {rows.map((item) => (
                <div
                  key={item.topic.id}
                  className={`px-5 py-4 flex flex-col lg:flex-row lg:items-start gap-4 ${
                    item.status === 'blind_spot' ? 'bg-red-50/25' : ''
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono-tabular font-medium">
                        {item.topic.id}
                      </span>
                      <span>·</span>
                      <span>{item.topic.subblock}</span>
                    </div>
                    <div className="font-semibold text-[14px] text-slate-900 mt-0.5">
                      {item.topic.title}
                    </div>
                    <p className="text-[12.5px] text-slate-600 mt-1 leading-relaxed">
                      {item.topic.blindSpotReason ? (
                        <>
                          <span className="font-semibold text-red-800">
                            Чому біла пляма:{' '}
                          </span>
                          {item.topic.blindSpotReason}
                        </>
                      ) : (
                        item.topic.requirements
                      )}
                    </p>

                    {item.templateIds.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {item.templateIds.map((tid) => {
                          const tpl = TEMPLATE_MAP[tid];
                          return (
                            <button
                              key={tid}
                              type="button"
                              onClick={() => onOpenTemplate(tid)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[#E2E6EC] bg-white hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-[11.5px] font-medium text-slate-700 transition-colors"
                              title={tpl?.title}
                            >
                              <span className="font-mono-tabular font-semibold">
                                {tid}
                              </span>
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 flex lg:flex-col items-center lg:items-end gap-2">
                    {item.status === 'covered' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Закрито
                      </span>
                    ) : item.status === 'partial' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Слабке покриття
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md bg-red-50 text-red-700 border border-red-200 whitespace-nowrap">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Біла пляма
                      </span>
                    )}
                    <span className="font-mono-tabular text-xs text-slate-500">
                      {item.appearanceCount > 0
                        ? `${pluralAppearances(item.appearanceCount)} · ${item.templateIds.length} шабл.`
                        : '0 появ у тестах'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
