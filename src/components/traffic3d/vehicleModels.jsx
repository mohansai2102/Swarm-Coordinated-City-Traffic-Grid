import { forwardRef } from 'react';
import { ROAD } from './sceneConfig';

const Y_BASE = ROAD.asphaltTopY;

const RIDER_JACKETS = ['#2563eb', '#dc2626', '#0f766e', '#d97706', '#334155', '#7c3aed'];
const HELMET_COLORS = ['#f8fafc', '#1e293b', '#ef4444', '#0284c7', '#eab308'];

function pickRiderColors(seedStr = '') {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  return {
    jacket: RIDER_JACKETS[hash % RIDER_JACKETS.length],
    helmet: HELMET_COLORS[(hash >> 3) % HELMET_COLORS.length],
  };
}

/**
 * Lightweight wheel with rubber tire + metallic alloy hubcap (oriented along Z axle).
 */
function Wheel({ x, z, radius = 0.28, width = 0.18 }) {
  return (
    <group position={[x, radius, z]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[radius, radius, width, 12]} />
        <meshStandardMaterial color="#14181f" roughness={0.92} metalness={0.08} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[radius * 0.58, radius * 0.58, width + 0.025, 8]} />
        <meshStandardMaterial color="#a8b3c2" roughness={0.28} metalness={0.8} />
      </mesh>
    </group>
  );
}

/**
 * Realistic stylized seated human rider driving a scooter / bike facing +X.
 */
