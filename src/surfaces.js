// The valley's textures: small pixel-art tiles drawn in code, kept in one array texture so a whole landmark (or the
// whole terrain) can mix stone, timber, plaster, tiles and grass in a single draw call. Each tile is a tint around 1,
// so the colors stay where they always were: in the vertices. ps1.js samples them (material.userData.surf).
import * as THREE from 'three';
import { pixelTexture } from './ps1.js';

export const TILE = 32; // texels on a side
// layer order; the ground ones are chosen by the weights that world.js gives every terrain vertex
export const LAYERS = [
  'plain', 'stone', 'ashlar', 'plank', 'timber', 'plaster', 'roof', 'iron', 'marble', 'straw', 'cloth', 'bark', 'window', 'slab',
  'grass', 'dirt', 'cobble', 'rock', 'ash', 'snow', 'mud', 'litter', 'heather', 'needles',
  'tuft', 'fern', 'bloom', 'reed', 'stalk',
];
export const LAYER = Object.fromEntries(LAYERS.map((k, i) => [k, i]));
// the kinds of ground, in the order of the terrain's weights (grass is what is left)
export const GROUNDS = ['dirt', 'cobble', 'rock', 'ash', 'snow', 'mud', 'litter', 'heather'];
export const GROUND_LAYERS = Object.fromEntries(['grass', ...GROUNDS].map((k) => [k, LAYER[k]]));
// metres one tile covers
const SPAN = { stone: 2, ashlar: 4.2, plank: 1.6, timber: 1.6, plaster: 3, roof: 2, marble: 2.4, slab: 3, cloth: 1.2, straw: 1.2, bark: 1.4 };
export const spanOf = (layer) => SPAN[LAYERS[layer]] || 2;

// What each color of the palette in structures.js is made of. A piece can say it itself (box(..., { tex: 'plank' })).
const MADE_OF = {
  plaster: [0xe6d6b0, 0xd8b8a0, 0x9a8a70, 0xcfc0a0],
  timber: [0x3a2414, 0x5a3820, 0x4a3420],
  plank: [0x6a4428, 0x7a5434, 0x5a3a22],
  stone: [0x8a8494, 0x7a7484, 0x9a94a4, 0x6a6474, 0x8a8078, 0x6a7a62, 0x7a7488, 0x8a8498, 0x4a4040],
  ashlar: [0x4c4560, 0x352f45, 0x4a4454],
  roof: [0xb03030, 0x2a7a8a, 0x6a3a9a, 0xc07a20, 0x3a7a3a, 0x3a3a5a, 0x2a1a14, 0x3a2a24, 0x5a1030, 0x7a2a22, 0x4a5a3a],
  iron: [0x1c1a22, 0x101014],
  marble: [0xc8c4d8, 0xa098a8, 0x8e8ea0, 0x7a8476, 0x9a92a6],
  straw: [0xd8b040, 0xd8b840, 0xc8a030, 0xb8963a],
  cloth: [0xa89468, 0x9a2020, 0xd8ccb0, 0xa0102a, 0xb01030, 0x6a4a8a, 0xb00c24],
  cobble: [0x6a6058],
  slab: [0x5a5462, 0x2e2a38],
  dirt: [0x4a3a28, 0x3a2a1a],
  window: [0xffb040, 0xff6020],
};
const BY_COLOR = new Map();
for (const [k, list] of Object.entries(MADE_OF)) for (const c of list) BY_COLOR.set(c, LAYER[k]);
export const layerOf = (color, tex) => (tex ? LAYER[tex] : BY_COLOR.get(color)) ?? 0;

