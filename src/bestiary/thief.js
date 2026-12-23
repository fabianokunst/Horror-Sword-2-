// The thief: an imp with a sack full of souls. It sneaks up to have a look, laughs, and runs. It is quicker than a
// walk and slower than a sprint, zigzags, stops now and then to catch its breath and make faces, and picks up any
// soul left on the ground on its way. Every blow makes it drop one. Leave it alone for a while and it digs a hole and
// is gone with everything.
import { registerCreature, centerY } from '../enemies.js';
import { Rig, tube, ellipsoid, spike, eyes, humanBones, humanBody } from '../characters.js';
import { pose, add } from '../creatureanim.js';
import { stride, clamp01, smooth } from '../anim.js';
import { box } from '../models.js';
import { glowSprite } from '../ps1.js';
import { sfx, synth, registerSfx } from '../audio.js';
import { L } from '../i18n.js';
import { kit, say, still, steer, rnd } from './kit.js';

const RUN = 17, DIG = 1.7, TAUNT = 1.1, FAR = 34; // seconds on the run, digging, laughing; metres at which it feels safe

function buildThief() {
  const C = { skin: 0xc83a50, belly: 0xe88a70, dark: 0x6a1830, rag: 0x5a7a3a, sack: 0x8a6a4a, rope: 0xe0c890, eye: 0xfff060, horn: 0xf0e0c0, soul: 0x80f0ff };
  const R = new Rig();
  humanBones(R, { arm: 1.15 });
  R.bone('tail', 'hips', [0, 0.95, -0.12]).bone('tail2', 'tail', [0, 0.85, -0.4], [0, 1.05, -0.7]);
  humanBody(R, { skin: C.skin, top: C.skin, pants: C.rag, boot: C.skin, bootHigh: true, sleeve: C.skin, belt: C.rope, mouth: 0x40101a }, { arm: 1.15, w: 0.95 });
  R.add(ellipsoid([0, 1.18, 0.07], [0.15, 0.15, 0.1], C.belly, { w: 9, h: 7 }), ['spine', 'chest', 'hips']);
  // a head too big for it: ears like sails, a long nose, a wide grin
  R.add(ellipsoid([0, 1.83, 0], [0.165, 0.15, 0.15], C.skin, { w: 11, h: 8 }), 'head');
  eyes(R, C.eye, true, 1.86, 0.07, 0.034);
  for (const sx of [1, -1]) {
    const sd = sx > 0 ? 'L' : 'R';
    R.add(ellipsoid([0.07 * sx, 1.858, 0.128], [0.01, 0.022, 0.012], 0x201008, { w: 5, h: 4 }), 'head');
    R.add(spike([0.13 * sx, 1.84, -0.01], [0.44 * sx, 1.98, -0.1], 0.075, C.skin, 5), 'head');
    R.add(spike([0.14 * sx, 1.835, 0.015], [0.36 * sx, 1.94, -0.06], 0.04, C.dark, 4), 'head');
    R.add(spike([0.07 * sx, 1.95, 0.03], [0.1 * sx, 2.1, 0.0], 0.03, C.horn, 5), 'head');
    for (let i = -1; i <= 1; i++) R.add(spike([0.285 * sx + i * 0.02, 0.78, 0.03], [0.29 * sx + i * 0.03, 0.7, 0.06], 0.012, C.horn, 4), 'hand' + sd);
  }
  R.add(spike([0, 1.81, 0.13], [0, 1.77, 0.3], 0.036, C.skin, 5), 'head');
  R.add(ellipsoid([0, 1.755, 0.115], [0.09, 0.02, 0.03], 0x40101a, { w: 8, h: 4 }), 'head');
  for (let i = -3; i <= 3; i++) R.add(spike([i * 0.022, 1.77, 0.142 - Math.abs(i) * 0.008], [i * 0.022, 1.745, 0.146 - Math.abs(i) * 0.008], 0.009, 0xfff8e0, 3), 'head');
  R.add(tube([{ p: [0, 0.96, -0.1], r: 0.035, c: C.skin }, { p: [0, 0.85, -0.4], r: 0.025, c: C.skin }, { p: [0, 1.0, -0.65], r: 0.018, c: C.dark }, { p: [0, 1.03, -0.68], r: [0.06, 0.02], c: C.dark }, { p: [0, 1.14, -0.78], r: 0.003, c: C.dark }], { segs: 5 }), ['hips', 'tail', 'tail2']);
  // the sack: patched, tied with a rope, the light of the souls through its seams
  R.add(ellipsoid([-0.03, 1.36, -0.33], [0.27, 0.3, 0.24], C.sack, { w: 9, h: 7 }), ['chest']);
  R.add(tube([{ p: [-0.05, 1.6, -0.26], r: 0.09, c: C.sack }, { p: [-0.1, 1.68, -0.18], r: 0.045, c: C.rope }, { p: [-0.13, 1.75, -0.12], r: 0.08, c: C.sack }], { segs: 7 }), ['chest']);
  for (const [x, y, z, r] of [[-0.2, 1.42, -0.46, 0.05], [0.12, 1.3, -0.5, 0.06], [-0.05, 1.18, -0.52, 0.045], [0.21, 1.46, -0.35, 0.04], [-0.28, 1.28, -0.3, 0.04]]) R.add(ellipsoid([x, y, z], [r, r * 0.8, r * 0.7], C.soul, { w: 6, h: 4 }), ['chest'], true);
  R.prop('chest', (g) => { box(g, 0.13, 0.13, 0.03, 0xb04a3a, 0.02, 1.47, -0.56, { rz: 0.4, rx: 0.3 }); box(g, 0.025, 0.05, 0.025, C.soul, -0.13, 1.8, -0.12, { glow: 2.4 }); });
  return R.build();
}

