// What happens on the roads between one objective and the next, never the same thing twice in a row:
//   stray      a villager surrounded by creatures (story/strays.js)
//   star       a star falls near by: whoever reaches it before it cools takes its light, and creatures want it too
//   chest      a cursed chest: open it and hold the circle until everything it calls is down
//   duel       someone waits in the middle of the road, alone, and nobody else interferes
//   stranger   a man with an umbrella and three offers, none of them quite fair
// Each is { begin() → false when there is no place for it, update(dt) → false once it is over, near, mark, clear }.
import * as THREE from 'three';
import { groundAt } from './world.js';
import { glowSprite } from './ps1.js';
import { box, cyl, group, bake } from './models.js';
import { WORLD_MAT, WORLD_GLOW } from './structures.js';
import { groundRing } from './hazards.js';
import { LONERS } from './spawner.js';
import { sfx, registerSfx, synth } from './audio.js';
import { Person } from './story/people.js';
import { L } from './i18n.js';

const EVERY = [48, 80]; // seconds of night on the roads between two encounters
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

registerSfx({
  omen(t) { const o = synth.out(null, 0.7); synth.organ(o, t, synth.hz(33), 1.8, 0.07); synth.bell(o, t + 0.1, synth.hz(45), 0.3, 4); synth.bell(o, t + 0.9, synth.hz(46), 0.2, 4); },
  starfall(t, pos) { const o = synth.out(pos, 0.5); synth.osc(o, t, 'sine', 2600, 300, 2.1, 0.16, 0.2); for (let i = 0; i < 9; i++) synth.osc(o, t + i * 0.2, 'triangle', 2400 - i * 180 + synth.rnd(-90, 90), 1500 - i * 110, 0.25, 0.08, 0.005); },
});

const LOOT = ['herbG', 'herbG', 'herbR', 'firepot', 'firepot', 'salt', 'water', 'incense'];

class Star {
  constructor(D) {
    this.D = D;
    this.G = D.G;
    this.stone = new THREE.Group();
    const g = group(this.stone, '');
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; box(g, 0.5, 0.35, 0.6, i % 2 ? 0x2a2430 : 0x3a3038, Math.sin(a) * 1.5, 0.02, Math.cos(a) * 1.5, { ry: a, rx: -0.5 }); }
    cyl(g, 1.4, 1.5, 0.05, 10, 0x140e14, 0, 0.04, 0);
    box(g, 0.5, 0.5, 0.5, 0x90f0ff, 0, 0.35, 0, { rx: 0.6, rz: 0.5, glow: 2.6 });
    box(g, 0.34, 0.6, 0.34, 0xe0ffff, 0, 0.4, 0, { rx: -0.4, ry: 0.7, glow: 3 });
    bake(this.stone, WORLD_MAT, WORLD_GLOW, true, true);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 40, 7, 1, true), new THREE.MeshBasicMaterial({ color: 0x70d8ff, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.beam.position.y = 20;
    this.stone.add(this.beam);
    this.head = glowSprite(0xb0f4ff, 6, 1);
    this.stone.visible = this.head.visible = false;
    this.G.scene.add(this.stone, this.head);
  }

  begin() {
    const p = this.D.spot(34, 52);
    if (!p) return false;
    this.at = p;
    this.y = groundAt(p.x, p.z);
    this.fall = 2.2;
    this.life = 1;
    this.guarded = false;
    this.head.visible = true;
    this.from = { x: p.x + rnd(-70, 70), y: this.y + 110, z: p.z + rnd(-70, 70) };
    sfx.starfall({ x: p.x, z: p.z });
    this.G.hud.warn(L('Uma estrela caiu perto daqui!', 'A star has fallen near here!'));
    return true;
  }

  update(dt) {
    const { G, at } = this, p = G.player.pos;
    if (this.fall > 0) {
      this.fall -= dt;
      const k = 1 - Math.max(0, this.fall) / 2.2, h = this.head.position;
      h.set(this.from.x + (at.x - this.from.x) * k, this.from.y + (this.y - this.from.y) * k, this.from.z + (at.z - this.from.z) * k);
      G.fx.burst(h.clone(), Math.random() < 0.5 ? 0x90e8ff : 0xffffff, 3, { speed: 1.5, up: 0.5, gravity: 0, life: 0.9, size: 0.3 });
      if (this.fall > 0) return true;
      this.head.visible = false;
      this.stone.position.set(at.x, this.y, at.z);
      this.stone.visible = true;
      G.hazards.blast({ x: at.x, z: at.z, r: 5, dmg: 6, color: 0x70d8ff, spark: 0xffffff });
      G.noise?.(at.x, at.z, 60);
    }
    this.life -= dt / 55;
    this.beam.material.opacity = 0.08 + 0.22 * Math.max(0, this.life);
    G.hud.track('event', { icon: '★', text: L('Estrela caída', 'Fallen star'), color: '#90e8ff', progress: Math.max(0, this.life), target: at });
    if (!this.guarded && dist(p, at) < 30) { this.guarded = true; this.D.pack(at, 2 + Math.min(3, G.save.chapter), 5, 9); }
    if (this.life > 0) return true;
    G.hud.toast(L('★ A estrela esfriou', '★ The star has gone cold'));
    return false;
  }

  near(pos) {
    const d = this.fall > 0 ? 99 : dist(pos, this.at);
    return d < 2.6 ? { d, text: L('Pegar a luz da estrela', 'Take the light of the star'), use: () => this.take() } : null;
  }

  take() {
    const { G } = this, { campaign, inv, blade, player } = G;
    campaign.earn(8 + 2 * G.save.chapter);
    campaign.gainXp(Math.round(campaign.hunter.next * 0.15));
    inv.blessed = Math.min(90, inv.blessed + 20);
    blade.fill();
    player.heal(player.maxHp * 0.25);
    sfx.bless();
    sfx.coins();
    G.fx.ring(player.pos, 0x90e8ff, 5, 0.6);
    G.fx.burst(player.pos.clone().setY(player.pos.y + 1), 0xc0f8ff, 40, { speed: 5, up: 4, gravity: -1, life: 1, size: 0.14 });
    G.hud.toast(L('★ A luz entra na lâmina: dano em dobro e Fúria cheia', '★ The light enters the blade: double damage and full Fury'));
    this.D.end(true);
  }

  mark() { return { ...this.at, glyph: '★', color: '#2a7a9a', size: 26 }; }
  clear() { this.stone.visible = this.head.visible = false; }
}

