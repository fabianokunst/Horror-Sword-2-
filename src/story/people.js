// The people of the valley: their models (built like the creatures', see characters.js) and the way they stand, turn
// to the hunter, talk, cower and walk. What they have to say is in tales.js.
import * as THREE from 'three';
import { Rig, humanBones, humanBody, eyes, tube, ellipsoid, registerModel, makeModel } from '../characters.js';
import { box, cyl } from '../models.js';
import { groundAt } from '../world.js';
import { canvasTexture } from '../ps1.js';
import { damp, smooth, wrap } from '../anim.js';

// o: colors of humanBody, plus { w: girth, skirt: [top, hem], hair: [style, color], beard: [style, color],
// hat: [style, color, band], eye, brow, more(R): whatever else they wear or carry }
const person = (o) => () => {
  const R = new Rig();
  humanBones(R);
  humanBody(R, o, { w: o.w, legsHidden: !!o.skirt });
  const w = o.w || 1;
  if (o.skirt) R.add(tube([
    { p: [0, 1.1, 0], r: [0.18 * w, 0.125 * w], c: o.skirt[0] }, { p: [0, 0.85, 0], r: [0.24 * w, 0.18 * w], c: o.skirt[0] },
    { p: [0, 0.4, -0.01], r: [0.3 * w, 0.25 * w], c: o.skirt[0] }, { p: [0, 0.12, -0.01], r: [0.33 * w, 0.28 * w], c: o.skirt[1] },
    { p: [0, 0.03, -0.01], r: [0.335 * w, 0.285 * w], c: o.skirt[1] },
  ], { segs: 12 }), ['spine', 'hips', 'legL', 'legR']);
  if (o.apron) R.add(tube([
    { p: [0, o.apron[1] ? 1.42 : 1.04, 0.135 * w], r: [0.13 * w, 0.02], c: o.apron[0] }, { p: [0, 0.98, 0.15 * w], r: [0.2 * w, 0.03], c: o.apron[0] },
    { p: [0, 0.5, 0.2 * w], r: [0.2 * w, 0.025], c: o.apron[0] },
  ], { segs: 7 }), ['chest', 'spine', 'hips', 'legL', 'legR']);
  eyes(R, o.eye ?? 0x2a1a12, !!o.ghost, 1.81, 0.04, 0.018);
  for (const sx of [1, -1]) R.add(tube([{ p: [0.066 * sx, 1.842, 0.107], r: [0.028, 0.007], c: o.brow ?? o.hair?.[1] ?? 0x3a2a1a }, { p: [0.02 * sx, 1.85, 0.112], r: [0.026, 0.007], c: o.brow ?? o.hair?.[1] ?? 0x3a2a1a }], { segs: 4 }), 'head');
  const [hs, hc] = o.hair || [];
  if (hs) R.add(ellipsoid([0, 1.835, -0.015], [0.115, 0.115, 0.125], hc, { theta: Math.PI * (hs === 'fringe' ? 0.4 : 0.55), rx: -0.5 }), 'head');
  if (hs === 'long') R.add(tube([{ p: [0, 1.82, -0.06], r: [0.11, 0.07], c: hc }, { p: [0, 1.55, -0.12], r: [0.12, 0.05], c: hc }, { p: [0, 1.3, -0.15], r: [0.07, 0.03], c: hc }], { segs: 8 }), ['head', 'neck', 'chest']);
  if (hs === 'braid') for (const sx of [1, -1]) R.add(tube([{ p: [0.09 * sx, 1.74, 0.02], r: 0.03, c: hc }, { p: [0.12 * sx, 1.52, 0.09], r: 0.03, c: hc }, { p: [0.12 * sx, 1.3, 0.14], r: 0.016, c: hc }], { segs: 5 }), ['head', 'chest']);
  const [bs, bc] = o.beard || [];
  if (bs) {
    R.add(ellipsoid([0, 1.725, 0.07], [0.09, bs === 'long' ? 0.075 : 0.05, 0.06], bc, { w: 8, h: 5 }), 'head');
    if (bs === 'long') R.add(tube([{ p: [0, 1.7, 0.09], r: [0.075, 0.04], c: bc }, { p: [0, 1.55, 0.13], r: [0.05, 0.03], c: bc }, { p: [0, 1.46, 0.14], r: [0.01, 0.01], c: bc }], { segs: 6 }), ['head', 'chest']);
    for (const sx of [1, -1]) R.add(ellipsoid([0.04 * sx, 1.762, 0.112], [0.036, 0.012, 0.014], bc, { w: 6, h: 4 }), 'head');
  }
  const [ht, c, band] = o.hat || [];
  if (ht === 'kerchief') {
    R.add(ellipsoid([0, 1.83, -0.01], [0.128, 0.135, 0.135], c, { theta: Math.PI * 0.62, rx: -0.62 }), 'head');
    R.add(tube([{ p: [0, 1.76, -0.1], r: [0.1, 0.03], c }, { p: [0, 1.5, -0.17], r: [0.02, 0.01], c }], { segs: 6 }), ['head', 'chest']);
    R.add(ellipsoid([0, 1.675, 0.075], [0.035, 0.022, 0.025], c, { w: 6, h: 4 }), 'head');
  }
  if (ht === 'hat') R.prop('head', (g) => { cyl(g, 0.23, 0.23, 0.02, 10, c, 0, 1.9, 0); cyl(g, 0.1, 0.13, 0.15, 8, c, 0, 1.975, 0); cyl(g, 0.134, 0.134, 0.035, 8, band, 0, 1.925, 0); });
  if (ht === 'tall') R.prop('head', (g) => { cyl(g, 0.19, 0.19, 0.02, 10, c, 0, 1.9, 0); cyl(g, 0.13, 0.12, 0.3, 9, c, 0, 2.05, 0); cyl(g, 0.128, 0.128, 0.05, 9, band, 0, 1.94, 0); });
  if (ht === 'fur') R.prop('head', (g) => { cyl(g, 0.1, 0.14, 0.2, 8, c, 0, 1.97, -0.01, { rx: -0.1 }); cyl(g, 0.142, 0.142, 0.05, 8, band, 0, 1.895, 0); });
  if (ht === 'cap') R.prop('head', (g) => { cyl(g, 0.1, 0.13, 0.08, 8, c, 0, 1.93, -0.01); box(g, 0.16, 0.02, 0.09, c, 0, 1.9, 0.14, { rx: 0.15 }); });
  o.more?.(R);
  return R.build();
};

