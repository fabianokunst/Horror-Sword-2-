// What the people of the valley have to say, and the side quests they start. Each quest (a Tale) is a small machine:
//   d.s  its stage in the save (0: not heard of yet … `last`: over), changed only through go()
//   signs()   who has a sign over their head      topics(id)  what can be said to someone about it
//   log()     its pages in the journal            hint(), target()  the HUD line while it is followed
//   update, near, swing: the hooks of extras.js, for what is played outside the conversations
import { box, cyl } from '../models.js';
import { sfx } from '../audio.js';
import { L } from '../i18n.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const PEOPLE = {
  ilinca: { name: 'Ilinca', at: [3, 107], face: [0, 130], pitch: 230 },
  anselmo: { name: L('Padre Anselmo', 'Father Anselmo'), at: [-17, 88], face: [0, 112], pitch: 118 },
  radu: { name: L('Radu, o ferreiro', 'Radu the smith'), at: [25, 103], face: [0, 112], pitch: 92, scale: 1.06 },
  dochia: { name: 'Baba Dochia', at: [-24, 121], face: [0, 112], pitch: 190, scale: 0.88, stoop: 0.5 },
  nicu: { name: L('Nicu, o coveiro', 'Nicu the gravedigger'), at: [-70, 96], face: [-40, 105], pitch: 134, scale: 1.04 },
  matei: { name: 'Matei', at: [66, -8], pitch: 330, scale: 0.68, solid: false },
  andrei: { name: L('O Enforcado', 'The Hanged Man'), at: [-36, -36], pitch: 105, ghost: true, solid: false },
};

// ------------------------------------------------------------------ the lost pages of Van Helsing's journal
export const PAGES = [
  { at: [-9, 131], title: L('I. O poço', 'I. The well'), hint: L('Perto das últimas casas de Borgo.', 'Near the last houses of Borgo.'),
    text: L('Cheguei a Borgo com três homens. Escrevo sozinho.\nAprendi isto: eles sempre anunciam o golpe. Um passo, um rosnado, uma mancha vermelha no chão. Quem espera o último instante para se esquivar vê o tempo parar, e nesse instante a lâmina vale o dobro.', 'I came to Borgo with three men. I write alone.\nThis I learned: they always announce the blow. A step, a growl, a red stain on the ground. Whoever waits for the last instant to dodge sees time stand still, and in that instant the blade is worth double.') },
  { at: [-9, 40], title: L('II. Sob a ponte', 'II. Under the bridge'), hint: L('Onde a estrada cruza a água.', 'Where the road crosses the water.'),
    text: L('A espada tem fome de sinais. O gelo prende, o fogo salta de um corpo para o outro, o trovão procura quem está perto.\nNenhuma runa serve para tudo. Contra muitos, fogo. Contra um só, gelo e depois peso.', 'The sword hungers for signs. Frost binds, fire leaps from one body to the next, thunder seeks whoever stands near.\nNo rune does everything. Against many, fire. Against one, frost, and then weight.') },
  { at: [-52, -48], title: L('III. A forca', 'III. The gallows'), hint: L('Na colina onde a corda ainda balança.', 'On the hill where the rope still swings.'),
    text: L('Enforcaram um rapaz aqui na semana em que cheguei. Diziam que matou a noiva.\nExaminei o corpo dela. Não disse nada a ninguém. Há aldeias que preferem um assassino a um monstro: o assassino, ao menos, se pode enforcar.', 'They hanged a young man here the week I arrived. They said he killed his bride.\nI examined her body. I told no one. Some villages would rather have a murderer than a monster: a murderer, at least, can be hanged.') },
  { at: [104, 4], title: L('IV. O moinho', 'IV. The mill'), hint: L('Onde as pás giram sem vento.', 'Where the sails turn without wind.'),
    text: L('Os lobos não caçam por fome. Caçam por ordem. Quando um uiva, conte até três: o bote vem de lado.\nVirotes de prata atravessam o couro melhor que o aço. Guarde-os para os que voam e os que saltam.', 'The wolves do not hunt from hunger. They hunt on orders. When one howls, count to three: the leap comes from the side.\nSilver bolts pierce their hide better than steel. Save them for what flies and what leaps.') },
  { at: [-110, 86], title: L('V. Os degraus', 'V. The steps'), hint: L('Entre os túmulos do cemitério.', 'Among the graves of the cemetery.'),
    text: L('Há degraus sob o cemitério. O coveiro jura que não os cavou.\nLá embaixo dorme um rei que comprou a própria morte a prazo. Os ossos se levantam enquanto ele não paga. Quebre os que restam no chão, ou eles voltam.', 'There are steps beneath the cemetery. The gravedigger swears he did not dig them.\nDown there sleeps a king who bought his own death on credit. The bones will rise until he pays. Break what is left on the ground, or they come back.') },
  { at: [-95, -76], title: L('VI. As irmãs', 'VI. The sisters'), hint: L('Diante das ruínas da abadia.', 'Before the ruins of the abbey.'),
    text: L('Eram noviças. Cantavam tão bem que o Conde subiu a montanha para ouvi-las.\nAntes do grito elas enchem o peito. Esquive na inspiração, não no som. Quem espera ouvir já está de joelhos.', 'They were novices. They sang so well that the Count climbed the mountain to hear them.\nBefore the scream they fill their lungs. Dodge on the breath, not on the sound. Whoever waits to hear it is already on their knees.') },
  { at: [-121, -34], title: L('VII. O lago', 'VII. The lake'), hint: L('Na margem onde nenhum pássaro bebe.', 'On the shore where no bird drinks.'),
    text: L('A água não o reflete. Não reflete mais ninguém: esqueceu como se faz.\nHá criaturas aqui que perderam os olhos e aprenderam a ouvir. Ande devagar. Uma pedra jogada longe vale mais que uma espada.', 'The water does not reflect him. It reflects no one any more: it has forgotten how.\nThere are creatures here that lost their eyes and learned to listen. Walk slowly. A stone thrown far away is worth more than a sword.') },
  { at: [14, -146], title: L('VIII. O portão', 'VIII. The gate'), hint: L('Na última subida antes do castelo.', 'On the last climb before the castle.'),
    text: L('Não consegui. Deixo o diário em pedaços para que ele não o leia inteiro.\nEle muda duas vezes. Quando virar névoa, não o siga: espere o vermelho no chão e saia dele. Quando enfurecer, golpeia em dobro, e depois do segundo golpe está aberto.\nSe você lê isto, chegou mais longe do que eu.', 'I failed. I leave the journal in pieces so that he may not read it whole.\nHe changes twice. When he turns to mist, do not follow: wait for the red on the ground and step out of it. When he rages he strikes twice, and after the second blow he is open.\nIf you are reading this, you have come further than I did.') },
];

// ------------------------------------------------------------------ the quests
class Tale {
  constructor(story) {
    this.story = story;
    this.G = story.G;
    this.init?.();
  }

  get d() { return this.story.data.q[this.id] || { s: 0 }; }
  get done() { return this.d.s >= this.last; }
  get open() { return this.d.s > 0 && !this.done; }

  // on to stage `s`, remembering whatever else `more` holds
  go(s, more) {
    const data = this.story.data, was = this.d.s;
    data.q[this.id] = { ...this.d, ...more, s };
    if (s < this.last) data.follow = this.id;
    this.story.keep();
    this.story.t = 0;
    if (!was && s) { sfx.quest(); this.G.hud.toast(`✎ ${L('Nova história', 'New story')}: ${this.name} · ${L('diário', 'journal')} (J)`); }
    else if (s >= this.last && was < this.last) this.G.hud.toast(`✎ ${L('História concluída', 'Story completed')}: ${this.name}`);
  }

  // souls, experience (part of what the next level takes), a relic, items
  reward({ souls = 0, xp = 0, relic = null, items = [] }) {
    const { campaign, inv, player, relics } = this.G;
    if (souls) { campaign.earn(souls); sfx.coins(); this.G.hud.toast(`✦ +${souls} ${L('almas', 'souls')}`); }
    if (xp) campaign.gainXp(Math.round(campaign.hunter.next * xp));
    for (const id of items) if (!inv.add(id)) inv.pickups.spawn(id, player.pos.x + rnd(-1, 1), player.pos.z + rnd(-1, 1), { pop: true });
    if (relic) relics.grant(relic);
  }

  // text on a paper found by the hunter
  note(title, text, stone) { this.story.read({ title, text, stone }); }
}

const ribbon = (g) => {
  cyl(g, 0.05, 0.08, 1.3, 5, 0x4a3420, 0, 0.6, 0, { rz: 0.12 });
  cyl(g, 0.02, 0.04, 0.6, 4, 0x4a3420, 0.18, 1.1, 0, { rz: -0.9 });
  box(g, 0.08, 0.34, 0.03, 0xd01c30, 0.3, 1.1, 0.02, { rz: 0.2, glow: 1.1 });
  box(g, 0.14, 0.08, 0.05, 0xd01c30, 0.3, 1.28, 0.02, { glow: 1.1 });
};
const paper = (g) => { box(g, 0.34, 0.02, 0.44, 0xf0e0b8, 0, 0.12, 0, { rx: 0.1, rz: 0.08, glow: 0.9 }); box(g, 0.4, 0.1, 0.5, 0x6a6470, 0, 0.04, 0, { ry: 0.3 }); };