class Chest {
  constructor(D) {
    this.D = D;
    this.G = D.G;
    this.root = new THREE.Group();
    const g = group(this.root, ''), WOOD = 0x4a2430, IRON = 0x8a7a50;
    box(g, 1.5, 0.75, 0.95, WOOD, 0, 0.38, 0);
    for (const x of [-0.6, 0, 0.6]) box(g, 0.12, 0.8, 1, IRON, x, 0.4, 0);
    box(g, 1.56, 0.1, 1, IRON, 0, 0.05, 0);
    for (let i = 0; i < 5; i++) cyl(g, 0.07, 0.07, 0.5, 5, 0x3a3a44, Math.sin(i * 1.3) * 1.1, 0.06, Math.cos(i * 1.3) * 1, { rz: Math.PI / 2, ry: i });
    this.lid = group(this.root, 'lid', 0, 0.75, -0.47);
    box(this.lid, 1.5, 0.3, 0.95, WOOD, 0, 0.14, 0.47);
    box(this.lid, 1.3, 0.14, 0.8, WOOD, 0, 0.34, 0.47);
    for (const x of [-0.6, 0, 0.6]) box(this.lid, 0.12, 0.36, 1, IRON, x, 0.15, 0.47);
    box(this.lid, 0.26, 0.3, 0.08, 0xff3040, 0, 0, 0.98, { glow: 1.6 });
    bake(this.root, WORLD_MAT, WORLD_GLOW, true, true);
    this.glow = glowSprite(0xff2040, 2.6, 0.7);
    this.glow.position.y = 0.9;
    this.root.add(this.glow);
    this.root.visible = false;
    this.ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xff2040, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.ring.visible = false;
    this.G.scene.add(this.root, this.ring);
  }

  begin() {
    const p = this.D.spot(20, 32);
    if (!p) return false;
    this.at = p;
    this.root.position.set(p.x, groundAt(p.x, p.z), p.z);
    this.root.rotation.y = Math.atan2(this.G.player.pos.x - p.x, this.G.player.pos.z - p.z);
    this.root.visible = true;
    this.lid.rotation.x = 0;
    this.state = 'shut';
    this.t = 70;
    this.G.hud.toast(L('Um baú acorrentado brilha na beira da estrada', 'A chained chest glows by the roadside'));
    return true;
  }

