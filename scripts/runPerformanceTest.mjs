/**
 * Standalone Step 6 Performance Test Runner — G02 Adaptive Traffic Coordination.
 *
 * Runs isolated, deterministic Fixed Timing vs. Adaptive Timing trials for
 * Low, Medium, and High Traffic using identical seeded arrival schedules,
 * starting conditions, and duration. Never touches or interrupts the live UI.
 *
 * Usage: npm run test:perf
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  createSimulationState,
  getSignalSnapshot,
  LANES,
  stepSimulation,
} from '../src/simulation/trafficSimulation.js';
import { detectTrafficDensity } from '../src/simulation/trafficDensityDetector.js';

const TEST_CONFIG = {
  seed: 20260601,
  durationSec: 180, // 3 simulated minutes per trial
  dt: 1 / 30,
  sampleEverySteps: 6, // 5 samples/sec
};

const TRAFFIC_LEVELS = ['low', 'medium', 'high'];
const LANE_MAP = new Map(LANES.map((lane) => [lane.id, lane]));

/**
 * Formats percentage change safely. Returns 'N/A' whenever the baseline is zero.
 */
function evaluateMetricChange(before, after, lowerIsBetter) {
  if (before === 0) {
    if (after === 0) {
      return { changePct: 'N/A', outcome: 'Unchanged' };
    }
    const improved = lowerIsBetter ? after < before : after > before;
    return {
      changePct: 'N/A',
      outcome: improved ? 'Improved' : 'Worsened',
    };
  }

  const rawPct = ((after - before) / Math.abs(before)) * 100;
  const rounded = Math.round(rawPct * 10) / 10;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  let outcome = 'Unchanged';
  if (lowerIsBetter) {
    if (rawPct < -0.5) outcome = 'Improved';
    else if (rawPct > 0.5) outcome = 'Worsened';
  } else {
    if (rawPct > 0.5) outcome = 'Improved';
    else if (rawPct < -0.5) outcome = 'Worsened';
  }

  return {
    changePct: `${sign}${Math.abs(rounded).toFixed(1)}%`,
    outcome,
  };
}

/**
 * Executes one completely isolated headless simulation trial.
 */
function runIsolatedTrial(density, signalMode, config = TEST_CONFIG) {
  const state = createSimulationState(density, {
    signalMode,
    seed: config.seed,
  });

  const initialVehicleCount = state.vehicles.length;
  const totalSteps = Math.round(config.durationSec / config.dt);

  let queueSum = 0;
  let samples = 0;
  let overlaps = 0;
  let boxConflicts = 0;
  let greenConflicts = 0;

  for (let step = 0; step < totalSteps; step += 1) {
    stepSimulation(state, config.dt);

    // Signal safety check: never conflicting greens
    const sigs = getSignalSnapshot(state);
    for (const jId of ['J-01', 'J-02', 'J-03']) {
      if (sigs[jId].ew === 'green' && sigs[jId].ns === 'green') {
        greenConflicts += 1;
      }
    }

    // Intra-lane non-overlap check
    for (const lane of LANES) {
      const lv = state.vehicles
        .filter((v) => v.laneId === lane.id)
        .sort((a, b) => b.s - a.s);
      for (let i = 1; i < lv.length; i += 1) {
        const gap =
          lv[i - 1].s - lv[i - 1].length / 2 - (lv[i].s + lv[i].length / 2);
        if (gap < 0) overlaps += 1;
      }
    }

    // Cross-axis junction box check
    for (const jId of ['J-01', 'J-02', 'J-03']) {
      let ewIn = false;
      let nsIn = false;
      for (const v of state.vehicles) {
        const lane = LANE_MAP.get(v.laneId);
        for (const stop of lane.stops) {
          if (stop.junctionId !== jId) continue;
          if (
            v.s + v.length / 2 > stop.boxStartS &&
            v.s - v.length / 2 < stop.boxEndS
          ) {
            if (lane.axis === 'ew') ewIn = true;
            else nsIn = true;
          }
        }
      }
      if (ewIn && nsIn) boxConflicts += 1;
    }

    if (step % config.sampleEverySteps === 0) {
      const det = detectTrafficDensity(state);
      queueSum += det.corridorQueue;
      samples += 1;
    }
  }

  const activeWaitSec = state.vehicles.reduce((sum, v) => sum + v.waitTimeSec, 0);
  const totalVehiclesSeen = state.stats.completed + state.vehicles.length;
  const avgWaitSec =
    totalVehiclesSeen > 0
      ? (state.stats.totalCompletedWaitSec + activeWaitSec) / totalVehiclesSeen
      : 0;
  const avgQueue = samples > 0 ? queueSum / samples : 0;

  return {
    density,
    signalMode,
    initialVehicleCount,
    totalSpawned: state.stats.spawned,
    exitedVehicles: state.stats.completed,
    avgWaitSec: Number(avgWaitSec.toFixed(2)),
    avgQueue: Number(avgQueue.toFixed(2)),
    durationSec: Number(state.elapsedTime.toFixed(1)),
    safety: { overlaps, boxConflicts, greenConflicts },
  };
}

