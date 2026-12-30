/**
 * Reusable, framework-agnostic live traffic density detector (Step 4).
 *
 * Reads vehicle positions and speeds directly from the existing simulation state
 * (zero random metrics, zero secondary simulation).
 */

import { LANES } from './trafficSimulation.js';

export const DEFAULT_DETECTION_CONFIG = {
  stoppedSpeedThreshold: 0.6, // u/s — vehicles below this count as stopped/queued
  arterialZoneLength: 15.0, // spans generously along longer 38-unit corridor spacing
  crossZoneLength: 14.5,
  approachThresholds: {
    mediumCount: 2,
    highCount: 3,
    mediumQueue: 1,
    highQueue: 2,
  },
  junctionThresholds: {
    mediumTotalCount: 4,
    highTotalCount: 7,
    mediumTotalQueue: 2,
    highTotalQueue: 4,
  },
};

const JUNCTION_ORDER = ['J-01', 'J-02', 'J-03'];

const APPROACH_DEFS = [
  { key: 'EB', label: 'Eastbound', axis: 'ew', dir: 1 },
  { key: 'WB', label: 'Westbound', axis: 'ew', dir: -1 },
  { key: 'SB', label: 'Southbound', axis: 'ns', dir: 1 },
  { key: 'NB', label: 'Northbound', axis: 'ns', dir: -1 },
];

/**
 * Builds static geometric detection zone bounds for each of the 12 approaches
 * (4 approaches × 3 junctions) directly from `LANES`.
 */
export function getApproachZones(config = DEFAULT_DETECTION_CONFIG) {
  const zones = [];

  for (const junctionId of JUNCTION_ORDER) {
    for (const def of APPROACH_DEFS) {
      const matchingLanes = LANES.filter(
        (lane) => lane.axis === def.axis && lane.dir === def.dir,
      );

      const laneZones = [];
      for (const lane of matchingLanes) {
        const stop = lane.stops.find((st) => st.junctionId === junctionId);
        if (!stop) continue;

        const maxLen =
          lane.axis === 'ew' ? config.arterialZoneLength : config.crossZoneLength;
        const zoneEndS = stop.s;
        const zoneStartS = Math.max(0.5, zoneEndS - maxLen);

        // Compute world X/Z rectangle center & dimensions for 3D congestion overlay
        const sCenter = (zoneStartS + zoneEndS) / 2;
        const length = zoneEndS - zoneStartS;
        const isEw = lane.axis === 'ew';
        const centerWorld = lane.start + lane.dir * sCenter;

        laneZones.push({
          laneId: lane.id,
          zoneStartS,
          zoneEndS,
          x: isEw ? centerWorld : lane.fixed,
          z: isEw ? lane.fixed : centerWorld,
          sizeX: isEw ? length : 3.2,
          sizeZ: isEw ? 1.85 : length,
        });
      }

      if (laneZones.length > 0) {
        zones.push({
          id: `${junctionId}-${def.key}`,
          junctionId,
          approachKey: def.key,
          label: def.label,
          axis: def.axis,
          dir: def.dir,
          lanes: laneZones,
        });
      }
    }
  }

  return zones;
}

let cachedDefaultZones = null;

function resolveZones(config) {
  if (config === DEFAULT_DETECTION_CONFIG) {
    if (!cachedDefaultZones) {
      cachedDefaultZones = getApproachZones(DEFAULT_DETECTION_CONFIG);
    }
    return cachedDefaultZones;
  }
  return getApproachZones(config);
}

export function classifyDensity(count, queue, thresholds) {
  if (count >= thresholds.highCount || queue >= thresholds.highQueue) {
    return 'High';
  }
  if (count >= thresholds.mediumCount || queue >= thresholds.mediumQueue) {
    return 'Medium';
  }
  return 'Low';
}

function classifyJunctionDensity(totalCount, totalQueue, thresholds) {
  if (totalCount >= thresholds.highTotalCount || totalQueue >= thresholds.highTotalQueue) {
    return 'High';
  }
  if (
    totalCount >= thresholds.mediumTotalCount ||
    totalQueue >= thresholds.mediumTotalQueue
  ) {
    return 'Medium';
  }
  return 'Low';
}

/**
 * Computes real-time vehicle count, queue length, and congestion level for
 * every approach and junction directly from `simState.vehicles`.
 */
