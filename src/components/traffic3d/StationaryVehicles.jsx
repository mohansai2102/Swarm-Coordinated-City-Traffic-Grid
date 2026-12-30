import { ROAD } from './sceneConfig';

const Y_BASE = ROAD.asphaltTopY;

/**
 * Reusable wheel disc oriented along Z axle (vehicle travels along +X).
 */
function Wheel({ x, z, radius = 0.28, width = 0.18 }) {
  return (
    <mesh position={[x, radius, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[radius, radius, width, 12]} />
      <meshStandardMaterial color="#0d1117" roughness={0.9} metalness={0.1} />
    </mesh>
  );
}

/**
 * Sleek Tesla-style sedan / hatchback facing +X.
 */
function Car({ x, z, rot = 0, color = '#94a3b8' }) {
  return (
    <group position={[x, Y_BASE, z]} rotation={[0, rot, 0]}>
      {/* Lower body */}
      <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.7, 0.46, 1.56]} />
        <meshStandardMaterial color={color} roughness={0.32} metalness={0.62} />
      </mesh>
      {/* Cabin greenhouse */}
      <mesh position={[-0.18, 0.86, 0]} castShadow>
        <boxGeometry args={[2.0, 0.42, 1.38]} />
        <meshStandardMaterial color="#0f172a" roughness={0.18} metalness={0.85} />
      </mesh>
      {/* Roof cap */}
      <mesh position={[-0.18, 1.08, 0]}>
        <boxGeometry args={[1.65, 0.06, 1.3]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.6} />
      </mesh>
      {/* Headlight DRL bar (+X front) */}
      <mesh position={[1.86, 0.5, 0]}>
        <boxGeometry args={[0.04, 0.1, 1.24]} />
        <meshStandardMaterial
          color="#e0f2fe"
          emissive="#bae6fd"
          emissiveIntensity={1.6}
        />
      </mesh>
      {/* Taillight bar (-X rear) */}
      <mesh position={[-1.86, 0.52, 0]}>
        <boxGeometry args={[0.04, 0.08, 1.28]} />
        <meshStandardMaterial
          color="#fb7185"
          emissive="#f43f5e"
          emissiveIntensity={1.4}
        />
      </mesh>
      {/* 4 Wheels */}
      <Wheel x={1.12} z={0.72} />
      <Wheel x={1.12} z={-0.72} />
      <Wheel x={-1.12} z={0.72} />
      <Wheel x={-1.12} z={-0.72} />
    </group>
  );
}

/**
 * Indian city transit bus facing +X.
 */
function CityBus({ x, z, rot = 0, bodyColor = '#1e5866', stripeColor = '#38bdf8' }) {
  return (
    <group position={[x, Y_BASE, z]} rotation={[0, rot, 0]}>
      {/* Main bus chassis */}
      <mesh position={[0, 1.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.2, 2.04, 2.05]} />
        <meshStandardMaterial color={bodyColor} roughness={0.48} metalness={0.35} />
      </mesh>
      {/* Lower livery stripe */}
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[6.24, 0.18, 2.08]} />
        <meshStandardMaterial color={stripeColor} roughness={0.45} metalness={0.3} />
      </mesh>
      {/* Dark panoramic side windows */}
      <mesh position={[0, 1.62, 0]}>
        <boxGeometry args={[5.85, 0.62, 2.09]} />
        <meshStandardMaterial color="#0d1420" roughness={0.18} metalness={0.8} />
      </mesh>
      {/* Front windshield */}
      <mesh position={[3.11, 1.48, 0]}>
        <boxGeometry args={[0.04, 0.96, 1.85]} />
        <meshStandardMaterial color="#0c1524" roughness={0.12} metalness={0.88} />
      </mesh>
      {/* Amber LED route board */}
      <mesh position={[3.12, 2.08, 0]}>
        <boxGeometry args={[0.04, 0.16, 1.1]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#f59e0b"
          emissiveIntensity={1.1}
        />
      </mesh>
      {/* Roof AC unit */}
      <mesh position={[-0.25, 2.42, 0]} castShadow>
        <boxGeometry args={[1.9, 0.24, 1.28]} />
        <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.3} />
      </mesh>
      {/* Headlights & taillights */}
      <mesh position={[3.12, 0.56, 0.72]}>
        <boxGeometry args={[0.04, 0.16, 0.28]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[3.12, 0.56, -0.72]}>
        <boxGeometry args={[0.04, 0.16, 0.28]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[-3.12, 0.62, 0.72]}>
        <boxGeometry args={[0.04, 0.18, 0.28]} />
        <meshStandardMaterial color="#fb7185" emissive="#f43f5e" emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[-3.12, 0.62, -0.72]}>
        <boxGeometry args={[0.04, 0.18, 0.28]} />
        <meshStandardMaterial color="#fb7185" emissive="#f43f5e" emissiveIntensity={1.4} />
      </mesh>
      {/* Wheels */}
      <Wheel x={1.95} z={0.96} radius={0.38} width={0.24} />
      <Wheel x={1.95} z={-0.96} radius={0.38} width={0.24} />
      <Wheel x={-1.9} z={0.96} radius={0.38} width={0.24} />
      <Wheel x={-1.9} z={-0.96} radius={0.38} width={0.24} />
    </group>
  );
}

