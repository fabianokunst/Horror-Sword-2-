// Relics: what the side quests, the catacombs and the rarest creatures leave the hunter, each with a power of its own.
// Three can be worn at a time (journal, J). They live in save.relics { own, on } and survive a fall.
//   G.relics.grant(id)   the hunter found it     G.relics.has(id) / wears(id)     G.relics.toggle(id)
import * as THREE from 'three';
import { sfx } from './audio.js';
import { L } from './i18n.js';

export const WORN = 3;
export const RELICS = {
  medalha: { icon: '✝', name: L('Medalha de Matei', "Matei's Medal"), desc: L('Uma vez por noite, o golpe que o mataria deixa você de pé.', 'Once a night, the blow that would kill you leaves you standing.'), from: L('Presente de um menino que voltou para casa.', 'A gift from a boy who made it home.') },
  corda: { icon: '§', name: L('Corda do Enforcado', "Hanged Man's Rope"), desc: L('A esquiva perfeita paralisa quem atacou por 2 segundos.', 'A perfect dodge paralyses the attacker for 2 seconds.'), from: L('Ainda aperta quando a lua sobe.', 'It still tightens when the moon rises.') },
  anel: { icon: '○', name: L('Anel de Sorina', "Sorina's Ring"), desc: L('A cada 8 criaturas abatidas, recupera 15% da vida.', 'Every 8 creatures slain restore 15% of your health.'), from: L('Um noivado que nem a morte desfez.', 'A betrothal not even death undid.') },
  sino: { icon: '♪', name: L('Sino dos Mortos', 'Bell of the Dead'), desc: L('Ao subir a sequência de abates, um dobre atordoa as criaturas por perto.', 'When your kill streak rises, a toll stuns the creatures nearby.'), from: L('Fundido para lembrar aos mortos que eles estão mortos.', 'Cast to remind the dead that they are dead.') },
  flor: { icon: '❀', name: L('Flor da Lua', 'Moonflower'), desc: L('À noite, parado ou andando sem correr, sua vida se refaz aos poucos.', 'At night, standing or walking without running, you slowly mend.'), from: L('Só abre para quem sabe andar em silêncio.', 'It only opens for those who walk in silence.') },
  coroa: { icon: '♛', name: L('Coroa do Rei dos Ossos', 'Crown of the Bone King'), desc: L('Golpes finais e carregados que matam explodem em estilhaços de osso.', 'Finishers and charged blows that kill burst into shards of bone.'), from: L('Fria demais para a cabeça dos vivos.', 'Too cold for the heads of the living.') },
  ferradura: { icon: '∩', name: L('Ferradura em Brasa', 'Ember Horseshoe'), desc: L('Correr deixa um rastro de fogo.', 'Running leaves a trail of fire.'), from: L('Do cavalo que não precisava de cavaleiro com cabeça.', 'From the horse that never needed a rider with a head.') },
  espelho: { icon: '◈', name: L('Espelho Rachado', 'Cracked Mirror'), desc: L('Absorve um golpe inteiro. Leva 25 segundos para se refazer.', 'Takes one whole blow for you. It mends in 25 seconds.'), from: L('Van Helsing o usava para reconhecer visitas.', 'Van Helsing used it to recognise his visitors.') },
  palha: { icon: '✳', name: L('Coração de Palha', 'Heart of Straw'), desc: L('Com menos de 40% de vida, seus golpes causam +35% de dano.', 'Below 40% health your blows deal +35% damage.'), from: L('Bate. Ninguém sabe por quê.', 'It beats. No one knows why.') },
  lanterna: { icon: '☼', name: L('Lanterna do Coveiro', "Gravedigger's Lantern"), desc: L('Páginas perdidas e segredos aparecem no mapa.', 'Lost pages and secrets show on the map.'), from: L('Já iluminou mais covas do que caminhos.', 'It has lit more graves than roads.') },
};

const _v = new THREE.Vector3();