  update(dt) {
    const { G, at } = this, d = dist(G.player.pos, at);
    this.t -= dt;
    this.glow.scale.setScalar(2.4 + Math.sin(this.t * 5) * 0.4);
    if (this.state === 'shut') {
      G.hud.track('event', { icon: '⛓', text: L('Baú amaldiçoado', 'Cursed chest'), color: '#ff7080', target: at });
      return this.t > 0 && d < 80;
    }
    if (this.state === 'open') { this.lid.rotation.x = Math.max(-1.9, this.lid.rotation.x - dt * 5); return this.t > 0; }
    const up = this.foes.filter((e) => !e.dying && G.enemies.list.includes(e)).length;
    this.ring.material.opacity = 0.5 + 0.3 * Math.sin(this.t * 6);
    G.hud.track('event', { icon: '⛓', text: `${L('Fique no círculo', 'Stay in the circle')} · ${up}`, color: '#ff7080', progress: Math.max(0, this.t / 50), target: d > 6 ? at : null });
    G.spawner.quiet = 2;
    if (!up) { this.reward(); return true; }
    if (d < 13 && this.t > 0) return true;
    G.hud.toast(L('⛓ As correntes se fecham de novo', '⛓ The chains close again'));
    sfx.deny();
    return false;
  }

  near(pos) {
    const d = dist(pos, this.at);
    return this.state === 'shut' && d < 2.5 ? { d, text: L('Quebrar as correntes', 'Break the chains'), use: () => this.unlock() } : null;
  }

  unlock() {
    const { G, at } = this;
    this.state = 'fight';
    this.t = 50;
    this.ring.geometry.dispose();
    this.ring.geometry = groundRing(at.x, at.z, 11.6, 12);
    this.ring.position.set(at.x, 0, at.z);
    this.ring.visible = true;
    this.foes = this.D.pack(at, 4 + Math.min(4, G.save.chapter), 5, 10, 'mist');
    G.fx.shake += 0.4;
    sfx.shatter(this.root.position);
    G.hud.warn(L('O baú grita! Aguente dentro do círculo', 'The chest screams! Hold out inside the circle'));
  }

  reward() {
    const { G, at } = this;
    this.state = 'open';
    this.t = 6;
    this.ring.visible = false;
    for (let i = 0; i < 8 + G.save.chapter * 2; i++) G.enemies.dropOrb(at.x + rnd(-2, 2), at.z + rnd(-2, 2));
    for (let i = 0; i < 3; i++) G.inv.pickups.spawn(pick(LOOT), at.x + rnd(-1.8, 1.8), at.z + rnd(1, 2), { pop: true });
    sfx.reward();
    G.bus.emit('chest', {});
    G.bus.emit('encounter', { id: 'chest', ok: true });
  }

  mark() { return { ...this.at, glyph: '⛓', color: '#8a1020', size: 22 }; }
  clear() { this.root.visible = this.ring.visible = false; }
}

const RIVALS = [
  { name: L('O Último Convidado', 'The Last Guest'), say: L('“Ninguém mais. Só nós dois.”', '“No one else. Only the two of us.”') },
  { name: L('A Sombra de Alguém', "Somebody's Shadow"), say: L('“Você anda como ele andava.”', '“You walk the way he used to.”') },
  { name: L('O Guardião da Estrada', 'The Keeper of the Road'), say: L('“Pague o pedágio.”', '“Pay the toll.”') },
  { name: L('O Que Espera', 'The One Who Waits'), say: L('“Demorou, caçador.”', '“You took your time, hunter.”') },
];

class Duel {
  constructor(D) { this.D = D; this.G = D.G; this.n = 0; }

  begin() {
    const { G } = this, p = this.D.spot(20, 28);
    if (!p) return false;
    this.at = p;
    const who = RIVALS[this.n++ % RIVALS.length], pool = this.D.kinds.filter((t) => !G.enemies.TYPES[t].fly);
    const best = ['horseman', 'gargoyle', 'vampire', 'wolf', 'skeleton', 'ghoul'].find((t) => pool.includes(t)) || pick(pool);
    this.foe = G.campaign.spawnFoe({ type: best, name: who.name, hp: 1.6, scale: 1.12, elite: true, arrive: 'mist' }, p.x, p.z, 0);
    G.hud.message(who.name.toUpperCase(), who.say, 3);
    G.hud.track('event', { icon: '⚔', text: who.name, color: '#ffb060', target: { x: p.x, z: p.z } });
    this.t = 80;
    return true;
  }

