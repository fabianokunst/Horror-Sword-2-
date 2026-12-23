// The small life of the valley (a system of extras.js): grass, ferns and flowers around the hunter, smoke from the
// chimneys, crows that take wing when somebody comes near, rats, moths on the lamps, falling leaves, blood that stays
// on the ground for a while, the shadow under every creature, and crates, barrels and urns to break.
// Nothing here is saved. Everything is redrawn around the hunter with one draw call per kind of thing:
// tufts (this.grass), what faces the camera (this.life), what lies on the ground (this.ground) and the breakables.
import * as THREE from 'three';
import { lambert, canvasTexture } from './ps1.js';
import { Quads } from './quads.js';
import { heightAt, groundAt, groundKind, WATER, CASTLE, PLACES } from './world.js';
import { mulberry32 } from './rng.js';
import { surfaceTexture, LAYER } from './surfaces.js';
import { WORLD_MAT } from './structures.js';
import { group, box, cyl, bake } from './models.js';
import { sfx, registerSfx, synth } from './audio.js';

const PHONE = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

// ------------------------------------------------------------------ grass
const CELL = 5, REACH = PHONE ? 20 : 27; // meters: a cell of the lawn, and how far from the hunter it grows
const PER_CELL = PHONE ? 6 : 9, MAX_TUFTS = PHONE ? 420 : 1100;
// what grows on each kind of ground: [tile, how many (0-1), height, width, chance]
const FLORA = {
  grass: [['tuft', 0.95, 0.55, 0.85, 0.8], ['bloom', 0.95, 0.6, 0.7, 0.14], ['stalk', 0.95, 0.8, 0.7, 0.06]],
  heather: [['bloom', 1, 0.62, 0.9, 0.7], ['tuft', 1, 0.5, 0.8, 0.3]],
  litter: [['fern', 0.6, 0.7, 1.15, 0.6], ['tuft', 0.6, 0.45, 0.8, 0.4]],
  ash: [['stalk', 0.32, 0.65, 0.8, 0.9], ['tuft', 0.32, 0.35, 0.7, 0.1]],
  mud: [['reed', 0.7, 1.35, 0.9, 1]],
  rock: [['tuft', 0.15, 0.4, 0.7, 1]],
  dirt: [['tuft', 0.05, 0.3, 0.6, 1]],
};
const PETALS = [0xd8d0f0, 0xe0c050, 0xc04a60, 0x9a6ad0].map((c) => new THREE.Color(c));

// ------------------------------------------------------------------ pictures
// one strip of 16-pixel drawings; '.' is empty, the letters are the tones of TONES
const TONES = { a: [255, 255, 255], b: [170, 170, 170], c: [95, 95, 95], d: [40, 40, 40], r: [255, 60, 40] };
const ART = {
  crow: ['', '', '', '', '.....ddd', '....ddrdd', '..ccdddd', '.....dddd', '.....ddddd', '.....dddddd', '......dddddd', '.......dddddd', '........dddddd', '........d.d..dd', '........d.d', '.......cc.cc'],
  crowUp: ['', '..d..........d', '..dd........dd', '..ddd......ddd', '...ddd....ddd', '...dddd..dddd', '....dddddddd', '.....dddddd', '......dddd', '.......dd', '......dddd', '.......dd'],
  crowDown: ['', '', '', '', '', '.......dd', '......dddd', '....dddddddd', '..dddddddddddd', '.dddd..dd..dddd', 'ddd....dd....ddd', 'd.....dddd.....d', '......d..d'],
  ratA: ['', '', '', '', '', '', '', '', '', '....ccccc', '..ccccccccc', '.crcccccccccb', 'ccccccccccc.bb', '..c.c..c.c....bb'],
  ratB: ['', '', '', '', '', '', '', '', '', '....ccccc', '..cccccccccbb', '.crccccccccc.b', 'cccccccccccc.bb', '...cc...cc'],
  mothA: ['', '', '', '', '', '....aa....aa', '....baa..aab', '.....baaaab', '......baab', '.....bbddbb', '......b..b'],
  mothB: ['', '', '', '', '', '.......aa', '......baab', '......aaaa', '......baab', '......bddb', '.......bb'],
  leaf: ['', '', '', '', '', '......aa', '.....aaba', '....aabaa', '....abaa', '...cbaa', '...c'],
};
const CELLS = ['puffA', 'puffB', ...Object.keys(ART)], AT = Object.fromEntries(CELLS.map((k, i) => [k, i]));
function strip(cells, paint) {
  const t = canvasTexture(1, () => {}), c = t.image, n = 16;
  c.width = n * cells.length;
  c.height = n;
  const g = c.getContext('2d'), img = g.createImageData(c.width, n), rnd = mulberry32(9);
  cells.forEach((k, i) => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = paint(k, x, y, rnd);
      if (v) img.data.set(v, (y * c.width + i * n + x) * 4);
    }
  });
  g.putImageData(img, 0, 0);
  t.needsUpdate = true;
  return t;
}
const lifeStrip = () => strip(CELLS, (k, x, y, rnd) => {
  if (ART[k]) { const t = TONES[ART[k][y]?.[x]]; return t && [...t, 255]; }
  // a puff: a few lumps, lighter on top
  let v = 0;
  for (const [a, b, r] of k === 'puffA' ? [[8, 8, 6], [5, 9, 4], [11, 7, 4]] : [[7, 8, 5], [10, 10, 4], [9, 5, 4]]) v = Math.max(v, 1 - Math.hypot(x - a, y - b) / r);
  const tone = 150 + (15 - y) * 6 + rnd() * 20;
  return v > 0 && [tone, tone, tone, Math.min(255, v * 420)];
});
const GROUND_CELLS = ['blob', 'splatA', 'splatB', 'drops', 'scorch'], GAT = Object.fromEntries(GROUND_CELLS.map((k, i) => [k, i]));
const groundStrip = () => strip(GROUND_CELLS, (k, x, y, rnd) => {
  const d = Math.hypot(x - 7.5, y - 7.5) / 8, a = Math.atan2(y - 7.5, x - 7.5);
  if (k === 'blob') return d < 0.95 && [255, 255, 255, d < 0.62 ? 255 : 128]; // two flat tones: an even checker, not noise
  if (k === 'scorch') return d < 1 && [255, 255, 255, 255 * (1 - d) * (0.6 + rnd() * 0.8)];
  if (k === 'drops') { for (const [px, py, r] of [[4, 5, 1.6], [10, 3, 1.1], [12, 10, 1.8], [6, 12, 1.2], [8, 8, 0.8]]) if (Math.hypot(x - px, y - py) < r) return [255, 255, 255, 255]; return null; }
  const w = k === 'splatA' ? 0.55 + 0.3 * Math.sin(a * 5 + 1) + 0.12 * Math.sin(a * 11) : 0.6 + 0.25 * Math.sin(a * 3 + 2) + 0.2 * Math.sin(a * 8);
  const v = 190 + rnd() * 65;
  return d < w && [v, v, v, 255];
});

