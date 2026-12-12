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
  const opponentPower = opponent.rank === 'Baseline' ? undefined : { rank: opponent.rank, category };
  return { player, opponent, powerGap, physical, rivalPhysical, opponentPower };
}

export function fightDamage(base: number, gap: number) {
  return Math.round(base * (1 - clamp(gap * .05, -.5, .8)));
}

export const MOVES = {
  jab:     { name: 'Jab', cost: -3, hint: 'Quick hit' },
  heavy:   { name: 'Haymaker', cost: 7, hint: 'Heavy hit' },
  guard:   { name: 'Guard', cost: -9, hint: 'Block 75%+' },
  surge:   { name: 'Power surge', cost: 11, hint: 'Scales with power' },
  flurry:  { name: 'Flurry', cost: 6, hint: 'Breaks guard' },
  counter: { name: 'Counter', cost: 8, hint: 'Reflect half' },
  finish:  { name: 'Finisher', cost: 14, hint: 'Target ≤ 40% HP' },
};
export type Move = keyof typeof MOVES;
export type Training = Partial<Record<Move, number>>;
export const moveIds = Object.keys(MOVES) as Move[];
export const LIMIT = 15;
const levels = [0, 2, 5, 10, 18];
export const level = (xp: Training, id: Move) => levels.filter(n => (xp[id] ?? 0) >= n).length;
export const nextLevel = (xp: Training, id: Move) => levels[level(xp,id)];
const requirements: Partial<Record<Move, [Move, number]>> = {
  flurry: ['jab', 2], counter: ['guard', 2], finish: ['heavy', 3],
};
export function locked(id: Move, xp: Training, power: number) {
  if (id === 'surge' && !power) return 'Needs active power above 0';
  const req = requirements[id];
  if (req && level(xp,req[0]) < req[1]) return MOVES[req[0]].name + ' Lv ' + req[1];
}

function stats(physical: number, power: number, health = 100) {
  const maxHp = 68 + physical * 5 + Math.min(power,30);
  const maxSp = 16 + physical;
  return { physical, power, maxHp, maxSp, hp: Math.round(maxHp * (.65 + .35 * health / 100)), sp: maxSp };
}
type Stats = ReturnType<typeof stats>;
export interface Exchange { move: Move; rival: Move; dealt: number; taken: number }

function intent(rival: Stats, rng: Rng): Move {
  if (rival.sp < 7) return rng.chance(.7) ? 'guard' : 'jab';
  if (rival.power && rival.sp >= 11 && rng.chance(.25)) return 'surge';
  return rng.pick(['heavy','heavy','jab','jab','guard'] as const);
}

function hit(who: Stats, move: Move, lv: number, roll: number) {
  if (move === 'guard' || move === 'counter') return 0;
  const base = { jab: 5, heavy: 15, surge: 16, flurry: 11, finish: 30 }[move];
  const scale = move === 'surge' ? 1.6 : move === 'jab' ? .45 : .85;
  return Math.round(base + who.physical + who.power * scale + roll + (lv - 1) * 2);
}

function guard(hit: number, move: Move, incoming: Move, lv: number) {
  if (move === 'counter') return Math.ceil(hit / 2);
  if (move !== 'guard' || incoming === 'flurry') return hit;
  return Math.round(hit * (.25 - .04 * (lv - 1)));
}

export function blockedMove(id: Move, xp: Training, you: Stats, rival: Stats) {
  return locked(id,xp,you.power) ?? (you.sp < MOVES[id].cost ? 'Low SP'
    : id === 'finish' && rival.hp > rival.maxHp * .4 ? 'Target above 40%' : undefined);
}

function automatic(you: Stats, rival: Stats, next: Move, xp: Training): Move {
  const options: Move[] = ['finish'];
  if (next === 'guard') options.push('flurry');
  if (next === 'surge') options.push('counter');
  options.push('surge','heavy',you.sp < 4 && next === 'heavy' ? 'guard' : 'jab');
  return options.find(id => !blockedMove(id,xp,you,rival))!;
}

// Replay at most 15 choices from the unchanged pre-fight seed. Autosaves only
// need the choices. No turn can roll again between the preview and settlement.
export function bout(s: GameState, moves = s.fightTurns ?? [], auto = false) {
  const card = matchCard(s);
  const you = stats(card.physical, fightPower(card.player), s.character.health);
  const rival = stats(card.rivalPhysical, fightPower(card.opponent));
  const rng = new Rng(s.rngState ^ 0x76a945b);
  const xp = { ...s.character.moveXP };
  const history: Exchange[] = [];
  let next = intent(rival,rng);
  while (history.length < LIMIT && you.hp && rival.hp) {
    const move = moves[history.length] ?? (auto ? automatic(you,rival,next,xp) : undefined);
    if (!move) break;
    if (!moveIds.includes(move) || blockedMove(move,xp,you,rival)) throw new Error('Move unavailable');
    const lv = level(xp,move);
    const incoming = hit(rival,next,1,rng.int(-3,3));
    const attack = move === 'counter' ? Math.floor(incoming/2) + (incoming ? (lv-1)*2 : 0)
      : hit(you,move,lv,rng.int(-3,3));
    const dealt = Math.min(rival.hp,guard(attack,next,move,1));
    rival.hp -= dealt;
    const answered = rival.hp > 0 || move === 'counter';
    const taken = answered ? Math.min(you.hp,guard(incoming,move,next,lv)) : 0;
    you.hp -= taken;
    you.sp = Math.min(you.maxSp,you.sp - MOVES[move].cost);
    if (answered) rival.sp = Math.min(rival.maxSp,rival.sp - MOVES[next].cost);
    history.push({ move, rival: next, taken, dealt });
    xp[move] = Math.min(levels.at(-1)!, (xp[move] ?? 0) + 1);
    next = intent(rival,rng);
  }
  if (moves.length > history.length) throw new Error('Invalid fight history');
  const done = !you.hp || !rival.hp || history.length === LIMIT;
  const won = done && you.hp * rival.maxHp > rival.hp * you.maxHp;
  const progress = moveIds.flatMap(id => {
    const before = s.character.moveXP ?? {};
    if (locked(id,before,you.power) && !locked(id,xp,you.power)) return ['Learned ' + MOVES[id].name];
    return level(xp,id) > level(before,id) ? [MOVES[id].name + ' Lv ' + level(xp,id)] : [];
  });
  return { card, you, rival, next, history, xp, done, won, progress };
}