/**
 * Iconic Indian three-wheeled auto-rickshaw facing +X,
 * styled with restrained matte green/amber tones to harmonize with the dark dashboard.
 */
function AutoRickshaw({ x, z, rot = 0 }) {
  return (
    <group position={[x, Y_BASE, z]} rotation={[0, rot, 0]}>
      {/* Rear passenger tub (dark emerald-green) */}
      <mesh position={[-0.25, 0.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 0.58, 1.24]} />
        <meshStandardMaterial color="#1f5a43" roughness={0.5} metalness={0.3} />
      </mesh>
      {/* Tapered front nose cowl */}
      <mesh position={[0.78, 0.56, 0]} castShadow>
        <boxGeometry args={[0.56, 0.66, 0.78]} />
        <meshStandardMaterial color="#1f5a43" roughness={0.5} metalness={0.3} />
      </mesh>
      {/* Dark interior cabin recess */}
      <mesh position={[-0.18, 1.12, 0]}>
        <boxGeometry args={[1.38, 0.62, 1.06]} />
        <meshStandardMaterial color="#111827" roughness={0.8} metalness={0.1} />
      </mesh>
      {/* Windshield glass */}
      <mesh position={[0.76, 1.12, 0]} rotation={[0, 0, -0.15]}>
        <boxGeometry args={[0.06, 0.52, 0.86]} />
        <meshStandardMaterial color="#1e293b" roughness={0.15} metalness={0.85} />
      </mesh>
      {/* Classic mustard-yellow canopy roof */}
      <mesh position={[-0.12, 1.5, 0]} castShadow>
        <boxGeometry args={[1.82, 0.22, 1.26]} />
        <meshStandardMaterial color="#c9952e" roughness={0.62} metalness={0.15} />
      </mesh>
      {/* Single front headlamp */}
      <mesh position={[1.08, 0.6, 0]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={1.6} />
      </mesh>
      {/* Rear red tail lights */}
      <mesh position={[-1.08, 0.55, 0.42]}>
        <boxGeometry args={[0.04, 0.12, 0.16]} />
        <meshStandardMaterial color="#fb7185" emissive="#f43f5e" emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[-1.08, 0.55, -0.42]}>
        <boxGeometry args={[0.04, 0.12, 0.16]} />
        <meshStandardMaterial color="#fb7185" emissive="#f43f5e" emissiveIntensity={1.2} />
      </mesh>
      {/* 3 Wheels (1 front, 2 rear) */}
      <Wheel x={0.82} z={0} radius={0.22} width={0.16} />
      <Wheel x={-0.68} z={0.56} radius={0.22} width={0.16} />
      <Wheel x={-0.68} z={-0.56} radius={0.22} width={0.16} />
    </group>
  );
}