// ------------------------------------------------------------------ things to break
const THINGS = {
  crate: { r: 0.55, dust: 0x7a5434, bits: 0x6a4428, build(g) {
    box(g, 0.86, 0.8, 0.86, 0x7a5434, 0, 0.4, 0);
    for (const y of [0.07, 0.74]) box(g, 0.94, 0.12, 0.94, 0x3a2414, 0, y, 0);
    for (const e of [-1, 1]) for (const f of [-1, 1]) box(g, 0.13, 0.8, 0.13, 0x3a2414, e * 0.41, 0.4, f * 0.41);
    box(g, 0.1, 0.95, 0.06, 0x5a3a22, 0, 0.4, 0.44, { rz: 0.8 });
  } },
  barrel: { r: 0.5, dust: 0x6a4428, bits: 0x5a3a22, build(g) {
    cyl(g, 0.36, 0.44, 0.5, 8, 0x6a4428, 0, 0.76, 0);
    cyl(g, 0.44, 0.36, 0.52, 8, 0x6a4428, 0, 0.26, 0);
    for (const [y, r] of [[0.14, 0.41], [0.5, 0.47], [0.88, 0.41]]) cyl(g, r, r, 0.08, 8, 0x1c1a22, 0, y, 0);
    cyl(g, 0.32, 0.32, 0.03, 8, 0x3a2414, 0, 1.01, 0, { tex: 'plank' });
  } },
  urn: { r: 0.4, dust: 0xa85a38, bits: 0xb8683e, build(g) {
    const o = { tex: 'plaster' };
    cyl(g, 0.34, 0.18, 0.4, 7, 0xa85a38, 0, 0.2, 0, o);
    cyl(g, 0.2, 0.34, 0.3, 7, 0xa85a38, 0, 0.55, 0, o);
    cyl(g, 0.26, 0.18, 0.14, 7, 0x7a3a24, 0, 0.76, 0, o);
    cyl(g, 0.2, 0.2, 0.02, 7, 0x140c0a, 0, 0.84, 0, o);
    cyl(g, 0.355, 0.355, 0.07, 7, 0x3a2030, 0, 0.42, 0, o);
  } },
};
// where they stand: [kind, x, z]; each one steps aside if there is something there
const PUT = [
  // Borgo, away from doors and the square
  ['barrel', -21.5, 98], ['crate', -20.6, 99.2], ['crate', 23.4, 105.4], ['barrel', 24.2, 106.4], ['barrel', -24.6, 132.6], ['urn', -23.6, 133.6], ['crate', 25.2, 124.4], ['urn', 25.6, 125.6],
  ['crate', -37.4, 109.4], ['barrel', 39, 126], ['urn', -36, 145], ['crate', -18, 156.4], ['barrel', 19, 158], ['crate', 36.6, 86.4], ['urn', 37.4, 85.2],
  // the cemetery
  ['urn', -73.6, 99], ['urn', -73.4, 81.4], ['urn', -101, 78.6], ['urn', -111.4, 97.4], ['urn', -98.4, 103], ['crate', -72.4, 78],
  // along the roads
  ['crate', 9, 63.4], ['barrel', -9.4, 64], ['barrel', 19.4, 12.6], ['crate', 20.4, 11.2], ['crate', 47, -8.6], ['barrel', 35, -34], ['urn', 36, -38], ['crate', 14.4, -58.6], ['barrel', 18.8, -90.6], ['crate', 18, -96], ['urn', -31, -80], ['barrel', -40, -82],
  // the mill
  ['barrel', 112.4, -20], ['crate', 113.8, -21], ['crate', 131, -6], ['barrel', 129.6, -14.6], ['crate', 111.6, 6.4], ['urn', 107, -15.4],
  // the abbey
  ['urn', -92.4, -99.4], ['urn', -92.4, -90.6], ['urn', -117.4, -90], ['urn', -100, -106.6], ['crate', -98, -84], ['urn', -118, -101],
  // the gallows and the castle
  ['crate', -46.4, -45], ['barrel', -34.6, -46.6], ['crate', -18, -140], ['barrel', 13, -139.6], ['crate', -24, -148.6],
  ['barrel', -27, -196], ['crate', -26, -197.2], ['crate', 27.4, -194.6], ['urn', 20, -212], ['urn', -20, -212], ['barrel', 28, -183.4], ['crate', -28.4, -184], ['urn', 11, -212], ['urn', -11, -212],
];