// --- 1. a boy lost past the bridge: follow the trail, then bring him home through the night
class Matei extends Tale {
  init() {
    const { story } = this;
    this.id = 'matei';
    this.name = L('O Cachecol Vermelho', 'The Red Scarf');
    this.last = 3;
    this.nerve = 1;
    this.crumbs = [];
    this.clues = [
      { x: 10, z: 62, text: L('Um fio de lã vermelha. Pegadas pequenas descem para a ponte.', 'A thread of red wool. Small footprints lead down to the bridge.') },
      { x: 24, z: 34, text: L('Outro fio, rasgado às pressas. Ele começou a correr, para o sudeste.', 'Another thread, torn in haste. He began to run, to the southeast.') },
      { x: 46, z: 14, text: L('O último fio, e um sapato. Há uma luz de santuário logo adiante.', 'The last thread, and a shoe. There is the light of a shrine just ahead.') },
    ].map((c, i) => story.find({
      x: c.x, z: c.z, build: ribbon, color: 0xff6070, lift: 1.1, verb: L('Examinar o fio de lã', 'Examine the thread of wool'),
      on: () => this.d.s === 1 && (this.d.n || 0) === i,
      use: () => { sfx.page(); this.G.hud.toast(c.text); this.go(1, { n: i + 1 }); },
    }));
    this.hide = { x: story.people.matei.pos.x, z: story.people.matei.pos.z };
    this.home = { x: story.people.ilinca.pos.x + 1.3, z: story.people.ilinca.pos.z + 0.7 };
    Object.assign(story.people.matei, { verb: L('Falar com o menino', 'Talk to the boy') });
  }

  start() { this.lead = false; this.nerve = 1; this.stalker = null; this.settle(); }

  // where the boy is when nobody is leading him
  settle() {
    const p = this.story.people.matei, d = this.d;
    p.fear = 0;
    p.busy = false;
    p.show(d.s === 3 || d.s === 2 || (d.s === 1 && (d.n || 0) >= 3));
    const at = d.s === 3 ? this.home : this.hide;
    p.place(at.x, at.z);
    if (d.s < 3) p.fear = 1;
  }

  signs() { return this.d.s === 0 ? { ilinca: '!' } : this.d.s === 1 && this.d.n >= 3 ? { matei: '!' } : this.d.s === 2 && !this.lead ? { matei: '?' } : {}; }

  hint() {
    const d = this.d;
    if (d.s === 1) return [L('Procure fios de lã vermelha na estrada da ponte', 'Look for red wool on the road to the bridge'), L('Siga o rastro além da ponte', 'Follow the trail past the bridge'), L('Siga o rastro para sudeste', 'Follow the trail to the southeast'), L('Procure o menino perto do santuário', 'Look for the boy near the shrine')][d.n || 0];
    return this.lead ? L('Leve Matei para casa', 'Take Matei home') : L('Busque Matei no esconderijo', 'Fetch Matei from his hiding place');
  }

  target() {
    const d = this.d;
    if (d.s === 1) return d.n >= 3 ? this.story.people.matei.pos : this.clues[d.n || 0];
    return this.lead ? this.home : this.story.people.matei.pos;
  }

  log() {
    const d = this.d, out = [L('Matei, filho de Ilinca, saiu atrás da cabra e não voltou. Usava um cachecol de lã vermelha.', "Matei, Ilinca's son, went after the goat and never came back. He was wearing a red wool scarf.")];
    for (let i = 0; i < Math.min(3, d.n || 0); i++) out.push([L('Achei lã vermelha antes da ponte.', 'I found red wool before the bridge.'), L('O rastro vira para sudeste. Ele corria.', 'The trail turns southeast. He was running.'), L('Um sapato perto do santuário das colinas.', 'A shoe near the shrine in the hills.')][i]);
    if (d.s >= 2) out.push(L('Achei o menino, vivo. Ele se agacha quando as criaturas chegam perto: preciso afastá-las antes que ele fuja.', 'I found the boy, alive. He crouches when creatures come near: I must drive them off before he bolts.'));
    if (d.s >= 3) out.push(L('Matei está em casa. Ilinca queimou o cachecol e teceu outro, azul.', 'Matei is home. Ilinca burned the scarf and wove another, in blue.'));
    return out;
  }

  topics(id) {
    const d = this.d;
    if (id === 'ilinca' && d.s === 0) return [{ text: L('O que aconteceu?', 'What happened?'), run: async (t) => {
      await t.say(L('Meu filho, Matei. Foi buscar a cabra ontem à tarde. A cabra voltou.', 'My son, Matei. He went to fetch the goat yesterday afternoon. The goat came back.'));
      if (await t.ask(L('Ele tem sete anos e um cachecol vermelho que se desfia em tudo que é galho. Por favor.', 'He is seven, with a red scarf that unravels on every branch. Please.'), [L('Vou encontrá-lo.', 'I will find him.'), L('Agora não posso.', 'I cannot now.')])) return t.say(L('Todos dizem isso. Depois trancam a porta.', 'Everyone says that. Then they bolt the door.'));
      this.go(1, { n: 0 });
      await t.say(L('A lã! Siga a lã vermelha, na estrada da ponte. E fale baixo com ele. Ele finge que não tem medo.', 'The wool! Follow the red wool, on the road to the bridge. And speak softly to him. He pretends he is not afraid.'));
    } }];
    if (id === 'ilinca' && this.open) return [{ text: L('Sobre Matei...', 'About Matei...'), run: (t) => t.say(d.s === 1 ? L('Lã vermelha, caçador. Nos galhos, na estrada da ponte. Eu teceria o caminho de volta se pudesse.', 'Red wool, hunter. On the branches, on the road to the bridge. I would weave the way back if I could.') : L('Ele está vivo? Vivo! Traga-o. Eu deixo a porta aberta, que me importa a noite.', 'He is alive? Alive! Bring him. I will leave the door open, what do I care for the night.')) }];
    if (id === 'ilinca' && this.done) return [{ text: L('Como está o menino?', 'How is the boy?'), run: (t) => t.say(L('Come por três e conta a todos que lutou com um lobo. Ontem eram dois lobos.', 'He eats for three and tells everyone he fought a wolf. Yesterday it was two wolves.')) }];
    if (id === 'matei' && d.s < 3) return [{ text: d.s === 1 ? L('Sua mãe me mandou.', 'Your mother sent me.') : L('Vamos. Fique atrás de mim.', 'Come on. Stay behind me.'), run: async (t) => {
      if (d.s === 1) {
        await t.say(L('Prova. O que ela põe na sopa?', 'Prove it. What does she put in the soup?'));
        const a = await t.ask(L('Se errar, eu grito.', 'If you get it wrong, I scream.'), [L('Endro.', 'Dill.'), L('Cabra, a partir de amanhã.', 'Goat, starting tomorrow.'), L('Não faço ideia. Mas tenho uma espada.', 'No idea. But I have a sword.')]);
        await t.say([L('Todo mundo põe endro... Tá bom.', 'Everyone puts dill... All right.'), L('A cabra VOLTOU? Eu vim até aqui e a cabra VOLTOU?', 'The goat CAME BACK? I came all this way and the goat CAME BACK?'), L('...É uma espada grande.', "...It's a big sword.")][a]);
        await t.say(L('Tem uma coisa lá fora que não enxerga. Ela conta os passos da gente. Se chegarem perto eu me abaixo, tá? Não me deixa.', "There's something out there that can't see. It counts your steps. If they come close I'll duck, all right? Don't leave me."));
      } else await t.say(L('Eu não fugi. Eu só voltei pra guardar o lugar.', "I didn't run away. I just came back to save our place."));
      this.follow();
    } }];
    if (id === 'matei') return [{ text: L('Ainda tem medo?', 'Still afraid?'), run: (t) => t.say(L('Eu? Quem tremia era você. Eu segurei a sua mão pra VOCÊ não cair.', "Me? You were the one shaking. I held your hand so YOU wouldn't fall.")) }];
    return [];
  }

  follow() {
    const p = this.story.people.matei;
    if (this.d.s === 1) this.go(2);
    this.lead = true;
    this.nerve = 1;
    this.crumbs = [];
    this.stalked = false;
    this.wait = 6;
    p.busy = true;
    p.fear = 0;
    sfx.quest();
  }

