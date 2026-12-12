import { effective } from './gear';
import { Rng } from './random';
import { clamp, RANKS, type Grade, type Rank } from './rules';
import { rollCategory } from './state';
import type { GameState } from './types';

export type Fighter = { rank: Rank | 'Baseline'; grade: Grade };

// Raw power is nonlinear. F is cosmetic. Grade controls access to the ceiling.
// In particular B-IV (12) beats A-I (9) more often than not at equal skill.
const ceiling: Record<Fighter['rank'], number> = {
  Baseline: 0, F: 0, E: 1, D: 3, C: 7, B: 13, A: 20, S: 32, SS: 48, Ω: 70, X: 100,
};
const control: Record<Grade, number> = { I: .45, II: .65, III: .8, IV: .92, V: 1 };

export const fightPower = ({ rank, grade }: Fighter) => Math.round(ceiling[rank] * control[grade]);
export const billing = ({ rank, grade }: Fighter) => rank === 'Baseline' ? rank : rank + '-' + grade;

// A promoter mostly books similar ranks. Local competitors top out at A.
// Use a separate stream so reopening the sheet never rerolls the card or spends game dice.
export function matchCard(s: GameState) {
  const c = s.character;
  const rng = new Rng(s.rngState ^ 0x41d376ab);
  const player: Fighter = {
    rank: c.graded && !c.powersGone && c.powers.length ? c.powers[0].rank : 'Baseline',
    grade: c.grade ?? 'I',
  };
  const division = player.rank === 'Baseline' ? -1 : RANKS.indexOf(player.rank);
  const local = Math.min(division, RANKS.indexOf('A'));
  const offset = rng.pick([-2,-1,-1,-1,0,0,0,0,1,1,1,2]);
  const rank = RANKS[Math.min(local + offset, RANKS.indexOf('A'))] ?? 'Baseline';
  const grade = rng.pick(['I','II','II','III','III','IV'] as const);
  const opponent: Fighter = s.testOpponent ?? { rank, grade };
  const category = rollCategory(rng);
  const powerGap = fightPower(player) - fightPower(opponent);
  const physical = Math.round((effective(c,'body') + effective(c,'nerve')) / 2);
  const rivalPhysical = rng.int(4,7);
  const edge = physical - rivalPhysical + powerGap;
  const opponentPower = opponent.rank === 'Baseline' ? undefined : { rank: opponent.rank, category };
  return { player, opponent, powerGap, edge, opponentPower };
}

const timing = (skill: number) => Math.round((clamp(skill,0,1) - .5) * 6);
export function winChance(edge: number, skill: number) {
  // Count all 90 pairs of rolls in winsBout, including ties in the player's favour.
  let wins = 0;
  for (let roll = 1; roll <= 10; roll++) wins += clamp(roll + edge + timing(skill) - 1, 0, 9);
  return Math.round(100 * wins / 90);
}

export function winsBout(edge: number, skill: number, rng: Rng) {
  return edge + timing(skill) + rng.int(1,10) >= rng.int(2,10);
}

export function fightDamage(base: number, gap: number) {
  return Math.round(base * (1 - clamp(gap * .05, -.5, .8)));
}
