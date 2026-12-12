import { useState } from 'react';
import { PortraitEditor, npcSubject, playerSubject } from './Portrait';
import { availableActions, energyOf } from '../engine/actions';
import { cheatFields, edited, legal, powerMode, presets, testLife, type Edit } from '../engine/cheats';
import { RENT } from '../engine/economy';
import { CATEGORIES, GRADES, RANKS } from '../engine/rules';
import { ageOf } from '../engine/state';
import type { GameState } from '../engine/types';

function Select<T extends string>({ label, value, options, change }: {
  label: string; value: T; options: readonly T[]; change: (value: T) => void;
}) {
  return <label>{label}<select value={value} onChange={e => change(e.target.value as T)}>
    {options.map(o => <option key={o} value={o}>{o in CATEGORIES ? CATEGORIES[o as keyof typeof CATEGORIES] : o}</option>)}
  </select></label>;
}

export function Cheats({ state, change, checkpoint, mark, exit, fight }: {
  state: GameState; change: (s: GameState) => void; checkpoint: GameState | null;
  mark: () => void; exit: () => void; fight: () => void;
}) {
  const [message, setMessage] = useState('');
  const c = state.character;
  const [target,setTarget] = useState('');
  const people = (c.people ?? []).filter(p => p.born <= state.date.year);
  const selected = people.find(p => p.id === target);
  const match = availableActions(state).find(a => a.id === 'fight');
  const draft = structuredClone(state);
  const groups = cheatFields(draft);
  function apply(edit: Edit, note: string) {
    change(edited(state, edit));
    setMessage(note);
  }
  const buttons = (set: Record<string, Edit>) => <div className="cheat-row">
    {Object.entries(set).map(([name, edit]) => <button className="pill small" key={name} onClick={() => apply(edit, name + ' applied')}>{name}</button>)}
  </div>;
  return <section className="card cheats">
    <div className="card-head"><h2>Cheat menu</h2><button className="pill small" onClick={exit}>Exit testing</button></div>
    <p className="hint">Temporary copy · Exit or reload to return to your original save.</p>
    <strong>{c.name} · Age {ageOf(state)} · {c.graded ? c.powersGone ? 'Faded' : 'Powered' : 'Baseline'}</strong>
    <p className="muted">HP {c.health} · Energy {energyOf(state)} · Strain {c.strain} · ${c.money.toLocaleString('en-US')}</p>
    <div className="cheat-row">
      <button className="pill small" onClick={() => { mark(); setMessage('Checkpoint saved for this session'); }}>Set checkpoint</button>
      <button className="pill small" disabled={!checkpoint} onClick={() => { change(structuredClone(checkpoint!)); setMessage('Checkpoint restored'); }}>Rewind</button>
    </div>
    <div role="status" className="muted">{message}</div>
    {c.alive && !state.pending ? <>
      {buttons(presets)}
      <details><summary>Portrait studio</summary>
        <label>Edit portrait<select value={selected?.id ?? ''} onChange={e => setTarget(e.target.value)}>
          <option value="">You · {c.name}</option>
          {people.map(p => <option key={p.id} value={p.id}>{p.name} · {p.relation}</option>)}
        </select></label>
        <PortraitEditor key={selected?.id ?? c.name} subject={selected ? npcSubject(state,selected) : playerSubject(state)}
          change={a => apply(s => {
            const who = selected ? s.character.people!.find(p => p.id === selected.id)! : s.character;
            who.appearance = a;
          }, 'Portrait updated')} />
      </details>
      <details open>
        <summary>Powers &amp; Fight Club</summary>
        <div className="cheat-grid">
          <Select label="Power status" value={!c.graded ? 'Baseline' : c.powersGone ? 'Faded' : 'Powered'}
            options={['Baseline','Powered','Faded'] as const} change={v => apply(powerMode(v), v)} />
          {c.graded && <>
            <Select label="Primary rank" value={c.powers[0].rank} options={RANKS} change={v => apply(s => { s.character.powers[0].rank = v; }, 'Rank updated')} />
            <Select label="Category" value={c.powers[0].category} options={Object.keys(CATEGORIES) as (keyof typeof CATEGORIES)[]} change={v => apply(s => { s.character.powers[0].category = v; }, 'Category updated')} />
            <Select label="Grade" value={c.grade!} options={GRADES} change={v => apply(s => {
              s.character.grade = v; s.character.gradeProgress = 0;
              if (v === 'V') s.character.masteryPotential = true;
            }, 'Grade updated')} />
            {!c.powersGone && <Select label="License" value={c.license} options={['none','Civilian','Utility','Vigilance','Strategic'] as const}
              change={v => apply(s => { s.character.license = v; }, 'License updated')} />}
          </>}
          <Select label="Opponent rank" value={state.testOpponent?.rank ?? 'Auto'} options={['Auto','Baseline',...RANKS] as const}
            change={rank => apply(s => {
              if (rank === 'Auto') delete s.testOpponent;
              else s.testOpponent = { rank, grade: s.testOpponent?.grade ?? 'II' };
            }, 'Opponent updated')} />
          {state.testOpponent && state.testOpponent.rank !== 'Baseline' &&
            <Select label="Opponent grade" value={state.testOpponent.grade} options={GRADES}
              change={grade => apply(s => { s.testOpponent!.grade = grade; }, 'Opponent updated')} />}
        </div>
        <button className="age-up" disabled={!match || !!match.disabled} onClick={fight}>Fight now</button>
        <small>{match ? match.disabled ?? 'Uses normal match rules and rewards.' : 'Requires age 16+ and release from jail.'}</small>
      </details>
      {Object.entries(groups).map(([name, fields]) => fields.length > 0 && <details key={name}>
        <summary>{name}</summary>
        <form key={JSON.stringify(fields)} onSubmit={e => {
          e.preventDefault();
          const values = new FormData(e.currentTarget);
          fields.forEach((field, i) => field.set(Number(values.get(String(i)))));
          change(draft);
          setMessage(name + ' updated');
        }}>
          <div className="cheat-grid">
            {fields.map(({ label, value, min, max }, i) => <label key={i}>{label}
              <input type="number" name={String(i)} min={min} max={max} required defaultValue={value} />
            </label>)}
          </div>
          <button className="pill active">Apply {name.toLowerCase()}</button>
        </form>
      </details>)}
      <details><summary>District &amp; law</summary>
        <Select label="District" value={c.district} options={Object.keys(RENT) as (keyof typeof RENT)[]} change={v => apply(s => { s.character.district = v; }, v)} />
        <p>{c.record.length} offenses · {c.inPrisonUntil ? 'In custody' : 'Free'}</p>
        {buttons(legal)}
      </details>
    </> : <p>{state.pending ? 'Resolve the pending choice to edit this life.' : 'This life has ended. Rewind or create a test life.'}</p>}
    <details><summary>New test life</summary>
      <form onSubmit={e => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        change(testLife(Number(data.get('age')), Number(data.get('seed'))));
        setMessage('Created a baseline life in 2026');
      }}>
        <div className="cheat-grid">
          <label>Starting age<input required name="age" type="number" min={0} max={90} defaultValue={25} /></label>
          <label>Seed<input required name="seed" type="number" min={0} max={2147483647} defaultValue={42} /></label>
        </div>
        <button className="pill">Replace test life</button>
      </form>
    </details>
  </section>;
}
