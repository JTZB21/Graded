import { expect, it } from 'vitest';
import { act } from './actions';
import { createGame } from './creation';
import { billing, fightDamage, fightPower, matchCard, winChance, winsBout } from './fight';
import { Rng } from './random';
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
  expect(winChance(advantage,.5)).toBeGreaterThan(70);
  expect(winChance(0,.5)).toBe(50);
  expect(winChance(-3,1)).toBeGreaterThan(winChance(-3,0));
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

it('matches exact odds across all possible rolls', () => {
  for (const edge of [-12,-6,-1,0,3,7,12]) for (const skill of [0,.5,1]) {
    let wins = 0;
    for (let i=1;i<=10;i++) for (let j=2;j<=10;j++) {
      const rng = new Rng(1);
      rng.int = lo => lo === 1 ? i : j;
      if (winsBout(edge,skill,rng)) wins++;
    }
    expect(winChance(edge,skill)).toBe(Math.round(100*wins/90));
  }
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
