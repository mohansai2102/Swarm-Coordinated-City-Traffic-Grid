/**
 * Reusable, framework-agnostic traffic simulation engine for the G02
 * three-junction Indian-road corridor.
 *
 * - Supports both Fixed Timing and Adaptive Timing (via adaptiveCoordinator.js).
 * - Optional seeded PRNG ensures identical arrival schedules across comparison trials.
 * - Enforces Indian Left-Hand Traffic (LHT) lane geometry.
 * - Guarantees zero intra-lane overlap & zero conflicting greens.
 * - Pure JavaScript: zero React or Three.js dependencies.
 */

import { detectTrafficDensity } from './trafficDensityDetector.js';
import {
  ADAPTIVE_CONFIG,
  computeAdaptiveGreenPlan,
  evaluateActiveGreenPhase,
  getTransitionReason,
} from './adaptiveCoordinator.js';

export const SIGNAL_TIMINGS = {
  ewGreen: 14.0,
  amber: 3.0,
  allRed: 3.2,
  nsGreen: 10.0,
};

export const MANUAL_SIGNAL_CONFIG = {
  minGreenSec: 4.0,
  maxGreenSec: 30.0,
  amberSec: SIGNAL_TIMINGS.amber,
  allRedSec: SIGNAL_TIMINGS.allRed,
};

const PHASE_SEQUENCE = [
  { key: 'ew-green', ew: 'green', ns: 'red', duration: SIGNAL_TIMINGS.ewGreen },
  { key: 'ew-amber', ew: 'amber', ns: 'red', duration: SIGNAL_TIMINGS.amber },
  { key: 'all-red-1', ew: 'red', ns: 'red', duration: SIGNAL_TIMINGS.allRed },
  { key: 'ns-green', ew: 'red', ns: 'green', duration: SIGNAL_TIMINGS.nsGreen },
  { key: 'ns-amber', ew: 'red', ns: 'amber', duration: SIGNAL_TIMINGS.amber },
  { key: 'all-red-2', ew: 'red', ns: 'red', duration: SIGNAL_TIMINGS.allRed },
];

export const DENSITY_PRESETS = {
  low: {
    id: 'low',
    label: 'Low Traffic',
    maxVehicles: 16,
    arterialSpawnInterval: [3.2, 5.0],
    crossSpawnInterval: [5.5, 8.5],
    seedPerArterial: 2,
    seedPerCross: 1,
  },
  medium: {
    id: 'medium',
    label: 'Medium Traffic',
    maxVehicles: 30,
    arterialSpawnInterval: [1.7, 3.0],
    crossSpawnInterval: [3.2, 5.4],
    seedPerArterial: 3,
    seedPerCross: 1,
  },
  high: {
    id: 'high',
    label: 'High Traffic',
    maxVehicles: 46,
    arterialSpawnInterval: [0.95, 1.85],
    crossSpawnInterval: [1.9, 3.4],
    seedPerArterial: 5,
    seedPerCross: 2,
  },
};

export const VEHICLE_SPECS = {
  car: {
    type: 'car',
    length: 3.7,
    width: 1.56,
    maxSpeed: 9.4,
    accel: 4.5,
    decel: 7.4,
    minGap: 1.45,
    headway: 0.72,
    colors: ['#cbd5e1', '#94a3b8', '#64748b', '#93c5fd', '#e2e8f0', '#475569'],
  },
  bus: {
    type: 'bus',
    length: 6.2,
    width: 2.05,
    maxSpeed: 6.7,
    accel: 2.7,
    decel: 5.5,
    minGap: 2.0,
    headway: 0.9,
    colors: ['#1f5866', '#7c3238', '#2a4a6a'],
  },
  auto: {
    type: 'auto',
    length: 2.25,
    width: 1.26,
    maxSpeed: 7.3,
    accel: 4.2,
    decel: 6.8,
    minGap: 1.15,
    headway: 0.65,
    colors: ['#1f5a43'],
  },
  bike: {
    type: 'bike',
    length: 1.65,
    width: 0.62,
    maxSpeed: 10.4,
    accel: 5.4,
    decel: 7.8,
    minGap: 1.0,
    headway: 0.52,
    colors: ['#94a3b8', '#38bdf8', '#cbd5e1', '#d9a441'],
  },
};

const JUNCTION_DEFS = [
  { id: 'J-01', label: 'J1', x: -38, z: 0, initialPhaseIndex: 0, initialElapsed: 2.5 },
  { id: 'J-02', label: 'J2', x: 0, z: 0, initialPhaseIndex: 1, initialElapsed: 0.6 },
  { id: 'J-03', label: 'J3', x: 38, z: 0, initialPhaseIndex: 3, initialElapsed: 1.8 },
];

const ARTERIAL_SPAWN_X = 60;
const CROSS_SPAWN_Z = 27;
const ARTERIAL_LEN = ARTERIAL_SPAWN_X * 2; // 120
const CROSS_LEN = CROSS_SPAWN_Z * 2; // 54

