import { expect, it, vi } from 'vitest';
import { act } from './actions';
import { createGame } from './creation';
import { choose, offer } from './decisions';
import { EVENT_CHANCE, EVENTS, purseEvent } from './events';
import type { Exchange } from './fight';
import { Rng } from './random';
import { advance } from './time';
import { ringside } from './writer/ringside';
import { exportCode, importCode, migrate } from '../save';

it('keeps the offered stray through a save, including old cat prompts', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const s = createGame({seed, age: 89});
    offer(s,new Rng(seed),'stray-pet');
    const kind = s.pending!.petKind!;
    seen.add(kind);
    expect(s.pending!.text).toContain(kind);
    expect(choose(importCode(exportCode(s))!,'keep').character.pet?.kind).toBe(kind);
    expect(choose(s,'shelter').character.pet).toBeFalsy();
    if (kind === 'cat') {
      delete s.pending!.petKind;
      expect(choose(migrate(s),'keep').character.pet?.kind).toBe('cat');
    }
  }
  expect(seen.size).toBe(2);
});

it('explains a rare natural death at 19 even when injured earlier that month', () => {
  const s = createGame({age:19,seed:42,powered:'baseline'});
  s.character.health = 71;
  const spy = vi.spyOn(Rng.prototype,'chance');
  try {
    s.character.born = { year: s.date.year - 19, month: 1 };
    const endMonth = {age:19,focus:'rest' as const,year:s.date.year,month:2};
    const accident = EVENTS.find(e => e.id === 'hero-fight')!;
    const accidentRoll = vi.spyOn(Rng.prototype,'weighted').mockReturnValue(accident);
    spy.mockImplementation(p => p === .001 / 12 || p === .3 || p === EVENT_CHANCE);
    const end = advance(s,1,'rest').state;
    expect(accidentRoll).toHaveBeenCalled();
    expect(end.character.health).toBeGreaterThan(0);
    expect(end.character.health).toBeLessThan(71);
    s.character.health = 1;
    accident.run(s,new Rng(1),endMonth);
    expect(s.log.at(-1)?.text).not.toMatch(/walk away|stitches/);
    expect(end.character.alive).toBe(false);
    expect(end.log.find(l => l.kind === 'death')?.text).toMatch(/Later that month.*(heart condition|meningitis).*19/);
  } finally { vi.restoreAllMocks(); }
});

it('avoids consecutive identical surge calls and preserves commentary on reload', () => {
  const s = createGame({age:25,seed:43,powered:{rank:'C',category:'SPA'}});
  const turns: Exchange[] = [];
  let previous = '';
  for (let i=0;i<12;i++) {
    turns.push({move:'surge',rival:'jab',dealt:20,taken:9});
    const line = ringside(s,turns,false,false);
    expect(line).not.toBe(previous);
    expect(ringside(migrate(s),turns,false,false)).toBe(line);
    previous = line;
  }
  expect(ringside(s,turns,false,true)).toMatch(/count|rival/);
});

it('connects a first win to bills and one later favour without duplicating money', () => {
  const s = createGame({age:16,seed:42,background:'working class',powered:{rank:'X'}});
  s.testOpponent = {rank:'Baseline',grade:'I'};
  const winner = act(s,'fight');
  const next = advance(migrate(winner),1,'rest').state;
  expect(next.pending?.id).toBe('first-purse');
  const id = next.pending!.about;
  const paid = choose(migrate(next),'help');
  expect(paid.character.money).toBe(next.character.money - 450);
  expect(paid.character.people!.find(p=>p.id===id)!.bond).toBeGreaterThanOrEqual(next.character.people!.find(p=>p.id===id)!.bond);
  const rng = new Rng(1);
  paid.character.money = -300;
  purseEvent(paid,rng);
  purseEvent(paid,rng);
  expect(paid.character.money).toBe(-150);
  expect(paid.character.purseStory).toBeUndefined();
  const saved = choose(next,'save');
  expect(saved.character.life!.savings).toBe(next.character.life!.savings + 450);
  expect(saved.character.money).toBe(next.character.money - 450);
  expect(choose(next,'keep').character.money).toBe(next.character.money);
});

it('respects small balances, absent relatives and money already spent', () => {
  const s = createGame({seed:4,age:23});
  s.character.people = [];
  s.character.money = 25;
  s.character.purseStory = {amount:300};
  expect(purseEvent(s,new Rng(1))).toBe(true);
  expect(s.pending!.options.map(o=>o.id)).toEqual(['save','keep']);
  expect(choose(s,'save').character.money).toBe(0);
  s.pending = null;
  s.character.money = -100;
  expect(purseEvent(s,new Rng(1))).toBe(false);
  expect(s.character.money).toBe(-100);
  expect(s.character.purseStory).toBeUndefined();
});
