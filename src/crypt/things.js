// What stands in the catacombs: columns, statues, sarcophagi, braziers, gates, traps, urns and chests, all of colored
// boxes and cylinders (models.js). Every function draws into a group whose origin rests on the floor.
import * as THREE from 'three';
import { box, cyl, group, bake } from '../models.js';
import { SOLID, GLOW } from './stone.js';

export const C = {
  stone: 0x7c7690, pale: 0xa49cb4, dark: 0x3e384c, black: 0x1c1826, bone: 0xd8ccaa, boneDk: 0x9a8c6c, iron: 0x2a2832, rust: 0x5a3628,
  gold: 0xe0ac38, red: 0x8a1c2c, wood: 0x5c3c24, clay: 0xa8583a, clayDk: 0x74392a, moss: 0x4c6a48,
};
const PI = Math.PI;
export const at = (parent, x, y, z, ry = 0) => { const g = group(parent, '', x, y, z); g.rotation.y = ry; return g; };
// into one solid and one glowing mesh; keep: its groups stay apart, because one of them moves
export function seal(root, keep = false) {
  if (!keep) {
    const all = [];
    root.updateWorldMatrix(true, true);
    root.traverse((o) => { if (o.isMesh) all.push(o); });
    for (const m of all) if (m.parent !== root) root.attach(m);
    for (const g of [...root.children]) if (!g.isMesh && !g.isSprite) root.remove(g);
  }
  return bake(root, SOLID, GLOW, false, true);
}

