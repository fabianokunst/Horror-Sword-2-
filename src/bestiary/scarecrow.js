// The scarecrow: a harmless thing on a stick, for as long as someone looks at it. Turn away and it comes, fast, with
// a rustle of straw, sickle first. While it is watched blades do little to so much straw (fire does a lot). The way to
// beat it is to give it one's back, hear it come, and turn around at the last moment: caught in the act it stands
// open to every blow for a moment.
import { registerCreature, centerY } from '../enemies.js';
import { registerPack } from '../spawner.js';
import { Rig, tube, ellipsoid, spike, humanBones } from '../characters.js';
import { pose, add } from '../creatureanim.js';
import { clip, sample, stride, E, clamp01 } from '../anim.js';
import { box, cyl } from '../models.js';
import { sfx, synth, registerSfx } from '../audio.js';
import { L } from '../i18n.js';
import { say, still, seen, HALF } from './kit.js';

const CAUGHT = 2, REACH = 7; // seconds it stands open; how near it has to be to be caught
const STRAW = 0xe0b848;

function buildScarecrow() {
  const C = { coat: 0x5c4030, patch: 0x7a2a28, sack: 0xc8a468, pants: 0x3c4458, straw: STRAW, strawDk: 0xa07a2a, wood: 0x5a3c22, hat: 0x33241e, eye: 0xff9018 };
  const R = new Rig();
  humanBones(R, { arm: 1.12 });
  R.add(tube([
    { p: [0, 0.95, 0], r: [0.17, 0.12], c: C.coat }, { p: [0, 1.08, 0], r: [0.15, 0.11], c: C.wood }, { p: [0, 1.12, 0], r: [0.17, 0.125], c: C.coat }, { p: [0, 1.32, 0.01], r: [0.21, 0.15], c: C.coat },
    { p: [0, 1.48, 0], r: [0.24, 0.13], c: C.coat }, { p: [0, 1.57, 0], r: [0.12, 0.09], c: C.coat },
  ], { segs: 10 }), ['hips', 'spine', 'chest']);
  // coat tails in rags
  R.add(tube([{ p: [0, 1.06, -0.01], r: [0.18, 0.13], c: C.coat }, { p: [0, 0.62, -0.03], r: [0.28, 0.21], c: C.coat }], { arc: [HALF + 0.4, HALF * 5 - 0.4], segs: 10 }), ['hips', 'legL', 'legR']);
  for (let i = 0; i < 8; i++) { const a = HALF * 0.35 + (i / 7) * (Math.PI * 2 - HALF * 0.7); R.add(spike([Math.sin(a) * 0.27, 0.66, Math.cos(a) * 0.2 - 0.03], [Math.sin(a) * 0.33, 0.42 + (i % 3) * 0.05, Math.cos(a) * 0.26 - 0.03], 0.055, C.coat, 4), ['hips', 'legL', 'legR']); }
  R.add(ellipsoid([-0.1, 1.3, 0.135], [0.06, 0.065, 0.02], C.patch, { w: 5, h: 4 }), ['chest', 'spine']);
  R.add(ellipsoid([0.13, 1.17, 0.1], [0.05, 0.05, 0.03], 0x4a6a4a, { w: 5, h: 4 }), ['spine']);
  const tuft = (at, dir, n, len, bones, r = 0.03) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), k = 0.75 + ((i * 7) % 5) * 0.12;
      R.add(spike([at[0] + x * r, at[1], at[2] + z * r], [at[0] + x * (r + len * 0.45) + dir[0] * len * k, at[1] + dir[1] * len * k, at[2] + z * (r + len * 0.45) + dir[2] * len * k], 0.022, i % 2 ? C.straw : C.strawDk, 3), bones);
    }
  };
  tuft([0, 1.58, 0], [0, 0.4, 0], 9, 0.14, ['chest', 'neck'], 0.09);
  tuft([0, 1.1, 0.02], [0, -0.7, 0], 8, 0.13, ['spine', 'hips'], 0.13);
  // the head: a sack tied at the neck, stitched mouth, slit eyes with a fire behind them
  R.add(ellipsoid([0, 1.8, 0], [0.135, 0.155, 0.135], C.sack, { w: 9, h: 7 }), 'head');
  R.add(tube([{ p: [0, 1.7, 0], r: 0.075, c: C.sack }, { p: [0, 1.63, 0], r: 0.05, c: 0x8a6a3a }, { p: [0, 1.58, 0], r: 0.085, c: C.sack }], { segs: 8 }), ['neck', 'head']);
  for (const sx of [1, -1]) R.add(ellipsoid([0.055 * sx, 1.825, 0.122], [0.036, 0.015, 0.014], C.eye, { w: 6, h: 4, rz: 0.42 * sx }), 'head', true);
  R.add(ellipsoid([0, 1.742, 0.118], [0.075, 0.012, 0.014], C.eye, { w: 8, h: 4 }), 'head', true);
  for (let i = -2; i <= 2; i++) R.add(tube([{ p: [i * 0.03, 1.768, 0.133 - Math.abs(i) * 0.008], r: 0.007, c: 0x1a1210 }, { p: [i * 0.03, 1.715, 0.13 - Math.abs(i) * 0.008], r: 0.007, c: 0x1a1210 }], { segs: 4 }), 'head');
  R.prop('head', (g) => {
    cyl(g, 0.33, 0.35, 0.025, 9, C.hat, 0, 1.915, 0, { rx: -0.08, rz: 0.1 });
    cyl(g, 0.08, 0.16, 0.2, 8, C.hat, 0.01, 2.0, -0.01, { rz: 0.12 });
    cyl(g, 0.02, 0.08, 0.16, 7, C.hat, 0.05, 2.15, -0.03, { rz: -0.5 });
    cyl(g, 0.163, 0.166, 0.04, 8, C.patch, 0.005, 1.94, 0, { rz: 0.1 });
  });
  for (const sx of [1, -1]) {
    const sd = sx > 0 ? 'L' : 'R', y = (k) => 1.5 - k * 1.12;
    R.add(tube([{ p: [0.18 * sx, 1.52, 0], r: 0.08, c: C.coat }, { p: [0.25 * sx, y(0.3), 0], r: 0.075, c: C.coat }, { p: [0.28 * sx, y(0.5), 0], r: 0.095, c: C.coat }], { segs: 7 }), ['chest', 'arm' + sd, 'fore' + sd]);
    tuft([0.28 * sx, y(0.5), 0], [0, -1, 0], 7, 0.12, ['fore' + sd, 'hand' + sd], 0.05);
    for (let i = -1; i <= 1; i++) R.add(spike([0.285 * sx + i * 0.02, y(0.55), 0], [0.29 * sx + i * 0.05, y(0.8), 0.03 - Math.abs(i) * 0.02], 0.016, C.wood, 4), 'hand' + sd);
    R.add(tube([{ p: [0.1 * sx, 0.98, 0], r: 0.095, c: C.pants }, { p: [0.12 * sx, 0.52, 0.01], r: 0.075, c: C.pants }, { p: [0.12 * sx, 0.24, 0], r: 0.085, c: C.pants }], { segs: 7 }), ['hips', 'leg' + sd, 'shin' + sd]);
    R.add(tube([{ p: [0.12 * sx, 0.3, 0], r: 0.028, c: C.wood }, { p: [0.12 * sx, 0.0, 0.01], r: 0.022, c: C.wood }], { segs: 5 }), ['shin' + sd, 'foot' + sd]);
    tuft([0.12 * sx, 0.24, 0], [0, -1, 0], 7, 0.12, ['shin' + sd, 'foot' + sd], 0.05);
  }
  // the pole it was tied to, still on its back
  R.prop('chest', (g) => { box(g, 0.055, 1.25, 0.055, C.wood, 0, 1.25, -0.16); box(g, 1.15, 0.055, 0.055, C.wood, 0, 1.5, -0.17, { rz: 0.03 }); });
  R.prop('handR', (g) => {
    const x = -0.285, y = 0.87;
    box(g, 0.035, 0.5, 0.035, 0x7a5228, x, y - 0.06, 0.012);
    for (const [dy, dz, l, r] of [[-0.31, 0.1, 0.24, 0.15], [-0.25, 0.29, 0.22, -0.5], [-0.09, 0.4, 0.2, -1.1]]) box(g, 0.016, 0.055, l, 0xc8ccd8, x, y + dy, 0.012 + dz, { rx: r });
  });
  return R.build();
}

