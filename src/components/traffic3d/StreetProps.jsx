import { useMemo } from 'react';
import { JUNCTIONS_3D, PALETTE, ROAD } from './sceneConfig';
import { getProceduralTextures } from './proceduralTextures';

/**
 * Richer Indian-style roadside tree (neem / rain tree silhouette) with soil pit,
 * branching trunk fork, and layered low-poly matte-emerald foliage.
 */
function Tree({ x, z, scale = 1, variant = 0 }) {
  const leafMain = PALETTE.treeFoliage[variant % PALETTE.treeFoliage.length];
  const leafAlt = PALETTE.treeFoliage[(variant + 1) % PALETTE.treeFoliage.length];
  const leafHighlight = '#4d8c57';

  return (
    <group position={[x, ROAD.footpathHeight, z]} scale={scale}>
      {/* Circular stone kerb pit */}
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[0.62, 0.68, 0.12, 8]} />
        <meshStandardMaterial color="#7b8594" roughness={0.88} />
      </mesh>
      {/* Dark soil bed */}
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 0.06, 8]} />
        <meshStandardMaterial color="#423326" roughness={1} />
      </mesh>
      {/* Tapered main trunk & slight branch fork */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.22, 2.2, 7]} />
        <meshStandardMaterial color={PALETTE.treeTrunk} roughness={0.95} />
      </mesh>
      <mesh position={[0.26, 2.0, -0.14]} rotation={[0.12, 0, -0.52]}>
        <cylinderGeometry args={[0.06, 0.1, 0.85, 6]} />
        <meshStandardMaterial color={PALETTE.treeTrunk} roughness={0.95} />
      </mesh>
      {/* Layered canopy clusters */}
      <mesh position={[0, 2.55, 0]} castShadow>
        <dodecahedronGeometry args={[1.18, 0]} />
        <meshStandardMaterial color={leafMain} roughness={0.88} />
      </mesh>
      <mesh position={[0.5, 2.95, -0.28]} castShadow>
        <dodecahedronGeometry args={[0.8, 0]} />
        <meshStandardMaterial color={leafAlt} roughness={0.88} />
      </mesh>
      <mesh position={[-0.45, 2.82, 0.34]}>
        <dodecahedronGeometry args={[0.72, 0]} />
        <meshStandardMaterial color={leafHighlight} roughness={0.86} />
      </mesh>
      <mesh position={[0.1, 3.35, 0.12]}>
        <dodecahedronGeometry args={[0.58, 0]} />
        <meshStandardMaterial color={leafAlt} roughness={0.86} />
      </mesh>
    </group>
  );
}

/**
 * Dual-arm median LED streetlight with soft radial ground light pool decals
 * (zero dynamic point lights = effortless 60 FPS).
 */
function MedianLamp({ x, lightPoolTex }) {
  return (
    <group position={[x, ROAD.medianHeight, 0]}>
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.16, 0.22, 0.28, 8]} />
        <meshStandardMaterial color="#1f2937" roughness={0.6} metalness={0.6} />
      </mesh>
      <mesh position={[0, 2.85, 0]}>
        <cylinderGeometry args={[0.055, 0.085, 5.7, 8]} />
        <meshStandardMaterial color="#2f3e54" roughness={0.44} metalness={0.75} />
      </mesh>
      {/* Curved-feel twin bracket */}
      <mesh position={[0, 5.62, 0]}>
        <boxGeometry args={[0.14, 0.09, 2.95]} />
        <meshStandardMaterial color="#2f3e54" roughness={0.4} metalness={0.76} />
      </mesh>
      <mesh position={[0, 5.54, -1.32]}>
        <boxGeometry args={[0.26, 0.05, 0.44]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[0, 5.54, 1.32]}>
        <boxGeometry args={[0.26, 0.05, 0.44]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={1.5} />
      </mesh>
      {/* Soft road light-pool decals */}
      {lightPoolTex && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, ROAD.asphaltTopY - ROAD.medianHeight + 0.015, -2.5]}>
            <planeGeometry args={[7.5, 5.6]} />
            <meshBasicMaterial map={lightPoolTex} transparent depthWrite={false} opacity={0.7} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, ROAD.asphaltTopY - ROAD.medianHeight + 0.015, 2.5]}>
            <planeGeometry args={[7.5, 5.6]} />
            <meshBasicMaterial map={lightPoolTex} transparent depthWrite={false} opacity={0.7} />
          </mesh>
        </>
      )}
    </group>
  );
}

