/**
 * Static sample data for Step 1 of the G02 traffic coordination dashboard.
 * All values below are illustrative UI placeholders — no backend, live telemetry,
 * AI detection, 3D rendering, or traffic simulation is connected yet.
 */

export const DASHBOARD_META = {
  projectCode: 'G02',
  title: 'Swarm-Coordinated City Traffic Grid',
  subtitle: 'Corridor Control Dashboard · Step 1 UI Shell',
  corridorName: 'Sector G02 — Central Arterial (Sample)',
  dataBadge: 'SAMPLE DATA',
  snapshotLabel: 'Static Preview · 08:45 AM (Sample)',
  phaseTag: 'Step 1: Layout Shell',
};

export const FUTURE_MAP_MODULES = [
  { label: '3D Traffic Map', status: 'Planned' },
  { label: 'Live Backend Feed', status: 'Planned' },
  { label: 'AI Detection', status: 'Planned' },
  { label: 'Traffic Simulation', status: 'Planned' },
];

export const MAP_LAYER_SLOTS = [
  'Road Network',
  '3D Vehicles',
  'Signal Heads',
  'Swarm Links',
];

/**
 * Three sample junctions displayed in the right-side panel and referenced by
 * static schematic nodes inside the reserved 3D map placeholder.
 */
export const SAMPLE_JUNCTIONS = [
  {
    id: 'J-01',
    name: 'Central Plaza',
    corridor: 'Main St × 1st Ave',
    signalState: 'green', // 'green' | 'amber' | 'red'
    phaseLabel: 'N–S Green Phase',
    phaseRemainingSec: 28,
    coordinationMode: 'Swarm Sync',
    queueVehicles: 9,
    avgWaitSec: 31,
    throughputVph: 1640,
    congestionPercent: 34,
    congestionLevel: 'Low',
    schematicPos: { x: 24, y: 58 }, // percentage position inside static schematic SVG
  },
  {
    id: 'J-02',
    name: 'Tech Park Ave',
    corridor: 'Main St × Innovation Blvd',
    signalState: 'amber',
    phaseLabel: 'E–W Amber Transition',
    phaseRemainingSec: 4,
    coordinationMode: 'Offset Hold',
    queueVehicles: 14,
    avgWaitSec: 41,
    throughputVph: 1520,
    congestionPercent: 56,
    congestionLevel: 'Moderate',
    schematicPos: { x: 50, y: 42 },
  },
  {
    id: 'J-03',
    name: 'Harbor Junction',
    corridor: 'Main St × Dockside Pkwy',
    signalState: 'red',
    phaseLabel: 'N–S Red Hold',
    phaseRemainingSec: 17,
    coordinationMode: 'Queue Clear',
    queueVehicles: 19,
    avgWaitSec: 52,
    throughputVph: 1380,
    congestionPercent: 72,
    congestionLevel: 'Elevated',
    schematicPos: { x: 76, y: 56 },
  },
];

/**
 * Static before-and-after sample comparison metrics.
 * "before" represents an uncoordinated fixed-time baseline (sample).
 * "after" represents a hypothetical G02 swarm-coordinated target (sample).
 */
export const PERFORMANCE_METRICS = [
  {
    id: 'avg-wait',
    label: 'Average Wait Time',
    unit: 'sec',
    beforeValue: 58,
    afterValue: 34,
    beforeDisplay: '58s',
    afterDisplay: '34s',
    deltaDisplay: '−41%',
    deltaTone: 'positive',
    lowerIsBetter: true,
    note: 'Mean delay per vehicle across 3 junctions',
  },
  {
    id: 'throughput',
    label: 'Corridor Throughput',
    unit: 'veh/hr',
    beforeValue: 1240,
    afterValue: 1610,
    beforeDisplay: '1,240',
    afterDisplay: '1,610',
    deltaDisplay: '+30%',
    deltaTone: 'positive',
    lowerIsBetter: false,
    note: 'Combined hourly flow in sample corridor',
  },
  {
    id: 'queue-length',
    label: 'Avg Queue Length',
    unit: 'vehicles',
    beforeValue: 18,
    afterValue: 10,
    beforeDisplay: '18',
    afterDisplay: '10',
    deltaDisplay: '−44%',
    deltaTone: 'positive',
    lowerIsBetter: true,
    note: 'Average stopped vehicles per approach',
  },
  {
    id: 'stops-per-trip',
    label: 'Avg Stops per Trip',
    unit: 'stops',
    beforeValue: 3.4,
    afterValue: 1.7,
    beforeDisplay: '3.4',
    afterDisplay: '1.7',
    deltaDisplay: '−50%',
    deltaTone: 'positive',
    lowerIsBetter: true,
    note: 'Full stops traversing Sector G02',
  },
];
