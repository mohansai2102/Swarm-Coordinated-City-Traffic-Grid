import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

const TONE_BADGE = {
  positive: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
  negative: 'border-rose-400/35 bg-rose-500/15 text-rose-300',
  neutral: 'border-slate-600/60 bg-slate-800/80 text-slate-300',
};

/**
 * Displays a single before-vs-after metric comparison with visual dual bar charts.
 * Supports improvement (green), deterioration (red), neutral, and zero-baseline displays.
 */
export default function MetricComparisonCard({ metric }) {
  const maxVal = Math.max(metric.beforeValue, metric.afterValue, 0.0001);
  const beforePct = metric.beforeValue === 0 ? 0 : Math.round((metric.beforeValue / maxVal) * 100);
  const afterPct = metric.afterValue === 0 ? 0 : Math.round((metric.afterValue / maxVal) * 100);
  const badgeStyle = TONE_BADGE[metric.deltaTone] ?? TONE_BADGE.neutral;
  const barTone =
    metric.deltaTone === 'negative'
      ? 'from-amber-400 to-rose-400'
      : 'from-sky-400 to-emerald-400';

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#101826]/90 p-3.5 transition hover:border-slate-700/90 sm:p-4">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {metric.label}
          </h3>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums text-slate-50">
            {metric.afterDisplay}
            <span className="ml-1.5 text-xs font-normal text-slate-400">
              {metric.unit}
            </span>
          </p>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${badgeStyle}`}
        >
          {metric.direction === 'up' && (
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {metric.direction === 'down' && (
            <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {metric.direction === 'flat' && (
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {metric.deltaDisplay}
        </span>
      </div>

      {/* Before vs After Horizontal Bar Chart */}
      <div className="mt-3.5 space-y-2">
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Before (Fixed Timing)</span>
            <span className="font-mono tabular-nums text-slate-300">
              {metric.beforeDisplay} {metric.unit}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-slate-500 transition-all duration-300"
              style={{ width: `${beforePct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="text-slate-200">After (Adaptive Timing)</span>
            <span className="font-mono font-semibold tabular-nums text-slate-100">
              {metric.afterDisplay} {metric.unit}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full bg-gradient-to-r transition-all duration-300 ${barTone}`}
              style={{ width: `${afterPct}%` }}
            />
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-[11px] text-slate-500">{metric.note}</p>
    </div>
  );
}
