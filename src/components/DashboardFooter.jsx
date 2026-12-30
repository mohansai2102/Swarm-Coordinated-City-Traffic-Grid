import { Info } from 'lucide-react';

/**
 * Compact disclaimer footer reflecting the active G02 prototype scope.
 */
export default function DashboardFooter() {
  return (
    <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
      <p className="inline-flex items-center gap-1.5">
        <Info className="h-3.5 w-3.5 shrink-0 text-emerald-400/80" aria-hidden="true" />
        <span>
          G02 Live 3D Simulation — count, queue, density, signal timers, adaptive & manual controls run locally in real time. Card Wait*/Flow* remain <strong className="font-medium text-amber-300/90">sample data</strong>; no backend or camera feed connected.
        </span>
      </p>
      <span className="font-mono text-slate-600">G02 · 3-Junction Corridor</span>
    </footer>
  );
}
