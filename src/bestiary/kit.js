// What the creatures of this folder share: whether the hunter is looking, walking around obstacles, the noise the
// hunter makes, the see-through body of a ghost, words over a head and the first-time tips.
import * as THREE from 'three';
import { FOG_EYE } from '../fog.js';
import { listener } from '../audio.js';
import { ps1 } from '../ps1.js';
import { wrap, clamp } from '../anim.js';

export const kit = { G: null };

export const HALF = Math.PI / 2;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const angleTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// a word over the creature, at most one every `gap` seconds
export function say(e, text, color, gap = 1.2) {
  const en = kit.G.enemies;
  if (en.clock - (e.said ?? -9) < gap) return;
  e.said = en.clock;
  en.onText?.(e, text, color);
}

// stands still this frame, turning toward `face` if given
export function still(e, c, face = e.facing) {
  c.mx = c.mz = c.speed = 0;
  c.face = face;
  return true;
}

// ------------------------------------------------------------------ the hunter's eyes
const VIEW = 0.76; // half the angle of the third-person picture
const EYES = 1.05; // the isometric view shows everything around: there, what counts is where the hunter faces
const BACK = 1.5; // beyond this angle from where the camera looks, it is behind the hunter
const FAR = 34;

// Is the hunter looking at the creature? With the third-person camera, when it is on the screen and not behind the
// hunter's back (what sneaks between the camera and the hunter is seen by the player, not by the hunter).
export function seen(e, player) {
  const p = player.pos, d = flat(e.pos, p);
  if (d > FAR) return false;
  const iso = FOG_EYE.w > 0, look = iso ? player.facing : listener.yaw + Math.PI;
  const back = iso ? 0 : 4.5; // (the camera hangs behind the hunter)
  const x = e.pos.x - p.x + Math.sin(look) * back, z = e.pos.z - p.z + Math.cos(look) * back;
  if (Math.abs(wrap(Math.atan2(x, z) - look)) > (iso ? EYES : VIEW)) return false;
  if (!iso && Math.abs(wrap(angleTo(p, e.pos) - look)) > BACK) return false;
  const nav = kit.G.enemies.nav;
  return !nav || d < 2 || nav.los(p.x, p.z, e.pos.x, e.pos.z);
}

// ------------------------------------------------------------------ walking anywhere but straight at the hunter
const TURNS = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI];
const open = (w, x, z) => !w?.clearAt || w.clearAt(x, z, 0.35);

// Heads for the direction (mx, mz), bending around whatever stands in the way; false when there is no way at all.
export function steer(e, c, mx, mz, speed) {
  const w = c.world, p = e.pos;
  e.steerT = (e.steerT ?? 0) - c.dt;
  if (e.steerT <= 0) {
    // not getting anywhere: lean to the other side for a while
    const moved = e.steerAt ? Math.hypot(p.x - e.steerAt.x, p.z - e.steerAt.z) : 1;
    if (e.steerAt && e.steerV > 2 && moved < e.steerV * 0.12 * 0.25) { e.side = -e.side; e.steerStuck = (e.steerStuck || 0) + 1; } else e.steerStuck = 0;
    e.steerAt = { x: p.x, z: p.z };
    e.steerT = 0.12;
    const a = Math.atan2(mx, mz);
    e.steerA = null;
    for (const o of TURNS) {
      const b = a + (o + (e.steerStuck > 2 ? 1.3 : 0)) * e.side;
      if (open(w, p.x + Math.sin(b) * 1.3, p.z + Math.cos(b) * 1.3) && open(w, p.x + Math.sin(b) * 2.8, p.z + Math.cos(b) * 2.8)) { e.steerA = b; break; }
    }
  }
  e.steerV = speed;
  const b = e.steerA ?? Math.atan2(mx, mz);
  c.mx = Math.sin(b);
  c.mz = Math.cos(b);
  c.speed = speed;
  return e.steerA != null;
}

// the same toward a point; true once within `near` metres of it
export function goTo(e, c, x, z, speed, near = 1) {
  const dx = x - e.pos.x, dz = z - e.pos.z, d = Math.hypot(dx, dz);
  if (d < near) { c.mx = c.mz = c.speed = 0; return true; }
  steer(e, c, dx, dz, speed);
  c.face = Math.atan2(c.mx, c.mz);
  return false;
}

