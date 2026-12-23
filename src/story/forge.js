// Radu's anvil: souls make the blade, the crossbow and the coat better for good (save.forge { blade, bow, coat }).
import * as THREE from 'three';
import { box, cyl, group, bake } from '../models.js';
import { WORLD_MAT, WORLD_GLOW } from '../structures.js';
import { glowSprite } from '../ps1.js';
import { groundAt } from '../world.js';
import { sfx, registerSfx, synth } from '../audio.js';
import { L } from '../i18n.js';

registerSfx({
  anvil(t, pos) { const o = synth.out(pos, 0.35); for (const [f, g] of [[1180, 0.22], [2790, 0.12], [4210, 0.06]]) synth.osc(o, t, 'triangle', f * synth.rnd(0.98, 1.02), f * 0.99, 0.5, g, 0.001); synth.noise(o, t, 'bandpass', 3200, 1800, 0.05, 0.3, 2, 0.001); },
});

const PRICE = [35, 80, 150, 260];
const WORK = [
  { id: 'blade', icon: '†', name: L('Lâmina', 'Blade'), desc: L('+12% de dano da espada', '+12% sword damage'), of: L('Aço dobrado com prata de sinos.', 'Steel folded with bell silver.') },
  { id: 'bow', icon: '➶', name: L('Besta', 'Crossbow'), desc: L('+20% de dano dos virotes e recarga 10% mais rápida', '+20% bolt damage and 10% faster reload'), of: L('Corda nova, trilho polido.', 'New string, polished rail.') },
  { id: 'coat', icon: '⛨', name: L('Casaco', 'Coat'), desc: L('-7% de dano recebido', '-7% damage taken'), of: L('Placas costuradas por dentro do couro.', 'Plates sewn inside the leather.') },
];

const el = (tag, id, parent, cls, html) => {
  const e = document.createElement(tag);
  if (id) e.id = id;
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  parent?.append(e);
  return e;
};