export function column(p, x, z, h, r = 0.55, color = C.stone) {
  box(p, r * 2.9, 0.4, r * 2.9, C.dark, x, 0.2, z);
  box(p, r * 2.5, 0.25, r * 2.5, color, x, 0.5, z);
  for (let i = 0, n = Math.max(1, Math.round((h - 1.2) / 1.6)), d = (h - 1.2) / n; i < n; i++) cyl(p, r * 0.95, r, d - 0.05, 8, color, x, 0.62 + d * (i + 0.5), z, { ry: i * 0.4 });
  box(p, r * 2.5, 0.3, r * 2.5, color, x, h - 0.45, z);
  box(p, r * 3, 0.32, r * 3, C.dark, x, h - 0.15, z);
}
// a torch on the wall behind it (local -z)
export function sconce(p, x, y, z, ry, flame = 0xff8a28) {
  const g = at(p, x, y, z, ry);
  box(g, 0.3, 0.5, 0.08, C.iron, 0, 0, 0.05);
  box(g, 0.08, 0.08, 0.36, C.iron, 0, -0.05, 0.22);
  cyl(g, 0.13, 0.08, 0.34, 6, C.wood, 0, 0.12, 0.38);
  cyl(g, 0, 0.14, 0.44, 5, flame, 0, 0.48, 0.38, { glow: 2.6 });
  cyl(g, 0, 0.07, 0.34, 5, 0xffe08a, 0, 0.42, 0.38, { glow: 3 });
}
export function candles(p, x, z, n = 5, color = 0xffb850, seed = 1) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed, d = 0.12 + 0.13 * Math.sqrt(i), h = 0.14 + ((i * 37 + seed * 11) % 10) * 0.03;
    cyl(p, 0.045, 0.06, h, 5, 0xe8dcc0, x + Math.sin(a) * d, h / 2, z + Math.cos(a) * d);
    cyl(p, 0, 0.035, 0.12, 4, color, x + Math.sin(a) * d, h + 0.07, z + Math.cos(a) * d, { glow: 3 });
  }
}
export function skull(p, x, y, z, s = 1, ry = 0, color = C.bone) {
  const g = at(p, x, y, z, ry);
  box(g, 0.24 * s, 0.2 * s, 0.26 * s, color, 0, 0.18 * s, 0);
  box(g, 0.17 * s, 0.1 * s, 0.18 * s, color, 0, 0.05 * s, 0.03 * s);
  for (const k of [-1, 1]) box(g, 0.07 * s, 0.07 * s, 0.02 * s, C.black, k * 0.06 * s, 0.18 * s, 0.13 * s);
}
export function bones(p, x, z, rnd, n = 7, r = 0.8) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * PI * 2, d = rnd() * r, l = 0.35 + rnd() * 0.35;
    if (rnd() < 0.3) skull(p, x + Math.sin(a) * d, rnd() * 0.12, z + Math.cos(a) * d, 0.9 + rnd() * 0.3, rnd() * 6);
    else {
      const g = at(p, x + Math.sin(a) * d, 0.06 + rnd() * 0.12, z + Math.cos(a) * d, rnd() * 6);
      box(g, l, 0.06, 0.06, C.bone, 0, 0, 0, { rz: (rnd() - 0.5) * 0.4 });
      box(g, 0.09, 0.1, 0.11, C.boneDk, l / 2, 0, 0);
      box(g, 0.09, 0.1, 0.11, C.boneDk, -l / 2, 0, 0);
    }
  }
}
export function rubble(p, x, z, rnd, n = 6, r = 1, color = C.stone) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * PI * 2, d = rnd() * r, s = 0.2 + rnd() * 0.45;
    box(p, s, s * 0.7, s * 0.9, i % 3 ? color : C.dark, x + Math.sin(a) * d, s * 0.25, z + Math.cos(a) * d, { ry: rnd() * 6, rx: rnd() * 0.5, rz: rnd() * 0.5 });
  }
}
// an inscription, facing local +z
export function tablet(p, x, y, z, ry, color = 0xd8b060) {
  const g = at(p, x, y, z, ry);
  box(g, 1.7, 1.3, 0.16, C.dark, 0, 0, 0.08);
  box(g, 1.5, 1.1, 0.06, C.pale, 0, 0, 0.18);
  for (let i = 0; i < 5; i++) box(g, 1.2 - (i % 2) * 0.25 - (i === 4 ? 0.4 : 0), 0.055, 0.02, color, -(i % 2) * 0.06, 0.36 - i * 0.18, 0.22, { glow: 1.3 });
}
export function sarcophagus(p, color = C.stone, o = {}) {
  const l = o.l || 2.5, w = o.w || 1.15;
  box(p, w + 0.3, 0.2, l + 0.3, C.dark, 0, 0.1, 0);
  box(p, w, 0.75, l, color, 0, 0.55, 0);
  for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) box(p, 0.05, 0.42, 0.5, C.dark, s * (w / 2 + 0.01), 0.55, i * l * 0.29);
}
export function lid(p, color = C.pale, o = {}) {
  const l = o.l || 2.5, w = o.w || 1.15;
  box(p, w + 0.12, 0.2, l + 0.12, color, 0, 0.1, 0);
  // the effigy of whoever lies inside
  box(p, w * 0.5, 0.2, l * 0.55, color, 0, 0.28, 0.05);
  box(p, w * 0.72, 0.18, l * 0.2, color, 0, 0.28, -l * 0.16);
  box(p, 0.3, 0.24, 0.34, color, 0, 0.32, -l * 0.36);
  if (o.crown) box(p, 0.36, 0.12, 0.12, C.gold, 0, 0.42, -l * 0.44);
  else box(p, 0.09, 0.05, l * 0.42, C.iron, 0, 0.4, 0.12);
}
export function urn(p, kind = 0) {
  const a = kind % 2 ? C.clay : 0x6a7a8a, b = kind % 2 ? C.clayDk : 0x46525e;
  cyl(p, 0.26, 0.17, 0.3, 8, b, 0, 0.15, 0);
  cyl(p, 0.2, 0.3, 0.3, 8, a, 0, 0.45, 0);
  cyl(p, 0.31, 0.31, 0.07, 8, C.gold, 0, 0.32, 0);
  cyl(p, 0.13, 0.16, 0.12, 8, b, 0, 0.65, 0);
  cyl(p, 0.2, 0.17, 0.07, 8, a, 0, 0.73, 0);
}
export function chestBase(p) {
  box(p, 1.1, 0.5, 0.7, C.wood, 0, 0.27, 0);
  for (const x of [-0.48, 0, 0.48]) box(p, 0.1, 0.54, 0.74, C.gold, x, 0.27, 0);
  box(p, 1.0, 0.06, 0.6, 0x120c08, 0, 0.5, 0);
}
export function chestLid(p) { // hinged at the back: origin on the hinge
  box(p, 1.12, 0.2, 0.72, 0x6c472a, 0, 0.1, 0.36);
  box(p, 1.12, 0.12, 0.46, 0x6c472a, 0, 0.24, 0.36);
  for (const x of [-0.48, 0, 0.48]) { box(p, 0.1, 0.24, 0.76, C.gold, x, 0.1, 0.36); box(p, 0.1, 0.14, 0.48, C.gold, x, 0.25, 0.36); }
  box(p, 0.2, 0.22, 0.06, C.gold, 0, 0.0, 0.75);
}

