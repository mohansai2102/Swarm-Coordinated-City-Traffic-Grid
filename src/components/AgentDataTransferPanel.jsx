import { ArrowRight, CheckCircle2, MessageSquare, Radio, Trash2, XCircle } from 'lucide-react';

const DIRECTION_LABELS = {
  EB: 'Eastbound',
  WB: 'Westbound',
  SB: 'Southbound',
  NB: 'Northbound',
  'E–W': 'E–W Phase Request',
  'N–S': 'N–S Phase Request',
};

const COLOR_BADGE = {
  RED: 'border-rose-400/45 bg-rose-500/15 text-rose-300',
  YELLOW: 'border-amber-400/45 bg-amber-500/15 text-amber-300',
  GREEN: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300',
};

/**
 * Toggleable live Agent Data Transfer panel showing chronological, real runtime
 * messages routed through the local simulated MQTT broker across J1, J2, and J3.
 */
export default function AgentDataTransferPanel({ snapshot, onClear }) {
  const messages = snapshot?.messages ?? [];
  const brokerConnected = snapshot?.brokerConnected ?? true;
  const isManualMode = snapshot?.brokerMode === 'manual';

  return (
    <section
      aria-label="Agent Communication"
      className="shrink-0 overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0b111c] shadow-lg shadow-black/25"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-500/10 text-sky-300">
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-slate-100">
              Agent Communication
            </h2>
            <p className="text-[11px] text-slate-400">
              {isManualMode
                ? 'Manual mode active — showing manual signal updates only'
                : 'Real-time runtime data shared between Junction 1, Junction 2, and Junction 3'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isManualMode && (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200">
              Manual Mode
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
            Simulated MQTT
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
              brokerConnected
                ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-400/40 bg-rose-500/15 text-rose-300'
            }`}
          >
            <Radio className="h-3 w-3" aria-hidden="true" />
            {brokerConnected ? 'Broker Connected' : 'Broker Disconnected'}
          </span>
          {onClear && messages.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/80 px-2 py-0.5 text-[10px] font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Body: Empty state or chronological live messages */}
      {messages.length === 0 ? (
        <div className="px-5 py-6 text-center text-xs text-slate-400">
          {isManualMode ? 'No manual signal changes yet.' : 'No agent messages yet.'}
        </div>
      ) : (
        <div className="max-h-64 space-y-1.5 overflow-y-auto px-4 py-3 font-mono text-[11px] sm:px-5">
          {messages.map((msg) => {
            if (msg.kind === 'manual') {
              const ok = msg.status === 'RECEIVED';
              const allReceived = msg.receivers.every((r) => r.status === 'RECEIVED');
              const dirName = DIRECTION_LABELS[msg.directionKey] ?? msg.directionKey;
              const badgeCls = COLOR_BADGE[msg.newColor] ?? COLOR_BADGE.RED;

              return (
                <div
                  key={msg.id}
                  className="flex flex-col gap-1 rounded-lg border border-amber-400/35 bg-amber-950/20 px-3 py-1.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="mr-1 text-slate-500">[{msg.timestamp}]</span>
                      <span className="mr-1 rounded border border-slate-700 bg-slate-900 px-1 py-0 text-[10px] text-slate-300">
                        MSG #{msg.id}
                      </span>
                      <span className="font-semibold text-amber-200">{msg.senderLabel}</span>
                      <ArrowRight className="h-3 w-3 text-slate-500" aria-hidden="true" />
                      <span className="text-amber-300/90">Simulated MQTT</span>
                      <ArrowRight className="h-3 w-3 text-slate-500" aria-hidden="true" />
                      <span className="text-sky-200">
                        {msg.receivers.map((r) => r.label).join(', ')}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-300">
                      <span>
                        Manual {msg.changeKind === 'phase' ? 'phase request' : 'signal'}:{' '}
                        <strong>{msg.directionKey}</strong> ({dirName})
                      </span>
                      <ArrowRight className="h-2.5 w-2.5 text-slate-500" aria-hidden="true" />
                      <span
                        className={`inline-flex items-center rounded border px-1.5 py-0 font-semibold ${badgeCls}`}
                      >
                        {msg.newColor}
                      </span>
                      <span className="text-slate-400">· No auto-change on receiver</span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                      ok
                        ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                        : 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {ok ? (
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-3 w-3" aria-hidden="true" />
                    )}
                    {allReceived ? 'CONFIRMED' : msg.status}
                  </span>
                </div>
              );
            }

            if (msg.kind === 'decision') {
              return (
                <div
                  key={msg.id}
                  className="flex flex-col gap-0.5 rounded-lg border border-sky-500/25 bg-sky-950/25 px-3 py-1.5 text-slate-200 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <span className="mr-2 text-slate-500">[{msg.timestamp}]</span>
                    <span className="font-semibold text-sky-300">{msg.agentLabel}</span>
                    <span className="mx-1.5 text-slate-500">• Decision:</span>
                    <span className="font-semibold text-emerald-300">{msg.decision}</span>
                    <span className="ml-2 text-slate-300">— {msg.reason}</span>
                    <span className="ml-2 text-[10px] text-slate-400">
                      (used: {msg.usedInfoFrom})
                    </span>
                  </div>
                  <span className="shrink-0 text-[10px] font-semibold text-emerald-300">
                    {msg.status}
                  </span>
                </div>
              );
            }

            const p = msg.payload;
            const ok = msg.status === 'RECEIVED';

            return (
              <div
                key={msg.id}
                className="flex flex-col gap-1 rounded-lg border border-slate-800/80 bg-slate-900/65 px-3 py-1.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="mr-1 text-slate-500">[{msg.timestamp}]</span>
                    <span className="font-semibold text-slate-100">{msg.senderLabel}</span>
                    <ArrowRight className="h-3 w-3 text-slate-500" aria-hidden="true" />
                    <span className="text-amber-300/90">Simulated MQTT</span>
                    <ArrowRight className="h-3 w-3 text-slate-500" aria-hidden="true" />
                    <span className="text-sky-200">
                      {msg.receivers.map((r) => r.label).join(', ')}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-300">
                    {p.junctionName} · Count: <strong>{p.vehicleCount}</strong> · Queue:{' '}
                    <strong>{p.queueLength}</strong> · Condition:{' '}
                    <strong>{p.roadCondition}</strong> · Signal: <strong>{p.signalColor}</strong>{' '}
                    · Wait: avg <strong>{p.avgWaitSec}s</strong> / max <strong>{p.maxWaitSec}s</strong>
                  </p>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                    ok
                      ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                      : 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {ok ? (
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-3 w-3" aria-hidden="true" />
                  )}
                  {msg.receivers.every((r) => r.status === 'RECEIVED')
                    ? 'RECEIVED'
                    : msg.status}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
