import { expect, it } from 'vitest';
import { act, availableActions, ENERGY } from './actions';
import { cheatFields, edited, legal, powerMode, presets, restore, testLife } from './cheats';
import { maxHealth } from './state';

it('tests the same match with and without powers without changing the checkpoint', () => {
  const original = testLife(25, 42);
  const powered = edited(original, powerMode('Powered'));
  expect(powered.rngState).toBe(original.rngState);
  expect(act(powered, 'fight', 1).character.strain).toBeGreaterThan(0);
  expect(act(original, 'fight', 1).character.strain).toBe(0);
  expect(original).toEqual(testLife(25, 42));
  const faded = edited(powered, powerMode('Faded'));
  expect(faded.character.license).toBe('none');
  expect(edited(faded, powerMode('Powered')).character.powers).toEqual(powered.character.powers);
  expect(edited(faded, powerMode('Baseline')).character).toMatchObject({ graded: false, powers: [], grade: null });
});

it('bounds numeric edits and respects age health caps and old saves', () => {
  const s = testLife(80, 1);
  delete s.character.life;
  const fields = Object.values(cheatFields(s)).flat();
  for (const f of fields) {
    f.set(Infinity);
    f.set(f.max + 1);
  }
  expect(s.character.body).toBe(10);
  expect(s.character.life).toMatchObject({ credit: 850 });
  expect(s.character.health).toBe(maxHealth(s.character));
  const healed = edited(s, restore);
  expect(healed.energy).toBe(ENERGY);
  expect(healed.character.strain).toBe(0);
  expect(healed.character.health).toBeLessThan(100);
});

it('allows repeated tests while preserving real fight restrictions', () => {
  const jailed = edited(testLife(25, 2), legal['Jail for a year']);
  expect(availableActions(jailed).some(a => a.id === 'fight')).toBe(false);
  const free = edited(jailed, legal.Release);
  free.energy = 0;
  expect(act(edited(free, presets['Reset limits']), 'fight').energy).toBe(ENERGY - 2);
  expect(() => act(testLife(10, 2), 'fight')).toThrow();
});
