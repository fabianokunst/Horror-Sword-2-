// The physical objectives of the campaign (campaign.js decides when each kind matters and what follows): bonfires to
// light, profaned tombs to break, black candles to snuff, blood altars to purify. They stand in the valley from the
// first night — dormant before their chapter, changed for good after it — so the hunt leaves its marks on the place.
// How each kind is dealt with (mode):
//   use    press E next to it and stay close for a moment (bonfires, candles)
//   smash  break it with the blade; the dead answer every blow (tombs)
//   hold   stay inside the circle until it is purified while the valley fights back (altars)
import * as THREE from 'three';
import { Site, WORLD_MAT, WORLD_GLOW } from './structures.js';
import { box, cyl, group } from './models.js';
import { heightAt } from './world.js';
import { glowSprite } from './ps1.js';
import { groundRing } from './hazards.js';
import { PACKS } from './spawner.js';
import { sfx } from './audio.js';
import { L } from './i18n.js';

const IRON = 0x1c1a22, WOOD = 0x5a3820, STONE = 0x7a7484, DARK = 0x3a3444;

// Each builder draws in s.g what is always there, and in the groups `on` (while it is active) and `off` (once done)
const KINDS = {
  bonfire: {
    mode: 'use', glyph: '♨', time: 1.8, pad: 1.9, r: 0.9,
    at: [[-28, 98], [4, 84], [27, 118]],
    verb: L('Acender a fogueira', 'Light the bonfire'), doing: L('Acendendo a fogueira', 'Lighting the bonfire'),
    light: { y: 1.8, on: 0, off: 4.2, color: 0xff8030 },
    build(s, on, off) {
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; box(s.g, 0.42, 0.32, 0.36, i % 2 ? STONE : DARK, Math.sin(a) * 1.05, 0.12, Math.cos(a) * 1.05, { ry: a + i }); }
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; cyl(s.g, 0.09, 0.11, 1.5, 5, i % 2 ? WOOD : 0x3a2414, Math.sin(a) * 0.32, 0.55, Math.cos(a) * 0.32, { rx: Math.cos(a) * -0.5, rz: Math.sin(a) * 0.5 }); }
      for (const [r, h, c, y, g] of [[0.62, 1.5, 0xff5a10, 1.1, 2.4], [0.42, 1.9, 0xff9020, 1.35, 2.6], [0.24, 1.5, 0xffe060, 1.15, 3]]) cyl(off, 0, r, h, 5, c, 0, y, 0, { glow: g, ry: r * 9 });
    },
  },
  tomb: {
    mode: 'smash', glyph: '☗', hp: 5, pad: 1.1, r: 0.8,
    at: [[-84, 97], [-91, 81], [-108, 100]],
    light: { y: 1.4, on: 2.6, off: 0, color: 0x80ff50 },
    build(s, on, off, stand) {
      box(s.g, 1.7, 0.3, 2.4, 0x4a3a28, 0, 0.02, 0.5);
      box(s.g, 1.5, 0.35, 0.7, STONE, 0, 0.15, -0.7);
      box(stand, 1.2, 1.7, 0.34, 0x5a5468, 0, 1.1, -0.7, { rz: 0.07 });
      cyl(stand, 0.6, 0.6, 0.34, 9, 0x5a5468, 0.06, 1.95, -0.7, { rx: Math.PI / 2 });
      for (const [x, y, w, h, r] of [[0.1, 1.55, 0.08, 0.9, 0.4], [-0.14, 1.1, 0.07, 0.7, -0.5], [0.16, 0.75, 0.06, 0.5, 0.2]]) box(on, w, h, 0.04, 0x90ff50, x, y, -0.51, { rz: r, glow: 2.6 });
      box(on, 0.16, 0.12, 0.05, 0xb0ff70, -0.2, 1.85, -0.5, { glow: 3 });
      box(on, 0.16, 0.12, 0.05, 0xb0ff70, 0.24, 1.87, -0.5, { glow: 3 });
      box(off, 0.7, 0.4, 0.34, 0x5a5468, -0.3, 0.45, -0.7, { rz: 0.4 });
      box(off, 0.6, 0.3, 0.5, 0x4a4458, 0.7, 0.2, 0.2, { ry: 0.8 });
      box(off, 0.4, 0.25, 0.4, 0x5a5468, -0.6, 0.2, 0.7, { ry: 0.3 });
    },
  },
  candle: {
    mode: 'use', glyph: '♠', time: 1.2, pad: 1.2, r: 0.5,
    at: [[-88, -95], [-108, -80], [-116, -111]],
    verb: L('Apagar a vela negra', 'Snuff the black candle'), doing: L('Apagando a vela', 'Snuffing the candle'),
    light: { y: 2.4, on: 3, off: 0, color: 0xb050ff },
    build(s, on) {
      cyl(s.g, 0.42, 0.55, 0.18, 6, IRON, 0, 0.09, 0);
      cyl(s.g, 0.06, 0.09, 1.5, 5, IRON, 0, 0.85, 0);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; box(s.g, 0.05, 0.3, 0.32, IRON, Math.sin(a) * 0.16, 1.45, Math.cos(a) * 0.16, { ry: a, rx: 0.6 }); }
      cyl(s.g, 0.26, 0.18, 0.1, 7, IRON, 0, 1.62, 0);
      cyl(s.g, 0.13, 0.16, 0.6, 7, 0x120c18, 0, 1.95, 0);
      cyl(on, 0, 0.1, 0.42, 5, 0xc070ff, 0, 2.46, 0, { glow: 3 });
      cyl(on, 0, 0.05, 0.28, 5, 0xffe0ff, 0, 2.4, 0, { glow: 3.4 });
    },
  },
  altar: {
    mode: 'hold', glyph: '✠', time: 15, pad: 2.2, r: 1.1, circle: 5.5,
    at: [[-31, -31], [-9, 21], [106, 2]],
    doing: L('Purificando o altar', 'Purifying the altar'),
    light: { y: 2, on: 3.4, off: 2.4, color: 0xff1030, offColor: 0xffe8a0 },
    build(s, on, off) {
      cyl(s.g, 1.5, 1.7, 0.25, 8, DARK, 0, 0.1, 0);
      box(s.g, 1.5, 0.85, 0.9, STONE, 0, 0.62, 0);
      box(s.g, 1.8, 0.16, 1.15, DARK, 0, 1.1, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(s.g, 0, 0.13, 1.5, 4, IRON, sx * 1.05, 0.8, sz * 0.85, { rx: sz * 0.18, rz: -sx * 0.18 });
      cyl(s.g, 0.42, 0.26, 0.2, 8, 0x8a6a2a, 0, 1.28, 0);
      cyl(on, 0.36, 0.36, 0.05, 8, 0xe01028, 0, 1.39, 0, { glow: 2 });
      box(on, 0.12, 0.7, 0.03, 0xe01028, 0.3, 0.75, 0.47, { glow: 1.6 });
      box(on, 0.08, 0.5, 0.03, 0xe01028, -0.25, 0.85, 0.47, { glow: 1.6 });
      cyl(off, 0.34, 0.34, 0.05, 8, 0xfff0b0, 0, 1.39, 0, { glow: 2.4 });
      box(off, 0.1, 0.7, 0.1, 0xffe8a0, 0, 1.85, 0, { glow: 2 });
      box(off, 0.44, 0.1, 0.1, 0xffe8a0, 0, 1.98, 0, { glow: 2 });
    },
  },
};
export const siteKind = (k) => KINDS[k];

