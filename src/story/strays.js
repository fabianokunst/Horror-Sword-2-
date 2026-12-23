// Villagers caught on the roads at night: creatures close in on them and there is little time. Whoever is saved makes it
// back to Borgo, where the square fills up again as the hunt goes on.
import { sfx } from '../audio.js';
import { L } from '../i18n.js';
import { Person } from './people.js';

const LIFE = 26; // seconds a villager holds out with every creature still up
const EVERY = [70, 120]; // seconds of night on the roads between two of them
const HOME = [[-3, 104], [6, 114], [-8, 117], [9, 96], [-13, 106], [14, 112]]; // where the saved ones gather in Borgo
const THANKS = [
  L('Achei que era o fim. Deus lhe pague, caçador!', 'I thought it was the end. God reward you, hunter!'),
  L('Meus filhos vão saber o seu nome!', 'My children will know your name!'),
  L('Tome, é tudo o que tenho. E não ande sozinho!', 'Take this, it is all I have. And do not walk alone!'),
];
const LOST = L('✝ Tarde demais... a névoa levou mais um', '✝ Too late... the mist took another one');
const rnd = (a, b) => a + Math.random() * (b - a);

export class Strays {
  constructor(story) {
    this.story = story;
    this.G = story.G;
    this.pool = [0, 1, 2].map((i) => {
      const p = new Person(this.G, { model: 'folk' + i, x: 0, z: 0, solid: false });
      p.show(false);
      return p;
    });
    // the saved ones, in the square
    this.home = HOME.map(([x, z], i) => {
      const at = this.G.world.openSpot(x, z, 0.8) || { x, z };
      const p = new Person(this.G, { model: 'folk' + (i % 3), ...at, facing: Math.atan2(-at.x, 110 - at.z), scale: 0.94 + (i % 4) * 0.04 });
      p.show(false);
      return p;
    });
    this.now = null;
    this.timer = 60;
  }

  start() {
    this.end();
    this.timer = 55;
    for (const p of this.pool) p.show(false);
    this.crowd();
  }

  crowd() { this.home.forEach((p, i) => p.show(i < this.story.data.saved)); }

  end() {
    this.now = null;
    this.G.hud.untrack('stray');
  }

  // can one be met right now? (away from Borgo, no duel or other encounter going on)
  get clear() {
    const { G } = this, p = G.player.pos;
    return !G.calm && G.isNight && !G.player.dead && !G.crypt?.inside && G.spawner.quiet <= 0 && !G.campaign.task.guard && !G.enemies.boss && Math.hypot(p.x, p.z - 110) > 48 && p.z > -140;
  }

  call() {
    const { G } = this, p = G.player, a = p.facing + rnd(-0.7, 0.7), r = rnd(24, 30);
    const at = G.world.openSpot(p.pos.x + Math.sin(a) * r, p.pos.z + Math.cos(a) * r, 1.2, 9);
    if (!at) return;
    const who = this.pool[Math.floor(Math.random() * this.pool.length)];
    who.place(at.x, at.z);
    who.show(true);
    who.fear = 1;
    const kinds = (G.spawner.pool || ['ghoul']).filter((t) => !G.enemies.TYPES[t]?.boss), foes = [];
    for (let i = 0, n = 3 + Math.min(2, Math.floor(G.save.chapter / 2)); i < n; i++) {
      const b = (i / n) * Math.PI * 2, q = G.world.openSpot(at.x + Math.sin(b) * 3.4, at.z + Math.cos(b) * 3.4, 0.6, 4);
      const e = q && G.enemies.spawnAt(kinds[Math.floor(Math.random() * kinds.length)], q.x, q.z, { elite: false });
      if (e) { e.keep = true; foes.push(e); }
    }
    if (!foes.length) { who.show(false); return; }
    this.now = { who, foes, life: 1, t: 0, state: 'peril' };
    G.spawner.quiet = 6;
    G.hud.warn(L('Alguém grita por socorro!', 'Someone is crying for help!'));
    sfx.scream?.({ x: at.x, z: at.z });
  }

  update(dt, s) {
    const { G } = this, n = this.now;
    if (!n) {
      if (s.isNight && (this.timer -= dt) <= 0) {
        this.timer = this.clear ? rnd(...EVERY) : 6;
        if (this.clear) this.call();
      }
      return;
    }
    n.t += dt;
    const { who } = n, up = n.foes.filter((e) => !e.dying && G.enemies.list.includes(e));
    if (n.state === 'peril') {
      G.spawner.quiet = Math.max(G.spawner.quiet, 2);
      const close = up.filter((e) => Math.hypot(e.pos.x - who.pos.x, e.pos.z - who.pos.z) < 7).length;
      // (creatures busy with the hunter leave the villager alone)
      n.life -= (dt / LIFE) * (0.35 + (0.65 * close) / n.foes.length);
      G.hud.track('stray', { icon: '☩', text: L('Salve o aldeão', 'Save the villager'), color: '#ffb080', progress: n.life, target: { x: who.pos.x, z: who.pos.z } });
      if (!up.length) return this.save(n);
      if (n.life <= 0) {
        G.fx.burst(who.pos.clone().setY(who.pos.y + 1), 0x9098b0, 40, { speed: 3, up: 3, gravity: 0.6, life: 1.4, size: 0.3 });
        who.show(false);
        sfx.blink?.({ x: who.pos.x, z: who.pos.z });
        G.hud.toast(LOST);
        G.bus.emit('encounter', { id: 'stray', ok: false });
        this.end();
      }
      return;
    }
    // safe: off to Borgo, out of sight
    who.fear = Math.max(0, who.fear - dt * 3);
    if (n.t < 1.6) return;
    who.walk(who.pos.x / 2, (who.pos.z + 110) / 2, 5.2, dt);
    G.world.collide(who.pos, 0.35);
    if (n.t > 14 || Math.hypot(who.pos.x - G.player.pos.x, who.pos.z - G.player.pos.z) > 45) { who.show(false); this.end(); }
  }

  save(n) {
    const { G } = this, d = this.story.data, { who } = n;
    n.state = 'safe';
    n.t = 0;
    d.saved++;
    this.crowd();
    G.hud.untrack('stray');
    G.hud.toast(`☩ “${THANKS[d.saved % THANKS.length]}”`);
    for (let i = 0; i < 6; i++) G.enemies.dropOrb(who.pos.x + rnd(-1.5, 1.5), who.pos.z + rnd(-1.5, 1.5));
    G.inv.pickups.spawn(d.saved % 2 ? 'herbG' : 'herbR', who.pos.x + 0.8, who.pos.z + 0.8, { pop: true });
    G.bus.emit('encounter', { id: 'stray', ok: true });
    sfx.quest();
    this.story.keep();
    if (d.saved === 6) this.story.later(() => G.hud.message(L('BORGO RESISTE', 'BORGO STANDS'), L('Seis vidas salvas. A praça voltou a ter vozes.', 'Six lives saved. The square has voices again.'), 4.5));
  }

  frame(dt, s) {
    const hide = !!this.G.crypt?.inside;
    for (const p of [...this.pool, ...this.home]) {
      if (hide) p.m.root.visible = false;
      else p.update(dt, s.time);
    }
  }
}
