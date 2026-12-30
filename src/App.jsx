import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import DashboardHeader from './components/DashboardHeader';
import LoginPage from './components/LoginPage';
import TrafficScene3D from './components/traffic3d/TrafficScene3D';
import JunctionsPanel from './components/JunctionsPanel';
import AgentCommCautionBanner from './components/AgentCommCautionBanner';
import AgentDataTransferPanel from './components/AgentDataTransferPanel';
import DashboardFooter from './components/DashboardFooter';
import { DASHBOARD_META, SAMPLE_JUNCTIONS } from './data/sampleTrafficData';

/**
 * G02 Swarm-Coordinated City Traffic Grid — Dashboard.
 * Adds only the Agent Data Transfer visibility toggle, live simulated-MQTT
 * conversation panel, and persistent caution banner for communication failures.
 */
export default function App() {
  const [authUser, setAuthUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [selectedJunctionId, setSelectedJunctionId] = useState(
    SAMPLE_JUNCTIONS[0].id,
  );
  const [liveTelemetry, setLiveTelemetry] = useState(null);
  const [showAgentPanel, setShowAgentPanel] = useState(false);
  const clearMessagesRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json();
        return data.user ?? null;
      })
      .then((user) => {
        if (active) setAuthUser(user);
      })
      .catch(() => {
        if (active) setAuthUser(null);
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
    } finally {
      setAuthUser(null);
      setLiveTelemetry(null);
      setShowAgentPanel(false);
    }
  }, []);

  const handleTelemetryUpdate = useCallback((snapshot) => {
    setLiveTelemetry(snapshot);
  }, []);

  const commSnapshot = liveTelemetry?.commSnapshot ?? null;

  if (authChecking) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#060a12] text-xs font-mono text-slate-400">
        Verifying session…
      </div>
    );
  }

  if (!authUser) {
    return <LoginPage onLoginSuccess={setAuthUser} />;
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1920px] flex-col gap-3.5 p-3 sm:p-4 lg:p-5">
      <DashboardHeader meta={DASHBOARD_META} authUser={authUser} onLogout={handleLogout} />

      {/* Persistent caution banner — stays visible even when Agent Data Transfer panel is hidden */}
      <AgentCommCautionBanner health={commSnapshot?.health} />

      <main className="grid min-h-0 flex-1 grid-cols-1 gap-3.5 lg:grid-cols-12">
        <div className="flex min-h-0 flex-col lg:col-span-8 xl:col-span-9">
          <TrafficScene3D
            selectedJunctionId={selectedJunctionId}
            onSelectJunction={setSelectedJunctionId}
            onTelemetryUpdate={handleTelemetryUpdate}
            clearMessagesRef={clearMessagesRef}
          />
        </div>

        <div className="flex min-h-0 flex-col lg:col-span-4 xl:col-span-3">
          <JunctionsPanel
            junctions={SAMPLE_JUNCTIONS}
            selectedJunctionId={selectedJunctionId}
            onSelectJunction={setSelectedJunctionId}
            liveTelemetry={liveTelemetry}
          />
        </div>
      </main>

      {/* Agent Data Transfer visibility toggle (communication keeps running when hidden) */}
      <div className="flex shrink-0 items-center justify-end">
        <button
          type="button"
          onClick={() => setShowAgentPanel((open) => !open)}
          aria-pressed={showAgentPanel}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
            showAgentPanel
              ? 'border-sky-400/70 bg-sky-500/20 text-sky-100 ring-1 ring-sky-400/40'
              : 'border-slate-700/80 bg-[#0b111c] text-slate-200 hover:border-sky-400/50 hover:text-white'
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          Agent Data Transfer
        </button>
      </div>

      {/* Toggleable panel — stays open until clicked again */}
      {showAgentPanel && (
        <AgentDataTransferPanel
          snapshot={commSnapshot}
          onClear={() => clearMessagesRef.current?.()}
        />
      )}

      <DashboardFooter />
    </div>
  );
}