const lantern = (g, x = -0.29, color = 0xffc060) => {
  box(g, 0.02, 0.12, 0.02, 0x1a1a1a, x, 0.78, 0.02);
  box(g, 0.12, 0.16, 0.12, color, x, 0.64, 0.02, { glow: 2.2 });
  box(g, 0.15, 0.03, 0.15, 0x1a1a1a, x, 0.73, 0.02);
};

const MODELS = {
  // Father Anselmo: black cassock, white beard, the parish book under his arm
  anselmo: {
    skin: 0xdcb08c, top: 0x1c1822, pants: 0x1c1822, sleeve: 0x1c1822, cuff: 0xe8e0d0, belt: 0x6a1420, collar: 0xe8e0d0, skirt: [0x1c1822, 0x121018],
    hair: ['fringe', 0xc8c4bc], beard: ['long', 0xc8c4bc],
    more(R) {
      R.prop('chest', (g) => { box(g, 0.03, 0.15, 0.02, 0xf0bc40, 0, 1.32, 0.17); box(g, 0.1, 0.03, 0.02, 0xf0bc40, 0, 1.35, 0.17); });
      R.prop('handL', (g) => { box(g, 0.05, 0.24, 0.18, 0x6a1420, 0.3, 0.84, 0.05); box(g, 0.036, 0.22, 0.17, 0xe8dcc0, 0.305, 0.84, 0.06); });
    },
  },
  // Baba Dochia: a bent herbalist wrapped in shawls, a crooked stick and herbs at her belt
  dochia: {
    skin: 0xc89a78, top: 0x4a5a34, pants: 0x3a3028, sleeve: 0x7a6a50, cuff: 0x5a4a34, belt: 0x6a4428, collar: 0x8a3a2a, skirt: [0x3a3228, 0x2a231c],
    hair: ['fringe', 0xd8d4cc], hat: ['kerchief', 0x8a2a2a], brow: 0xd8d4cc,
    more(R) {
      R.add(tube([{ p: [0, 1.58, 0], r: [0.17, 0.13], c: 0x8a3a2a }, { p: [0, 1.42, 0], r: [0.27, 0.18], c: 0x8a3a2a }, { p: [0, 1.22, 0], r: [0.29, 0.2], c: 0x6a2a20 }], { segs: 10 }), ['chest', 'spine', 'armL', 'armR']);
      R.prop('hips', (g) => { for (const [x, c] of [[0.13, 0x5a8a3a], [0.18, 0x9a4a8a], [-0.15, 0x7a9a3a]]) cyl(g, 0.035, 0.015, 0.16, 5, c, x, 0.98, 0.17, { rx: Math.PI }); });
      R.prop('handR', (g) => { cyl(g, 0.018, 0.026, 1.35, 5, 0x5a3a1c, -0.3, 0.72, 0.05); box(g, 0.1, 0.05, 0.05, 0x5a3a1c, -0.3, 1.38, 0.05, { rz: 0.5 }); });
    },
  },
  // Radu, the blacksmith: a big bald man, bare arms, leather apron and a hammer
  radu: {
    w: 1.3, skin: 0xc88a62, top: 0x6a5a48, pants: 0x3a3440, boot: 0x2a1a10, sleeve: 0xc88a62, cuff: 0x4a2a16, belt: 0x4a2a16, collar: 0x6a5a48,
    apron: [0x5a3218, true], beard: ['long', 0x201612], brow: 0x201612,
    more(R) {
      R.prop('handR', (g) => { cyl(g, 0.018, 0.018, 0.4, 5, 0x7a4a24, -0.29, 0.74, 0.03); box(g, 0.1, 0.1, 0.22, 0x5a5a68, -0.29, 0.55, 0.03); });
      R.prop('chest', (g) => { box(g, 0.04, 0.3, 0.02, 0x3a1e0e, 0.12, 1.5, 0.15, { rz: 0.2 }); box(g, 0.04, 0.3, 0.02, 0x3a1e0e, -0.12, 1.5, 0.15, { rz: -0.2 }); });
    },
  },
  // Ilinca, the weaver: embroidered blouse, wine skirt, blue kerchief
  ilinca: {
    skin: 0xecb890, top: 0xe8dcc4, pants: 0x6a1c30, sleeve: 0xe8dcc4, cuff: 0xb02838, belt: 0xb02838, collar: 0xb02838, skirt: [0x6a1c30, 0xd8a840],
    apron: [0xd8ccb0, false], hair: ['braid', 0x5a3218], hat: ['kerchief', 0x2a4a8a],
  },
  // Matei, her son: a child in clothes too big for him
  matei: {
    skin: 0xf0be98, top: 0x3a6a5a, pants: 0x5a4a38, boot: 0x4a2e1a, sleeve: 0xe0d4b8, cuff: 0xe0d4b8, belt: 0x7a4a24, collar: 0xb03030, hair: ['short', 0x7a4a20], hat: ['cap', 0x6a5a44],
    more(R) { R.add(tube([{ p: [0, 1.62, 0], r: [0.09, 0.08], c: 0xb03030 }, { p: [0, 1.54, 0], r: [0.13, 0.1], c: 0xb03030 }], { segs: 8 }), ['chest', 'neck']); },
  },
  // Nicu, the gravedigger: gaunt, long coat, a spade and a lantern
  nicu: {
    w: 0.88, skin: 0xb8a088, top: 0x4a4234, pants: 0x2e2a28, boot: 0x241a12, sleeve: 0x4a4234, cuff: 0x3a3428, belt: 0x241a12, collar: 0x6a6050, hair: ['long', 0x3a342c], hat: ['hat', 0x262019, 0x5a4a34], beard: ['short', 0x4a443a],
    more(R) {
      R.add(tube([{ p: [0, 1.06, -0.01], r: [0.18, 0.13], c: 0x4a4234 }, { p: [0, 0.75, -0.02], r: [0.23, 0.18], c: 0x3a3428 }, { p: [0, 0.5, -0.03], r: [0.25, 0.2], c: 0x3a3428 }], { arc: [Math.PI / 2 + 0.5, Math.PI * 2.5 - 0.5], segs: 10 }), ['spine', 'hips', 'legL', 'legR']);
      R.prop('handR', (g) => lantern(g, -0.29, 0xa0e070));
      R.prop('handL', (g) => { cyl(g, 0.016, 0.016, 1.3, 5, 0x6a4a28, 0.3, 0.86, 0.05); box(g, 0.18, 0.26, 0.03, 0x5a5a64, 0.3, 0.16, 0.05); });
    },
  },
  // Andrei: the hanged man, in his wedding shirt, the rope still on him
  andrei: {
    skin: 0xa8c8d8, top: 0xb8d0dc, pants: 0x5a7a90, boot: 0x4a6478, sleeve: 0xc8dce6, cuff: 0x90b0c4, belt: 0x6a8aa0, collar: 0xc8dce6, mouth: 0x3a5a6a, hair: ['long', 0x4a6a80], eye: 0xd0f8ff, ghost: true,
    more(R) {
      R.add(tube(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return { p: [Math.cos(a) * 0.075, 1.63, Math.sin(a) * 0.07 + 0.005], r: 0.022, c: 0xd8c890 }; }), { closed: true, segs: 5 }), ['neck']);
      R.add(tube([{ p: [0.05, 1.64, -0.06], r: 0.018, c: 0xd8c890 }, { p: [0.12, 1.9, -0.12], r: 0.018, c: 0xd8c890 }, { p: [0.1, 2.2, -0.12], r: 0.018, c: 0xd8c890 }], { segs: 5 }), ['neck', 'head']);
    },
  },
  // the man with the umbrella (events.js): nobody in Borgo knows him, and nobody asks
  stranger: {
    w: 0.9, skin: 0xd8d0d0, top: 0x16141c, pants: 0x16141c, boot: 0x08080c, sleeve: 0x16141c, cuff: 0xe8e4f0, belt: 0x16141c, collar: 0xe8e4f0, mouth: 0x8a1424, hair: ['short', 0x0a0a10], brow: 0x0a0a10, eye: 0xf0e070, hat: ['tall', 0x0c0a12, 0x5a2a7a],
    more(R) {
      R.add(tube([{ p: [0, 1.06, -0.01], r: [0.17, 0.12], c: 0x16141c }, { p: [0, 0.75, -0.03], r: [0.2, 0.15], c: 0x16141c }, { p: [0, 0.45, -0.05], r: [0.2, 0.16], c: 0x100e16 }], { arc: [Math.PI / 2 + 0.5, Math.PI * 2.5 - 0.5], segs: 10 }), ['spine', 'hips', 'legL', 'legR']);
      R.prop('chest', (g) => {
        cyl(g, 0.014, 0.014, 1.5, 5, 0x6a5a3a, -0.28, 1.75, 0.12);
        cyl(g, 0.1, 0.8, 0.26, 8, 0x1a1424, -0.28, 2.42, 0.12);
        cyl(g, 0.8, 0.8, 0.02, 8, 0x5a2a7a, -0.28, 2.3, 0.12);
        cyl(g, 0.01, 0.03, 0.16, 5, 0x6a5a3a, -0.28, 2.62, 0.12);
      });
    },
  },
  // people met on the roads at night
  folk0: { skin: 0xe0ac84, top: 0x7a5a2a, pants: 0x3a3a4a, boot: 0x2e1e12, sleeve: 0xd8ccb0, belt: 0x3a2414, collar: 0xd8ccb0, hair: ['short', 0x3a2818], beard: ['short', 0x3a2818], hat: ['fur', 0x3a3028, 0x5a4a3a] },
  folk1: { skin: 0xe8b48e, top: 0xd8ccb4, pants: 0x2a4a3a, sleeve: 0xd8ccb4, cuff: 0x2a5a8a, belt: 0x2a5a8a, collar: 0x2a5a8a, skirt: [0x2a4a3a, 0xb02838], hair: ['braid', 0x2a1a10], hat: ['kerchief', 0xc8a040] },
  folk2: { w: 1.12, skin: 0xd09a74, top: 0x5a2a2a, pants: 0x4a3a28, boot: 0x2e1e12, sleeve: 0xc8bca0, belt: 0x241a10, collar: 0xc8bca0, hair: ['fringe', 0x9a9488], beard: ['long', 0x9a9488], hat: ['hat', 0x4a3a24, 0x7a2a2a] },
};
for (const [name, o] of Object.entries(MODELS)) registerModel(name, person(o));

