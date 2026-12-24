import { useState } from 'react';
import type { SaturationForecast } from '../types/physics';

interface SaturationChartProps {
  forecast: SaturationForecast;
  fullForecast: SaturationForecast;
  hasProgress: boolean;
  onSelectTest?: (testId: string) => void;
}

export function SaturationChart({
  forecast,
  fullForecast,
  hasProgress,
  onSelectTest,
}: SaturationChartProps) {
  const [mode, setMode] = useState<'current' | 'full'>('current');
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);

  const active = hasProgress && mode === 'current' ? forecast : fullForecast;

  const width = 760;
  const height = 276;
  const padL = 46;
  const padR = 24;
  const padT = 26;
  const padB = 46;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const points = [
    {
      step: 0,
      testId: null as string | null,
      label: mode === 'current' && hasProgress ? 'Поточний стан' : 'Старт',
      newCount: 0,
      cumulativeCovered: active.baselineCovered,
      coveragePct:
        active.totalTemplates > 0
          ? Math.round((active.baselineCovered / active.totalTemplates) * 1000) / 10
          : 0,
    },
    ...active.steps.map((s) => ({
      step: s.step,
      testId: s.testId,
      label: s.shortTitle,
      newCount: s.newCount,
      cumulativeCovered: s.cumulativeCovered,
      coveragePct: s.coveragePct,
    })),
  ];

  const maxStep = Math.max(1, points.length - 1);
  const maxY = Math.max(1, active.totalTemplates);
  const maxNew = Math.max(1, ...active.steps.map((s) => s.newCount));

  const xPos = (step: number) => padL + (step / maxStep) * chartW;
  const yPos = (val: number) => padT + chartH - (val / maxY) * chartH;
  const barWidth = Math.max(10, Math.min(28, (chartW / maxStep) * 0.56));

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xPos(p.step).toFixed(1)},${yPos(p.cumulativeCovered).toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L${xPos(points[points.length - 1].step).toFixed(1)},${(padT + chartH).toFixed(1)} L${xPos(0).toFixed(1)},${(padT + chartH).toFixed(1)} Z`;

  const gridTicks = [0, 0.25, 0.5, 0.75, 1];
  const hoveredPoint =
    hoveredStep !== null
      ? points.find((p) => p.step === hoveredStep) ?? null
      : null;

  const satX = active.testsToSaturation > 0 ? xPos(active.testsToSaturation) : null;

  return (
    <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col h-full">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-[17px] font-bold tracking-tight text-slate-900">
            Прогноз насичення шаблонами
          </h2>
          <p className="text-[13px] text-slate-500 mt-0.5">
            {active.alreadySaturated
              ? 'Усі унікальні шаблони вже покриті — кожен наступний тест додає 0 нових.'
              : `За жадібним алгоритмом приріст нових шаблонів впаде до 0 після ${active.testsToSaturation} ${active.testsToSaturation % 10 === 1 && active.testsToSaturation % 100 !== 11 ? 'тесту' : 'тестів'}.`}
          </p>
        </div>

        {hasProgress && (
          <div className="inline-flex rounded-lg border border-[#E2E6EC] p-0.5 bg-slate-50 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('current');
                setHoveredStep(null);
              }}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mode === 'current'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Від зараз
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('full');
                setHoveredStep(null);
              }}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mode === 'full'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              З нуля
            </button>
          </div>
        )}
      </div>

      {/* Interactive SVG Canvas */}
      <div className="relative flex-1 min-h-[240px]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Крива насичення шаблонами за жадібним алгоритмом"
        >
          <defs>
            <linearGradient id="satAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines */}
          {gridTicks.map((t) => {
            const val = Math.round(maxY * t);
            const y = yPos(val);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={t === 0 ? undefined : '3 3'}
                />
                <text
                  x={padL - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px]"
                  style={{ fontFamily: 'JetBrains Mono, monospace' }}
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Saturation threshold vertical marker */}
          {satX !== null && (
            <g>
              <line
                x1={satX}
                y1={padT}
                x2={satX}
                y2={padT + chartH}
                stroke="#047857"
                strokeWidth="1.25"
                strokeDasharray="4 4"
              />
              <text
                x={Math.min(satX, width - padR - 4)}
                y={padT - 8}
                textAnchor={satX > width - 160 ? 'end' : 'middle'}
                className="fill-emerald-700 text-[11px] font-semibold"
              >
                Насичення · крок {active.testsToSaturation}
              </text>
            </g>
          )}

          {/* Marginal Gain Bars */}
          {active.steps.map((s) => {
            const cx = xPos(s.step);
            const bh = (s.newCount / maxNew) * (chartH * 0.42);
            const by = padT + chartH - bh;
            const isHovered = hoveredStep === s.step;
            return (
              <g key={s.testId}>
                <rect
                  x={cx - barWidth / 2}
                  y={s.newCount > 0 ? by : padT + chartH - 2}
                  width={barWidth}
                  height={s.newCount > 0 ? bh : 2}
                  rx={3}
                  fill={
                    s.newCount === 0
                      ? '#E2E8F0'
                      : isHovered
                        ? '#1D4ED8'
                        : '#BFDBFE'
                  }
                  className="transition-colors duration-150"
                />
                {/* Hit area for hover/click */}
                <rect
                  x={cx - Math.max(barWidth, chartW / maxStep) / 2}
                  y={padT}
                  width={Math.max(barWidth, chartW / maxStep)}
                  height={chartH + 16}
                  fill="transparent"
                  className={onSelectTest ? 'cursor-pointer' : undefined}
                  onMouseEnter={() => setHoveredStep(s.step)}
                  onMouseLeave={() => setHoveredStep(null)}
                  onClick={() => onSelectTest?.(s.testId)}
                />
              </g>
            );
          })}

          {/* Cumulative Area + Line */}
          <path d={areaPath} fill="url(#satAreaGrad)" className="pointer-events-none" />
          <path
            d={linePath}
            fill="none"
            stroke="#1D4ED8"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none"
          />

          {/* Data Nodes */}
          {points.map((p) => {
            const cx = xPos(p.step);
            const cy = yPos(p.cumulativeCovered);
            const isSat = p.step === active.testsToSaturation && active.testsToSaturation > 0;
            const isHovered = hoveredStep === p.step;
            return (
              <circle
                key={p.step}
                cx={cx}
                cy={cy}
                r={isHovered ? 5.5 : isSat ? 5 : 3}
                fill={isSat ? '#047857' : '#1D4ED8'}
                stroke="#FFFFFF"
                strokeWidth={1.5}
                className="pointer-events-none transition-all duration-150"
              />
            );
          })}

          {/* X Axis labels */}
          {points
            .filter((p, i) => {
              if (i === 0 || i === points.length - 1) return true;
              if (active.testsToSaturation > 0 && p.step === active.testsToSaturation) {
                return true;
              }
              if (
                active.testsToSaturation > 0 &&
                Math.abs(p.step - active.testsToSaturation) === 1
              ) {
                return false;
              }
              if (Math.abs(p.step - (points.length - 1)) === 1) return false;
              return maxStep > 10 ? p.step % 4 === 0 : p.step % 2 === 0;
            })
            .map((p) => (
              <text
                key={`x-${p.step}`}
                x={xPos(p.step)}
                y={height - 16}
                textAnchor="middle"
                className="fill-slate-500 text-[11px]"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                {p.step === 0 ? '0' : `#${p.step}`}
              </text>
            ))}
        </svg>

        {/* Legend & Live Hover Detail Footer */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 min-h-[28px]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#1D4ED8] rounded-full inline-block" />
              Сумарно шаблонів
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#BFDBFE] rounded-[2px] inline-block" />
              Нові на кроці (+N)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 bg-[#047857] rounded-full inline-block" />
              Точка насичення
            </span>
          </div>

          {hoveredPoint ? (
            <div className="font-mono-tabular text-slate-900 font-semibold">
              Крок {hoveredPoint.step} · {hoveredPoint.label} · +{hoveredPoint.newCount} нов. →{' '}
              {hoveredPoint.cumulativeCovered}/{active.totalTemplates} ({hoveredPoint.coveragePct}%)
            </div>
          ) : (
            <div className="text-slate-400">
              Наведи на стовпчик або точку для деталей кроку
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
