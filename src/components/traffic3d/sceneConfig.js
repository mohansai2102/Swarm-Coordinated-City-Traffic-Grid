/**
 * Shared constants, coordinates, and dark Tesla-inspired palette for the
 * Step 5.5 expanded Indian-road 3D corridor scene.
 */

export const DEFAULT_CAMERA = {
  position: [0, 52, 78],
  target: [0, 0, -1],
  fov: 38,
};

export const PALETTE = {
  background: '#1c2431',
  ground: '#2d3542',
  gridMajor: '#424e60',
  gridMinor: '#343e4d',
  asphalt: '#3c434d',
  junctionAsphalt: '#373e48',
  footpath: '#949ca8',
  footpathRim: '#afb7c2',
  median: '#6f7785',
  kerbYellow: '#d6a336',
  kerbDark: '#333b47',
  laneWhite: '#f1f5f9',
  stopLine: '#f8fafc',
  accentAmber: '#e0a938',
  buildingBase: ['#8a929e', '#a3998b', '#747e8d', '#968f85'],
  buildingTrim: '#5c6573',
  windowCool: '#60a5fa',
  windowWarm: '#e0a94f',
  poleMetal: '#475569',
  poleDark: '#1e293b',
  signalRed: '#f43f5e',
  signalAmber: '#f59e0b',
  signalGreen: '#10b981',
  treeFoliage: ['#386b43', '#437a4e', '#2f5c3a'],
  treeTrunk: '#594233',
  awningColors: ['#9e3a3e', '#2a6f7f', '#9c7328', '#336b53', '#4c517d'],
};

export const ROAD = {
  asphaltTopY: 0.04,
  asphaltHeight: 0.08,
  markingY: 0.056,
  footpathHeight: 0.22,
  medianHeight: 0.2,
  medianWidth: 0.62,
  mainHalfWidth: 5.2, // Total arterial width: 10.4 (2 lanes each way + median)
  crossHalfWidth: 4.2, // Total cross-street width: 8.4 (2 lanes each way)
  corridorHalfLength: 58, // X spans -58 to +58 (116 total)
  crossHalfLength: 26, // Z spans -26 to +26 (52 total)
  zebraOffsetFromCenter: 6.3, // X distance from junction center for arterial zebra
  crossZebraOffset: 6.7, // Z distance from junction center for cross-street zebra
};

/**
 * Three four-way junctions separated along the East–West Indian arterial road.
 * Spacing: 38 units center-to-center (29.6 units between junction box edges).
 */
export const JUNCTIONS_3D = [
  {
    id: 'J-01',
    label: 'J1',
    x: -38,
    z: 0,
    staticSignal: 'green',
  },
  {
    id: 'J-02',
    label: 'J2',
    x: 0,
    z: 0,
    staticSignal: 'amber',
  },
  {
    id: 'J-03',
    label: 'J3',
    x: 38,
    z: 0,
    staticSignal: 'red',
  },
];

/**
 * X-ranges between junctions (and outer stubs) for medians, markings, shops, and trees.
 */
export const ARTERIAL_BLOCKS = [
  { xMin: -ROAD.corridorHalfLength, xMax: -38 - ROAD.crossHalfWidth, id: 'west' },
  { xMin: -38 + ROAD.crossHalfWidth, xMax: 0 - ROAD.crossHalfWidth, id: 'mid-west' },
  { xMin: 0 + ROAD.crossHalfWidth, xMax: 38 - ROAD.crossHalfWidth, id: 'mid-east' },
  { xMin: 38 + ROAD.crossHalfWidth, xMax: ROAD.corridorHalfLength, id: 'east' },
];