// ------------------------------------------------------------------ mind
const go = (e, st, t) => { e.st = st; e.stT = t; };

const THIEF = {
  model: () => 'thief', title: L('Ladrão de Almas', 'Soul Thief'), hp: 3.5, speed: 8.7, dmg: 4, range: 1.3, windup: 0.4, blood: 0x80f0ff, souls: 8,
  radius: 0.4, scale: 0.82, gait: 2, loot: 0.85, rare: 80,
  tip: L('☼ Um ladrão de almas! Corra (Shift) e pegue-o antes que ele cave a fuga.', '☼ A soul thief! Run (Shift) and catch it before it digs its way out.'),
  onSpawn(e) {
    Object.assign(e, { st: 'sneak', stT: 9, breath: rnd(3, 4.5), zig: 0 });
    e.speedMul = e.speedMul > 1.2 ? 1.12 : rnd(0.96, 1.05);
    const g = glowSprite(0x60e0ff, 1.7, 0.5);
    g.position.set(-0.03, 1.36, -0.4);
    e.m.root.add(g);
  },
  onHit(e, info, en) {
    if (e.souls > 2) { e.souls--; en.dropOrb(e.pos.x + rnd(-1, 1), e.pos.z + rnd(-1, 1)); }
    sfx.squeal?.(e.pos);
    if (e.st !== 'run') go(e, 'run', RUN * 0.7);
    e.breath = rnd(1.6, 2.4); // frightened: no pause for a while
  },
  think(e, dt, c) {
    const { en, player, dist } = c, look = Math.atan2(c.dx, c.dz);
    e.stT -= dt;
    // souls on the ground go into the sack
    for (let i = en.orbs.length - 1; i >= 0; i--) {
      const o = en.orbs[i], p = o.mesh.position;
      if (Math.hypot(p.x - e.pos.x, p.z - e.pos.z) > 1.3 || e.stun > 0) continue;
      en.scene.remove(o.mesh);
      en.orbs.splice(i, 1);
      e.souls++;
      en.fx.burst(e.pos.clone().setY(centerY(e)), 0x80f0ff, 8, { speed: 2, up: 3, gravity: 0, life: 0.4 });
      sfx.giggle?.(e.pos);
    }
    if (e.st === 'sneak') {
      en.chase(e, c, 0.62);
      if (dist < 7.5 || e.stT <= 0 || player.dead) {
        go(e, 'taunt', TAUNT);
        e.move = { id: 'taunt', t: 0, dur: TAUNT, tell: 0 };
        sfx.giggle?.(e.pos);
        say(e, L('HI HI HI!', 'HEE HEE HEE!'), 0x80f0ff, 0);
      }
      return true;
    }
    if (e.st === 'taunt') {
      if (e.move) e.move.t += dt;
      if (e.stT <= 0) { e.move = null; go(e, 'run', RUN); }
      return still(e, c, look);
    }
    if (e.st === 'dig') {
      const M = e.move;
      if (!M) { go(e, 'run', 5); return still(e, c); } // it was hit: off again
      M.t += dt;
      if (Math.random() < dt * 30) en.fx.burst(e.pos.clone().setY(e.pos.y + 0.1), 0x5a4632, 3, { speed: 3, up: 4, life: 0.6, size: 0.15 });
      if (M.t >= DIG) {
        e.gone = true;
        en.fx.burst(e.pos.clone().setY(e.pos.y + 0.2), 0x5a4632, 24, { speed: 4, up: 5, life: 0.8, size: 0.18 });
        en.fx.burst(e.pos.clone().setY(e.pos.y + 0.4), 0x80f0ff, 14, { speed: 2, up: 4, gravity: 0, life: 0.8, size: 0.12 });
        kit.G.hud?.toast(L('O ladrão fugiu com as almas...', 'The thief got away with the souls...'));
        kit.G.bus?.emit('escape', { e });
      }
      return still(e, c);
    }
    // on the run
    if (e.stT <= 0 || (dist > FAR && e.stT < RUN - 6)) {
      go(e, 'dig', DIG);
      e.move = { id: 'dig', t: 0, dur: DIG, tell: 0 };
      sfx.dig?.(e.pos);
      return still(e, c);
    }
    if ((e.breath -= dt) <= 0) {
      // out of breath
      if (e.breath < -0.75) e.breath = rnd(3, 4.6);
      if (e.move?.id !== 'pant') e.move = { id: 'pant', t: 0, dur: 0.75, tell: 0 };
      e.move.t += dt;
      return still(e, c, look);
    }
    e.move = null;
    e.zig = Math.sin(c.time * 1.9 + e.phase) * 0.75;
    const a = look + Math.PI + e.zig;
    steer(e, c, Math.sin(a), Math.cos(a), e.T.speed * e.speedMul * (dist > 18 ? 0.7 : 1));
    c.face = Math.atan2(c.mx, c.mz);
    return true;
  },
};