export function detectTrafficDensity(simState, config = DEFAULT_DETECTION_CONFIG) {
  const zones = resolveZones(config);

  const byJunction = {};
  for (const jId of JUNCTION_ORDER) {
    byJunction[jId] = {
      id: jId,
      totalVehicles: 0,
      totalQueue: 0,
      ewVehicles: 0,
      ewQueue: 0,
      ewAvgWaitSec: 0,
      ewMaxWaitSec: 0,
      nsVehicles: 0,
      nsQueue: 0,
      nsAvgWaitSec: 0,
      nsMaxWaitSec: 0,
      densityLevel: 'Low',
      loadPercent: 0,
      approaches: {},
    };
  }

  const ewWaitSums = Object.fromEntries(JUNCTION_ORDER.map((id) => [id, 0]));
  const nsWaitSums = Object.fromEntries(JUNCTION_ORDER.map((id) => [id, 0]));

  const vehicles = simState?.vehicles ?? [];
  const approaches = {};

  for (const zone of zones) {
    let vehicleCount = 0;
    let queueLength = 0;
    let waitSum = 0;
    let maxWaitSec = 0;

    for (const v of vehicles) {
      for (const lz of zone.lanes) {
        if (v.laneId !== lz.laneId) continue;
        // Count vehicle if its center/front lies within the approach detection zone
        const frontS = v.s + v.length / 2;
        if (frontS > lz.zoneStartS && v.s - v.length / 2 <= lz.zoneEndS) {
          vehicleCount += 1;
          const wt = v.waitTimeSec ?? 0;
          waitSum += wt;
          if (wt > maxWaitSec) maxWaitSec = wt;
          if (v.speed <= config.stoppedSpeedThreshold) {
            queueLength += 1;
          }
        }
        break;
      }
    }

    const avgWaitSec = vehicleCount > 0 ? Number((waitSum / vehicleCount).toFixed(1)) : 0;

    const densityLevel = classifyDensity(
      vehicleCount,
      queueLength,
      config.approachThresholds,
    );

    const record = {
      id: zone.id,
      junctionId: zone.junctionId,
      approachKey: zone.approachKey,
      label: zone.label,
      axis: zone.axis,
      dir: zone.dir,
      vehicleCount,
      queueLength,
      avgWaitSec,
      maxWaitSec: Number(maxWaitSec.toFixed(1)),
      densityLevel,
      lanes: zone.lanes,
    };

    approaches[zone.id] = record;

    const jRec = byJunction[zone.junctionId];
    jRec.approaches[zone.approachKey] = record;
    jRec.totalVehicles += vehicleCount;
    jRec.totalQueue += queueLength;
    if (zone.axis === 'ew') {
      jRec.ewVehicles += vehicleCount;
      jRec.ewQueue += queueLength;
      ewWaitSums[zone.junctionId] += waitSum;
      if (maxWaitSec > jRec.ewMaxWaitSec) jRec.ewMaxWaitSec = maxWaitSec;
    } else {
      jRec.nsVehicles += vehicleCount;
      jRec.nsQueue += queueLength;
      nsWaitSums[zone.junctionId] += waitSum;
      if (maxWaitSec > jRec.nsMaxWaitSec) jRec.nsMaxWaitSec = maxWaitSec;
    }
  }

  let corridorVehicles = 0;
  let corridorQueue = 0;

  for (const jId of JUNCTION_ORDER) {
    const jRec = byJunction[jId];
    jRec.ewAvgWaitSec =
      jRec.ewVehicles > 0 ? Number((ewWaitSums[jId] / jRec.ewVehicles).toFixed(1)) : 0;
    jRec.ewMaxWaitSec = Number(jRec.ewMaxWaitSec.toFixed(1));
    jRec.nsAvgWaitSec =
      jRec.nsVehicles > 0 ? Number((nsWaitSums[jId] / jRec.nsVehicles).toFixed(1)) : 0;
    jRec.nsMaxWaitSec = Number(jRec.nsMaxWaitSec.toFixed(1));
    jRec.densityLevel = classifyJunctionDensity(
      jRec.totalVehicles,
      jRec.totalQueue,
      config.junctionThresholds,
    );
    // Scaled visual load percentage based solely on actual detected vehicles & queues
    jRec.loadPercent = Math.min(
      100,
      Math.round((jRec.totalVehicles / 10) * 65 + (jRec.totalQueue / 6) * 35),
    );
    corridorVehicles += jRec.totalVehicles;
    corridorQueue += jRec.totalQueue;
  }

  return {
    timestamp: simState?.elapsedTime ?? 0,
    corridorVehicles,
    corridorQueue,
    avgApproachVehicles: Number((corridorVehicles / Math.max(1, zones.length)).toFixed(2)),
    byJunction,
    approaches,
  };
}
