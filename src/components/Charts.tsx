import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const DonutGauge: React.FC<{
  percentage: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  darkTrack?: boolean;
}> = ({ percentage, size = 112, strokeWidth = 10, label, sublabel, darkTrack = false }) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percentage) ? percentage : 0));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  const strokeColor =
    clamped >= 85 ? '#10b981' : clamped >= 75 ? '#6366f1' : clamped >= 65 ? '#f59e0b' : '#f43f5e';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          className={darkTrack ? 'stroke-white/15' : 'stroke-slate-200 dark:stroke-slate-800'}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`text-lg font-bold ${darkTrack ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
          {label ?? `${Math.round(clamped)}%`}
        </span>
        {sublabel && (
          <span
            className={`text-[10px] font-medium ${
              darkTrack ? 'text-indigo-200' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

export const HorizontalBarList: React.FC<{
  items: Array<{
    key: string;
    label: string;
    sublabel?: string;
    value: number;
    max: number;
    displayRight?: string;
    hint?: string;
    tone?: 'auto' | 'indigo' | 'emerald';
  }>;
  threshold?: number;
}> = ({ items, threshold = 75 }) => {
  if (!items.length) return null;

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const pct = item.max > 0 ? Math.max(0, Math.min(100, (item.value / item.max) * 100)) : 0;
        let barColor = 'bg-indigo-600 dark:bg-indigo-500';
        if (item.tone === 'emerald') barColor = 'bg-emerald-500';
        else if (item.tone === 'auto') {
          barColor =
            pct >= 85
              ? 'bg-emerald-500'
              : pct >= threshold
                ? 'bg-indigo-500'
                : pct >= threshold - 10
                  ? 'bg-amber-500'
                  : 'bg-rose-500';
        }

        return (
          <div key={item.key} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-slate-800 dark:text-slate-100">
                  {item.label}
                </span>
                {item.sublabel && (
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">{item.sublabel}</span>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {item.hint && (
                  <span className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:inline">
                    {item.hint}
                  </span>
                )}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {item.displayRight ?? `${Math.round(pct)}%`}
                </span>
              </div>
            </div>
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              {item.tone === 'auto' && (
                <div
                  className="absolute inset-y-0 z-10 w-0.5 bg-slate-400/50 dark:bg-slate-500/70"
                  style={{ left: `${threshold}%` }}
                  title={`${threshold}% minimum requirement`}
                />
              )}
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${barColor}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            {item.hint && (
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:hidden">
                {item.hint}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const GroupedBarChart: React.FC<{
  items: Array<{
    label: string;
    primary: number;
    secondary: number;
    primaryLabel?: string;
    secondaryLabel?: string;
  }>;
  primaryName?: string;
  secondaryName?: string;
}> = ({ items, primaryName = 'Attended', secondaryName = 'Total Classes' }) => {
  if (!items.length) return null;
  const maxVal = Math.max(1, ...items.flatMap((i) => [i.primary, i.secondary]));

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600 dark:bg-indigo-500" />
          {primaryName}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-slate-200 dark:bg-slate-700" />
          {secondaryName}
        </span>
      </div>
      <div className="no-scrollbar flex gap-3 overflow-x-auto pt-2 pb-2 md:grid md:grid-cols-6 md:overflow-visible lg:grid-cols-8">
        {items.map((item, idx) => {
          const hPrimary = Math.round((item.primary / maxVal) * 108);
          const hSecondary = Math.round((item.secondary / maxVal) * 108);
          return (
            <div
              key={`${item.label}-${idx}`}
              className="group flex min-w-[3.75rem] shrink-0 flex-col items-center md:min-w-0"
            >
              <div className="flex h-34 items-end gap-1">
                <div className="flex flex-col items-center">
                  <span className="mb-1 text-[9px] font-semibold text-indigo-700 dark:text-indigo-400 sm:text-[10px]">
                    {item.primaryLabel ?? item.primary}
                  </span>
                  <div
                    className="animate-bar-grow w-4 rounded-t-md bg-indigo-600 transition-transform group-hover:brightness-110 dark:bg-indigo-500 sm:w-5"
                    style={{ height: `${Math.max(4, hPrimary)}px`, animationDelay: `${idx * 45}ms` }}
                  />
                </div>
                <div className="flex flex-col items-center">
                  <span className="mb-1 text-[9px] font-medium text-slate-500 dark:text-slate-400 sm:text-[10px]">
                    {item.secondaryLabel ?? item.secondary}
                  </span>
                  <div
                    className="animate-bar-grow w-4 rounded-t-md bg-slate-200 dark:bg-slate-700 sm:w-5"
                    style={{ height: `${Math.max(4, hSecondary)}px`, animationDelay: `${idx * 45 + 30}ms` }}
                  />
                </div>
              </div>
              <span className="mt-2 max-w-full truncate text-center text-[11px] font-medium text-slate-600 dark:text-slate-400">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const VerticalMetricBarChart: React.FC<{
  items: Array<{
    label: string;
    value: number;
    max?: number;
    displayValue?: string;
    tone?: 'indigo' | 'emerald' | 'amber' | 'rose';
  }>;
}> = ({ items }) => {
  if (!items.length) return null;
  const globalMax = Math.max(1, ...items.map((i) => i.max ?? i.value));

  const toneMap = {
    indigo: 'bg-gradient-to-t from-indigo-600 to-indigo-400',
    emerald: 'bg-gradient-to-t from-emerald-600 to-emerald-400',
    amber: 'bg-gradient-to-t from-amber-500 to-amber-300',
    rose: 'bg-gradient-to-t from-rose-600 to-rose-400',
  };

  return (
    <div className="flex flex-wrap items-end justify-between gap-2 sm:grid sm:grid-cols-5 sm:gap-3 md:grid-cols-7">
      {items.map((item, idx) => {
        const denom = item.max ?? globalMax;
        const pct = denom > 0 ? Math.max(0, Math.min(100, (item.value / denom) * 100)) : 0;
        const h = Math.round((pct / 100) * 108);
        const tone = item.tone ?? 'indigo';
        return (
          <div
            key={`${item.label}-${idx}`}
            className="group flex min-w-[2.75rem] flex-1 flex-col items-center sm:min-w-0"
          >
            <div className="flex h-32 items-end">
              <div className="flex flex-col items-center">
                <span className="mb-1 text-[10px] font-bold text-slate-700 dark:text-slate-200 sm:text-[11px]">
                  {item.displayValue ?? item.value}
                </span>
                <div
                  className={`animate-bar-grow w-6 rounded-t-lg shadow-xs transition-all group-hover:scale-105 sm:w-8 ${toneMap[tone]}`}
                  style={{ height: `${Math.max(6, h)}px`, animationDelay: `${idx * 50}ms` }}
                />
              </div>
            </div>
            <span
              className="mt-2 max-w-full truncate text-center text-[11px] font-medium text-slate-500 dark:text-slate-400"
              title={item.label}
            >
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const TrendAreaChart: React.FC<{
  points: Array<{ label: string; value: number; subtitle?: string }>;
  maxValue?: number;
  unit?: string;
  color?: string;
}> = ({ points, maxValue = 100, unit = '%', color = '#6366f1' }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (points.length === 0) return null;

  const width = 640;
  const height = 190;
  const padX = 36;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const ceiling = Math.max(1, maxValue, ...points.map((p) => p.value));

  const coords = points.map((p, idx) => {
    const x = points.length === 1 ? padX + plotW / 2 : padX + (idx / (points.length - 1)) * plotW;
    const y = padY + plotH - (Math.max(0, p.value) / ceiling) * plotH;
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${padY + plotH} L ${coords[0].x} ${padY + plotH} Z`
      : '';

  const gradId = `trend-grad-${color.replace(/[^a-zA-Z0-9]/g, '')}`;
  const activePoint = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div className="space-y-2">
      <div className="relative w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full overflow-visible">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.28" />
              <stop offset="100%" stopColor={color} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 25, 50, 75, 100].map((tick) => {
            const y = padY + plotH - (tick / 100) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeDasharray="4 4"
                />
                <text
                  x={padX - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {Math.round((tick / 100) * ceiling)}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke={color}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {coords.map((c, idx) => (
            <g
              key={`${c.label}-${idx}`}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              onClick={() => setHoverIdx(hoverIdx === idx ? null : idx)}
              className="cursor-pointer"
            >
              <circle cx={c.x} cy={c.y} r={14} fill="transparent" />
              <circle
                cx={c.x}
                cy={c.y}
                r={hoverIdx === idx ? 6 : 4}
                fill={color}
                className="stroke-white transition-all dark:stroke-[#131926]"
                strokeWidth="2"
              />
              <text
                x={c.x}
                y={height - 4}
                textAnchor="middle"
                className="fill-slate-500 text-[10px] font-medium dark:fill-slate-400"
              >
                {c.label.slice(0, 3)}
              </text>
            </g>
          ))}
        </svg>

        {activePoint && (
          <div className="pointer-events-none absolute top-2 right-3 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-xs shadow-sm backdrop-blur-xs dark:border-slate-700 dark:bg-slate-900/95">
            <span className="font-semibold text-slate-900 dark:text-white">{activePoint.label}: </span>
            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
              {Math.round(activePoint.value * 10) / 10}
              {unit}
            </span>
            {activePoint.subtitle && (
              <span className="ml-1.5 text-slate-500 dark:text-slate-400">({activePoint.subtitle})</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export interface CalendarGridEvent {
  date: string; // YYYY-MM-DD or parseable date
  title: string;
  tone: 'emerald' | 'rose' | 'indigo' | 'amber' | 'slate';
  subtitle?: string;
}

function toIsoDate(raw: string): string | null {
  if (!raw) return null;
  const isoMatch = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const dmyMatch = raw.match(/^(\d{2})[-/](\d{2})[-/](\d{4})/);
  if (dmyMatch) return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(
    parsed.getDate()
  ).padStart(2, '0')}`;
}

export const MonthlyCalendarGrid: React.FC<{
  events: CalendarGridEvent[];
  initialMonth?: Date;
  emptyText?: string;
}> = ({ events, initialMonth, emptyText = 'No items on this day' }) => {
  const firstEventDate = useMemo(() => {
    for (const ev of events) {
      const iso = toIsoDate(ev.date);
      if (iso) return new Date(`${iso}T00:00:00`);
    }
    return null;
  }, [events]);

  const [cursor, setCursor] = useState<Date>(() => initialMonth ?? firstEventDate ?? new Date());
  const [selectedIso, setSelectedIso] = useState<string | null>(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDayOfMonth = new Date(year, month, 1);
  // Monday-first grid offset (0 = Mon ... 6 = Sun)
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarGridEvent[]>();
    for (const ev of events) {
      const iso = toIsoDate(ev.date);
      if (!iso) continue;
      const list = map.get(iso) ?? [];
      list.push(ev);
      map.set(iso, list);
    }
    return map;
  }, [events]);

  const todayIso = toIsoDate(new Date().toISOString());

  const cells: Array<{ day: number | null; iso?: string }> = [];
  for (let i = 0; i < startOffset; i++) cells.push({ day: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, iso });
  }

  const dotColors = {
    emerald: 'bg-emerald-500 text-emerald-700 dark:text-emerald-300',
    rose: 'bg-rose-500 text-rose-700 dark:text-rose-300',
    indigo: 'bg-indigo-500 text-indigo-700 dark:text-indigo-300',
    amber: 'bg-amber-500 text-amber-700 dark:text-amber-300',
    slate: 'bg-slate-400 text-slate-600 dark:text-slate-300',
  };

  const selectedEvents = selectedIso ? eventsByDate.get(selectedIso) ?? [] : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
          {cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </h4>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 active:scale-95 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => setCursor(new Date())}
            className="min-h-9 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 active:scale-95 dark:bg-slate-800 dark:text-slate-200"
          >
            Today
          </button>
          <button
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 active:scale-95 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase text-slate-400">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {cells.map((cell, idx) => {
          if (!cell.day || !cell.iso) {
            return (
              <div
                key={`empty-${idx}`}
                className="h-12 rounded-xl bg-slate-50/40 dark:bg-slate-900/30 sm:h-16"
              />
            );
          }
          const dayEvents = eventsByDate.get(cell.iso) ?? [];
          const isToday = cell.iso === todayIso;
          const isSelected = cell.iso === selectedIso;

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => setSelectedIso(cell.iso!)}
              className={`flex h-12 flex-col items-start justify-between rounded-xl border p-1.5 text-left transition-all active:scale-95 sm:h-16 sm:p-2 ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20 dark:bg-indigo-500/15'
                  : isToday
                    ? 'border-indigo-300 bg-white dark:border-indigo-500/50 dark:bg-slate-800/70'
                    : 'border-slate-100 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#101522] dark:hover:border-slate-700'
              }`}
            >
              <span
                className={`text-xs font-semibold ${
                  isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                {cell.day}
              </span>
              {dayEvents.length > 0 && (
                <div className="flex w-full flex-wrap items-center gap-1">
                  {dayEvents.slice(0, 3).map((ev, eIdx) => (
                    <span
                      key={eIdx}
                      className={`h-2 w-2 rounded-full ${dotColors[ev.tone].split(' ')[0]}`}
                      title={ev.title}
                    />
                  ))}
                  {dayEvents.length > 3 && (
                    <span className="text-[9px] font-bold text-slate-400">+{dayEvents.length - 3}</span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {selectedIso && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40 animate-fade-in">
          <div className="mb-2 font-semibold text-slate-900 dark:text-white">
            {new Date(`${selectedIso}T00:00:00`).toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </div>
          {selectedEvents.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400">{emptyText}</p>
          ) : (
            <div className="space-y-1.5">
              {selectedEvents.map((ev, i) => (
                <div key={i} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${dotColors[ev.tone].split(' ')[0]}`} />
                    <span className="font-medium text-slate-800 dark:text-slate-100">{ev.title}</span>
                  </div>
                  {ev.subtitle && <span className="text-slate-400">{ev.subtitle}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