  update(dt) {
    const { G, d } = this, p = this.story.people.matei;
    if (d.s === 1 && d.n >= 3 && !p.shown) this.settle();
    if (!this.lead) { G.hud.untrack('escort'); this.play(dt); return; }
    const h = G.player.pos, foes = G.enemies.near(p.pos, 8), close = foes.filter((e) => dist(e.pos, p.pos) < 4.5).length;
    // he walks in the hunter's footsteps, so walls and water are never in his way
    const last = this.crumbs[this.crumbs.length - 1];
    if (!last || dist(last, h) > 0.9) this.crumbs.push({ x: h.x, z: h.z });
    if (foes.length) {
      p.fear = Math.min(1, p.fear + dt * 5);
      this.nerve -= (dt / 22) * (close ? 1.7 : 0.5);
    } else {
      p.fear = Math.max(0, p.fear - dt * 2.5);
      this.nerve = Math.min(1, this.nerve + dt / 12);
      const away = this.crumbs.length;
      if (!p.fear && this.crumbs.length && dist(p.pos, h) > 2.4) {
        if (!p.walk(this.crumbs[0].x, this.crumbs[0].z, away > 10 ? 10 : away > 4 ? 7.5 : 5.5, dt)) this.crumbs.shift();
      }
    }
    G.hud.track('escort', {
      icon: '♥', text: foes.length ? L('Matei está com medo: afaste as criaturas!', 'Matei is scared: drive the creatures off!') : dist(p.pos, h) > 22 ? L('Matei ficou para trás', 'Matei fell behind') : L('Matei segue você', 'Matei is following you'),
      color: foes.length ? '#ff9080' : '#a0e0a0', progress: this.nerve, target: dist(p.pos, h) > 14 ? { x: p.pos.x, z: p.pos.z } : null,
    });
    if ((this.wait -= dt) <= 0 && !foes.length) {
      this.wait = rnd(16, 24);
      const say = [L('“Aquela árvore se mexeu. Não olha. Aquela árvore se mexeu.”', '“That tree moved. Don\'t look. That tree moved.”'), L('“Quando eu crescer vou ter uma espada maior que a sua.”', '“When I grow up my sword will be bigger than yours.”'), L('“Minha mãe vai me matar. É sério. Melhor ficar com os lobos.”', '“My mother is going to kill me. Really. Better stay with the wolves.”'), L('“Você já teve medo? Pode falar. Eu não conto.”', '“Were you ever scared? You can tell me. I won\'t tell.”')];
      G.hud.toast(say[(this.line = ((this.line ?? -1) + 1) % say.length)]);
    }
    // what counts footsteps comes for them once, on the way
    if (!this.stalked && dist(p.pos, this.hide) > 26 && !G.enemies.boss) {
      this.stalked = true;
      G.campaign.spawnFoe({ type: ['listener', 'ghoul'], name: L('O Que Conta Passos', 'The One Who Counts Steps'), hp: 2.2, scale: 1.15, arrive: 'grave' }, h.x, h.z, 15);
      G.hud.warn(L('“...sete... oito... nove...”', '“...seven... eight... nine...”'));
    }
    if (this.nerve <= 0) {
      this.lead = false;
      G.hud.untrack('escort');
      G.hud.toast(L('Matei correu de volta para o esconderijo!', 'Matei ran back to his hiding place!'));
      G.fx.burst(p.pos.clone().setY(p.pos.y + 0.6), 0x8a7a60, 16, { speed: 4, up: 2, life: 0.6 });
      this.settle();
      return;
    }
    if (dist(p.pos, this.home) < 9 && dist(h, this.home) < 12) this.arrive();
  }

  // safe at home: by day he runs around the well, and stops to look at the hunter
  play(dt) {
    const { G } = this, p = this.story.people.matei;
    if (!this.done || dist(p.pos, G.player.pos) < 4) return;
    if (G.isNight) { if (dist(p.pos, this.home) > 0.3) p.walk(this.home.x, this.home.z, 3, dt); return; }
    const a = Math.atan2(p.pos.x, p.pos.z - 110) + 0.5;
    p.walk(Math.sin(a) * 3, 110 + Math.cos(a) * 3, 4.2, dt);
  }

  arrive() {
    this.lead = false;
    this.G.hud.untrack('escort');
    this.go(3);
    this.settle();
    this.story.speak('ilinca', async (t) => {
      this.story.later(() => this.reward({ souls: 45, xp: 0.6, relic: 'medalha' }));
      await t.say(L('MATEI! Seu cabeça-dura, seu... seu... vem cá. Vem cá.', 'MATEI! You stubborn, you... you... come here. Come here.'));
      await t.as(this.story.speaker('matei')).say(L('Mãe, tá apertando. Mãe. A cabra tá bem?', "Mum, you're squeezing. Mum. Is the goat all right?"));
      await t.as(this.story.speaker('ilinca')).say(L('Leve isto, caçador. Era a medalha de batismo dele. Já provou que traz as pessoas de volta.', 'Take this, hunter. It was his christening medal. It has proved that it brings people back.'));
    });
  }
}

// --- 2. a ghost who says he was hanged for nothing: gather what is written, then name someone
class Andrei extends Tale {
  init() {
    const { story } = this;
    this.id = 'andrei';
    this.name = L('O Enforcado Inocente', 'The Innocent Hanged Man');
    this.last = 3;
    const tree = (g) => { cyl(g, 0.5, 0.75, 1.3, 7, 0x3e2c1c, 0, 0.6, 0); box(g, 0.34, 0.5, 0.2, 0x120a06, 0, 0.8, 0.52); box(g, 0.22, 0.16, 0.04, 0xf0e0b8, 0, 0.72, 0.64, { rx: -0.3, glow: 0.9 }); cyl(g, 0.1, 0.24, 0.9, 5, 0x3e2c1c, 0.3, 1.5, 0, { rz: -0.5 }); };
    const knife = (g) => { box(g, 0.05, 0.42, 0.02, 0xd8e4f0, 0, 0.24, 0, { rz: 0.25, glow: 0.8 }); box(g, 0.2, 0.05, 0.05, 0x8a6a2a, -0.06, 0.46, 0, { rz: 0.25 }); box(g, 0.05, 0.18, 0.05, 0x3a2010, -0.09, 0.57, 0, { rz: 0.25 }); };
    const grave = (g) => { box(g, 0.9, 1.1, 0.2, 0x8a8494, 0, 0.55, 0, { rz: 0.05 }); cyl(g, 0.45, 0.45, 0.2, 9, 0x8a8494, 0, 1.1, 0, { rx: Math.PI / 2 }); box(g, 0.5, 0.05, 0.03, 0x3a3444, 0, 1.0, 0.11); box(g, 0.6, 0.05, 0.03, 0x3a3444, 0, 0.8, 0.11); for (const [x, c] of [[-0.25, 0xd8d0e0], [0, 0xc0304a], [0.22, 0xd8d0e0]]) { cyl(g, 0.01, 0.01, 0.3, 4, 0x4a6a30, x, 0.15, 0.35); box(g, 0.09, 0.09, 0.09, c, x, 0.32, 0.35, { ry: 0.6 }); } };
    const clue = (i, o) => story.find({ ...o, on: () => o.always || (this.d.s === 1 && !this.d.c?.[i]), use: () => this.found(i, o.title, o.text, o.stone) });
    this.clues = [
      clue(0, { x: -17, z: 28, build: tree, lift: 0.7, verb: L('Procurar na árvore oca', 'Search the hollow tree'), title: L('Carta de Sorina', "Sorina's Letter"), text: L('Andrei, meu amor,\nEle vem à janela toda noite, e toda noite eu demoro mais para fechá-la. Já não sinto o gosto do pão. Meus dentes doem.\nNão conte ao padre: ele já sabe e não teve coragem de lhe dizer. Pedi ajuda a quem trabalha com prata. Ele chorou, mas prometeu.\nNão deixe que ponham flores vermelhas.\nSorina', 'Andrei, my love,\nHe comes to the window every night, and every night I take longer to close it. Bread has no taste any more. My teeth ache.\nDo not tell the priest: he already knows, and had not the courage to tell you. I have asked for help from one who works with silver. He wept, but he promised.\nDo not let them bring red flowers.\nSorina') }),
      clue(1, { x: -117, z: -47, build: knife, color: 0xc0e0ff, lift: 0.5, verb: L('Puxar a faca da lama', 'Pull the knife from the mud'), title: L('Uma faca na lama', 'A knife in the mud'), text: L('Lâmina de prata, fina, feita com cuidado demais para ser arma de briga. O sangue secou preto, como o sangue deles.\nNo cabo, marcado a fogo: um martelo dentro de uma estrela.\nHá dois pares de pegadas na lama antiga. Uma pessoa chegou carregando a outra. Voltou sozinha.', 'A silver blade, thin, made with too much care to be a brawling weapon. The blood dried black, like their blood.\nOn the grip, branded: a hammer inside a star.\nThere are two sets of footprints in the old mud. One person came carrying the other. They went back alone.') }),
      clue(2, { x: -118, z: 108, build: grave, always: true, stone: true, lift: 1, verb: L('Ler a lápide', 'Read the headstone'), title: 'SORINA', text: L('Amada filha de Borgo.\nEnterrada de bruços, à noite, com sal na boca, a pedido do padre Anselmo.\nCavou: Nicu. Pagou a pedra: quem não quis dizer o nome, e deixou uma ferradura.', 'Beloved daughter of Borgo.\nBuried face down, at night, with salt in her mouth, at the request of Father Anselmo.\nDug by: Nicu. The stone was paid for by one who would not give a name, and left a horseshoe.') }),
    ];
    story.people.andrei.shown = false;
    this.G.bus.on('kill', ({ e }) => { if (e === this.foe) { this.foe = null; this.fallen(); } });
  }

  start() { this.foe = null; }

  found(i, title, text, stone) {
    const d = this.d;
    if (d.s === 1 && !d.c?.[i]) {
      const c = [...(d.c || [0, 0, 0])];
      c[i] = 1;
      this.go(1, { c });
      const n = c.filter(Boolean).length;
      this.story.later(() => this.G.hud.toast(n < 3 ? `✎ ${L('Pista', 'Clue')} ${n}/3` : L('✎ Três pistas. O Enforcado espera um nome, à noite', '✎ Three clues. The Hanged Man awaits a name, at night')));
    }
    this.note(title, text, stone);
  }

  get all() { return (this.d.c || []).filter(Boolean).length >= 3; }

  signs() {
    const d = this.d;
    if (d.s === 0 || (d.s === 1 && this.all)) return { andrei: d.s ? '?' : '!' };
    return d.s === 2 && d.end !== 'wrong' ? { radu: '?' } : {};
  }

  hint() {
    const d = this.d;
    if (d.s === 1) return this.all ? L('Diga ao Enforcado quem foi (à noite)', 'Tell the Hanged Man who it was (at night)') : `${L('Pistas sobre a morte de Sorina', "Clues about Sorina's death")} ${(d.c || []).filter(Boolean).length}/3`;
    return d.end === 'wrong' ? L('Acalme o Injustiçado na colina da forca', 'Lay the Wronged One to rest on Gallows Hill') : L('Fale com Radu', 'Talk to Radu');
  }

