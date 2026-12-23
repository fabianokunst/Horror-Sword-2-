// Elite powers: every elite creature carries one of these, so each of them asks for a different answer. The color is the
// glow around its body and the name shows over its head (combattext.js). Hooks, all optional and called by enemies.js:
//   apply(e, en)            when it is born                 update(e, dt, en, player)   every frame it can act
//   onHit(e, info, en)      before a blow counts: may change info.dmg, or return false to shrug it off entirely
//   onStrike(e, en, player) its blow landed on the hunter   onDie(e, en)
import * as THREE from 'three';
import { groundAt } from './world.js';
import { sfx } from './audio.js';
import { L } from './i18n.js';

const chest = (e) => e.pos.clone().setY(e.pos.y + (e.T.center ?? 1.1 * (e.T.scale || 1)));

export const AFFIXES = {
  veloz: {
    name: L('VELOZ', 'SWIFT'), color: 0x50ffb0, from: 0,
    apply(e) { e.speedMul *= 1.45; e.windup = e.T.windup * 0.8; },
  },
  vampirico: {
    name: L('SANGUESSUGA', 'LEECHING'), color: 0xff2050, from: 0,
    onStrike(e, en) {
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.25);
      en.fx.burst(chest(e), 0xff2050, 18, { speed: 3, up: 4, gravity: -1, life: 0.6, size: 0.14 });
    },
  },
  explosivo: {
    name: L('EXPLOSIVO', 'VOLATILE'), color: 0xff8020, from: 0,
    onDie(e, en) {
      const x = e.pos.x, z = e.pos.z, dmg = e.dmg;
      en.hazards?.warn({ x, z, r: 3.6, t: 1.1, color: 0xff7010, onLand: () => en.hazards.blast({ x, z, r: 3.6, dmg: 5 * en.mods.hp, hurt: dmg * 1.2 }) });
    },
  },
  blindado: {
    name: L('BLINDADO', 'ARMORED'), color: 0xb8c8e0, from: 1,
    // plates that only heavy blows, Artes and thrown weapons break at a useful pace; bare underneath
    apply(e) { e.plate = e.maxHp * 0.6; e.poiseMax += 3; },
    onHit(e, info, en) {
      if (!(e.plate > 0)) return;
      const strong = /heavy|plunge|finisher|art|blast|throw/.test(info.by);
      e.plate -= info.dmg * (strong ? 2 : 0.6);
      en.fx.burst(chest(e), 0xd8e4ff, strong ? 10 : 5, { speed: 6, up: 3, life: 0.3, size: 0.09 });
      if (e.plate > 0) { info.dmg *= 0.25; sfx.clang?.(e.pos); return; }
      en.fx.burst(chest(e), 0xb8c8e0, 30, { speed: 7, up: 6, life: 0.8, size: 0.18 });
      en.onText?.(e, L('ARMADURA QUEBRADA', 'ARMOR BROKEN'), 0xd8e4ff);
      sfx.shatter?.(e.pos);
      if (e.auraGlow) e.auraGlow.visible = false;
    },
  },
  gelido: {
    name: L('GÉLIDO', 'CHILLING'), color: 0x70d8ff, from: 1,
    apply(e) { e.iceT = 2; },
    onStrike(e, en, player) { player.slow(2.2, 0.5); },
    update(e, dt, en, player) {
      if ((e.iceT -= dt) > 0 || Math.hypot(player.pos.x - e.pos.x, player.pos.z - e.pos.z) > 14) return;
      e.iceT = 4.5;
      en.hazards?.pool({ x: e.pos.x, z: e.pos.z, r: 2.6, dur: 5, kind: 'ice' });
    },
  },
  peconhento: {
    name: L('PEÇONHENTO', 'VENOMOUS'), color: 0x80f030, from: 1,
    apply(e) { e.poolT = 1; },
    update(e, dt, en, player) {
      if (e.T.fly || (e.poolT -= dt) > 0 || Math.hypot(player.pos.x - e.pos.x, player.pos.z - e.pos.z) > 16) return;
      e.poolT = 1.6;
      en.hazards?.pool({ x: e.pos.x, z: e.pos.z, r: 1.5, dur: 4.5, kind: 'poison', dps: 5 * en.mods.dmg });
    },
    onDie(e, en) { en.hazards?.pool({ x: e.pos.x, z: e.pos.z, r: 3, dur: 7, kind: 'poison', dps: 6 * en.mods.dmg }); },
  },
  tormenta: {
    name: L('TORMENTOSO', 'STORMBORN'), color: 0xa080ff, from: 2,
    apply(e) { e.boltT = 2; },
    update(e, dt, en, player) {
      if ((e.boltT -= dt) > 0 || player.dead) return;
      if (Math.hypot(player.pos.x - e.pos.x, player.pos.z - e.pos.z) > 18) { e.boltT = 0.5; return; }
      e.boltT = 3.6;
      const { x, z } = player.pos, dmg = e.dmg;
      en.hazards?.warn({
        x, z, r: 2.4, t: 1, color: 0xa080ff, owner: e,
        onLand: () => {
          const y = groundAt(x, z);
          en.fx.lightning(new THREE.Vector3(x + 2, y + 16, z - 2), new THREE.Vector3(x, y, z), 0xd8d0ff, 0.35);
          sfx.zap?.({ x, z });
          en.hazards.blast({ x, z, r: 2.4, hurt: dmg, color: 0xa080ff, spark: 0xffffff, from: e, quiet: true });
        },
      });
    },
  },
  invocador: {
    name: L('INVOCADOR', 'SUMMONER'), color: 0xd060ff, from: 2,
    onHit(e, info, en) {
      if (e.called || e.hp - info.dmg > e.maxHp * 0.55) return;
      e.called = true;
      for (let i = 0; i < 3; i++) en.spawn(i ? 'ghoul' : 'bat', e.pos.x, e.pos.z, 3, 6, { arrive: i ? 'grave' : null, elite: false });
      en.onText?.(e, L('INVOCA AJUDA', 'CALLS FOR HELP'), 0xd060ff);
      sfx.bless?.();
    },
  },
  espectral: {
    name: L('ESPECTRAL', 'PHASING'), color: 0xc0a0ff, from: 3,
    apply(e) { e.slipT = 0; },
    // slips aside from every other blow of the bare sword; can't while its poise is broken or it is stunned
    onHit(e, info, en) {
      if (e.slipT > 0 || e.broken > 0 || e.frozen > 0 || !/sword|bolt|thrust/.test(info.by)) return;
      e.slipT = 1.8;
      const p = chest(e), s = Math.random() < 0.5 ? 1 : -1;
      en.fx.burst(p, 0xc0a0ff, 18, { speed: 3, up: 2, gravity: 0, life: 0.6, size: 0.18 });
      e.pos.x += -info.dirZ * 3 * s + info.dirX;
      e.pos.z += info.dirX * 3 * s + info.dirZ;
      en.world?.collide(e.pos, e.T.radius);
      en.fx.burst(chest(e), 0xc0a0ff, 18, { speed: 3, up: 2, gravity: 0, life: 0.6, size: 0.18 });
      en.onText?.(e, L('ERROU', 'MISS'), 0xc0a0ff);
      sfx.blink?.(e.pos);
      return false;
    },
    update(e, dt) { if (e.slipT > 0) e.slipT -= dt; },
  },
  protetor: {
    name: L('PROTETOR', 'WARDING'), color: 0xffd060, from: 2,
    apply(e) { e.wardT = 0; },
    // the others around it take less than half the damage while it stands (enemies.js reads e.ward)
    update(e, dt, en) {
      if ((e.wardT -= dt) > 0) return;
      e.wardT = 0.4;
      for (const o of en.near(e.pos, 8, e)) if (!o.T.boss) { o.ward = 0.6; en.fx.burst(chest(o), 0xffd060, 1, { speed: 0.5, up: 1.5, gravity: 0, life: 0.5, size: 0.1 }); }
    },
  },
};

// one that suits the creature; `chapter` counts from 0 and keeps the harsher ones for later
export function rollAffix(type, chapter = 0) {
  const pool = Object.keys(AFFIXES).filter((k) => AFFIXES[k].from <= chapter && !(k === 'veloz' && type === 'bat'));
  return pool[Math.floor(Math.random() * pool.length)];
}