function FootpathLamp({ x, z, faceZ }) {
  return (
    <group position={[x, ROAD.footpathHeight, z]}>
      <mesh position={[0, 2.45, 0]}>
        <cylinderGeometry args={[0.05, 0.075, 4.9, 8]} />
        <meshStandardMaterial color="#2b384b" roughness={0.48} metalness={0.72} />
      </mesh>
      <mesh position={[0, 4.86, faceZ * 0.62]}>
        <boxGeometry args={[0.14, 0.07, 1.3]} />
        <meshStandardMaterial color="#2b384b" roughness={0.4} metalness={0.76} />
      </mesh>
      <mesh position={[0, 4.8, faceZ * 1.1]}>
        <boxGeometry args={[0.22, 0.04, 0.36]} />
        <meshStandardMaterial color="#fef3c7" emissive="#f5c97a" emissiveIntensity={1.15} />
      </mesh>
    </group>
  );
}

/**
 * Small protective footpath corner bollard keeping pedestrians clear of junction turns.
 */
function Bollard({ x, z }) {
  return (
    <group position={[x, ROAD.footpathHeight, z]}>
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.08, 0.095, 0.64, 8]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.65} />
      </mesh>
      <mesh position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.086, 0.086, 0.1, 8]} />
        <meshStandardMaterial color="#d9a441" emissive="#d9a441" emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

const TREE_PLACEMENTS = [
  { x: -51.5, z: -6.9, scale: 0.92, variant: 0 },
  { x: -46.8, z: 6.9, scale: 0.85, variant: 1 },
  { x: -27.5, z: -6.9, scale: 0.95, variant: 1 },
  { x: -19.0, z: -6.9, scale: 0.88, variant: 2 },
  { x: -10.5, z: -6.9, scale: 0.92, variant: 0 },
  { x: -25.2, z: 7.0, scale: 0.78, variant: 2 },
  { x: -13.2, z: 7.0, scale: 0.82, variant: 0 },
  { x: 10.5, z: -6.9, scale: 0.94, variant: 0 },
  { x: 19.0, z: -6.9, scale: 0.86, variant: 1 },
  { x: 27.5, z: -6.9, scale: 0.96, variant: 2 },
  { x: 13.5, z: 7.0, scale: 0.8, variant: 1 },
  { x: 25.0, z: 7.0, scale: 0.76, variant: 0 },
  { x: 51.2, z: -6.9, scale: 0.9, variant: 2 },
  { x: 47.0, z: 6.9, scale: 0.86, variant: 1 },
];

const MEDIAN_LAMP_X = [-51, -24, -14, 14, 24, 51];

const FOOTPATH_LAMPS = [
  { x: -29.5, z: 6.3, faceZ: -1 },
  { x: -19.0, z: 6.3, faceZ: -1 },
  { x: -8.5, z: 6.3, faceZ: -1 },
  { x: 8.5, z: 6.3, faceZ: -1 },
  { x: 19.0, z: 6.3, faceZ: -1 },
  { x: 29.5, z: 6.3, faceZ: -1 },
];

export default function StreetProps() {
  const textures = useMemo(() => getProceduralTextures(), []);

  return (
    <group name="street-props">
      {TREE_PLACEMENTS.map((tree, idx) => (
        <Tree key={`tree-${idx}`} {...tree} />
      ))}
      {MEDIAN_LAMP_X.map((x) => (
        <MedianLamp key={`mlamp-${x}`} x={x} lightPoolTex={textures?.lightPool ?? null} />
      ))}
      {FOOTPATH_LAMPS.map((lamp, idx) => (
        <FootpathLamp key={`flamp-${idx}`} {...lamp} />
      ))}
      {/* Corner bollards framing each junction sidewalk */}
      {JUNCTIONS_3D.map((j) => (
        <group key={`bollards-${j.id}`}>
          <Bollard x={j.x - 4.75} z={-5.75} />
          <Bollard x={j.x + 4.75} z={-5.75} />
          <Bollard x={j.x - 4.75} z={5.75} />
          <Bollard x={j.x + 4.75} z={5.75} />
        </group>
      ))}
    </group>
  );
}