  target() {
    const d = this.d, P = this.story.people;
    if (d.s === 1) return this.all ? P.andrei.pos : this.clues.filter((c, i) => !d.c?.[i]).sort((a, b) => dist(a, this.G.player.pos) - dist(b, this.G.player.pos))[0];
    return d.end === 'wrong' ? P.andrei.pos : P.radu.pos;
  }

  log() {
    const d = this.d, c = d.c || [], out = [L('Um fantasma na colina da forca jura que não matou a noiva, Sorina. Ele quer um nome. Só aparece à noite.', 'A ghost on Gallows Hill swears he did not kill his bride, Sorina. He wants a name. He only appears at night.')];
    if (d.s === 1 && !c[0]) out.push(L('Os noivos trocavam cartas numa árvore oca, na margem norte, perto da ponte.', 'The couple exchanged letters in a hollow tree on the north bank, near the bridge.'));
    if (d.s === 1 && !c[1]) out.push(L('O corpo dela foi achado na margem leste do lago.', 'Her body was found on the eastern shore of the lake.'));
    if (d.s === 1 && !c[2]) out.push(L('O túmulo dela fica no fundo do cemitério.', 'Her grave is at the back of the cemetery.'));
    if (c[0]) out.push(L('A carta: Sorina estava se transformando. O padre sabia. Alguém que trabalha com prata prometeu ajudá-la.', 'The letter: Sorina was turning. The priest knew. Someone who works with silver promised to help her.'));
    if (c[1]) out.push(L('A faca de prata tem uma marca: um martelo dentro de uma estrela.', 'The silver knife bears a mark: a hammer inside a star.'));
    if (c[2]) out.push(L('A lápide foi paga por alguém que deixou uma ferradura.', 'The headstone was paid for by someone who left a horseshoe.'));
    if (d.s >= 2) out.push(d.end === 'wrong' ? L('Dei o nome errado. A raiva dele tomou forma.', 'I gave the wrong name. His rage took shape.') : L('Foi Radu, a pedido dela, por piedade. E deixou Andrei morrer no lugar dele, por medo.', 'It was Radu, at her request, out of mercy. And he let Andrei die in his place, out of fear.'));
    if (d.s >= 3) out.push({ truth: L('Radu contou tudo na praça. Naquela noite a corda da forca apareceu cortada.', 'Radu told everything in the square. That night the rope on the gallows was found cut.'), secret: L('Guardei o segredo de Radu. A corda ainda range, e agora eu também a ouço.', "I kept Radu's secret. The rope still creaks, and now I hear it too."), wrong: L('O Injustiçado se calou. Ninguém em Borgo quer saber por quê.', 'The Wronged One fell silent. No one in Borgo wants to know why.') }[d.end]);
    return out;
  }

  update() {
    const { G, d } = this, p = this.story.people.andrei, night = G.isNight;
    p.shown = night && (d.s < 2 || (d.s === 3 && d.end === 'secret'));
    if (d.s === 2 && d.end === 'wrong' && !this.foe && !G.player.dead && dist(p.pos, G.player.pos) < 26 && night) {
      this.foe = G.campaign.spawnFoe({ type: ['wraith', 'bride'], name: L('Andrei, o Injustiçado', 'Andrei the Wronged'), say: L('“Enforcaram-me por menos.”', '“They hanged me for less.”'), hp: 4, scale: 1.2, arrive: 'mist' }, p.pos.x, p.pos.z, 2);
      G.hud.message(L('ANDREI, O INJUSTIÇADO', 'ANDREI THE WRONGED'), L('“Enforcaram-me por menos.”', '“They hanged me for less.”'), 3);
    }
    if (this.foe && !this.foe.dying && !G.enemies.list.includes(this.foe)) this.foe = null; // left behind
  }

  fallen() {
    if (this.d.s !== 2) return;
    this.go(3);
    this.reward({ souls: 25, xp: 0.4, relic: 'corda' });
  }

  topics(id) {
    const d = this.d, c = d.c || [];
    if (id === 'andrei' && d.s === 0) return [{ text: L('Quem é você?', 'Who are you?'), run: async (t) => {
      await t.say(L('Andrei. Eu ia me casar no domingo. Na sexta acharam Sorina no lago, e as minhas mãos cheiravam a sangue, porque eu a tirei da água.', 'Andrei. I was to marry on Sunday. On Friday they found Sorina at the lake, and my hands smelled of blood, because I was the one who pulled her out.'));
      await t.say(L('Três pessoas falaram contra mim: Radu, o ferreiro. Nicu, o coveiro. O padre Anselmo, que falou ficando calado.', 'Three people spoke against me: Radu the smith. Nicu the gravedigger. Father Anselmo, who spoke by keeping silent.'));
      if (await t.ask(L('Um deles sabe. Traga-me um nome e eu paro de balançar.', 'One of them knows. Bring me a name and I will stop swinging.'), [L('Vou descobrir a verdade.', 'I will find out the truth.'), L('Os mortos que cuidem dos mortos.', 'Let the dead look after the dead.')])) return t.say(L('Foi o que disseram ao apertar o nó.', 'That is what they said as they tied the knot.'));
      this.go(1, { c: [0, 0, 0] });
      await t.say(L('Ela me escrevia numa árvore oca, na margem norte, perto da ponte. Morreu no lago. Está enterrada no fundo do cemitério. Leia o que ficou escrito.', 'She wrote to me in a hollow tree, on the north bank, near the bridge. She died at the lake. She is buried at the back of the cemetery. Read what was left written.'));
    } }];
    if (id === 'andrei' && d.s === 1) return [{ text: this.all ? L('Eu tenho um nome.', 'I have a name.') : L('Ainda procuro.', 'I am still searching.'), run: async (t) => {
      if (!this.all) return t.say(L('A árvore oca. O lago. O túmulo dela. Eu tenho tempo, caçador. É só o que eu tenho.', 'The hollow tree. The lake. Her grave. I have time, hunter. It is all I have.'));
      const a = await t.ask(L('Diga. Devagar. Quem matou Sorina?', 'Say it. Slowly. Who killed Sorina?'), [L('Nicu, o coveiro.', 'Nicu the gravedigger.'), L('Radu, o ferreiro.', 'Radu the smith.'), L('O padre Anselmo.', 'Father Anselmo.'), L('Preciso pensar mais.', 'I need to think.')]);
      if (a === 3) return t.say(L('Pense. A corda não vai a lugar nenhum.', 'Think. The rope is not going anywhere.'));
      if (a !== 1) {
        await t.say(a ? L('O padre? Com aquelas mãos que tremem ao partir o pão? Não... NÃO.', 'The priest? With hands that shake when he breaks bread? No... NO.') : L('Nicu tem medo até dos mortos que enterra. Não... NÃO.', 'Nicu fears even the dead he buries. No... NO.'));
        this.go(2, { end: 'wrong' });
        return t.say(L('Mais uma mentira na minha cova. Então que Borgo inteira BALANCE COMIGO!', 'One more lie on my grave. Then let all of Borgo SWING WITH ME!'));
      }
      await t.say(L('Radu... Ele chorou na frente da forca. Achei que era por mim.', 'Radu... He wept before the gallows. I thought it was for me.'));
      this.go(2);
      return t.say(L('Pergunte a ele por quê. Eu espero. Só quero ouvir que alguém disse em voz alta.', 'Ask him why. I will wait. I only want to know that someone said it aloud.'));
    } }];
    if (id === 'andrei' && d.end === 'secret') return [{ text: L('...', '...'), run: (t) => t.say(L('Eu ouvi vocês dois, caçador. O vento conta tudo aqui em cima.', 'I heard you two, hunter. The wind tells everything up here.')) }];
    if (id === 'radu' && d.s === 1 && c[1]) return [{ text: L('Essa marca na faca é sua?', 'Is this mark on the knife yours?'), run: (t) => t.say(L('...É. Fiz muitas. Vendo faca, não pergunto para quê. O senhor vai comprar alguma coisa?', '...It is. I made many. I sell knives, I do not ask what for. Are you buying something?')) }];
    if (id === 'nicu' && d.s === 1) return [{ text: L('Você enterrou Sorina?', 'Did you bury Sorina?'), run: (t) => t.say(L('À noite, de bruços, com sal. Ordem do padre. Não olhei no caixão. Pesava pouco, e... batia. Eu disse que era a carroça.', 'At night, face down, with salt. The priest’s orders. I did not look in the coffin. It weighed little, and... it knocked. I said it was the cart.')) }];
    if (id === 'anselmo' && d.s === 1) return [{ text: L('O que o senhor sabe de Sorina?', 'What do you know about Sorina?'), run: (t) => t.say(L('Dois furos no pescoço, meu filho. Eu vi e me calei. Quem a matou fez o que eu não tive coragem de fazer. Não me peça o nome: ouvi em confissão.', 'Two punctures in the neck, my child. I saw them and kept silent. Whoever killed her did what I had not the courage to do. Do not ask me the name: I heard it in confession.')) }];
    if (id === 'radu' && d.s === 2 && d.end !== 'wrong') return [{ text: L('Andrei sabe que foi você.', 'Andrei knows it was you.'), run: async (t) => {
      await t.say(L('...Ela me pediu. Já não tinha reflexo. Disse: hoje, Radu, enquanto ainda sou eu. Fiz a faca mais bonita da minha vida.', '...She asked me to. She had no reflection any more. She said: today, Radu, while I am still myself. I made the most beautiful knife of my life.'));
      await t.say(L('E quando pegaram o rapaz eu abri a boca e não saiu nada. Todo dia eu abro a boca e não sai nada.', 'And when they took the boy I opened my mouth and nothing came out. Every day I open my mouth and nothing comes out.'));
      const a = await t.ask(L('O que o senhor vai fazer?', 'What will you do?'), [L('Conte a verdade na praça. Hoje.', 'Tell the truth in the square. Today.'), L('Guardo o segredo, por um preço.', 'I will keep the secret, for a price.')]);
      if (a === 0) {
        this.go(3, { end: 'truth' });
        this.story.later(() => { sfx.bell(2); this.reward({ souls: 20, xp: 0.7, relic: 'anel' }); });
        return t.say(L('...Sim. Sim. Toque o sino, chame todos. Leve o anel dela. Estava com a faca. Eu não conseguia mais olhar para ele.', '...Yes. Yes. Ring the bell, call everyone. Take her ring. It was with the knife. I could no longer look at it.'));
      }
      this.go(3, { end: 'secret' });
      this.story.later(() => this.reward({ souls: 120, relic: 'corda' }));
      return t.say(L('Tome. É tudo que juntei. E leve isto também: apareceu na minha porta esta manhã. Está molhada.', 'Take it. It is all I saved. And take this as well: it appeared at my door this morning. It is wet.'));
    } }];
    if (id === 'radu' && d.end === 'truth') return [{ text: L('Como dorme agora?', 'How do you sleep now?'), run: (t) => t.say(L('Mal. Mas durmo. Metade da vila não me cumprimenta, e a outra metade me trouxe pão.', 'Badly. But I sleep. Half the village will not greet me, and the other half brought me bread.')) }];
    return [];
  }
}

