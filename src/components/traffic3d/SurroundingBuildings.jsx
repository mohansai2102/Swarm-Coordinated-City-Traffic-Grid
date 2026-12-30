import { useMemo } from 'react';
import { PALETTE, ROAD } from './sceneConfig';
import { getProceduralTextures } from './proceduralTextures';

function WaterTank({ x, y, z, color = '#1f3a52' }) {
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.44, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.88, 10]} />
        <meshStandardMaterial color={color} roughness={0.62} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.28, 0.42, 0.12, 10]} />
        <meshStandardMaterial color="#2c5273" roughness={0.55} />
      </mesh>
    </group>
  );
}

function RooftopSolar({ x, y, z }) {
  return (
    <mesh position={[x, y, z]} rotation={[0.22, 0, 0]}>
      <boxGeometry args={[2.1, 0.06, 1.35]} />
      <meshStandardMaterial color="#132b4f" roughness={0.22} metalness={0.78} />
    </mesh>
  );
}

/**
 * Detailed Indian-style commercial / mixed-use building featuring procedural
 * window-grid facades, ground-floor shopfront shutters & warm glass displays,
 * sloped awnings, signboards, balcony railings/chajjas, rooftop solar & tanks.
 */
function IndianBuilding({
  x,
  z,
  width,
  depth,
  height,
  tone = 0,
  accent = 'cool',
  faceDir = 1,
  hasShop = true,
  awningIdx = 0,
  hasTank = false,
  hasSolar = false,
  textures,
}) {
  const awningColor = PALETTE.awningColors[awningIdx % PALETTE.awningColors.length];
  const facadeMap =
    accent === 'warm'
      ? textures?.facadeWarm
      : tone % 2 === 0
        ? textures?.facadeCool
        : textures?.facadeMixed;
  const upperFloors = Math.max(1, Math.min(4, Math.floor((height - 2.4) / 2.8)));
  const frontZ = faceDir * (depth / 2);

  return (
    <group position={[x, ROAD.footpathHeight, z]}>
      {/* Main building body with crisp procedural window-grid texture */}
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial
          color="#e2e8f0"
          map={facadeMap ?? null}
          roughness={0.76}
          metalness={0.22}
        />
      </mesh>

      {/* Solid ground-floor plinth base */}
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[width + 0.16, 0.5, depth + 0.16]} />
        <meshStandardMaterial color="#58616e" roughness={0.88} />
      </mesh>

      {/* Rooftop parapet coping */}
      <mesh position={[0, height + 0.22, 0]}>
        <boxGeometry args={[width + 0.22, 0.44, depth + 0.22]} />
        <meshStandardMaterial color="#677180" roughness={0.7} metalness={0.18} />
      </mesh>
      <mesh position={[0, height + 0.08, 0]}>
        <boxGeometry args={[width - 0.5, 0.16, depth - 0.5]} />
        <meshStandardMaterial color="#424a57" roughness={0.92} />
      </mesh>

      {/* Rooftop stair room / lift penthouse */}
      {height >= 7.5 && (
        <mesh position={[width * 0.2, height + 0.88, -depth * 0.18]} castShadow>
          <boxGeometry args={[width * 0.34, 1.38, depth * 0.32]} />
          <meshStandardMaterial color="#6b7585" roughness={0.75} metalness={0.15} />
        </mesh>
      )}

      {/* Rooftop water tank */}
      {hasTank && (
        <WaterTank
          x={-width * 0.24}
          y={height + 0.14}
          z={-depth * 0.18}
          color={tone % 2 === 0 ? '#1d3c57' : '#263447'}
        />
      )}

      {/* Optional rooftop solar panel */}
      {hasSolar && (
        <RooftopSolar x={width * 0.04} y={height + 0.35} z={depth * 0.18} />
      )}

      {/* Ground-floor Indian shopfront (glass bay + corrugated shutter + awning + signboard) */}
      {hasShop && (
        <group position={[0, 0, frontZ]}>
          {/* Shopfront step onto footpath */}
          <mesh position={[0, 0.12, faceDir * 0.28]}>
            <boxGeometry args={[width * 0.9, 0.24, 0.56]} />
            <meshStandardMaterial color="#838c99" roughness={0.85} />
          </mesh>
          {/* Textured shop display & shutter plane */}
          <mesh position={[0, 1.16, faceDir * 0.04]}>
            <boxGeometry args={[width * 0.88, 1.84, 0.08]} />
            <meshStandardMaterial
              color="#ffffff"
              map={textures?.shopfront ?? null}
              emissive="#c49448"
              emissiveMap={textures?.shopfront ?? null}
              emissiveIntensity={0.22}
              roughness={0.42}
            />
          </mesh>
          {/* Sloped shop awning */}
          <mesh
            position={[0, 2.16, faceDir * 0.62]}
            rotation={[faceDir * 0.24, 0, 0]}
            castShadow
          >
            <boxGeometry args={[width * 0.94, 0.12, 1.26]} />
            <meshStandardMaterial color={awningColor} roughness={0.72} metalness={0.1} />
          </mesh>
          {/* Signboard fascia */}
          <mesh position={[0, 2.66, faceDir * 0.09]}>
            <boxGeometry args={[width * 0.82, 0.44, 0.1]} />
            <meshStandardMaterial
              color={awningColor}
              roughness={0.48}
            />
          </mesh>
          {/* Crisp signboard trim accent */}
          <mesh position={[0, 2.66, faceDir * 0.145]}>
            <boxGeometry args={[width * 0.62, 0.12, 0.02]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* Cantilevered Indian balconies with thin dark railing bar */}
      {Array.from({ length: upperFloors }).map((_, idx) => {
        const y = 2.85 + ((idx + 1) / (upperFloors + 1)) * (height - 2.85);
        return (
          <group key={`bal-${idx}`}>
            <mesh position={[0, y - 0.36, frontZ + faceDir * 0.28]}>
              <boxGeometry args={[width * 0.84, 0.1, 0.56]} />
              <meshStandardMaterial color="#757f8e" roughness={0.72} />
            </mesh>
            <mesh position={[0, y - 0.04, frontZ + faceDir * 0.53]}>
              <boxGeometry args={[width * 0.84, 0.34, 0.05]} />
              <meshStandardMaterial color="#3c4654" roughness={0.55} metalness={0.35} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

const BUILDINGS_LAYOUT = [
  // North-West outer block
  { x: -50.2, z: -13.4, width: 10.6, depth: 8.0, height: 10.8, tone: 0, accent: 'cool', faceDir: 1, hasShop: true, awningIdx: 1, hasTank: true, hasSolar: true },
  { x: -50.0, z: -21.6, width: 8.4, depth: 4.8, height: 7.4, tone: 2, accent: 'warm', faceDir: 1, hasShop: false },

  // South-West outer block (low profile)
  { x: -50.5, z: 14.2, width: 9.6, depth: 7.6, height: 5.4, tone: 1, accent: 'warm', faceDir: -1, hasShop: true, awningIdx: 0, hasTank: true },

  // North mid-west block between J1 (-38) & J2 (0)
  { x: -26.8, z: -13.2, width: 8.8, depth: 7.8, height: 11.4, tone: 1, accent: 'warm', faceDir: 1, hasShop: true, awningIdx: 2, hasTank: true, hasSolar: true },
  { x: -16.8, z: -13.0, width: 8.2, depth: 7.6, height: 8.6, tone: 2, accent: 'cool', faceDir: 1, hasShop: true, awningIdx: 0, hasTank: true },
  { x: -8.8, z: -13.4, width: 6.2, depth: 7.4, height: 13.0, tone: 0, accent: 'cool', faceDir: 1, hasShop: true, awningIdx: 3 },
  { x: -19.2, z: -21.8, width: 12.2, depth: 4.6, height: 8.2, tone: 3, accent: 'warm', faceDir: 1, hasShop: false, hasTank: true },

  // South mid-west block (low profile)
  { x: -26.2, z: 13.8, width: 8.6, depth: 6.8, height: 4.4, tone: 2, accent: 'warm', faceDir: -1, hasShop: true, awningIdx: 1, hasTank: true },
  { x: -15.6, z: 14.2, width: 8.8, depth: 6.4, height: 3.8, tone: 0, accent: 'cool', faceDir: -1, hasShop: true, awningIdx: 4, hasSolar: true },
  { x: -7.8, z: 14.4, width: 5.0, depth: 5.8, height: 4.9, tone: 1, accent: 'warm', faceDir: -1, hasShop: true, awningIdx: 2 },

  // North mid-east block between J2 (0) & J3 (+38)
  { x: 9.8, z: -13.4, width: 8.0, depth: 7.8, height: 13.8, tone: 1, accent: 'cool', faceDir: 1, hasShop: true, awningIdx: 4, hasSolar: true },
  { x: 19.2, z: -13.2, width: 8.4, depth: 7.4, height: 9.4, tone: 3, accent: 'warm', faceDir: 1, hasShop: true, awningIdx: 1, hasTank: true },
  { x: 28.0, z: -13.4, width: 7.4, depth: 7.6, height: 11.2, tone: 0, accent: 'cool', faceDir: 1, hasShop: true, awningIdx: 0, hasTank: true },
  { x: 18.8, z: -21.8, width: 11.8, depth: 4.4, height: 7.6, tone: 2, accent: 'warm', faceDir: 1, hasShop: false },

  // South mid-east block (low profile)
  { x: 10.6, z: 14.0, width: 8.2, depth: 6.6, height: 4.6, tone: 3, accent: 'cool', faceDir: -1, hasShop: true, awningIdx: 3, hasTank: true },
  { x: 20.6, z: 14.2, width: 9.0, depth: 6.4, height: 3.9, tone: 1, accent: 'warm', faceDir: -1, hasShop: true, awningIdx: 2, hasSolar: true },
  { x: 28.6, z: 14.4, width: 5.4, depth: 5.8, height: 5.0, tone: 0, accent: 'cool', faceDir: -1, hasShop: true, awningIdx: 0 },

  // North-East outer block
  { x: 50.2, z: -13.4, width: 10.4, depth: 8.0, height: 11.8, tone: 2, accent: 'warm', faceDir: 1, hasShop: true, awningIdx: 3, hasTank: true, hasSolar: true },
  { x: 49.8, z: -21.6, width: 8.0, depth: 4.6, height: 6.8, tone: 0, accent: 'cool', faceDir: 1, hasShop: false },

  // South-East outer block (low profile)
  { x: 50.4, z: 14.2, width: 9.4, depth: 7.4, height: 5.6, tone: 1, accent: 'cool', faceDir: -1, hasShop: true, awningIdx: 1, hasTank: true },
];

export default function SurroundingBuildings() {
  const textures = useMemo(() => getProceduralTextures(), []);

  return (
    <group name="indian-buildings">
      {BUILDINGS_LAYOUT.map((b, idx) => (
        <IndianBuilding key={`bldg-${idx}`} {...b} textures={textures} />
      ))}
    </group>
  );
}