// ------------------------------------------------------------------ mind
const SCARECROW = {
  model: () => 'scarecrow', title: L('Espantalho', 'Scarecrow'), hp: 5, speed: 9.5, dmg: 19, range: 2.1, windup: 0.55, blood: STRAW, souls: 3,
  radius: 0.5, scale: 1.12, gait: 1.1, loot: 0.25,
  tip: L('◉ Espantalho: só anda quando você não olha. Dê as costas, ouça a palha e vire-se na hora certa!', '◉ Scarecrow: it only moves while you look away. Turn your back, hear the straw and spin around in time!'),
  onSpawn(e) { Object.assign(e, { blind: 0, caught: 0, watched: true, ran: 0, straw: 0 }); },
  onHit(e, info, en) {
    if (e.caught > 0) { info.dmg *= 1.8; return; }
    if (!e.watched) return;
    info.dmg *= /heavy|finisher|plunge|art|blast/.test(info.by) ? 0.7 : 0.4;
    en.fx.burst(e.pos.clone().setY(centerY(e)), STRAW, 8, { speed: 3, up: 2, gravity: -3, life: 0.9, size: 0.1 });
    say(e, L('SÓ PALHA', 'JUST STRAW'), 0xe0c070, 2.5);
  },
  tick(e, dt, en) {
    // dry as it is, any flame devours it
    if (e.fire > 0 && !e.ablaze) { e.ablaze = true; e.fireDps = Math.max(e.fireDps * 2.5, e.maxHp * 0.2); e.fire = Math.max(e.fire, 4); e.fireSpread = true; } else if (!(e.fire > 0)) e.ablaze = false;
    if (e.caught > 0) e.caught -= dt;
    if (e.dying || e.rise > 0) return;
    const was = e.watched;
    e.watched = seen(e, en.playerRef);
    if (e.watched) {
      const d = Math.hypot(en.playerRef.pos.x - e.pos.x, en.playerRef.pos.z - e.pos.z);
      if (!was && e.ran > 1.5 && d < REACH && !(e.caught > 0)) {
        e.caught = CAUGHT;
        en.interrupt(e, true);
        en.fx.burst(e.pos.clone().setY(centerY(e) + 0.4), STRAW, 20, { speed: 4, up: 4, gravity: -4, life: 0.8, size: 0.11 });
        sfx.creak?.(e.pos);
        say(e, L('FLAGRADO!', 'CAUGHT!'), 0xffd060, 0);
      }
      e.blind = e.ran = 0;
    } else e.blind += dt;
  },
  think(e, dt, c) {
    if (e.watched || e.caught > 0 || e.blind < 0.22) {
      e.atk = -1;
      return still(e, c);
    }
    // unseen: the common mind walks it up to the hunter and strikes, only much faster than anything of straw should
    e.ran += e.T.speed * dt;
    if ((e.straw -= dt) <= 0 && c.dist < 22) { e.straw = 0.24; sfx.straw?.(e.pos); }
    return false;
  },
};

