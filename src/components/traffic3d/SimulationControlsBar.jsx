import { Cpu, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { DENSITY_PRESETS } from '../../simulation/trafficSimulation';

const DENSITY_OPTIONS = [
  DENSITY_PRESETS.low,
  DENSITY_PRESETS.medium,
  DENSITY_PRESETS.high,
];

/**
 * Compact traffic simulation control strip rendered inside the central 3D panel.
 * Houses Start/Pause/Reset, Fixed vs Adaptive Timing toggle, and Density presets.
 */
export default function SimulationControlsBar({
  isRunning,
  density,
  signalMode,
  vehicleCount,
  onStart,
  onPause,
  onReset,
  onDensityChange,
  onSignalModeChange,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800/80 bg-[#090f1a]/95 px-4 py-2.5 sm:px-5">
      {/* Playback Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onStart}
          disabled={isRunning}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
            isRunning
              ? 'cursor-default border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
              : 'border-slate-700/80 bg-slate-800/80 text-slate-200 hover:border-emerald-400/50 hover:bg-emerald-500/15 hover:text-emerald-200'
          }`}
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          Start
        </button>

        <button
          type="button"
          onClick={onPause}
          disabled={!isRunning}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
            !isRunning
              ? 'cursor-default border-amber-400/50 bg-amber-500/20 text-amber-200'
              : 'border-slate-700/80 bg-slate-800/80 text-slate-200 hover:border-amber-400/50 hover:bg-amber-500/15 hover:text-amber-200'
          }`}
        >
          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          Pause
        </button>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-400/60 hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <RotateCcw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          Reset
        </button>

        <span className="ml-1 hidden items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900/80 px-2 py-1 font-mono text-[11px] text-slate-400 xl:inline-flex">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isRunning ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          {isRunning ? 'Running' : 'Paused'} · {vehicleCount} active
        </span>
      </div>

      {/* Signal Timing Mode Toggle + Density Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Signal Timing Mode"
          className="flex items-center rounded-lg border border-slate-700/80 bg-slate-950/70 p-0.5"
        >
          <button
            type="button"
            onClick={() => onSignalModeChange('fixed')}
            aria-pressed={signalMode === 'fixed'}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
              signalMode === 'fixed'
                ? 'bg-slate-700/90 text-slate-100 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Timer className="h-3 w-3" aria-hidden="true" />
            Fixed Timing
          </button>
          <button
            type="button"
            onClick={() => onSignalModeChange('adaptive')}
            aria-pressed={signalMode === 'adaptive'}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              signalMode === 'adaptive'
                ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="h-3 w-3" aria-hidden="true" />
            Adaptive Timing
          </button>
        </div>

        <div
          role="group"
          aria-label="Traffic Density Presets"
          className="flex flex-wrap items-center gap-1"
        >
          {DENSITY_OPTIONS.map((option) => {
            const active = density === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onDensityChange(option.id)}
                aria-pressed={active}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-sky-400/70 bg-sky-500/20 text-sky-100 shadow-sm shadow-sky-950/50'
                    : 'border-slate-700/70 bg-slate-900/70 text-slate-400 hover:border-slate-500 hover:text-slate-100'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
