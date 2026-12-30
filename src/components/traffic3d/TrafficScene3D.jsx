import { Component, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Box, Move3d, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { DEFAULT_CAMERA, JUNCTIONS_3D, PALETTE } from './sceneConfig';
import RoadNetwork from './RoadNetwork';
import TrafficLights from './TrafficLights';
import SurroundingBuildings from './SurroundingBuildings';
import StreetProps from './StreetProps';
import Pedestrians from './Pedestrians';
import SimulatedVehicles from './SimulatedVehicles';
import JunctionLabels from './JunctionLabels';
import SimulationControlsBar from './SimulationControlsBar';
import ManualSignalControl from '../ManualSignalControl';
import {
  createSimulationState,
  getSignalSnapshot,
  getVehicleWorldPose,
  requestManualPhase,
  resetSimulation,
  returnJunctionToAuto,
  setDensity as applyDensity,
  setIndividualSignalColor,
  setJunctionControlMode,
  setSignalMode as applySignalMode,
  stepSimulation,
} from '../../simulation/trafficSimulation';
import { detectTrafficDensity } from '../../simulation/trafficDensityDetector';
import { createSimulatedMqttBroker } from '../../simulation/simulatedMqttBroker';

const DEFAULT_POS_VEC = new THREE.Vector3(...DEFAULT_CAMERA.position);
const DEFAULT_TARGET_VEC = new THREE.Vector3(...DEFAULT_CAMERA.target);

function snapshotVehicleMeta(state) {
  return state.vehicles.map((v) => {
    const pose = getVehicleWorldPose(v);
    return {
      id: v.id,
      type: v.type,
      color: v.color,
      x: pose.x,
      z: pose.z,
      rotationY: pose.rotationY,
    };
  });
}

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center p-6 text-center text-sm text-slate-400">
          <div>
            <p className="font-semibold text-slate-200">WebGL 3D view unavailable</p>
            <p className="mt-1 text-xs text-slate-400">
              Enable hardware acceleration or use a WebGL-capable browser to view the corridor scene.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Advances the single simulation state ref each frame.
 * Throttles React telemetry/detection updates (~4 Hz) while running,
 * freezes metrics completely when paused, and refreshes immediately on reset/mode change.
 */
function SimulationDriver({
  simRef,
  isRunning,
  onTopologyChange,
  onTelemetryTick,
}) {
  const lastTopologyRef = useRef(0);
  const telemetryAccumRef = useRef(0);
  const lastSignalVersionRef = useRef(0);

  useFrame((_, delta) => {
    const state = simRef.current;
    if (!state) return;

    if (isRunning) {
      stepSimulation(state, delta);
      telemetryAccumRef.current += delta;
    }

    if (state.topologyVersion !== lastTopologyRef.current) {
      lastTopologyRef.current = state.topologyVersion;
      onTopologyChange(snapshotVehicleMeta(state));
    }

    const signalChanged = state.signalVersion !== lastSignalVersionRef.current;
    if (isRunning && (telemetryAccumRef.current >= 0.25 || signalChanged)) {
      telemetryAccumRef.current = 0;
      lastSignalVersionRef.current = state.signalVersion;
      onTelemetryTick(detectTrafficDensity(state), getSignalSnapshot(state));
    }
  });

  return null;
}

function CameraRig({ resetTrigger }) {
  const controlsRef = useRef(null);
  const { camera } = useThree();
  const isResettingRef = useRef(false);

  useEffect(() => {
    if (resetTrigger > 0) {
      isResettingRef.current = true;
    }
  }, [resetTrigger]);

  useFrame((_, delta) => {
    if (!isResettingRef.current || !controlsRef.current) return;

    const factor = 1 - Math.exp(-6 * Math.min(delta, 0.05));
    camera.position.lerp(DEFAULT_POS_VEC, factor);
    controlsRef.current.target.lerp(DEFAULT_TARGET_VEC, factor);
    controlsRef.current.update();

    const posDone = camera.position.distanceTo(DEFAULT_POS_VEC) < 0.08;
    const tgtDone = controlsRef.current.target.distanceTo(DEFAULT_TARGET_VEC) < 0.05;
    if (posDone && tgtDone) {
      camera.position.copy(DEFAULT_POS_VEC);
      controlsRef.current.target.copy(DEFAULT_TARGET_VEC);
      controlsRef.current.update();
      isResettingRef.current = false;
    }
  });

  const cancelReset = useCallback(() => {
    isResettingRef.current = false;
  }, []);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      enableRotate
      enableZoom
      enablePan
      target={DEFAULT_CAMERA.target}
      minDistance={14}
      maxDistance={135}
      maxPolarAngle={Math.PI / 2 - 0.08}
      minPolarAngle={0.18}
      onStart={cancelReset}
    />
  );
}

