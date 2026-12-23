// The last duel. Besides his claws, his mist and his blood orbs (enemies.js), the Count has tricks of his own, one at a
// time, and each asks for a different answer:
//   cape     a sweep all around him, for those who never leave his side: get out of the circle
//   rain     blood falls where the hunter stands, again and again: keep moving, or go and make him stop
//   lanes    (from the second phase on) the ground lights up in strips, first some, then the others: step across
//   mirrors  he hides among reflections of himself; reflections do not bleed, he does: strike the right one in time
//   drain    a thread of blood from the hunter's heart to his hand: cut it with a bolt or a blow, get out of reach or behind the fountain
//   dark     (in the third) the night closes in and he comes out of it three times: listen, and watch for the eyes
// Before the duel he has something to say, and it depends on what the hunter did in the valley (greet).
import * as THREE from 'three';
import { TYPES, registerCreature, centerY } from './enemies.js';
import { registerKind, vampire, pose, add } from './creatureanim.js';
import { smooth, clamp01 } from './anim.js';
import { glowSprite } from './ps1.js';
import { sfx, registerSfx, synth } from './audio.js';
import { L } from './i18n.js';

const TRICKS = {
  cape: { from: 1, dur: 1.5, tell: 0.85, ok: (d) => d < 5 },
  rain: { from: 1, dur: 3, tell: 0.7, ok: (d) => d > 3 },
  lanes: { from: 2, dur: 2.9, tell: 1.1, ok: () => true },
  mirrors: { from: 2, dur: 3.8, tell: 3.8, ok: () => true },
  drain: { from: 2, dur: 4.6, tell: 0.75, ok: (d) => d > 4 && d < 16 },
  dark: { from: 3, dur: 0, tell: 0, ok: () => true },
};
const REST = [, [6, 8], [4.5, 7], [3.2, 5]]; // seconds between two tricks, by phase
const BLOOD = 0xe01028, VIOLET = 0x8a2ad0, THREAD = 18;
const UP = new THREE.Vector3(0, 1, 0);
const rnd = (a, b) => a + Math.random() * (b - a);

registerSfx({
  thread(t, pos) { const o = synth.out(pos, 0.4); synth.osc(o, t, 'sawtooth', 58, 74, 0.5, 0.12, 0.05); synth.hiss(o, t, 0.4, 0.12); },
  whisper(t, pos) { const o = synth.out(pos, 0.7); synth.voice(o, t, [150, 130, 95], 0.7, 0.5, 'a', { v2: 'o', rough: 0.6, shift: 0.8 }); synth.hiss(o, t + 0.1, 0.5, 0.3); },
});

const CAPE = pose({ 'spine.y': 0.9, 'spine.x': 0.35, 'armL.x': -1.2, 'armL.z': 1.5, 'armR.x': -1.2, 'armR.z': -0.4, 'hips.py': -0.16, 'head.y': -0.5 });
const DRAIN = pose({ 'armR.x': -1.65, 'armR.z': 0.1, 'foreR.x': -0.1, 'handR.x': 0.5, 'armL.x': 0.5, 'armL.z': 0.4, 'spine.y': 0.3, 'spine.x': -0.15, 'head.x': -0.1 });
function anim(e, a, q, s, dt, time) {
  vampire(e, a, q, s, dt, time);
  if (s.act === 'cape') {
    const w = clamp01((e.move.t - e.move.tell) / 0.35); // coils, then the cloak goes all the way around
    add(q, CAPE, smooth(0, 0.3, s.k) * (1 - smooth(0.85, 1, s.k)));
    q.spin.y += w * Math.PI * 2;
    q.armR.z -= 1.1 * Math.sin(w * Math.PI);
  } else if (s.act === 'drain') {
    add(q, DRAIN, smooth(0, 0.12, s.k));
    q.handR.z += Math.sin(time * 9) * 0.15;
  }
}