// "!" and "?" over someone with something to say
const signTex = {};
function signTexture(ch) {
  return (signTex[ch] ??= canvasTexture(16, (g) => {
    g.clearRect(0, 0, 16, 16);
    const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const cells = ch === '!' ? [[6, 1, 4, 8], [6, 11, 4, 3]] : [[4, 1, 8, 3], [9, 3, 4, 4], [6, 6, 5, 3], [6, 11, 4, 3]];
    for (const [x, y, w, h] of cells) px(x - 1, y - 1, w + 2, h + 2, '#1a0c04');
    for (const [x, y, w, h] of cells) px(x, y, w, h, '#ffd84a');
  }));
}

const FAR = 95; // metres: beyond this they are not drawn

export class Person {
  // o: { model, x, z, facing, scale, stoop: bent forward (radians), solid: an obstacle }
  constructor(G, o) {
    this.G = G;
    this.o = o;
    this.scale = o.scale || 1;
    this.pos = new THREE.Vector3(o.x, groundAt(o.x, o.z), o.z);
    this.facing = this.home = o.facing || 0;
    this.m = makeModel(o.model);
    this.m.root.scale.setScalar(this.scale);
    this.rest = {};
    for (const k of ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR']) if (this.m[k]) this.rest[k] = this.m[k].position.y;
    G.scene.add(this.m.root);
    this.sign = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false }));
    this.sign.scale.setScalar(0.6);
    this.sign.visible = false;
    G.scene.add(this.sign);
    this.mark = null; // '!' | '?' | null
    this.shown = true;
    this.speed = 0; // metres per second, set by whoever moves them
    this.ph = Math.random() * 9;
    this.look = 0;
    this.fear = 0; // 0 upright … 1 crouched, arms over the head
    this.talking = 0;
    this.work = null; // 0…1: how far into a hammer blow (the smith at his anvil)
    if (o.solid !== false) G.world.addObstacle((this.obstacle = { x: o.x, z: o.z, r: 0.45 }));
  }

  show(v) {
    this.shown = v;
    if (this.obstacle) this.obstacle.r = v ? 0.45 : 0;
  }

  place(x, z) {
    this.pos.set(x, groundAt(x, z), z);
    if (this.obstacle) Object.assign(this.obstacle, { x, z });
  }

  // one step toward (x, z); returns the distance still to go
  walk(x, z, speed, dt) {
    const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.05) { this.speed = 0; return 0; }
    const s = Math.min(d, speed * dt);
    this.pos.x += (dx / d) * s;
    this.pos.z += (dz / d) * s;
    this.pos.y = groundAt(this.pos.x, this.pos.z);
    this.facing += wrap(Math.atan2(dx, dz) - this.facing) * (1 - Math.exp(-10 * dt));
    this.speed = speed;
    return d - s;
  }

  update(dt, time) {
    const { m, pos } = this, p = this.G.player.pos, d = Math.hypot(p.x - pos.x, p.z - pos.z);
    const on = this.shown && d < FAR;
    m.root.visible = on;
    this.sign.visible = on && !!this.mark && d < 60;
    if (!on) { this.speed = 0; return; }
    // whoever stands still turns to a hunter who comes close
    if (!this.speed && !this.fear) {
      const want = d < 5 ? Math.atan2(p.x - pos.x, p.z - pos.z) : this.home;
      this.facing += wrap(want - this.facing) * (1 - Math.exp(-3 * dt));
    }
    this.look = damp(this.look, d < 12 ? Math.max(-0.8, Math.min(0.8, wrap(Math.atan2(p.x - pos.x, p.z - pos.z) - this.facing))) : 0, 4, dt);
    this.pose(dt, time);
    m.root.position.copy(pos);
    if (this.o.ghost) m.root.position.y += 0.35 + Math.sin(time * 1.4) * 0.12;
    m.root.rotation.y = this.facing;
    if (this.mark) {
      const tex = signTexture(this.mark);
      if (this.sign.material.map !== tex) { this.sign.material.map = tex; this.sign.material.needsUpdate = true; }
      this.sign.position.set(pos.x, pos.y + 2.45 * this.scale + Math.sin(time * 3) * 0.08, pos.z);
    }
    this.speed = 0;
  }

  pose(dt, time) { poseBody(this.m, { time: time + this.ph, dt, speed: this.speed / this.scale, look: this.look, fear: this.fear, stoop: this.o.stoop || 0, talking: (this.talking = Math.max(0, this.talking - dt)), work: this.work, ghost: this.o.ghost, s: (this.s ??= { w: 0, ph: 0 }) }); }
}

