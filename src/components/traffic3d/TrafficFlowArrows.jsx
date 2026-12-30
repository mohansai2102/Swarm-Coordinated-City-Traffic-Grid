import { useMemo } from 'react';
import * as THREE from 'three';
import { ROAD } from './sceneConfig';

const FLOW_COLORS = {
  Low: '#10b981', // Green
  Medium: '#eab308', // Yellow
  High: '#ef4444', // Red
};

function createChevronGeometry() {
  const shape = new THREE.Shape();
  // Points along +X when rotated onto XZ ground plane
  shape.moveTo(-0.55, -0.58);
  shape.lineTo(0.18, 0);
  shape.lineTo(-0.55, 0.58);
  shape.lineTo(-0.2, 0.58);
  shape.lineTo(0.56, 0);
  shape.lineTo(-0.2, -0.58);
  shape.closePath();

  const geom = new THREE.ShapeGeometry(shape);
  geom.rotateX(-Math.PI / 2);
  return geom;
}

/**
 * Optional ground-level directional traffic-flow chevrons on every approach lane.
 * Colors come strictly from the existing live `detection` simulation snapshot
 * (zero random values), kept visually separate from overhead signal heads.
 */
export default function TrafficFlowArrows({ detection, visible = true }) {
  const chevronGeom = useMemo(() => createChevronGeometry(), []);

  if (!visible || !detection?.approaches) return null;

  const y = ROAD.markingY + 0.012;

  return (
    <group name="traffic-flow-arrows">
      {Object.values(detection.approaches).map((approach) => {
        const color = FLOW_COLORS[approach.densityLevel] ?? FLOW_COLORS.Low;
        const isEw = approach.axis === 'ew';
        // Compute Y rotation so chevron tip (+X) points in Indian LHT lane direction
        const rotY = isEw
          ? approach.dir === 1
            ? 0
            : Math.PI
          : approach.dir === 1
            ? -Math.PI / 2
            : Math.PI / 2;

        return approach.lanes.map((lz) => {
          const offsets = [-3.6, 0, 3.6];
          return offsets.map((offset) => {
            const px = isEw ? lz.x + offset * approach.dir : lz.x;
            const pz = isEw ? lz.z : lz.z + offset * approach.dir;

            return (
              <mesh
                key={`fa-${approach.id}-${lz.laneId}-${offset}`}
                geometry={chevronGeom}
                position={[px, y, pz]}
                rotation={[0, rotY, 0]}
                scale={[1.05, 1, 0.85]}
                renderOrder={3}
              >
                <meshBasicMaterial
                  color={color}
                  transparent
                  opacity={0.78}
                  depthWrite={false}
                />
              </mesh>
            );
          });
        });
      })}
    </group>
  );
}