/**
 * Interactive 3D Indian-road traffic corridor scene with Step 3 vehicle simulation,
 * Step 4 live congestion overlay/detection, and Step 5 Fixed vs Adaptive coordination.
 */
export default function TrafficScene3D({
  selectedJunctionId,
  onSelectJunction,
  onTelemetryUpdate,
  clearMessagesRef,
}) {
  const [resetCount, setResetCount] = useState(0);
  const [isRunning, setIsRunning] = useState(true);
  const [density, setDensity] = useState('medium');
  const [signalMode, setSignalMode] = useState('adaptive');

  const simRef = useRef(null);
  if (!simRef.current) {
    simRef.current = createSimulationState('medium', { signalMode: 'adaptive' });
  }

  const brokerRef = useRef(null);
  if (!brokerRef.current) {
    brokerRef.current = createSimulatedMqttBroker();
  }

  const [vehiclesMeta, setVehiclesMeta] = useState(() =>
    snapshotVehicleMeta(simRef.current),
  );
  const [signalStates, setSignalStates] = useState(() =>
    getSignalSnapshot(simRef.current),
  );
  const [detection, setDetection] = useState(() =>
    detectTrafficDensity(simRef.current),
  );
  const [commSnapshot, setCommSnapshot] = useState(() =>
    brokerRef.current.getSnapshot(),
  );

  // Push initial & live snapshot (including continuous broker log & health) to parent dashboard
  useEffect(() => {
    onTelemetryUpdate?.({
      detection,
      signalStates,
      isRunning,
      signalMode,
      density,
      commSnapshot,
    });
  }, [detection, signalStates, isRunning, signalMode, density, commSnapshot, onTelemetryUpdate]);

  useEffect(() => {
    if (!clearMessagesRef) return;
    clearMessagesRef.current = () => {
      if (!brokerRef.current) return;
      brokerRef.current.clearMessages();
      setCommSnapshot(brokerRef.current.getSnapshot());
    };
    return () => {
      clearMessagesRef.current = null;
    };
  }, [clearMessagesRef]);

  const handleTelemetryTick = useCallback(
    (nextDetection, nextSignals) => {
      setDetection(nextDetection);
      setSignalStates(nextSignals);
      if (brokerRef.current) {
        if (brokerRef.current.getSnapshot().brokerMode === 'auto') {
          brokerRef.current.ingestRuntimeSnapshot(nextDetection, nextSignals, true);
        }
        setCommSnapshot(brokerRef.current.getSnapshot());
      }
    },
    [],
  );

  const handleResetView = () => {
    setResetCount((count) => count + 1);
  };

  const handleStart = () => setIsRunning(true);
  const handlePause = () => setIsRunning(false);

  const handleResetSimulation = () => {
    const fresh = resetSimulation(density, { signalMode });
    simRef.current = fresh;
    brokerRef.current?.reset();
    const freshVehicles = snapshotVehicleMeta(fresh);
    const freshSignals = getSignalSnapshot(fresh);
    const freshDetection = detectTrafficDensity(fresh);
    setVehiclesMeta(freshVehicles);
    setSignalStates(freshSignals);
    setDetection(freshDetection);
    if (brokerRef.current) {
      setCommSnapshot(brokerRef.current.getSnapshot());
    }
  };

  const handleDensityChange = (nextDensity) => {
    setDensity(nextDensity);
    if (simRef.current) {
      applyDensity(simRef.current, nextDensity);
    }
  };

  const handleSignalModeChange = (nextMode) => {
    setSignalMode(nextMode);
    if (simRef.current) {
      applySignalMode(simRef.current, nextMode);
      setSignalStates(getSignalSnapshot(simRef.current));
      setDetection(detectTrafficDensity(simRef.current));
    }
  };

  const handleSetControlMode = (junctionId, mode) => {
    if (!simRef.current) return;
    const targetMode = mode === 'manual' ? 'manual' : 'auto';
    setJunctionControlMode(simRef.current, junctionId, targetMode);
    const nextDetection = detectTrafficDensity(simRef.current);
    const nextSignals = getSignalSnapshot(simRef.current);

    if (brokerRef.current) {
      brokerRef.current.setMode(targetMode);
      if (targetMode === 'auto') {
        brokerRef.current.ingestRuntimeSnapshot(nextDetection, nextSignals, isRunning);
      }
      setCommSnapshot(brokerRef.current.getSnapshot());
    }

    setDetection(nextDetection);
    setSignalStates(nextSignals);
  };

  const handleSetIndividualSignal = (junctionId, directionKey, color) => {
    if (!simRef.current) return;
    setIndividualSignalColor(simRef.current, junctionId, directionKey, color);
    if (brokerRef.current) {
      brokerRef.current.setMode('manual');
      brokerRef.current.publishManualSignalUpdate({
        senderId: junctionId,
        directionKey,
        color,
        changeKind: 'signal',
      });
      setCommSnapshot(brokerRef.current.getSnapshot());
    }
    setSignalStates(getSignalSnapshot(simRef.current));
  };

  const handleRequestPhase = (junctionId, targetAxis) => {
    if (!simRef.current) return;
    requestManualPhase(simRef.current, junctionId, targetAxis);
    if (brokerRef.current) {
      brokerRef.current.setMode('manual');
      brokerRef.current.publishManualSignalUpdate({
        senderId: junctionId,
        directionKey: targetAxis === 'ew' ? 'E–W' : 'N–S',
        color: 'green',
        changeKind: 'phase',
      });
      setCommSnapshot(brokerRef.current.getSnapshot());
    }
    setSignalStates(getSignalSnapshot(simRef.current));
  };

  const handleReturnToAuto = (junctionId) => {
    if (!simRef.current) return;
    returnJunctionToAuto(simRef.current, junctionId);
    const nextDetection = detectTrafficDensity(simRef.current);
    const nextSignals = getSignalSnapshot(simRef.current);

    if (brokerRef.current) {
      brokerRef.current.setMode('auto');
      brokerRef.current.ingestRuntimeSnapshot(nextDetection, nextSignals, isRunning);
      setCommSnapshot(brokerRef.current.getSnapshot());
    }

    setDetection(nextDetection);
    setSignalStates(nextSignals);
  };

  return (
    <section
      aria-label="Interactive 3D Traffic Corridor Scene"
      className="flex min-h-[430px] flex-1 flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0b111c] shadow-lg shadow-black/25 lg:min-h-[480px]"
    >
      {/* Panel Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-500/10 text-sky-300">
            <Box className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-slate-100 sm:text-base">
              3D Traffic Corridor View
            </h2>
            <p className="text-xs text-slate-400">
              Live simulation ·{' '}
              {signalMode === 'adaptive' ? 'Adaptive coordination' : 'Fixed timing'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-400/60 hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <RotateCcw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            Reset View
          </button>
          <span
            className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${
              isRunning
                ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-400/35 bg-amber-500/10 text-amber-300'
            }`}
          >
            {isRunning ? 'Live Simulation' : 'Paused'}
          </span>
        </div>
      </div>

      {/* Responsive 3D Canvas Viewport */}
      <div className="relative min-h-[360px] w-full flex-1 bg-[#070c14]">
        <div className="absolute inset-0">
          <SceneErrorBoundary>
            <Canvas
              shadows
              dpr={[1, 2]}
              camera={{
                position: DEFAULT_CAMERA.position,
                fov: DEFAULT_CAMERA.fov,
                near: 0.5,
                far: 240,
              }}
              gl={{ antialias: true, powerPreference: 'high-performance' }}
              style={{ width: '100%', height: '100%', display: 'block' }}
            >
              <color attach="background" args={[PALETTE.background]} />
              <fog attach="fog" args={[PALETTE.background, 105, 220]} />

              {/* Crisp overcast-daylight architectural digital-twin lighting */}
              <ambientLight intensity={0.68} color="#eef3f8" />
              <hemisphereLight args={['#dce8f5', '#525e6e', 1.05]} />
              <directionalLight
                position={[36, 56, 40]}
                intensity={1.75}
                color="#fffbf0"
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-camera-left={-72}
                shadow-camera-right={72}
                shadow-camera-top={44}
                shadow-camera-bottom={-44}
                shadow-camera-near={5}
                shadow-camera-far={175}
                shadow-bias={-0.0004}
              />
              <directionalLight
                position={[-40, 26, -30]}
                intensity={0.55}
                color="#b8d4f2"
              />

              {/* Single Simulation Loop Driver */}
              <SimulationDriver
                simRef={simRef}
                isRunning={isRunning}
                onTopologyChange={setVehiclesMeta}
                onTelemetryTick={handleTelemetryTick}
              />

              {/* Scene Elements */}
              <RoadNetwork selectedJunctionId={selectedJunctionId} />
              <SurroundingBuildings />
              <StreetProps />
              <Pedestrians signalStates={signalStates} isRunning={isRunning} />
              <TrafficLights signalStates={signalStates} />
              <SimulatedVehicles simRef={simRef} vehiclesMeta={vehiclesMeta} />
              <JunctionLabels
                selectedJunctionId={selectedJunctionId}
                onSelectJunction={onSelectJunction}
                signalStates={signalStates}
              />

              <CameraRig resetTrigger={resetCount} />
            </Canvas>
          </SceneErrorBoundary>
        </div>

        {/* Minimal Junction Quick-Legend Pill (top-left overlay) */}
        <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-700/70 bg-[#0b111c]/80 px-2.5 py-1 text-[11px] text-slate-300 backdrop-blur-md">
          {JUNCTIONS_3D.map((j) => {
            const active = j.id === selectedJunctionId;
            return (
              <button
                key={j.id}
                type="button"
                onClick={() => onSelectJunction?.(j.id)}
                className={`pointer-events-auto rounded px-1.5 py-0.5 font-mono font-semibold transition ${
                  active
                    ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/60'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {j.label}
              </button>
            );
          })}
          <span className="mx-1 text-slate-600">|</span>
          <span className="text-slate-400">Left-Hand Traffic</span>
        </div>

        {/* Subtle Control Hint (bottom-left overlay) */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-lg border border-slate-800/90 bg-[#0b111c]/75 px-2.5 py-1 text-[11px] text-slate-400 backdrop-blur-md">
          <Move3d className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>Drag: Rotate · Scroll: Zoom · Right-drag: Pan</span>
        </div>
      </div>

      {/* Simulation Playback, Signal Timing Mode & Density Controls */}
      <SimulationControlsBar
        isRunning={isRunning}
        density={density}
        signalMode={signalMode}
        vehicleCount={vehiclesMeta.length}
        onStart={handleStart}
        onPause={handlePause}
        onReset={handleResetSimulation}
        onDensityChange={handleDensityChange}
        onSignalModeChange={handleSignalModeChange}
      />

      {/* Step 8: Per-Junction Manual Signal Control Panel */}
      <ManualSignalControl
        selectedJunctionId={selectedJunctionId}
        onSelectJunction={onSelectJunction}
        signalStates={signalStates}
        onSetControlMode={handleSetControlMode}
        onSetIndividualSignal={handleSetIndividualSignal}
        onRequestPhase={handleRequestPhase}
        onReturnToAuto={handleReturnToAuto}
      />
    </section>
  );
}
