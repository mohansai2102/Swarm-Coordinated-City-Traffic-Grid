import { useEffect, useState } from 'react';
import {
  Clock,
  FlaskConical,
  Layers,
  LogOut,
  Maximize2,
  Minimize2,
  Network,
  User,
} from 'lucide-react';

/**
 * Top presentation header for the G02 traffic coordination dashboard.
 * Keeps sample-data labeling prominent and provides a fullscreen toggle
 * for large-screen presentations.
 */
export default function DashboardHeader({ meta, authUser, onLogout }) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleChange);
    return () => document.removeEventListener('fullscreenchange', handleChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen is blocked by browser or iframe policies
    }
  };

  return (
    <header className="shrink-0 rounded-2xl border border-slate-800/90 bg-[#0b111c]/95 px-4 py-3 shadow-lg shadow-black/25 backdrop-blur sm:px-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand & Corridor Identity */}
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/10 text-sky-300 shadow-inner shadow-sky-400/10">
            <Network className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 font-mono text-xs font-semibold tracking-wider text-sky-300">
                {meta.projectCode}
              </span>
              <h1 className="truncate text-lg font-semibold tracking-tight text-slate-50 sm:text-xl">
                {meta.title}
              </h1>
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-400 sm:text-sm">
              <span>{meta.subtitle}</span>
              <span className="hidden text-slate-600 sm:inline">•</span>
              <span className="text-slate-300/90">{meta.corridorName}</span>
            </p>
          </div>
        </div>

        {/* Status Badges & Presentation Control */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold tracking-wide text-amber-300"
            title="All displayed metrics and junction values are static sample data."
          >
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            {meta.dataBadge}
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-800/70 px-3 py-1 text-xs font-medium text-slate-200">
            <Layers className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            {meta.phaseTag}
          </span>

          <span className="hidden items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1 font-mono text-xs text-slate-400 xl:inline-flex">
            <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            {meta.snapshotLabel}
          </span>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-400/50 hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            aria-label={isFullscreen ? 'Exit fullscreen presentation' : 'Enter fullscreen presentation'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Exit</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Present</span>
              </>
            )}
          </button>

          {authUser && (
            <span
              className="hidden items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 font-mono text-xs text-emerald-200 md:inline-flex"
              title="Authenticated operator session"
            >
              <User className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              {authUser.userId} · {authUser.city}
            </span>
          )}

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:border-rose-400/70 hover:bg-rose-500/20 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              aria-label="Log out"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