export class Count {
  constructor(G) {
    this.G = G;
    this.greeted = false;
    this.dark = 0;
    this.shade = 0;
    Object.assign(TYPES.dracula, { think: (e, dt, c) => this.think(e, dt, c), onHit: (e, info) => this.onHit(e, info) });
    registerKind('dracula', anim);
    // a reflection: his shape, and nothing inside
    registerCreature('reflection', {
      ...TYPES.dracula, boss: false, blink: 0, burns: false, hp: 1, souls: 0, loot: 0,
      think: (e, dt, c) => this.mimic(e, dt, c), onHit: (e) => this.shatter(e, true),
    }, { anim });
    this.thread = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 5, 1, true), new THREE.MeshBasicMaterial({ color: 0xff2040, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.thread.visible = false;
    this.heart = glowSprite(0xff2040, 1.1, 0.8);
    this.heart.visible = false;
    G.scene.add(this.thread, this.heart);
  }

  start() { this.dark = this.shade = 0; this.last = null; this.cut(); }

  // ---------------------------------------------------------------- his mind (enemies.js calls it every free frame)
  think(e, dt, c) {
    if (e.stage !== e.seen) {
      // a new phase opens with what it brings
      e.trickCd = e.seen ? 0.4 : 5;
      e.next = e.stage === 2 ? 'mirrors' : e.stage === 3 ? 'dark' : null;
      e.seen = e.stage;
      this.dark = 0;
    }
    if (e.move) { e.move.t += dt; this[e.move.trick](e, e.move, dt, c); if (e.move && e.move.t >= e.move.dur) this.finish(e); return true; }
    if (e.atk >= 0 || e.cast > 0 || e.prep > 0 || e.dash) return false;
    if (this.dark > 0) return this.lurk(e, dt, c);
    if (c.player.dead || c.dist > 34 || (e.trickCd -= dt) > 0) return false;
    const can = Object.keys(TRICKS).filter((k) => TRICKS[k].from <= e.stage && k !== this.last && TRICKS[k].ok(c.dist));
    const id = e.next && TRICKS[e.next].ok(c.dist) ? e.next : can[Math.floor(Math.random() * can.length)];
    if (!id) return false;
    e.next = null;
    this.last = id;
    this.begin(e, id, c);
    return true;
  }

  begin(e, id, c) {
    const T = TRICKS[id], { enemies, hazards, player } = this.G;
    if (id === 'dark') { this.dark = 3; e.lurkT = 0.9; sfx.whisper(e.pos); this.G.hud.toast(L('A noite se fecha. Escute de onde ele vem', 'The night closes in. Listen for where he comes from')); return; }
    const pose = id === 'cape' || id === 'drain' ? id : 'cast';
    const M = enemies.begin(e, pose, T.dur + (id === 'rain' ? (e.stage - 1) * 0.8 : 0), T.tell, { trick: id, n: 0 });
    if (id === 'cape') hazards.warn({ x: e.pos.x, z: e.pos.z, r: 5.2, t: T.tell, color: BLOOD, owner: e, onLand: (h) => this.sweep(e, h) });
    if (id === 'lanes') {
      M.a = Math.atan2(c.dx, c.dz);
      M.at = { x: player.pos.x, z: player.pos.z };
    }
    if (id === 'mirrors') this.split(e, M);
  }

  finish(e) {
    if (e.move?.trick === 'mirrors') this.volley(e);
    e.move = null;
    e.trickCd = rnd(...REST[e.stage]);
    e.cd = Math.max(e.cd, 0.5);
    this.cut();
  }

  // the blow of an area: a roll at the last instant is a perfect dodge, like with any other
  land(e, h, dmg) {
    const { player, enemies, hazards } = this.G;
    enemies.strike(e, player, hazards.inside(h, player.pos), hazards.inside(h, player.pos, 1.2), e.dmg * dmg);
  }

  // --- cape
  cape() {}
  sweep(e, h) {
    this.land(e, h, 1);
    this.G.fx.ring(e.pos, BLOOD, 5.2, 0.35);
    this.G.fx.burst(e.pos.clone().setY(e.pos.y + 0.8), VIOLET, 40, { speed: 11, up: 1, gravity: 0, life: 0.45, size: 0.24 });
    sfx.blast?.(e.pos);
  }

  // --- rain
  rain(e, M, dt, c) {
    if (M.t < M.tell || M.t > M.dur - 0.6 || (M.gap = (M.gap ?? 0) - dt) > 0) return;
    M.gap = e.stage === 3 ? 0.3 : 0.44;
    const { hazards } = this.G, v = c.player.vel, lead = M.n++ % 2 ? 0.55 : 0, x = c.player.pos.x + v.x * lead, z = c.player.pos.z + v.z * lead;
    hazards.warn({
      x, z, r: 2.3, t: 0.95, color: BLOOD, owner: e,
      onLand: () => {
        hazards.blast({ x, z, r: 2.3, hurt: e.dmg * 0.7, color: 0xc00820, spark: 0xff4060 });
        if (e.stage === 3) hazards.pool({ x, z, r: 1.9, dur: 3, kind: 'blood' });
      },
    });
  }

  // --- lanes: strips of light, every other one, then those in between (and across, in his fury)
  lanes(e, M) {
    const waves = e.stage === 3 ? 3 : 2;
    if (M.n >= waves || M.t < 0.15 + M.n * 0.95) return;
    const n = M.n++, a = M.a + (n === 2 ? Math.PI / 2 : 0), dx = Math.sin(a), dz = Math.cos(a), { hazards, fx } = this.G;
    for (let i = -4; i <= 4; i++) {
      if (n < 2 && (i & 1) !== n) continue;
      if (n === 2 && i & 1) continue;
      const s = i * 3.6, x = M.at.x - dx * 19 + dz * s, z = M.at.z - dz * 19 - dx * s;
      hazards.warn({
        x, z, dx, dz, len: 38, w: 3.1, t: 1.05, color: BLOOD, owner: e,
        onLand: (h) => {
          this.land(e, h, 0.8);
          for (let k = 2; k < 38; k += 5) fx.burst({ x: x + dx * k, y: e.pos.y + 0.2, z: z + dz * k }, k % 2 ? BLOOD : 0xff6070, 4, { speed: 1.2, up: 10, gravity: -14, life: 0.5, size: 0.22 });
          if (!i || Math.abs(i) === 1) sfx.blast?.({ x: M.at.x, z: M.at.z });
        },
      });
    }
  }

  // --- mirrors
  split(e, M) {
    const { G } = this, p = G.player.pos, n = 4, a0 = Math.random() * Math.PI * 2, his = Math.floor(Math.random() * n);
    G.lock.release();
    this.mist(e.pos);
    this.others = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * Math.PI * 2, at = G.world.openSpot(p.x + Math.sin(a) * 7.5, p.z + Math.cos(a) * 7.5, 0.7, 5);
      if (!at) continue;
      if (i === his) { e.pos.x = at.x; e.pos.z = at.z; continue; }
      const o = G.enemies.spawnAt('reflection', at.x, at.z, { elite: false });
      Object.assign(o, { keep: true, life: M.dur, move: { id: 'cast', t: 0, dur: M.dur, tell: 0 } });
      this.others.push(o);
      this.mist(at);
    }
    this.mist(e.pos);
    sfx.whisper(p);
    if (!this.told) { this.told = true; G.hud.toast(L('Reflexos não sangram. Ache o verdadeiro!', 'Reflections do not bleed. Find the true one!')); }
  }

