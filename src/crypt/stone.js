// The stone of the catacombs: textures, materials and the walls, floors and ceilings built from the plan.
// In the isometric view the ceilings vanish by themselves (they face down) and every wall between the hunter and the
// camera is cut low (cutaway), so nothing hides him; see cutView().
import * as THREE from 'three';
import { lambert, ps1, canvasTexture } from '../ps1.js';
import { FOG_EYE } from '../fog.js';
import { ROOMS, T, roomOfTile, floorOf } from './plan.js';
import { mulberry32 } from '../rng.js';

// ------------------------------------------------------------------ textures (32 texels for 2 m of stone)
const gray = (v) => { const c = Math.max(0, Math.min(255, Math.round(v))); return `rgb(${c},${c},${c})`; };
function speckle(g, s, rnd, amt) {
  const img = g.getImageData(0, 0, s, s), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const k = 1 + (rnd() - 0.5) * amt; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
  g.putImageData(img, 0, 0);
}
// courses of blocks: bw x bh texels, the joints dark, a lit edge on top of each one
function blocks(g, s, rnd, bw, bh, lo, hi) {
  g.fillStyle = gray(46); g.fillRect(0, 0, s, s);
  for (let y = 0, n = 0; y < s; y += bh, n++)
    for (let x = n % 2 ? -bw / 2 : 0; x < s; x += bw) {
      const v = lo + rnd() * (hi - lo);
      for (const dx of x < 0 ? [0, s] : [0]) { // the split block wraps around the edge
        g.fillStyle = gray(v); g.fillRect(x + dx + 1, y + 1, bw - 1, bh - 1);
        g.fillStyle = gray(v * 1.22); g.fillRect(x + dx + 1, y + 1, bw - 2, 1);
        g.fillStyle = gray(v * 0.72); g.fillRect(x + dx + 1, y + bh - 1, bw - 1, 1);
      }
    }
  for (let i = 0; i < 7; i++) { g.fillStyle = gray(60 + rnd() * 30); g.fillRect(Math.floor(rnd() * s), Math.floor(rnd() * s), 1 + Math.floor(rnd() * 3), 1); }
}
const TEX = {
  brick: (g, s, rnd) => { blocks(g, s, rnd, 16, 8, 120, 190); speckle(g, s, rnd, 0.25); },
  ashlar: (g, s, rnd) => { blocks(g, s, rnd, 32, 16, 140, 190); speckle(g, s, rnd, 0.2); },
  // skulls and the ends of long bones, stacked in courses
  skull: (g, s, rnd) => {
    g.fillStyle = gray(34); g.fillRect(0, 0, s, s);
    for (const [x0, y0] of [[0, 0], [16, 0], [8, 16], [24, 16]]) for (const dx of [0, -s]) {
      const x = x0 + dx, y = y0 + 1, v = 165 + ((x0 * 7) % 40);
      g.fillStyle = gray(v); g.fillRect(x + 3, y, 9, 8); g.fillRect(x + 2, y + 2, 11, 5); g.fillRect(x + 4, y + 8, 7, 2);
      g.fillStyle = gray(v * 1.2); g.fillRect(x + 4, y, 6, 1);
      g.fillStyle = gray(24); g.fillRect(x + 4, y + 4, 3, 3); g.fillRect(x + 9, y + 4, 3, 3); g.fillRect(x + 7, y + 7, 1, 1);
      for (const t of [5, 7, 9]) g.fillRect(x + t, y + 9, 1, 1);
    }
    for (const y of [12, 28]) for (let x = 0; x < s; x += 4) {
      const v = 110 + rnd() * 70;
      g.fillStyle = gray(v); g.fillRect(x, y, 3, 3);
      g.fillStyle = gray(v * 0.45); g.fillRect(x + 1, y + 1, 1, 1);
    }
    speckle(g, s, rnd, 0.18);
  },
  slab: (g, s, rnd) => {
    blocks(g, s, rnd, 32, 16, 120, 165);
    g.fillStyle = gray(60);
    for (let i = 0, x = 6, y = 3; i < 9; i++) { g.fillRect(x, y, 2, 1); x += Math.floor(rnd() * 3); y += 1; }
    speckle(g, s, rnd, 0.3);
  },
  checker: (g, s, rnd) => {
    for (const [x, y, v] of [[0, 0, 170], [16, 16, 160], [16, 0, 78], [0, 16, 70]]) {
      g.fillStyle = gray(v); g.fillRect(x, y, 16, 16);
      g.fillStyle = gray(v * 0.7); g.fillRect(x, y + 15, 16, 1); g.fillRect(x + 15, y, 1, 16);
    }
    speckle(g, s, rnd, 0.22);
  },
  mud: (g, s, rnd) => {
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { g.fillStyle = gray(80 + 50 * rnd()); g.fillRect(x, y, 1, 1); }
    for (let i = 0; i < 9; i++) { g.fillStyle = gray(130 + rnd() * 60); g.fillRect(Math.floor(rnd() * 28), Math.floor(rnd() * 28), 2 + Math.floor(rnd() * 3), 2); }
  },
};

