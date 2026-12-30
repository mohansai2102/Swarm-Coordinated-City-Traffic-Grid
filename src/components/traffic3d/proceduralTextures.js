import * as THREE from 'three';

/**
 * Lightweight cached procedural CanvasTexture generators matching a realistic
 * overcast architectural digital-twin aesthetic (crisp grey asphalt, light
 * concrete paver sidewalks, classic masonry/glass facades, and shopfronts).
 */

let cachedTextures = null;

function makeSeeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createAsphaltTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rng = makeSeeded(101);

  ctx.fillStyle = '#3c434d';
  ctx.fillRect(0, 0, size, size);

  // Realistic mineral aggregate grain
  for (let i = 0; i < 6500; i += 1) {
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    const v = 42 + Math.floor(rng() * 38);
    ctx.fillStyle = `rgba(${v}, ${v + 4}, ${v + 9}, ${0.22 + rng() * 0.25})`;
    ctx.fillRect(x, y, rng() > 0.72 ? 2 : 1, 1);
  }

  // Subtle darker tire-track wear along lanes
  ctx.fillStyle = 'rgba(26, 30, 36, 0.22)';
  ctx.fillRect(0, 30, size, 32);
  ctx.fillRect(0, 114, size, 32);
  ctx.fillRect(0, 192, size, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 2);
  tex.needsUpdate = true;
  return tex;
}

function createPaverTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rng = makeSeeded(202);

  ctx.fillStyle = '#7e8692';
  ctx.fillRect(0, 0, size, size);

  const tile = 32;
  for (let row = 0; row < size / tile; row += 1) {
    for (let col = 0; col < size / tile; col += 1) {
      const shade = 148 + Math.floor(rng() * 20);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 6})`;
      ctx.fillRect(col * tile + 1, row * tile + 1, tile - 2, tile - 2);
    }
  }

  // Fine stone speckle
  for (let i = 0; i < 600; i += 1) {
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(30,36,44,0.1)';
    ctx.fillRect(x, y, 2, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 5);
  tex.needsUpdate = true;
  return tex;
}

function createWindowFacadeTexture(seed, baseHex, corniceHex, glassLitHex) {
  const w = 128;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rng = makeSeeded(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural masonry grain
  for (let i = 0; i < 900; i += 1) {
    const x = Math.floor(rng() * w);
    const y = Math.floor(rng() * h);
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 1);
  }

  const cols = 4;
  const rows = 6;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r += 1) {
    // Horizontal stone ledge/cornice
    ctx.fillStyle = corniceHex;
    ctx.fillRect(0, r * cellH, w, 3);

    for (let c = 0; c < cols; c += 1) {
      const wx = c * cellW + 6;
      const wy = r * cellH + 8;
      const ww = cellW - 12;
      const wh = cellH - 13;

      // Recessed sill + dark frame
      ctx.fillStyle = '#242c38';
      ctx.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);
      ctx.fillStyle = corniceHex;
      ctx.fillRect(wx - 2, wy + wh, ww + 4, 2);

      // Reflective daylight window glass
      const litRoll = rng();
      if (litRoll > 0.72) {
        ctx.fillStyle = glassLitHex;
        ctx.globalAlpha = 0.6;
        ctx.fillRect(wx, wy, ww, wh);
        ctx.globalAlpha = 1;
      } else if (litRoll > 0.36) {
        ctx.fillStyle = '#334861';
        ctx.fillRect(wx, wy, ww, wh);
      } else {
        ctx.fillStyle = '#1f2b3b';
        ctx.fillRect(wx, wy, ww, wh);
      }

      // Cross window mullions
      ctx.fillStyle = '#2a3442';
      ctx.fillRect(wx + ww / 2 - 0.8, wy, 1.6, wh);
      ctx.fillRect(wx, wy + wh / 2 - 0.7, ww, 1.4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createShopfrontTexture() {
  const w = 128;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2a323e';
  ctx.fillRect(0, 0, w, h);

  // Bright glass display bays
  ctx.fillStyle = '#4c6178';
  ctx.fillRect(6, 10, 42, 46);
  ctx.fillStyle = '#d9b574';
  ctx.globalAlpha = 0.55;
  ctx.fillRect(8, 12, 38, 42);
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#3a4f66';
  ctx.fillRect(54, 10, 32, 46);
  ctx.fillStyle = '#7ba1bf';
  ctx.globalAlpha = 0.38;
  ctx.fillRect(56, 12, 28, 42);
  ctx.globalAlpha = 1;

  // Interior counter silhouettes
  ctx.fillStyle = 'rgba(28, 34, 44, 0.55)';
  ctx.fillRect(10, 38, 34, 16);
  ctx.fillRect(58, 40, 24, 14);

  // Classic corrugated steel shutter bay
  ctx.fillStyle = '#5d6775';
  ctx.fillRect(92, 10, 30, 46);
  ctx.fillStyle = '#353e4a';
  for (let y = 14; y < 54; y += 5) {
    ctx.fillRect(92, y, 30, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Returns lazily created, shared procedural textures for the realistic 3D scene.
 */
export function getProceduralTextures() {
  if (typeof document === 'undefined') return null;
  if (cachedTextures) return cachedTextures;

  cachedTextures = {
    asphalt: createAsphaltTexture(),
    paver: createPaverTexture(),
    facadeCool: createWindowFacadeTexture(301, '#858e9b', '#66707d', '#8ec5e8'),
    facadeWarm: createWindowFacadeTexture(402, '#a3998b', '#7d7468', '#f0cf95'),
    facadeMixed: createWindowFacadeTexture(503, '#727c8c', '#545d6b', '#a6c8e0'),
    shopfront: createShopfrontTexture(),
  };

  return cachedTextures;
}
