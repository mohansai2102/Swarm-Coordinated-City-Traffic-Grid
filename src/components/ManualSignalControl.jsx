import { useState } from 'react';
import { AlertTriangle, Hand, RotateCw, ShieldCheck } from 'lucide-react';
import { JUNCTIONS_3D } from './traffic3d/sceneConfig';
import { MANUAL_SIGNAL_CONFIG } from '../simulation/trafficSimulation';

const LIGHT_BADGE = {
  green: {
    dot: 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]',
    pill: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
    label: 'GREEN',
  },
  amber: {
    dot: 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]',
    pill: 'border-amber-400/35 bg-amber-500/15 text-amber-300',
    label: 'YELLOW',
  },
  red: {
    dot: 'bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.9)]',
    pill: 'border-rose-400/35 bg-rose-500/15 text-rose-300',
    label: 'RED',
  },
};

const APPROACH_ROWS = [
  { key: 'EB', label: 'Eastbound', axis: 'ew' },
  { key: 'WB', label: 'Westbound', axis: 'ew' },
  { key: 'SB', label: 'Southbound', axis: 'ns' },
  { key: 'NB', label: 'Northbound', axis: 'ns' },
];

/**
 * Step 8: Per-junction & individual signal manual control panel.
 * Reads the exact same live signalState used by the 3D lights and simulation.
 * Note: G02 contains 3 junctions (J-01/J1, J-02/J2, J-03/J3), each with 4 signals (EB, WB, SB, NB).
 */
