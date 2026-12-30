import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { JUNCTIONS_3D, ROAD } from './sceneConfig';

const FOOTPATH_Y = ROAD.footpathHeight;
const ROAD_Y = ROAD.asphaltTopY + 0.01;

const SHIRT_COLORS = [
  '#2563eb',
  '#dc2626',
  '#0f766e',
  '#d97706',
  '#e2e8f0',
  '#6366f1',
  '#15803d',
  '#be185d',
];
const PANT_COLORS = ['#1e293b', '#334155', '#3b332b', '#172554', '#27272a'];
const SKIN_COLORS = ['#d4a373', '#c68c5c', '#e0b38c', '#b57b4e'];

function HumanFigure({ shirtColor, pantColor, skinColor, scale = 1, refs }) {
  return (
    <group scale={scale}>
      <group
        position={[0, 0.72, -0.09]}
        ref={(el) => {
          refs.leftLeg = el;
        }}
      >
        <mesh position={[0, -0.34, 0]} castShadow>
          <boxGeometry args={[0.14, 0.68, 0.14]} />
          <meshStandardMaterial color={pantColor} roughness={0.85} />
        </mesh>
      </group>
      <group
        position={[0, 0.72, 0.09]}
        ref={(el) => {
          refs.rightLeg = el;
        }}
      >
        <mesh position={[0, -0.34, 0]} castShadow>
          <boxGeometry args={[0.14, 0.68, 0.14]} />
          <meshStandardMaterial color={pantColor} roughness={0.85} />
        </mesh>
      </group>

      <mesh position={[0, 1.04, 0]} castShadow>
        <boxGeometry args={[0.24, 0.6, 0.38]} />
        <meshStandardMaterial color={shirtColor} roughness={0.78} />
      </mesh>

      <group
        position={[0, 1.28, -0.24]}
        ref={(el) => {
          refs.leftArm = el;
        }}
      >
        <mesh position={[0, -0.24, 0]}>
          <boxGeometry args={[0.11, 0.48, 0.11]} />
          <meshStandardMaterial color={shirtColor} roughness={0.78} />
        </mesh>
      </group>
      <group
        position={[0, 1.28, 0.24]}
        ref={(el) => {
          refs.rightArm = el;
        }}
      >
        <mesh position={[0, -0.24, 0]}>
          <boxGeometry args={[0.11, 0.48, 0.11]} />
          <meshStandardMaterial color={shirtColor} roughness={0.78} />
        </mesh>
      </group>

      <mesh position={[0, 1.5, 0]} castShadow>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial color={skinColor} roughness={0.72} />
      </mesh>
      <mesh position={[-0.02, 1.56, 0]}>
        <sphereGeometry args={[0.155, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color="#1f1b18" roughness={0.9} />
      </mesh>
    </group>
  );
}

function nextRestDuration(seed) {
  // Natural uneven pause between crossings (8s to 20s) so NPCs don't pace endlessly
  return 8 + ((Math.sin(seed * 12.9898) * 43758.5453) % 1 + 1) % 1 * 12;
}

function buildInitialPedestrians() {
  const walkers = [];
  let idx = 0;

  const makeStyle = () => {
    const s = {
      shirtColor: SHIRT_COLORS[idx % SHIRT_COLORS.length],
      pantColor: PANT_COLORS[(idx * 3) % PANT_COLORS.length],
      skinColor: SKIN_COLORS[(idx * 5) % SKIN_COLORS.length],
      scale: 0.94 + (idx % 4) * 0.04,
      phase: idx * 1.15,
    };
    idx += 1;
    return s;
  };

  // Sidewalk strollers patrolling safely along north & south footpath aprons
  const sidewalkRoutes = [
    { axis: 'x', fixed: -6.0, min: -55, max: -43.5, speed: 1.45, dir: 1, t: 0.2 },
    { axis: 'x', fixed: 6.0, min: -55, max: -43.5, speed: 1.35, dir: -1, t: 0.7 },
    { axis: 'x', fixed: -6.0, min: -32.5, max: -5.5, speed: 1.5, dir: 1, t: 0.15 },
    { axis: 'x', fixed: -6.1, min: -32.5, max: -5.5, speed: 1.32, dir: -1, t: 0.6 },
    { axis: 'x', fixed: -6.0, min: -32.5, max: -5.5, speed: 1.42, dir: 1, t: 0.85 },
    { axis: 'x', fixed: 6.0, min: -32.5, max: -5.5, speed: 1.38, dir: -1, t: 0.3 },
    { axis: 'x', fixed: 6.1, min: -32.5, max: -5.5, speed: 1.48, dir: 1, t: 0.75 },
    { axis: 'x', fixed: -6.0, min: 5.5, max: 32.5, speed: 1.4, dir: -1, t: 0.2 },
    { axis: 'x', fixed: -6.1, min: 5.5, max: 32.5, speed: 1.52, dir: 1, t: 0.55 },
    { axis: 'x', fixed: -6.0, min: 5.5, max: 32.5, speed: 1.35, dir: -1, t: 0.9 },
    { axis: 'x', fixed: 6.0, min: 5.5, max: 32.5, speed: 1.44, dir: 1, t: 0.25 },
    { axis: 'x', fixed: 6.1, min: 5.5, max: 32.5, speed: 1.36, dir: -1, t: 0.72 },
    { axis: 'x', fixed: -6.0, min: 43.5, max: 55, speed: 1.4, dir: 1, t: 0.4 },
    { axis: 'x', fixed: 6.0, min: 43.5, max: 55, speed: 1.3, dir: -1, t: 0.6 },
    { axis: 'z', fixed: -4.9, min: -18, max: -8.5, speed: 1.25, dir: 1, t: 0.3 },
    { axis: 'z', fixed: 4.9, min: 8.5, max: 18, speed: 1.3, dir: -1, t: 0.5 },
  ];

  for (const r of sidewalkRoutes) {
    walkers.push({
      id: `sw-${idx}`,
      kind: 'sidewalk',
      axis: r.axis,
      fixed: r.fixed,
      min: r.min,
      max: r.max,
      pos: r.min + (r.max - r.min) * r.t,
      dir: r.dir,
      speed: r.speed,
      ...makeStyle(),
    });
  }

  // Zebra-crossing NPCs: demand-based (rest on curb, cross only occasionally on a safe red)
  for (let jIdx = 0; jIdx < JUNCTIONS_3D.length; jIdx += 1) {
    const j = JUNCTIONS_3D[jIdx];

    // West arterial zebra (crosses when vehicles E–W are red & N–S green has enough time left)
    walkers.push({
      id: `zw-eb-${j.id}-a`,
      kind: 'zebra',
      junctionId: j.id,
      safeAxis: 'ew',
      safeGreenPhase: 'ns-green',
      axis: 'z',
      fixed: j.x - ROAD.zebraOffsetFromCenter + 0.3,
      min: -5.85,
      max: 5.85,
      pos: -5.85,
      dir: 1,
      speed: 2.05,
      state: 'idle', // 'idle' | 'crossing' | 'clearing'
      cooldown: 1.5 + jIdx * 5.0,
      crossCount: 1 + jIdx * 3,
      ...makeStyle(),
    });

    // North cross-street zebra (crosses when vehicles N–S are red & E–W green has enough time left)
    walkers.push({
      id: `zw-ns-${j.id}`,
      kind: 'zebra',
      junctionId: j.id,
      safeAxis: 'ns',
      safeGreenPhase: 'ew-green',
      axis: 'x',
      fixed: -ROAD.crossZebraOffset,
      min: j.x - 4.95,
      max: j.x + 4.95,
      pos: j.x - 4.95,
      dir: 1,
      speed: 2.0,
      state: 'idle',
      cooldown: 6.0 + jIdx * 4.5,
      crossCount: 7 + jIdx * 5,
      ...makeStyle(),
    });
  }

  return walkers;
}

/**
 * Animated walking human pedestrians patrolling footpaths and crossing zebra
 * crossings naturally on demand:
 * - Zero teleporting: if already crossing when the safe phase ends/turns yellow,
 *   they smoothly walk off to the nearest footpath curb.
 * - Demand-based: after reaching the opposite curb, they rest naturally on the
 *   footpath instead of endlessly pacing back and forth.
 * - Never start crossing during vehicle green or yellow.
 */
export default function Pedestrians({ signalStates, isRunning = true }) {
  const walkersRef = useRef(null);
  const groupRefs = useRef(new Map());
  const limbRefs = useRef(new Map());

  if (!walkersRef.current) {
    walkersRef.current = buildInitialPedestrians();
  }

  useFrame((_, rawDelta) => {
    const dt = Math.min(Math.max(rawDelta, 0), 0.05);
    const walkers = walkersRef.current;

    for (const w of walkers) {
      let moving = isRunning;

      if (isRunning) {
        if (w.kind === 'sidewalk') {
          w.pos += w.dir * w.speed * dt;
          if (w.pos >= w.max) {
            w.pos = w.max;
            w.dir = -1;
          } else if (w.pos <= w.min) {
            w.pos = w.min;
            w.dir = 1;
          }
        } else {
          const sigInfo = signalStates?.[w.junctionId];
          const roadSignal = sigInfo?.[w.safeAxis] ?? 'red';
          const phaseKey = sigInfo?.phaseKey ?? '';
          const remaining = sigInfo?.remaining ?? 0;

          // Safe window to START crossing: vehicles stopped on red AND enough time left
          const crossingLength = w.max - w.min;
          const timeNeeded = crossingLength / w.speed + 1.2;
          const safeToStart =
            roadSignal === 'red' &&
            phaseKey === w.safeGreenPhase &&
            remaining >= timeNeeded;

          if (w.state === 'idle') {
            w.cooldown = Math.max(0, w.cooldown - dt);
            if (w.cooldown <= 0 && safeToStart) {
              w.state = 'crossing';
              // Walk toward opposite curb
              w.dir = w.pos <= w.min + 0.05 ? 1 : -1;
              moving = true;
            } else {
              moving = false;
            }
          } else if (w.state === 'crossing') {
            // Stop starting/continuing mid-cross if the safe opposing green ends (turns yellow!)
            if (phaseKey !== w.safeGreenPhase) {
              w.state = 'clearing';
              // Smoothly walk toward whichever curb is closest (no teleport!)
              w.dir =
                Math.abs(w.pos - w.min) <= Math.abs(w.pos - w.max) ? -1 : 1;
            }
            const stepSpeed = w.state === 'clearing' ? w.speed * 1.9 : w.speed;
            w.pos += w.dir * stepSpeed * dt;
            moving = true;

            if (w.pos >= w.max) {
              w.pos = w.max;
              w.dir = -1;
              w.state = 'idle';
              w.crossCount += 1;
              w.cooldown = nextRestDuration(w.crossCount);
              moving = false;
            } else if (w.pos <= w.min) {
              w.pos = w.min;
              w.dir = 1;
              w.state = 'idle';
              w.crossCount += 1;
              w.cooldown = nextRestDuration(w.crossCount);
              moving = false;
            }
          } else if (w.state === 'clearing') {
            // Smooth brisk exit onto nearest footpath curb (never teleports)
            w.pos += w.dir * (w.speed * 1.9) * dt;
            moving = true;

            if (w.pos >= w.max) {
              w.pos = w.max;
              w.dir = -1;
              w.state = 'idle';
              w.crossCount += 1;
              w.cooldown = nextRestDuration(w.crossCount);
              moving = false;
            } else if (w.pos <= w.min) {
              w.pos = w.min;
              w.dir = 1;
              w.state = 'idle';
              w.crossCount += 1;
              w.cooldown = nextRestDuration(w.crossCount);
              moving = false;
            }
          }
        }
      }

      if (moving) {
        w.phase += dt * (w.state === 'clearing' ? w.speed * 7.5 : w.speed * 5.2);
      }

      const obj = groupRefs.current.get(w.id);
      if (obj) {
        const isOnRoad =
          w.kind === 'zebra' &&
          (w.axis === 'z'
            ? Math.abs(w.pos) < 5.2
            : Math.abs(w.pos - (w.min + w.max) / 2) < 4.2);
        const y = isOnRoad ? ROAD_Y : FOOTPATH_Y;

        if (w.axis === 'x') {
          obj.position.set(w.pos, y, w.fixed);
          obj.rotation.y = w.dir === 1 ? 0 : Math.PI;
        } else {
          obj.position.set(w.fixed, y, w.pos);
          obj.rotation.y = w.dir === 1 ? -Math.PI / 2 : Math.PI / 2;
        }
      }

      const limbs = limbRefs.current.get(w.id);
      if (limbs) {
        const swing = moving ? Math.sin(w.phase) * 0.55 : 0;
        if (limbs.leftLeg) limbs.leftLeg.rotation.z = swing;
        if (limbs.rightLeg) limbs.rightLeg.rotation.z = -swing;
        if (limbs.leftArm) limbs.leftArm.rotation.z = -swing * 0.85;
        if (limbs.rightArm) limbs.rightArm.rotation.z = swing * 0.85;
      }
    }
  });

  return (
    <group name="walking-pedestrians">
      {walkersRef.current.map((w) => {
        let limbs = limbRefs.current.get(w.id);
        if (!limbs) {
          limbs = { leftLeg: null, rightLeg: null, leftArm: null, rightArm: null };
          limbRefs.current.set(w.id, limbs);
        }

        const initX = w.axis === 'x' ? w.pos : w.fixed;
        const initZ = w.axis === 'z' ? w.pos : w.fixed;

        return (
          <group
            key={w.id}
            position={[initX, FOOTPATH_Y, initZ]}
            ref={(el) => {
              if (el) groupRefs.current.set(w.id, el);
              else groupRefs.current.delete(w.id);
            }}
          >
            <HumanFigure
              shirtColor={w.shirtColor}
              pantColor={w.pantColor}
              skinColor={w.skinColor}
              scale={w.scale}
              refs={limbs}
            />
          </group>
        );
      })}
    </group>
  );
}