export const LANES = [
  {
    id: 'eb-inner',
    group: 'arterial',
    axis: 'ew',
    dirKey: 'EB',
    dir: 1,
    fixed: -1.55,
    start: -ARTERIAL_SPAWN_X,
    length: ARTERIAL_LEN,
    rotationY: 0,
    weights: { car: 0.6, auto: 0.14, bike: 0.26, bus: 0 },
    stops: [
      { junctionId: 'J-01', s: -38 - 7.85 + ARTERIAL_SPAWN_X, boxStartS: -38 - 5.2 + ARTERIAL_SPAWN_X, boxEndS: -38 + 5.2 + ARTERIAL_SPAWN_X },
      { junctionId: 'J-02', s: 0 - 7.85 + ARTERIAL_SPAWN_X, boxStartS: 0 - 5.2 + ARTERIAL_SPAWN_X, boxEndS: 0 + 5.2 + ARTERIAL_SPAWN_X },
      { junctionId: 'J-03', s: 38 - 7.85 + ARTERIAL_SPAWN_X, boxStartS: 38 - 5.2 + ARTERIAL_SPAWN_X, boxEndS: 38 + 5.2 + ARTERIAL_SPAWN_X },
    ],
  },
  {
    id: 'eb-outer',
    group: 'arterial',
    axis: 'ew',
    dirKey: 'EB',
    dir: 1,
    fixed: -3.72,
    start: -ARTERIAL_SPAWN_X,
    length: ARTERIAL_LEN,
    rotationY: 0,
    weights: { car: 0.26, auto: 0.3, bike: 0.22, bus: 0.22 },
    stops: [
      { junctionId: 'J-01', s: -38 - 7.85 + ARTERIAL_SPAWN_X, boxStartS: -38 - 5.2 + ARTERIAL_SPAWN_X, boxEndS: -38 + 5.2 + ARTERIAL_SPAWN_X },
      { junctionId: 'J-02', s: 0 - 7.85 + ARTERIAL_SPAWN_X, boxStartS: 0 - 5.2 + ARTERIAL_SPAWN_X, boxEndS: 0 + 5.2 + ARTERIAL_SPAWN_X },
      { junctionId: 'J-03', s: 38 - 7.85 + ARTERIAL_SPAWN_X, boxStartS: 38 - 5.2 + ARTERIAL_SPAWN_X, boxEndS: 38 + 5.2 + ARTERIAL_SPAWN_X },
    ],
  },
  {
    id: 'wb-inner',
    group: 'arterial',
    axis: 'ew',
    dirKey: 'WB',
    dir: -1,
    fixed: 1.55,
    start: ARTERIAL_SPAWN_X,
    length: ARTERIAL_LEN,
    rotationY: Math.PI,
    weights: { car: 0.6, auto: 0.14, bike: 0.26, bus: 0 },
    stops: [
      { junctionId: 'J-03', s: ARTERIAL_SPAWN_X - (38 + 7.85), boxStartS: ARTERIAL_SPAWN_X - (38 + 5.2), boxEndS: ARTERIAL_SPAWN_X - (38 - 5.2) },
      { junctionId: 'J-02', s: ARTERIAL_SPAWN_X - (0 + 7.85), boxStartS: ARTERIAL_SPAWN_X - (0 + 5.2), boxEndS: ARTERIAL_SPAWN_X - (0 - 5.2) },
      { junctionId: 'J-01', s: ARTERIAL_SPAWN_X - (-38 + 7.85), boxStartS: ARTERIAL_SPAWN_X - (-38 + 5.2), boxEndS: ARTERIAL_SPAWN_X - (-38 - 5.2) },
    ],
  },
  {
    id: 'wb-outer',
    group: 'arterial',
    axis: 'ew',
    dirKey: 'WB',
    dir: -1,
    fixed: 3.72,
    start: ARTERIAL_SPAWN_X,
    length: ARTERIAL_LEN,
    rotationY: Math.PI,
    weights: { car: 0.26, auto: 0.3, bike: 0.22, bus: 0.22 },
    stops: [
      { junctionId: 'J-03', s: ARTERIAL_SPAWN_X - (38 + 7.85), boxStartS: ARTERIAL_SPAWN_X - (38 + 5.2), boxEndS: ARTERIAL_SPAWN_X - (38 - 5.2) },
      { junctionId: 'J-02', s: ARTERIAL_SPAWN_X - (0 + 7.85), boxStartS: ARTERIAL_SPAWN_X - (0 + 5.2), boxEndS: ARTERIAL_SPAWN_X - (0 - 5.2) },
      { junctionId: 'J-01', s: ARTERIAL_SPAWN_X - (-38 + 7.85), boxStartS: ARTERIAL_SPAWN_X - (-38 + 5.2), boxEndS: ARTERIAL_SPAWN_X - (-38 - 5.2) },
    ],
  },
  ...JUNCTION_DEFS.flatMap((j) => [
    {
      id: `sb-${j.id}`,
      group: 'cross',
      axis: 'ns',
      dirKey: 'SB',
      dir: 1,
      fixed: j.x + 2.1,
      start: -CROSS_SPAWN_Z,
      length: CROSS_LEN,
      rotationY: -Math.PI / 2,
      weights: { car: 0.44, auto: 0.28, bike: 0.24, bus: 0.04 },
      stops: [
        { junctionId: j.id, s: -8.25 + CROSS_SPAWN_Z, boxStartS: -5.2 + CROSS_SPAWN_Z, boxEndS: 5.2 + CROSS_SPAWN_Z },
      ],
    },
    {
      id: `nb-${j.id}`,
      group: 'cross',
      axis: 'ns',
      dirKey: 'NB',
      dir: -1,
      fixed: j.x - 2.1,
      start: CROSS_SPAWN_Z,
      length: CROSS_LEN,
      rotationY: Math.PI / 2,
      weights: { car: 0.44, auto: 0.28, bike: 0.24, bus: 0.04 },
      stops: [
        { junctionId: j.id, s: CROSS_SPAWN_Z - 8.25, boxStartS: CROSS_SPAWN_Z - 5.2, boxEndS: CROSS_SPAWN_Z + 5.2 },
      ],
    },
  ]),
];

