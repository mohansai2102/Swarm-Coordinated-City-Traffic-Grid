/**
 * Reusable, deterministic Fixed Timing vs. Adaptive Timing performance evaluator (Step 6).
 *
 * Runs two completely isolated headless simulation trials sharing the exact same:
 *  - Road layout
 *  - Initial vehicle conditions
 *  - Seeded arrival schedule (vehicle types, speeds, spawn intervals)
 *  - Traffic volume preset (low / medium / high)
 *  - Simulation duration
 *
 * Never mutates or disturbs the live 3D simulation state.
 * Safe against zero baseline values (zero NaN / Infinity).
 */

import { createSimulationState, stepSimulation } from './trafficSimulation.js';
import { detectTrafficDensity } from './trafficDensityDetector.js';

export const DEFAULT_COMPARISON_CONFIG = {
  seed: 20260202,
  durationSec: 120,
  dt: 1 / 30,
  sampleEverySteps: 6, // 5 samples/sec for accurate time-averaged queue & density
};

function safeDelta(before, after, lowerIsBetter) {
  if (!Number.isFinite(before) || !Number.isFinite(after)) {
    return { pct: null, display: 'N/A', tone: 'neutral', direction: 'flat' };
  }
  if (before === 0) {
    if (after === 0) {
      return { pct: 0, display: '0%', tone: 'neutral', direction: 'flat' };
    }
    const tone = lowerIsBetter ? 'negative' : 'positive';
    return {
      pct: null,
      display: 'N/A (0 base)',
      tone,
      direction: after > 0 ? 'up' : 'down',
    };
  }

  const rawPct = ((after - before) / Math.abs(before)) * 100;
  const rounded = Math.round(rawPct);
  const improved = lowerIsBetter ? rawPct < -0.5 : rawPct > 0.5;
  const worsened = lowerIsBetter ? rawPct > 0.5 : rawPct < -0.5;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';

  return {
    pct: rounded,
    display: `${sign}${Math.abs(rounded)}%`,
    tone: improved ? 'positive' : worsened ? 'negative' : 'neutral',
    direction: rawPct > 0.5 ? 'up' : rawPct < -0.5 ? 'down' : 'flat',
  };
}

function summarizeTrialMetrics(state, queueSum, densitySum, samples) {
  const activeWaitSec = state.vehicles.reduce((sum, v) => sum + v.waitTimeSec, 0);
  const totalVehiclesSeen = state.stats.completed + state.vehicles.length;
  const avgWaitSec =
    totalVehiclesSeen > 0
      ? (state.stats.totalCompletedWaitSec + activeWaitSec) / totalVehiclesSeen
      : 0;
  const avgQueue = samples > 0 ? queueSum / samples : 0;
  const avgDensityPerApproach = samples > 0 ? densitySum / samples : 0;

  return {
    avgWaitSec: Number(avgWaitSec.toFixed(1)),
    avgQueue: Number(avgQueue.toFixed(1)),
    exitedVehicles: state.stats.completed,
    avgDensity: Number(avgDensityPerApproach.toFixed(2)),
    durationSec: Number(state.elapsedTime.toFixed(1)),
    totalVehiclesSeen,
  };
}

/**
 * Generates an honest, strictly data-driven summary comparing the two trials.
 */
function buildSummary(density, fixed, adaptive, deltas) {
  const improved = [];
  const worsened = [];

  const check = (label, delta) => {
    if (delta.tone === 'positive') improved.push(label);
    else if (delta.tone === 'negative') worsened.push(label);
  };

  check('waiting time', deltas.avgWait);
  check('queue length', deltas.avgQueue);
  check('exited volume', deltas.exitedVehicles);
  check('traffic density', deltas.avgDensity);

  const levelLabel = density.charAt(0).toUpperCase() + density.slice(1);

  if (improved.length >= 2 && worsened.length === 0) {
    return `Under ${levelLabel} Traffic, Adaptive Timing outperformed Fixed Timing on ${improved.join(', ')}.`;
  }
  if (worsened.length > improved.length) {
    return `Under ${levelLabel} Traffic, Fixed Timing outperformed Adaptive Timing on ${worsened.join(', ')} (${improved.length ? `adaptive helped ${improved.join(', ')}` : 'no adaptive gains recorded'}).`;
  }
  if (improved.length === 0 && worsened.length === 0) {
    return `Under ${levelLabel} Traffic, Fixed and Adaptive Timing performed similarly with negligible differences.`;
  }
  return `Under ${levelLabel} Traffic, results were mixed: Adaptive improved ${improved.join(', ') || 'no metrics'} and worsened ${worsened.join(', ') || 'no metrics'}.`;
}

/**
 * Formats trial outputs into dashboard comparison metric card entries.
 */
