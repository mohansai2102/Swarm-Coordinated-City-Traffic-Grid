import { AlertTriangle } from 'lucide-react';

/**
 * Persistent caution banner displayed whenever agent communication fails,
 * an agent stops responding, or the MQTT broker disconnects.
 * Remains visible even when the Agent Data Transfer panel is hidden.
 */
export default function AgentCommCautionBanner({ health }) {
  if (!health || health.healthy) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/50 bg-rose-950/75 px-4 py-2.5 text-xs text-rose-100 shadow-lg shadow-black/30 sm:text-sm"
    >
      <div className="flex items-center gap-2.5">
        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
        <span className="font-semibold">
          Caution: Agent communication is not working. Contact traffic authorities.
        </span>
      </div>
      {(health.issueLabel || health.detail) && (
        <span className="font-mono text-[11px] text-rose-200/90">
          {health.issueLabel}
          {health.detail ? ` — ${health.detail}` : ''}
        </span>
      )}
    </div>
  );
}
