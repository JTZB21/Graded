import { expect, it } from 'vitest';
import { act } from './actions';
import { createGame } from './creation';
import { billing, fightDamage, fightPower, matchCard, bout, level, locked, LIMIT, type Move } from './fight';
import { RANKS, type Rank } from './rules';
import { migrate } from '../save';

function fighter(rank: Rank, seed = 42) {
  const s = createGame({ age: 25, seed, powered: { rank, category: 'KIN' } });
  Object.assign(s.character, { grade: 'III', body: 6, nerve: 6, money: 0, strain: 0 });
  return s;
}

it('honours the rank ceiling and the B-IV versus A-I mastery example', () => {
  const power = RANKS.map(rank => fightPower({ rank, grade: 'V' }));
  expect(power[0]).toBe(0);
  expect(power.slice(1).every((v,i) => v > power[i])).toBe(true);
  const advantage = fightPower({rank:'B',grade:'IV'}) - fightPower({rank:'A',grade:'I'});
  expect(advantage).toBe(3);
  expect(fightDamage(20,8)).toBeLessThan(fightDamage(20,-8));
});

it('previews the actual opponent without advancing the dice or saving overrides', () => {
  const s = fighter('C');
  const before = structuredClone(s);
  const card = matchCard(s);
  expect(matchCard(s)).toEqual(card);
  expect(s).toEqual(before);
  const result = act(s,'fight');
  expect(result.log[s.log.length].text).toContain(billing(card.opponent));
  expect(result.energy).toBe(4);
  s.testOpponent = {rank:'X',grade:'V'};
  expect(migrate(s).testOpponent).toBeUndefined();
  expect(matchCard(s).opponent.rank).toBe('X');
  s.character.powersGone = true;
  expect(matchCard(s).player.rank).toBe('Baseline');
});

it('spends SP, rejects unavailable moves and makes guard a reliable recovery turn', () => {
  const s = fighter('B');
  expect(() => bout(s,['flurry'])).toThrow();
  const first = bout(s,['heavy']);
  expect(first.you.sp).toBe(first.you.maxSp-7);
  const restored = bout(s,['heavy','guard']);
  expect(restored.you.sp).toBe(restored.you.maxSp);
  expect(() => bout(s,['surge','surge','surge'])).toThrow();
  expect(bout(s,Array<Move>(LIMIT).fill('guard')).done).toBe(true);
});

it('learns moves during a match and settles the saved choices once', () => {
  const s = fighter('C');
  s.testOpponent = {rank:'C',grade:'III'};
  s.fightTurns = ['jab','jab','flurry'];
  const preview = bout(s);
  expect(level(preview.xp,'jab')).toBe(2);
  expect(preview.progress).toContain('Learned Flurry');
  expect(bout(migrate({...s,testOpponent:undefined}))).toEqual(bout({...s,testOpponent:undefined}));
  const finish = bout(s,s.fightTurns,true);
  s.fightTurns = finish.history.map(t => t.move);
  const after = act(s,'fight');
  expect(after.fightTurns).toBeUndefined();
  expect(after.character.moveXP).toEqual(finish.xp);
  expect(after.character.money > 0).toBe(finish.won);
  expect(after.energy).toBe(4);
  expect(s.character.moveXP).toBeUndefined();
  expect(locked('counter',{guard:2},0)).toBeUndefined();
  expect(locked('finish',{heavy:5},0)).toBeUndefined();
  expect(locked('surge',{},0)).toBeTruthy();
});

it('changes actual outcomes against the same opponent and keeps rare ranks out of local draws', () => {
  const wins = [0,0,0];
  const ranks = new Set<string>();
  for (let seed=1;seed<=100;seed++) {
    const s = fighter('C',seed);
    ranks.add(matchCard(s).opponent.rank);
    expect(['S','SS','Ω','X']).not.toContain(matchCard(fighter('X',seed)).opponent.rank);
    s.testOpponent = { rank: 'C', grade: 'III' };
    (['D','C','B'] as const).forEach((rank,i) => {
      s.character.powers[0].rank = rank;
      if (act(s,'fight').character.money > 0) wins[i]++;
    });
  }
  expect(ranks.size).toBeGreaterThan(2);
  expect(wins[0]).toBeLessThan(wins[1]);
  expect(wins[1]).toBeLessThan(wins[2]);
});

it('raises damage with practice, caps XP and uses real stamina costs', () => {
  const s = fighter('B');
  const first = bout(s,['jab']);
  s.character.moveXP = {jab:18};
  const expert = bout(s,['jab']);
  expect(expert.history[0].dealt).toBeGreaterThan(first.history[0].dealt);
  expect(expert.xp.jab).toBe(18);
  expect(level(expert.xp,'jab')).toBe(5);
  expect(bout(s,['surge']).you.sp).toBe(first.you.maxSp - 11);
});

it('resumes the exact saved match and rejects unusable turn histories', () => {
  const s = fighter('D');
  s.fightTurns = ['heavy','guard','jab'];
  expect(bout(migrate(s))).toEqual(bout(s));
  expect(migrate({...s, fightTurns:['finish']}).fightTurns).toBeUndefined();
  expect(bout(s, s.fightTurns, true).history.slice(0,3)).toEqual(bout(s).history);
});
