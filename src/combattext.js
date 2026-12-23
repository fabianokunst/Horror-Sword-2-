// What a fight needs written over it, on one canvas above the picture: damage numbers, short words (a broken poise, a
// blocked blow, a name for a lucky hit) and the plates of the elites — name of their power, health and poise — plus a
// small health bar over any creature wounded a moment ago. The numbers can be switched off in the settings.
import * as THREE from 'three';
import { L } from './i18n.js';

// creature names, also used by the contracts and the encounters; kinds of src/bestiary/ bring theirs in T.title
const NAMES = {
  ghoul: L('Carniçal', 'Ghoul'), vampire: L('Vampiro', 'Vampire'), bat: L('Morcego', 'Bat'), bride: L('Noiva', 'Bride'),
  witch: L('Bruxa', 'Witch'), wolf: L('Lobisomem', 'Werewolf'), dracula: L('Conde Drácula', 'Count Dracula'),
};
export const creatureName = (type, T) => T?.title ?? NAMES[type] ?? type;

// numbers by kind of blow: [color, size]
const BLOW = {
  sword: ['#fff0d0', 20], finisher: ['#ffd860', 26], thrust: ['#ffe8a0', 22], plunge: ['#ffd860', 26], heavy: ['#ffb030', 32],
  bolt: ['#b0f0ff', 20], art: ['#e0c0ff', 28], throw: ['#c0ffb0', 24], blast: ['#ffb060', 24], zap: ['#d0c0ff', 18],
};
const NEAR = 30; // metres at which plates and bars show
const WOUND = 2.5; // seconds a wounded creature keeps its bar
const hex = (c) => (typeof c === 'string' ? c : '#' + c.toString(16).padStart(6, '0'));
const _v = new THREE.Vector3();

export class CombatText {
  constructor() {
    this.cv = document.createElement('canvas');
    this.cv.id = 'combattext';
    document.getElementById('hud')?.prepend(this.cv);
    this.c = this.cv.getContext('2d');
    this.items = [];
    this.numbers = true; // settings
    this.dirty = false;
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  resize() {
    this.w = this.cv.width = innerWidth;
    this.h = this.cv.height = innerHeight;
    // text grows with the short side of the screen, like the rest of the HUD
    this.u = Math.max(0.75, Math.min(1.9, Math.min(this.w, this.h) / 620));
  }

  clear() { this.items.length = 0; }

  // the height a text starts from: over the creature's head
  top(e) { return e.pos.y + (e.T.fly ? (e.T.center ?? 1) + 0.7 : 2.05 * e.m.root.scale.y); }

  // damage dealt to a creature; quick hits on the same one add up in a single number
  hit(e, dmg, by, strong) {
    e.woundT = WOUND;
    if (!this.numbers || !(dmg > 0)) return;
    const n = Math.max(1, Math.round(dmg * 10)), [color, size] = BLOW[by] || BLOW.sword, last = e.dmgText;
    if (last && last.t < 0.12 && last.by === by && this.items.includes(last)) {
      last.n += n;
      last.text = `${last.n}`;
      return;
    }
    e.dmgText = this.push(e.pos.x, this.top(e) - 0.35, e.pos.z, strong ? `${n}!` : `${n}`, strong ? '#ff9040' : color, strong ? size + 5 : size, 0.75, by, n);
  }

  // a word over a creature (or anything with pos)
  word(e, text, color = 0xffffff, size = 20) { this.push(e.pos.x, e.m ? this.top(e) + 0.25 : e.pos.y + 1.6, e.pos.z, text, hex(color), size, 1.2); }

  push(x, y, z, text, color, size, life, by = '', n = 0) {
    if (this.items.length > 40) this.items.shift();
    const it = { x: x + (Math.random() - 0.5) * 0.7, y, z: z + (Math.random() - 0.5) * 0.7, dx: (Math.random() - 0.5) * 26, text, color, size, life, t: 0, by, n };
    this.items.push(it);
    return it;
  }

  // world → screen; null when behind the camera
  at(x, y, z) {
    _v.set(x, y, z).applyMatrix4(this.viewM);
    if (_v.z > -0.3) return null;
    _v.applyMatrix4(this.projM);
    return [((_v.x + 1) / 2) * this.w, ((1 - _v.y) / 2) * this.h];
  }

  // called after the camera has moved; show: false clears the canvas (menus)
  update(dt, camera, player, enemies, show) {
    const c = this.c;
    if (this.dirty) { c.clearRect(0, 0, this.w, this.h); this.dirty = false; }
    if (!show) return;
    camera.updateMatrixWorld();
    this.viewM = camera.matrixWorldInverse;
    this.projM = camera.projectionMatrix;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    for (const e of enemies.list) {
      if (e.woundT > 0) e.woundT -= dt;
      if (e.dying || e.rise > 0 || e.T.boss) continue;
      const plate = e.elite && !e.name, hurt = e.woundT > 0 && e.hp < e.maxHp;
      if (!plate && !hurt) continue;
      const d = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z);
      if (d > NEAR || (plate && !hurt && e.hidden)) continue;
      const p = this.at(e.pos.x, this.top(e), e.pos.z);
      if (p) this.plate(e, p[0], p[1], plate, Math.min(1, (NEAR - d) / 6));
    }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.t += dt;
      const k = it.t / it.life;
      if (k >= 1) { this.items.splice(i, 1); continue; }
      const p = this.at(it.x, it.y, it.z);
      if (!p) continue;
      const pop = it.t < 0.09 ? 1.5 - (it.t / 0.09) * 0.5 : 1, up = (1 - (1 - k) ** 2) * 46 * this.u;
      this.text(it.text, p[0] + it.dx * k * this.u, p[1] - up, it.color, it.size * pop, 1 - k ** 3);
    }
  }

  text(str, x, y, color, size, alpha = 1, font = 'VT323, monospace') {
    const c = this.c;
    c.globalAlpha = alpha;
    c.font = `${Math.round(size * this.u)}px ${font}`;
    c.lineWidth = Math.max(2, 3 * this.u);
    c.strokeStyle = '#100408';
    c.strokeText(str, x, y);
    c.fillStyle = color;
    c.fillText(str, x, y);
    c.globalAlpha = 1;
    this.dirty = true;
  }

  plate(e, x, y, named, alpha) {
    const c = this.c, u = this.u, w = (named ? 58 : 38) * u, h = Math.max(3, 4 * u);
    c.globalAlpha = alpha;
    c.fillStyle = '#100408';
    c.fillRect(x - w / 2 - 1.5 * u, y - 1.5 * u, w + 3 * u, h + (e.poiseMax ? 3.5 * u : 0) + 3 * u);
    c.fillStyle = named ? hex(e.affix.color) : '#e0304a';
    c.fillRect(x - w / 2, y, w * Math.max(0, e.hp / e.maxHp), h);
    if (e.poiseMax) {
      c.fillStyle = e.broken > 0 ? '#ffffff' : '#f0d080';
      c.fillRect(x - w / 2, y + h + u, w * (e.broken > 0 ? 1 : Math.min(1, e.poise / e.poiseMax)), 2 * u);
    }
    c.globalAlpha = 1;
    this.dirty = true;
    if (named) this.text(`${creatureName(e.type, e.T)} ${e.affix.name}`, x, y - 10 * u, hex(e.affix.color), 17, alpha);
  }
}