  mist(p) { this.G.fx.burst({ x: p.x, y: this.G.player.pos.y + 1.1, z: p.z }, VIOLET, 22, { speed: 3, up: 2, gravity: 1, life: 0.8, size: 0.24 }); }

  mirrors(e, M, dt) {
    // he is wounded, and it shows
    if ((M.drip = (M.drip ?? 0) - dt) > 0) return;
    M.drip = 0.07;
    const s = Math.sin(e.facing), c = Math.cos(e.facing), side = M.n++ % 2 ? 0.75 : -0.75;
    this.G.fx.burst({ x: e.pos.x + c * side + s * 0.2, y: e.pos.y + 2.4, z: e.pos.z - s * side + c * 0.2 }, 0xff1030, 2, { speed: 0.3, up: 0, gravity: -9, life: 0.75, size: 0.17, spread: 0.1 });
  }

  mimic(e, dt, c) {
    e.move.t += dt;
    if ((e.life -= dt) <= -1.5) this.shatter(e, false); // (forgotten: he fell, or changed phase, before they did)
    Object.assign(c, { mx: 0, mz: 0, speed: 0 });
    return true;
  }

  // struck: nothing but blood and bats
  shatter(e, struck) {
    if (e.gone) return false;
    e.gone = true;
    this.mist(e.pos);
    if (struck) {
      const { hazards } = this.G;
      sfx.shatter?.(e.pos);
      hazards.warn({ x: e.pos.x, z: e.pos.z, r: 3, t: 0.5, color: BLOOD, onLand: () => hazards.blast({ x: e.pos.x, z: e.pos.z, r: 3, hurt: e.dmg * 0.5, color: 0xc00820, spark: 0xff4060 }) });
      this.G.enemies.spawnAt('bat', e.pos.x, e.pos.z, { elite: false });
    }
    return false; // (no blow lands on a reflection)
  }