const LANE_MAP = new Map(LANES.map((lane) => [lane.id, lane]));
const STOPPED_WAIT_THRESHOLD = 0.6;

/**
 * Deterministic mulberry32 PRNG for reproducible Fixed vs. Adaptive comparisons.
 */
export function createSeededRng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function randomBetween(rng, min, max) {
  return min + rng() * (max - min);
}

function pickWeightedType(rng, weights) {
  const r = rng();
  let acc = 0;
  for (const [type, weight] of Object.entries(weights)) {
    acc += weight;
    if (r <= acc) return type;
  }
  return 'car';
}

function pickColor(rng, type) {
  const list = VEHICLE_SPECS[type].colors;
  return list[Math.floor(rng() * list.length)];
}

export function getVehicleWorldPose(vehicle) {
  const lane = LANE_MAP.get(vehicle.laneId);
  if (!lane) return { x: 0, z: 0, rotationY: 0 };
  if (lane.axis === 'ew') {
    return {
      x: lane.start + lane.dir * vehicle.s,
      z: lane.fixed,
      rotationY: lane.rotationY,
    };
  }
  return {
    x: lane.fixed,
    z: lane.start + lane.dir * vehicle.s,
    rotationY: lane.rotationY,
  };
}

function getPhaseLabel(phaseKey) {
  switch (phaseKey) {
    case 'ew-green':
      return 'E–W Green';
    case 'ew-amber':
      return 'E–W Amber';
    case 'ns-green':
      return 'N–S Green';
    case 'ns-amber':
      return 'N–S Amber';
    default:
      return 'All-Red Clear';
  }
}

/**
 * Extracts a lightweight signal dictionary keyed by junction ID (`J-01`, etc.).
 */
export function getSignalSnapshot(state) {
  const snap = {};
  for (const j of state.junctions) {
    const phase = PHASE_SEQUENCE[j.phaseIndex];
    const duration = j.phaseDuration ?? phase.duration;
    const ms = j.manualSignals ?? { EB: null, WB: null, SB: null, NB: null };
    const approaches = {
      EB: ms.EB ?? phase.ew,
      WB: ms.WB ?? phase.ew,
      SB: ms.SB ?? phase.ns,
      NB: ms.NB ?? phase.ns,
    };
    snap[j.id] = {
      ew: ms.EB ?? ms.WB ?? phase.ew,
      ns: ms.SB ?? ms.NB ?? phase.ns,
      approaches,
      manualSignals: { ...ms },
      phaseKey: phase.key,
      phaseLabel: getPhaseLabel(phase.key),
      duration,
      remaining: Math.max(0, duration - j.elapsed),
      decisionReason: j.decisionReason ?? getTransitionReason(phase.key, state.signalMode),
      mode: state.signalMode,
      controlMode: j.controlMode ?? 'auto',
      manualRequestedAxis: j.manualRequestedAxis ?? null,
      returnToAutoPending: Boolean(j.returnToAutoPending),
      manualMaxGreenSec: MANUAL_SIGNAL_CONFIG.maxGreenSec,
    };
  }
  return snap;
}

function createVehicleRecord(state, lane, type, s, initialSpeed) {
  const spec = VEHICLE_SPECS[type];
  const rng = state.rng;
  const speedScale =
    type === 'bus' ? randomBetween(rng, 0.92, 1.06) : randomBetween(rng, 0.88, 1.12);
  const id = state.nextVehicleId++;
  return {
    id,
    laneId: lane.id,
    type,
    color: pickColor(rng, type),
    length: spec.length,
    width: spec.width,
    s,
    speed: initialSpeed,
    maxSpeed: spec.maxSpeed * speedScale,
    accel: spec.accel,
    decel: spec.decel,
    minGap: spec.minGap,
    headway: spec.headway,
    braking: false,
    waitTimeSec: 0,
  };
}

