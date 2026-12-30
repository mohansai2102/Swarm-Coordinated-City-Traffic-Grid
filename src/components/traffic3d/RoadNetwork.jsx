import { useMemo } from 'react';
import { ARTERIAL_BLOCKS, JUNCTIONS_3D, PALETTE, ROAD } from './sceneConfig';
import { getProceduralTextures } from './proceduralTextures';

function KerbStrip({ start, end, fixedCoord, axis = 'x', y = 0.14 }) {
  const segmentLength = 1.8;
  const totalLength = end - start;
  const count = Math.max(1, Math.floor(totalLength / segmentLength));
  const actualLen = totalLength / count;
  const segments = [];

  for (let i = 0; i < count; i += 1) {
    const center = start + (i + 0.5) * actualLen;
    const isYellow = i % 2 === 0;
    const pos = axis === 'x' ? [center, y, fixedCoord] : [fixedCoord, y, center];
    const size =
      axis === 'x' ? [actualLen - 0.04, 0.2, 0.26] : [0.26, 0.2, actualLen - 0.04];

    segments.push(
      <mesh key={`${axis}-${fixedCoord}-${i}`} position={pos} receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial
          color={isYellow ? PALETTE.kerbYellow : PALETTE.kerbDark}
          roughness={0.82}
          metalness={0.05}
        />
      </mesh>,
    );
  }

  return <group>{segments}</group>;
}

function ZebraCrossing({ x, z, orientation }) {
  const stripes = [];
  const stripeCount = orientation === 'vertical' ? 7 : 6;
  const span = orientation === 'vertical' ? 8.8 : 7.0;
  const step = span / stripeCount;

  for (let i = 0; i < stripeCount; i += 1) {
    const offset = -span / 2 + (i + 0.5) * step;
    const pos =
      orientation === 'vertical'
        ? [x, ROAD.markingY, z + offset]
        : [x + offset, ROAD.markingY, z];
    const size =
      orientation === 'vertical'
        ? [2.15, 0.015, step * 0.5]
        : [step * 0.5, 0.015, 2.05];

    stripes.push(
      <mesh key={`zebra-${orientation}-${i}`} position={pos}>
        <boxGeometry args={size} />
        <meshStandardMaterial
          color={PALETTE.laneWhite}
          roughness={0.72}
          metalness={0.02}
        />
      </mesh>,
    );
  }

  return <group>{stripes}</group>;
}

function LaneArrow({ x, z, rotationY = 0 }) {
  return (
    <group position={[x, ROAD.markingY, z]} rotation={[0, rotationY, 0]}>
      <mesh position={[-0.35, 0, 0]}>
        <boxGeometry args={[1.45, 0.012, 0.18]} />
        <meshStandardMaterial color={PALETTE.laneWhite} roughness={0.78} transparent opacity={0.72} />
      </mesh>
      <mesh position={[0.45, 0, -0.22]} rotation={[0, -0.58, 0]}>
        <boxGeometry args={[0.72, 0.012, 0.16]} />
        <meshStandardMaterial color={PALETTE.laneWhite} roughness={0.78} transparent opacity={0.72} />
      </mesh>
      <mesh position={[0.45, 0, 0.22]} rotation={[0, 0.58, 0]}>
        <boxGeometry args={[0.72, 0.012, 0.16]} />
        <meshStandardMaterial color={PALETTE.laneWhite} roughness={0.78} transparent opacity={0.72} />
      </mesh>
    </group>
  );
}

function DashedLine({
  start,
  end,
  fixedCoord,
  axis = 'x',
  dashLen = 2.0,
  gap = 2.2,
  color = PALETTE.laneWhite,
}) {
  const dashes = [];
  let cursor = start + 0.6;
  let index = 0;
  while (cursor + dashLen <= end - 0.6) {
    const center = cursor + dashLen / 2;
    const pos =
      axis === 'x'
        ? [center, ROAD.markingY, fixedCoord]
        : [fixedCoord, ROAD.markingY, center];
    const size =
      axis === 'x' ? [dashLen, 0.014, 0.14] : [0.14, 0.014, dashLen];

    dashes.push(
      <mesh key={`dash-${axis}-${fixedCoord}-${index}`} position={pos}>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} roughness={0.74} />
      </mesh>,
    );
    cursor += dashLen + gap;
    index += 1;
  }
  return <group>{dashes}</group>;
}

