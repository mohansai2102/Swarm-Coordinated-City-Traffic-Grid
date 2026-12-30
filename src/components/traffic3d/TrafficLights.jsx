import { JUNCTIONS_3D, PALETTE, ROAD } from './sceneConfig';

function SignalHead({ activeState, position, rotationY = 0 }) {
  const lenses = [
    { key: 'red', color: '#ff2e4d', y: 0.44, active: activeState === 'red' },
    { key: 'amber', color: '#ffb703', y: 0, active: activeState === 'amber' },
    { key: 'green', color: '#00e676', y: -0.44, active: activeState === 'green' },
  ];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.46, 1.38, 0.32]} />
        <meshStandardMaterial color={PALETTE.poleDark} roughness={0.6} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.14]}>
        <boxGeometry args={[0.5, 1.42, 0.06]} />
        <meshStandardMaterial color="#1f2937" roughness={0.5} metalness={0.6} />
      </mesh>
      {lenses.map((lens) => (
        <mesh key={lens.key} position={[0, lens.y, 0.175]}>
          <sphereGeometry args={[0.145, 14, 14]} />
          <meshStandardMaterial
            color={lens.active ? lens.color : '#111827'}
            emissive={lens.active ? lens.color : '#000000'}
            emissiveIntensity={lens.active ? 1.55 : 0}
            roughness={0.18}
            toneMapped={!lens.active}
          />
        </mesh>
      ))}
    </group>
  );
}

function CantileverPole({ x, z, rotationY, activeState }) {
  const poleHeight = 5.1;
  const armLength = 3.1;

  return (
    <group position={[x, ROAD.footpathHeight, z]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.32, 0.24, 12]} />
        <meshStandardMaterial color="#1f2937" roughness={0.6} metalness={0.6} />
      </mesh>
      <mesh position={[0, poleHeight / 2, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.14, poleHeight, 12]} />
        <meshStandardMaterial color={PALETTE.poleMetal} roughness={0.45} metalness={0.7} />
      </mesh>
      <mesh position={[armLength / 2, poleHeight - 0.18, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.075, 0.095, armLength, 10]} />
        <meshStandardMaterial color={PALETTE.poleMetal} roughness={0.45} metalness={0.7} />
      </mesh>
      <SignalHead
        activeState={activeState}
        position={[armLength - 0.5, poleHeight - 0.85, 0]}
        rotationY={0}
      />
      <SignalHead
        activeState={activeState}
        position={[0, 2.75, 0.28]}
        rotationY={0}
      />
    </group>
  );
}

/**
 * Fixed or adaptive traffic signals on all four corners of J1, J2, and J3.
 * Automatically tracks JUNCTIONS_3D positions from sceneConfig.js.
 */
export default function TrafficLights({ signalStates }) {
  const cornerXOffset = ROAD.crossHalfWidth + 0.95;
  const cornerZOffset = ROAD.mainHalfWidth + 0.95;

  const oppositeState = (state) => {
    if (state === 'green') return 'red';
    if (state === 'red') return 'green';
    return 'amber';
  };

  return (
    <group>
      {JUNCTIONS_3D.map((j) => {
        const live = signalStates?.[j.id];
        const ewState = live ? live.ew : j.staticSignal;
        const nsState = live ? live.ns : oppositeState(j.staticSignal);
        const ebState = live?.approaches?.EB ?? ewState;
        const wbState = live?.approaches?.WB ?? ewState;
        const sbState = live?.approaches?.SB ?? nsState;
        const nbState = live?.approaches?.NB ?? nsState;

        return (
          <group key={`signals-${j.id}`}>
            <CantileverPole
              x={j.x - cornerXOffset}
              z={-cornerZOffset}
              rotationY={-Math.PI / 2}
              activeState={ebState}
            />
            <CantileverPole
              x={j.x + cornerXOffset}
              z={cornerZOffset}
              rotationY={Math.PI / 2}
              activeState={wbState}
            />
            <CantileverPole
              x={j.x + cornerXOffset}
              z={-cornerZOffset}
              rotationY={Math.PI}
              activeState={sbState}
            />
            <CantileverPole
              x={j.x - cornerXOffset}
              z={cornerZOffset}
              rotationY={0}
              activeState={nbState}
            />
          </group>
        );
      })}
    </group>
  );
}