function formatComparison(density) {
  const fixed = runIsolatedTrial(density, 'fixed');
  const adaptive = runIsolatedTrial(density, 'adaptive');

  // Verify determinism across repeat run (same seed => identical metrics)
  const repeatAdaptive = runIsolatedTrial(density, 'adaptive');
  const deterministic =
    repeatAdaptive.avgWaitSec === adaptive.avgWaitSec &&
    repeatAdaptive.avgQueue === adaptive.avgQueue &&
    repeatAdaptive.exitedVehicles === adaptive.exitedVehicles;

  const waitEval = evaluateMetricChange(fixed.avgWaitSec, adaptive.avgWaitSec, true);
  const queueEval = evaluateMetricChange(fixed.avgQueue, adaptive.avgQueue, true);
  const exitedEval = evaluateMetricChange(
    fixed.exitedVehicles,
    adaptive.exitedVehicles,
    false,
  );

  return {
    density,
    deterministic,
    matchedStartCount: fixed.initialVehicleCount === adaptive.initialVehicleCount,
    initialVehicleCount: fixed.initialVehicleCount,
    fixed,
    adaptive,
    metrics: [
      {
        name: 'Average Waiting Time (s)',
        fixed: fixed.avgWaitSec.toFixed(2),
        adaptive: adaptive.avgWaitSec.toFixed(2),
        changePct: waitEval.changePct,
        outcome: waitEval.outcome,
      },
      {
        name: 'Average Queue Length (veh)',
        fixed: fixed.avgQueue.toFixed(2),
        adaptive: adaptive.avgQueue.toFixed(2),
        changePct: queueEval.changePct,
        outcome: queueEval.outcome,
      },
      {
        name: 'Vehicles Exited (count)',
        fixed: String(fixed.exitedVehicles),
        adaptive: String(adaptive.exitedVehicles),
        changePct: exitedEval.changePct,
        outcome: exitedEval.outcome,
      },
    ],
  };
}

// Verify zero-baseline handling explicitly
const zeroBaselineCheck = evaluateMetricChange(0, 5, true);
if (zeroBaselineCheck.changePct !== 'N/A') {
  throw new Error(`Expected 'N/A' for zero baseline, got ${zeroBaselineCheck.changePct}`);
}

const results = TRAFFIC_LEVELS.map(formatComparison);

console.log('\n=== G02 Step 6 Performance Test Report ===');
console.log(
  `Seed: ${TEST_CONFIG.seed} | Duration: ${TEST_CONFIG.durationSec}s | Step: ${(TEST_CONFIG.dt * 1000).toFixed(1)}ms | Zero-baseline check: ${zeroBaselineCheck.changePct} (${zeroBaselineCheck.outcome})\n`,
);

for (const res of results) {
  const title = res.density.charAt(0).toUpperCase() + res.density.slice(1);
  console.log(`--- ${title} Traffic (initial vehicles: ${res.initialVehicleCount}, matched: ${res.matchedStartCount}, deterministic: ${res.deterministic}) ---`);
  console.table(res.metrics);
  console.log('  Safety (Fixed):   ', res.fixed.safety);
  console.log('  Safety (Adaptive):', res.adaptive.safety, '\n');
}

// Write standalone Markdown report (outside src/ so the main dashboard is untouched)
const reportDir = path.resolve('reports');
fs.mkdirSync(reportDir, { recursive: true });
const reportPath = path.join(reportDir, 'step6-performance-report.md');

const mdLines = [
  '# G02 Step 6 — Performance Test Report',
  '',
  'Isolated, deterministic simulation comparison between **Fixed Timing** and **Adaptive Timing** across Low, Medium, and High Traffic.',
  '',
  `- **Seed:** \`${TEST_CONFIG.seed}\` (identical initial vehicles, arrival schedule, types, and speeds for both trials)`,
  `- **Simulated Duration:** \`${TEST_CONFIG.durationSec}s\` per trial (\`dt = 1/30s\`, sampled at 5 Hz)`,
  `- **Zero-Baseline Handling:** \`evaluateMetricChange(0, 5, true)\` → \`${zeroBaselineCheck.changePct}\` (${zeroBaselineCheck.outcome})`,
  `- **Live Dashboard Impact:** None (runs completely headless in Node via \`npm run test:perf\`)`,
  '',
];

for (const res of results) {
  const title = res.density.charAt(0).toUpperCase() + res.density.slice(1);
  mdLines.push(`## ${title} Traffic`);
  mdLines.push('');
  mdLines.push(
    `Initial vehicles: \`${res.initialVehicleCount}\` · Matched start: \`${res.matchedStartCount}\` · Deterministic: \`${res.deterministic}\``,
  );
  mdLines.push('');
  mdLines.push('| Metric | Fixed Timing | Adaptive Timing | Change (%) | Outcome |');
  mdLines.push('| --- | ---: | ---: | ---: | --- |');
  for (const m of res.metrics) {
    mdLines.push(`| ${m.name} | ${m.fixed} | ${m.adaptive} | ${m.changePct} | **${m.outcome}** |`);
  }
  mdLines.push('');
  mdLines.push(
    `Safety checks — Fixed: \`overlaps=${res.fixed.safety.overlaps}, boxConflicts=${res.fixed.safety.boxConflicts}, greenConflicts=${res.fixed.safety.greenConflicts}\` · Adaptive: \`overlaps=${res.adaptive.safety.overlaps}, boxConflicts=${res.adaptive.safety.boxConflicts}, greenConflicts=${res.adaptive.safety.greenConflicts}\``,
  );
  mdLines.push('');
}

fs.writeFileSync(reportPath, mdLines.join('\n'), 'utf8');
console.log(`Saved report to: ${reportPath}`);
