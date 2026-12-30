import { ROAD } from './sceneConfig';

const OVERLAY_COLORS = {
  Low: '#10b981', // Green
  Medium: '#eab308', // Yellow
  High: '#ef4444', // Red
};

const OVERLAY_OPACITY = {
  Low: 0.24,
  Medium: 0.34,
  High: 0.44,
};

/**
 * Translucent ground-level congestion overlay seated on each of the 12 road
 * approaches (y sits strictly between asphalt 0.04 and lane markings 0.056).
 * Kept visually separate from overhead traffic signal lenses.
 */
export default function CongestionOverlay({ detection }) {
  const approaches = detection?.approaches;
  if (!approaches) return null;

  const y = (ROAD.asphaltTopY + ROAD.markingY) / 2;

  return (
    <group name="congestion-overlay">
      {Object.values(approaches).map((approach) => {
        const color = OVERLAY_COLORS[approach.densityLevel] ?? OVERLAY_COLORS.Low;
        const opacity = OVERLAY_OPACITY[approach.densityLevel] ?? 0.24;

        return approach.lanes.map((lz) => (
          <mesh
            key={`${approach.id}-${lz.laneId}`}
            position={[lz.x, y, lz.z]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={1}
          >
            <planeGeometry args={[lz.sizeX, lz.sizeZ]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={opacity}
              depthWrite={false}
            />
          </mesh>
        ));
      })}
    </group>
  );
}
