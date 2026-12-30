import { useEffect, useState } from 'react';
import { ArrowRightLeft, Car, Clock3, Gauge, Layers } from 'lucide-react';

const SIGNAL_CONFIG = {
  green: {
    badgeClass: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
  },
  amber: {
    badgeClass: 'border-amber-400/35 bg-amber-500/15 text-amber-300',
  },
  red: {
    badgeClass: 'border-rose-400/35 bg-rose-500/15 text-rose-300',
  },
};

const DENSITY_BAR_COLOR = {
  Low: 'bg-emerald-400',
  Medium: 'bg-yellow-400',
  High: 'bg-rose-400',
};

const DENSITY_DOT_COLOR = {
  Low: 'bg-emerald-400',
  Medium: 'bg-yellow-400',
  High: 'bg-rose-400',
};

const APPROACH_KEYS = ['EB', 'WB', 'SB', 'NB'];

function TrafficLightDots({ state }) {
  return (
    <div
      className="flex flex-col gap-1 rounded-md border border-slate-700/80 bg-slate-950 p-1"
      aria-hidden="true"
    >
      <span
        className={`h-2 w-2 rounded-full ${
          state === 'red' ? 'bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.9)]' : 'bg-slate-800'
        }`}
      />
      <span
        className={`h-2 w-2 rounded-full ${
          state === 'amber' ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]' : 'bg-slate-800'
        }`}
      />
      <span
        className={`h-2 w-2 rounded-full ${
          state === 'green' ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]' : 'bg-slate-800'
        }`}
      />
    </div>
  );
}

/**
 * Single junction card showing live simulation vehicle count, queue length,
 * density level, real-time signal phase countdown, and adaptive decision reason.
 * Wait and Flow remain clearly labeled as sample data until Step 6 comparison.
 */
