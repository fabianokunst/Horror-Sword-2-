// Dangers on the ground: marked areas that go off after a warning, pools that hurt whoever stands in them, blasts.
// Every heavy attack in the game is announced here first (a red area that fills up), so it can be read and dodged:
// - warn(o):  a circle (or, with `len`, a strip) lights up, fills for `t` seconds, then o.onLand() runs;
// - blast(o): hurts everything inside right away (creatures by `dmg`, the hunter by `hurt`);
// - pool(o):  poison, fire, blood, ice or holy ground: ticks on whoever stands in it for `dur` seconds.
// All of it lives in the creatures' time, so the slow motion of a perfect dodge slows it too.
import * as THREE from 'three';
import { groundAt, WATER } from './world.js';
import { sfx } from './audio.js';

const LIFT = 0.12; // above the ground, so the area is never swallowed by a slope
const SEGS = 26;
const TICK = 0.25; // seconds between two bites of a pool

// color, spark color, damage per second when none is given, slow factor for whoever walks in it
const POOLS = {
  poison: { color: 0x6ae02a, spark: 0xb0ff40, dps: 7, slow: 0.75 },
  fire: { color: 0xff5a10, spark: 0xffc040, dps: 10, slow: 1 },
  blood: { color: 0xc00820, spark: 0xff3050, dps: 9, slow: 0.8 },
  ice: { color: 0x70d0ff, spark: 0xe0f8ff, dps: 0, slow: 0.5 },
  holy: { color: 0xffe080, spark: 0xffffff, dps: 9, slow: 1 },
  web: { color: 0xd8d8e8, spark: 0xffffff, dps: 0, slow: 0.35 },
};

// a disc (r0 = 0) or a ring that follows the lie of the land, relative to (x, 0, z)
function discGeometry(x, z, r0, r1, rows) {
  const pos = [], idx = [], n = SEGS + 1;
  for (let i = 0; i <= rows; i++) {
    const r = r0 + ((r1 - r0) * i) / rows;
    for (let j = 0; j <= SEGS; j++) {
      const a = (j / SEGS) * Math.PI * 2, px = Math.sin(a) * r, pz = Math.cos(a) * r;
      pos.push(px, Math.max(groundAt(x + px, z + pz), WATER) + LIFT, pz);
    }
  }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < SEGS; j++) idx.push(i * n + j, (i + 1) * n + j, i * n + j + 1, i * n + j + 1, (i + 1) * n + j, (i + 1) * n + j + 1);
  return surface(pos, idx);
}

// the edge of a circle on the ground, for anything that marks one (relative to (x, 0, z))
export const groundRing = (x, z, r0, r1) => discGeometry(x, z, r0, r1, 1);

// a strip from (x, z) along (dx, dz), `len` long and `w` wide
function stripGeometry(x, z, dx, dz, len, w) {
  const pos = [], idx = [], rows = Math.max(2, Math.ceil(len / 1.5));
  for (let i = 0; i <= rows; i++)
    for (const s of [-1, 0, 1]) {
      const px = (dx * len * i) / rows - (dz * s * w) / 2, pz = (dz * len * i) / rows + (dx * s * w) / 2;
      pos.push(px, Math.max(groundAt(x + px, z + pz), WATER) + LIFT, pz);
    }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < 2; j++) { const a = i * 3 + j; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  return surface(pos, idx);
}