const _v = new THREE.Vector3();

export class Quests {
  constructor({ scene, world, player, enemies, fx, hud, hazards }) {
    Object.assign(this, { scene, world, player, enemies, fx, hud, hazards });
    this.onDone = null; // campaign.js: (site) one more dealt with
    this.locked = null; // campaign.js: () => why nothing can be used right now, or null
    this.sites = [];
    this.kind = null; // the kind the current step asks for
    this.shown = false; // the progress line on the HUD
    for (const [kind, K] of Object.entries(KINDS)) K.at.forEach(([x, z], i) => this.place(kind, K, x, z, i));
  }

  place(kind, K, x, z, i) {
    const at = this.world.openSpot(x, z, K.pad) || { x, z }, y = heightAt(at.x, at.z);
    const b = new Site(at.x, y, at.z, K.mode === 'smash' ? Math.PI / 2 : i * 1.7);
    const on = group(b.root, 'on'), off = group(b.root, 'off'), stand = group(b.root, 'stand');
    K.build(b, on, off, stand);
    b.finish(WORLD_MAT, WORLD_GLOW);
    this.scene.add(b.root);
    const light = { x: at.x, y: y + K.light.y, z: at.z, color: new THREE.Color(K.light.color), power: 0, phase: Math.random() * 10 };
    this.world.lights.push(light);
    const glow = glowSprite(K.light.color, 3.2, 0.6);
    glow.position.set(0, K.light.y, 0);
    b.root.add(glow);
    const obstacle = { x: at.x, z: at.z, r: K.r };
    this.world.addObstacle(obstacle);
    const s = { kind, K, id: kind + i, x: at.x, y, z: at.z, state: '', root: b.root, on, off, stand, light, glow, obstacle, t: 0, hp: 0, busy: false, called: 0, cd: 0, ring: null };
    this.sites.push(s);
    this.set(s, 'idle');
  }