// ------------------------------------------------------------------ body
const HANG = { 'armL.x': 0, 'armL.z': 1.5, 'foreL.x': -0.12, 'handL.x': 0, 'armR.x': 0, 'armR.z': -1.5, 'foreR.x': -0.12, 'handR.x': 0, 'spine.x': 0, 'spine.z': 0.05, 'chest.x': 0, 'chest.y': 0, 'neck.x': 0.15, 'neck.z': 0.22, 'head.x': 0.2, 'legL.z': 0.02, 'legR.z': -0.02, 'hips.py': 0, 'spin.x': 0, 'legL.x': 0, 'legR.x': 0 };
const C_RUN = pose({ 'armL.x': -1.7, 'armL.z': 0.2, 'foreL.x': -0.2, 'handL.x': -0.4, 'armR.x': -2.5, 'armR.z': -0.35, 'foreR.x': -0.5, 'spine.x': 0.45, 'neck.x': -0.35, 'head.z': 0.3, 'hips.py': -0.05 });
const C_WIND = { 'armR.x': -2.9, 'armR.z': -0.6, 'foreR.x': -0.6, 'armL.x': -1.6, 'armL.z': 0.2, 'foreL.x': -0.2, 'spine.x': -0.2, 'chest.y': -0.5, 'neck.x': 0, 'neck.z': 0.3, 'legL.x': -0.4, 'shinL.x': 0.2, 'legR.x': 0.3 };
const C_REAP = { 'armR.x': -0.7, 'armR.z': 0.35, 'foreR.x': -0.1, 'armL.x': 0.3, 'armL.z': 0.5, 'spine.x': 0.6, 'chest.y': 0.6, 'neck.z': -0.2, 'legL.x': -0.6, 'shinL.x': 0.4, 'legR.x': 0.4, 'spin.x': 0.1 };
const C_ATK = clip([[0, C_WIND], [0.85, C_WIND], [1, { ...C_WIND, 'armR.x': -3.1 }], [1.12, C_REAP, E.whip], [1.5, C_REAP], [2, HANG]]);
const HANG_P = pose(HANG);