function surface(pos, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

const material = (color, opacity) => new THREE.MeshBasicMaterial({
  color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
});

export class Hazards {
  constructor({ scene, fx, player, enemies }) {
    Object.assign(this, { scene, fx, player, enemies });
    this.warns = [];
    this.pools = [];
  }

  // Something is about to land here. o: { x, z, r = 3 } or, for a strip, { x, z, dx, dz, len, w = 2.4 };
  // t: seconds of warning; color; onLand(w): called once the time is up; owner: the creature behind it — if it
  // dies first (or has its poise broken) the warning is called off, unless `sure` is set; follow: an object with
  // pos the circle sticks to until the last `lock` seconds (0.35 by default). Returns the warning (w.cancel()).
  warn({ x, z, r = 3, t = 0.9, color = 0xff2818, dx = 0, dz = 0, len = 0, w = 2.4, onLand, owner = null, sure = false, follow = null, lock = 0.35 }) {
    const group = new THREE.Group(), fill = material(color, 0.12), edge = material(color, 0.9);
    const h = { x, z, r, t, dur: t, dx, dz, len, w, onLand, owner, sure, follow, lock, group, fill, edge, done: false };
    this.shape(h);
    this.scene.add(group);
    h.cancel = () => { h.done = true; };
    this.warns.push(h);
    return h;
  }

  shape(h) {
    for (const m of h.group.children) m.geometry.dispose();
    h.group.clear();
    h.group.position.set(h.x, 0, h.z);
    if (h.len) h.group.add(new THREE.Mesh(stripGeometry(h.x, h.z, h.dx, h.dz, h.len, h.w), h.fill));
    else {
      h.group.add(new THREE.Mesh(discGeometry(h.x, h.z, 0, h.r, 3), h.fill));
      h.group.add(new THREE.Mesh(discGeometry(h.x, h.z, h.r * 0.93, h.r, 1), h.edge));
    }
  }

  // is the point inside a warned area (or within `pad` metres of it)?
  inside(h, p, pad = 0) {
    const x = p.x - h.x, z = p.z - h.z;
    if (!h.len) return Math.hypot(x, z) < h.r + pad;
    const along = x * h.dx + z * h.dz, across = Math.abs(x * h.dz - z * h.dx);
    return along > -pad && along < h.len + pad && across < h.w / 2 + pad;
  }

  // Everything inside is hit now. dmg: to creatures; hurt: to the hunter (a roll at the last instant is a perfect
  // dodge, like with any blow); from: who did it, spared by its own blast; by: see bus.js. Returns the creatures hit.
  blast({ x, z, y = null, r = 3, dmg = 0, hurt = 0, color = 0xff8030, spark = 0xffd060, from = null, knock = 10, by = 'blast', ring = true, quiet = false }) {
    const at = new THREE.Vector3(x, y ?? Math.max(groundAt(x, z), WATER), z);
    if (ring) this.fx.ring(at, color, r, 0.4);
    at.y += 0.6;
    this.fx.burst(at, color, 26, { speed: r * 2.4, up: 5, gravity: -9, life: 0.6, size: 0.2 });
    this.fx.burst(at, spark, 14, { speed: r * 1.6, up: 6, gravity: -6, life: 0.5, size: 0.13 });
    const p = this.player, d = Math.hypot(p.pos.x - x, p.pos.z - z);
    if (!quiet) { sfx.blast?.(at); this.fx.shake += Math.max(0, 0.7 - d * 0.04); }
    const hits = [];
    if (dmg > 0) for (const e of this.enemies.near(at, r, from)) {
      const ex = e.pos.x - x, ez = e.pos.z - z, ed = Math.hypot(ex, ez) || 1;
      this.enemies.damage(e, dmg * (1 - 0.35 * Math.min(1, ed / r)), ex / ed, ez / ed, knock, by);
      hits.push(e);
    }
    if (hurt > 0 && Math.abs(p.pos.y - at.y + 0.6) < 3) this.enemies.strike(from ?? { pos: { x, z }, dmg: hurt }, p, d < r, d < r + 1.5, hurt);
    return hits;
  }

  // Bad (or good) ground. kind: see POOLS; hurts: 'hunter' | 'creatures' | 'both'
  pool({ x, z, r = 2.4, dur = 6, kind = 'poison', dps = null, hurts = 'hunter', by = null }) {
    const K = POOLS[kind] || POOLS.poison, mat = material(K.color, 0);
    const mesh = new THREE.Mesh(discGeometry(x, z, 0, r, 3), mat);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);
    // the oldest one dries up when there are too many
    if (this.pools.length >= 14) this.pools[0].t = Math.min(this.pools[0].t, 0.3);
    const p = { x, z, r, t: dur, dur, kind, K, dps: dps ?? K.dps, hurts, by: by ?? (kind === 'fire' ? 'fire' : 'pool'), mesh, mat, tick: 0 };
    this.pools.push(p);
    return p;
  }

  // the pool (of a kind, or any) under a point
  poolAt(p, kind = null) {
    for (const q of this.pools) if ((!kind || q.kind === kind) && Math.hypot(p.x - q.x, p.z - q.z) < q.r) return q;
    return null;
  }

  update(dt) {
    const { player, enemies, fx } = this;
    for (let i = this.warns.length - 1; i >= 0; i--) {
      const h = this.warns[i];
      if (!h.sure && h.owner && (h.owner.dying || h.owner.broken > 0)) h.done = true;
      if (!h.done) {
        h.t -= dt;
        if (h.follow && h.t > h.lock && Math.hypot(h.follow.pos.x - h.x, h.follow.pos.z - h.z) > 0.25) {
          h.x = h.follow.pos.x;
          h.z = h.follow.pos.z;
          this.shape(h);
        }
        const k = 1 - Math.max(0, h.t) / h.dur;
        h.fill.opacity = 0.1 + 0.4 * k * k;
        // the edge blinks faster as the moment comes
        h.edge.opacity = 0.55 + 0.45 * Math.sin(k * k * 40);
        if (h.t <= 0) { h.done = true; h.onLand?.(h); }
      }
      if (h.done) {
        this.drop(h.group);
        h.fill.dispose();
        h.edge.dispose();
        const at = this.warns.indexOf(h); // (onLand may have added new ones, or cleared them all)
        if (at >= 0) this.warns.splice(at, 1);
      }
    }
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const q = this.pools[i];
      q.t -= dt;
      q.mat.opacity = 0.42 * Math.min(1, q.t / 0.8, (q.dur - q.t) / 0.3) * (0.85 + 0.15 * Math.sin(q.t * 5));
      if (Math.random() < dt * 14) {
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * q.r, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d;
        fx.burst({ x, y: Math.max(groundAt(x, z), WATER) + 0.15, z }, Math.random() < 0.6 ? q.K.color : q.K.spark, 1, { speed: 0.4, up: q.kind === 'fire' ? 4 : 1.6, gravity: 0, life: 0.6, size: 0.12, spread: 0.2 });
      }
      if ((q.tick -= dt) <= 0 && q.t > 0) {
        q.tick = TICK;
        if (q.hurts !== 'creatures' && !player.dead && player.grounded && !player.roll && Math.hypot(player.pos.x - q.x, player.pos.z - q.z) < q.r) {
          if (q.dps > 0) player.bleed(q.dps * TICK, q.kind);
          if (q.K.slow < 1) player.slow(0.4, q.K.slow);
        }
        if (q.hurts !== 'hunter') for (const e of enemies.near(q, q.r)) {
          if (e.T.fly) continue;
          if (q.kind === 'ice') enemies.chill(e, 0.35, 1.2);
          else if (q.kind === 'fire' || q.kind === 'holy') enemies.ignite(e, q.dps * 0.35, 1);
          else enemies.bite(e, q.dps * TICK, q.by);
        }
      }
      if (q.t <= 0) {
        this.drop(q.mesh);
        q.mat.dispose();
        this.pools.splice(i, 1);
      }
    }
  }

  drop(obj) {
    this.scene.remove(obj);
    obj.traverse((o) => o.geometry?.dispose());
  }

  clear() {
    for (const h of this.warns) { this.drop(h.group); h.fill.dispose(); h.edge.dispose(); }
    for (const q of this.pools) { this.drop(q.mesh); q.mat.dispose(); }
    this.warns.length = this.pools.length = 0;
  }
}