  update(dt) {
    const { G, foe } = this;
    this.t -= dt;
    G.spawner.quiet = 2;
    if (foe.dying) {
      for (let i = 0; i < 6 + G.save.chapter; i++) G.enemies.dropOrb(foe.pos.x + rnd(-2, 2), foe.pos.z + rnd(-2, 2));
      G.inv.pickups.spawn(pick(['incense', 'water', 'mixGR']), foe.pos.x, foe.pos.z, { pop: true });
      this.D.end(true);
      return true;
    }
    if (!G.enemies.list.includes(foe)) return false;
    Object.assign(this.at, { x: foe.pos.x, z: foe.pos.z });
    G.hud.track('event', { icon: '⚔', text: foe.name, color: '#ffb060', target: { x: foe.pos.x, z: foe.pos.z } });
    if (this.t > 0 && dist(G.player.pos, foe.pos) < 70) return true;
    foe.keep = false;
    return false;
  }

  mark() { return { ...this.at, glyph: '⚔', color: '#8a4a10', size: 24 }; }
  clear() { this.foe = null; }
}

class Stranger {
  constructor(D) {
    this.D = D;
    this.G = D.G;
    this.who = new Person(this.G, { model: 'stranger', x: 0, z: 0, solid: false, scale: 1.08 });
    this.who.show(false);
  }

  begin() {
    const p = this.D.spot(16, 26);
    if (!p) return false;
    this.at = p;
    this.who.place(p.x, p.z);
    this.who.show(true);
    this.who.mark = '?';
    this.t = 60;
    this.G.hud.toast(L('Alguém espera na estrada, de guarda-chuva. Não está chovendo', 'Someone waits on the road with an umbrella. It is not raining'));
    return true;
  }

  update(dt) {
    this.t -= dt;
    this.G.spawner.quiet = 2;
    this.G.hud.track('event', { icon: '☂', text: L('O homem do guarda-chuva', 'The man with the umbrella'), color: '#c0a0ff', target: this.at });
    return this.t > 0 && dist(this.G.player.pos, this.at) < 60;
  }

  near(pos) {
    const d = dist(pos, this.at);
    return d < 2.8 ? { d, text: L('Falar com o estranho', 'Talk to the stranger'), use: () => this.speak() } : null;
  }

  speak() {
    const { G } = this, { player, campaign, save } = G, who = { name: L('O Homem do Guarda-chuva', 'The Man with the Umbrella'), model: 'stranger', pitch: 84 };
    this.t = 999;
    G.story.talk.run(who, async (t) => {
      const bet = Math.min(30, Math.max(10, Math.floor((save.purse || 0) / 2)));
      const a = await t.ask(pick([L('Boa noite. Tenho três negócios e nenhuma pressa.', 'Good evening. I have three offers and no hurry.'), L('Você outra vez. Ou é a primeira? Eu confundo a ordem.', 'You again. Or is this the first time? I mix up the order.')]), [
        L('Sangue por almas. (metade da vida, +25 ✦)', 'Blood for souls. (half your health, +25 ✦)'), L(`Cara ou coroa. (aposta ${bet} ✦)`, `Heads or tails. (bet ${bet} ✦)`), L('Uma pergunta. (15 ✦: revela um segredo)', 'A question. (15 ✦: reveals a secret)'), L('Não, obrigado.', 'No, thank you.')]);
      if (a === 0) {
        player.hp = Math.max(1, player.hp / 2);
        campaign.earn(25);
        G.hud.hurt();
        await t.say(L('Não dói. Quer dizer: não em mim.', 'It does not hurt. I mean: it does not hurt me.'));
      } else if (a === 1) {
        if (!campaign.spend(bet)) await t.say(L('Aposta-se com o que se tem. Volte menos vazio.', 'One bets what one has. Come back less empty.'));
        else {
          const face = await t.ask(L('A moeda tem dois lados. Eu conferi. Hoje.', 'The coin has two sides. I checked. Today.'), [L('Cara.', 'Heads.'), L('Coroa.', 'Tails.')]);
          if (Math.random() < 0.5) { campaign.earn(bet * 2); sfx.coins(); await t.say(`${face ? L('Coroa.', 'Tails.') : L('Cara.', 'Heads.')} ${L('Que irritante. Tome.', 'How irritating. Here.')} (+${bet * 2} ✦)`); }
          else { sfx.deny(); await t.say(`${face ? L('Cara.', 'Heads.') : L('Coroa.', 'Tails.')} ${L('Acontece com os melhores. Com você também.', 'It happens to the best. To you as well.')}`); }
        }
      } else if (a === 2) {
        const f = G.story.finds.filter((x) => x.secret && x.root.visible).sort((x, y) => dist(x, player.pos) - dist(y, player.pos))[0];
        if (!f) await t.say(L('Você já sabe tudo o que eu sei. Que triste, para nós dois.', 'You already know everything I know. How sad, for both of us.'));
        else if (!campaign.spend(15)) await t.say(L('Perguntas são baratas. Respostas custam quinze.', 'Questions are cheap. Answers cost fifteen.'));
        else { G.story.secret = f; await t.say(L('Marquei no seu mapa. Procure o traço que parece uma estrela. Não é uma estrela.', 'I marked it on your map. Look for the mark that seems a star. It is not a star.')); }
      }
      await t.say(L('Leve um abrigo. Vai chover. Não água.', 'Take shelter. It is going to rain. Not water.'));
    });
    G.story.later(() => this.D.end(true));
  }