function canSpawnInLane(state, lane, type) {
  const spec = VEHICLE_SPECS[type];
  const rearMost = state.vehicles
    .filter((v) => v.laneId === lane.id)
    .reduce((min, v) => (v.s < min.s ? v : min), { s: Infinity, length: 0 });

  if (!Number.isFinite(rearMost.s)) return true;
  const requiredClearance = spec.length / 2 + rearMost.length / 2 + spec.minGap + 2.8;
  return rearMost.s >= requiredClearance;
}

function isPerpendicularVehicleInBox(state, junctionId, myAxis) {
  for (const v of state.vehicles) {
    const lane = LANE_MAP.get(v.laneId);
    if (!lane || lane.axis === myAxis) continue;
    for (const stop of lane.stops) {
      if (stop.junctionId !== junctionId) continue;
      const front = v.s + v.length / 2;
      const rear = v.s - v.length / 2;
      // Only treat vehicles strictly INSIDE the junction box as occupying it.
      // Vehicles stopped behind the stop line or at the box buffer (boxStartS - 0.25)
      // must never block the perpendicular green phase or cause deadlocks.
      if (front > stop.boxStartS + 0.15 && rear < stop.boxEndS - 0.15) {
        return true;
      }
    }
  }
  return false;
}

function getNextSpawnInterval(rng, lane, density) {
  const preset = DENSITY_PRESETS[density] ?? DENSITY_PRESETS.medium;
  const range =
    lane.group === 'arterial'
      ? preset.arterialSpawnInterval
      : preset.crossSpawnInterval;
  return randomBetween(rng, range[0], range[1]);
}

function seedInitialTraffic(state) {
  const preset = DENSITY_PRESETS[state.density] ?? DENSITY_PRESETS.medium;
  const rng = state.rng;

  for (const lane of LANES) {
    const count =
      lane.group === 'arterial' ? preset.seedPerArterial : preset.seedPerCross;
    const stride = (lane.length - 12) / Math.max(1, count);

    for (let i = 0; i < count; i += 1) {
      if (state.vehicles.length >= preset.maxVehicles) return;
      const type = pickWeightedType(rng, lane.weights);
      const spec = VEHICLE_SPECS[type];
      const baseS = 6 + i * stride + randomBetween(rng, 0, Math.min(2.5, stride * 0.25));

      let s = Math.min(baseS, lane.length - spec.length - 3);
      for (const stop of lane.stops) {
        if (s + spec.length / 2 > stop.s - 0.6 && s - spec.length / 2 < stop.boxEndS + 1.0) {
          s = stop.s - spec.length / 2 - 1.2;
        }
      }

      if (s < spec.length / 2 + 1) continue;
      const overlaps = state.vehicles.some((other) => {
        if (other.laneId !== lane.id) return false;
        return Math.abs(other.s - s) < (other.length + spec.length) / 2 + spec.minGap + 1.2;
      });
      if (overlaps) continue;

      state.vehicles.push(createVehicleRecord(state, lane, type, s, spec.maxSpeed * 0.35));
    }
  }
}

/**
 * Creates a fresh simulation state.
 * Pass `{ signalMode, seed }` for deterministic comparison trials.
 */
export function createSimulationState(density = 'medium', options = {}) {
  const validDensity = DENSITY_PRESETS[density] ? density : 'medium';
  const signalMode = options.signalMode === 'adaptive' ? 'adaptive' : 'fixed';
  const rng =
    typeof options.seed === 'number' ? createSeededRng(options.seed) : Math.random;

  const state = {
    density: validDensity,
    signalMode,
    rng,
    elapsedTime: 0,
    nextVehicleId: 1,
    topologyVersion: 1,
    signalVersion: 1,
    junctions: JUNCTION_DEFS.map((j) => {
      const initialPhase = PHASE_SEQUENCE[j.initialPhaseIndex];
      return {
        id: j.id,
        label: j.label,
        phaseIndex: j.initialPhaseIndex,
        elapsed: j.initialElapsed,
        phaseDuration: initialPhase.duration,
        decisionReason: getTransitionReason(initialPhase.key, signalMode),
        controlMode: 'auto', // 'auto' | 'manual'
        manualRequestedAxis: null, // null | 'ew' | 'ns'
        manualSignals: { EB: null, WB: null, SB: null, NB: null },
        returnToAutoPending: false,
      };
    }),
    vehicles: [],
    spawnTimers: Object.fromEntries(
      LANES.map((lane) => [lane.id, randomBetween(rng, 0.4, 2.0)]),
    ),
    stats: {
      spawned: 0,
      completed: 0,
      totalCompletedWaitSec: 0,
    },
  };

  seedInitialTraffic(state);
  return state;
}

/**
 * Resets the entire corridor simulation cleanly while preserving density & signalMode.
 */
export function resetSimulation(density = 'medium', options = {}) {
  return createSimulationState(density, options);
}