function buildComparisonResult(density, seed, durationSec, fixed, adaptive) {
  const deltas = {
    avgWait: safeDelta(fixed.avgWaitSec, adaptive.avgWaitSec, true),
    avgQueue: safeDelta(fixed.avgQueue, adaptive.avgQueue, true),
    exitedVehicles: safeDelta(fixed.exitedVehicles, adaptive.exitedVehicles, false),
    avgDensity: safeDelta(fixed.avgDensity, adaptive.avgDensity, true),
  };

  const metrics = [
    {
      id: 'avg-wait',
      label: 'Average Wait Time',
      unit: 'sec',
      beforeValue: fixed.avgWaitSec,
      afterValue: adaptive.avgWaitSec,
      beforeDisplay: `${fixed.avgWaitSec.toFixed(1)}s`,
      afterDisplay: `${adaptive.avgWaitSec.toFixed(1)}s`,
      deltaDisplay: deltas.avgWait.display,
      deltaTone: deltas.avgWait.tone,
      direction: deltas.avgWait.direction,
      lowerIsBetter: true,
      note: 'Mean stopped time across all simulated vehicles',
    },
    {
      id: 'avg-queue',
      label: 'Avg Queue Length',
      unit: 'vehicles',
      beforeValue: fixed.avgQueue,
      afterValue: adaptive.avgQueue,
      beforeDisplay: fixed.avgQueue.toFixed(1),
      afterDisplay: adaptive.avgQueue.toFixed(1),
      deltaDisplay: deltas.avgQueue.display,
      deltaTone: deltas.avgQueue.tone,
      direction: deltas.avgQueue.direction,
      lowerIsBetter: true,
      note: 'Time-averaged queued vehicles across J1–J3',
    },
    {
      id: 'vehicles-exited',
      label: 'Total Vehicles Exited',
      unit: 'vehicles',
      beforeValue: fixed.exitedVehicles,
      afterValue: adaptive.exitedVehicles,
      beforeDisplay: String(fixed.exitedVehicles),
      afterDisplay: String(adaptive.exitedVehicles),
      deltaDisplay: deltas.exitedVehicles.display,
      deltaTone: deltas.exitedVehicles.tone,
      direction: deltas.exitedVehicles.direction,
      lowerIsBetter: false,
      note: `Vehicles clearing the corridor in ${durationSec}s`,
    },
    {
      id: 'avg-density',
      label: 'Avg Traffic Density',
      unit: 'veh/appr',
      beforeValue: fixed.avgDensity,
      afterValue: adaptive.avgDensity,
      beforeDisplay: fixed.avgDensity.toFixed(2),
      afterDisplay: adaptive.avgDensity.toFixed(2),
      deltaDisplay: deltas.avgDensity.display,
      deltaTone: deltas.avgDensity.tone,
      direction: deltas.avgDensity.direction,
      lowerIsBetter: true,
      note: 'Mean detected vehicles per approach (12 zones)',
    },
  ];

  return {
    density,
    seed,
    durationSec,
    fixed,
    adaptive,
    metrics,
    summary: buildSummary(density, fixed, adaptive, deltas),
    completedAt: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  };
}

/**
 * Synchronous deterministic comparison helper (used directly by unit tests).
 */
export function runComparisonSync(density = 'medium', config = DEFAULT_COMPARISON_CONFIG) {
  const { seed, durationSec, dt, sampleEverySteps } = {
    ...DEFAULT_COMPARISON_CONFIG,
    ...config,
  };
  const totalSteps = Math.round(durationSec / dt);

  const runTrial = (signalMode) => {
    const state = createSimulationState(density, { signalMode, seed });
    let queueSum = 0;
    let densitySum = 0;
    let samples = 0;

    for (let step = 0; step < totalSteps; step += 1) {
      stepSimulation(state, dt);
      if (step % sampleEverySteps === 0) {
        const det = detectTrafficDensity(state);
        queueSum += det.corridorQueue;
        densitySum += det.avgApproachVehicles;
        samples += 1;
      }
    }

    return summarizeTrialMetrics(state, queueSum, densitySum, samples);
  };

  const fixed = runTrial('fixed');
  const adaptive = runTrial('adaptive');
  return buildComparisonResult(density, seed, durationSec, fixed, adaptive);
}

/**
 * Asynchronous non-blocking comparison runner yielding between chunks so the browser
 * paints "Comparison in progress" smoothly without disrupting the live 3D scene.
 */
export function runComparisonAsync(density = 'medium', config = DEFAULT_COMPARISON_CONFIG) {
  const merged = { ...DEFAULT_COMPARISON_CONFIG, ...config };
  const { seed, durationSec, dt, sampleEverySteps } = merged;
  const totalSteps = Math.round(durationSec / dt);
  const chunkSize = 450;

  return new Promise((resolve) => {
    const results = {};
    const modes = ['fixed', 'adaptive'];
    let modeIdx = 0;
    let state = createSimulationState(density, { signalMode: modes[modeIdx], seed });
    let step = 0;
    let queueSum = 0;
    let densitySum = 0;
    let samples = 0;

    function tickChunk() {
      const end = Math.min(totalSteps, step + chunkSize);
      for (; step < end; step += 1) {
        stepSimulation(state, dt);
        if (step % sampleEverySteps === 0) {
          const det = detectTrafficDensity(state);
          queueSum += det.corridorQueue;
          densitySum += det.avgApproachVehicles;
          samples += 1;
        }
      }

      if (step < totalSteps) {
        setTimeout(tickChunk, 0);
        return;
      }

      results[modes[modeIdx]] = summarizeTrialMetrics(
        state,
        queueSum,
        densitySum,
        samples,
      );
      modeIdx += 1;

      if (modeIdx < modes.length) {
        state = createSimulationState(density, { signalMode: modes[modeIdx], seed });
        step = 0;
        queueSum = 0;
        densitySum = 0;
        samples = 0;
        setTimeout(tickChunk, 0);
        return;
      }

      resolve(
        buildComparisonResult(
          density,
          seed,
          durationSec,
          results.fixed,
          results.adaptive,
        ),
      );
    }

    // Defer first chunk so "Comparison in progress" paints immediately
    setTimeout(tickChunk, 16);
  });
}