// ------------------------------------------------------------------ body
const T_BASE = pose({ 'spine.x': 0.5, 'chest.x': 0.15, 'neck.x': -0.5, 'hips.py': -0.12, 'armR.x': -2.5, 'armR.z': -0.15, 'foreR.x': -1.5, 'armL.x': -0.6, 'armL.z': 0.4, 'foreL.x': -1.2, 'legL.x': -0.3, 'shinL.x': 0.5, 'legR.x': -0.2, 'shinR.x': 0.5 });
function thiefAnim(e, a, q, s, dt, time) {
  const amt = clamp01(s.sp / 7), ph = a.ph, sn = Math.sin(ph);
  stride(q, 'L', ph, 0.95 * amt, 1.2 * amt, s.dx, s.dz);
  stride(q, 'R', ph + Math.PI, 0.95 * amt, 1.2 * amt, s.dx, s.dz);
  add(q, T_BASE);
  q.hips.py += 0.12 * Math.abs(sn) * amt; q.spine.z += 0.14 * sn * amt; q.head.z -= 0.15 * sn * amt;
  q.armL.x += 0.5 * sn * amt;
  if (s.act === 'taunt') {
    // hops from foot to foot, wagging a finger
    const w = smooth(0, 0.12, s.k) * (1 - smooth(0.9, 1, s.k)), h = Math.sin(time * 13);
    q.spine.x -= 0.6 * w; q.neck.x += 0.4 * w; q.hips.py += 0.16 * Math.abs(h) * w; q.spin.z += 0.16 * h * w; q.head.z += 0.3 * h * w;
    q.armL.x -= 1.9 * w; q.armL.z += (0.5 + 0.4 * h) * w; q.foreL.x += 0.6 * w; q.legL.x -= 0.5 * Math.max(0, h) * w; q.legR.x -= 0.5 * Math.max(0, -h) * w;
  } else if (s.act === 'pant') {
    q.spine.x += 0.25 + 0.12 * Math.sin(time * 18); q.head.x += 0.2; q.armL.x += 0.2; q.chest.x += 0.1 * Math.sin(time * 18);
  } else if (s.act === 'dig') {
    const h = Math.sin(time * 26);
    q.spine.x += 0.65; q.armL.x = -1.5 + 0.6 * h; q.armR.x = -1.5 - 0.6 * h; q.foreL.x = q.foreR.x = -0.4; q.armL.z = 0; q.armR.z = 0; q.hips.py -= 0.2;
    q.spin.py -= 1.4 * smooth(0.45, 1, s.k);
    s.flat = 0;
  } else if (e.st === 'sneak') { q.hips.py -= 0.12; q.spine.x += 0.2; q.legL.x -= 0.2; q.legR.x -= 0.2; q.shinL.x += 0.4; q.shinR.x += 0.4; }
}

const hee = (o, t, n, f) => { for (let i = 0; i < n; i++) synth.voice(o, t + i * 0.1, [f * (1 - i * 0.03), f * 0.8 * (1 - i * 0.03)], 0.075, 0.5, 'i', { shift: 1.5, rough: 0.15, a: 0.008 }); };
const VOICE = {
  die: (o, t) => { synth.voice(o, t, [1100, 1500, 500], 0.6, 0.6, 'i', { v2: 'u', shift: 1.5, vib: 0.05 }); for (let i = 0; i < 6; i++) synth.osc(o, t + 0.15 + i * 0.06, 'sine', 700 + i * 160, 900 + i * 160, 0.25, 0.1, 0.01); },
  attack: (o, t) => hee(o, t, 3, 820),
  idle: (o, t) => hee(o, t, 5, 760),
};

export function registerThief() {
  registerCreature('thief', THIEF, { models: { thief: buildThief }, anim: thiefAnim, voice: VOICE });
  registerSfx({
    giggle(t, pos) { if (synth.free('giggle', 0.5)) hee(synth.out(pos, 0.3), t, 6, 800); },
    squeal(t, pos) { synth.voice(synth.out(pos, 0.2), t, [900, 1500, 1100], 0.25, 0.6, 'i', { shift: 1.5, a: 0.01 }); },
  });
}