/**
 * Changes traffic density dynamically without dropping existing vehicles.
 */
export function setDensity(state, density) {
  if (!DENSITY_PRESETS[density]) return;
  state.density = density;
  for (const lane of LANES) {
    state.spawnTimers[lane.id] = Math.min(
      state.spawnTimers[lane.id],
      getNextSpawnInterval(state.rng, lane, density),
    );
  }
}

/**
 * Switches between 'fixed' and 'adaptive' signal control without resetting vehicles.
 */
export function setSignalMode(state, mode) {
  const nextMode = mode === 'adaptive' ? 'adaptive' : 'fixed';
  if (state.signalMode === nextMode) return;
  state.signalMode = nextMode;

  const detection = nextMode === 'adaptive' ? detectTrafficDensity(state) : null;

  for (const j of state.junctions) {
    const phase = PHASE_SEQUENCE[j.phaseIndex];
    if (nextMode === 'fixed') {
      j.phaseDuration = phase.duration;
      j.decisionReason = getTransitionReason(phase.key, 'fixed');
    } else if (phase.key === 'ew-green' || phase.key === 'ns-green') {
      const evalRes = evaluateActiveGreenPhase(j, phase.key, detection, ADAPTIVE_CONFIG);
      j.phaseDuration = Math.max(j.elapsed, evalRes.duration);
      j.decisionReason = evalRes.reason;
    } else {
      j.phaseDuration = phase.duration;
      j.decisionReason = getTransitionReason(phase.key, 'adaptive');
    }
  }
  state.signalVersion += 1;
}

function lockAllJunctionsManual(state) {
  for (const j of state.junctions) {
    const phase = PHASE_SEQUENCE[j.phaseIndex];
    const alreadyLocked =
      j.controlMode === 'manual' &&
      j.manualSignals &&
      Object.values(j.manualSignals).some((v) => v !== null);
    if (!alreadyLocked) {
      j.manualSignals = {
        EB: phase.ew,
        WB: phase.ew,
        SB: phase.ns,
        NB: phase.ns,
      };
    }
    j.controlMode = 'manual';
    j.returnToAutoPending = false;
    j.manualRequestedAxis = null;
    if (!alreadyLocked) {
      const ewLabel = j.manualSignals.EB === 'amber' ? 'YELLOW' : j.manualSignals.EB.toUpperCase();
      const nsLabel = j.manualSignals.SB === 'amber' ? 'YELLOW' : j.manualSignals.SB.toUpperCase();
      j.decisionReason = `Manual mode active — signals held (E–W ${ewLabel}, N–S ${nsLabel})`;
    }
  }
}

/**
 * Switches ALL three junctions together between Automatic and Manual mode.
 * Entering Manual locks every junction at its current signal colors so no
 * adaptive or timer-driven signal changes occur automatically.
 */
export function setJunctionControlMode(state, _junctionId, controlMode) {
  if (controlMode === 'manual') {
    lockAllJunctionsManual(state);
    state.signalVersion += 1;
    return;
  }

  returnJunctionToAuto(state);
}

/**
 * Requests a target green axis ('ew' | 'ns') at a junction in Manual mode.
 * Keeps all three junctions in Manual mode; only the target junction runs
 * the safe yellow + all-red clearance and then locks on the requested green.
 */
export function requestManualPhase(state, junctionId, targetAxis) {
  if (targetAxis !== 'ew' && targetAxis !== 'ns') return;
  const j = state.junctions.find((item) => item.id === junctionId);
  if (!j) return;

  lockAllJunctionsManual(state);

  const phase = PHASE_SEQUENCE[j.phaseIndex];
  const label = targetAxis === 'ew' ? 'E–W' : 'N–S';

  // Already green on requested axis — lock it in place without advancing
  if (phase.key === `${targetAxis}-green`) {
    j.manualRequestedAxis = null;
    j.manualSignals = {
      EB: targetAxis === 'ew' ? 'green' : 'red',
      WB: targetAxis === 'ew' ? 'green' : 'red',
      SB: targetAxis === 'ns' ? 'green' : 'red',
      NB: targetAxis === 'ns' ? 'green' : 'red',
    };
    j.decisionReason = `Manual: ${label} green locked`;
    state.signalVersion += 1;
    return;
  }

  // Release ONLY this junction's lock for a safe manual yellow + all-red transition
  j.manualSignals = { EB: null, WB: null, SB: null, NB: null };
  j.manualRequestedAxis = targetAxis;

  if (phase.key === 'ew-green' || phase.key === 'ns-green') {
    j.decisionReason = `Manual request queued: ${label} green after safe yellow & all-red`;
    j.phaseDuration = Math.max(j.elapsed, MANUAL_SIGNAL_CONFIG.minGreenSec);
  } else {
    j.decisionReason = `Manual clearance active — ${label} green next`;
  }

  state.signalVersion += 1;
}

