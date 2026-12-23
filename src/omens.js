// No two nights alike: when the second night falls, and every one after it, the hunter draws one of three cards. Each
// omen makes the night harder in its own way and pays for it in its own way, until dawn. The blood moon and the final
// duel have no need of omens.
//   id        glyph, name, curse and boon as written on the card
//   stat(st)  changes to the hunter      spawn(cfg)  to who comes      scale(mods)  to how strong they are
//   favor     packs that come more often (spawner.js)      sky(env)  the look of the night      kill(e)  as each one falls
import './omens.css';
import { sfx } from './audio.js';
import { L } from './i18n.js';

const near = (o) => ({ x: o.pos.x + (Math.random() - 0.5) * 2, z: o.pos.z + (Math.random() - 0.5) * 2 });

export const OMENS = [
  { id: 'wings', glyph: '♆', hue: '#8090ff', name: L('Noite de Asas', 'Night of Wings'), curse: L('O céu se enche de enxames.', 'The sky fills with swarms.'), boon: L('Virotes atravessam e recarregam três vezes mais rápido.', 'Bolts pierce and reload three times faster.'),
    favor: { swarm: 5, choir: 4 }, spawn: (c) => { c.night = [...c.night, 'bat', 'bat']; }, stat: (st) => { st.boltReload *= 0.33; st.pierce += 2; } },
  { id: 'mist', glyph: '≋', hue: '#a0b0c0', name: L('Névoa Cega', 'Blind Mist'), curse: L('Não se enxerga dez passos à frente.', 'You cannot see ten steps ahead.'), boon: L('Cada criatura abatida solta uma alma a mais.', 'Every creature slain gives one more soul.'),
    sky: (env, G) => { const f = G.scene.fog; f.near = 2; f.far = Math.min(f.far, 34); }, kill: (e, G) => { const p = near(e); G.enemies.dropOrb(p.x, p.z); } },
  { id: 'hunger', glyph: '♃', hue: '#ff9040', name: L('Noite Faminta', 'Hungry Night'), curse: L('As criaturas correm mais e vêm em maior número.', 'Creatures run faster and come in greater numbers.'), boon: L('+60% de experiência.', '+60% experience.'),
    spawn: (c) => { c.max *= 1.3; c.interval *= 0.85; }, scale: (m) => { m.speed = 1.18; m.xp *= 1.6; } },
  { id: 'iron', glyph: '⛓', hue: '#b0b8c8', name: L('Lua de Ferro', 'Iron Moon'), curse: L('Criaturas com 40% mais vida.', 'Creatures with 40% more health.'), boon: L('Uma em cada quatro deixa algo útil ao cair.', 'One in four leaves something useful behind.'),
    scale: (m) => { m.hp *= 1.4; }, kill: (e, G) => { if (Math.random() < 0.25) { const p = near(e); G.inv.pickups.spawn(['herbG', 'firepot', 'salt', 'herbG', 'herbR'][Math.floor(Math.random() * 5)], p.x, p.z, { life: 60, pop: true }); } } },
  { id: 'ember', glyph: '♨', hue: '#ff5030', name: L('Noite em Brasa', 'Night of Embers'), curse: L('Você sofre 35% mais dano.', 'You take 35% more damage.'), boon: L('Sua lâmina causa 40% mais dano.', 'Your blade deals 40% more damage.'),
    stat: (st) => { st.armor *= 1.35; st.swordMul *= 1.4; } },
  { id: 'graves', glyph: '☗', hue: '#90e060', name: L('Terra Inquieta', 'Restless Earth'), curse: L('Os mortos se levantam em hordas.', 'The dead rise in hordes.'), boon: L('Cada um que cai explode e fere os outros.', 'Each one that falls bursts and wounds the others.'),
    favor: { horde: 6, bones: 5 }, spawn: (c) => { c.max *= 1.15; c.night = [...c.night, 'ghoul', 'ghoul']; }, kill: (e, G, by) => { if (by !== 'sun' && !e.T.boss) G.hazards.blast({ x: e.pos.x, z: e.pos.z, r: 2.6, dmg: 1.2 * G.player.stats.swordMul, color: 0x80c040, spark: 0xd0ff90, by: 'blast', from: e, quiet: true }); } },
  { id: 'crown', glyph: '♛', hue: '#ffd040', name: L('Corte Sombria', 'Dark Court'), curse: L('Poucas criaturas, mas quase todas são de elite.', 'Few creatures, but nearly all of them elites.'), boon: L('Elites rendem o triplo de almas.', 'Elites yield three times the souls.'),
    spawn: (c) => { c.max *= 0.55; c.interval *= 1.3; }, scale: (m) => { m.elite = 0.7; }, kill: (e, G) => { if (e.elite) for (let i = 0; i < Math.min(12, e.souls * 2); i++) { const p = near(e); G.enemies.dropOrb(p.x, p.z); } } },
  { id: 'stars', glyph: '★', hue: '#90e8ff', name: L('Chuva de Estrelas', 'Shower of Stars'), curse: L('A luz atrai tudo o que vive no escuro.', 'The light draws everything that lives in the dark.'), boon: L('Estrelas caem a noite toda. Pegue-as antes que esfriem.', 'Stars fall all night long. Reach them before they cool.'),
    spawn: (c) => { c.max *= 1.1; } }, // (events.js sends the stars)
  { id: 'blades', glyph: '⚔', hue: '#ff80a0', name: L('Dança das Lâminas', 'Dance of Blades'), curse: L('Mais criaturas atacam ao mesmo tempo.', 'More creatures strike at the same time.'), boon: L('Fôlego em dobro e esquivas pela metade.', 'Double stamina recovery and dodges at half the cost.'),
    scale: (m) => { m.attackers += 2; }, stat: (st) => { st.stRegen *= 2; st.rollCost *= 0.5; } },
];