// --- 3. four bells on the cemetery road that keep the dead asleep, if they are struck in the right order
const BELLS = [
  { x: -66, z: 114, note: 64, title: 'I', text: L('Do ferro da última espada de Borgo.\nQue descanse por último.', 'From the iron of the last sword of Borgo.\nMay it rest last.') },
  { x: -61.5, z: 117, note: 71, title: 'II', text: L('De Ruxandra, que enterrou três maridos.\nQue alguém a console.', 'From Ruxandra, who buried three husbands.\nMay someone comfort her.') },
  { x: -56.5, z: 117, note: 76, title: 'III', text: L('Pelo batismo de Ionuț, sete dias de vida.\nQue acorde a casa.', 'For the christening of Ionuț, seven days old.\nMay he wake the house.') },
  { x: -52, z: 114, note: 69, title: 'IV', text: L('Doado pelo padre Vasile, que rezou até perder a voz.', 'Given by Father Vasile, who prayed until he lost his voice.') },
];
const ORDER = [2, 3, 1, 0];
const VERSE = L('O mais novo acorda a casa.\nA casa acorda quem reza.\nQuem reza consola quem chora.\nE só quando ela dorme o ferro descansa.', 'The youngest wakes the house.\nThe house wakes the one who prays.\nThe one who prays comforts the one who weeps.\nAnd only when she sleeps does the iron rest.');

class Bells extends Tale {
  init() {
    this.id = 'sinos';
    this.name = L('Os Quatro Sinos', 'The Four Bells');
    this.last = 2;
    this.rung = [];
    this.cool = 0;
    this.bells = BELLS.map((b, i) => {
      const f = this.story.find({
        x: b.x, z: b.z, ry: Math.atan2(-59 - b.x, 104 - b.z), lift: 1.5, color: 0xf0c860, reach: 2.4,
        verb: L('Ler a inscrição (golpeie para tocar)', 'Read the inscription (strike it to ring)'),
        on: () => true, use: () => this.note(`${L('Sino', 'Bell')} ${b.title}`, b.text, true),
        build(g) {
          for (const s of [-1, 1]) box(g, 0.16, 2.5, 0.16, 0x4a3420, s * 0.62, 1.2, 0, { rz: s * 0.05 });
          box(g, 1.6, 0.16, 0.2, 0x5a4028, 0, 2.42, 0);
          box(g, 1.9, 0.08, 0.7, 0x6a3028, 0, 2.62, 0.2, { rx: 0.4 });
          box(g, 1.9, 0.08, 0.7, 0x7a3830, 0, 2.62, -0.2, { rx: -0.4 });
          const k = 0.8 + i * 0.08;
          cyl(g, 0.1 * k, 0.24 * k, 0.3 * k, 9, 0xb08838, 0, 2.05, 0);
          cyl(g, 0.24 * k, 0.4 * k, 0.4 * k, 9, 0xb08838, 0, 1.72, 0);
          cyl(g, 0.42 * k, 0.42 * k, 0.07, 9, 0xd8b050, 0, 1.5, 0);
          cyl(g, 0.06, 0.09, 0.2, 6, 0x3a3444, 0, 1.4, 0);
        },
      });
      this.G.world.addObstacle({ x: f.x, z: f.z, r: 0.45 });
      return f;
    });
  }

  start() { this.rung = []; this.dress(); }

  dress() { for (const b of this.bells) b.glow.material.opacity = this.d.s === 1 ? 0.6 : 0.12; }

  signs() { return this.d.s === 0 ? { nicu: '!' } : {}; }
  hint() { return this.rung.length ? `${L('Toque os sinos na ordem do verso', 'Ring the bells in the order of the verse')} ${this.rung.length}/4` : L('Golpeie os quatro sinos na ordem do verso (diário)', 'Strike the four bells in the order of the verse (journal)'); }
  target() { return this.bells[1]; }

  log() {
    const out = [L('Quatro sinos na estrada do cemitério mantinham os mortos dormindo. Trocaram os postes de lugar e ninguém mais sabe a ordem. Nicu só lembra do verso:', 'Four bells on the cemetery road kept the dead asleep. The posts were moved and no one remembers the order. Nicu only recalls the verse:'), ...VERSE.split('\n').map((l) => `« ${l} »`), L('Cada sino tem uma inscrição. A lâmina os faz soar.', 'Each bell bears an inscription. The blade makes them ring.')];
    if (this.done) out.push(L('O dobre certo atravessou o vale. O badalo do último sino caiu na minha mão.', 'The right toll crossed the valley. The clapper of the last bell fell into my hand.'));
    return out;
  }

  topics(id) {
    if (id !== 'nicu') return [];
    if (this.d.s === 0) return [{ text: L('Que sinos são aqueles?', 'What are those bells?'), run: async (t) => {
      await t.say(L('Os Quatro. Meu avô os tocava toda noite e os mortos ficavam onde eu os ponho. Agora eu ponho e eles saem. É um desrespeito com o meu trabalho.', 'The Four. My grandfather rang them every night and the dead stayed where I put them. Now I put them down and up they come. It is an insult to my work.'));
      await t.say(L('Tem que ser na ordem. Só guardei o verso dele:', 'It has to be in order. All I kept is his verse:'));
      await t.say(VERSE);
      if (await t.ask(L('Cada sino tem uma coisa escrita. Eu não sei ler. O senhor sabe?', 'Each bell has something written on it. I cannot read. Can you?'), [L('Sei. Vou tocá-los.', 'I can. I will ring them.'), L('Outro dia.', 'Some other day.')])) return t.say(L('Os mortos não têm pressa. Eu tenho.', 'The dead are in no hurry. I am.'));
      this.go(1);
      this.dress();
      await t.say(L('Bata com a espada, com força. E não erre: quando sai errado, eles acham que é o café da manhã.', 'Hit them with the sword, hard. And do not get it wrong: when it goes wrong, they think it is breakfast.'));
    } }];
    if (this.d.s === 1) return [{ text: L('Repita o verso.', 'Repeat the verse.'), run: (t) => t.say(VERSE) }];
    return [{ text: L('Os mortos ficaram quietos?', 'Are the dead keeping quiet?'), run: (t) => t.say(L('Os meus, sim. Ontem enterrei um e ele ficou! Chorei de emoção. A viúva achou que era por ele.', 'Mine are. Yesterday I buried one and he stayed! I wept for joy. The widow thought it was for him.')) }];
  }

  update(dt) { this.cool = Math.max(0, this.cool - dt); }

  swing(player, def) {
    if (this.cool > 0) return 0;
    const fx = Math.sin(player.facing), fz = Math.cos(player.facing);
    for (const [i, b] of this.bells.entries()) {
      const dx = b.x - player.pos.x, dz = b.z - player.pos.z, d = Math.hypot(dx, dz);
      if (d > (def.range || 3) + 0.5 || (def.arc > -0.9 && d > 0.8 && (dx * fx + dz * fz) / d < Math.max(0.35, def.arc))) continue;
      this.cool = 0.3;
      this.ring(i);
      return 1;
    }
    return 0;
  }

  ring(i) {
    const { G } = this, b = this.bells[i];
    sfx.toll(BELLS[i].note, b);
    G.fx.ring({ x: b.x, y: b.y, z: b.z }, 0xf0d080, 3, 0.4);
    if (this.d.s !== 1) return;
    if (ORDER[this.rung.length] === i) {
      this.rung.push(i);
      this.story.t = 0;
      if (this.rung.length === 4) this.solve();
      return;
    }
    const fresh = !this.rung.length;
    this.rung = [];
    this.story.t = 0;
    if (fresh) { G.hud.toast(L('O dobre morre no ar. Não começa por este.', 'The toll dies in the air. It does not begin with this one.')); return; }
    G.hud.toast(L('O dobre sai errado. A terra responde.', 'The toll goes wrong. The earth answers.'));
    sfx.dig(b);
    for (let k = 0; k < 3; k++) G.enemies.spawn(G.campaign.typeOf(['skeleton', 'ghoul']), G.player.pos.x, G.player.pos.z, 5, 9, { arrive: 'grave', elite: false });
  }