// ------------------------------------------------------------------ the three stone figures (they face local +z)
export function figure(p, who) {
  const s = C.pale, d = C.stone;
  box(p, 1.25, 0.25, 1.25, C.dark, 0, 0.12, 0);
  box(p, 1.0, 0.55, 1.0, d, 0, 0.5, 0);
  // which way it looks: an arrow at its feet, low enough to be read from above too (isometric view)
  box(p, 0.16, 0.2, 0.3, C.gold, 0, 0.62, 0.45, { glow: 0.9 });
  for (const [w, z] of [[0.62, 0.78], [0.42, 0.95], [0.2, 1.12]]) box(p, w, 0.1, 0.15, C.gold, 0, 0.08, z, { glow: 1.1 });
  const y = 0.78;
  cyl(p, 0.27, 0.46, 1.25, 7, s, 0, y + 0.62, 0);
  box(p, 0.72, 0.6, 0.4, s, 0, y + 1.5, 0);
  cyl(p, 0.16, 0.18, 0.36, 7, s, 0, y + 1.98, 0.03);
  box(p, 0.1, 0.06, 0.05, C.black, 0, y + 1.98, 0.2);
  if (who === 'warrior') {
    box(p, 0.4, 0.2, 0.42, d, 0, y + 2.18, 0);
    cyl(p, 0, 0.12, 0.34, 4, d, 0, y + 2.42, 0);
    box(p, 0.13, 1.7, 0.06, C.iron, 0, y + 0.85, 0.5);
    box(p, 0.5, 0.1, 0.1, C.gold, 0, y + 1.42, 0.5);
    for (const k of [-1, 1]) { box(p, 0.2, 0.56, 0.24, s, k * 0.4, y + 1.36, 0.16, { rx: -0.7 }); box(p, 0.34, 0.2, 0.44, d, k * 0.42, y + 1.76, 0); }
  } else if (who === 'queen') {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; box(p, 0.07, 0.24, 0.07, C.gold, Math.sin(a) * 0.15, y + 2.26, Math.cos(a) * 0.15 + 0.03); }
    cyl(p, 0.24, 0.42, 0.9, 7, d, 0, y + 1.66, -0.16);
    cyl(p, 0.46, 0.62, 0.7, 7, s, 0, y + 0.3, 0);
    for (const k of [-1, 1]) box(p, 0.15, 0.56, 0.2, s, k * 0.24, y + 1.36, 0.24, { rx: -0.9, rz: k * 0.4 });
    cyl(p, 0.09, 0.06, 0.16, 6, C.red, 0, y + 1.42, 0.42);
  } else {
    cyl(p, 0.13, 0.3, 0.46, 6, d, 0, y + 2.1, -0.04);
    box(p, 0.6, 1.0, 0.36, d, 0, y + 1.15, -0.12);
    for (const k of [-1, 1]) box(p, 0.16, 0.6, 0.2, d, k * 0.2, y + 1.4, 0.26, { rx: -1.1, rz: k * 0.45 });
    box(p, 0.12, 0.34, 0.14, s, 0, y + 1.6, 0.5, { rx: -0.2 });
    cyl(p, 0.04, 0.04, 0.6, 5, C.wood, 0.06, y + 1.0, 0.42);
  }
}