// ------------------------------------------------------------------ noise
// G.noise(x, z, radius): something was heard as far as `radius` metres away. Creatures with T.hear(e, x, z, radius, d)
// react to it. What the hunter does is watched here: running, fighting, dodging, shooting and landing are loud, walking
// is not, standing still is silent. G.noise.loud: the radius of what was heard lately, fading (for a gauge).
export const LOUD = { walk: 3, run: 15, roll: 9, swing: 12, hit: 16, heavy: 20, shot: 9, land: 9, plunge: 18, art: 26, hurt: 12, smash: 20 };

export function buildNoise(G) {
  const { player: P, enemies: en, bus } = G;
  const noise = (x, z, r) => {
    noise.loud = Math.max(noise.loud, r);
    for (const e of en.list) {
      if (e.dying || !e.T.hear) continue;
      const d = Math.hypot(e.pos.x - x, e.pos.z - z);
      if (d < r) e.T.hear(e, x, z, r, d);
    }
  };
  noise.loud = 0;
  const here = (r) => noise(P.pos.x, P.pos.z, r);
  let stepT = 0, attack = null, roll = null, art = null, bolts = 0, air = false, fall = 0;
  en.ticks.push((dt) => {
    noise.loud = Math.max(0, noise.loud - dt * 14);
    if (P.dead) return;
    if (P.attack && P.attack !== attack) here(P.attack.combo === 5 ? LOUD.plunge : P.attack.combo === 3 ? LOUD.heavy : LOUD.swing);
    if (P.roll && P.roll !== roll) here(LOUD.roll);
    if (P.art && P.art !== art) here(LOUD.art);
    if (P.bolts < bolts) here(LOUD.shot);
    if (P.grounded && air && fall > 5) here(LOUD.land * Math.min(1.6, fall / 9));
    attack = P.attack; roll = P.roll; art = P.art; bolts = P.bolts; air = !P.grounded;
    fall = air ? Math.max(0, -P.vel.y) : 0;
    if ((stepT -= dt) > 0) return;
    const sp = Math.hypot(P.vel.x, P.vel.z);
    if (sp < 1 || !P.grounded) return;
    stepT = 0.3;
    here(P.sprinting ? LOUD.run : LOUD.walk * clamp(sp / 6, 0.4, 1.4));
  });
  bus.on('hit', ({ e }) => noise(e.pos.x, e.pos.z, LOUD.hit));
  bus.on('hurt', () => here(LOUD.hurt));
  bus.on('smash', ({ x, z }) => (x == null ? here(LOUD.smash) : noise(x, z, LOUD.smash)));
  return (G.noise = noise);
}

// ------------------------------------------------------------------ see-through bodies
// One set of materials for every ghost, in a few steps of transparency (the old consoles had only one). What glows
// (the eyes) never fades.
const STEPS = [0.12, 0.26, 0.42, 0.6, 0.8];
const ghosts = STEPS.map((opacity) => ps1(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity }), 0.42, false));

// alpha 0..1; 1 is flesh again
export function fade(e, alpha) {
  let n = STEPS.length;
  if (alpha < 0.9) { n = 0; while (n < STEPS.length - 1 && (STEPS[n] + STEPS[n + 1]) / 2 < alpha) n++; }
  if (e.ghostN === n) return;
  e.ghostN = n;
  for (const m of e.m.meshes) {
    const flesh = (m.userData.flesh ??= m.userData.orig);
    m.userData.orig = n === STEPS.length ? flesh : Array.isArray(flesh) ? flesh.map((x) => (x.isMeshBasicMaterial ? x : ghosts[n])) : flesh.isMeshBasicMaterial ? flesh : ghosts[n];
    m.castShadow = n >= 3;
  }
}

// ------------------------------------------------------------------ the first meeting
// Once per hunt and per kind, what the hunters of old wrote about it (T.tip). A fall rewinds the save, not the memory.
export function buildTips(G) {
  const { player: P, enemies: en, hud } = G, told = new Set();
  let t = 0;
  en.ticks.push((dt) => {
    if ((t -= dt) > 0) return;
    t = 0.4;
    if (G.calm || P.dead) return;
    const met = G.save ? (G.save.met ??= {}) : {};
    for (const e of en.list) {
      if (!e.T.tip || met[e.type] || e.dying || e.rise > 0 || flat(e.pos, P.pos) > 17) continue;
      met[e.type] = 1;
      if (told.has(e.type)) continue;
      told.add(e.type);
      hud?.toast(e.T.tip);
      t = 3;
      return;
    }
  });
}