  solve() {
    const { G } = this;
    this.go(2);
    this.rung = [];
    this.dress();
    sfx.bell(2);
    G.hud.message(L('OS MORTOS DORMEM', 'THE DEAD SLEEP'), L('O dobre atravessa o vale inteiro.', 'The toll crosses the whole valley.'), 3.5);
    G.fx.shake += 0.4;
    for (const e of G.enemies.near(G.player.pos, 30)) if (!e.T.boss) G.enemies.damage(e, 12, 0, 0, 0, 'blast');
    this.story.later(() => this.reward({ souls: 35, xp: 0.5, relic: 'sino' }));
  }
}

// --- 4. flowers that open at night by the lake and close at any noise
class Flowers extends Tale {
  init() {
    this.id = 'flores';
    this.name = L('Flores que Escutam', 'Flowers That Listen');
    this.last = 3;
    const spots = [[-116, -28], [-114, -42], [-117, -57], [-121, -71], [-131, -84]];
    this.buds = spots.map(([x, z], i) => {
      const f = this.story.find({
        x, z, color: 0x90c0ff, lift: 0.6, reach: 1.9, verb: L('Colher a flor da lua', 'Pick the moonflower'),
        on: () => this.d.s === 1 && !this.d.got?.includes(i),
        off: () => (!this.G.isNight ? L('Fechada. Só abre à noite', 'Closed. It only opens at night') : f.shut > 0 ? L('Fechou-se com o barulho. Fique quieto', 'It closed at the noise. Keep still') : null),
        use: () => this.pick(i),
        build(g) {
          for (let k = 0; k < 5; k++) { const a = k * 1.26; box(g, 0.1, 0.02, 0.4, 0x2a4a3a, Math.sin(a) * 0.2, 0.08, Math.cos(a) * 0.2, { ry: a, rx: -0.4 }); }
          cyl(g, 0.02, 0.03, 0.5, 4, 0x3a5a4a, 0, 0.28, 0);
          for (let k = 0; k < 6; k++) { const a = k * 1.05; box(g, 0.1, 0.03, 0.22, 0xd8e8ff, Math.sin(a) * 0.13, 0.58, Math.cos(a) * 0.13, { ry: a, rx: -0.5, glow: 1.3 }); }
          box(g, 0.09, 0.09, 0.09, 0xfff0a0, 0, 0.6, 0, { glow: 2 });
        },
      });
      f.shut = 0;
      return f;
    });
  }

  start() { this.guards = null; for (const b of this.buds) b.shut = 0; }

  get n() { return this.d.got?.length || 0; }
  signs() { return this.d.s === 0 ? { dochia: '!' } : this.d.s === 2 ? { dochia: '?' } : {}; }
  hint() { return this.d.s === 2 ? L('Leve as flores a Baba Dochia', 'Take the flowers to Baba Dochia') : `${L('Flores da lua, à noite, no lago (sem correr)', 'Moonflowers, at night, by the lake (no running)')} ${this.n}/3`; }
  target() {
    if (this.d.s === 2) return this.story.people.dochia.pos;
    return this.buds.filter((b, i) => !this.d.got?.includes(i)).sort((a, b) => dist(a, this.G.player.pos) - dist(b, this.G.player.pos))[0];
  }

  log() {
    const out = [L('Baba Dochia quer três flores da lua da margem leste do lago. Só abrem à noite e se fecham com qualquer barulho: correr, golpear, esquivar.', 'Baba Dochia wants three moonflowers from the eastern shore of the lake. They only open at night and close at any noise: running, striking, dodging.'), L('Há coisas sem olhos por lá que também escutam. Andar devagar serve para as duas.', 'There are eyeless things out there that listen too. Walking softly works for both.')];
    if (this.d.s >= 2) out.push(L('Três flores no bolso. Ainda se mexem.', 'Three flowers in my pocket. They still move.'));
    if (this.done) out.push(L('Baba Dochia prepara um remédio para mim toda noite, e uma flor ficou comigo.', 'Baba Dochia brews me a remedy every night, and one flower stayed with me.'));
    return out;
  }

  pick(i) {
    const got = [...(this.d.got || []), i];
    sfx.pickup();
    this.G.fx.burst({ x: this.buds[i].x, y: this.buds[i].y + 0.6, z: this.buds[i].z }, 0xc0e0ff, 20, { speed: 2, up: 3, gravity: -1, life: 1, size: 0.1 });
    this.go(got.length >= 3 ? 2 : 1, { got });
    this.G.hud.toast(got.length >= 3 ? L('❀ Três flores. Hora de voltar', '❀ Three flowers. Time to go back') : `❀ ${L('Flor da lua', 'Moonflower')} ${got.length}/3`);
  }

  update(dt) {
    if (this.d.s !== 1) return;
    const { G } = this, p = G.player, loud = p.sprinting || p.attack || p.roll || p.shootCd > 0 || p.plunge;
    let close = false;
    for (const [i, b] of this.buds.entries()) {
      const d = dist(b, p.pos);
      if (d < 40) close = true;
      b.shut = loud && d < 11 ? 5 : Math.max(0, b.shut - dt);
      const open = G.isNight && !b.shut && !this.d.got?.includes(i);
      b.glow.material.opacity += ((open ? 0.9 : 0.05) - b.glow.material.opacity) * Math.min(1, dt * 5);
      b.root.scale.y += ((open ? 1 : 0.45) - b.root.scale.y) * Math.min(1, dt * 6);
    }
    // the ones who listen: they were here first
    if (close && G.isNight && !this.guards && !p.dead) {
      const type = G.enemies.TYPES.listener ? 'listener' : 'ghoul';
      this.guards = [[-111, -50], [-118, -66]].map(([x, z]) => { const at = G.world.openSpot(x, z, 0.8) || { x, z }, e = G.enemies.spawnAt(type, at.x, at.z, { elite: false }); e.keep = true; return e; });
      G.hud.warn(L('Algo sem olhos ronda a margem. Ande, não corra', 'Something eyeless prowls the shore. Walk, do not run'));
    }
    if (close) G.spawner.quiet = Math.max(G.spawner.quiet, 1.5); // the lake is a silent place
  }

  topics(id) {
    if (id !== 'dochia') return [];
    if (this.d.s === 0) return [{ text: L('Precisa de alguma coisa, avó?', 'Do you need anything, grandmother?'), run: async (t) => {
      await t.say(L('Joelhos novos. Mas aceito flores. Flores da lua, três, da margem do lago.', 'New knees. But I will take flowers. Moonflowers, three, from the shore of the lake.'));
      await t.say(L('Só abrem de noite. E escutam, viu? Correu, fechou. Gritou, fechou. Meu terceiro marido nunca achou uma: era gago.', 'They only open at night. And they listen, mind you. Run, they close. Shout, they close. My third husband never found one: he snored standing up.'));
      if (await t.ask(L('Você sabe andar sem fazer barulho, com esse casaco todo?', 'Can you walk without a sound, with all that coat?'), [L('Sei. Trago as três.', 'I can. I will bring all three.'), L('Prefiro os lobos.', 'I prefer the wolves.')])) return t.say(L('Os lobos também preferem você.', 'The wolves prefer you too.'));
      this.go(1, { got: [] });
      await t.say(L('E se ouvir alguém fungando no escuro, pare. Não é resfriado.', 'And if you hear someone sniffing in the dark, stop. It is not a cold.'));
    } }];
    if (this.d.s === 1) return [{ text: L('Onde estão as flores?', 'Where are the flowers?'), run: (t) => t.say(L('Na margem leste do lago, a sudoeste daqui. De noite. DE-VA-GAR.', 'On the eastern shore of the lake, southwest of here. At night. SLOW-LY.')) }];
    if (this.d.s === 2) return [{ text: L('Aqui estão as três.', 'Here are all three.'), run: async (t) => {
      await t.say(L('Ora! E nem um pisão nas pétalas. Você dança, menino?', 'Well! And not a single trampled petal. Do you dance, child?'));
      this.go(3);
      this.story.later(() => this.reward({ souls: 30, xp: 0.5, relic: 'flor' }));
      await t.say(L('Fique com uma. E passe aqui toda noite: vou deixar um remédio pronto. Gosto de caçador que volta.', 'Keep one. And come by every night: I will have a remedy ready. I like a hunter who comes back.'));
    } }];
    return [];
  }
}

