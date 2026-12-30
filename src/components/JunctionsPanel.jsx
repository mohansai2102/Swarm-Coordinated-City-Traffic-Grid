import { TrafficCone } from 'lucide-react';
import JunctionCard from './JunctionCard';

/**
 * Right-side panel containing the three monitored corridor junctions.
 * Displays live simulation count/queue/density/signal timers while keeping
 * card Wait and Flow explicitly marked as sample data.
 */
export default function JunctionsPanel({
  junctions,
  selectedJunctionId,
  onSelectJunction,
  liveTelemetry,
}) {
  const signalMode = liveTelemetry?.signalMode ?? 'adaptive';
  const isRunning = liveTelemetry?.isRunning ?? true;

  return (
    <aside
      aria-label="Corridor Junctions Panel"
      className="flex flex-1 flex-col rounded-2xl border border-slate-800/90 bg-[#0b111c] shadow-lg shadow-black/25"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-500/10 text-emerald-300">
            <TrafficCone className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-slate-100 sm:text-base">
              Junctions ({junctions.length})
            </h2>
            <p className="text-[11px] text-slate-400">
              {signalMode === 'adaptive' ? 'Adaptive Timing' : 'Fixed Timing'} ·{' '}
              {isRunning ? 'Live' : 'Paused'}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isRunning ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          Live simulation
        </span>
      </div>

      {/* Three Junction Cards */}
      <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
        {junctions.map((junction) => (
          <JunctionCard
            key={junction.id}
            junction={junction}
            liveMetrics={liveTelemetry?.detection?.byJunction?.[junction.id]}
            liveSignal={liveTelemetry?.signalStates?.[junction.id]}
            isSelected={junction.id === selectedJunctionId}
            onSelect={onSelectJunction}
          />
        ))}
      </div>
    </aside>
  );
}