export default function ManualSignalControl({
  selectedJunctionId,
  onSelectJunction,
  signalStates,
  onSetControlMode,
  onSetIndividualSignal,
  onRequestPhase,
  onReturnToAuto,
}) {
  const [selectedSignalKey, setSelectedSignalKey] = useState('EB');

  const activeId =
    JUNCTIONS_3D.find((j) => j.id === selectedJunctionId)?.id ?? JUNCTIONS_3D[0].id;
  const activeJunction = JUNCTIONS_3D.find((j) => j.id === activeId);
  const sig = signalStates?.[activeId];

  const controlMode = sig?.controlMode ?? 'auto';
  const isManual = controlMode === 'manual';
  const returnPending = Boolean(sig?.returnToAutoPending);
  const requestedAxis = sig?.manualRequestedAxis ?? null;
  const remainingSec =
    typeof sig?.remaining === 'number' ? Math.max(0, Math.ceil(sig.remaining)) : 0;

  const approaches = sig?.approaches ?? {
    EB: sig?.ew ?? 'red',
    WB: sig?.ew ?? 'red',
    SB: sig?.ns ?? 'red',
    NB: sig?.ns ?? 'red',
  };
  const manualSignals = sig?.manualSignals ?? {};
  const hasIndividualLock = Object.values(manualSignals).some((v) => v !== null);

  const activeColor = approaches[selectedSignalKey] ?? 'red';
  const activeColorStyle = LIGHT_BADGE[activeColor] ?? LIGHT_BADGE.red;
  const activeApproachMeta = APPROACH_ROWS.find((r) => r.key === selectedSignalKey);

  // Warn only if user manually turned both conflicting axes green at the same time
  const hasManualConflict =
    (approaches.EB === 'green' || approaches.WB === 'green') &&
    (approaches.SB === 'green' || approaches.NB === 'green');

  return (
    <div
      aria-label="Manual Signal Control Panel"
      className="border-t border-slate-800/80 bg-[#080d17]/95 px-4 py-3 sm:px-5"
    >
      {/* Header Row: Title, Junction Selector, Auto/Manual Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <Hand className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>Signal Control</span>
          </div>

          <div
            role="group"
            aria-label="Select junction for manual signal control"
            className="flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-950/70 p-0.5"
          >
            {JUNCTIONS_3D.map((j) => {
              const selected = j.id === activeId;
              const jSig = signalStates?.[j.id];
              const jManual = jSig?.controlMode === 'manual';
              return (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => onSelectJunction?.(j.id)}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    selected
                      ? 'bg-sky-500/25 text-sky-100 ring-1 ring-sky-400/50'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <span>{j.label}</span>
                  <span className="text-[10px] opacity-70">{j.id}</span>
                  {jManual && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-amber-400"
                      title={`${j.label} is in Manual mode`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <span className="hidden text-[11px] text-slate-500 xl:inline">
            (3 junctions · 12 signals)
          </span>
        </div>

        {/* Automatic / Manual Mode Toggle + Return to Automatic */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={`Control mode for ${activeJunction?.label}`}
            className="flex items-center rounded-lg border border-slate-700/80 bg-slate-950/70 p-0.5"
          >
            <button
              type="button"
              onClick={() => onSetControlMode(activeId, 'auto')}
              aria-pressed={!isManual && !returnPending}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                !isManual
                  ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/45'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Automatic
            </button>
            <button
              type="button"
              onClick={() => onSetControlMode(activeId, 'manual')}
              aria-pressed={isManual && !returnPending}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                isManual && !returnPending
                  ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/45'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Manual
            </button>
          </div>

          {isManual && (
            <button
              type="button"
              disabled={returnPending}
              onClick={() => onReturnToAuto(activeId)}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-200 transition hover:bg-emerald-500/25 disabled:cursor-wait disabled:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <RotateCw className="h-3 w-3" aria-hidden="true" />
              {returnPending ? 'Returning safely…' : 'Return to Automatic'}
            </button>
          )}
        </div>
      </div>

      {/* Clickable Individual Signal Selector (EB, WB, SB, NB) */}
      <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {APPROACH_ROWS.map((row) => {
          const color = approaches[row.key] ?? 'red';
          const style = LIGHT_BADGE[color] ?? LIGHT_BADGE.red;
          const isSelectedSignal = selectedSignalKey === row.key;
          const isLocked = manualSignals[row.key] !== null && manualSignals[row.key] !== undefined;

          return (
            <button
              key={row.key}
              type="button"
              onClick={() => setSelectedSignalKey(row.key)}
              aria-pressed={isSelectedSignal}
              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                isSelectedSignal
                  ? 'border-sky-400/80 bg-sky-500/15 text-white ring-1 ring-sky-400/40'
                  : 'border-slate-800/90 bg-slate-900/75 text-slate-300 hover:border-slate-600'
              }`}
            >
              <span className="flex flex-col leading-tight">
                <span className="font-mono font-semibold">{row.key}</span>
                <span className="text-[10px] text-slate-400">{row.label}</span>
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${style.pill}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                {isLocked ? style.label : `${style.label} · ${remainingSec}s`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Signal Status + RED / YELLOW / GREEN Direct Controls (Manual mode only) */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="text-slate-400">Selected:</span>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono font-semibold text-sky-300">
            {activeJunction?.label} ({activeId})
          </span>
          <span className="text-slate-500">·</span>
          <span className="font-semibold text-slate-100">
            {activeApproachMeta?.label} ({selectedSignalKey})
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${activeColorStyle.pill}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${activeColorStyle.dot}`} />
            {activeColorStyle.label}
          </span>
        </div>

        {isManual && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSetIndividualSignal(activeId, selectedSignalKey, 'red')}
              className={`rounded-md border px-3 py-1 font-mono text-[11px] font-bold tracking-wide transition focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
                manualSignals[selectedSignalKey] === 'red'
                  ? 'border-rose-400 bg-rose-500/35 text-rose-100 ring-1 ring-rose-400/70'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25'
              }`}
            >
              RED
            </button>

            <button
              type="button"
              onClick={() => onSetIndividualSignal(activeId, selectedSignalKey, 'amber')}
              className={`rounded-md border px-3 py-1 font-mono text-[11px] font-bold tracking-wide transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                manualSignals[selectedSignalKey] === 'amber'
                  ? 'border-amber-400 bg-amber-500/35 text-amber-100 ring-1 ring-amber-400/70'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/25'
              }`}
            >
              YELLOW
            </button>

            <button
              type="button"
              onClick={() => onSetIndividualSignal(activeId, selectedSignalKey, 'green')}
              className={`rounded-md border px-3 py-1 font-mono text-[11px] font-bold tracking-wide transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                manualSignals[selectedSignalKey] === 'green'
                  ? 'border-emerald-400 bg-emerald-500/35 text-emerald-100 ring-1 ring-emerald-400/70'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/25'
              }`}
            >
              GREEN
            </button>

            {!hasIndividualLock && (
              <>
                <span className="mx-0.5 text-slate-700">|</span>
                <button
                  type="button"
                  disabled={returnPending || sig?.ew === 'green'}
                  onClick={() => onRequestPhase(activeId, 'ew')}
                  className="rounded-md border border-slate-700/80 bg-slate-800/80 px-2 py-1 text-[10px] font-medium text-slate-200 transition hover:border-emerald-400/60 disabled:opacity-45"
                >
                  {requestedAxis === 'ew' ? 'E–W Queued…' : 'Safe E–W'}
                </button>
                <button
                  type="button"
                  disabled={returnPending || sig?.ns === 'green'}
                  onClick={() => onRequestPhase(activeId, 'ns')}
                  className="rounded-md border border-slate-700/80 bg-slate-800/80 px-2 py-1 text-[10px] font-medium text-slate-200 transition hover:border-emerald-400/60 disabled:opacity-45"
                >
                  {requestedAxis === 'ns' ? 'N–S Queued…' : 'Safe N–S'}
                </button>
              </>
            )}

            <span
              className="hidden items-center gap-1 rounded-md border border-slate-800 bg-slate-900/70 px-2 py-1 text-[10px] text-slate-400 xl:inline-flex"
              title="Manual color locks stay active until changed or returned to Automatic."
            >
              <ShieldCheck className="h-3 w-3 text-emerald-400" aria-hidden="true" />
              Max {MANUAL_SIGNAL_CONFIG.maxGreenSec}s (phase)
            </span>
          </div>
        )}
      </div>

      {/* Warning banner if user manually set conflicting directions to GREEN */}
      {hasManualConflict && (
        <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-200">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Conflicting directions are both set to GREEN manually. Set one to RED or click Return to Automatic.
        </p>
      )}

      {/* Concise live phase/decision status */}
      {sig?.decisionReason && !hasManualConflict && (
        <p className="mt-1.5 text-[11px] text-slate-400">
          <span className="font-mono text-sky-300">{activeJunction?.label}</span>:{' '}
          {sig.decisionReason}
        </p>
      )}
    </div>
  );
}