export default function JunctionCard({
  junction,
  liveMetrics,
  liveSignal,
  isSelected,
  onSelect,
}) {
  const approaches = liveSignal?.approaches;
  const signalColor = liveSignal
    ? liveSignal.controlMode === 'manual' && approaches
      ? Object.values(approaches).includes('green')
        ? 'green'
        : Object.values(approaches).includes('amber')
          ? 'amber'
          : 'red'
      : liveSignal.ew === 'green' || liveSignal.ns === 'green'
        ? 'green'
        : liveSignal.ew === 'amber' || liveSignal.ns === 'amber'
          ? 'amber'
          : 'red'
    : junction.signalState;
  const isRed = Boolean(liveSignal) && signalColor === 'red';
  const [redWaitSec, setRedWaitSec] = useState(0);

  // Track waiting time independently per junction: starts at 0s only when signal turns red,
  // increments once per second while red, and resets to 0s on green or yellow.
  useEffect(() => {
    if (!isRed) {
      setRedWaitSec(0);
      return undefined;
    }

    setRedWaitSec(0);
    const intervalId = window.setInterval(() => {
      setRedWaitSec((prev) => prev + 1);
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isRed]);

  const signalStyle = SIGNAL_CONFIG[signalColor] ?? SIGNAL_CONFIG.green;
  const phaseLabel = liveSignal?.phaseLabel ?? junction.phaseLabel;
  const remainingSec =
    typeof liveSignal?.remaining === 'number'
      ? Math.ceil(liveSignal.remaining)
      : junction.phaseRemainingSec;
  const modeLabel =
    liveSignal?.mode === 'adaptive'
      ? 'Adaptive'
      : liveSignal?.mode === 'fixed'
        ? 'Fixed'
        : junction.coordinationMode;

  const totalCount = liveMetrics ? liveMetrics.totalVehicles : 0;
  const totalQueue = liveMetrics ? liveMetrics.totalQueue : 0;
  const densityLevel = liveMetrics?.densityLevel ?? 'Low';
  const loadPercent = liveMetrics?.loadPercent ?? 0;
  const barColor = DENSITY_BAR_COLOR[densityLevel] ?? 'bg-sky-400';

  return (
    <button
      type="button"
      onClick={() => onSelect(junction.id)}
      aria-pressed={isSelected}
      className={`group flex w-full flex-col rounded-xl border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
        isSelected
          ? 'border-sky-400/75 bg-sky-500/[0.08] shadow-md shadow-sky-950/50'
          : 'border-slate-800/90 bg-[#101826]/90 hover:border-slate-600/90 hover:bg-[#131d2e]'
      }`}
    >
      {/* Top Row: ID, Name, Traffic Light Indicator */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-xs font-semibold text-sky-300">
              {junction.id}
            </span>
            <h3 className="truncate text-sm font-semibold text-slate-100">
              {junction.name}
            </h3>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">
            {junction.corridor}
          </p>
        </div>

        <TrafficLightDots state={signalColor} />
      </div>

      {/* Live Signal Phase Countdown & Mode */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${signalStyle.badgeClass}`}
        >
          <span>{phaseLabel}</span>
          <span className="font-mono tabular-nums opacity-90">· {remainingSec}s</span>
        </span>
        <span className="inline-flex items-center rounded-md border border-slate-700/80 bg-slate-900/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-300">
          {modeLabel}
        </span>
      </div>

      {/* Short Decision Reason */}
      {liveSignal?.decisionReason && (
        <p className="mt-1.5 truncate text-[11px] text-sky-200/85" title={liveSignal.decisionReason}>
          {liveSignal.decisionReason}
        </p>
      )}

      {/* Live Detected Metrics + Sample Wait/Flow */}
      <div className="mt-2.5 grid grid-cols-4 gap-1.5 border-t border-slate-800/80 pt-2">
        <div>
          <span className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-emerald-300/80">
            <Layers className="h-2.5 w-2.5" aria-hidden="true" />
            Count
          </span>
          <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-100">
            {totalCount}
          </p>
        </div>

        <div>
          <span className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-emerald-300/80">
            <Car className="h-2.5 w-2.5" aria-hidden="true" />
            Queue
          </span>
          <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-100">
            {totalQueue}
          </p>
        </div>

        <div>
          <span className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-emerald-300/80">
            <Clock3 className="h-2.5 w-2.5" aria-hidden="true" />
            Wait
          </span>
          <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-100">
            {redWaitSec}
            <span className="text-[10px] font-normal text-slate-500">s</span>
          </p>
        </div>

        <div>
          <span className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-amber-300/80">
            <ArrowRightLeft className="h-2.5 w-2.5" aria-hidden="true" />
            Flow*
          </span>
          <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums leading-5 text-slate-300">
            {junction.throughputVph.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Per-Approach Live Counts (EB / WB / SB / NB) */}
      <div className="mt-2 grid grid-cols-4 gap-1">
        {APPROACH_KEYS.map((key) => {
          const appr = liveMetrics?.approaches?.[key];
          const dot = DENSITY_DOT_COLOR[appr?.densityLevel ?? 'Low'];
          return (
            <div
              key={key}
              className="flex items-center justify-between rounded border border-slate-800/80 bg-slate-950/60 px-1.5 py-0.5 font-mono text-[10px]"
              title={`${key}: ${appr?.vehicleCount ?? 0} veh, ${appr?.queueLength ?? 0} queued (${appr?.densityLevel ?? 'Low'})`}
            >
              <span className="flex items-center gap-1 text-slate-400">
                <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                {key}
              </span>
              <span className="tabular-nums text-slate-200">
                {appr?.vehicleCount ?? 0}/{appr?.queueLength ?? 0}
              </span>
            </div>
          );
        })}
      </div>

      {/* Live Density Bar */}
      <div className="mt-2">
        <div className="mb-1 flex items-center justify-between text-[10px]">
          <span className="inline-flex items-center gap-1 text-slate-400">
            <Gauge className="h-3 w-3 text-slate-500" aria-hidden="true" />
            Density (Live) · <span className="text-amber-300/80">*Sample</span>
          </span>
          <span className="font-mono tabular-nums text-slate-200">
            {densityLevel} · {loadPercent}%
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
            style={{ width: `${loadPercent}%` }}
          />
        </div>
      </div>
    </button>
  );
}