// ------------------------------------------------------------------ the four braziers and the hour each one stands for
export const HOURS = ['dawn', 'noon', 'dusk', 'moon'];
export const HOUR_COLOR = { dawn: 0xff9ab0, noon: 0xffe060, dusk: 0xff5a24, moon: 0x86b4ff };
export function brazier(p) {
  cyl(p, 0.75, 0.9, 0.24, 8, C.dark, 0, 0.12, 0);
  box(p, 0.95, 1.05, 0.95, C.stone, 0, 0.72, 0);
  box(p, 1.12, 0.14, 1.12, C.dark, 0, 1.28, 0);
  cyl(p, 0.62, 0.36, 0.34, 8, C.iron, 0, 1.5, 0);
}
export function hourSign(p, hour) { // on each side of the plinth, so it is read from anywhere
  const c = HOUR_COLOR[hour], o = { glow: 1.7 };
  for (let k = 0; k < 4; k++) {
    const g = at(p, 0, 0.72, 0, (k * PI) / 2), z = 0.49;
    if (hour === 'noon') {
      cyl(g, 0.2, 0.2, 0.05, 10, c, 0, 0, z, { ...o, rx: PI / 2 });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; box(g, 0.05, 0.13, 0.04, c, Math.sin(a) * 0.32, Math.cos(a) * 0.32, z, { ...o, rz: -a }); }
    } else if (hour === 'moon') {
      for (let i = 0; i < 7; i++) { const a = -0.3 - i * 0.42; box(g, 0.11, 0.15 + 0.03 * Math.min(i, 6 - i), 0.04, c, Math.sin(a) * 0.24 + 0.05, Math.cos(a) * 0.24, z, { ...o, rz: -a }); }
      box(g, 0.07, 0.07, 0.04, c, 0.2, 0.16, z, o);
    } else {
      // the sun on the horizon: rising with its rays up, or half sunk with waves under it
      const up = hour === 'dawn';
      for (const [w, y] of [[0.44, 0.02], [0.36, 0.1], [0.2, 0.17]]) box(g, w, 0.08, 0.04, c, 0, y - (up ? 0 : 0.02), z, o);
      box(g, 0.78, 0.05, 0.04, c, 0, -0.06, z, o);
      if (up) for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) box(g, 0.05, 0.13, 0.04, c, Math.sin(a) * 0.36, 0.02 + Math.cos(a) * 0.36, z, { ...o, rz: -a });
      else for (const [w, y] of [[0.56, -0.17], [0.34, -0.28]]) box(g, w, 0.05, 0.04, c, 0, y, z, o);
    }
  }
}
export function flame(p, color, size = 1) {
  cyl(p, 0, 0.42 * size, 1.05 * size, 6, color, 0, 0.5 * size, 0, { glow: 2.4 });
  cyl(p, 0, 0.26 * size, 1.4 * size, 5, 0xffe8b0, 0, 0.6 * size, 0, { glow: 2.6, ry: 0.5 });
}