/**
 * Sets ONE individual approach signal (EB, WB, SB, or NB) at a junction directly
 * to 'red', 'amber', or 'green'. Locks all 3 junctions in Manual mode and changes
 * ONLY the selected direction at the selected junction.
 */
export function setIndividualSignalColor(state, junctionId, directionKey, color) {
  if (!['EB', 'WB', 'SB', 'NB'].includes(directionKey)) return;
  if (!['red', 'amber', 'green'].includes(color)) return;
  const j = state.junctions.find((item) => item.id === junctionId);
  if (!j) return;

  lockAllJunctionsManual(state);
  j.manualSignals[directionKey] = color;

  const colorLabel = color === 'amber' ? 'YELLOW' : color.toUpperCase();
  j.decisionReason = `Manual override: ${directionKey} locked to ${colorLabel}`;
  state.signalVersion += 1;
}

/**
 * Returns ALL three junctions back to Automatic mode together and recomputes
 * adaptive control using fresh traffic density data.
 */
export function returnJunctionToAuto(state) {
  const anyManual = state.junctions.some(
    (item) => item.controlMode === 'manual' || item.returnToAutoPending,
  );
  if (!anyManual) return;

  const hadIndividualOverrides = state.junctions.some(
    (item) =>
      item.manualSignals && Object.values(item.manualSignals).some((v) => v !== null),
  );

  const freshDetection =
    state.signalMode === 'adaptive' ? detectTrafficDensity(state) : null;

  for (const j of state.junctions) {
    j.controlMode = 'auto';
    j.returnToAutoPending = false;
    j.manualRequestedAxis = null;
    j.manualSignals = { EB: null, WB: null, SB: null, NB: null };

    if (hadIndividualOverrides) {
      j.phaseIndex = 2; // all-red-1 safe clearance before resuming Automatic green
      j.elapsed = 0;
      j.phaseDuration = SIGNAL_TIMINGS.allRed;
      j.decisionReason = 'Resumed Automatic mode (safe all-red clearance)';
    } else {
      const phase = PHASE_SEQUENCE[j.phaseIndex];
      if (
        state.signalMode === 'adaptive' &&
        (phase.key === 'ew-green' || phase.key === 'ns-green')
      ) {
        const evalRes = evaluateActiveGreenPhase(
          j,
          phase.key,
          freshDetection,
          ADAPTIVE_CONFIG,
        );
        j.phaseDuration = Math.max(j.elapsed, evalRes.duration);
        j.decisionReason = evalRes.reason;
      } else {
        j.phaseDuration = phase.duration;
        j.decisionReason = getTransitionReason(phase.key, state.signalMode);
      }
    }
  }

  state.signalVersion += 1;
}

/**
 * Advances signals (fixed, adaptive, or per-junction manual), spawning, vehicle
 * kinematics, safe queueing, and waiting-time accumulation by `dt` seconds.
 */
