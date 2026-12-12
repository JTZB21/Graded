import { it, expect } from 'vitest';
import { createGame } from './creation';
import { addPerson } from './people';
import { Rng } from './random';
import { look, playerLook, personLook } from './appearance';
import { continueAsHeir } from './legacy';
import { migrate, exportCode, importCode } from '../save';

it('cosmetic choices leave game rolls, relatives and starting events intact', () => {
  const options = { seed: 28, age: 32 };
  const first = createGame(options);
  const custom = look('chosen');
  const second = createGame({ ...options, appearance: custom });
  expect(second.rngState).toBe(first.rngState);
  expect(second.log).toEqual(first.log);
  expect(second.character.people?.map(p => p.id)).toEqual(first.character.people?.map(p => p.id));
  expect(playerLook(second.character)).toEqual(custom);
  const back = importCode(exportCode(second))!;
  expect(back.character.appearance).toEqual(custom);
  expect(back.character.people).toEqual(second.character.people);
});

it('fills missing features consistently for legacy saves and freezes memorial ages', () => {
  const s = createGame({ seed: 75, age: 30 });
  delete s.character.appearance;
  for (const p of s.character.people!) delete p.appearance;
  s.character.people![0].alive = false;
  const first = migrate(s);
  expect(migrate(s)).toEqual(first);
  expect(first.rngState).toEqual(s.rngState);
  expect(s.character.appearance).toBeUndefined();
  expect(first.character.people!.every(p => p.appearance)).toBe(true);
  const age = first.character.people![0].ageAtDeath;
  first.date.year++;
  expect(migrate(first).character.people![0].ageAtDeath).toBe(age);
  expect(playerLook(first.character)).toEqual(playerLook(s.character));
});

it('children inherit from both parents and keep their look across succession', () => {
  const s = createGame({ seed: 93, age: 38 });
  s.character.people = [];
  const rng = new Rng(38);
  const other = addPerson(s,rng,'spouse',80,38);
  const keys = ['skin','face','iris','nose','eyes','color','mouth','brows'] as const;
  for (const key of keys) {
    s.character.appearance![key] = 0;
    other.appearance![key] = 1;
  }
  const child = addPerson(s,rng,'child',75,12);
  expect(new Set(keys.map(k => personLook(child)[k]))).toEqual(new Set([0,1]));
  const sibling = addPerson(s,rng,'child',70,10);
  s.character.alive = false;
  const heir = continueAsHeir(s,child.id);
  expect(playerLook(heir.character)).toEqual(personLook(child));
  expect(heir.character.people!.find(p => p.id === sibling.id)?.appearance).toEqual(sibling.appearance);
  expect(heir.character.people!.at(-1)?.appearance).toEqual(s.character.appearance);
});
