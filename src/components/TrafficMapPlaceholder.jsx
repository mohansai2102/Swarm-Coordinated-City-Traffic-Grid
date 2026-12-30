import { Box, Compass, Layers3, MapPin } from 'lucide-react';

const SIGNAL_STYLES = {
  green: {
    dot: 'bg-emerald-400',
    ring: 'stroke-emerald-400/70',
    text: 'text-emerald-300',
    label: 'Green',
  },
  amber: {
    dot: 'bg-amber-400',
    ring: 'stroke-amber-400/70',
    text: 'text-amber-300',
    label: 'Amber',
  },
  red: {
    dot: 'bg-rose-400',
    ring: 'stroke-rose-400/70',
    text: 'text-rose-300',
    label: 'Red',
  },
};

/**
 * Large central placeholder reserved for the future 3D traffic map.
 * Displays a flat, static layout schematic (no 3D engine or simulation)
 * so presenters can preview how the 3 junctions align across the corridor.
 */
export default function TrafficMapPlaceholder({
  junctions,
  selectedJunctionId,
  onSelectJunction,
  futureModules,
  layerSlots,
}) {
  return (
    <section
      aria-label="Future 3D Traffic Map Placeholder"
      className="flex min-h-[380px] flex-1 flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0b111c] shadow-lg shadow-black/25 lg:min-h-[430px]"
    >
      {/* Panel Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-500/10 text-sky-300">
            <Box className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-slate-100 sm:text-base">
              3D Traffic Map Viewport
            </h2>
            <p className="text-xs text-slate-400">
              Primary central canvas reserved for future corridor visualization
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-slate-300">
            Placeholder Only
          </span>
          <span className="inline-flex items-center rounded-md border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            Sample Layout
          </span>
        </div>
      </div>

      {/* Reserved Viewport Area */}
      <div className="map-blueprint-grid relative flex flex-1 flex-col justify-between overflow-hidden p-4 sm:p-6">
        {/* Corner Registration Marks */}
        <span className="pointer-events-none absolute top-3 left-3 h-4 w-4 border-t-2 border-l-2 border-sky-400/40" />
        <span className="pointer-events-none absolute top-3 right-3 h-4 w-4 border-t-2 border-r-2 border-sky-400/40" />
        <span className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b-2 border-l-2 border-sky-400/40" />
        <span className="pointer-events-none absolute right-3 bottom-3 h-4 w-4 border-r-2 border-b-2 border-sky-400/40" />

        {/* Subtle Static Top Metadata Row */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-700/70 bg-[#0b111c]/85 px-3 py-1.5 text-slate-300 backdrop-blur">
            <Compass className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span className="font-mono">Sector G02 · Flat Schematic Preview</span>
          </div>
          <div className="inline-flex items-center gap-3 rounded-lg border border-slate-800/90 bg-[#0b111c]/85 px-3 py-1.5 text-slate-400 backdrop-blur">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Green
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              Amber
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-400" />
              Red
            </span>
          </div>
        </div>

        {/* Static 2D Corridor Schematic Background (SVG, no 3D or simulation) */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-80"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Secondary cross-streets */}
          <line x1="24" y1="10" x2="24" y2="90" stroke="rgba(51,65,85,0.55)" strokeWidth="0.6" />
          <line x1="50" y1="10" x2="50" y2="90" stroke="rgba(51,65,85,0.55)" strokeWidth="0.6" />
          <line x1="76" y1="10" x2="76" y2="90" stroke="rgba(51,65,85,0.55)" strokeWidth="0.6" />

          {/* Main arterial road */}
          <path
            d="M 4 64 L 24 58 L 50 42 L 76 56 L 96 52"
            fill="none"
            stroke="rgba(30,41,59,0.9)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Dashed coordination link overlay */}
          <path
            d="M 24 58 L 50 42 L 76 56"
            fill="none"
            stroke="rgba(56,189,248,0.5)"
            strokeWidth="0.45"
            strokeDasharray="1.8 1.4"
          />
        </svg>

        {/* Interactive Static Node Pins (synced with right-side panel selection) */}
        <div className="relative z-10 my-4 flex flex-1 flex-col items-center justify-center gap-6">
          {/* Center Placeholder Notice Card */}
          <div className="w-full max-w-xl rounded-2xl border border-slate-700/80 bg-[#0b111c]/88 p-5 text-center shadow-2xl shadow-black/50 backdrop-blur-md sm:p-7">
            <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/10 text-sky-300">
              <Layers3 className="h-6 w-6" aria-hidden="true" />
            </div>

            <h3 className="text-lg font-semibold tracking-tight text-slate-50 sm:text-xl">
              Future 3D Traffic Map
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-400 sm:text-sm">
              Reserved space for the interactive 3D city corridor scene, signal visualization, and vehicle flow overlay. Select a junction below or in the right panel to highlight its slot.
            </p>

            {/* Scope Status Pills */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {futureModules.map((mod) => (
                <span
                  key={mod.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-300"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                  {mod.label}
                  <span className="text-slate-500">· {mod.status}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Static Junction Marker Strip inside schematic */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {junctions.map((junction) => {
              const style = SIGNAL_STYLES[junction.signalState] ?? SIGNAL_STYLES.green;
              const isSelected = junction.id === selectedJunctionId;
              return (
                <button
                  key={junction.id}
                  type="button"
                  onClick={() => onSelectJunction(junction.id)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    isSelected
                      ? 'border-sky-400/80 bg-sky-500/20 text-white shadow-md shadow-sky-900/40'
                      : 'border-slate-700/80 bg-[#0b111c]/85 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  <MapPin
                    className={`h-3.5 w-3.5 ${isSelected ? 'text-sky-300' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[11px] font-semibold text-sky-300">
                    {junction.id}
                  </span>
                  <span>{junction.name}</span>
                  <span
                    className={`h-2 w-2 rounded-full ${style.dot}`}
                    title={`Sample signal state: ${style.label}`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Reserved Layer Slots Bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-3 text-[11px] text-slate-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-medium uppercase tracking-wider text-slate-500">
              Reserved Layers:
            </span>
            {layerSlots.map((slot) => (
              <span key={slot} className="inline-flex items-center gap-1.5 text-slate-300/90">
                <span className="h-1 w-1 rounded-full bg-sky-400/70" />
                {slot}
              </span>
            ))}
          </div>
          <span className="font-mono text-slate-500">No 3D Engine Attached</span>
        </div>
      </div>
    </section>
  );
}