  set(s, state) {
    const { K } = s;
    s.state = state;
    s.t = s.called = s.cd = 0;
    s.busy = false;
    s.hp = (K.hp || 0) * (this.enemies.mods.hp || 1);
    s.on.visible = state === 'active' || (state === 'idle' && s.kind === 'candle');
    s.off.visible = state === 'done';
    s.stand.visible = state !== 'done';
    s.light.power = state === 'active' ? K.light.on : state === 'done' ? K.light.off : 0;
    s.light.color.set(state === 'done' && K.light.offColor ? K.light.offColor : K.light.color);
    s.glow.visible = s.light.power > 0;
    if (s.ring) { this.scene.remove(s.ring); s.ring.geometry.dispose(); s.ring.material.dispose(); s.ring = null; }
  }

  // The state of every site for the current step: `kind` is asked for now (done: the ids already dealt with),
  // `before` are the kinds of finished steps, the rest still sleep.
  load(kind, done = [], before = []) {
    this.kind = kind;
    for (const s of this.sites) this.set(s, before.includes(s.kind) ? 'done' : s.kind !== kind ? 'idle' : done.includes(s.id) ? 'done' : 'active');
    this.line(null);
  }

  get left() { return this.sites.filter((s) => s.kind === this.kind && s.state === 'active'); }
  get total() { return this.sites.filter((s) => s.kind === this.kind).length; }

  // the one to go for next
  nearest(p = this.player.pos) {
    let best = null, bd = Infinity;
    for (const s of this.sites) {
      if (s.kind !== this.kind || s.state !== 'active') continue;
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  finish(s) {
    this.set(s, 'done');
    const at = _v.set(s.x, s.y + 1.2, s.z);
    if (s.kind === 'bonfire') {
      sfx.art('brasa');
      this.fx.burst(at, 0xff8020, 40, { speed: 4, up: 8, gravity: -3, life: 1, size: 0.2 });
      this.fx.ring(at.setY(s.y), 0xff8020, 7, 0.6);
    } else if (s.kind === 'candle') {
      sfx.blink({ x: s.x, z: s.z });
      this.fx.burst(at.setY(s.y + 2.4), 0x30203a, 24, { speed: 1, up: 3, gravity: 1, life: 1.6, size: 0.25 });
    } else if (s.kind === 'tomb') {
      sfx.smash();
      this.fx.shake += 0.5;
      this.fx.burst(at, 0x90ff50, 50, { speed: 7, up: 8, life: 1, size: 0.18 });
      this.fx.burst(at, 0x5a5468, 26, { speed: 6, up: 6, life: 0.9, size: 0.26 });
    } else {
      sfx.art('aurora');
      this.fx.ring(at.setY(s.y), 0xffe080, 12, 0.8);
      this.fx.burst(at.setY(s.y + 1.4), 0xffe8a0, 50, { speed: 5, up: 9, gravity: -2, life: 1.2, size: 0.18 });
      this.hazards.blast({ x: s.x, z: s.z, r: 12, dmg: 6 * this.enemies.mods.hp, color: 0xffe080, spark: 0xffffff, by: 'art', quiet: true });
      this.player.heal(this.player.maxHp * 0.3);
    }
    this.line(null);
    this.onDone?.(s);
  }

  // what E does here (interact.js)
  near(p) {
    for (const s of this.sites) {
      if (s.state !== 'active' || s.K.mode !== 'use' || s.busy) continue;
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d >= 2.9) continue;
      const why = this.locked?.();
      return why ? { d, text: why, off: true } : { d, text: s.K.verb, use: () => { s.busy = true; sfx.select(); } };
    }
    return null;
  }

  // the blade passes: how many were struck (extras.js swing)
  swing(player, def) {
    let n = 0;
    const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
    for (const s of this.sites) {
      if (s.state !== 'active' || s.K.mode !== 'smash') continue;
      const dx = s.x - player.pos.x, dz = s.z - player.pos.z, d = Math.hypot(dx, dz) || 0.001;
      if (d > def.range + 1 || (d > 1.4 && (dx * fx + dz * fz) / d < def.arc)) continue;
      n++;
      s.hp -= def.dmg;
      this.fx.burst(_v.set(s.x, s.y + 1.2, s.z), 0x90ff50, 12, { speed: 5, up: 4, life: 0.5 });
      this.fx.burst(_v, 0x6a6478, 8, { speed: 5, up: 4, life: 0.5, size: 0.18 });
      if (s.hp <= 0) { this.finish(s); continue; }
      // the dead defend it: one rises for every blow, a few at most
      if (s.cd <= 0 && s.called < 4) {
        s.cd = 0.9;
        s.called++;
        const p = this.world.openSpot(s.x + (Math.random() - 0.5) * 7, s.z + (Math.random() - 0.5) * 7, 0.6, 5);
        if (p) this.enemies.spawn('ghoul', p.x, p.z, 0, 0.5, { arrive: 'grave', elite: false });
      }
    }
    return n;
  }

  // the line on the HUD while something is being done: a bar with its progress
  line(s) {
    if (!s) { if (this.shown) { this.hud.untrack('site'); this.shown = false; } return; }
    this.shown = true;
    this.hud.track('site', { icon: s.K.glyph, text: s.K.doing, color: s.kind === 'altar' ? '#ff8090' : '#ffc070', progress: s.t });
  }

  update(dt, { time }) {
    const p = this.player.pos;
    let doing = null;
    for (const s of this.sites) {
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d > 90) continue;
      if (s.cd > 0) s.cd -= dt;
      this.look(s, d, time);
      if (s.state === 'done' && s.kind === 'bonfire') this.warmth(s, d, dt);
      if (s.state !== 'active' || this.player.dead) continue;
      if (s.K.mode === 'use') {
        if (s.busy && d > 4) s.busy = false;
        s.t = Math.max(0, s.t + (s.busy ? dt / s.K.time : -dt));
        if (s.busy && Math.random() < 0.5) this.fx.burst(_v.set(s.x, s.y + s.K.light.y * 0.6, s.z), s.K.light.color, 1, { speed: 1.5, up: 3, life: 0.4, size: 0.1 });
      } else if (s.K.mode === 'hold') this.hold(s, d, dt);
      if (s.t >= 1) { this.finish(s); continue; }
      if (s.t > 0) doing = s;
    }
    this.line(doing);
  }