// ------------------------------------------------------------------ gates: `len` metres wide along local x, 0 at the centre
export function bars(p, len, h = 4.2) {
  for (let i = 0, n = Math.round(len / 0.45); i <= n; i++) {
    const x = -len / 2 + (len * i) / n;
    box(p, 0.1, h, 0.1, C.iron, x, h / 2 + 0.25, 0);
    cyl(p, 0.08, 0, 0.28, 4, C.rust, x, 0.14, 0);
  }
  for (const y of [0.7, 2.1, 3.5]) box(p, len, 0.14, 0.16, C.rust, 0, y, 0);
}
export function doorLeaf(p, side, w = 3, h = 4.7) { // side -1 / 1: which half of the king's seal it holds
  box(p, w, h, 0.5, C.stone, 0, h / 2, 0);
  for (const z of [-0.27, 0.27]) {
    box(p, w - 0.5, h - 0.7, 0.08, C.dark, 0, h / 2, z);
    for (const y of [0.9, 2.35, 3.8]) box(p, w - 0.3, 0.16, 0.14, C.gold, 0, y, z);
    for (let i = 0; i < 3; i++) skull(p, -w / 2 + 0.6 + i * 0.9, 1.35, z * 1.2, 1.2, z < 0 ? PI : 0);
    box(p, 0.16, h - 0.4, 0.14, C.gold, -side * (w / 2 - 0.1), h / 2, z);
  }
}
export function crackedWall(p, len = 4, h = 3.6) {
  for (let y = 0, n = 0; y < h; y += 0.72, n++)
    for (let x = -len / 2 - (n % 2) * 0.5; x < len / 2; x += 1) {
      const a = Math.max(-len / 2, x), b = Math.min(len / 2, x + 1);
      if (b - a > 0.05) box(p, b - a - 0.04, 0.68, 0.7, (n + Math.round(x)) % 3 ? 0x6a746c : 0x59605c, (a + b) / 2, y + 0.36, ((n * 7 + Math.round(x * 2) * 3) % 5) * 0.03);
    }
  // light seeps through the cracks
  for (const [x, y, w, l, r] of [[-0.3, 2.3, 0.07, 1.1, 0.5], [0.05, 1.6, 0.08, 0.9, -0.6], [-0.25, 0.95, 0.06, 0.9, 0.35], [0.5, 2.0, 0.05, 0.8, -1.1], [-0.8, 1.5, 0.05, 0.7, 1.2]])
    box(p, w, l, 0.06, 0xffb060, x, y, 0.42, { rz: r, glow: 2.4 });
}

// ------------------------------------------------------------------ traps
export function pendulum(p, len) { // hangs from the origin; swings across local z
  box(p, 0.5, 0.3, 0.7, C.iron, 0, 0, 0);
  box(p, 0.12, len - 0.7, 0.12, C.rust, 0, -(len - 0.7) / 2, 0);
  box(p, 0.26, 0.4, 0.4, C.iron, 0, -len + 0.8, 0);
  for (const [w, y, c] of [[1.0, 0.42, 0x6a6878], [1.7, 0.14, 0x807e90], [2.0, -0.12, 0x9a98aa]]) box(p, 0.12, 0.28, w, c, 0, -len + y, 0);
  box(p, 0.07, 0.16, 1.8, 0xe8ecf4, 0, -len - 0.32, 0);
  for (const s of [-1, 1]) box(p, 0.07, 0.4, 0.14, 0xe8ecf4, 0, -len - 0.12, s * 1.02, { rx: s * 0.35 });
  box(p, 0.09, 0.2, 0.5, C.red, 0, -len - 0.1, 0.3);
}
export function spikePlate(p) {
  box(p, 1.9, 0.06, 1.9, 0x4a3430, 0, 0.03, 0);
  box(p, 1.7, 0.02, 1.7, 0x241c22, 0, 0.065, 0);
}
export function spikes(p) {
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    cyl(p, 0, 0.12, 0.95, 5, 0xa8a4b4, i * 0.55, 0.47, j * 0.55);
    cyl(p, 0, 0.05, 0.3, 5, 0xe8ecf4, i * 0.55, 0.82, j * 0.55);
  }
}
export function boulder(p) {
  box(p, 1.3, 1.1, 1.2, 0x62605e, 0, 0, 0, { ry: 0.4, rx: 0.3 });
  box(p, 0.9, 1.2, 1.0, 0x77736e, 0.15, 0.05, -0.1, { ry: 1.1, rz: 0.4 });
}
