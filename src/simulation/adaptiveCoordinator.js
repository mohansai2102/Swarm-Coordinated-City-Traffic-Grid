/**
 * Reusable, framework-agnostic adaptive signal coordinator for J1, J2, and J3 (Step 5).
 *
 * Uses live density data from `trafficDensityDetector.js` to:
 *  - Give more green time to approaches with longer queues (within [min, max] limits).
 *  - Cut green short (after minGreen) when the active axis is clear and opposing axis waits.
 *  - Hold/shorten arterial green when the downstream junction is congested.
 *  - Enforce safe yellow + all-red clearance intervals (never conflicting green).
 *  - Produce short, human-readable timing decision reasons for the UI.
 */

export const ADAPTIVE_CONFIG = {
  minGreenSec: 6.0,
  baseEwGreenSec: 12.0,
  baseNsGreenSec: 9.0,
  maxGreenSec: 22.0,
  amberSec: 3.0,
  allRedSec: 3.2,
  queueBonusSecPerVehicle: 2.2,
  demandBonusSecPerVehicle: 0.9,
  waitBonusSecPerSec: 0.18, // Extra green per second of average waiting time
  highWaitThresholdSec: 18.0, // Prevents long waits on congested or opposing approaches
  holdCapGreenSec: 7.5,
  downstreamHighQueue: 2,
};

const DOWNSTREAM_LABELS = {
  'J-01': 'J2',
  'J-02': 'J3',
  'J-03': 'J2',
};

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Checks whether a junction's downstream corridor neighbour is congested
 * in the direction vehicles would travel if given E–W green.
 */
function getDownstreamCongestion(junctionId, detection, config) {
  const byJ = detection?.byJunction;
  if (!byJ) return null;

  if (junctionId === 'J-01') {
    const ebToJ2 = byJ['J-02']?.approaches?.EB;
    if (
      ebToJ2 &&
      (ebToJ2.densityLevel === 'High' || ebToJ2.queueLength >= config.downstreamHighQueue)
    ) {
      return { target: DOWNSTREAM_LABELS['J-01'], direction: 'EB' };
    }
  } else if (junctionId === 'J-02') {
    const ebToJ3 = byJ['J-03']?.approaches?.EB;
    const wbToJ1 = byJ['J-01']?.approaches?.WB;
    if (
      ebToJ3 &&
      (ebToJ3.densityLevel === 'High' || ebToJ3.queueLength >= config.downstreamHighQueue)
    ) {
      return { target: 'J3', direction: 'EB' };
    }
    if (
      wbToJ1 &&
      (wbToJ1.densityLevel === 'High' || wbToJ1.queueLength >= config.downstreamHighQueue)
    ) {
      return { target: 'J1', direction: 'WB' };
    }
  } else if (junctionId === 'J-03') {
    const wbToJ2 = byJ['J-02']?.approaches?.WB;
    if (
      wbToJ2 &&
      (wbToJ2.densityLevel === 'High' || wbToJ2.queueLength >= config.downstreamHighQueue)
    ) {
      return { target: DOWNSTREAM_LABELS['J-03'], direction: 'WB' };
    }
  }

  return null;
}

/**
 * Decides the target green duration and human-readable reason for the active
 * phase of a junction given live detection data.
 */