function ScooterRider({ jacketColor, helmetColor }) {
  return (
    <group>
      {/* Pelvis / seated hips resting cleanly on the seat */}
      <mesh position={[-0.18, 0.84, 0]} castShadow>
        <boxGeometry args={[0.3, 0.16, 0.3]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>
      {/* Both thighs / knees straddling forward toward floorboard */}
      {[-0.15, 0.15].map((zOff) => (
        <group key={`leg-${zOff}`}>
          <mesh position={[0.04, 0.78, zOff]} rotation={[0, 0, -0.35]} castShadow>
            <boxGeometry args={[0.34, 0.11, 0.11]} />
            <meshStandardMaterial color="#1e293b" roughness={0.85} />
          </mesh>
          <mesh position={[0.2, 0.55, zOff]} rotation={[0, 0, 0.14]} castShadow>
            <boxGeometry args={[0.11, 0.34, 0.1]} />
            <meshStandardMaterial color="#273449" roughness={0.85} />
          </mesh>
          {/* Shoe resting cleanly on footboard/footpeg */}
          <mesh position={[0.24, 0.38, zOff]}>
            <boxGeometry args={[0.18, 0.07, 0.1]} />
            <meshStandardMaterial color="#0f172a" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* Torso leaning gently forward while driving */}
      <mesh position={[-0.08, 1.15, 0]} rotation={[0, 0, -0.2]} castShadow>
        <boxGeometry args={[0.26, 0.52, 0.36]} />
        <meshStandardMaterial color={jacketColor} roughness={0.72} />
      </mesh>
      {/* Left & right arms reaching forward to grip the handlebars */}
      {[-0.21, 0.21].map((zOff) => (
        <mesh
          key={`arm-${zOff}`}
          position={[0.19, 1.14, zOff * 1.18]}
          rotation={[0, 0, -1.06]}
          castShadow
        >
          <boxGeometry args={[0.1, 0.44, 0.1]} />
          <meshStandardMaterial color={jacketColor} roughness={0.72} />
        </mesh>
      ))}
      {/* Head + protective helmet */}
      <mesh position={[0.02, 1.54, 0]} castShadow>
        <sphereGeometry args={[0.17, 12, 12]} />
        <meshStandardMaterial color={helmetColor} roughness={0.28} metalness={0.25} />
      </mesh>
      {/* Dark tinted helmet visor facing forward (+X) */}
      <mesh position={[0.14, 1.53, 0]}>
        <boxGeometry args={[0.09, 0.09, 0.2]} />
        <meshStandardMaterial color="#0f172a" roughness={0.12} metalness={0.9} />
      </mesh>
    </group>
  );
}

/**
 * Recognizable sleek sedan/hatchback facing +X (exact length 3.7 matching VEHICLE_SPECS).
 */
function CarModel({ color }) {
  return (
    <group>
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.64, 0.4, 1.56]} />
        <meshStandardMaterial color={color} roughness={0.26} metalness={0.58} />
      </mesh>
      <mesh position={[1.8, 0.32, 0]}>
        <boxGeometry args={[0.14, 0.19, 1.52]} />
        <meshStandardMaterial color="#27303e" roughness={0.55} />
      </mesh>
      <mesh position={[-1.8, 0.32, 0]}>
        <boxGeometry args={[0.14, 0.19, 1.52]} />
        <meshStandardMaterial color="#27303e" roughness={0.55} />
      </mesh>
      <mesh position={[1.2, 0.65, 0]} rotation={[0, 0, -0.08]}>
        <boxGeometry args={[1.1, 0.13, 1.46]} />
        <meshStandardMaterial color={color} roughness={0.24} metalness={0.58} />
      </mesh>
      <mesh position={[-1.4, 0.66, 0]} rotation={[0, 0, 0.05]}>
        <boxGeometry args={[0.65, 0.12, 1.46]} />
        <meshStandardMaterial color={color} roughness={0.24} metalness={0.58} />
      </mesh>
      <mesh position={[-0.18, 0.85, 0]} castShadow>
        <boxGeometry args={[2.0, 0.42, 1.38]} />
        <meshStandardMaterial color="#182638" roughness={0.14} metalness={0.86} />
      </mesh>
      <mesh position={[-0.15, 0.85, 0]}>
        <boxGeometry args={[0.12, 0.43, 1.4]} />
        <meshStandardMaterial color="#273449" roughness={0.4} />
      </mesh>
      <mesh position={[0.9, 0.82, 0]} rotation={[0, 0, -0.56]}>
        <boxGeometry args={[0.56, 0.07, 1.32]} />
        <meshStandardMaterial color="#2c4463" roughness={0.1} metalness={0.92} />
      </mesh>
      <mesh position={[-1.22, 0.82, 0]} rotation={[0, 0, 0.5]}>
        <boxGeometry args={[0.5, 0.07, 1.32]} />
        <meshStandardMaterial color="#2c4463" roughness={0.1} metalness={0.92} />
      </mesh>
      <mesh position={[-0.18, 1.07, 0]}>
        <boxGeometry args={[1.64, 0.07, 1.3]} />
        <meshStandardMaterial color={color} roughness={0.24} metalness={0.56} />
      </mesh>
      <mesh position={[0.66, 0.78, 0.82]}>
        <boxGeometry args={[0.15, 0.1, 0.17]} />
        <meshStandardMaterial color={color} roughness={0.32} metalness={0.5} />
      </mesh>
      <mesh position={[0.66, 0.78, -0.82]}>
        <boxGeometry args={[0.15, 0.1, 0.17]} />
        <meshStandardMaterial color={color} roughness={0.32} metalness={0.5} />
      </mesh>
      <mesh position={[1.84, 0.36, 0]}>
        <boxGeometry args={[0.04, 0.12, 0.8]} />
        <meshStandardMaterial color="#0f172a" roughness={0.65} />
      </mesh>
      <mesh position={[1.84, 0.5, 0]}>
        <boxGeometry args={[0.04, 0.09, 1.28]} />
        <meshStandardMaterial color="#f0f9ff" emissive="#e0f2fe" emissiveIntensity={1.1} />
      </mesh>
      <mesh position={[-1.84, 0.52, 0]}>
        <boxGeometry args={[0.04, 0.08, 1.34]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.15} />
      </mesh>
      <Wheel x={1.12} z={0.73} />
      <Wheel x={1.12} z={-0.73} />
      <Wheel x={-1.12} z={0.73} />
      <Wheel x={-1.12} z={-0.73} />
    </group>
  );
}

/**
 * Recognizable Indian city transit bus facing +X (exact length 6.2 matching VEHICLE_SPECS).
 */
function BusModel({ color }) {
  const isRed = color === '#7c3238';
  const bodyTone = isRed ? '#c85a32' : '#d8dee8';
  const stripeColor = isRed ? '#f59e0b' : '#0284c7';

  return (
    <group>
      <mesh position={[0, 1.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.14, 2.02, 2.05]} />
        <meshStandardMaterial color={bodyTone} roughness={0.42} metalness={0.28} />
      </mesh>
      <mesh position={[3.06, 0.38, 0]}>
        <boxGeometry args={[0.16, 0.26, 2.08]} />
        <meshStandardMaterial color="#27303e" roughness={0.65} />
      </mesh>
      <mesh position={[-3.06, 0.38, 0]}>
        <boxGeometry args={[0.16, 0.26, 2.08]} />
        <meshStandardMaterial color="#27303e" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[6.18, 0.22, 2.08]} />
        <meshStandardMaterial color={stripeColor} roughness={0.4} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.62, 0]}>
        <boxGeometry args={[5.8, 0.66, 2.09]} />
        <meshStandardMaterial color="#182638" roughness={0.14} metalness={0.85} />
      </mesh>
      {[-2.0, -0.7, 0.6, 1.9].map((px) => (
        <mesh key={`pil-${px}`} position={[px, 1.62, 0]}>
          <boxGeometry args={[0.12, 0.68, 2.11]} />
          <meshStandardMaterial color={bodyTone} roughness={0.44} />
        </mesh>
      ))}
      <mesh position={[1.4, 1.08, -1.035]}>
        <boxGeometry args={[0.78, 1.56, 0.04]} />
        <meshStandardMaterial color="#1e293b" roughness={0.32} metalness={0.6} />
      </mesh>
      <mesh position={[1.4, 1.08, -1.055]}>
        <boxGeometry args={[0.04, 1.56, 0.02]} />
        <meshStandardMaterial color={stripeColor} roughness={0.4} />
      </mesh>
      <mesh position={[3.08, 1.48, 0]}>
        <boxGeometry args={[0.04, 0.98, 1.88]} />
        <meshStandardMaterial color="#182638" roughness={0.1} metalness={0.9} />
      </mesh>
      <mesh position={[2.98, 2.34, 0]}>
        <boxGeometry args={[0.32, 0.14, 1.98]} />
        <meshStandardMaterial color={stripeColor} roughness={0.44} />
      </mesh>
      <mesh position={[3.09, 2.08, 0]}>
        <boxGeometry args={[0.04, 0.18, 1.24]} />
        <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.85} />
      </mesh>
      <mesh position={[-3.08, 0.92, 0]}>
        <boxGeometry args={[0.04, 0.6, 1.42]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>
      <mesh position={[2.86, 1.56, 1.18]}>
        <boxGeometry args={[0.12, 0.36, 0.22]} />
        <meshStandardMaterial color="#1f2937" roughness={0.5} />
      </mesh>
      <mesh position={[2.86, 1.56, -1.18]}>
        <boxGeometry args={[0.12, 0.36, 0.22]} />
        <meshStandardMaterial color="#1f2937" roughness={0.5} />
      </mesh>
      <mesh position={[0.9, 2.4, 0]} castShadow>
        <boxGeometry args={[1.45, 0.22, 1.24]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.52} metalness={0.28} />
      </mesh>
      <mesh position={[-1.2, 2.4, 0]} castShadow>
        <boxGeometry args={[1.35, 0.22, 1.24]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.52} metalness={0.28} />
      </mesh>
      <mesh position={[3.09, 0.56, 0.72]}>
        <boxGeometry args={[0.04, 0.16, 0.28]} />
        <meshStandardMaterial color="#f0f9ff" emissive="#e0f2fe" emissiveIntensity={0.95} />
      </mesh>
      <mesh position={[3.09, 0.56, -0.72]}>
        <boxGeometry args={[0.04, 0.16, 0.28]} />
        <meshStandardMaterial color="#f0f9ff" emissive="#e0f2fe" emissiveIntensity={0.95} />
      </mesh>
      <mesh position={[-3.09, 0.62, 0.72]}>
        <boxGeometry args={[0.04, 0.18, 0.28]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.1} />
      </mesh>
      <mesh position={[-3.09, 0.62, -0.72]}>
        <boxGeometry args={[0.04, 0.18, 0.28]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.1} />
      </mesh>
      <Wheel x={1.95} z={0.96} radius={0.38} width={0.24} />
      <Wheel x={1.95} z={-0.96} radius={0.38} width={0.24} />
      <Wheel x={-1.9} z={0.96} radius={0.38} width={0.24} />
      <Wheel x={-1.9} z={-0.96} radius={0.38} width={0.24} />
    </group>
  );
}