  // a lit bonfire is a haven: it mends the hunter little by little and burns the creatures that come too close
  warmth(s, d, dt) {
    if (d < 6 && !this.player.dead) this.player.heal(dt * 2.5);
    if ((s.t += dt) < 0.5) return;
    s.t = 0;
    for (const e of this.enemies.near(s, 2.6)) if (!e.T.fly) this.enemies.ignite(e, 1.2, 1.5);
  }

  // Purifying an altar: the circle fills while the hunter stands in it and empties outside; the valley sends a
  // pack as it starts and another halfway, and blood bursts from the ground under the hunter's feet.
  hold(s, d, dt) {
    const { circle, time } = s.K, inside = d < circle;
    if (!inside) { s.t = Math.max(0, s.t - dt / (time * 1.6)); return; }
    s.t += dt / time;
    const half = Math.floor(s.t * 2) + 1;
    if (s.called < half) {
      s.called = half;
      const en = this.enemies, pool = en.spawner.pool || [];
      const list = PACKS.filter((k) => k.of.every((t) => pool.includes(t)));
      en.spawner.send(list[Math.floor(Math.random() * list.length)] || PACKS[0], s.x, s.z, 8);
    }
    if (s.cd <= 0) {
      s.cd = 2.8;
      const { x, z } = this.player.pos, hurt = 14 * this.enemies.mods.dmg;
      this.hazards.warn({ x, z, r: 2.1, t: 1.05, color: 0xe01028, onLand: () => this.hazards.blast({ x, z, r: 2.1, hurt, color: 0xc00820, spark: 0xff4060 }) });
    }
  }

  // flames, sparks and the circle on the ground
  look(s, d, time) {
    const { K } = s, lit = s.light.power > 0;
    if (lit) {
      const f = 1 + Math.sin(time * 11 + s.x) * 0.12 + Math.sin(time * 17.3 + s.z) * 0.08;
      s.glow.scale.setScalar(3.2 * f);
      const flame = s.kind === 'bonfire' ? s.off : s.kind === 'candle' ? s.on : null;
      if (flame) { flame.scale.set(1, f, 1); flame.rotation.y = time * 2; }
      if (d < 45 && Math.random() < 0.18) this.fx.burst(_v.set(s.x, s.y + K.light.y * 0.8, s.z), s.light.color.getHex(), 1, { speed: 0.7, up: 3, gravity: 0.5, life: 0.9, size: 0.1, spread: 0.5 });
    }
    if (!K.circle || s.state !== 'active') return;
    if (!s.ring) {
      s.ring = new THREE.Mesh(groundRing(s.x, s.z, K.circle - 0.22, K.circle), new THREE.MeshBasicMaterial({ color: 0xff2040, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.ring.position.set(s.x, 0, s.z);
      this.scene.add(s.ring);
    }
    s.ring.material.opacity = 0.45 + 0.25 * Math.sin(time * 4);
    s.ring.material.color.setRGB(1, 0.12 + s.t * 0.75, 0.22 + s.t * 0.3);
  }

  // what the maps show
  marks() {
    return this.sites.filter((s) => s.kind === this.kind && s.state === 'active').map((s) => ({ x: s.x, z: s.z, glyph: s.K.glyph, color: '#9a1030' }));
  }
}