function EdgeLine({ start, end, fixedCoord, axis = 'x', color = PALETTE.laneWhite }) {
  const length = end - start;
  const center = (start + end) / 2;
  const pos =
    axis === 'x'
      ? [center, ROAD.markingY, fixedCoord]
      : [fixedCoord, ROAD.markingY, center];
  const size = axis === 'x' ? [length, 0.013, 0.12] : [0.12, 0.013, length];

  return (
    <mesh position={pos}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.78} transparent opacity={0.8} />
    </mesh>
  );
}

/**
 * Roadside storm-drain grate accent seated flush along asphalt kerbs.
 */
function DrainGrate({ x, z }) {
  return (
    <mesh position={[x, ROAD.markingY - 0.004, z]}>
      <boxGeometry args={[0.9, 0.01, 0.42]} />
      <meshStandardMaterial color="#0b1018" roughness={0.65} metalness={0.55} />
    </mesh>
  );
}

function FootpathBlocks({ paverTex }) {
  const northZMin = -ROAD.crossHalfLength;
  const northZMax = -ROAD.mainHalfWidth;
  const southZMin = ROAD.mainHalfWidth;
  const southZMax = ROAD.crossHalfLength;

  return (
    <group>
      {ARTERIAL_BLOCKS.map((block) => {
        const width = block.xMax - block.xMin;
        const centerX = (block.xMin + block.xMax) / 2;
        const depth = northZMax - northZMin;
        const northCenterZ = (northZMin + northZMax) / 2;
        const southCenterZ = (southZMin + southZMax) / 2;

        return (
          <group key={block.id}>
            <mesh position={[centerX, ROAD.footpathHeight / 2, northCenterZ]} receiveShadow>
              <boxGeometry args={[width, ROAD.footpathHeight, depth]} />
              <meshStandardMaterial
                color="#d8e0eb"
                map={paverTex}
                roughness={0.92}
                metalness={0.04}
              />
            </mesh>
            <mesh position={[centerX, ROAD.footpathHeight / 2, southCenterZ]} receiveShadow>
              <boxGeometry args={[width, ROAD.footpathHeight, depth]} />
              <meshStandardMaterial
                color="#d8e0eb"
                map={paverTex}
                roughness={0.92}
                metalness={0.04}
              />
            </mesh>

            {/* Lighter concrete sidewalk apron along road frontages */}
            <mesh position={[centerX, ROAD.footpathHeight + 0.01, northZMax - 1.15]} receiveShadow>
              <boxGeometry args={[width - 0.3, 0.02, 2.0]} />
              <meshStandardMaterial color={PALETTE.footpathRim} roughness={0.86} metalness={0.05} />
            </mesh>
            <mesh position={[centerX, ROAD.footpathHeight + 0.01, southZMin + 1.15]} receiveShadow>
              <boxGeometry args={[width - 0.3, 0.02, 2.0]} />
              <meshStandardMaterial color={PALETTE.footpathRim} roughness={0.86} metalness={0.05} />
            </mesh>

            <KerbStrip
              start={block.xMin + 0.15}
              end={block.xMax - 0.15}
              fixedCoord={northZMax - 0.12}
              axis="x"
            />
            <KerbStrip
              start={block.xMin + 0.15}
              end={block.xMax - 0.15}
              fixedCoord={southZMin + 0.12}
              axis="x"
            />

            {/* Roadside drainage grates near mid-blocks */}
            {width > 18 && (
              <>
                <DrainGrate x={centerX - 6} z={northZMax + 0.34} />
                <DrainGrate x={centerX + 6} z={northZMax + 0.34} />
                <DrainGrate x={centerX - 6} z={southZMin - 0.34} />
                <DrainGrate x={centerX + 6} z={southZMin - 0.34} />
              </>
            )}

            {block.xMin > -ROAD.corridorHalfLength + 0.1 && (
              <>
                <KerbStrip
                  start={northZMin + 0.3}
                  end={northZMax - 0.3}
                  fixedCoord={block.xMin + 0.12}
                  axis="z"
                />
                <KerbStrip
                  start={southZMin + 0.3}
                  end={southZMax - 0.3}
                  fixedCoord={block.xMin + 0.12}
                  axis="z"
                />
              </>
            )}
            {block.xMax < ROAD.corridorHalfLength - 0.1 && (
              <>
                <KerbStrip
                  start={northZMin + 0.3}
                  end={northZMax - 0.3}
                  fixedCoord={block.xMax - 0.12}
                  axis="z"
                />
                <KerbStrip
                  start={southZMin + 0.3}
                  end={southZMax - 0.3}
                  fixedCoord={block.xMax - 0.12}
                  axis="z"
                />
              </>
            )}
          </group>
        );
      })}
    </group>
  );
}