/**
 * Iconic Indian three-wheeled auto-rickshaw with seated driver facing +X.
 */
function AutoModel() {
  return (
    <group>
      <mesh position={[-0.26, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.64, 0.56, 1.24]} />
        <meshStandardMaterial color="#1f7a53" roughness={0.42} metalness={0.26} />
      </mesh>
      <mesh position={[-0.26, 0.76, 0]}>
        <boxGeometry args={[1.66, 0.09, 1.26]} />
        <meshStandardMaterial color="#eab308" roughness={0.42} />
      </mesh>
      <mesh position={[0.76, 0.55, 0]} castShadow>
        <boxGeometry args={[0.56, 0.64, 0.76]} />
        <meshStandardMaterial color="#1f7a53" roughness={0.42} metalness={0.26} />
      </mesh>
      <mesh position={[0.9, 0.34, 0]}>
        <boxGeometry args={[0.44, 0.14, 0.3]} />
        <meshStandardMaterial color="#eab308" roughness={0.45} />
      </mesh>
      <mesh position={[-1.08, 0.3, 0]}>
        <boxGeometry args={[0.08, 0.1, 1.2]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} />
      </mesh>
      {/* Rear passenger seat */}
      <mesh position={[-0.58, 0.96, 0]}>
        <boxGeometry args={[0.46, 0.42, 1.04]} />
        <meshStandardMaterial color="#1f2937" roughness={0.85} />
      </mesh>
      {/* Seated auto driver inside open cabin */}
      <group position={[0.16, 0.78, 0]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <boxGeometry args={[0.24, 0.38, 0.34]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>
        <mesh position={[0.02, 0.52, 0]}>
          <sphereGeometry args={[0.12, 10, 10]} />
          <meshStandardMaterial color="#3b2f26" roughness={0.8} />
        </mesh>
      </group>
      {/* Handlebar */}
      <mesh position={[0.46, 0.94, 0]}>
        <boxGeometry args={[0.08, 0.06, 0.56]} />
        <meshStandardMaterial color="#1f2937" roughness={0.5} metalness={0.7} />
      </mesh>
      {[
        [0.64, 1.14, 0.52],
        [0.64, 1.14, -0.52],
        [-0.94, 1.14, 0.52],
        [-0.94, 1.14, -0.52],
      ].map(([px, py, pz], idx) => (
        <mesh key={`ap-${idx}`} position={[px, py, pz]}>
          <boxGeometry args={[0.06, 0.68, 0.06]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.6} />
        </mesh>
      ))}
      <mesh position={[-0.14, 0.98, 0.59]}>
        <boxGeometry args={[1.2, 0.04, 0.04]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.7} />
      </mesh>
      <mesh position={[0.72, 1.12, 0]} rotation={[0, 0, -0.16]}>
        <boxGeometry args={[0.06, 0.56, 0.94]} />
        <meshStandardMaterial color="#334861" roughness={0.14} metalness={0.85} />
      </mesh>
      <mesh position={[-0.14, 1.5, 0]} castShadow>
        <boxGeometry args={[1.82, 0.18, 1.28]} />
        <meshStandardMaterial color="#eab308" roughness={0.52} metalness={0.12} />
      </mesh>
      <mesh position={[-0.14, 1.62, 0]}>
        <boxGeometry args={[1.48, 0.09, 1.06]} />
        <meshStandardMaterial color="#facc15" roughness={0.5} metalness={0.1} />
      </mesh>
      {[-0.56, 0, 0.28].map((rx) => (
        <mesh key={`rib-${rx}`} position={[rx, 1.67, 0]}>
          <boxGeometry args={[0.06, 0.03, 1.08]} />
          <meshStandardMaterial color="#a16207" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[1.05, 0.6, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.12, 0.12, 0.08, 10]} />
        <meshStandardMaterial color="#1f2937" roughness={0.4} metalness={0.7} />
      </mesh>
      <mesh position={[1.09, 0.6, 0]}>
        <sphereGeometry args={[0.09, 10, 10]} />
        <meshStandardMaterial color="#fef9c3" emissive="#fde68a" emissiveIntensity={1.1} />
      </mesh>
      <mesh position={[-1.09, 0.55, 0.42]}>
        <boxGeometry args={[0.04, 0.12, 0.16]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.1} />
      </mesh>
      <mesh position={[-1.09, 0.55, -0.42]}>
        <boxGeometry args={[0.04, 0.12, 0.16]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.1} />
      </mesh>
      <Wheel x={0.82} z={0} radius={0.22} width={0.16} />
      <Wheel x={-0.68} z={0.56} radius={0.22} width={0.16} />
      <Wheel x={-0.68} z={-0.56} radius={0.22} width={0.16} />
    </group>
  );
}

/**
 * Detailed Indian two-wheeler/scooter WITH a seated human rider driving it.
 */
function BikeModel({ color }) {
  const { jacket, helmet } = pickRiderColors(String(color));

  return (
    <group>
      {/* Scooter/bike chassis & footboard */}
      <mesh position={[-0.08, 0.46, 0]} castShadow>
        <boxGeometry args={[1.18, 0.28, 0.42]} />
        <meshStandardMaterial color={color} roughness={0.32} metalness={0.54} />
      </mesh>
      {/* Rear tail fender */}
      <mesh position={[-0.64, 0.56, 0]} rotation={[0, 0, 0.2]}>
        <boxGeometry args={[0.24, 0.16, 0.28]} />
        <meshStandardMaterial color={color} roughness={0.34} />
      </mesh>
      {/* Front mudguard */}
      <mesh position={[0.56, 0.44, 0]} rotation={[0, 0, -0.25]}>
        <boxGeometry args={[0.32, 0.08, 0.22]} />
        <meshStandardMaterial color={color} roughness={0.36} />
      </mesh>
      {/* Front apron & leg shield */}
      <mesh position={[0.46, 0.72, 0]} rotation={[0, 0, -0.22]} castShadow>
        <boxGeometry args={[0.18, 0.58, 0.36]} />
        <meshStandardMaterial color={color} roughness={0.32} metalness={0.54} />
      </mesh>
      {/* Small dark visor */}
      <mesh position={[0.54, 0.94, 0]} rotation={[0, 0, -0.35]}>
        <boxGeometry args={[0.06, 0.22, 0.28]} />
        <meshStandardMaterial color="#1e293b" roughness={0.14} metalness={0.85} />
      </mesh>
      {/* Handlebars + mirrors */}
      <mesh position={[0.4, 0.99, 0]}>
        <boxGeometry args={[0.07, 0.05, 0.66]} />
        <meshStandardMaterial color="#1f2937" roughness={0.5} metalness={0.7} />
      </mesh>
      <mesh position={[0.42, 1.08, 0.31]}>
        <boxGeometry args={[0.05, 0.08, 0.1]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.7} />
      </mesh>
      <mesh position={[0.42, 1.08, -0.31]}>
        <boxGeometry args={[0.05, 0.08, 0.1]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.7} />
      </mesh>
      {/* Dual-tier seat & grab rail */}
      <mesh position={[-0.22, 0.69, 0]}>
        <boxGeometry args={[0.68, 0.11, 0.34]} />
        <meshStandardMaterial color="#111827" roughness={0.88} />
      </mesh>
      <mesh position={[-0.6, 0.72, 0]}>
        <boxGeometry args={[0.18, 0.04, 0.34]} />
        <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.75} />
      </mesh>
      {/* Exhaust muffler */}
      <mesh position={[-0.36, 0.3, 0.24]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.055, 0.56, 8]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.82} />
      </mesh>
      {/* Headlamp & taillight */}
      <mesh position={[0.57, 0.76, 0]}>
        <sphereGeometry args={[0.065, 8, 8]} />
        <meshStandardMaterial color="#f0f9ff" emissive="#e0f2fe" emissiveIntensity={1.1} />
      </mesh>
      <mesh position={[-0.72, 0.58, 0]}>
        <boxGeometry args={[0.04, 0.08, 0.16]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.2} />
      </mesh>
      <Wheel x={0.54} z={0} radius={0.22} width={0.12} />
      <Wheel x={-0.54} z={0} radius={0.22} width={0.12} />

      {/* Seated human rider driving the scooter */}
      <ScooterRider jacketColor={jacket} helmetColor={helmet} />
    </group>
  );
}

export const VehicleMesh = forwardRef(function VehicleMesh(
  { type, color, initialPosition = [0, Y_BASE, 0], initialRotationY = 0 },
  ref,
) {
  return (
    <group ref={ref} position={initialPosition} rotation={[0, initialRotationY, 0]}>
      {type === 'car' && <CarModel color={color} />}
      {type === 'bus' && <BusModel color={color} />}
      {type === 'auto' && <AutoModel />}
      {type === 'bike' && <BikeModel color={color} />}
    </group>
  );
});
