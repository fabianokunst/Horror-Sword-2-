// The hunter's journal (J): the stories in hand and finished, the lost pages, the relics found and which ones are worn.
import { RELICS, WORN } from '../relics.js';
import { sfx } from '../audio.js';
import { L } from '../i18n.js';
import { PAGES } from './tales.js';

const TABS = [['tales', L('Histórias', 'Stories')], ['pages', L('Páginas', 'Pages')], ['relics', L('Relíquias', 'Relics')]];

const el = (tag, id, parent, cls, text) => {
  const e = document.createElement(tag);
  if (id) e.id = id;
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  parent?.append(e);
  return e;
};

export class Journal {
  constructor(story) {
    this.story = story;
    this.G = story.G;
    this.tab = 0;
    this.sel = 0;
    this.el = el('div', 'journal', document.body, 'overlay hidden');
    const book = el('div', 'jrBook', this.el);
    const tabs = el('div', 'jrTabs', book);
    this.tabs = TABS.map(([, name], i) => {
      const b = el('button', null, tabs, null, name);
      b.addEventListener('click', () => this.go(i));
      return b;
    });
    const page = el('div', 'jrPage', book);
    this.list = el('div', 'jrList', page);
    this.text = el('div', 'jrText', page);
    this.keys = el('p', null, this.el, 'lu-keys desk-only', L('← → seção · ↑ ↓ escolher · Enter usar · J fechar', '← → section · ↑ ↓ choose · Enter use · J close'));
    const shut = el('button', null, this.el, 'secondary', L('FECHAR', 'CLOSE'));
    shut.addEventListener('click', () => { this.shut = true; });
    // phones have no J: the valley map carries a button to the journal (and controllers open it from there with Y)
    this.G.worldMap.onJournal = () => this.story.later(() => this.show());
    const map = document.getElementById('worldmap');
    if (map) {
      const b = el('button', 'jrBtn', map, 'secondary', L('DIÁRIO', 'JOURNAL'));
      b.addEventListener('click', (e) => { e.stopPropagation(); this.G.worldMap.tapped = true; this.story.later(() => this.show()); });
    }
  }

  show(tab) {
    if (tab != null) this.tab = tab;
    this.G.openPanel(this);
  }

  open() {
    this.shut = false;
    this.el.classList.remove('hidden');
    sfx.page();
    this.go(this.tab);
  }

  close() { this.el.classList.add('hidden'); sfx.page(); }

  go(i) {
    this.tab = (i + TABS.length) % TABS.length;
    this.sel = 0;
    this.fill();
  }

  // the entries of the open tab: { name, cls, show(box), use() }
  entries() {
    const { story, G } = this, d = story.data;
    if (TABS[this.tab][0] === 'tales') {
      const own = story.tales.filter((t) => t.d.s > 0);
      return own.sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0)).map((t) => ({
        name: t.name, cls: `${t.done ? 'done' : ''} ${story.followed === t ? 'on' : ''}`,
        show: (box) => {
          el('h3', null, box, null, t.name);
          for (const line of t.log()) el('p', null, box, null, line);
          if (!t.done && story.followed !== t) this.act(box, L('SEGUIR ESTA HISTÓRIA', 'FOLLOW THIS STORY'));
        },
        use: () => { if (!t.done) { d.follow = t.id; story.keep(); sfx.select(); } },
      }));
    }
    if (TABS[this.tab][0] === 'pages') return PAGES.map((p, i) => (d.pages.includes(i) ? {
      name: p.title, show: (box) => { el('h3', null, box, null, p.title); for (const x of p.text.split('\n')) el('p', null, box, null, x); },
    } : { name: `${L('Página perdida', 'Lost page')} ${i + 1}`, cls: 'done', show: (box) => { el('h3', null, box, null, '?'); el('p', null, box, null, p.hint); } }));
    const R = G.relics;
    return R.data.own.map((id) => ({
      name: `${RELICS[id].icon} ${RELICS[id].name}`, cls: R.wears(id) ? 'on' : '',
      show: (box) => {
        el('h3', null, box, null, RELICS[id].name);
        el('p', null, box, null, RELICS[id].desc);
        el('p', null, box, null, RELICS[id].from);
        const full = !R.wears(id) && R.data.on.length >= WORN;
        if (full) el('p', null, box, null, L(`Você já usa ${WORN} relíquias. Tire uma para usar esta.`, `You already wear ${WORN} relics. Take one off to wear this one.`));
        else this.act(box, R.wears(id) ? L('TIRAR', 'TAKE OFF') : L('USAR', 'WEAR'));
      },
      use: () => { if (R.toggle(id)) sfx.select(); else sfx.deny(); },
    }));
  }

  act(box, text) {
    const b = el('button', null, box, 'jr-act', text);
    b.addEventListener('click', () => this.use());
  }

  fill() {
    this.tabs.forEach((b, i) => b.classList.toggle('sel', i === this.tab));
    this.items = this.entries();
    this.list.replaceChildren();
    this.items.forEach((it, i) => {
      const b = el('button', null, this.list, it.cls, it.name);
      b.addEventListener('click', () => this.pick(i));
    });
    if (!this.items.length) {
      this.text.replaceChildren();
      el('p', null, this.text, null, this.tab === 2
        ? L('Nenhuma relíquia ainda. Elas ficam com quem resolve as histórias do vale.', "No relics yet. They come to those who see the valley's stories through.")
        : L('Nenhuma história ainda. Procure em Borgo quem tem um sinal sobre a cabeça.', 'No stories yet. In Borgo, look for whoever has a sign over their head.'));
    } else this.pick(Math.min(this.sel, this.items.length - 1));
  }

  pick(i) {
    const n = this.items.length;
    if (!n) return;
    this.sel = (i + n) % n;
    [...this.list.children].forEach((b, j) => b.classList.toggle('sel', j === this.sel));
    this.list.children[this.sel].scrollIntoView({ block: 'nearest' });
    this.text.replaceChildren();
    this.items[this.sel].show(this.text);
    this.text.scrollTop = 0;
  }

  use() {
    this.items[this.sel]?.use?.();
    this.fill();
  }

  handle(input) {
    if (this.shut) return false;
    const hit = (...k) => k.some((c) => input.hit(c));
    if (hit('ArrowLeft', 'KeyA')) this.go(this.tab - 1);
    if (hit('ArrowRight', 'KeyD')) this.go(this.tab + 1);
    if (hit('ArrowUp', 'KeyW')) this.pick(this.sel - 1);
    if (hit('ArrowDown', 'KeyS')) this.pick(this.sel + 1);
    if (hit('Enter', 'Space', 'KeyE')) this.use();
    return !hit('KeyJ', 'Escape', 'KeyC', 'Tab', 'Mouse2');
  }
}
