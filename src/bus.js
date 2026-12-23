// Game events for the systems around the core (relics, contracts, omens, kill streak, encounters...). Whoever makes
// something happen emits it here; nobody needs to know who listens. Events and what they carry:
//   kill { e, by }        a creature fell; by: 'sword' | 'finisher' | 'thrust' | 'plunge' | 'heavy' | 'bolt' | 'art' |
//                         'throw' | 'blast' | 'zap' | 'fire' | 'sun' | ''
//   hit { e, dmg, by }    damage dealt to a creature          break { e }     its poise broke
//   hurt { dmg }          the hunter was struck               perfect { e }   perfect dodge
//   deflect { n }         shots sent back with the blade      soul { }        a soul collected
//   nightfall { night }   dawn { night }                      place { p }     first visit to a landmark
//   chapter { n, step }   a chapter (or its next step) began  chapterdone { n }
//   run { save }          a hunt was loaded (start of play)   death { }
//   rest { }              prayed at a shrine                  smash { kind, x, z }  something breakable broke
//   chest { }             a chest was opened                  encounter { id, ok }  an encounter ended
//   streak { n, tier }    the kill streak reached a new tier  coffin { c }    a coffin was destroyed
//   heard { e, x, z }     a listener goes after a noise       escape { e }    a thief got away with the loot
//   crypt { inside }      into the catacombs, or out of them  cryptking { }   the Bone King sleeps
export class Bus {
  constructor() { this.map = new Map(); }

  // returns a function that removes the listener
  on(type, fn) {
    let a = this.map.get(type);
    if (!a) this.map.set(type, (a = []));
    a.push(fn);
    return () => { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
  }

  emit(type, data) {
    const a = this.map.get(type);
    if (a) for (let i = 0; i < a.length; i++) a[i](data);
  }
}
