import type { Exchange } from '../fight';
import { Rng } from '../random';
import type { GameState } from '../types';
import { eligible, fill } from './writer';

function reaction(t: Exchange) {
  if (!t.dealt && !t.taken) return 'standoff';
  if (t.move === 'guard') return 'defense';
  if (t.move === 'counter') return 'counter';
  if (t.rival === 'guard') return t.move === 'flurry' ? 'break' : 'glance';
  if (t.move === 'surge') return 'power';
  return 'clean';
}

// Reconstruct the same commentary after a reload without touching the fight dice.
export function ringside(s: GameState, history: Exchange[], playerDown: boolean, rivalDown: boolean) {
  const rng = new Rng(s.rngState ^ 0x1ce);
  let previous = '';
  function line(scene: string) {
    const lines = eligible(s, 'act.fight.' + scene).map(t => fill(s,rng,t));
    const fresh = lines.filter(text => text !== previous);
    previous = rng.pick(fresh.length ? fresh : lines);
  }
  line('open');
  history.forEach((turn,i) => {
    if (i === history.length - 1 && (playerDown || rivalDown)) line(playerDown ? 'down' : 'ko');
    else line(reaction(turn));
  });
  return previous;
}