  scatter() { for (const o of this.others || []) this.shatter(o, false); this.others = null; }

  // nobody found him: they all throw at once
  volley(e) {
    const en = this.G.enemies;
    for (const o of this.others || []) if (!o.gone) en.shoot(o, { speed: 12, lead: 0.2, dmg: 0.8 });
    en.fireFan(e, this.G.player);
    this.scatter();
  }

  // --- drain
  drain(e, M, dt, c) {
    if (M.t < M.tell) return;
    const { G } = this, p = c.player, nav = G.enemies.nav;
    if (c.dist > THREAD || p.dead || (nav && !nav.los(e.pos.x, e.pos.z, p.pos.x, p.pos.z))) { this.snap(e, false); return; }
    const a = this.hand ??= new THREE.Vector3(), b = this.chest ??= new THREE.Vector3();
    a.set(e.pos.x + Math.sin(e.facing) * 0.8, centerY(e) + 0.45, e.pos.z + Math.cos(e.facing) * 0.8);
    b.set(p.pos.x, p.pos.y + 1.25, p.pos.z);
    this.thread.visible = this.heart.visible = true;
    this.thread.position.copy(a).lerp(b, 0.5);
    this.thread.scale.set(1 + 0.5 * Math.sin(M.t * 30), a.distanceTo(b), 1 + 0.5 * Math.sin(M.t * 30));
    this.thread.quaternion.setFromUnitVectors(UP, a.clone().sub(b).normalize());
    this.heart.position.copy(b);
    G.fx.burst(b.clone().lerp(a, Math.random()), 0xff2040, 1, { speed: 0.3, up: 0.2, gravity: 0, life: 0.35, size: 0.16, spread: 0.1 });
    if ((M.tick = (M.tick ?? 0) - dt) > 0) return;
    M.tick = 0.25;
    if (M.n++ % 2 === 0) sfx.thread(e.pos);
    if (!M.n || M.n === 1) G.hud.warn(L('Ele bebe o seu sangue! Corte o elo: besta, golpe ou a fonte entre vocês', 'He is drinking your blood! Cut the thread: a bolt, a blow or the fountain between you'));
    p.bleed(e.dmg * 0.085, 'blood');
    e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.006);
  }

  // the thread breaks; by a blow, it costs him his balance
  snap(e, struck) {
    this.cut();
    e.move = null;
    e.trickCd = rnd(...REST[e.stage]);
    if (!struck) return;
    this.G.hud.toast(L('✦ Elo cortado!', '✦ Thread cut!'));
    this.G.enemies.wear(e, 7);
  }

  cut() { this.thread.visible = this.heart.visible = false; }

  // --- dark: out of the night, three times
  lurk(e, dt, c) {
    if ((e.lurkT -= dt) > 0) return this.hold(c);
    this.dark--;
    const { G } = this, p = G.player.pos, a = rnd(0, Math.PI * 2), at = G.world.openSpot(p.x + Math.sin(a) * 8, p.z + Math.cos(a) * 8, 0.7, 4);
    if (at) { e.pos.x = at.x; e.pos.z = at.z; }
    e.hidden = false;
    sfx.whisper(e.pos);
    // the common lunge of the vampires (enemies.js), from wherever he is now
    Object.assign(e, { prep: 0.7, prepKind: 'lunge', tell: 0.25, lurkT: 0.75, cd: 0.8 });
    if (!this.dark) e.trickCd = rnd(...REST[3]);
    return this.hold(c);
  }

  hold(c) { c.mx = c.mz = c.speed = 0; return true; }

  // ---------------------------------------------------------------- struck
  onHit(e, info) {
    const M = e.move;
    if (M?.trick === 'mirrors') {
      info.dmg *= 1.6;
      e.move = null;
      this.scatter();
      e.trickCd = rnd(...REST[e.stage]);
      this.G.enemies.onText?.(e, L('DESMASCARADO', 'UNMASKED'), 0xffd060);
      this.G.enemies.wear(e, 99);
    } else if (M?.trick === 'drain' && M.t >= M.tell) this.snap(e, true);
  }

  update(dt) {
    const b = this.G.enemies.boss;
    if (!b || b.dying || b.broken > 0 || b.shield > 0) { this.cut(); if (this.others) this.scatter(); if (!b || b.dying) this.dark = 0; }
    this.shade += ((this.dark > 0 ? 1 : 0) - this.shade) * Math.min(1, dt * 3);
  }

  sky() {
    if (this.shade < 0.02) return;
    const f = this.G.scene.fog;
    f.near += (1 - f.near) * this.shade;
    f.far += (11 - f.far) * this.shade;
  }

  // ---------------------------------------------------------------- what he has to say; then `go`
  greet(go) {
    const { G } = this, d = G.story.data;
    if (this.greeted || d.count) return go();
    this.greeted = d.count = true;
    G.story.keep();
    const who = { name: L('Conde Drácula', 'Count Dracula'), model: 'dracula', pitch: 70 };
    G.story.talk.run(who, async (t) => {
      await t.say(L('Ah. O homem que apaga as minhas velas. Limpe os pés.', 'Ah. The man who puts out my candles. Wipe your feet.'));
      for (const x of this.gossip()) await t.say(x);
      const a = await t.ask(L('Tenho uma oferta. Faço uma por século. Fique com o vale. Eu fico com as noites.', 'I have an offer. I make one every century. You keep the valley. I keep the nights.'), [L('Não.', 'No.'), L('E Borgo?', 'And Borgo?'), L('Aceito.', 'I accept.')]);
      if (a === 0) await t.say(L('Claro que não. Vocês nunca aceitam. É por isso que ainda me divirto.', 'Of course not. You never accept. That is why I still enjoy it.'));
      else if (a === 1) await t.say(L('Borgo é a despensa, caçador. Ninguém negocia a despensa.', 'Borgo is the pantry, hunter. One does not bargain over the pantry.'));
      else {
        await t.say(L('...Mentiroso. Eu ouço o seu coração daqui.', '...Liar. I can hear your heart from here.'));
        await t.say(L('Mas foi a primeira resposta interessante em cem anos. Por ela, deixo você começar.', 'But it was the first interesting answer in a hundred years. For that, I will let you begin.'));
        G.blade.fill();
      }
    });
    G.story.later(go);
  }

  // two things he heard about the hunter, the most telling first
  gossip() {
    const { story, relics } = this.G, d = story.data, q = story.tale, out = [], add = (ok, text) => { if (ok) out.push(text); };
    const end = q.andrei.d.end;
    add(end === 'truth', L('Soube do ferreiro. A verdade dói mais do que a forca, não dói?', 'I heard about the smith. Truth hurts more than the gallows, does it not?'));
    add(end === 'secret', L('Você guarda segredo por um assassino. Já é meio caminho até mim.', 'You keep a secret for a murderer. That is already half the way to me.'));
    add(end === 'wrong', L('Deu o nome errado a um morto. Eu nunca erro nomes. Anoto todos.', 'You gave a dead man the wrong name. I never get names wrong. I write them all down.'));
    add(q.matei.done, L('O menino do cachecol vermelho. Ouvi o coração dele daqui. Rápido, como um passarinho.', 'The boy with the red scarf. I heard his heart from here. Quick, like a little bird.'));
    add(relics.has('coroa'), L('A coroa de Aurel. Ele me pediu uma única coisa, sabia? Eu cobrei trezentas. E ele pagou.', "Aurel's crown. He asked me for a single thing, did you know? I charged three hundred. And he paid."));
    add(d.saved > 2, L(`Você tirou ${d.saved} pessoas da estrada. Eu tinha ${d.saved} jantares marcados.`, `You took ${d.saved} people off the road. I had ${d.saved} dinners arranged.`));
    add(q.paginas.done, L('Leu o diário inteiro do velho? Então já sabe como acaba. Ele também achou que sabia.', 'You read the old man\'s whole journal? Then you know how it ends. So did he, he thought.'));
    add(!d.saved, L('Você passou por gente gritando na estrada e não parou. Vamos nos entender bem.', 'You walked past people screaming on the road and did not stop. We shall get along.'));
    return out.slice(0, 2);
  }

  // ---------------------------------------------------------------- after him: what became of everyone (victory screen)
  epilogue() {
    const { story } = this.G, d = story.data, q = story.tale, end = q.andrei.d.end, out = [];
    out.push(q.matei.done ? L('Matei cresceu. Ainda usa o cachecol azul, que agora mal dá a volta no pescoço.', 'Matei grew up. He still wears the blue scarf, though it barely goes around his neck now.')
      : L('Ilinca ainda deixa uma vela na janela, virada para a floresta.', 'Ilinca still leaves a candle in the window, facing the forest.'));
    if (end === 'truth') out.push(L('Radu fez uma cruz de ferro para o homem que enforcaram no lugar dele. Leva flores aos domingos.', 'Radu made an iron cross for the man they hanged in his place. He brings flowers on Sundays.'));
    else if (end === 'secret') out.push(L('Radu nunca contou. Dizem que martela até tarde para não ouvir a corda ranger.', 'Radu never told. They say he hammers until late so as not to hear the rope creak.'));
    else if (end === 'wrong') out.push(L('Na colina da forca, o vento ainda repete um nome que não é o certo.', 'On Gallows Hill the wind still repeats a name that is not the right one.'));
    if (this.G.relics.has('coroa')) out.push(L('Nas catacumbas, alguém apagou as velas de Sanda. O rei Aurel dorme, enfim, ao lado dela.', "In the catacombs, someone put out Sanda's candles. King Aurel sleeps at last, beside her."));
    if (q.sinos.done) out.push(L('Os quatro sinos tocam toda noite. Nicu diz que os mortos nunca foram tão educados.', 'The four bells ring every night. Nicu says the dead have never been so polite.'));
    if (q.flores.done) out.push(L('Baba Dochia plantou flores da lua na janela. Só abrem quando ninguém faz barulho.', 'Baba Dochia planted moonflowers on her windowsill. They only open when no one makes a sound.'));
    if (q.cavaleiro.done) out.push(L('Um cavalo sem dono pasta perto da ponte. Aceita maçãs, mas não sela.', 'A horse with no owner grazes near the bridge. It takes apples, but no saddle.'));
    if (q.paginas.done) out.push(L('O diário de Van Helsing está completo. A última página, em branco, é sua.', "Van Helsing's journal is complete. The last page, a blank one, is yours."));
    if (d.saved) out.push(d.saved === 1 ? L('Uma pessoa voltou da estrada por sua causa. Batizou o filho com o seu nome.', 'One person came back from the road because of you, and named a child after you.')
      : L(`${d.saved} pessoas voltaram da estrada por sua causa. A praça ficou pequena para a festa.`, `${d.saved} people came back from the road because of you. The square was too small for the feast.`));
    return out.slice(0, 6);
  }
}