export class Forge {
  constructor(G) {
    this.G = G;
    G.campaign.statMods.push((st, save) => {
      const f = save.forge || {};
      st.swordMul *= 1.12 ** (f.blade || 0);
      st.boltDmg *= 1.2 ** (f.bow || 0);
      st.boltReload *= 0.9 ** (f.bow || 0);
      st.armor *= 0.93 ** (f.coat || 0);
    });
    this.el = el('div', 'forge', document.body, 'overlay hidden');
    el('h1', null, this.el, null, L('A Forja de Radu', "Radu's Forge"));
    this.purse = el('h2', null, this.el);
    this.box = el('div', 'frWares', this.el);
    this.cards = WORK.map((w, i) => {
      const b = el('button', null, this.box, 'ware');
      b.addEventListener('click', () => { this.pick(i); this.make(); });
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.pick(i); });
      return b;
    });
    this.say = el('p', null, this.el, 'shop-say', '&nbsp;');
    el('button', null, this.el, 'secondary', L('SAIR', 'LEAVE')).addEventListener('click', () => { this.shut = true; });
    el('p', null, this.el, 'lu-keys desk-only', L('1 a 3 ou ← → e Enter — Esc para sair', '1 to 3 or ← → and Enter — Esc to leave'));
    this.sel = 0;
  }

  // the furnace, the anvil and what is being made, around the smith at (x, z) who faces `ry`
  place(x, z, ry) {
    const { scene, world } = this.G, root = new THREE.Group(), g = group(root, '');
    root.position.set(x, groundAt(x, z), z);
    root.rotation.y = ry;
    const STONE = 0x6a6470, DARK = 0x4a4452, IRON = 0x2a2a34, WOOD = 0x5a3820;
    // furnace, behind him
    box(g, 2.4, 1.1, 1.5, STONE, -0.3, 0.5, -2.2);
    box(g, 2.6, 0.2, 1.7, DARK, -0.3, 1.1, -2.2);
    box(g, 0.3, 1.1, 1.5, DARK, -1.4, 1.7, -2.2);
    box(g, 0.3, 1.1, 1.5, DARK, 0.8, 1.7, -2.2);
    box(g, 2.5, 1.1, 0.3, STONE, -0.3, 1.7, -2.85);
    box(g, 2.6, 0.4, 1.7, STONE, -0.3, 2.4, -2.2);
    box(g, 1.3, 1.9, 1, DARK, -0.3, 3.4, -2.35);
    box(g, 1.5, 0.2, 1.2, STONE, -0.3, 4.35, -2.35);
    for (let i = 0; i < 9; i++) box(g, 0.34, 0.2, 0.34, [0xff5a10, 0xffa020, 0xc02808][i % 3], -1 + (i % 5) * 0.36, 1.27, -2.5 + (i % 3) * 0.36, { ry: i, glow: 2.2 });
    // anvil on its stump, a blade across it
    cyl(g, 0.36, 0.42, 0.6, 8, WOOD, -1.1, 0.28, 0.6);
    box(g, 0.34, 0.14, 0.3, IRON, -1.1, 0.65, 0.6);
    box(g, 0.24, 0.16, 0.2, IRON, -1.1, 0.8, 0.6);
    box(g, 0.8, 0.18, 0.3, 0x3c3c4a, -1.1, 0.96, 0.6);
    cyl(g, 0.02, 0.15, 0.36, 6, 0x3c3c4a, -1.68, 0.97, 0.6, { rz: Math.PI / 2 });
    box(g, 0.1, 0.03, 1, 0xff7030, -1.05, 1.07, 0.7, { ry: 1.2, glow: 1.8 });
    // quenching barrel and a rack of blades
    cyl(g, 0.42, 0.36, 0.9, 9, WOOD, 1.5, 0.42, -0.6);
    cyl(g, 0.44, 0.44, 0.06, 9, IRON, 1.5, 0.7, -0.6);
    cyl(g, 0.36, 0.36, 0.03, 9, 0x2a5a7a, 1.5, 0.85, -0.6);
    box(g, 0.12, 1.5, 0.12, WOOD, 1.7, 0.7, 0.9);
    box(g, 0.12, 1.5, 0.12, WOOD, 1.7, 0.7, 2.3);
    box(g, 0.14, 0.1, 1.6, WOOD, 1.7, 1.3, 1.6);
    for (let i = 0; i < 4; i++) { box(g, 0.03, 1, 0.09, 0xb8c4d4, 1.56, 0.72, 1.1 + i * 0.34, { rz: -0.12 }); box(g, 0.06, 0.05, 0.26, 0xc89030, 1.62, 1.22, 1.1 + i * 0.34, { rz: -0.12 }); }
    bake(root, WORLD_MAT, WORLD_GLOW, true, true);
    this.glow = glowSprite(0xff7020, 3.4, 0.7);
    this.glow.position.set(-0.3, 1.5, -1.7);
    root.add(this.glow);
    scene.add(root);
    const at = (lx, lz) => ({ x: x + lx * Math.cos(ry) + lz * Math.sin(ry), z: z - lx * Math.sin(ry) + lz * Math.cos(ry) });
    for (const [lx, lz, r] of [[-1, -2.2, 0.9], [0.4, -2.2, 0.9], [-1.1, 0.6, 0.5], [1.5, -0.6, 0.5], [1.7, 1.2, 0.35], [1.7, 2, 0.35]]) world.addObstacle({ ...at(lx, lz), r });
    this.fire = { ...at(-0.3, -1.7), y: root.position.y + 1.4 };
    this.anvil = { ...at(-0.8, 0.6), y: root.position.y + 1.1 };
  }

  // Radu hammers whenever nobody is waiting for him
  work(radu, dt) {
    const p = this.G.player.pos, d = Math.hypot(p.x - radu.pos.x, p.z - radu.pos.z), was = radu.work;
    if (d < 5 || d > 60 || radu.talking) { radu.work = null; return; }
    radu.work = ((was ?? 0) + dt / 1.25) % 1;
    if (was != null && was < 0.7 && radu.work >= 0.7) {
      if (d < 34) sfx.anvil(this.anvil);
      this.G.fx.burst(this.anvil, 0xffc060, 7, { speed: 3.5, up: 2.5, gravity: -9, life: 0.35, size: 0.07 });
    }
  }

  frame(time) {
    this.glow.scale.setScalar(3.2 + Math.sin(time * 9) * 0.25 + Math.sin(time * 23) * 0.15);
    const p = this.G.player.pos, f = this.fire;
    if (Math.hypot(p.x - f.x, p.z - f.z) < 40 && Math.random() < 0.12) this.G.fx.burst(f, Math.random() < 0.5 ? 0xffa030 : 0xff5a10, 1, { speed: 0.5, up: 2.4, gravity: -1, life: 1.2, size: 0.09, spread: 0.6 });
  }

  open() {
    this.shut = false;
    this.el.classList.remove('hidden');
    this.talk(L('Fale logo, o ferro esfria.', 'Be quick, the iron is cooling.'));
    this.fill();
  }

  close() { this.el.classList.add('hidden'); }

  talk(text, bad) { this.say.textContent = text; this.say.classList.toggle('bad', !!bad); }

  fill() {
    const f = (this.G.save.forge ??= {}), have = this.G.save.purse || 0;
    this.purse.textContent = `✦ ${have} ${L('almas', 'souls')}`;
    WORK.forEach((w, i) => {
      const n = f[w.id] || 0, price = PRICE[n];
      this.cards[i].innerHTML = `<span class="pk-n">${i + 1}</span><span class="pk-i">${w.icon}</span><b>${w.name}</b><span class="pk-r">${'◆'.repeat(n)}${'◇'.repeat(PRICE.length - n)}</span>` +
        `<span class="wr-p">${price ? `✦ ${price}` : L('no limite', 'at its best')}</span><span class="pk-d">${w.desc}</span>`;
      this.cards[i].classList.toggle('off', !price || price > have);
    });
    this.pick(this.sel);
  }

  pick(i) {
    this.sel = (i + WORK.length) % WORK.length;
    this.cards.forEach((c, j) => c.classList.toggle('sel', j === this.sel));
  }

  make() {
    const { campaign, save } = this.G, w = WORK[this.sel], f = save.forge, price = PRICE[f[w.id] || 0];
    if (!price) { sfx.deny(); return this.talk(L('Melhor que isso, só o ferreiro do diabo.', "Better than this, only the devil's own smith."), true); }
    if ((save.purse || 0) < price) { sfx.deny(); return this.talk(L('Almas insuficientes. O fogo não acende de graça.', 'Not enough souls. Fire does not burn for free.'), true); }
    save.purse -= price;
    f[w.id] = (f[w.id] || 0) + 1;
    campaign.refreshStats();
    campaign.checkpoint(false); // paid and forged: a fall must not take one and leave the other
    sfx.clang();
    sfx.charged();
    this.talk(w.of);
    this.fill();
  }

  handle(input) {
    if (this.shut) return false;
    const hit = (...k) => k.some((c) => input.hit(c));
    if (hit('ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW')) this.pick(this.sel - 1);
    if (hit('ArrowRight', 'ArrowDown', 'KeyD', 'KeyS')) this.pick(this.sel + 1);
    for (let i = 0; i < WORK.length; i++) if (hit(`Digit${i + 1}`, `Numpad${i + 1}`)) { this.pick(i); this.make(); }
    if (hit('Enter', 'Space')) this.make();
    return !hit('Escape', 'KeyC', 'Tab', 'KeyE', 'Mouse2');
  }
}