// ------------------------------------------------------------------ drawing
// every painter gets (x, y, r, n, c) — r() random, n(x, y, s) soft tileable noise of cell s, c(i) a fixed random number —
// and returns a tone, [r, g, b] or [r, g, b, a] (a 0 cuts the texel out, on the materials that ask for it); y points up
const PAINT = {
  plain: (x, y, r) => 0.93 + r() * 0.14,
  stone(x, y, r, n, c) {
    const row = y >> 3, off = row & 1 ? 8 : 0, bx = ((x + off) % TILE) >> 4, fx = (x + off) & 15, fy = y & 7;
    if (fy === 0 || fx === 0) return 0.5 + r() * 0.12;
    let v = 0.84 + c(row * 7 + bx * 3) * 0.3 + (n(x, y, 5) - 0.5) * 0.22 + (r() - 0.5) * 0.08;
    if (fy === 7 || fx === 1) v += 0.1;
    if (fy === 1 || fx === 15) v -= 0.12;
    return n(x + 9, y, 8) > 0.68 ? [v * 0.82, v * 1.02, v * 0.78] : v; // moss
  },
  ashlar(x, y, r, n, c) {
    const row = y >> 3, off = [0, 11, 5, 19][row], q = (x + off) % TILE, w = [16, 13, 18, 14][row], bx = q < w ? 0 : 1, fx = bx ? q - w : q, fy = y & 7;
    if (fy === 0 || fx === 0) return 0.45 + r() * 0.15;
    let v = 0.86 + c(row * 5 + bx * 11) * 0.34 + (n(x, y, 6) - 0.5) * 0.3 + (r() - 0.5) * 0.1;
    if (fy === 7) v += 0.16;
    if (fy === 1) v -= 0.12;
    return v;
  },
  plank(x, y, r, n, c) {
    const b = x >> 3, fx = x & 7, joint = (y + b * 13) % TILE;
    if (fx === 0) return 0.45 + r() * 0.1;
    if (joint === 0) return 0.55;
    if ((joint === 2 || joint === TILE - 2) && (fx === 2 || fx === 6)) return 0.5;
    return 0.82 + c(b * 9 + (joint > 16 ? 1 : 0)) * 0.3 + (c(x * 3 + 40 + ((y >> 3) & 1) * 5) - 0.5) * 0.28 + (r() - 0.5) * 0.08 + (fx === 1 ? 0.08 : 0);
  },
  timber: (x, y, r, n, c) => 0.9 + (c(x * 5 + 7) - 0.5) * 0.5 + (n(x, y, 9) - 0.5) * 0.24 + (r() - 0.5) * 0.1,
  plaster(x, y, r, n) {
    let v = 0.98 + (n(x, y, 11) - 0.5) * 0.24 + (r() - 0.5) * 0.06;
    const crack = Math.abs(((x + Math.round(n(0, y, 7) * 9)) % TILE) - 13);
    if (crack < 1 && y > 6 && y < 24 && r() < 0.8) return v * 0.68;
    if (n(x + 5, y + 11, 8) > 0.72) return [v * 0.86, v * 0.8, v * 0.7]; // damp
    return v;
  },
  roof(x, y, r, n, c) {
    const row = y >> 3, off = row & 1 ? 4 : 0, i = ((x + off) % TILE) >> 3, fx = (x + off) & 7, fy = y & 7;
    const v = 0.82 + c(row * 9 + i * 5) * 0.34;
    if (fx === 0) return v * 0.62;
    if (fy <= 1 && (fx === 1 || fx === 7)) return v * 0.5; // rounded lower corners
    if (fy === 0) return v * 0.55;
    return v * (0.86 + fy * 0.04) + (r() - 0.5) * 0.08;
  },
  iron(x, y, r, n) {
    const v = 0.9 + (n(x, y, 6) - 0.5) * 0.5 + (r() - 0.5) * 0.14;
    if ((x & 15) === 4 && (y & 15) === 4) return 1.5;
    return n(x, y + 7, 7) > 0.66 ? [v * 1.5, v * 1.05, v * 0.8] : v; // rust
  },
  marble(x, y, r, n) {
    const v = 0.98 + (n(x, y, 8) - 0.5) * 0.26 + (r() - 0.5) * 0.05;
    const vein = Math.abs(((x + y * 2 + Math.round(n(x, y, 10) * 12)) % TILE) - 16);
    if (vein < 1) return v * 0.74;
    return n(x + 3, y + 17, 6) > 0.74 ? [v * 0.76, v * 0.86, v * 0.7] : v; // lichen
  },
  straw: (x, y, r, n, c) => 0.85 + (c(((x * 2 + y) % TILE) * 3 + ((y >> 2) & 3) * 17) - 0.5) * 0.6 + (r() - 0.5) * 0.15,
  cloth: (x, y, r, n, c) => 0.92 + ((x + y) & 1 ? 0.05 : -0.05) + Math.sin((x / TILE) * Math.PI * 6) * 0.1 + (n(x, y, 9) - 0.5) * 0.2,
  bark: (x, y, r, n, c) => 0.86 + (c(((x + ((y >> 2) & 1)) % TILE) * 7 + 3) - 0.5) * 0.7 + (r() - 0.5) * 0.14,
  // drawn to fit the pane: a cross of lead over glass lit from below
  window(x, y, r, n, c) {
    if (x < 2 || y < 2 || x > 29 || y > 29) return 0.3;
    if (x === 15 || x === 16 || y === 17 || y === 18) return 0.28;
    const v = 1.25 - Math.hypot(x - 16, y - 8) / 34 + (r() - 0.5) * 0.06;
    return [v, v * 0.95, v * 0.85];
  },
  slab(x, y, r, n, c) {
    const fx = x & 15, fy = y & 15;
    if (fx === 0 || fy === 0) return 0.55 + r() * 0.1;
    return 0.86 + c((x >> 4) * 3 + (y >> 4) * 7) * 0.26 + (n(x, y, 7) - 0.5) * 0.3 + (r() - 0.5) * 0.08;
  },
  grass(x, y, r, n, c) {
    const tuft = c(x * 11 + ((y + (x % 3) * 5) >> 2) * 31);
    const v = 0.8 + (n(x, y, 8) - 0.5) * 0.36 + (tuft - 0.5) * 0.5 + (((y + (x % 3) * 5) & 3) === 3 && tuft > 0.5 ? 0.28 : 0);
    return [v * 0.98, v, v * 0.9];
  },
  dirt(x, y, r, n, c) {
    const v = 0.92 + (n(x, y, 7) - 0.5) * 0.4 + (r() - 0.5) * 0.14;
    const p = c((x >> 1) * 13 + (y >> 1) * 57);
    return p > 0.94 ? (y & 1 ? 1.32 : 0.8) : v; // pebbles: lit above, dark below
  },
  cobble(x, y, r, n, c) {
    let d1 = 99, d2 = 99, id = 0;
    for (let j = -1; j <= 4; j++) for (let i = -1; i <= 4; i++) {
      const k = ((i + 4) % 4) + ((j + 4) % 4) * 4, px = i * 8 + 1 + c(k * 3) * 6, py = j * 8 + 1 + c(k * 3 + 1) * 6, d = Math.hypot(x - px, y - py);
      if (d < d1) { d2 = d1; d1 = d; id = k; } else if (d < d2) d2 = d;
    }
    const e = d2 - d1;
    return e < 1.2 ? 0.5 + r() * 0.08 : 0.84 + c(id * 7) * 0.3 + Math.min(e, 4) * 0.03 + (r() - 0.5) * 0.08;
  },
  rock(x, y, r, n) {
    const v = 0.9 + (n(x, y, 10) - 0.5) * 0.6 + (r() - 0.5) * 0.1;
    const s = (y + Math.round(n(x, y, 9) * 14)) % 11;
    return s === 0 ? v * 0.62 : s === 1 ? v * 1.18 : v;
  },
  ash(x, y, r, n, c) {
    let d1 = 99, d2 = 99;
    for (let j = -1; j <= 3; j++) for (let i = -1; i <= 3; i++) {
      const k = ((i + 3) % 3) + ((j + 3) % 3) * 3, d = Math.hypot(x - (i * 10.67 + c(k * 5) * 9), y - (j * 10.67 + c(k * 5 + 2) * 9));
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    return d2 - d1 < 0.8 ? 0.62 : 0.95 + (n(x, y, 8) - 0.5) * 0.34 + (r() - 0.5) * 0.14;
  },
  snow: (x, y, r, n) => 1 + (n(x, y, 9) - 0.5) * 0.24 + (r() > 0.96 ? 0.2 : 0),
  mud: (x, y, r, n) => 0.95 + Math.sin((y + n(x, y, 8) * 10) * 0.785) * 0.12 + (n(x, y, 6) - 0.5) * 0.3 + (r() - 0.5) * 0.08,
  litter(x, y, r, n, c) {
    const p = c((x >> 1) * 5 + ((y + (x >> 2)) >> 1) * 41), v = 0.88 + (n(x, y, 7) - 0.5) * 0.4 + (r() - 0.5) * 0.12;
    return p > 0.86 ? [v * 1.7, v * 1.15, v * 0.7] : p < 0.08 ? v * 0.6 : v; // fallen leaves
  },
  heather(x, y, r, n, c) {
    const v = PAINT.grass(x, y, r, n, c), p = c(x * 17 + (y >> 1) * 5 + 9);
    return p > 0.8 ? [1.35, 1.05, 1.45] : [v[0] * 0.8, v[1] * 0.95, v[2] * 0.85];
  },
  // boughs of a pine: three rows of drooping tips, the last one hanging free
  needles(x, y, r, n, c) {
    const row = Math.floor(y / 11), fy = y - row * 11, w = 8, off = row & 1 ? 4 : 0, i = ((x + off) % TILE) >> 3, fx = Math.abs(((x + off) & 7) - 3.5);
    const tip = 1 + fx * 1.5 + c(i * 5 + row * 13) * 2.5;
    if (fy < tip) return row === 0 ? [0, 0, 0, 0] : 0.42 + r() * 0.1;
    const v = 0.62 + (fy - tip) * 0.07 + c(i * 3 + row * 7) * 0.14 + (r() - 0.5) * 0.2;
    return fy < tip + 1.5 ? v * 1.5 : v;
  },
};

// what grows in tufts (valley.js): blades from the bottom edge up, each { x, height, lean }, one or two texels wide
const blades = (n, h0, h1, lean, wide, head) => (x, y, r, n2, c) => {
  let best = null;
  for (let i = 0; i < n; i++) {
    const h = h0 + c(i * 3 + n) * (h1 - h0), k = y / h;
    if (k > 1) continue;
    const at = 3 + (i / (n - 1)) * 25 + (c(i * 5 + 1) - 0.5) * 3 + (c(i * 7 + 2) - 0.5) * lean * k * k, d = Math.abs(x - at);
    if (head && k > 1 - head / h && d < head / 2) return [1.55, 1.55, 1.55];
    if (d < wide * (1 - k * 0.55)) best = 0.62 + k * 0.6 + (i % 3) * 0.1;
  }
  return best == null ? [0, 0, 0, 0] : head ? [best * 0.32, best * 0.5, best * 0.25] : best;
};
Object.assign(PAINT, {
  tuft: blades(13, 13, 31, 16, 1.5),
  bloom: blades(7, 15, 30, 8, 0.8, 5),
  reed: blades(8, 20, 31, 7, 1.1),
  stalk: blades(6, 12, 30, 18, 0.7),
  // a fern: three arching fronds with their leaflets
  fern(x, y, r, n, c) {
    for (const [s, h] of [[-1, 0.9], [1, 0.8], [0.15, 1.15]]) {
      const t = y / (26 * h), at = 16 + s * 15 * t * t;
      if (t > 1) continue;
      const w = (1 - t) * 7 * Math.min(1, t * 4) + 0.8;
      if (Math.abs(x - at) < 0.8) return 0.7;
      if (Math.abs(x - at) < w && (y + (Math.abs(x - at) >> 0)) % 3 !== 0) return 0.75 + t * 0.6;
    }
    return [0, 0, 0, 0];
  },
});

// how far each tile strays from its mean (1: as painted): the ground needs more to read at a grazing angle in the dark
const CONTRAST = { grass: 1.7, dirt: 2, roof: 1.35, litter: 1.5, ash: 1.6, rock: 1.3, mud: 1.5, heather: 1.4, plank: 1.2 };

let tex = null;
export function surfaceTexture() {
  if (tex) return tex;
  const px = TILE * TILE, data = new Uint8Array(px * 4 * LAYERS.length);
  LAYERS.forEach((name, layer) => {
    let s = 7919 * (layer + 3);
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const grid = Array.from({ length: 256 }, r), c = (i) => grid[((i % 256) + 256) % 256];
    // value noise that wraps around the tile
    const n = (x, y, cell) => {
      const N = Math.max(2, Math.round(TILE / cell)), u = (x / TILE) * N, v = (y / TILE) * N, i = Math.floor(u), j = Math.floor(v);
      const a = u - i, b = v - j, sa = a * a * (3 - 2 * a), sb = b * b * (3 - 2 * b), g = (p, q) => c((((p % N) + N) % N) * 7 + (((q % N) + N) % N) * 29 + N);
      return (g(i, j) * (1 - sa) + g(i + 1, j) * sa) * (1 - sb) + (g(i, j + 1) * (1 - sa) + g(i + 1, j + 1) * sa) * sb;
    };
    const out = [];
    let sum = 0;
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const v = PAINT[name](x, y, r, n, c), t = Array.isArray(v) ? v : [v, v, v];
      sum += t[3] === 0 ? 1 : t[0] * 0.3 + t[1] * 0.59 + t[2] * 0.11;
      out.push(t);
    }
    const K = CONTRAST[name] || 1;
    const k = name === 'window' ? 1 : px / sum; // every tile averages 1: a wall seen from afar keeps its color
    out.forEach((t, i) => {
      const o = (layer * px + i) * 4;
      for (let a = 0; a < 3; a++) data[o + a] = Math.max(0, Math.min(255, Math.round((1 + (t[a] * k - 1) * K) * 160))); // 160 = 1.0 (ps1.js)
      data[o + 3] = t[3] === 0 ? 0 : 255;
    });
  });
  tex = new THREE.DataArrayTexture(data, TILE, TILE, LAYERS.length);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return pixelTexture(tex);
}