const el = (tag, id, parent, cls, html) => {
  const e = document.createElement(tag);
  if (id) e.id = id;
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  parent?.append(e);
  return e;
};

export class Omens {
  static all = OMENS;

  constructor(G) {
    this.G = G;
    this.now = null;
    this.last = [];
    this.due = 0;
    const { campaign, bus } = G;
    campaign.statMods.push((st) => this.now?.stat?.(st));
    campaign.spawnMods.push((cfg) => this.now?.spawn?.(cfg));
    campaign.scaleMods.push((m) => this.now?.scale?.(m));
    bus.on('nightfall', ({ night }) => { if (night >= 2 && !G.calm && !campaign.bloodMoon && campaign.task.kind !== 'boss') this.due = 1.2; });
    bus.on('dawn', () => { this.due = 0; if (this.now) this.set(null); });
    bus.on('kill', ({ e, by }) => this.now?.kill?.(e, G, by));
    const box = (this.el = el('div', 'omens', document.body, 'overlay hidden'));
    el('h1', null, box, null, L('A Noite Tem Um Nome', 'The Night Has a Name'));
    el('h2', null, box, null, L('Escolha o presságio até o amanhecer', 'Choose the omen that lasts until dawn'));
    this.box = el('div', 'omCards', box);
    el('p', null, box, 'lu-keys desk-only', L('1 a 3 ou ← → e Enter', '1 to 3 or ← → and Enter'));
  }

  start() { this.due = 0; this.set(null); }

  set(o) {
    if (o === this.now) return;
    this.now = o;
    const { campaign, enemies, hud } = this.G;
    enemies.spawner.favor = o?.favor || null;
    campaign.applyScaling();
    campaign.refreshStats();
    campaign.refreshSpawn();
    if (o) hud.track('omen', { icon: o.glyph, text: o.name, color: o.hue });
    else hud.untrack('omen');
  }

  // three cards, none of them drawn the night before
  deal() {
    const pool = OMENS.filter((o) => !this.last.includes(o.id)), out = [];
    while (out.length < 3 && pool.length) out.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
    return out;
  }

  open() {
    this.at = performance.now();
    this.done = false;
    this.cards = this.deal();
    this.last = this.cards.map((o) => o.id);
    this.box.replaceChildren();
    this.cards.forEach((o, i) => {
      const b = el('button', null, this.box, 'omen', `<i>${i + 1}</i><span class="om-g">${o.glyph}</span><b>${o.name}</b><span class="om-c">${o.curse}</span><span class="om-b">${o.boon}</span>`);
      b.type = 'button';
      b.style.setProperty('--om', o.hue);
      b.addEventListener('click', () => { if (this.ready) { this.pick(i); this.done = true; } });
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.pick(i); });
    });
    this.pick(0);
    this.el.classList.remove('hidden');
    sfx.paper(true);
  }

  // (a click meant for a creature a moment ago does not choose the night)
  get ready() { return performance.now() - this.at > 600; }

  pick(i) {
    const n = this.cards.length;
    this.sel = (i + n) % n;
    [...this.box.children].forEach((b, j) => b.classList.toggle('sel', j === this.sel));
  }

  // however the screen closes, the night takes the card that was chosen or pointed at
  close() {
    this.el.classList.add('hidden');
    this.set(this.cards[this.sel]);
    sfx.omen();
    this.G.hud.message(this.now.name.toUpperCase(), this.now.boon, 3.2);
  }

  handle(input) {
    if (this.done) return false;
    if (!this.ready) return true;
    const hit = (...k) => k.some((c) => input.hit(c));
    if (hit('ArrowLeft', 'KeyA', 'ArrowUp')) this.pick(this.sel - 1);
    if (hit('ArrowRight', 'KeyD', 'ArrowDown')) this.pick(this.sel + 1);
    for (let i = 0; i < this.cards.length; i++) if (hit(`Digit${i + 1}`, `Numpad${i + 1}`)) { this.pick(i); return false; }
    return !hit('Enter', 'Space', 'KeyE');
  }

  update(dt) {
    if (this.due > 0 && (this.due -= dt) <= 0) {
      if (this.G.crypt?.inside || this.G.player.dead) this.set(this.deal()[0]);
      else this.G.openPanel(this);
    }
  }

  sky(env) { if (this.now?.sky && env.isNight && !this.G.crypt?.inside) this.now.sky(env, this.G); }
}