// ------------------------------------------------------------------ the cutaway of the isometric view
const CUT = { value: new THREE.Vector4() }; // the hunter's x, z and the direction toward the camera
const CUT_Y = { value: new THREE.Vector2() }; // on, height everything near is cut at
const LOW = 0.6; // metres above the hunter's floor
// Called every frame. Returns (x, y, z) => whether that point is cut away right now (null when nothing is)
export function cutView(p) {
  const on = FOG_EYE.w > 0.5;
  CUT_Y.value.set(on ? 1 : 0, p.y + LOW);
  if (!on) return null;
  const dx = FOG_EYE.x - p.x, dz = FOG_EYE.z - p.z, d = Math.hypot(dx, dz) || 1;
  CUT.value.set(p.x, p.z, dx / d, dz / d);
  return (x, y, z) => y > p.y + LOW + Math.max(0, -((x - p.x) * dx + (z - p.z) * dz) / d - 1.2) * 1.6;
}
export function cutaway(mat) {
  const patch = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (s, r) => {
    patch(s, r);
    Object.assign(s.uniforms, { uCut: CUT, uCutY: CUT_Y });
    s.vertexShader = 'varying vec3 vCut;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = 'uniform vec4 uCut;\nuniform vec2 uCutY;\nvarying vec3 vCut;\n' + s.fragmentShader.replace('void main() {', `void main() {
      if (uCutY.x > 0.5 && vCut.y > uCutY.y + max(0.0, -dot(vCut.xz - uCut.xy, uCut.zw) - 1.2) * 1.6) discard;`);
  };
  mat.customProgramCacheKey = () => key + ':cut';
  return mat;
}
export const SOLID = cutaway(ps1(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 0.05));
export const GLOW = cutaway(ps1(new THREE.MeshBasicMaterial({ vertexColors: true })));

// ------------------------------------------------------------------ walls, floors and ceilings
class Quads {
  constructor() { this.pos = []; this.uv = []; this.col = []; }
  // corners as seen from the front: bottom left, bottom right, top right, top left; one uv and one color for each
  add(p, uv, c) {
    for (const i of [0, 1, 2, 0, 2, 3]) { this.pos.push(...p[i]); this.uv.push(...uv[i]); this.col.push(c[i].r, c[i].g, c[i].b); }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    return m;
  }
}

export function buildStone() {
  const sets = {}, quads = (k) => (sets[k] ??= new Quads());
  const rnd = mulberry32(4141), speck = new Map();
  // each corner keeps its own shade, shared by the faces that meet there
  const shade = (x, y, z) => { const k = `${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`; if (!speck.has(k)) speck.set(k, 0.84 + rnd() * 0.24); return speck.get(k); };
  const col = (tint, x, y, z, k) => tint.clone().multiplyScalar(k * shade(x, y, z));
  const solid = (i, j) => !roomOfTile(i, j);
  const DARK = new THREE.Color(0x171420);
  for (const r of ROOMS) {
    const tint = new THREE.Color(r.tint), roof = tint.clone().multiplyScalar(0.55);
    const fl = quads('floor:' + r.floor), wl = quads('wall:' + r.wall), ce = quads('wall:brick'), cap = quads('cap');
    for (let j = r.j; j < r.j + r.h; j++) for (let i = r.i; i < r.i + r.w; i++) {
      const x0 = r.x0 + (i - r.i) * T, z0 = r.z0 + (j - r.j) * T, x1 = x0 + T, z1 = z0 + T, f = (x, z) => floorOf(r, x, z);
      // how much the walls around a corner darken it
      const ao = (a, b) => { let n = 0; for (const [u, v] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (solid(i + a + u, j + b + v)) n++; return 1 - n * 0.17; };
      const floorQuad = (xa, za, xb, zb, y) => fl.add([[xa, y, zb], [xb, y, zb], [xb, y, za], [xa, y, za]], [[xa / 2, zb / 2], [xb / 2, zb / 2], [xb / 2, za / 2], [xa / 2, za / 2]],
        [col(tint, xa, y, zb, ao(0, 1)), col(tint, xb, y, zb, ao(1, 1)), col(tint, xb, y, za, ao(1, 0)), col(tint, xa, y, za, ao(0, 0))]);
      if (r.steps) {
        // four steps to each tile, along the slope (always north-south here); the walking surface is the smooth ramp
        for (let n = 0; n < 4; n++) {
          const za = z0 + (n * T) / 4, zb = za + T / 4, y = f(x0, (za + zb) / 2), up = f(x0, zb + T / 8) > y;
          floorQuad(x0, za, x1, zb, y);
          const zr = up ? zb : za, y2 = f(x0, zr + (up ? T / 8 : -T / 8));
          const e = col(tint, x0, y, zr, 0.5), e2 = col(tint, x1, y2, zr, 0.7);
          if (up) fl.add([[x1, y, zr], [x0, y, zr], [x0, y2, zr], [x1, y2, zr]], [[0, 0], [1, 0], [1, 0.25], [0, 0.25]], [e, e, e2, e2]);
          else fl.add([[x0, y, zr], [x1, y, zr], [x1, y2, zr], [x0, y2, zr]], [[0, 0], [1, 0], [1, 0.25], [0, 0.25]], [e, e, e2, e2]);
        }
      } else fl.add([[x0, f(x0, z1), z1], [x1, f(x1, z1), z1], [x1, f(x1, z0), z0], [x0, f(x0, z0), z0]], [[x0 / 2, z1 / 2], [x1 / 2, z1 / 2], [x1 / 2, z0 / 2], [x0 / 2, z0 / 2]],
        [col(tint, x0, 0, z1, ao(0, 1)), col(tint, x1, 0, z1, ao(1, 1)), col(tint, x1, 0, z0, ao(1, 0)), col(tint, x0, 0, z0, ao(0, 0))]);
      // the ceiling
      const y = r.top;
      ce.add([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [[x0 / 2, z0 / 2], [x1 / 2, z0 / 2], [x1 / 2, z1 / 2], [x0 / 2, z1 / 2]],
        [col(roof, x0, y, z0, ao(0, 0)), col(roof, x1, y, z0, ao(1, 0)), col(roof, x1, y, z1, ao(1, 1)), col(roof, x0, y, z1, ao(0, 1))]);
      // the walls on each side: down to the floor against rock, or only the lintel and the riser toward another room
      for (const [di, dj, ax, az, bx, bz] of [[0, -1, x0, z0, x1, z0], [0, 1, x1, z1, x0, z1], [-1, 0, x0, z1, x0, z0], [1, 0, x1, z0, x1, z1]]) {
        const n = roomOfTile(i + di, j + dj);
        if (n === r) continue;
        const ya = f(ax, az), yb = f(bx, bz);
        const strip = (la, lb, ha, hb) => {
          const h = Math.max(ha - la, hb - lb), k = Math.max(1, Math.round(h / 2));
          for (let s = 0; s < k; s++) {
            const p = (l, u, q) => l + ((u - l) * q) / k;
            const y0a = p(la, ha, s), y0b = p(lb, hb, s), y1a = p(la, ha, s + 1), y1b = p(lb, hb, s + 1);
            const u0 = (di ? az : ax) / 2, u1 = (di ? bz : bx) / 2;
            const dim = (yy) => 0.6 + 0.4 * Math.min(1, (yy - Math.min(ya, yb)) / 1.4) - 0.35 * Math.max(0, 1 - (r.top - yy) / 2.2);
            wl.add([[ax, y0a, az], [bx, y0b, bz], [bx, y1b, bz], [ax, y1a, az]], [[u0, y0a / 2], [u1, y0b / 2], [u1, y1b / 2], [u0, y1a / 2]],
              [col(tint, ax, y0a, az, dim(y0a)), col(tint, bx, y0b, bz, dim(y0b)), col(tint, bx, y1b, bz, dim(y1b)), col(tint, ax, y1a, az, dim(y1a))]);
          }
        };
        if (!n) {
          strip(ya, yb, r.top, r.top);
          // the rock seen from above when the wall is cut (isometric view), with a paler lip along the edge
          const lip = 0.3, h = 0.55, ox = di * lip, oz = dj * lip, far = 2;
          const L = tint.clone().multiplyScalar(0.32), q = (o0x, o0z, o1x, o1z, c) => cap.add(
            [[ax + o0x, ya + h, az + o0z], [bx + o0x, yb + h, bz + o0z], [bx + o1x, yb + h, bz + o1z], [ax + o1x, ya + h, az + o1z]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c, c, c, c]);
          q(0, 0, ox, oz, L);
          q(ox, oz, di * far, dj * far, DARK);
        } else {
          if (n.top < r.top - 0.05) strip(Math.max(ya, n.top), Math.max(yb, n.top), r.top, r.top);
          const na = floorOf(n, ax, az), nb = floorOf(n, bx, bz);
          if (na > ya + 0.05) strip(ya, yb, na, nb);
        }
      }
    }
  }
  const root = new THREE.Group();
  root.name = 'stone';
  for (const [k, q] of Object.entries(sets)) {
    let mat;
    if (k === 'cap') mat = cutaway(ps1(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    else mat = cutaway(lambert(0xffffff, { vertexColors: true, map: canvasTexture(32, TEX[k.split(':')[1]], 7) }));
    const m = q.mesh(mat);
    m.name = k;
    root.add(m);
  }
  return root;
}