function ArterialMedians() {
  return (
    <group>
      {ARTERIAL_BLOCKS.map((block) => {
        const leftTrim = block.id === 'west' ? 0 : 4.2;
        const rightTrim = block.id === 'east' ? 0 : 4.2;
        const start = block.xMin + leftTrim;
        const end = block.xMax - rightTrim;
        if (end - start <= 1.2) return null;

        const len = end - start;
        const centerX = (start + end) / 2;

        return (
          <group key={`median-${block.id}`}>
            <mesh
              position={[centerX, ROAD.medianHeight / 2 + 0.02, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[len, ROAD.medianHeight, ROAD.medianWidth]} />
              <meshStandardMaterial color={PALETTE.median} roughness={0.85} metalness={0.08} />
            </mesh>
            {/* Planted boulevard median strips + subtle low hedge tufts */}
            {len > 14 && (
              <group>
                <mesh position={[centerX, ROAD.medianHeight + 0.03, 0]}>
                  <boxGeometry args={[len - 1.8, 0.045, ROAD.medianWidth - 0.2]} />
                  <meshStandardMaterial color="#1d4437" roughness={0.95} />
                </mesh>
                {[-7, 0, 7].map((dx) => (
                  <mesh key={`shrub-${block.id}-${dx}`} position={[centerX + dx, ROAD.medianHeight + 0.18, 0]}>
                    <dodecahedronGeometry args={[0.28, 0]} />
                    <meshStandardMaterial color="#235c47" roughness={0.9} />
                  </mesh>
                ))}
              </group>
            )}
            <mesh position={[start + 0.35, ROAD.medianHeight + 0.035, 0]}>
              <boxGeometry args={[0.5, 0.035, ROAD.medianWidth - 0.1]} />
              <meshStandardMaterial
                color={PALETTE.accentAmber}
                emissive={PALETTE.accentAmber}
                emissiveIntensity={0.3}
              />
            </mesh>
            <mesh position={[end - 0.35, ROAD.medianHeight + 0.035, 0]}>
              <boxGeometry args={[0.5, 0.035, ROAD.medianWidth - 0.1]} />
              <meshStandardMaterial
                color={PALETTE.accentAmber}
                emissive={PALETTE.accentAmber}
                emissiveIntensity={0.3}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/**
 * Three separated four-way Indian-road junctions with procedural asphalt &
 * paver textures, crisp zebra crossings, lane arrows, medians, and drain grates.
 */
export default function RoadNetwork({ selectedJunctionId }) {
  const textures = useMemo(() => getProceduralTextures(), []);
  const arterialLength = ROAD.corridorHalfLength * 2;
  const arterialWidth = ROAD.mainHalfWidth * 2;
  const crossSegmentLen = ROAD.crossHalfLength - ROAD.mainHalfWidth;
  const crossWidth = ROAD.crossHalfWidth * 2;

  return (
    <group>
      {/* Large dark urban ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[240, 170]} />
        <meshStandardMaterial color={PALETTE.ground} roughness={1} metalness={0} />
      </mesh>

      {/* Subtle architectural reference grid */}
      <gridHelper
        args={[200, 40, PALETTE.gridMajor, PALETTE.gridMinor]}
        position={[0, 0.005, 0]}
      />

      {/* Continuous East–West Arterial Textured Asphalt Slab (top at y = 0.04) */}
      <mesh position={[0, ROAD.asphaltTopY - ROAD.asphaltHeight / 2, 0]} receiveShadow>
        <boxGeometry args={[arterialLength, ROAD.asphaltHeight, arterialWidth]} />
        <meshStandardMaterial
          color="#d5dbe3"
          map={textures?.asphalt ?? null}
          roughness={0.88}
          metalness={0.05}
        />
      </mesh>

      {/* Cross-street slabs & per-junction markings */}
      {JUNCTIONS_3D.map((j) => {
        const isSelected = j.id === selectedJunctionId;
        const northCenterZ = -(ROAD.mainHalfWidth + crossSegmentLen / 2);
        const southCenterZ = ROAD.mainHalfWidth + crossSegmentLen / 2;

        return (
          <group key={`junction-road-${j.id}`}>
            <mesh
              position={[j.x, ROAD.asphaltTopY - ROAD.asphaltHeight / 2, northCenterZ]}
              receiveShadow
            >
              <boxGeometry args={[crossWidth, ROAD.asphaltHeight, crossSegmentLen]} />
              <meshStandardMaterial
                color="#cbd3de"
                map={textures?.asphalt ?? null}
                roughness={0.92}
                metalness={0.07}
              />
            </mesh>
            <mesh
              position={[j.x, ROAD.asphaltTopY - ROAD.asphaltHeight / 2, southCenterZ]}
              receiveShadow
            >
              <boxGeometry args={[crossWidth, ROAD.asphaltHeight, crossSegmentLen]} />
              <meshStandardMaterial
                color="#cbd3de"
                map={textures?.asphalt ?? null}
                roughness={0.92}
                metalness={0.07}
              />
            </mesh>

            {/* Subtle junction box surface tint */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[j.x, ROAD.markingY - 0.008, j.z]}>
              <planeGeometry args={[crossWidth + 0.15, arterialWidth + 0.15]} />
              <meshStandardMaterial
                color={isSelected ? '#0c233a' : PALETTE.junctionAsphalt}
                roughness={0.9}
                metalness={0.08}
                transparent
                opacity={isSelected ? 0.45 : 0.4}
              />
            </mesh>

            {/* Selected-junction outline frame */}
            {isSelected && (
              <group>
                {[
                  { pos: [j.x, ROAD.markingY + 0.005, -ROAD.mainHalfWidth + 0.12], size: [crossWidth, 0.015, 0.14] },
                  { pos: [j.x, ROAD.markingY + 0.005, ROAD.mainHalfWidth - 0.12], size: [crossWidth, 0.015, 0.14] },
                  { pos: [j.x - ROAD.crossHalfWidth + 0.12, ROAD.markingY + 0.005, 0], size: [0.14, 0.015, arterialWidth] },
                  { pos: [j.x + ROAD.crossHalfWidth - 0.12, ROAD.markingY + 0.005, 0], size: [0.14, 0.015, arterialWidth] },
                ].map((bar, idx) => (
                  <mesh key={`sel-${j.id}-${idx}`} position={bar.pos}>
                    <boxGeometry args={bar.size} />
                    <meshStandardMaterial
                      color="#38bdf8"
                      emissive="#38bdf8"
                      emissiveIntensity={0.65}
                    />
                  </mesh>
                ))}
              </group>
            )}

            {/* Four Zebra Crossings */}
            <ZebraCrossing x={j.x - ROAD.zebraOffsetFromCenter} z={0} orientation="vertical" />
            <ZebraCrossing x={j.x + ROAD.zebraOffsetFromCenter} z={0} orientation="vertical" />
            <ZebraCrossing x={j.x} z={-ROAD.crossZebraOffset} orientation="horizontal" />
            <ZebraCrossing x={j.x} z={ROAD.crossZebraOffset} orientation="horizontal" />

            {/* Stop Lines (Indian LHT) */}
            <mesh position={[j.x - 7.85, ROAD.markingY, -2.55]}>
              <boxGeometry args={[0.3, 0.016, 4.3]} />
              <meshStandardMaterial color={PALETTE.stopLine} roughness={0.68} />
            </mesh>
            <mesh position={[j.x + 7.85, ROAD.markingY, 2.55]}>
              <boxGeometry args={[0.3, 0.016, 4.3]} />
              <meshStandardMaterial color={PALETTE.stopLine} roughness={0.68} />
            </mesh>
            <mesh position={[j.x + 2.05, ROAD.markingY, -8.25]}>
              <boxGeometry args={[3.6, 0.016, 0.3]} />
              <meshStandardMaterial color={PALETTE.stopLine} roughness={0.68} />
            </mesh>
            <mesh position={[j.x - 2.05, ROAD.markingY, 8.25]}>
              <boxGeometry args={[3.6, 0.016, 0.3]} />
              <meshStandardMaterial color={PALETTE.stopLine} roughness={0.68} />
            </mesh>

            {/* Painted Directional Approach Arrows */}
            <LaneArrow x={j.x - 10.6} z={-1.62} rotationY={0} />
            <LaneArrow x={j.x - 10.6} z={-3.62} rotationY={0} />
            <LaneArrow x={j.x + 10.6} z={1.62} rotationY={Math.PI} />
            <LaneArrow x={j.x + 10.6} z={3.62} rotationY={Math.PI} />
            <LaneArrow x={j.x + 2.1} z={-11.2} rotationY={-Math.PI / 2} />
            <LaneArrow x={j.x - 2.1} z={11.2} rotationY={Math.PI / 2} />

            {/* Cross-street center yellow dashed divider & outer white lines */}
            <DashedLine
              start={-ROAD.crossHalfLength + 0.5}
              end={-ROAD.crossZebraOffset - 1.5}
              fixedCoord={j.x}
              axis="z"
              dashLen={1.6}
              gap={1.6}
              color={PALETTE.accentAmber}
            />
            <DashedLine
              start={ROAD.crossZebraOffset + 1.5}
              end={ROAD.crossHalfLength - 0.5}
              fixedCoord={j.x}
              axis="z"
              dashLen={1.6}
              gap={1.6}
              color={PALETTE.accentAmber}
            />
            <EdgeLine
              start={-ROAD.crossHalfLength}
              end={-ROAD.mainHalfWidth}
              fixedCoord={j.x - ROAD.crossHalfWidth + 0.28}
              axis="z"
            />
            <EdgeLine
              start={-ROAD.crossHalfLength}
              end={-ROAD.mainHalfWidth}
              fixedCoord={j.x + ROAD.crossHalfWidth - 0.28}
              axis="z"
            />
            <EdgeLine
              start={ROAD.mainHalfWidth}
              end={ROAD.crossHalfLength}
              fixedCoord={j.x - ROAD.crossHalfWidth + 0.28}
              axis="z"
            />
            <EdgeLine
              start={ROAD.mainHalfWidth}
              end={ROAD.crossHalfLength}
              fixedCoord={j.x + ROAD.crossHalfWidth - 0.28}
              axis="z"
            />
          </group>
        );
      })}

      {/* Arterial lane dividers & edge lines */}
      {ARTERIAL_BLOCKS.map((block) => {
        const innerStart = block.id === 'west' ? block.xMin + 0.6 : block.xMin + 4.4;
        const innerEnd = block.id === 'east' ? block.xMax - 0.6 : block.xMax - 4.4;
        if (innerEnd - innerStart <= 2.5) return null;

        return (
          <group key={`markings-${block.id}`}>
            <DashedLine start={innerStart} end={innerEnd} fixedCoord={-2.65} axis="x" />
            <DashedLine start={innerStart} end={innerEnd} fixedCoord={2.65} axis="x" />
            <EdgeLine start={block.xMin} end={block.xMax} fixedCoord={-ROAD.mainHalfWidth + 0.3} axis="x" />
            <EdgeLine start={block.xMin} end={block.xMax} fixedCoord={ROAD.mainHalfWidth - 0.3} axis="x" />
          </group>
        );
      })}

      <ArterialMedians />
      <FootpathBlocks paverTex={textures?.paver ?? null} />
    </group>
  );
}