export function stepSimulation(state, rawDt) {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  if (dt <= 0) return;

  state.elapsedTime += dt;

  // 1. Advance signals (safe strict phase sequence: ew-green → amber → all-red → ns-green → amber → all-red)
  const anyManualActive = state.junctions.some((j) => j.controlMode === 'manual');
  const detectionForSignals =
    !anyManualActive && state.signalMode === 'adaptive'
      ? detectTrafficDensity(state)
      : null;

  let signalChanged = false;
  for (const j of state.junctions) {
    if (j.controlMode === 'manual') {
      const hasIndividualLock =
        j.manualSignals && Object.values(j.manualSignals).some((v) => v !== null);
      if (hasIndividualLock) {
        // Hold exact colors indefinitely while in Manual mode
        continue;
      }
    }

    j.elapsed += dt;
    const currentPhase = PHASE_SEQUENCE[j.phaseIndex];
    let shouldAdvance = false;

    if (j.controlMode === 'manual') {
      const isGreen = currentPhase.key === 'ew-green' || currentPhase.key === 'ns-green';
      const activeAxis = currentPhase.key === 'ew-green' ? 'ew' : 'ns';

      if (isGreen) {
        const requestedOther =
          j.manualRequestedAxis !== null && j.manualRequestedAxis !== activeAxis;

        if (requestedOther) {
          j.phaseDuration = Math.max(j.elapsed, MANUAL_SIGNAL_CONFIG.minGreenSec);
          shouldAdvance = j.elapsed >= MANUAL_SIGNAL_CONFIG.minGreenSec;
        } else {
          shouldAdvance = false;
        }
      } else {
        const safetyDuration = currentPhase.key.includes('amber')
          ? MANUAL_SIGNAL_CONFIG.amberSec
          : MANUAL_SIGNAL_CONFIG.allRedSec;
        j.phaseDuration = safetyDuration;
        shouldAdvance = j.elapsed >= safetyDuration;
      }
    } else if (anyManualActive) {
      // Never advance other junctions automatically while Manual mode is active
      continue;
    } else if (state.signalMode === 'adaptive') {
      if (currentPhase.key === 'ew-green' || currentPhase.key === 'ns-green') {
        const evalRes = evaluateActiveGreenPhase(
          j,
          currentPhase.key,
          detectionForSignals,
          ADAPTIVE_CONFIG,
        );
        if (
          Math.abs((j.phaseDuration ?? 0) - evalRes.duration) > 0.25 ||
          j.decisionReason !== evalRes.reason
        ) {
          j.phaseDuration = evalRes.duration;
          j.decisionReason = evalRes.reason;
          signalChanged = true;
        }
        shouldAdvance = evalRes.shouldTransition;
      } else {
        const safetyDuration = currentPhase.key.includes('amber')
          ? ADAPTIVE_CONFIG.amberSec
          : ADAPTIVE_CONFIG.allRedSec;
        j.phaseDuration = safetyDuration;
        j.decisionReason = getTransitionReason(currentPhase.key, 'adaptive');
        shouldAdvance = j.elapsed >= safetyDuration;
      }
    } else {
      j.phaseDuration = currentPhase.duration;
      j.decisionReason = getTransitionReason(currentPhase.key, 'fixed');
      shouldAdvance = j.elapsed >= currentPhase.duration;
    }

    if (shouldAdvance) {
      j.elapsed = 0;
      const nextIndex = (j.phaseIndex + 1) % PHASE_SEQUENCE.length;
      const nextPhase = PHASE_SEQUENCE[nextIndex];
      j.phaseIndex = nextIndex;

      // Safe boundary check: complete pending Return to Automatic when entering a fresh green phase
      if (
        j.controlMode === 'manual' &&
        j.returnToAutoPending &&
        (nextPhase.key === 'ew-green' || nextPhase.key === 'ns-green')
      ) {
        j.controlMode = 'auto';
        j.returnToAutoPending = false;
        j.manualRequestedAxis = null;
      }

      if (j.controlMode === 'manual') {
        if (nextPhase.key === 'ew-green' || nextPhase.key === 'ns-green') {
          const nextAxis = nextPhase.key === 'ew-green' ? 'ew' : 'ns';
          const label = nextAxis === 'ew' ? 'E–W' : 'N–S';
          // If manual request reached target green, lock it so it holds indefinitely
          if (j.manualRequestedAxis === nextAxis || !j.manualRequestedAxis) {
            j.manualRequestedAxis = null;
            j.manualSignals = {
              EB: nextPhase.ew,
              WB: nextPhase.ew,
              SB: nextPhase.ns,
              NB: nextPhase.ns,
            };
            j.decisionReason = `Manual: ${label} green locked`;
          } else {
            j.phaseDuration = MANUAL_SIGNAL_CONFIG.minGreenSec;
            j.decisionReason = `Manual: clearing ${label} safely for requested phase`;
          }
        } else {
          j.phaseDuration = nextPhase.key.includes('amber')
            ? MANUAL_SIGNAL_CONFIG.amberSec
            : MANUAL_SIGNAL_CONFIG.allRedSec;
          j.decisionReason = nextPhase.key.includes('amber')
            ? 'Manual: yellow clearance'
            : 'Manual: all-red safety clearance';
        }
      } else if (
        state.signalMode === 'adaptive' &&
        (nextPhase.key === 'ew-green' || nextPhase.key === 'ns-green')
      ) {
        const axis = nextPhase.key === 'ew-green' ? 'ew' : 'ns';
        const plan = computeAdaptiveGreenPlan(
          j.id,
          axis,
          detectionForSignals,
          ADAPTIVE_CONFIG,
        );
        j.phaseDuration = plan.duration;
        j.decisionReason = plan.reason;
      } else {
        j.phaseDuration = nextPhase.duration;
        j.decisionReason = getTransitionReason(nextPhase.key, state.signalMode);
      }
      signalChanged = true;
    }
  }
  if (signalChanged) {
    state.signalVersion += 1;
  }

  const signals = getSignalSnapshot(state);
  const preset = DENSITY_PRESETS[state.density] ?? DENSITY_PRESETS.medium;

  // 2. Spawn new vehicles when under target density cap and lane entry is clear
  let topologyChanged = false;
  for (const lane of LANES) {
    state.spawnTimers[lane.id] -= dt;
    if (state.spawnTimers[lane.id] > 0) continue;

    state.spawnTimers[lane.id] = getNextSpawnInterval(state.rng, lane, state.density);
    if (state.vehicles.length >= preset.maxVehicles) continue;

    const nextType = pickWeightedType(state.rng, lane.weights);
    if (!canSpawnInLane(state, lane, nextType)) continue;

    const spec = VEHICLE_SPECS[nextType];
    const startSpeed = spec.maxSpeed * 0.65;
    state.vehicles.push(createVehicleRecord(state, lane, nextType, spec.length / 2, startSpeed));
    state.stats.spawned += 1;
    topologyChanged = true;
  }

  // 3. Update every lane front-to-back for strict safe-distance queueing
  const removeIds = new Set();

  for (const lane of LANES) {
    const laneVehicles = state.vehicles
      .filter((v) => v.laneId === lane.id)
      .sort((a, b) => b.s - a.s);

    for (let i = 0; i < laneVehicles.length; i += 1) {
      const v = laneVehicles[i];
      const frontS = v.s + v.length / 2;
      const leader = i > 0 ? laneVehicles[i - 1] : null;

      let desiredAccel = v.accel * (1 - Math.pow(v.speed / v.maxSpeed, 4));
      let hardMaxS = Infinity;
      let hardCapSpeed = Infinity;

      for (const stop of lane.stops) {
        const distToStop = stop.s - 0.35 - frontS;
        const distToBox = stop.boxStartS - 0.25 - frontS;

        // Already entered the junction box -> let it clear cleanly
        if (frontS > stop.boxStartS) continue;

        const jSig = signals[stop.junctionId];
        const signalColor = jSig?.approaches?.[lane.dirKey] ?? jSig[lane.axis];
        const boxOccupied =
          signalColor === 'green' &&
          distToBox < 10.5 &&
          isPerpendicularVehicleInBox(state, stop.junctionId, lane.axis);

        const boxExitBlocked =
          signalColor === 'green' &&
          leader !== null &&
          leader.speed < 0.8 &&
          leader.s - leader.length / 2 < stop.boxEndS + v.length + 1.2 &&
          frontS <= stop.boxStartS;

        // Pull up smoothly to the white stop line (just before the zebra crossing)
        // on red or yellow, and form a tight non-overlapping queue behind it.
        const beforeStopLine = frontS <= stop.s;
        const shouldStop =
          signalColor !== 'green' || boxOccupied || boxExitBlocked;

        if (shouldStop) {
          const targetDist = beforeStopLine ? distToStop : distToBox;
          const rawClamp = beforeStopLine
            ? stop.s - 0.35 - v.length / 2
            : stop.boxStartS - 0.25 - v.length / 2;
          // Never teleport a vehicle backward if it passed the buffer on green→yellow
          const clampLimit = Math.max(v.s, rawClamp);

          if (targetDist > 0.05) {
            // Cruise smoothly up to the stop line, braking firmly right before it
            const maxApproachSpeed = Math.min(
              v.maxSpeed,
              Math.sqrt(2 * (v.decel * 1.1) * targetDist),
            );
            if (v.speed > maxApproachSpeed) {
              const brakeAccel = -Math.min(
                v.decel * 1.6,
                Math.max(2.6, ((v.speed - maxApproachSpeed) / Math.max(dt, 0.016)) * 0.5),
              );
              desiredAccel = Math.min(desiredAccel, brakeAccel);
            }
          } else {
            desiredAccel = -v.decel * 2;
            v.speed = 0;
            v.braking = true;
          }

          hardMaxS = Math.min(hardMaxS, clampLimit);
        }
        break;
      }

      if (leader) {
        const leaderRear = leader.s - leader.length / 2;
        const netGap = leaderRear - frontS;
        const desiredGap = v.minGap + Math.max(0, v.speed * v.headway);

        if (netGap < desiredGap * 1.85) {
          const relSpeed = v.speed - leader.speed;
          const brakingTerm =
            desiredGap +
            Math.max(0, relSpeed * (v.speed / (2 * Math.sqrt(v.accel * v.decel))));
          const ratio = brakingTerm / Math.max(0.25, netGap);
          const followAccel = v.accel * (1 - Math.pow(v.speed / v.maxSpeed, 4) - ratio * ratio);
          desiredAccel = Math.min(desiredAccel, Math.max(-v.decel * 1.25, followAccel));
        }

        const clampS = leaderRear - v.minGap - v.length / 2;
        if (clampS < hardMaxS) {
          hardMaxS = clampS;
          hardCapSpeed = leader.speed;
        }
      }

      const prevSpeed = v.speed;
      v.speed = Math.max(0, Math.min(v.maxSpeed, v.speed + desiredAccel * dt));
      v.s += ((prevSpeed + v.speed) * 0.5) * dt;

      if (v.s >= hardMaxS) {
        v.s = Math.max(0, hardMaxS);
        v.speed = Math.min(v.speed, Math.max(0, hardCapSpeed));
        v.braking = true;
      } else {
        v.braking = desiredAccel < -0.7 || v.speed < 0.25;
      }

      // Accumulate waiting time while stopped or nearly stopped
      if (v.speed <= STOPPED_WAIT_THRESHOLD) {
        v.waitTimeSec += dt;
      }

      if (v.s - v.length / 2 > lane.length + 1.5) {
        removeIds.add(v.id);
        state.stats.completed += 1;
        state.stats.totalCompletedWaitSec += v.waitTimeSec;
        topologyChanged = true;
      }
    }
  }

  if (removeIds.size > 0) {
    state.vehicles = state.vehicles.filter((v) => !removeIds.has(v.id));
  }
  if (topologyChanged) {
    state.topologyVersion += 1;
  }
}
