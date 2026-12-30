import { BarChart3, Loader2, PlayCircle } from 'lucide-react';
import MetricComparisonCard from './MetricComparisonCard';

const DENSITY_OPTIONS = [
  { id: 'low', label: 'Low Traffic' },
  { id: 'medium', label: 'Medium Traffic' },
  { id: 'high', label: 'High Traffic' },
];

/**
 * Bottom full-width section comparing actual simulated Fixed Timing vs Adaptive Timing
 * results from isolated deterministic trials (Step 6).
 */
export default function PerformanceMetrics({
  comparisonResult,
  isComparing,
  comparisonDensity,
  onComparisonDensityChange,
  onRunComparison,
}) {
  return (
    <section
      aria-label="Before and After Performance Metrics"
      className="shrink-0 rounded-2xl border border-slate-800/90 bg-[#0b111c] shadow-lg shadow-black/25"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-500/10 text-sky-300">
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-slate-100 sm:text-base">
              Before vs. After Performance Comparison
            </h2>
            <p className="text-xs text-slate-400">
              Deterministic trial comparison — Fixed Timing vs. Adaptive Timing (same arrivals & duration)
            </p>
          </div>
        </div>

        {/* Controls: Traffic Level Selector & Run Comparison Button */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Comparison Traffic Level"
            className="flex items-center rounded-lg border border-slate-700/80 bg-slate-950/70 p-0.5"
          >
            {DENSITY_OPTIONS.map((opt) => {
              const active = comparisonDensity === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isComparing}
                  onClick={() => onComparisonDensityChange(opt.id)}
                  aria-pressed={active}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    active
                      ? 'bg-sky-500/25 text-sky-100 ring-1 ring-sky-400/50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label.replace(' Traffic', '')}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={isComparing}
            onClick={onRunComparison}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1.5 text-xs font-semibold text-sky-100 transition hover:bg-sky-500/30 disabled:cursor-wait disabled:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {isComparing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Comparison in progress
              </>
            ) : (
              <>
                <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Run Comparison
              </>
            )}
          </button>
        </div>
      </div>

      {/* Body: Empty / In Progress / Actual Results */}
      {isComparing ? (
        <div className="flex items-center justify-center gap-3 px-5 py-10 text-sm text-sky-200">
          <Loader2 className="h-5 w-5 animate-spin text-sky-400" aria-hidden="true" />
          <span>
            <strong>Comparison in progress</strong> — running matched Fixed Timing and Adaptive Timing trials under{' '}
            {comparisonDensity.charAt(0).toUpperCase() + comparisonDensity.slice(1)} Traffic…
          </span>
        </div>
      ) : !comparisonResult ? (
        <div className="flex flex-col items-center justify-center gap-1 px-5 py-9 text-center">
          <p className="text-sm font-semibold text-slate-200">No results yet</p>
          <p className="max-w-lg text-xs text-slate-400">
            Select a traffic level (Low, Medium, or High) and click <strong className="text-slate-200">Run Comparison</strong> to simulate matched Fixed Timing and Adaptive Timing trials without disturbing the live 3D map.
          </p>
        </div>
      ) : (
        <div className="space-y-3 p-3.5 sm:p-4">
          {/* Result Summary Banner + Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2 text-xs">
            <p className="text-slate-200">
              <span className="mr-2 rounded border border-emerald-400/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                Measured Results
              </span>
              {comparisonResult.summary}
            </p>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-500" />
                Fixed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-gradient-to-r from-sky-400 to-emerald-400" />
                Adaptive
              </span>
              <span className="font-mono text-slate-500">
                {comparisonResult.durationSec}s · seed #{comparisonResult.seed} · {comparisonResult.completedAt}
              </span>
            </div>
          </div>

          {/* 4-Column Comparison Bar Charts */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {comparisonResult.metrics.map((metric) => (
              <MetricComparisonCard key={metric.id} metric={metric} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
