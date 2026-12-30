import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { JUNCTIONS_3D } from './sceneConfig';

const SIGNAL_HEX = {
  green: '#34d399',
  amber: '#fbbf24',
  red: '#fb7185',
};

const STEM_HEIGHT = 8.0;
const LABEL_Y = STEM_HEIGHT + 1.5;

/**
 * Draws a crisp Retina pill texture matching the dashboard's dark junction badge.
 */
function createLabelTexture(label, signalState, isSelected) {
  const width = 256;
  const height = 112;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, width, height);

  // Rounded pill path
  const pad = 10;
  const r = (height - pad * 2) / 2;
  const x = pad;
  const y = pad;
  const w = width - pad * 2;
  const h = height - pad * 2;

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();

  // Dark pill fill
  ctx.fillStyle = isSelected ? 'rgba(8, 22, 38, 0.96)' : 'rgba(11, 17, 28, 0.94)';
  ctx.fill();

  // Outer border (sky highlight when selected, slate otherwise)
  ctx.lineWidth = isSelected ? 6 : 4;
  ctx.strokeStyle = isSelected ? '#38bdf8' : 'rgba(100, 116, 139, 0.9)';
  ctx.stroke();

  // Signal status dot with subtle glow
  const dotColor = SIGNAL_HEX[signalState] ?? SIGNAL_HEX.green;
  const dotX = 72;
  const dotY = height / 2;

  ctx.save();
  ctx.shadowColor = dotColor;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(dotX, dotY, 16, 0, Math.PI * 2);
  ctx.fillStyle = dotColor;
  ctx.fill();
  ctx.restore();

  // Bold crisp monospace label text (J1, J2, J3)
  ctx.font = '700 50px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  ctx.fillStyle = '#f8fafc';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(label, 108, height / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Single junction WebGL sprite badge that always faces the camera, never gets
 * occluded by buildings/poles, and avoids DOM-portal rendering quirks.
 */
function JunctionBadge({ junction, signalState, isSelected, onSelect }) {
  const spriteRef = useRef(null);
  const stemColor = isSelected ? '#38bdf8' : '#64748b';

  const texture = useMemo(
    () => createLabelTexture(junction.label, signalState, isSelected),
    [junction.label, signalState, isSelected],
  );

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  // Keep pill readable at varied zoom distances without overflowing
  useFrame(({ camera }) => {
    const sprite = spriteRef.current;
    if (!sprite) return;
    const dist = camera.position.distanceTo(sprite.getWorldPosition(_tmpPos));
    const scaleFactor = THREE.MathUtils.clamp(dist / 85, 0.55, 1.45);
    sprite.scale.set(6.4 * scaleFactor, 2.8 * scaleFactor, 1);
  });

  return (
    <group position={[junction.x, 0, junction.z]}>
      {/* Thin beacon stem anchoring label directly above its junction center */}
      <mesh position={[0, STEM_HEIGHT / 2 + 0.1, 0]}>
        <cylinderGeometry args={[0.075, 0.075, STEM_HEIGHT, 6]} />
        <meshBasicMaterial
          color={stemColor}
          transparent
          opacity={isSelected ? 0.78 : 0.45}
        />
      </mesh>
      {/* Subtle ring marker at road center */}
      <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.68, 20]} />
        <meshBasicMaterial
          color={stemColor}
          transparent
          opacity={isSelected ? 0.85 : 0.45}
        />
      </mesh>

      {/* Always-on-top WebGL pill sprite (immune to building occlusion & HTML portal bugs) */}
      <sprite
        ref={spriteRef}
        position={[0, LABEL_Y, 0]}
        renderOrder={999}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.(junction.id);
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <spriteMaterial
          map={texture}
          transparent
          depthTest={false}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
    </group>
  );
}

const _tmpPos = new THREE.Vector3();

/**
 * Guaranteed-visible WebGL junction labels for J1, J2, and J3.
 */
export default function JunctionLabels({
  selectedJunctionId,
  onSelectJunction,
  signalStates,
}) {
  return (
    <group name="junction-labels">
      {JUNCTIONS_3D.map((j) => {
        const isSelected = j.id === selectedJunctionId;
        const live = signalStates?.[j.id];
        const approaches = live?.approaches;
        const activeDot = live
          ? live.controlMode === 'manual' && approaches
            ? Object.values(approaches).includes('green')
              ? 'green'
              : Object.values(approaches).includes('amber')
                ? 'amber'
                : 'red'
            : live.ew === 'green' || live.ns === 'green'
              ? 'green'
              : live.ew === 'amber' || live.ns === 'amber'
                ? 'amber'
                : 'red'
          : j.staticSignal;

        return (
          <JunctionBadge
            key={`label-${j.id}`}
            junction={j}
            signalState={activeDot}
            isSelected={isSelected}
            onSelect={onSelectJunction}
          />
        );
      })}
    </group>
  );
}