registerSfx({
  splinter(t, pos) {
    const { out, noise, osc, rnd } = synth, o = out(pos, 0.25);
    osc(o, t, 'triangle', 190, 70, 0.16, 0.5, 0.002);
    for (let i = 0; i < 5; i++) noise(o, t + i * rnd(0.015, 0.05), 'bandpass', rnd(700, 2600), 500, 0.07, 0.5, 2.5, 0.001);
  },
  shard(t, pos) {
    const { out, noise, osc, rnd } = synth, o = out(pos, 0.3);
    noise(o, t, 'highpass', 2600, 1800, 0.12, 0.5, 0.8, 0.001);
    for (let i = 0; i < 6; i++) osc(o, t + i * rnd(0.01, 0.05), 'triangle', rnd(1500, 3400), rnd(900, 1500), 0.07, 0.1, 0.001);
  },
  caw(t, pos) {
    if (!synth.free('caw', 0.25)) return;
    const { out, voice, rnd } = synth, o = out(pos, 0.35);
    for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n; i++) voice(o, t + i * rnd(0.24, 0.36), [760, 540], 0.22, 0.7, 'a', { shift: 1.6, rough: 0.5, a: 0.02 });
  },
  wings(t, pos) {
    if (!synth.free('wings', 0.2)) return;
    const { out, noise } = synth, o = out(pos, 0.15);
    for (let i = 0; i < 7; i++) noise(o, t + i * 0.085, 'bandpass', 900, 420, 0.07, 0.3 * (1 - i / 9), 1.2, 0.01);
  },
  ratSqueak(t, pos) {
    if (!synth.free('rat', 0.5)) return;
    const { out, osc, rnd } = synth, o = out(pos, 0.2);
    for (let i = 0; i < 3; i++) osc(o, t + i * rnd(0.05, 0.1), 'sine', rnd(3200, 4200), rnd(2300, 2900), 0.05, 0.16, 0.003);
  },
});

const near = (a, x, z) => Math.hypot(a.x - x, a.z - z);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _t = new THREE.Color();
const NONE = new THREE.Matrix4().makeScale(0, 0, 0);

export class Valley {
  constructor(G) {
    this.G = G;
    this.time = 0;
    this.rnd = Math.random;
    this.buildGrass();
    this.life = new Quads({ max: 420, map: lifeStrip(), cells: CELLS.length });
    this.ground = new Quads({ max: 110, map: groundStrip(), cells: GROUND_CELLS.length, flat: true });
    G.scene.add(this.life.mesh, this.ground.mesh);
    this.stains = [];
    this.crows = Array.from({ length: 9 }, () => ({ state: 'gone', t: Math.random() * 4 }));
    this.rats = Array.from({ length: 5 }, () => ({ on: false, t: Math.random() * 6 }));
    this.leaves = Array.from({ length: PHONE ? 18 : 34 }, () => [Math.random(), Math.random(), Math.random(), Math.random() * 6]);
    this.wisps = [[-101, 84], [-88, 99], [-112, -86], [-24, -34]].map(([x, z], i) => {
      const h = { x, z, y: heightAt(x, z) + 1, bx: x, bz: z, i, color: new THREE.Color(0x50ffb0).multiplyScalar(0.7), glow: 0 };
      G.world.halos.push(h);
      return h;
    });
    this.buildThings();
    const stain = (e, big) => {
      const c = _c.set(e.T.blood).multiplyScalar(0.3), s = big ? 1.5 + Math.random() * 0.8 : 0.4 + Math.random() * 0.5;
      this.stain(e.pos.x + (Math.random() - 0.5) * (big ? 0.4 : 1.4), e.pos.z + (Math.random() - 0.5) * (big ? 0.4 : 1.4), s * (e.T.scale || 1), big ? (Math.random() < 0.5 ? 'splatA' : 'splatB') : 'drops', c.getHex(), big ? 40 : 22);
    };
    G.bus.on('hit', ({ e, by }) => { if (by !== 'fire' && by !== 'sun' && Math.random() < 0.7) stain(e, false); });
    G.bus.on('kill', ({ e }) => stain(e, true));
    G.bus.on('hurt', () => this.stain(G.player.pos.x + (Math.random() - 0.5), G.player.pos.z + (Math.random() - 0.5), 0.6, 'drops', 0x3a0408, 25));
    G.bus.on('dawn', () => this.restock());
  }