export function computeAdaptiveGreenPlan(
  junctionId,
  axis, // 'ew' | 'ns'
  detection,
  config = ADAPTIVE_CONFIG,
) {
  const jMetrics = detection?.byJunction?.[junctionId];
  if (!jMetrics) {
    return {
      duration: axis === 'ew' ? config.baseEwGreenSec : config.baseNsGreenSec,
      reason: 'Standard timing (initializing)',
    };
  }

  const activeQueue = axis === 'ew' ? jMetrics.ewQueue : jMetrics.nsQueue;
  const activeCount = axis === 'ew' ? jMetrics.ewVehicles : jMetrics.nsVehicles;
  const activeAvgWait =
    axis === 'ew' ? jMetrics.ewAvgWaitSec ?? 0 : jMetrics.nsAvgWaitSec ?? 0;
  const activeMaxWait =
    axis === 'ew' ? jMetrics.ewMaxWaitSec ?? 0 : jMetrics.nsMaxWaitSec ?? 0;
  const oppQueue = axis === 'ew' ? jMetrics.nsQueue : jMetrics.ewQueue;
  const oppCount = axis === 'ew' ? jMetrics.nsVehicles : jMetrics.ewVehicles;
  const oppMaxWait =
    axis === 'ew' ? jMetrics.nsMaxWaitSec ?? 0 : jMetrics.ewMaxWaitSec ?? 0;
  const base = axis === 'ew' ? config.baseEwGreenSec : config.baseNsGreenSec;

  // Check downstream spillback before extending E–W arterial green
  if (axis === 'ew') {
    const blocked = getDownstreamCongestion(junctionId, detection, config);
    if (blocked && (oppQueue > 0 || oppCount > 0 || activeQueue >= 1)) {
      return {
        duration: clamp(config.holdCapGreenSec, config.minGreenSec, config.maxGreenSec),
        reason: `Holding traffic because ${blocked.target} is congested`,
      };
    }
  }

  // Empty active approach with opposing demand -> minimum green hold
  if (activeCount === 0 && (oppQueue > 0 || oppCount > 0)) {
    return {
      duration: config.minGreenSec,
      reason: `Shorter green — opposing ${axis === 'ew' ? 'N–S' : 'E–W'} demand waiting`,
    };
  }

  // Queue- and wait-time-weighted adaptive green extension within [min, max]
  const waitBonus = Math.min(6.0, activeAvgWait * config.waitBonusSecPerSec);
  const oppWaitPenalty =
    oppMaxWait >= config.highWaitThresholdSec ? 2.0 : oppQueue * 0.7;

  const rawDuration =
    base +
    activeQueue * config.queueBonusSecPerVehicle +
    Math.max(0, activeCount - activeQueue) * config.demandBonusSecPerVehicle +
    waitBonus -
    oppWaitPenalty;

  const duration = Number(
    clamp(rawDuration, config.minGreenSec, config.maxGreenSec).toFixed(1),
  );

  if (activeMaxWait >= config.highWaitThresholdSec && duration > base + 0.8) {
    return {
      duration,
      reason: `Extended green due to high waiting time (${Math.round(activeMaxWait)}s max wait)`,
    };
  }

  if (activeQueue >= 2 && duration > base + 1.2) {
    return {
      duration,
      reason: `Extended green due to a long queue (${activeQueue} waiting)`,
    };
  }

  if (oppMaxWait >= config.highWaitThresholdSec && duration < base - 0.5) {
    return {
      duration,
      reason: `Shortened green — opposing approach waiting (${Math.round(oppMaxWait)}s)`,
    };
  }

  if (duration < base - 1.2 && oppQueue >= 1) {
    return {
      duration,
      reason: `Reduced green to serve ${axis === 'ew' ? 'N–S' : 'E–W'} queue`,
    };
  }

  return {
    duration,
    reason: `Balanced ${axis === 'ew' ? 'E–W' : 'N–S'} green (${activeCount} detected)`,
  };
}

/**
 * Evaluates whether a junction currently in a green phase should keep going,
 * extend, or cut short safely (always respecting minGreen and maxGreen).
 */
export function evaluateActiveGreenPhase(
  junction,
  phaseKey, // 'ew-green' | 'ns-green'
  detection,
  config = ADAPTIVE_CONFIG,
) {
  const axis = phaseKey === 'ew-green' ? 'ew' : 'ns';
  const jMetrics = detection?.byJunction?.[junction.id];
  const plan = computeAdaptiveGreenPlan(junction.id, axis, detection, config);

  let targetDuration = plan.duration;
  let reason = plan.reason;

  // Dynamic early switch after minGreenSec when active axis clears and opposing waits
  if (jMetrics && junction.elapsed >= config.minGreenSec) {
    const activeCount = axis === 'ew' ? jMetrics.ewVehicles : jMetrics.nsVehicles;
    const oppWaiting =
      axis === 'ew'
        ? jMetrics.nsQueue > 0 || jMetrics.nsVehicles > 0
        : jMetrics.ewQueue > 0 || jMetrics.ewVehicles > 0;

    if (activeCount === 0 && oppWaiting) {
      targetDuration = junction.elapsed;
      reason = `Switched early — no ${axis === 'ew' ? 'E–W' : 'N–S'} vehicles, opposing queue waiting`;
    } else if (axis === 'ew') {
      const blocked = getDownstreamCongestion(junction.id, detection, config);
      if (blocked && oppWaiting) {
        targetDuration = Math.min(targetDuration, config.holdCapGreenSec);
        reason = `Holding traffic because ${blocked.target} is congested`;
      }
    }
  }

  return {
    duration: clamp(targetDuration, config.minGreenSec, config.maxGreenSec),
    shouldTransition: junction.elapsed >= targetDuration,
    reason,
  };
}

/**
 * Formats a concise human-readable reason for yellow / all-red safety phases
 * or fixed-timing mode.
 */
export function getTransitionReason(phaseKey, mode) {
  if (mode === 'fixed') {
    if (phaseKey === 'ew-green') return 'Fixed E–W green cycle';
    if (phaseKey === 'ns-green') return 'Fixed N–S green cycle';
    if (phaseKey.includes('amber')) return 'Fixed amber clearance';
    return 'Fixed all-red clearance';
  }
  if (phaseKey === 'ew-amber') return 'Amber transition (clearing E–W)';
  if (phaseKey === 'ns-amber') return 'Amber transition (clearing N–S)';
  return 'All-red safety clearance';
}