// the body of anyone in the valley, standing, talking, walking or cowering (also used by the portrait of talk.js)
export function poseBody(m, { time, dt, speed, look, fear, stoop, talking, ghost, work = null, s }) {
  s.w = damp(s.w, Math.min(1, speed / 3), 10, dt);
  s.ph += speed * dt * (speed > 4 ? 2 : 2.6);
  const w = s.w, run = Math.min(1, Math.max(0, (speed - 3) / 3)), br = Math.sin(time * 1.7), sw = Math.sin(s.ph) * (0.55 + run * 0.35) * w, k = fear;
  const tk = talking > 0 ? Math.min(1, talking * 3) : 0;
  const set = (b, x, y = 0, z = 0) => m[b]?.rotation.set(x, y, z);
  set('hips', k * 0.35, 0, 0);
  if (m.hips) m.hips.position.y = 0.98 - k * 0.42 - Math.abs(Math.cos(s.ph)) * 0.04 * w;
  set('spine', stoop * 0.6 + k * 0.5 + br * 0.012 + run * 0.12, look * 0.15);
  set('chest', stoop * 0.4 + k * 0.35 + br * 0.02, look * 0.2, Math.sin(time * 0.6) * 0.015);
  set('neck', -stoop * 0.4, look * 0.25);
  set('head', -stoop * 0.5 + k * 0.4 + Math.sin(time * 0.9) * 0.03 + tk * Math.sin(time * 9) * 0.05, look * 0.45 + Math.sin(time * 0.37) * 0.06 * (1 - k), tk * Math.sin(time * 4.3) * 0.05);
  const hang = ghost ? 0.25 + Math.sin(time * 1.1) * 0.08 : 0.06;
  set('armL', -sw * 0.8 - k * 2.3 - tk * (0.35 + 0.25 * Math.sin(time * 5)), 0, hang + k * 0.5);
  set('armR', sw * 0.8 - k * 2.3 - tk * (0.2 + 0.2 * Math.sin(time * 4.1 + 1)), 0, -hang - k * 0.5);
  set('foreL', -0.18 - run * 0.9 * w - k * 1.5 - tk * 0.7);
  set('foreR', -0.18 - run * 0.9 * w - k * 1.5 - tk * 0.4);
  set('legL', sw * 1.1 - k * 1.35);
  set('legR', -sw * 1.1 - k * 1.35);
  set('shinL', Math.max(0, -Math.sin(s.ph - 0.9)) * 1.1 * w + k * 1.9);
  set('shinR', Math.max(0, Math.sin(s.ph - 0.9)) * 1.1 * w + k * 1.9);
  if (work != null) {
    // up slowly, down hard, a moment on the iron
    const up = work < 0.6 ? smooth(0, 0.55, work) : 1 - smooth(0.6, 0.7, work);
    set('spine', 0.22 - up * 0.2, -0.3 + up * 0.15);
    set('chest', 0.12 - up * 0.12, -0.25);
    set('head', 0.3, -0.2);
    set('armR', -0.75 - up * 1.7, 0.25, -0.1);
    set('foreR', -0.5 - up * 1.1);
    set('armL', -0.7, 0, 0.2);
    set('foreL', -0.6);
  }
  if (ghost) { set('legL', 0.12 + br * 0.05); set('legR', 0.2 - br * 0.05); set('shinL', 0.3); set('shinR', 0.25); }
}

// see-through and cold: the ghosts of the valley
export function haunt(person) {
  person.mats = person.m.meshes.map((mesh) => {
    const cold = (x) => { const c = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: 0x70b0d0 }); c.name = x.name; return c; };
    mesh.castShadow = false;
    return (mesh.material = Array.isArray(mesh.material) ? mesh.material.map(cold) : cold(mesh.material));
  }).flat();
}