export class Relics {
  constructor(G) {
    this.G = G;
    const { bus, campaign, player, enemies, fx, hud } = G, on = (id) => this.wears(id);
    campaign.growth.push('relics');
    this.kills = 0;
    this.mirror = 0;
    this.trail = 0;
    this.saved = -1; // the night the medal was spent
    // what may stand between the hunter and a blow
    player.onHurt = (dmg) => {
      if (on('espelho') && this.mirror <= 0) {
        this.mirror = 25;
        sfx.shatter?.();
        fx.ring(player.pos, 0xc0e8ff, 2.4, 0.4);
        fx.burst(_v.copy(player.pos).setY(player.pos.y + 1.2), 0xd0f0ff, 22, { speed: 6, up: 3, life: 0.5, size: 0.12 });
        return false;
      }
      if (on('medalha') && dmg >= player.hp && this.saved !== G.night) {
        this.saved = G.night;
        player.hp = player.maxHp * 0.3;
        sfx.bless();
        fx.ring(player.pos, 0xffe080, 5, 0.6);
        for (const e of enemies.near(player.pos, 6)) enemies.daze(e, 1.6);
        hud.toast(L('✝ A medalha de Matei se aquece: você ainda está de pé', "✝ Matei's medal grows warm: you are still standing"));
        return false;
      }
      return undefined;
    };
    bus.on('kill', ({ e, by }) => {
      if (on('anel') && ++this.kills >= 8) { this.kills = 0; player.heal(player.maxHp * 0.15); fx.ring(player.pos, 0xff6080, 2, 0.4); }
      if (on('coroa') && (by === 'finisher' || by === 'heavy')) G.hazards.blast({ x: e.pos.x, z: e.pos.z, r: 3.4, dmg: 1.6 * player.stats.swordMul, color: 0xe8e0c8, spark: 0xffffff, by: 'blast' });
    });
    bus.on('perfect', ({ e }) => { if (e && on('corda')) enemies.daze(e, 2); });
    bus.on('streak', () => {
      if (!on('sino')) return;
      sfx.bell(1);
      fx.ring(player.pos, 0xc0d0ff, 7, 0.5);
      for (const e of enemies.near(player.pos, 7)) enemies.daze(e, 1.4);
    });
    // (a poisoned or burning hunter is out of the medal's reach: only blows count)
  }

  get data() { return (this.G.save.relics ??= { own: [], on: [] }); }
  has(id) { return this.data.own.includes(id); }
  wears(id) { return this.data.on.includes(id); }

  start() { this.kills = this.mirror = 0; this.saved = -1; }

  grant(id) {
    const d = this.data, r = RELICS[id];
    if (!r || d.own.includes(id)) return false;
    d.own.push(id);
    const worn = d.on.length < WORN;
    if (worn) d.on.push(id);
    this.G.campaign.keep('relics');
    sfx.tale?.();
    this.G.hud.message(`${r.icon} ${r.name}`, r.desc, 5);
    if (!worn) this.G.hud.toast(L('Relíquia guardada no diário: três é o máximo que se usa', 'Relic kept in the journal: three is the most you can wear'));
    return true;
  }

  toggle(id) {
    const d = this.data;
    if (!d.own.includes(id)) return false;
    if (d.on.includes(id)) d.on.splice(d.on.indexOf(id), 1);
    else if (d.on.length < WORN) d.on.push(id);
    else return false;
    this.G.campaign.keep('relics');
    return true;
  }

  // what the blade's damage is multiplied by right now (main.js)
  damage() { const p = this.G.player; return this.wears('palha') && p.hp < p.maxHp * 0.4 ? 1.35 : 1; }

  update(dt, { isNight }) {
    const p = this.G.player;
    if (this.mirror > 0) this.mirror -= dt;
    if (p.dead) return;
    if (isNight && this.wears('flor') && !p.sprinting && !p.attack && !p.roll) p.heal(dt * 1.4);
    if (this.wears('ferradura') && p.sprinting && p.grounded && !p.swimming && (this.trail -= dt) <= 0) {
      this.trail = 0.28;
      this.G.hazards.pool({ kind: 'fire', x: p.pos.x - Math.sin(p.facing) * 1.2, z: p.pos.z - Math.cos(p.facing) * 1.2, r: 0.9, dur: 2.2, dps: 5, hurts: 'creatures' });
    }
  }
}