// --- 5. the rider whose shoes Radu forged
class Rider extends Tale {
  init() {
    this.id = 'cavaleiro';
    this.name = L('Ferraduras em Brasa', 'Ember Horseshoes');
    this.last = 3;
    const print = (g) => { for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const a = -1.9 + i * 0.95; box(g, 0.1, 0.03, 0.14, 0xff6a18, s * 0.45 + Math.sin(a) * 0.2, 0.05, s * 0.3 + Math.cos(a) * 0.22, { ry: a, glow: 2.2 }); } box(g, 0.7, 0.02, 0.8, 0x140c08, s * 0.45, 0.03, s * 0.3); } };
    const at = [[22, 22], [-12, -6], [-6, -52]];
    const text = [L('Cascos marcados a fogo na terra. Seguem para o sul, para o centro do vale.', 'Hooves burned into the earth. They head south, to the heart of the valley.'), L('A marca ainda fumega. Radu não errou: é a ferradura dele. Sempre para o sul.', 'The mark still smokes. Radu was right: it is his horseshoe. Always south.'), ''];
    this.prints = at.map(([x, z], i) => this.story.find({
      x, z, build: print, color: 0xff8030, lift: 0.1, verb: L('Examinar a marca de casco', 'Examine the hoofprint'),
      on: () => this.d.s === 1 && (this.d.n || 0) === i,
      off: () => (i === 2 && !this.G.isNight ? L('A marca está fria. Volte à noite', 'The mark is cold. Come back at night') : null),
      use: () => { if (i < 2) { this.G.hud.toast(text[i]); sfx.page(); this.go(1, { n: i + 1 }); } else this.go(2); },
    }));
    this.G.bus.on('kill', ({ e }) => {
      if (e !== this.foe) return;
      this.foe = null;
      if (this.d.s !== 2) return;
      this.go(3);
      this.reward({ souls: 60, xp: 0.8, relic: 'ferradura' });
    });
  }

  start() { this.foe = null; }
  get due() { return this.G.save.chapter >= 1 || this.G.save.cycle > 0; }
  signs() { return this.d.s === 0 && this.due ? { radu: '!' } : {}; }
  hint() { return this.d.s === 2 ? L('Derrube o Cavaleiro sem Cabeça (à noite)', 'Bring down the Headless Horseman (at night)') : L('Siga as marcas de casco em brasa', 'Follow the burning hoofprints'); }
  target() { return this.d.s === 2 ? (this.foe ? this.foe.pos : this.prints[2]) : this.prints[Math.min(2, this.d.n || 0)]; }

  log() {
    const out = [L('Um cavaleiro sem cabeça passa por Borgo à noite, e Radu jura que o cavalo usa ferraduras feitas por ele, encomendadas há cem anos ao seu bisavô.', 'A headless rider passes through Borgo at night, and Radu swears the horse wears his shoes, ordered a hundred years ago from his great-grandfather.')];
    if (this.d.n >= 1) out.push(L('As marcas vão da ponte para o sul.', 'The marks go south from the bridge.'));
    if (this.d.s >= 2) out.push(L('Ele investe em linha reta: sair da frente e deixar que ele acerte uma árvore. A lâmina devolve as abóboras. Sem o cavalo, ele continua a pé.', 'He charges in a straight line: step aside and let him hit a tree. The blade sends the pumpkins back. Without the horse, he goes on on foot.'));
    if (this.done) out.push(L('O cavaleiro caiu. O cavalo ficou parado, sem saber para onde ir. Levei uma ferradura.', 'The rider fell. The horse stood still, not knowing where to go. I took a horseshoe.'));
    return out;
  }

  update() {
    const { G } = this;
    if (this.foe && !this.foe.dying && !G.enemies.list.includes(this.foe)) this.foe = null;
    if (this.d.s !== 2 || this.foe || G.player.dead || !G.isNight || G.enemies.boss || dist(this.prints[2], G.player.pos) > 34) return;
    this.foe = G.campaign.spawnFoe({ type: ['horseman', 'butcher', 'vampire'], name: L('O Cavaleiro sem Cabeça', 'The Headless Horseman'), hp: 1 }, this.prints[2].x, this.prints[2].z - 16, 4);
    G.hud.message(L('O CAVALEIRO SEM CABEÇA', 'THE HEADLESS HORSEMAN'), L('Saia da frente. Deixe que ele encontre uma árvore.', 'Step aside. Let him find a tree.'), 3.5);
    sfx.howl(this.foe.pos);
  }

  topics(id) {
    if (id !== 'radu') return [];
    if (this.d.s === 0 && this.due) return [{ text: L('Que cara é essa?', 'Why the long face?'), run: async (t) => {
      await t.say(L('Ouvi cascos ontem. Ferro meu, eu conheço o som: três tempos e um arrasto. Só que ferrei esse cavalo no papel. O pedido é do meu bisavô.', 'I heard hooves last night. My iron, I know the sound: three beats and a drag. Except I only shod that horse on paper. The order is from my great-grandfather’s day.'));
      if (await t.ask(L('Abri a porta. O cavaleiro virou para me olhar. Não tinha com quê.', 'I opened the door. The rider turned to look at me. He had nothing to do it with.'), [L('Vou atrás dele.', 'I will go after him.'), L('Tranque a porta e reze.', 'Bolt the door and pray.')])) return t.say(L('Já faço os dois.', 'I already do both.'));
      this.go(1, { n: 0 });
      await t.say(L('Ele deixa brasa onde pisa, depois da ponte. E escute: ele investe às cegas, coitado, falta-lhe a cabeça. Fique na frente de uma árvore e saia na hora.', 'He leaves embers where he treads, past the bridge. And listen: he charges blind, poor thing, for want of a head. Stand before a tree and step aside in time.'));
    } }];
    if (this.done) return [{ text: L('Achei a sua ferradura.', 'I found your horseshoe.'), run: (t) => t.say(L('Fique. Meu bisavô nunca recebeu por ela. Considere quitado.', 'Keep it. My great-grandfather was never paid for it. Consider it settled.')) }];
    return [];
  }
}

// --- 6. the pages of Van Helsing's journal (it starts by itself with the first one found)
class Pages extends Tale {
  init() {
    this.id = 'paginas';
    this.name = L('O Diário de Van Helsing', "Van Helsing's Journal");
    this.last = 2;
    this.finds = PAGES.map((p, i) => this.story.find({ x: p.at[0], z: p.at[1], build: paper, secret: true, verb: L('Ler a página', 'Read the page'), on: () => !this.story.data.pages.includes(i), use: () => this.take(i) }));
  }

  take(i) {
    const got = this.story.data.pages;
    got.push(i);
    this.go(got.length >= PAGES.length ? 2 : 1);
    this.note(PAGES[i].title, PAGES[i].text);
    this.story.later(() => {
      this.G.hud.toast(`✎ ${L('Página', 'Page')} ${got.length}/${PAGES.length}`);
      this.reward({ souls: 8, xp: 0.12, relic: got.length === 4 ? 'lanterna' : got.length === PAGES.length ? 'espelho' : null });
    });
  }

  hint() { return `${L('Páginas perdidas', 'Lost pages')} ${this.story.data.pages.length}/${PAGES.length}`; }
  target() { return null; }
  log() {
    const n = this.story.data.pages.length;
    return [L(`Van Helsing espalhou o diário pelo vale. Achei ${n} de ${PAGES.length} páginas.`, `Van Helsing scattered his journal across the valley. I have found ${n} of ${PAGES.length} pages.`), this.done ? L('O diário está completo. No fundo da capa havia um espelho.', 'The journal is complete. Inside the cover there was a mirror.') : L('A lista de páginas ao lado diz onde procurar.', 'The list of pages on the next tab says where to look.')];
  }
  topics(id) {
    if (id !== 'anselmo' || !this.d.s) return [];
    return [{ text: L('Conheceu Van Helsing?', 'Did you know Van Helsing?'), run: (t) => t.say(this.done ? L('Então ele escreveu até o fim. Rezo por ele. Agora rezo por você também, caso queira começar um diário.', 'So he wrote to the very end. I pray for him. Now I pray for you too, in case you mean to start a journal.') : L('Dormiu na sacristia três noites. Perguntava demais e bebia de menos. Deixou papéis por todo canto: ao lado de tudo que o assustou.', 'He slept in the sacristy for three nights. He asked too much and drank too little. He left papers everywhere: beside everything that frightened him.')) }];
  }
}

export const TALES = [Matei, Andrei, Bells, Flowers, Rider, Pages];

