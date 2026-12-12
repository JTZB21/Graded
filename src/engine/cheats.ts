import { ENERGY } from './actions';
import { createGame } from './creation';
import { GEAR_SLOTS, TOP_TIER } from './gear';
import { ensureLife } from './life';
import { clamp } from './rules';
import { addMonths, maxHealth } from './state';
import type { GameState } from './types';

export type Edit = (s: GameState) => void;

export function edited(state: GameState, edit: Edit) {
  const copy = structuredClone(state);
  edit(copy);
  return copy;
}

export function testLife(age: number, seed: number) {
  return createGame({ age: clamp(Math.round(age), 0, 90), startYear: 2026, seed, powered: 'baseline' });
}

export const restore: Edit = s => {
  s.energy = ENERGY;
  s.character.health = maxHealth(s.character);
  s.character.strain = 0;
  const l = ensureLife(s);
  l.happiness = 100;
  l.stress = 0;
};

export const powerMode = (mode: 'Baseline' | 'Powered' | 'Faded'): Edit => s => {
  const c = s.character;
  c.kindleAge = null;
  delete c.pendingPower;
  c.graded = mode !== 'Baseline';
  c.powersGone = mode === 'Faded';
  c.license = mode === 'Powered' ? (c.license === 'none' ? 'Civilian' : c.license) : 'none';
  if (!c.graded) {
    c.powers = [];
    c.grade = null;
    c.gradeProgress = c.strain = 0;
    c.masteryPotential = false;
  } else if (!c.powers.length) {
    c.powers = [{ rank: 'A', category: 'KIN', description: '' }];
    c.grade = 'I';
    c.gradeProgress = 0;
  }
};

export const presets: Record<string, Edit> = {
  'Full recovery': restore,
  'Max stats': s => {
    Object.assign(s.character, { body: 10, mind: 10, charm: 10, nerve: 10 });
    Object.assign(ensureLife(s).skills, { technical: 10, creative: 10, enterprise: 10 });
  },
  '+$1 million': s => { s.character.money += 1_000_000; },
  'Top gear': s => {
    for (const slot of GEAR_SLOTS) (s.character.gear ??= {})[slot] = TOP_TIER;
  },
  'Reset limits': s => {
    s.energy = ENERGY;
    ensureLife(s).used = {};
    delete s.character.raiseAskedYear;
    for (const p of s.character.people ?? []) { delete p.usedTurn; delete p.usedCount; }
  },
};

export const legal: Record<string, Edit> = {
  'Clear record': s => { s.character.record = []; },
  'Release': s => { s.character.inPrisonUntil = null; },
  'Jail for a year': s => { s.character.inPrisonUntil = addMonths(s.date, 12); },
};

// Field definitions bind only to a private draft. Numeric changes never advance the dice.
export function cheatFields(s: GameState) {
  const c = s.character;
  const l = ensureLife(s);
  function field<K extends string>(target: Partial<Record<K, number>>, key: K, label: string, min = 0, max = 100, fallback = 0) {
    return { label, min, max, value: target[key] ?? fallback, set(n: number) {
      if (Number.isFinite(n)) target[key] = clamp(Math.round(n), min, max);
    } };
  }
  return {
    'Vitals & attributes': [
      field(s, 'energy', 'Energy', 0, ENERGY, ENERGY), field(c, 'health', 'Health', 1, maxHealth(c)),
      field(c, 'strain', 'Strain'), field(l, 'stress', 'Stress'), field(l, 'happiness', 'Happiness'),
      ...(['body','mind','charm','nerve'] as const).map(k => field(c, k, k, 1, 10)),
      ...(['technical','creative','enterprise'] as const).map(k => field(l.skills, k, k, 0, 10)),
    ],
    'Money & credit': [
      field(c, 'money', 'Cash', -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER),
      ...(['savings','investments','debt'] as const).map(k => field(l, k, k, 0, Number.MAX_SAFE_INTEGER)),
      field(l, 'credit', 'Credit', 300, 850),
    ],
    'Reputation & gear': [
      field(c, 'fame', 'Fame', -100), field(c, 'infamy', 'Infamy', -100), field(c, 'streetCred', 'Street cred', -100),
      ...GEAR_SLOTS.map(k => field(c.gear ??= {}, k, k, 0, TOP_TIER)),
    ],
    'Relationships': (c.people ?? []).filter(p => p.alive && p.born <= s.date.year)
      .map(p => field(p, 'bond', p.name + ' · ' + p.relation)),
    'Replay': [field(s, 'rngState', 'Dice state', -2147483648, 2147483647)],
  };
}