  frame(dt, s) { this.who.update(dt, s.time); }
  mark() { return { ...this.at, glyph: '☂', color: '#4a2a7a', size: 24 }; }
  clear() {
    if (this.who.shown && this.at) this.G.fx.burst(this.who.pos.clone().setY(this.who.pos.y + 1), 0x201828, 30, { speed: 2, up: 3, gravity: 0.5, life: 1.2, size: 0.3 });
    this.who.show(false);
  }
}

export class Events {
  constructor(G) {
    this.G = G;
    const strays = G.story.strays;
    this.kinds = [];
    this.all = {
      stray: { begin: () => strays.call(), update: () => !!strays.now, clear: () => strays.end(), mark: () => null },
      star: new Star(this), chest: new Chest(this), duel: new Duel(this), stranger: new Stranger(this),
    };
    this.last = [];
    this.now = null;
    this.timer = 50;
  }

  start() {
    if (this.now) this.now.clear();
    this.now = null;
    this.timer = 50;
    this.G.hud.untrack('event');
  }

  // a duel, a coffin, the final fight, the village: no time or place for anything else
  get free() {
    const { G } = this, p = G.player;
    return !G.calm && G.isNight && !p.dead && !G.crypt?.inside && G.spawner.quiet <= 0 && !G.campaign.task.guard && !G.enemies.boss && !G.story.tale.matei.lead && Math.hypot(p.pos.x, p.pos.z - 110) > 46 && p.pos.z > -140;
  }

  // open ground ahead of the hunter
  spot(min, max) {
    const { world, player: p } = this.G;
    for (let i = 0; i < 8; i++) {
      const a = p.facing + rnd(-1, 1), r = rnd(min, max), at = world.openSpot(p.pos.x + Math.sin(a) * r, p.pos.z + Math.cos(a) * r, 2, 8);
      if (at && dist(at, p.pos) > min * 0.7) return at;
    }
    return null;
  }

  // n creatures of the night's own kind around a point
  pack(at, n, min, max, arrive = null) {
    const { enemies, world } = this.G, out = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3), r = rnd(min, max), p = world.openSpot(at.x + Math.sin(a) * r, at.z + Math.cos(a) * r, 0.7, 5);
      if (!p) continue;
      const type = pick(this.kinds), e = enemies.spawnAt(type, p.x, p.z, { arrive: arrive || (enemies.TYPES[type].digs ? 'grave' : null), elite: i === 0 && this.G.save.chapter >= 2 ? undefined : false });
      e.keep = true;
      out.push(e);
    }
    return out;
  }

  send(id) {
    const { G } = this;
    this.kinds = (G.spawner.pool || ['ghoul']).filter((t) => G.enemies.TYPES[t] && !G.enemies.TYPES[t].boss && !LONERS.includes(t));
    if (!this.kinds.length) this.kinds = ['ghoul'];
    const ev = this.all[id];
    if (ev.begin() === false) return false;
    this.now = ev;
    this.id = id;
    this.last = [id, ...this.last].slice(0, 2);
    return true;
  }

  end(ok) {
    if (!this.now) return;
    if (ok && this.id !== 'chest') this.G.bus.emit('encounter', { id: this.id, ok });
    this.now.clear();
    this.now = null;
    this.G.hud.untrack('event');
  }

  update(dt) {
    if (this.now) {
      if (this.G.crypt?.inside || this.now.update(dt) === false) this.end(false);
      return;
    }
    if (!this.G.isNight || (this.timer -= dt) > 0) return;
    if (!this.free) { this.timer = 5; return; }
    const stars = this.G.omens.now?.id === 'stars';
    this.timer = stars ? rnd(16, 26) : rnd(...EVERY);
    const pool = Object.keys(this.all).filter((k) => !this.last.includes(k));
    if (!this.send(stars && Math.random() < 0.75 ? 'star' : pick(pool))) this.timer = 5;
  }

  frame(dt, s) { this.all.stranger.frame(dt, s); }
  near(pos) { return this.now?.near?.(pos) || null; }
  marks() { const m = this.now?.mark?.(); return m ? [m] : []; }
}