  start() {
    this.stains.length = 0;
    for (const t of this.things) this.mend(t);
    this.laid = '';
  }

  // ---------------------------------------------------------------- grass
  buildGrass() {
    const g = new THREE.BufferGeometry(), pos = [], uv = [], nor = [], idx = [];
    for (let i = 0; i < 2; i++) {
      const a = i * 1.57 + 0.4, c = Math.cos(a) / 2, s = Math.sin(a) / 2, b = pos.length / 3;
      pos.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s);
      uv.push(0.01, 0.03, 0.99, 0.03, 0.99, 0.97, 0.01, 0.97);
      nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    this.kinds = new THREE.InstancedBufferAttribute(new Float32Array(MAX_TUFTS * 2), 2);
    g.setAttribute('aSurf', this.kinds);
    this.blow = { uAt: { value: new THREE.Vector3() }, uBlow: { value: new THREE.Vector2() } };
    const mat = lambert(0xffffff, { flatShading: false, side: THREE.DoubleSide, userData: { surf: { tex: surfaceTexture(), cut: true } } });
    const patch = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.onBeforeCompile = (shader, r) => {
      patch(shader, r);
      Object.assign(shader.uniforms, this.blow);
      shader.vertexShader = 'uniform vec3 uAt;\nuniform vec2 uBlow;\n' + shader.vertexShader
        // lit like the ground it stands on, from both sides
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 hsAt = instanceMatrix[3].xyz;
          float hsD = distance(hsAt.xz, uAt.xz);
          transformed *= 1.0 - smoothstep(${(REACH - 8).toFixed(1)}, ${(REACH - 1).toFixed(1)}, hsD); // grows as it comes nearer
          float hsW = sin(uBlow.x * 1.7 + hsAt.x * 0.6 + hsAt.z * 0.4) + 0.5 * sin(uBlow.x * 4.1 + hsAt.x * 2.0);
          transformed.x += (hsW * 0.12 + 0.1) * uBlow.y * transformed.y;
          // the hunter's legs push it aside
          transformed.xz += (hsAt.xz - uAt.xz) / max(hsD, 0.3) * max(0.0, 1.0 - hsD) * 0.6 * position.y;`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;\nfloat faceDirection = 1.0;');
    };
    mat.customProgramCacheKey = () => key + ':grass';
    this.grass = new THREE.InstancedMesh(g, mat, MAX_TUFTS);
    this.grass.setColorAt(0, _c.set(0xffffff));
    this.grass.count = 0;
    this.grass.frustumCulled = false;
    this.grass.receiveShadow = true;
    this.lawn = new Map(); // cell → its tufts, the same every time the hunter comes back
    this.laid = '';
    this.G.scene.add(this.grass);
  }

  cell(cx, cz) {
    const key = cx + ',' + cz;
    let a = this.lawn.get(key);
    if (a) return a;
    a = [];
    const rnd = mulberry32(((cx * 73856093) ^ (cz * 19349663)) >>> 0), W = this.G.world;
    for (let i = 0; i < PER_CELL; i++) {
      const x = (cx + rnd()) * CELL, z = (cz + rnd()) * CELL, pick = rnd(), many = rnd(), size = 0.7 + rnd() * 0.6, ry = rnd() * 3.1, hue = rnd();
      // reeds stand at the water's edge; nothing grows on the deck of the bridge, nor inside a house
      let kind = groundKind(x, z, _t);
      const y = heightAt(x, z);
      if (kind === 'water') kind = y > WATER - 0.55 ? 'mud' : '';
      const F = FLORA[kind];
      if (!F || many > F[0][1] || groundAt(x, z) > y + 0.1 || !(kind === 'mud' || W.clearAt(x, z, 0.15)) || this.paved(x, z)) continue;
      let r = pick;
      const f = F.find((q) => (r -= q[4]) <= 0) || F[0];
      _m.compose(_v.set(x, y - 0.04, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(f[3] * size, f[2] * size, f[3] * size));
      const c = f[0] === 'bloom' ? PETALS[kind === 'heather' ? 3 : Math.floor(hue * 3)].clone() : _t.clone().multiplyScalar(f[0] === 'tuft' ? 1.25 : f[0] === 'fern' ? 1.7 : 1.9);
      a.push({ m: _m.toArray(), c, layer: LAYER[f[0]] });
    }
    this.lawn.set(key, a);
    return a;
  }

  // floors of the landmarks: the square, the abbey's nave, the castle's yard
  paved(x, z) {
    return (Math.abs(x) < 15.5 && Math.abs(z - 110) < 15.5) || (Math.abs(x + 107) < 14 && Math.abs(z + 95) < 7) || (Math.abs(x - CASTLE.x) < 33 && Math.abs(z - CASTLE.z) < 29);
  }

  lay(px, pz) {
    const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL), key = cx + ',' + cz;
    if (key === this.laid) return;
    this.laid = key;
    const R = Math.ceil(REACH / CELL), I = this.grass.instanceMatrix.array;
    let n = 0;
    // from the hunter outwards, so that if there is no room for all the far ones go without
    for (let r = 0; r <= R; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || Math.hypot(dx, dz) * CELL > REACH + 3) continue;
      for (const t of this.cell(cx + dx, cz + dz)) {
        if (n >= MAX_TUFTS) break;
        I.set(t.m, n * 16);
        this.grass.setColorAt(n, t.c);
        this.kinds.setXY(n, t.layer, 0.2);
        n++;
      }
    }
    this.grass.count = n;
    this.grass.instanceMatrix.needsUpdate = this.grass.instanceColor.needsUpdate = this.kinds.needsUpdate = true;
    if (this.lawn.size > 1500) this.lawn.clear();
  }

  // ---------------------------------------------------------------- things to break
  buildThings() {
    const W = this.G.world;
    this.things = [];
    for (const [kind, x, z] of PUT) {
      const T = THINGS[kind], q = W.openSpot(x, z, T.r + 0.25, 5);
      if (!q) continue;
      const t = { kind, T, x: q.x, z: q.z, y: groundAt(q.x, q.z), ry: x * 7 + z, whole: true, obstacle: { x: q.x, z: q.z, r: T.r } };
      W.addObstacle(t.obstacle);
      this.things.push(t);
    }
    this.sets = {};
    for (const [kind, T] of Object.entries(THINGS)) {
      const g = new THREE.Group(), main = group(g, 'main');
      T.build(main);
      bake(g, WORLD_MAT);
      const list = this.things.filter((t) => t.kind === kind), mesh = new THREE.InstancedMesh(main.children[0].geometry, WORLD_MAT, list.length);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.sets[kind] = { mesh, list };
      this.G.scene.add(mesh);
    }
    this.shown = '';
  }

  // only those around the hunter are drawn
  showThings(px, pz, force) {
    const key = Math.round(px / 8) + ',' + Math.round(pz / 8);
    if (key === this.shown && !force) return;
    this.shown = key;
    for (const { mesh, list } of Object.values(this.sets)) {
      let n = 0;
      for (const t of list) {
        if (!t.whole || near(t, px, pz) > 75) continue;
        mesh.setMatrixAt(n++, _m.compose(_v.set(t.x, t.y - 0.03, t.z), _q.setFromEuler(_e.set(0, t.ry, 0)), _s.set(1, 1, 1)));
      }
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  mend(t) { t.whole = true; t.obstacle.r = t.T.r; this.shown = ''; }
  // by the next morning somebody has put new ones where nobody is looking
  restock() { for (const t of this.things) if (!t.whole && near(t, this.G.player.pos.x, this.G.player.pos.z) > 45) this.mend(t); }

  break(t) {
    const G = this.G, at = { x: t.x, y: t.y + 0.5, z: t.z };
    t.whole = false;
    t.obstacle.r = 0;
    this.shown = '';
    G.fx.burst(at, t.T.bits, 16, { speed: 5, up: 4, life: 0.8, size: 0.17 });
    G.fx.burst(at, t.T.dust, 10, { speed: 2, up: 1.5, gravity: -2, life: 0.7, size: 0.22 });
    if (t.kind === 'urn') sfx.shard(at); else sfx.splinter(at);
    this.stain(t.x, t.z, 1.2, 'drops', t.T.bits, 60);
    const r = Math.random();
    if (r < 0.5) G.enemies.dropOrb(t.x, t.z);
    if (r < 0.08) G.enemies.dropOrb(t.x + 0.4, t.z + 0.3);
    else if (r > 0.86) G.inv.pickups.spawn(r > 0.96 ? 'herbR' : 'herbG', t.x, t.z, { life: 60, pop: true });
    else if (r > 0.6 && r < 0.72) this.scurry(t.x, t.z); // somebody lived there
    G.bus.emit('smash', { kind: t.kind, x: t.x, z: t.z });
  }

  // the blade passes: whatever stands in its reach breaks
  swing(player, def) {
    if (this.G.crypt?.inside) return 0;
    const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
    let n = 0;
    for (const t of this.things) {
      if (!t.whole) continue;
      const dx = t.x - player.pos.x, dz = t.z - player.pos.z, d = Math.hypot(dx, dz) || 0.001;
      if (d > def.range + t.T.r || Math.abs(t.y - player.pos.y) > 2.5 || (d > 1.1 && (dx * fx + dz * fz) / d < def.arc)) continue;
      this.break(t);
      n++;
    }
    return n;
  }

  // ---------------------------------------------------------------- marks on the ground
  // a stain that stays for `life` seconds and fades (color: hex)
  stain(x, z, size, cell, color, life) {
    const y = groundAt(x, z);
    if (y < WATER) return;
    if (this.stains.length >= 56) this.stains.shift();
    this.stains.push({ x, z, y, size, cell: GAT[cell], color: new THREE.Color(color), life, turn: Math.random() * 6, sx: (groundAt(x + 0.4, z) - groundAt(x - 0.4, z)) / 0.8, sz: (groundAt(x, z + 0.4) - groundAt(x, z - 0.4)) / 0.8 });
  }

  drawGround(dt, day) {
    const Q = this.ground, G = this.G;
    Q.begin();
    for (let i = this.stains.length - 1; i >= 0; i--) {
      const s = this.stains[i];
      if ((s.life -= dt) <= 0) { this.stains.splice(i, 1); continue; }
      Q.add(s.x, s.y + 0.14, s.z, s.size, s.size, _c.copy(s.color).multiplyScalar(0.45 + day * 0.75), Math.min(1, s.life / 8), s.cell, s.turn, s.sx, s.sz);
    }
    // a round shadow under everything that walks or flies: it says where a leap or a dive will land
    const shade = (p, r) => {
      const y = groundAt(p.x, p.z), up = Math.max(0, p.y - y);
      if (up > 9 || y < WATER) return;
      r *= 0.72 + 0.28 * Math.max(1 - day, Math.min(1, up)); // by day the sun already draws one: only the feet, unless in the air
      const sx = (groundAt(p.x + 0.4, p.z) - y) / 0.4, sz = (groundAt(p.x, p.z + 0.4) - y) / 0.4;
      Q.add(p.x, y + 0.13, p.z, r * (1 + up * 0.12), r * (1 + up * 0.12), 0x04040a, (0.64 - day * 0.26) * (1 - up / 11), GAT.blob, 0, Math.abs(sx) < 2 ? sx : 0, Math.abs(sz) < 2 ? sz : 0);
    };
    if (!G.player.dead) shade(G.player.pos, 1.15);
    for (const e of G.enemies.list) if (!e.dying && !(e.rise > 0) && near(e.pos, G.player.pos.x, G.player.pos.z) < 34) shade(e.pos, (e.T.radius || 0.5) * 2.7 * (e.scale || e.T.scale || 1));
    Q.end();
  }

  // ---------------------------------------------------------------- birds, rats, moths, leaves, smoke
  // Crows: on roofs, crosses and gallows, or pecking at the road; they fly when somebody gets close.
  crow(b, dt, p) {
    const W = this.G.world, Q = this.life;
    b.t -= dt;
    if (b.state === 'gone') {
      if (b.t > 0) return;
      b.t = 1.5 + Math.random() * 4;
      let q = null;
      if (Math.random() < 0.6) {
        const list = W.perches.filter((s) => { const d = Math.hypot(s[0] - p.x, s[2] - p.z); return d > 14 && d < 65 && !this.crows.some((o) => o !== b && o.state === 'sit' && Math.hypot(o.x - s[0], o.z - s[2]) < 0.8); });
        if (list.length) q = list[Math.floor(Math.random() * list.length)];
      } else {
        const a = Math.random() * 6.28, d = 17 + Math.random() * 14, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
        if (W.clearAt(x, z, 0.8)) q = [x, groundAt(x, z), z];
      }
      if (q) Object.assign(b, { state: 'sit', x: q[0], y: q[1], z: q[2], hop: Math.random() * 6, side: Math.random() < 0.5 ? 1 : -1 });
      return;
    }
    const d = Math.hypot(b.x - p.x, b.z - p.z);
    if (b.state === 'sit') {
      if (d > 75) { b.state = 'gone'; return; }
      const fight = this.G.enemies.list.some((e) => !e.dying && Math.hypot(e.pos.x - b.x, e.pos.z - b.z) < 4);
      if (fight || Math.hypot(d, b.y - p.y) < 6.5) {
        const a = Math.atan2(b.x - p.x, b.z - p.z) + (Math.random() - 0.5) * 1.6;
        Object.assign(b, { state: 'fly', t: 7, vx: Math.sin(a) * 8, vz: Math.cos(a) * 8, vy: 3.4 + Math.random() * 1.6 });
        const at = { x: b.x, y: b.y, z: b.z };
        sfx.wings(at);
        if (Math.random() < 0.7) sfx.caw(at);
        this.G.fx.burst({ x: b.x, y: b.y + 0.3, z: b.z }, 0x14141c, 3, { speed: 1.4, up: 1, gravity: -1.5, life: 1.3, size: 0.09 });
        return;
      }
      // it hops and pecks, and turns its head now and then
      const h = Math.sin(this.time * 2.1 + b.hop), peck = h > 0.93 ? 0.1 : 0;
      if (Math.random() < dt * 0.2) b.side = -b.side;
      Q.add(b.x, b.y + 0.4 - peck, b.z, 0.85 * b.side, 0.85, this.tone, 1, AT.crow, peck * 3 * b.side);
      return;
    }
    if (b.t <= 0) { Object.assign(b, { state: 'gone', t: 6 + Math.random() * 14 }); return; }
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    b.vy = Math.max(0.6, b.vy - dt * 0.9);
    Q.add(b.x, b.y + 0.4, b.z, 1.15, 1.15, this.tone, 1, Math.sin(b.t * 24) > 0 ? AT.crowUp : AT.crowDown);
  }

  scurry(x, z) {
    const r = this.rats.find((q) => !q.on) || this.rats[0], a = Math.atan2(x - this.G.player.pos.x, z - this.G.player.pos.z) + (Math.random() - 0.5);
    Object.assign(r, { on: true, x, z, a, t: 5, run: 5, stop: 0 });
    sfx.ratSqueak({ x, z });
  }

  rat(r, dt, p, night) {
    if (!r.on) {
      if ((r.t -= dt) > 0) return;
      r.t = 5 + Math.random() * 9;
      if (night < 0.4 || !PLACES.some((q) => q.id !== 'bridge' && near(q, p.x, p.z) < q.r + 6)) return;
      const a = Math.random() * 6.28, d = 9 + Math.random() * 8, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
      if (this.G.world.clearAt(x, z, 0.3)) Object.assign(r, { on: true, x, z, a: Math.random() * 6.28, t: 14, run: 1 + Math.random() * 2, stop: 0 });
      return;
    }
    const d = near(r, p.x, p.z);
    if ((r.t -= dt) <= 0 || d > 32) { r.on = false; r.t = 4 + Math.random() * 8; return; }
    if (d < 4) { if (r.stop > 0 || r.run < 1) sfx.ratSqueak(r); Object.assign(r, { a: Math.atan2(r.x - p.x, r.z - p.z) + Math.sin(this.time * 9) * 0.5, run: 1.6, stop: 0 }); }
    if (r.stop > 0) { r.stop -= dt; if (r.stop <= 0) { r.run = 0.8 + Math.random() * 1.6; r.a += (Math.random() - 0.5) * 2.4; } } else {
      const v = d < 5 ? 6.4 : 3.6, x = r.x + Math.sin(r.a) * v * dt, z = r.z + Math.cos(r.a) * v * dt;
      if (this.G.world.clearAt(x, z, 0.1)) { r.x = x; r.z = z; } else r.a += 1.2;
      if ((r.run -= dt) <= 0) r.stop = 0.5 + Math.random() * 1.5;
    }
    // drawn running to the left: flipped when it crosses the picture to the right
    const side = Math.sin(r.a - this.yaw) > 0 ? -1 : 1;
    this.life.add(r.x, groundAt(r.x, r.z) + 0.36, r.z, 0.75 * side, 0.75, this.tone, 1, r.stop > 0 || Math.sin(this.time * 26) > 0 ? AT.ratA : AT.ratB);
  }

  drawLife(dt, s) {
    const G = this.G, Q = this.life, p = G.player.pos, T = this.time, W = G.world, wind = G.weather?.wind ?? 0.2, rain = G.weather?.now?.rain ?? 0, day = s.dayAmt, night = 1 - day;
    this.yaw = this.G.player.facing;
    Q.begin();
    this.tone = _t.setRGB(0.3 + day * 0.7, 0.32 + day * 0.68, 0.42 + day * 0.58);
    for (const b of this.crows) this.crow(b, dt, p);
    for (const r of this.rats) this.rat(r, dt, p, night);
    // a few wheeling over the gallows and the castle, night and day
    for (const [cx, cz, h, r] of [[-40, -40, 26, 9], [CASTLE.x - 13, CASTLE.z - 25, 62, 13]]) {
      if (Math.hypot(cx - p.x, cz - p.z) > 120) continue;
      const y = heightAt(cx, cz) + h;
      for (let i = 0; i < 5; i++) {
        const a = T * (0.35 + i * 0.04) + i * 1.9, rr = r + (i % 3) * 2.5;
        Q.add(cx + Math.sin(a) * rr, y + Math.sin(T * 0.5 + i * 2) * 2, cz + Math.cos(a) * rr, 1.6, 1.6, this.tone, 1, Math.sin(T * 9 + i * 2) > 0.2 || Math.sin(T * 0.8 + i) < -0.2 ? AT.crowUp : AT.crowDown);
      }
    }
    // moths circle the nearest lamps
    if (night > 0.35 && rain < 0.4) {
      let k = 0;
      for (const { l, d } of W.visibleLights) {
        if (k >= 5 || d > 26) break;
        if (!l.glow || l.color.b > l.color.r) continue; // warm lights only
        for (let i = 0; i < 3; i++) {
          const a = T * (2.6 + i * 0.7) + l.phase + i * 2.1, r = 0.4 + 0.28 * Math.sin(T * 3.1 + i * 2 + l.phase);
          Q.add(l.x + Math.sin(a) * r, l.y + 0.1 + Math.sin(T * 4.3 + i * 1.7) * 0.32, l.z + Math.cos(a * 1.3) * r, 0.24, 0.24, _c.set(0xd8c89a), 1, Math.sin(T * 38 + i) > 0 ? AT.mothA : AT.mothB);
        }
        k++;
      }
    }
    // leaves the wind carries around the hunter; not up on the bare crag, nor in the middle of a downpour
    const bare = Math.hypot(p.x - CASTLE.x, p.z - CASTLE.z) < 70 ? 0.2 : 1, n = this.leaves.length * Math.min(1, 0.25 + wind * 1.2) * bare;
    for (let i = 0; i < n; i++) {
      const [a, b, c, o] = this.leaves[i], v = 0.5 + wind * 3.4;
      const wrap = (q, size, at) => ((((q * size - at) % size) + size) % size) - size / 2 + at;
      const x = wrap(a + (T * v) / 34, 34, p.x) + Math.sin(T * 1.3 + o) * 0.7, z = wrap(b + (T * v * 0.4) / 34, 34, p.z) + Math.cos(T * 1.1 + o) * 0.7, k = (c + T * 0.13) % 1;
      Q.add(x, p.y + 5.2 * (1 - k) + 0.1, z, 0.26, 0.26, _c.setHex([0xb8641e, 0x9a4a18, 0xc89030, 0x6a5a28][i % 4]).multiplyScalar(0.3 + day * 0.7), 1, AT.leaf, T * 2.5 + o);
    }
    // smoke, thicker by day; the rain beats it down
    const grey = _c.setRGB(0.045 + day * 0.15, 0.05 + day * 0.155, 0.08 + day * 0.17).clone();
    for (const [sx, sy, sz, k] of W.smokes) {
      const d = Math.hypot(sx - p.x, sz - p.z);
      if (d > 85) continue;
      const puffs = d < 45 ? 8 : 5;
      for (let i = 0; i < puffs; i++) {
        const q = (T * 0.11 + i / puffs + sx * 0.37) % 1, size = (0.5 + q * 2) * (0.7 + k * 0.45) * Math.min(1, (1 - q) * 2.6), up = q * (6.5 - rain * 3) * (0.6 + k * 0.4);
        Q.add(sx + q * q * (0.8 + wind * 6) + Math.sin(T * 0.9 + i * 2) * q * 0.5, sy + up, sz + q * q * wind * 2 + Math.cos(T * 0.7 + i) * q * 0.4, size, size, grey, (0.95 - q * 0.45) * Math.min(1, q * 12), i % 2, (i % 4) * 1.57 + Math.sin(T * 0.4 + i) * 0.3);
      }
    }
    Q.end();
    // ghost lights over the graves, only at night, never where the hunter can reach them
    for (const w of this.wisps) {
      const a = T * 0.21 + w.i * 2, d = near(w, p.x, p.z);
      w.x += (w.bx + Math.sin(a) * 6 + (d < 7 ? ((w.x - p.x) / d) * 5 : 0) - w.x) * Math.min(1, dt);
      w.z += (w.bz + Math.cos(a * 1.4) * 6 + (d < 7 ? ((w.z - p.z) / d) * 5 : 0) - w.z) * Math.min(1, dt);
      w.y = heightAt(w.x, w.z) + 1.3 + Math.sin(T * 1.1 + w.i) * 0.5;
      w.glow = Math.max(0, night - 0.35) * (1.5 + 0.5 * Math.sin(T * 2.3 + w.i * 2)) * (1 - rain);
    }
  }

  frame(dt, s) {
    const G = this.G, p = G.player.pos, off = !!G.crypt?.inside;
    this.grass.visible = !off;
    for (const q of Object.values(this.sets)) if (off) q.mesh.visible = false;
    if (off) { this.life.begin(); this.life.end(); this.drawGround(dt, 0); G.fx.fireflyK = 0; this.shown = ''; return; } // underground: only shadows and stains
    this.time += dt;
    this.lay(p.x, p.z);
    this.showThings(p.x, p.z);
    this.blow.uAt.value.copy(p);
    this.blow.uBlow.value.set(this.blow.uBlow.value.x + dt * (0.7 + G.weather.wind * 1.4), 0.4 + G.weather.wind * 1.8);
    this.drawLife(dt, s);
    this.drawGround(dt, s.dayAmt);
    // the fireflies keep away from rain and from the ash of the castle
    G.fx.fireflyK = (1 - (G.weather.now?.rain ?? 0)) * Math.min(1, Math.max(0.12, (Math.hypot(p.x - CASTLE.x, p.z - CASTLE.z) - 60) / 60));
  }
}