// ------------------------------------------------------------------ what everyone says, chapter by chapter
const HELLO = {
  ilinca: [L('O senhor é o caçador? Achei que seria mais alto.', 'You are the hunter? I thought you would be taller.'), L('Teço de noite para não ouvir.', 'I weave at night so as not to hear.')],
  anselmo: [L('Entre na luz, meu filho. É a única coisa de graça aqui.', 'Step into the light, my child. It is the only free thing here.'), L('Deus o acompanhe. Alguém tem que acompanhar.', 'God go with you. Someone has to.')],
  radu: [L('Fale alto. O martelo me levou um ouvido.', 'Speak up. The hammer took one of my ears.'), L('Lâmina cega mata o dono.', 'A dull blade kills its owner.')],
  dochia: [L('Sente. Não, aí não, aí é o gato.', 'Sit. No, not there, that is the cat.'), L('Você cheira a cripta, menino.', 'You smell of crypt, child.')],
  nicu: [L('Boa noite. Tenho uma vaga boa, com sombra.', 'Good evening. I have a nice plot, with shade.'), L('Cuidado onde pisa. Eu acabei de alisar.', 'Mind your step. I just smoothed that over.')],
  matei: [L('Olha! É ele! É o da espada!', "Look! It's him! The one with the sword!")],
  andrei: [L('A corda range para o seu lado, caçador.', 'The rope creaks your way, hunter.')],
};
const NEWS = {
  ilinca: [
    L('Acenderam as fogueiras uma vez, no tempo da minha mãe. Passamos o inverno. Acenda de novo.', "They lit the bonfires once, in my mother's day. We lived through the winter. Light them again."),
    L('Teci onze mortalhas este mês. A lã boa acabou, agora vai a de meia.', 'I have woven eleven shrouds this month. The good wool is gone, now it is sock wool.'),
    L('O moleiro não compra mais fio. O moleiro não faz mais nada, aliás. Só uiva.', 'The miller no longer buys thread. The miller no longer does anything, in fact. He only howls.'),
    L('Fui batizada naquela abadia. As irmãs cantavam. Ontem ouvi as três, e tranquei a janela.', 'I was christened in that abbey. The sisters sang. Last night I heard all three, and I locked the window.'),
    L('A lua está da cor da lã de Matei. Não gosto.', "The moon is the color of Matei's wool. I do not like it."),
    L('Volte. Não é um pedido.', 'Come back. That is not a request.'),
  ],
  anselmo: [
    L('Três fogueiras, três orações, uma aldeia. A conta sempre fechou assim.', 'Three bonfires, three prayers, one village. The sum always worked out that way.'),
    L('Os túmulos foram profanados por dentro. Reflita sobre isso, e depois não reflita mais.', 'The tombs were profaned from the inside. Think on that, and then think no more.'),
    L('O Alfa vinha à missa. Sentava no fundo e saía antes da comunhão. Eu devia ter estranhado.', 'The Alpha used to come to mass. He sat at the back and left before communion. I should have wondered.'),
    L('As noviças eram minhas alunas. Quando apagar as velas, diga o nome delas: Ana, Ioana, Smaranda.', 'The novices were my pupils. When you snuff the candles, say their names: Ana, Ioana, Smaranda.'),
    L('Lua de sangue. O livro diz para não sair. O livro também diz que alguém sai.', 'A blood moon. The book says not to go out. The book also says that someone does.'),
    L('Ele já foi um príncipe que rezava. Não tenha pena. Mas saiba.', 'He was once a prince who prayed. Do not pity him. But know it.'),
  ],
  radu: [
    L('Segure o golpe até a lâmina brilhar. Aí solte. Bruto quebra guarda, jeitinho não.', 'Hold the blow until the blade shines. Then let go. Brute force breaks a guard, finesse does not.'),
    L('Esqueleto se desmancha e se monta de novo. Bata outra vez no que sobrou.', 'A skeleton falls apart and puts itself together again. Hit what is left once more.'),
    L('O Alfa tem o couro de ferro. Canse ele primeiro. Quando a postura quebra, é a sua vez.', 'The Alpha has a hide of iron. Wear him down first. When his poise breaks, it is your turn.'),
    L('Prata eu derreti toda. Até a colher do padre. Não conte.', 'I melted all the silver. Even the priest’s spoon. Do not tell him.'),
    L('Os altares bebem ferro também. Não encoste a lâmina muito tempo.', 'The altars drink iron too. Do not rest the blade on them for long.'),
    L('É a melhor lâmina que já passou pela minha mão. Traga ela de volta. E você junto.', 'It is the best blade that ever passed through my hands. Bring it back. And yourself with it.'),
  ],
  dochia: [
    L('Erva verde com vermelha, na barriga da cobra. Quer dizer: no estômago vazio. Cura tudo.', "Green herb with red, on a snake's belly. I mean: on an empty stomach. Heals everything."),
    L('Meu segundo marido se levantou da cova. Mandei deitar de novo. Falta firmeza nessa gente.', 'My second husband rose from his grave. I told him to lie back down. People these days lack firmness.'),
    L('Lobo não entra onde tem fogo. E homem que vira lobo? Também não. Continua sendo homem para o que não presta.', 'A wolf will not go near fire. And a man who turns into one? He will not either. He stays a man in all the wrong ways.'),
    L('Quando a moça de branco encher o peito, você rola. Rola feio, mas rola.', 'When the girl in white fills her lungs, you roll. Roll ugly, but roll.'),
    L('Vi uma lua assim em menina. No dia seguinte éramos metade.', 'I saw a moon like this as a girl. The next day we were half as many.'),
    L('Coma alguma coisa antes de matar o Conde.', 'Eat something before you kill the Count.'),
  ],
  nicu: [
    L('Os da fogueira queimam bem. Os meus, úmidos, fazem fumaça.', 'The ones by the bonfire burn well. Mine, being damp, just smoke.'),
    L('Três túmulos verdes. Eu não enterro ninguém verde. Isso é coisa de fora.', 'Three green tombs. I do not bury anyone green. That is the work of outsiders.'),
    L('Há degraus sob o cemitério. Eu conto minhas covas, caçador. Aquilo não é meu.', 'There are steps beneath the cemetery. I count my graves, hunter. That one is not mine.'),
    L('A abadia nunca me chamou para enterrar freira. Achei que elas eram muito saudáveis.', 'The abbey never called me to bury a nun. I thought they were very healthy.'),
    L('Cavei uma a mais, por via das dúvidas. Não é para o senhor. Bom, é.', 'I dug one extra, just in case. It is not for you. Well, it is.'),
    L('Se vencer, me traga o caixão dele. Madeira boa.', 'If you win, bring me his coffin. Good wood.'),
  ],
  matei: [L('Eu sei o segredo do golpe pesado. Segura, segura, SEGURA, e solta. Não conta pra ninguém.', "I know the secret of the heavy blow. Hold, hold, HOLD, and let go. Don't tell anyone.")],
  andrei: [L('De cima da forca se vê o vale inteiro. É a única vantagem.', 'From the gallows you can see the whole valley. It is the only advantage.')],
};
const BYE = {
  ilinca: L('Feche bem o casaco.', 'Button up that coat.'), anselmo: L('Vá com Deus. Volte com notícias.', 'Go with God. Come back with news.'), radu: L('Hum.', 'Hm.'),
  dochia: L('Vá, vá. E coma!', 'Go on, go on. And eat!'), nicu: L('Até logo. Ou até mais tarde. Um dos dois.', 'See you soon. Or later. One of the two.'), matei: L('Tchau! Mata um por mim!', 'Bye! Kill one for me!'), andrei: L('Eu não vou a lugar nenhum.', 'I am not going anywhere.'),
};

const RESPEC = 60;

// what each one can do for the hunter: { text, run }, or null
const SERVICE = {
  radu: (story) => ({ text: L('Quero ver a forja.', 'Show me the forge.'), run: async (t) => { t.after = () => story.G.openPanel(story.forge); } }),
  anselmo: (story) => ({ text: L('Quero me confessar. (refazer os dons)', 'I wish to confess. (choose gifts again)'), run: async (t) => {
    const { save, campaign } = story.G, n = Object.values(save.perks || {}).reduce((a, b) => a + b, 0);
    if (!n) return t.say(L('Você ainda não recebeu dom nenhum. Confesse alguma coisa pequena e vá dormir.', 'You have received no gifts yet. Confess something small and go to bed.'));
    if (await t.ask(L(`Deus desfaz o que deu, e dá outra vez. Seus ${n} dons, por ${RESPEC} almas. Quer mesmo?`, `God unmakes what he gave, and gives again. Your ${n} gifts, for ${RESPEC} souls. Are you sure?`), [L('Quero.', 'I am.'), L('Melhor não.', 'Better not.')])) return t.say(L('Também é sabedoria.', 'That too is wisdom.'));
    if (!campaign.spend(RESPEC)) return t.say(L('Faltam almas. Até o perdão anda caro.', 'Not enough souls. Even forgiveness is dear these days.'));
    save.perks = {};
    save.picks = (save.picks || 0) + n;
    campaign.offer = null;
    campaign.refreshStats();
    campaign.checkpoint(false);
    sfx.bless();
    return t.say(L('Está feito. Escolha melhor desta vez. Ou pior, mas com convicção.', 'It is done. Choose better this time. Or worse, but with conviction.'));
  } }),
  nicu: (story) => (story.G.crypt?.st?.king ? { text: L('O mausoléu está quieto agora.', 'The mausoleum is quiet now.'), run: (t) => t.say(L('Então era ele, esse tempo todo. Eu achava que eram os canos. Depois lembrei que não temos canos.', 'So it was him, all this time. I thought it was the pipes. Then I remembered we have no pipes.')) }
    : { text: L('Que porta é aquela no mausoléu?', 'What is that door in the mausoleum?'), run: async (t) => {
      await t.say(L('Abre sozinha à noite, educada, como quem espera visita. Lá embaixo tem mais morto do que eu enterrei, e eu faço questão da contagem certa. Não desço.', 'It opens by itself at night, politely, as if expecting company. There are more dead down there than I ever buried, and I am particular about the count. I do not go down.'));
      await t.say(L('Se for, leia o que está escrito nas paredes. O rei deixou instruções para tudo. Menos para o que importava.', 'If you go, read what is written on the walls. The king left instructions for everything. Except for what mattered.'));
    } }),
  dochia: (story) => (story.tale.flores.done ? { text: L('Tem remédio hoje?', 'Any remedy tonight?'), run: async (t) => {
    const { G } = story, d = story.data;
    if (d.brew === G.night) return t.say(L('Um por noite! Remédio demais vira sopa.', 'One a night! Too much remedy turns into soup.'));
    if (!G.inv.add('mixGR')) return t.say(L('Onde vai pôr, no chapéu? Esvazie os bolsos primeiro.', 'Where will you put it, in your hat? Empty your pockets first.'));
    d.brew = G.night;
    G.campaign.checkpoint(false);
    sfx.pickup();
    return t.say(L('Tome. O gosto é horrível, por isso funciona.', 'Here. It tastes awful, that is why it works.'));
  } } : null),
};

// a conversation with anyone: what they have to say about each story, the news, what they can do
export async function chatter(id, t, story) {
  const { save } = story.G, ch = Math.min(5, save.chapter), hello = HELLO[id];
  let text = hello[Math.floor(Math.random() * hello.length)];
  for (;;) {
    const opts = story.tales.flatMap((x) => x.topics(id));
    const service = SERVICE[id]?.(story);
    if (service) opts.push(service);
    opts.push({ text: L('O que se diz por aqui?', 'What is the word around here?'), run: (k) => k.say(NEWS[id][ch] ?? NEWS[id][0]) });
    opts.push({ text: L('Até mais.', 'Farewell.') });
    const o = opts[await t.ask(text, opts.map((x) => x.text))];
    if (!o.run) return t.say(BYE[id]);
    await o.run(t);
    if (t.after || !story.people[id].shown || story.tale.matei.lead) return undefined;
    text = L('Mais alguma coisa?', 'Anything else?');
  }
}
