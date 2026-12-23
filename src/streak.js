// Kill streak: every creature that falls keeps it alive for a few seconds more. The longer it runs, the faster the
// Fúria bar fills and the more souls the creatures give; when it ends, a good one pays a bonus. It rewards pressing on
// into the next fight instead of waiting for the valley to come one creature at a time.
import { sfx } from './audio.js';
import { L } from './i18n.js';

const WINDOW = 7; // seconds to land the next kill
// n: kills; souls: extra souls per kill from here on; fury: extra Fúria per kill
export const TIERS = [
  { n: 5, name: L('MATANÇA', 'SLAUGHTER'), color: '#ffd860', souls: 0, fury: 4 },
  { n: 12, name: L('CARNIFICINA', 'CARNAGE'), color: '#ff9040', souls: 1, fury: 7 },
  { n: 25, name: L('FLAGELO', 'SCOURGE'), color: '#ff4060', souls: 1, fury: 10 },
  { n: 45, name: L('LENDA VIVA', 'LIVING LEGEND'), color: '#e0a0ff', souls: 2, fury: 14 },
];

export class Streak {
  constructor({ bus, hud, enemies, blade, campaign }) {
    Object.assign(this, { bus, hud, enemies, blade, campaign });
    this.window = WINDOW; // relics may stretch it
    this.n = 0;
    this.t = 0;
    this.tier = -1;
    this.best = 0;
    const el = (this.el = document.createElement('div'));
    el.id = 'streak';
    el.innerHTML = '<b></b><span></span><div class="sk-t"><div></div></div>';
    document.getElementById('hud')?.append(el);
    [this.elN, this.elName] = el.children;
    this.elT = el.querySelector('.sk-t > div');
    bus.on('kill', ({ e, by }) => { if (by !== 'sun') this.kill(e); });
    bus.on('run', () => this.end(false));
    bus.on('death', () => this.end(false));
  }

  kill(e) {
    this.n++;
    this.t = this.window;
    let tier = -1;
    TIERS.forEach((T, i) => { if (this.n >= T.n) tier = i; });
    if (tier >= 0) {
      const T = TIERS[tier];
      this.blade.gain(T.fury * 0.5);
      for (let i = 0; i < T.souls; i++) this.enemies.dropOrb(e.pos.x + Math.random() - 0.5, e.pos.z + Math.random() - 0.5);
      if (tier > this.tier) {
        this.tier = tier;
        sfx.streak?.(tier);
        this.bus.emit('streak', { n: this.n, tier });
        this.el.classList.remove('up');
        void this.el.offsetWidth; // restarts the pop animation
        this.el.classList.add('up');
      }
      this.elName.textContent = T.name;
      this.el.style.setProperty('--sk', T.color);
    }
    this.elN.textContent = `×${this.n}`;
    this.el.classList.toggle('show', this.n >= 3);
  }

  // the streak runs out: from the first tier on it is worth a few souls
  end(pay = true) {
    const { n } = this;
    this.best = Math.max(this.best, n);
    this.n = this.t = 0;
    this.tier = -1;
    this.el.classList.remove('show', 'up');
    this.elName.textContent = '';
    this.el.style.removeProperty('--sk');
    if (!pay || n < TIERS[0].n) return;
    const souls = Math.floor(n / 3);
    this.campaign.earn(souls);
    this.hud.toast(L(`Sequência de ${n} abates: +${souls} ✦`, `${n}-kill streak: +${souls} ✦`));
  }

  update(dt) {
    if (!(this.t > 0)) return;
    this.t -= dt;
    this.elT.style.width = `${Math.max(0, this.t / this.window) * 100}%`;
    if (this.t <= 0) this.end();
  }
}
