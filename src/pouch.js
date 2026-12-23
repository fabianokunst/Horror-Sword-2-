// What the hunter throws (G, or LANÇAR on phones; H or a tap on the label changes what is in hand):
//   stone     always at hand: little harm, but it stuns for a beat and its noise draws those who hunt by ear
//   firepot   bursts and leaves the ground burning, for anyone who stands in it
//   salt      a circle of consecrated ground: creatures flinch and burn inside it
// The pouch is apart from the eight slots of the inventory, and is saved with it.
import * as THREE from 'three';
import './pouch.css';
import { groundAt, WATER } from './world.js';
import { ITEMS, itemModel } from './items.js';
import { sfx, registerSfx, synth } from './audio.js';
import { L } from './i18n.js';

const ORDER = ['stone', 'firepot', 'salt'];
const GLYPH = { stone: '●', firepot: '♨', salt: '✛' };
const MAX = 5;
const G_FALL = 20; // how fast what is thrown falls

registerSfx({
  toss(t) { synth.noise(synth.out(null, 0.05), t, 'bandpass', 500, 1500, 0.2, 0.3, 1.2, 0.04); },
  pebble(t, pos) { const o = synth.out(pos, 0.3); for (let i = 0; i < 3; i++) synth.osc(o, t + i * 0.09, 'triangle', 900 - i * 160, 420, 0.05, 0.4 - i * 0.1, 0.001); synth.noise(o, t, 'bandpass', 2400, 900, 0.06, 0.4, 2, 0.001); },
});

export class Pouch {
  constructor(G) {
    this.G = G;
    this.n = { firepot: 0, salt: 0 };
    this.hand = 'stone';
    this.air = [];
    this.cool = 0;
    G.inv.pouch = this;
    G.inv.toss = (aim, target) => this.toss(aim, target);
    this.label = document.createElement('div');
    this.label.id = 'pouch';
    this.label.addEventListener('click', () => { if (G.input.touch) this.next(); });
    document.getElementById('stats').after(this.label);
    this.draw();
  }

  save() { return { ...this.n, hand: this.hand }; }
  load(s) {
    for (const k in this.n) this.n[k] = Math.min(MAX, Math.max(0, Math.round(+s?.[k] || 0)));
    this.hand = ORDER.includes(s?.hand) ? s.hand : 'stone';
    if (!this.has(this.hand)) this.hand = 'stone';
    this.draw();
  }

  start() {
    for (const a of this.air) this.G.scene.remove(a.mesh);
    this.air.length = 0;
  }

  has(id) { return id === 'stone' || this.n[id] > 0; }

  // true if there was room for one more
  add(id) {
    if (this.n[id] >= MAX) return false;
    this.n[id]++;
    if (this.hand === 'stone') this.hand = id;
    this.draw();
    return true;
  }

  next() {
    const i = ORDER.indexOf(this.hand);
    for (let k = 1; k <= ORDER.length; k++) { const id = ORDER[(i + k) % ORDER.length]; if (this.has(id)) { this.hand = id; break; } }
    sfx.cursor();
    this.draw();
  }

  draw() {
    const n = this.n[this.hand], touch = this.G.input.touch;
    this.label.innerHTML = `${touch ? '' : '<b>G</b> '}${GLYPH[this.hand]} ${ITEMS[this.hand].name}${n ? ` ×${n}` : ''}${this.n.firepot + this.n.salt && !touch ? ' <i>H ⇄</i>' : ''}`;
    this.label.classList.toggle('strong', this.hand !== 'stone');
    this.touch = touch;
  }

  // aim: the direction; target: the creature it is meant for, if any
  toss(aim, target) {
    const { G, hand } = this, p = G.player;
    if (this.cool > 0 || p.busy || p.swimming) return false;
    this.cool = hand === 'stone' ? 0.7 : 0.9;
    const from = p.pos.clone().setY(p.pos.y + 1.6), to = new THREE.Vector3();
    if (target) to.copy(target.pos).setY(target.pos.y + (hand === 'stone' ? 1.1 * (target.T.scale || 1) : 0.2));
    else to.set(p.pos.x + Math.sin(aim) * 10, 0, p.pos.z + Math.cos(aim) * 10).setY(Math.max(groundAt(to.x, to.z), WATER));
    const t = Math.min(1, Math.max(0.3, from.distanceTo(to) / (hand === 'stone' ? 24 : 16)));
    const vel = to.sub(from).divideScalar(t);
    vel.y += (G_FALL * t) / 2;
    const mesh = itemModel(hand);
    mesh.position.copy(from);
    G.scene.add(mesh);
    this.air.push({ id: hand, mesh, vel, t: 3 });
    p.facing = aim;
    p.anim.shoot();
    sfx.toss();
    if (hand !== 'stone' && --this.n[hand] <= 0) this.hand = ORDER.find((id) => id !== 'stone' && this.has(id)) || 'stone';
    this.draw();
    return true;
  }

  land(a, hit) {
    const { G } = this, { x, z } = a.mesh.position, mul = G.player.stats.swordMul;
    G.scene.remove(a.mesh);
    if (a.id === 'stone') {
      sfx.pebble(a.mesh.position);
      G.fx.burst(a.mesh.position.clone(), 0xa8a090, 8, { speed: 3, up: 2, life: 0.35, size: 0.09 });
      G.noise?.(x, z, 26);
      if (hit) { G.enemies.damage(hit, 0.3 * mul, a.vel.x / 24, a.vel.z / 24, 2, 'stone'); G.enemies.daze(hit, 0.5); }
    } else if (a.id === 'firepot') {
      G.hazards.blast({ x, z, r: 3.2, dmg: 2.4 * mul, color: 0xff7020, spark: 0xffd040, by: 'fire' });
      G.hazards.pool({ x, z, r: 2.8, dur: 5, kind: 'fire', dps: 6, hurts: 'both' });
      G.noise?.(x, z, 34);
    } else {
      const at = { x, z };
      sfx.bless();
      G.fx.ring(a.mesh.position, 0xffe8a0, 3.6, 0.5);
      for (const e of G.enemies.near(at, 3.6)) G.enemies.daze(e, 1.4);
      G.hazards.pool({ x, z, r: 3.6, dur: 9, kind: 'holy', dps: 10, hurts: 'creatures' });
    }
  }

  update(dt) {
    const { G } = this;
    this.cool = Math.max(0, this.cool - dt);
    if (G.input.hit('KeyH')) this.next();
    if (this.touch !== G.input.touch) this.draw();
    for (let i = this.air.length - 1; i >= 0; i--) {
      const a = this.air[i], p = a.mesh.position;
      a.vel.y -= G_FALL * dt;
      p.addScaledVector(a.vel, dt);
      a.mesh.rotation.x += dt * 9;
      a.mesh.rotation.z += dt * 6;
      let hit = null;
      for (const e of G.enemies.list) {
        if (e.dying) continue;
        const top = e.pos.y + (e.T.center ? e.T.center * 2 : 2.1 * (e.T.scale || 1));
        if (p.y < top && p.y > e.pos.y - 0.4 && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < e.T.radius + 0.35) { hit = e; break; }
      }
      if (hit || p.y <= Math.max(groundAt(p.x, p.z), WATER) + 0.1 || (a.t -= dt) <= 0) {
        this.air.splice(i, 1);
        this.land(a, hit);
      }
    }
  }
}
