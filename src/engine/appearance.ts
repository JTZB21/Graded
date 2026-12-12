import { Rng } from './random';
import type { Character, Person } from './types';

export const features = {
  face: 12, skin: 16, hair: 60, color: 20, eyes: 16, iris: 10,
  brows: 12, nose: 10, mouth: 12, beard: 20, accessory: 30, outfit: 50, backdrop: 8,
};
export type Appearance = { [K in keyof typeof features]: number };
export const featureKeys = Object.keys(features) as (keyof Appearance)[];

function dice(key: string) {
  let n = 2166136261;
  for (const ch of key) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  return new Rng(n);
}

// Portrait randomness never consumes a gameplay roll.
export function look(key: string, saved?: Appearance): Appearance {
  const rng = dice(key);
  const a = {} as Appearance;
  for (const k of featureKeys) {
    const n = saved?.[k];
    a[k] = n !== undefined && Number.isInteger(n) && n >= 0 && n < features[k] ? n : rng.int(0, features[k] - 1);
  }
  if (!saved) {
    if (rng.chance(.75)) a.beard = 0;
    if (rng.chance(.55)) a.accessory = 0;
    if (rng.chance(.85)) a.color %= 13;
  }
  return a;
}

export const playerLook = (c: Character) => look(c.name + ':' + c.born.year, c.appearance);
export const personLook = (p: Person) => look(p.id, p.appearance);
const genes = ['skin', 'face', 'iris', 'nose', 'eyes', 'color', 'mouth', 'brows'] as const;

export function dressPerson(c: Character, p: Person) {
  if (p.appearance) return;
  const a = personLook(p);
  if (p.relation === 'mother') a.beard = 0;
  const family = c.people ?? [];
  const rng = dice('family:' + p.id);
  if (p.relation === 'child' || p.relation === 'sibling') {
    const child = p.relation === 'child';
    const dad = family.find(q => q.relation === 'father');
    const other = family.find(q => child ? q.relation === 'partner' || q.relation === 'spouse' : q.relation === 'mother');
    const first = child || !dad ? playerLook(c) : personLook(dad);
    const second = other ? personLook(other) : a;
    const offset = rng.int(0, genes.length - 1);
    genes.forEach((k, i) => {
      const fromFirst = i === offset || (i !== (offset + 1) % genes.length && rng.chance(.5));
      a[k] = fromFirst ? first[k] : second[k];
    });
  }
  p.appearance = a;
}

export function ensureLooks(c: Character, year: number) {
  c.appearance = playerLook(c);
  for (const p of c.people ?? []) {
    if (!p.alive) p.ageAtDeath ??= year - p.born;
    if (p.appearance) continue;
    if (p.relation === 'mother' || p.relation === 'father') {
      dressPerson(c, p);
      // Anchor alternating traits to the chosen player so both parents resemble them.
      genes.forEach((k, i) => {
        if (i % 2 === (p.relation === 'mother' ? 0 : 1)) p.appearance![k] = c.appearance![k];
      });
    }
  }
  for (const p of c.people ?? []) dressPerson(c, p);
}
