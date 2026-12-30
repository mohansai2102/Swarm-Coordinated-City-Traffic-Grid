import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ROAD } from './sceneConfig';
import { VehicleMesh } from './vehicleModels';
import { getVehicleWorldPose } from '../../simulation/trafficSimulation';

/**
 * Renders live vehicles driven by the external simulation state ref.
 * Uses direct Three.js group refs inside `useFrame` so 60 FPS motion
 * causes zero React re-renders per frame.
 */
export default function SimulatedVehicles({ simRef, vehiclesMeta }) {
  const groupRefs = useRef(new Map());

  useFrame(() => {
    const state = simRef.current;
    if (!state) return;

    for (const v of state.vehicles) {
      const obj = groupRefs.current.get(v.id);
      if (!obj) continue;
      const pose = getVehicleWorldPose(v);
      obj.position.set(pose.x, ROAD.asphaltTopY, pose.z);
      obj.rotation.y = pose.rotationY;
    }
  });

  return (
    <group>
      {vehiclesMeta.map((v) => (
        <VehicleMesh
          key={v.id}
          type={v.type}
          color={v.color}
          initialPosition={[v.x, ROAD.asphaltTopY, v.z]}
          initialRotationY={v.rotationY}
          ref={(el) => {
            if (el) {
              groupRefs.current.set(v.id, el);
            } else {
              groupRefs.current.delete(v.id);
            }
          }}
        />
      ))}
    </group>
  );
}