// ------------------------------------------------------------------ mapping
// Writes the texture coordinates (in tiles) and the layer of one box/cylinder made by models.js, before it is moved
// into place. Boxes are projected from their six sides, cylinders are wrapped; wood runs along the piece's longest
// side. PS1-style affine warping is kept for small pieces only: on a wall ten metres long it would tear the picture.
export function mapPart(geo, color, o, at) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, n = pos.count, P = geo.parameters || {};
  const layer = layerOf(color, o.tex), name = LAYERS[layer], span = o.span || spanOf(layer);
  const uv = new Float32Array(n * 2), sf = new Float32Array(n * 2);
  const sx = o.s?.[0] ?? 1, sy = o.s?.[1] ?? 1, sz = o.s?.[2] ?? 1;
  geo.boundingBox || geo.computeBoundingBox();
  const b = geo.boundingBox, dim = [(b.max.x - b.min.x) * sx, (b.max.y - b.min.y) * sy, (b.max.z - b.min.z) * sz];
  const big = Math.max(...dim), warp = Math.max(0, Math.min(1, (7 - big) / 4));
  const h = Math.abs(Math.sin(at.x * 12.9898 + at.y * 4.1414 + at.z * 78.233) * 43758.5453), ox = Math.floor((h % 1) * TILE) / TILE, oy = Math.floor(((h * 7) % 1) * 4) / 4;
  const wood = name === 'plank' || name === 'timber' || name === 'bark', fit = name === 'window';
  const round = P.radialSegments && !o.s, side = round ? (P.radialSegments + 1) * ((P.heightSegments || 1) + 1) : 0;
  const around = round ? Math.max(1, Math.round((Math.max(P.radiusTop, P.radiusBottom) * 6.283) / span)) : 0;
  for (let i = 0; i < n; i++) {
    let u, v;
    const x = pos.getX(i) * sx, y = pos.getY(i) * sy, z = pos.getZ(i) * sz;
    if (i < side) { // wrapped around
      u = (geo.attributes.uv.getX(i)) * around;
      v = y / span;
    } else {
      const ax = Math.abs(nor.getX(i)) / sx, ay = Math.abs(nor.getY(i)) / sy, az = Math.abs(nor.getZ(i)) / sz;
      let p, q, dp, dq;
      if (ay >= ax && ay >= az) { [p, q, dp, dq] = name === 'roof' ? [z, nor.getY(i) * x * (o.rz > 0 ? 1 : -1), 1, 1] : [x, z, dim[0], dim[2]]; } else if (ax >= az) [p, q, dp, dq] = [z, y, dim[2], dim[1]];
      else [p, q, dp, dq] = [x, y, dim[0], dim[1]];
      if (fit) { u = p / dp + 0.5; v = q / dq + 0.5; } else if (wood && dp > dq) { u = q / span; v = p / span; } else { u = p / span; v = q / span; }
    }
    uv[i * 2] = fit ? u : u + ox;
    uv[i * 2 + 1] = fit ? v : v + oy;
    sf[i * 2] = layer;
    sf[i * 2 + 1] = fit ? 1 : warp;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aSurf', new THREE.BufferAttribute(sf, 2));
}