function scarecrowAnim(e, a, q, s, dt, time) {
  if (s.act === 'atk') { sample(C_ATK, s.u, q); return; }
  if (e.caught > 0) {
    // caught in mid-stride: shakes from hat to pole
    const tr = Math.sin(time * 55) * 0.05;
    add(q, C_RUN, 0.75);
    q.armR.z -= 0.5; q.armL.z += 0.7;
    q.spine.z += tr; q.head.y += tr * 4; q.armL.z += tr * 2; q.armR.z -= tr * 2; q.legL.x -= 0.5; q.legR.x += 0.35;
    return;
  }
  if (e.watched || e.blind < 0.22) {
    add(q, HANG_P);
    // perfectly still, except that the head is always turned a little toward whoever watches
    q.spin.z += 0.03 * Math.sin(time * 0.9 + e.phase) * (s.sp < 0.2 ? 1 : 0);
    return;
  }
  const amt = clamp01(s.sp / 6), ph = a.ph;
  stride(q, 'L', ph, 0.8 * amt, 0.25 * amt, s.dx, s.dz); // stiff wooden legs
  stride(q, 'R', ph + Math.PI, 0.8 * amt, 0.25 * amt, s.dx, s.dz);
  add(q, C_RUN);
  q.spine.z += 0.22 * Math.sin(ph) * amt; q.head.z -= 0.3 * Math.sin(ph) * amt; q.hips.py += 0.1 * Math.abs(Math.sin(ph)) * amt;
  q.armL.x += 0.12 * Math.sin(time * 21); q.armR.x += 0.1 * Math.sin(time * 19);
}

const rustle = (o, t, n, peak) => { for (let i = 0; i < n; i++) synth.noise(o, t + i * 0.035, 'highpass', 2600 + Math.random() * 1500, 4200, 0.06, peak * (0.6 + Math.random() * 0.4), 0.8, 0.01); };
const VOICE = {
  die: (o, t) => { rustle(o, t, 16, 0.4); synth.osc(o, t, 'triangle', 210, 70, 0.3, 0.4, 0.002); synth.voice(o, t, [300, 210, 120], 0.9, 0.25, 'e', { v2: 'u', rough: 0.6, shift: 1.1 }); },
  attack: (o, t) => { rustle(o, t, 8, 0.5); synth.osc(o, t, 'sawtooth', 160, 330, 0.4, 0.12, 0.1); synth.voice(o, t, [170, 330], 0.5, 0.4, 'e', { rough: 0.6, a: 0.15 }); },
  idle: (o, t) => { synth.osc(o, t, 'sawtooth', 190, 130, 0.5, 0.05, 0.2); rustle(o, t + 0.5, 4, 0.15); },
};

export function registerScarecrow() {
  registerCreature('scarecrow', SCARECROW, { models: { scarecrow: buildScarecrow }, anim: scarecrowAnim, voice: VOICE });
  registerSfx({
    straw(t, pos) { const o = synth.out(pos, 0.1); rustle(o, t, 5, 0.6); synth.osc(o, t, 'triangle', 140, 90, 0.06, 0.4, 0.002); },
    creak(t, pos) { const o = synth.out(pos, 0.25); synth.osc(o, t, 'sawtooth', 420, 150, 0.35, 0.16, 0.01); rustle(o, t, 10, 0.4); },
  });
  registerPack({ id: 'field', of: ['scarecrow', 'scarecrow', 'scarecrow'], how: 'flank', w: 1.6, sound: 'creak', text: L('Espantalhos dos dois lados: não tire os olhos deles.', 'Scarecrows on both sides: keep your eyes on them.') });
}
