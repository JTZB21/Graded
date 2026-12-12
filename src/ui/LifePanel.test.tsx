import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createGame } from '../engine/creation';
import { ensureLife } from '../engine/life';
import { log } from '../engine/state';
import { LifePanel } from './LifePanel';
import { PlayScreen } from './PlayScreen';

it('renders the financial ledger, old-save defaults and escaped names', () => {
  const s = createGame({ age: 30, seed: 44, powered: 'baseline' });
  ensureLife(s).savings = 1234;
  s.character.people = [{ id: 'heir', name: '<script>Child</script>', relation: 'child', alive: true, born: 2020, bond: 80, moments: 0 }];
  const html = renderToStaticMarkup(<LifePanel state={s} onChange={() => {}} />);
  expect(html).toContain('$1,234'); expect(html).toContain('Estate beneficiary');
  expect(html).toContain('&lt;script&gt;'); expect(html).not.toContain('<script>Child');
  delete s.character.life;
  expect(renderToStaticMarkup(<LifePanel state={s} onChange={() => {}} />)).toContain('Credit score');
});

it('renders wellbeing on Home and offers legacy only after death', () => {
  const s = createGame({ age: 30, seed: 44, powered: 'baseline' });
  const render = () => renderToStaticMarkup(<PlayScreen testing={false} toggleTesting={() => {}} state={s} onChange={() => {}} onNew={() => {}} />);
  expect(render()).toContain('Happiness'); expect(render()).toContain('Stress');
  s.character.people = [{ id: 'heir', name: 'Test Child', relation: 'child', alive: true, born: 2020, bond: 80, moments: 0 }];
  expect(render()).not.toContain('Continue as Test Child');
  s.character.alive = false; expect(render()).toContain('Continue as Test Child');
});

it('recaps a completed powered life and handles saves without a death entry or heir', () => {
  const s = createGame({ age: 30, name: 'Test Graded', seed: 44, powered: { category: 'KIN', rank: 'B' } });
  s.character.alive = false;
  const render = () => renderToStaticMarkup(<PlayScreen testing={false} toggleTesting={() => {}} state={s} onChange={() => {}} onNew={() => {}} />);
  expect(render()).toContain('Test Graded has died.');
  log(s, 'death', 'You die of your injuries at 30.');
  const html = render();
  expect(html).toContain('Life summary');
  expect(html).toContain('You die of your injuries at 30.');
  expect(html).toContain('Kinetic · Rank B');
  expect(html).toContain('Start a new life');
  expect(html).not.toContain('Continue as');
  expect(html).not.toContain('Age up +1 year');
});