/**
 * Compact Indian two-wheeler (scooter/motorcycle) facing +X.
 */
function TwoWheeler({ x, z, rot = 0, color = '#64748b' }) {
  return (
    <group position={[x, Y_BASE, z]} rotation={[0, rot, 0]}>
      {/* Main body chassis */}
      <mesh position={[-0.08, 0.48, 0]} castShadow>
        <boxGeometry args={[1.25, 0.34, 0.36]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.55} />
      </mesh>
      {/* Front steering column */}
      <mesh position={[0.48, 0.72, 0]} rotation={[0, 0, -0.22]}>
        <boxGeometry args={[0.14, 0.56, 0.24]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.55} />
      </mesh>
      {/* Handlebars */}
      <mesh position={[0.42, 0.96, 0]}>
        <boxGeometry args={[0.08, 0.06, 0.62]} />
        <meshStandardMaterial color="#1f2937" roughness={0.5} metalness={0.7} />
      </mesh>
      {/* Seat */}
      <mesh position={[-0.22, 0.69, 0]}>
        <boxGeometry args={[0.66, 0.09, 0.3]} />
        <meshStandardMaterial color="#111827" roughness={0.85} />
      </mesh>
      {/* Tiny headlamp glow */}
      <mesh position={[0.57, 0.76, 0]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={1.6} />
      </mesh>
      {/* Tiny rear tail dot */}
      <mesh position={[-0.72, 0.56, 0]}>
        <boxGeometry args={[0.04, 0.08, 0.14]} />
        <meshStandardMaterial color="#fb7185" emissive="#f43f5e" emissiveIntensity={1.4} />
      </mesh>
      {/* 2 Wheels */}
      <Wheel x={0.54} z={0} radius={0.22} width={0.12} />
      <Wheel x={-0.54} z={0} radius={0.22} width={0.12} />
    </group>
  );
}

/**
 * Curated stationary vehicles placed in Indian left-hand-traffic lanes to
 * establish realistic scale across J1, J2, and J3. No motion or simulation.
 */
export default function StationaryVehicles() {
  return (
    <group>
      {/* --- Around J1 (x = -24) --- */}
      <Car x={-34.2} z={-1.65} rot={0} color="#cbd5e1" />
      <AutoRickshaw x={-33.3} z={-3.68} rot={0} />
      <TwoWheeler x={-37.2} z={-3.5} rot={0} color="#94a3b8" />
      <CityBus x={-12.1} z={3.5} rot={Math.PI} bodyColor="#1f5866" stripeColor="#38bdf8" />
      <Car x={-13.6} z={1.6} rot={Math.PI} color="#64748b" />

      {/* --- Around J2 (x = 0) --- */}
      <CityBus x={-12.2} z={-3.5} rot={0} bodyColor="#7c3238" stripeColor="#e0a938" />
      <Car x={-10.3} z={-1.6} rot={0} color="#93c5fd" />
      <AutoRickshaw x={9.9} z={3.65} rot={Math.PI} />
      <TwoWheeler x={9.6} z={1.65} rot={Math.PI} color="#cbd5e1" />
      <Car x={2.1} z={-11.6} rot={-Math.PI / 2} color="#94a3b8" />
      <TwoWheeler x={-2.1} z={10.8} rot={Math.PI / 2} color="#38bdf8" />

      {/* --- Around J3 (x = +24) --- */}
      <AutoRickshaw x={14.1} z={-3.65} rot={0} />
      <Car x={13.5} z={-1.6} rot={0} color="#e2e8f0" />
      <Car x={34.4} z={1.65} rot={Math.PI} color="#475569" />
      <TwoWheeler x={33.4} z={3.6} rot={Math.PI} color="#94a3b8" />
      <AutoRickshaw x={21.9} z={11.4} rot={Math.PI / 2} />
      <Car x={26.1} z={-12.0} rot={-Math.PI / 2} color="#cbd5e1" />
    </group>
  );
}
