import { SchoolStatus, WorkStatus } from './ActivityStatus';
import { ThemeSettings } from './ThemeSettings';
import { lifeOf, netWorth } from '../engine/life';
import { Cheats } from './Cheats';
import { Portrait, playerSubject, npcSubject } from './Portrait';
import { LifePanel } from './LifePanel';
import { continueAsHeir, heirsOf } from '../engine/legacy';
import { Icon, type IconName } from './Icon';
import { useMemo, useState } from 'react';
import { act, ACTION_GROUPS, availableActions, ENERGY, energyOf, MINIGAMES, type ActionGroup, type ActionView } from '../engine/actions';
import { interact } from '../engine/people';
import { anySlots, deleteSlot, exportCode, importCode, loadSlot, saveSlot, slotInfo, SLOTS, type Slot } from '../save';
import { MiniGame } from './MiniGames';
import { Fight, MoveBook } from './Fight';
import { EffectsSettings } from './Effects';
import { momentsFor, playFx, toneOf } from './fx';
import { PeopleTab } from './PeopleTab';
import { choose } from '../engine/decisions';
import { CATEGORIES, RANK_INFO, strainBand } from '../engine/rules';
import { changes, formatDate, sheetRows } from '../engine/sheet';
import { COLLEGES, schoolName } from '../engine/school';
import { ageOf, LOW_HEALTH, maxHealth, notation, stageOf } from '../engine/state';
import { ageUp, availableFocuses, FOCUS_LABELS, monthsToBirthday } from '../engine/time';
import type { Focus, GameState, LogEntry } from '../engine/types';

type Tab = 'home' | 'act' | 'people' | 'log' | 'self' | 'more';
type Result = { lines: string[]; changes: string[]; personId?: string };
const FOCUS_SHORT: Record<Focus, string> = { school: 'School', work: 'Career', train: 'Training', crime: 'Crime', family: 'Family', rest: 'Recovery' };

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'act', label: 'Act', icon: 'bolt' },
  { id: 'people', label: 'People', icon: 'people' },
  { id: 'log', label: 'Log', icon: 'log' },
  { id: 'self', label: 'Character', icon: 'id' },
  { id: 'more', label: 'Settings', icon: 'more' },
];

// Display only: which picture goes on each row. The engine decides everything else.
const ACTION_ICONS: Record<string, IconName> = {
  'study-group': 'people', 'work-mentor': 'chat', unwind: 'coffee', 'learn-creative': 'paint',
  'learn-technical': 'chip', 'learn-enterprise': 'shop', freelance: 'tools', 'save-money': 'bank',
  'withdraw-savings': 'money', 'invest-money': 'trend', 'sell-investments': 'money', 'personal-loan': 'hand',
  'repay-loan': 'bank', 'career-development': 'target', promotion: 'trend', 'buy-home': 'home',
  'sell-home': 'home', 'start-business': 'shop', 'grow-business': 'trend', 'close-business': 'door', retire: 'coffee',
  gym: 'body', study: 'book', rest: 'rest', clinic: 'clinic', healer: 'spark', practice: 'target', push: 'bolt', 'show-off': 'camera',
  patrol: 'shield', 'odd-job': 'tools', 'job-hunt': 'briefcase', raise: 'trend', quit: 'door', family: 'home', 'night-out': 'glass',
  volunteer: 'people', 'make-friend': 'people', move: 'box', steal: 'hand', fight: 'fight', 'crew-job': 'mask', hustle: 'dice',
  club: 'star', 'skip-class': 'door', enroll: 'book', 'drop-out': 'door', 'part-time': 'briefcase', 'buy-car': 'car', roam: 'pin', date: 'health',
  'gear-armor': 'shield', 'gear-weapon': 'fight', 'gear-tech': 'chip', 'gear-style': 'shirt',
  'org-join-aurelian': 'star', 'org-join-low-kings': 'crown', 'org-join-choir': 'mask', 'org-join-equal-ground': 'scales',
  'org-work': 'people', 'org-promote': 'trend', 'org-leave': 'door',
};
const GROUP_META: Record<ActionGroup, { icon: IconName; dot: string }> = {
  'Body and mind': { icon: 'body', dot: 'var(--c-body)' },
  School: { icon: 'book', dot: 'var(--c-mind)' },
  Work: { icon: 'briefcase', dot: 'var(--c-money)' },
  Powers: { icon: 'bolt', dot: 'var(--c-mind)' },
  Money: { icon: 'money', dot: 'var(--c-money)' },
  Gear: { icon: 'shield', dot: 'var(--c-body)' },
  Organisation: { icon: 'id', dot: 'var(--c-fame)' },
  'People and places': { icon: 'people', dot: 'var(--c-charm)' },
  Underworld: { icon: 'mask', dot: 'var(--c-infamy)' },
  Inside: { icon: 'lock', dot: 'var(--c-cred)' },
};
const KIND_LABELS: Record<LogEntry['kind'], string> = {
  life: 'Life', power: 'Powers', money: 'Money', law: 'Law', world: 'World', event: 'Events', death: 'Death',
};

const compactMoney = (n: number) => {
  const a = Math.abs(n);
  const s = a >= 1e9 ? `${(a / 1e9).toFixed(1)}B` : a >= 1e6 ? `${(a / 1e6).toFixed(1)}M` : a >= 1e4 ? `${Math.round(a / 1e3)}K` : a >= 1e3 ? `${(a / 1e3).toFixed(1)}K` : a.toLocaleString('en-US');
  return `${n < 0 ? '-' : ''}$${s}`;
};
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);


export function PlayScreen({ state, onChange, onNew, testing, toggleTesting }: {
  state: GameState; onChange: (s: GameState) => void; onNew: () => void;
  testing: boolean; toggleTesting: () => void;
}) {
  const [tab, setTab] = useState<Tab>(state.fightTurns ? 'act' : testing ? 'more' : 'home');
  const [checkpoint, setCheckpoint] = useState<GameState | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const focuses = availableFocuses(state);
  const [chosen, setChosen] = useState<Focus>(focuses.includes('work') ? 'work' : focuses.includes('school') ? 'school' : focuses[0]);
  const focus = focuses.includes(chosen) ? chosen : focuses[0];
  const c = state.character;
  const actions = availableActions(state);
  const energy = energyOf(state);

  const resultOf = (next: GameState): Result => ({ lines: next.log.slice(state.log.length).map((e) => e.text), changes: changes(state, next) });

  function skip() {
    const r = ageUp(state, focus);
    playFx(momentsFor(state, r.state), null);
    onChange(r.state);
    setResult(null);
    if (r.stoppedBy === 'event' || r.stoppedBy === 'kindling') {
      setNotice(`Something came up ${r.monthsPassed} month${r.monthsPassed === 1 ? '' : 's'} in. Age up again to finish the year.`);
    } else setNotice(null);
    go('home');
  }

  function decide(optionId: string) {
    const next = choose(state, optionId);
    playFx(momentsFor(state, next));
    onChange(next);
    setResult(next.character.alive ? resultOf(next) : null);
    setNotice(null);
    if (!next.character.alive) go('home');
  }

  function doAction(id: string, skill?: number) {
    if (skill === undefined && (MINIGAMES[id] || (id === 'fight' && !state.fightTurns))) {
      setPlaying(id);
      return;
    }
    setPlaying(null);
    const next = act(state, id, skill);
    playFx(momentsFor(state, next));
    onChange(next);
    setResult(next.character.alive ? resultOf(next) : null);
    setNotice(null);
    // Stay where the player is in the Act menu; the result shows in a toast above the bottom nav instead.
    // Only a new choice moves the page, since it replaces the menu.
    if (!next.character.alive) go('home');
    else if (tab === 'act' && next.pending) requestAnimationFrame(() => document.getElementById('pending-choice')?.scrollIntoView({ block: 'start' }));
  }

  function doInteract(personId: string, id: string) {
    const next = interact(state, personId, id);
    playFx(momentsFor(state, next));
    onChange(next);
    setResult({ ...resultOf(next), personId });
    setNotice(null);
  }

  const monthsLeft = monthsToBirthday(state);

  function go(next: Tab, anchor?: string) {
    setTab(next);
    requestAnimationFrame(() => {
      if (anchor) document.getElementById(anchor)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
      else window.scrollTo({ top: 0 });
    });
  }

  const about = c.people?.find(p => p.id === state.pending?.about);
  const decision = c.alive && state.pending && (
    <section className="card decision fx-enter" id="pending-choice" key={state.pending.text}>
      <p className="eyebrow">Your call</p>
      {notice && <p className="muted">{notice}</p>}
      {about && <Portrait subject={npcSubject(state,about)} label={about.name} />}
      <p className="decision-text">{state.pending.text}</p>
      <div className="option-list">
        {state.pending.options.map((o) => <button key={o.id} className="pill" onClick={() => decide(o.id)}>{o.label}</button>)}
      </div>
    </section>
  );

  const resultCard = result && (result.lines.length > 0 || result.changes.length > 0) && (
    <section className="card result fx-enter" id="action-result" key={result.lines.join() + result.changes.join()}>
      {result.lines.map((l, i) => <p key={i}>{l}</p>)}
      {result.changes.length > 0 && (
        <div className="change-chips">{result.changes.map((ch, i) => <span key={ch} className={`change ${toneOf(ch)}`} style={{ animationDelay: `${120 + i * 50}ms` }}>{ch}</span>)}</div>
      )}
    </section>
  );

  return (
    <div className="play">
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{!c.alive ? `${c.name} has died.` : result ? [...result.lines, ...result.changes].join('. ') : notice ?? ''}</div>
      {testing && tab !== 'more' && <button className="pill active test-banner" onClick={() => go('more')}>Testing · Autosave off · Open cheats</button>}
      {tab !== 'home' && <TopBar state={state} energy={energy} />}
      {tab !== 'home' && decision}

      <div className="tab-view" key={tab}>
      {tab === 'home' && (
        <>
          <div className="home-heading"><p className="eyebrow">{c.alive ? 'Your story, one year at a time' : 'Port Harlan'}</p><h1>{c.alive ? 'Life in Port Harlan' : 'Life summary'}</h1></div>
          {!c.alive && <LifeSummary testing={testing} state={state} onContinue={(id) => {
            onChange(continueAsHeir(state, id));
            setResult(null);
            setNotice(null);
            go('home');
          }} onNew={onNew} />}
          <ProfileCard state={state} energy={energy} />
          <section className="life-overview" aria-label="Life overview">
            <button onClick={() => go('self')}><span>Net worth</span><strong>{compactMoney(netWorth(state))}</strong><small>Accounts &amp; property <Icon name="arrow" /></small></button>
            <button onClick={() => go('people')}><span>Your circle</span><strong>{(c.people ?? []).filter(p => p.alive && p.born <= state.date.year).length} people</strong><small>Family &amp; relationships <Icon name="arrow" /></small></button>
          </section>
          {c.alive && !state.pending && <div className="home-shortcuts"><button className="pill" onClick={() => go('act')}>Explore activities <Icon name="arrow" /></button><button className="link" onClick={() => go('self')}>View your life ledger</button></div>}
          {decision}
          {resultCard}
          {notice && !state.pending && <p className="warn page-note">{notice}</p>}
          <LogCard entries={state.log.slice(-15).reverse()} title="Life log" onMore={() => go('log')} />
          {c.alive && !state.pending && (
            <div className="age-dock">
              <label className="dock-focus">
                <span className="sr-only">Focus for this year</span>
                <select value={focus} onChange={(e) => setChosen(e.target.value as Focus)} aria-label="Focus for this year">
                  {focuses.map((f) => <option key={f} value={f} title={FOCUS_LABELS[f]}>{FOCUS_SHORT[f]}</option>)}
                </select>
              </label>
              <button className="age-up" onClick={skip}>
                Age up +1 year{monthsLeft < 12 ? <small>{monthsLeft} mo to birthday</small> : null}
              </button>
            </div>
          )}
        </>
      )}

      {tab === 'act' && (
        <>
          {state.pending && resultCard}
          {!state.pending && result && (result.lines.length > 0 || result.changes.length > 0) && (
            <section className="card result result-toast fx-enter" id="action-result" key={result.lines.join() + result.changes.join()} role="status" aria-live="polite">
              <button className="toast-close" aria-label="Dismiss" onClick={() => setResult(null)}><Icon name="close" /></button>
              {result.lines.map((l, i) => <p key={i}>{l}</p>)}
              {result.changes.length > 0 && (
                <div className="change-chips">{result.changes.map((ch, i) => <span key={ch} className={`change ${toneOf(ch)}`} style={{ animationDelay: `${120 + i * 50}ms` }}>{ch}</span>)}</div>
              )}
            </section>
          )}
          <ActTab state={state} actions={actions} energy={energy} onAct={doAction} />
        </>
      )}

      {tab === 'people' && (
        <>
          {!result?.personId && resultCard}
          <PeopleTab
            state={state}
            socialActions={actions.filter(a => a.id === 'make-friend' || a.id === 'date')}
            onAct={doAction}
            result={result?.personId ? { personId: result.personId, lines: result.lines, changes: result.changes } : undefined}
            onInteract={doInteract}
          />
        </>
      )}
      {tab === 'log' && <LogTab log={state.log} />}
      {tab === 'self' && <><SelfTab state={state} /><MoveBook state={state} /><LifePanel state={state} onChange={onChange} /></>}
      {tab === 'more' && (testing
        ? <Cheats state={state} checkpoint={checkpoint} mark={() => setCheckpoint(structuredClone(state))}
            change={g => { onChange(g); setResult(null); setNotice(null); }} exit={toggleTesting}
            fight={() => { go('act'); doAction('fight'); }} />
        : <MoreTab state={state} onLoad={(g) => { onChange(g); setResult(null); setNotice(null); go('home'); }} onNew={onNew} onTest={toggleTesting} />)}
      </div>
      {(playing === 'fight' || state.fightTurns) && (
        <Fight state={state} onTurn={onChange} onDone={() => doAction('fight')} onCancel={() => setPlaying(null)} />
      )}
      {playing && MINIGAMES[playing] && (
        <MiniGame kind={MINIGAMES[playing]} onDone={(score) => doAction(playing, score)} onCancel={() => setPlaying(null)} />
      )}

      <nav className="bottom-nav" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
            <span className="nav-icon" aria-hidden><Icon name={t.icon} /></span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

function LifeSummary({ state, onContinue, onNew, testing }: { testing: boolean; state: GameState; onContinue: (id: string) => void; onNew: () => void }) {
  const c = state.character;
  const power = c.powers[0];
  const death = state.log.filter(e => e.kind === 'death' && e.date.year === state.date.year && e.date.month === state.date.month).at(-1);

  return (
    <section className="card life-summary" aria-labelledby="life-summary-name">
      <Portrait subject={playerSubject(state)} size="large" />
      <h2 id="life-summary-name">{c.name}</h2>
      <p className="muted">Age {ageOf(state)} · {formatDate(state.date)}</p>
      <p>{death?.text ?? `${c.name} has died.`}</p>
      {power && (
        <p><strong>{CATEGORIES[power.category]} · Rank {power.rank}</strong>
          {c.grade && ` · Grade ${c.grade}`}{c.powersGone && ' · Power went dark'}</p>
      )}
      <div className="option-list">
        {heirsOf(state).map(p => <button className="pill heir" key={p.id} onClick={() => onContinue(p.id)}><Portrait subject={npcSubject(state,p)} size="small" />Continue as {p.name}</button>)}
        <button className="age-up" onClick={onNew}>{testing ? 'Exit testing' : 'Start a new life'}</button>
      </div>
    </section>
  );
}

function Energy({ energy }: { energy: number }) {
  return (
    <span className="energy" role="img" aria-label={`${energy} of ${ENERGY} energy remaining. Refills when time moves.`} title="Energy refills when time moves">
      {Array.from({ length: Math.max(ENERGY, energy) }, (_, i) => <i key={i} className={i < energy ? 'on' : ''}><Icon name="bolt" /></i>)}
    </span>
  );
}

function TopBar({ state, energy }: { state: GameState; energy: number }) {
  const c = state.character;
  return (
    <header className="topbar">
      <Portrait subject={playerSubject(state)} size="small" />
      <div className="topbar-text">
        <strong>{c.name}</strong>
        <span>Age {ageOf(state)} · {formatDate(state.date)}</span>
      </div>
      {c.alive && <Energy energy={energy} />}
    </header>
  );
}

function ProfileCard({ state, energy }: { state: GameState; energy: number }) {
  const c = state.character;
  const legal = c.inPrisonUntil ? `Prison until ${formatDate(c.inPrisonUntil)}` : c.record.length ? `${c.record.length} conviction${c.record.length > 1 ? 's' : ''}` : 'Clean record';
  const power = c.graded ? `${notation(c)}${c.powersGone ? ' · gone dark' : ''}` : c.kindleAge !== null ? `Marker+ · powers due by ${Math.max(21, ageOf(state) + 1)}` : 'Baseline';
  const band = strainBand(c.strain);
  const age = ageOf(state);
  const school = c.college
    ? `${COLLEGES[c.college.kind].name}${c.gpa !== undefined ? ` · GPA ${c.gpa.toFixed(1)}` : ''}`
    : c.school && age >= 6 && age < 18 && c.education === 'none'
      ? `${schoolName(c, age)}${c.gpa !== undefined ? ` · GPA ${c.gpa.toFixed(1)}` : ''}`
      : null;

  return (
    <section className="card profile">
      <div className="profile-head">
        <Portrait subject={playerSubject(state)} />
        <div className="who">
          <h2>{c.name}</h2>
          <p>{formatDate(state.date)} · {c.district}</p>
          <p className="muted">{stageOf(state)}{c.alive ? '' : ' · deceased'}</p>
        </div>
        <div className="age">
          <AgeNum age={ageOf(state)} />
          <span className="age-label">age</span>
        </div>
      </div>
      <div className="badge-row">
        <span className={`badge${c.graded ? ' power' : ''}`}><Icon name="bolt" /> {power}</span>
        {c.job && <span className="badge"><Icon name="briefcase" /> {c.job.title}</span>}
        {school && <span className="badge"><Icon name="book" /> {school}</span>}
        {c.alive && <Energy energy={energy} />}
      </div>

      <p className="eyebrow">Vitals</p>
      <div className="stat-grid vitals">
        <Stat icon="health" label="Health" value={maxHealth(c) < 100 ? `${c.health}/${maxHealth(c)}` : c.health} bar={c.health} color={c.health < LOW_HEALTH ? 'var(--c-infamy)' : 'var(--c-health)'} hint={c.health < LOW_HEALTH ? 'Low: natural death is twice as likely. Rest or see a doctor.' : maxHealth(c) < 100 ? 'Your most health falls with age after 50.' : undefined} />
        <Stat icon="strain" label="Strain" value={`${c.strain}%`} bar={c.strain} invert color={band === 'fine' ? 'var(--c-money)' : 'var(--c-infamy)'} hint={band} />
        <Stat icon="money" label="Money" value={compactMoney(c.money)} num={c.money} color="var(--c-money)" />
      </div>
      <p className="eyebrow">Attributes</p>
      <div className="stat-grid attributes">
        <Stat icon="body" label="Body" value={c.body} bar={c.body * 10} color="var(--c-body)" />
        <Stat icon="mind" label="Mind" value={c.mind} bar={c.mind * 10} color="var(--c-mind)" />
        <Stat icon="chat" label="Charm" value={c.charm} bar={c.charm * 10} color="var(--c-charm)" />
        <Stat icon="shield" label="Nerve" value={c.nerve} bar={c.nerve * 10} color="var(--c-nerve)" />
      </div>
      <div className="stat-grid attributes wellbeing">
        <Stat icon="smile" label="Happiness" value={lifeOf(state).happiness} bar={lifeOf(state).happiness} color="var(--c-health)" />
        <Stat icon="warning" label="Stress" value={lifeOf(state).stress} bar={lifeOf(state).stress} invert color="var(--c-infamy)" hint="Sustained stress of 85 or more damages health. Take time for yourself in Act." />
      </div>
      <p className="muted">Accounts, skills, property and your will: Character → Everyday life.</p>
      <p className="eyebrow">Reputation</p>
      <div className="stat-grid reputation">
        <Stat icon="star" label="Fame" value={signed(c.fame)} bar={c.fame} bipolar color="var(--c-fame)" />
        <Stat icon="warning" label="Infamy" value={signed(c.infamy)} bar={c.infamy} invert bipolar color="var(--c-infamy)" />
        <Stat icon="mask" label="Cred" value={signed(c.streetCred)} bar={c.streetCred} bipolar color="var(--c-cred)" />
      </div>

      <div className="chip-row">
        <span className="chip"><i style={{ background: 'var(--c-mind)' }} /><Icon name="pin" /> {c.district}</span>
        <span className="chip"><i style={{ background: 'var(--c-fame)' }} /><Icon name="id" /> {c.license === 'none' ? 'No license' : `${c.license} License`}</span>
        <span className="chip"><i style={{ background: c.inPrisonUntil || c.record.length ? 'var(--c-infamy)' : 'var(--c-health)' }} /><Icon name="scales" /> {legal}</span>
        {(c.ties ?? []).map((t) => <span key={t} className="chip"><i style={{ background: 'var(--c-charm)' }} /><Icon name="people" /> {t}</span>)}
      </div>
    </section>
  );
}

/** Display only: replays a short pop each time a number changes; `invert` marks stats where going up is bad. */
function useBump(n: number, invert = false) {
  const [s, setS] = useState({ n, k: 0, dir: '' });
  if (n !== s.n) setS({ n, k: s.k + 1, dir: (n > s.n) !== invert ? 'up' : 'down' });
  return s;
}

function AgeNum({ age }: { age: number }) {
  const bump = useBump(age);
  return <span className={`age-num${bump.dir ? ' age-roll' : ''}`} key={bump.k}>{age}</span>;
}

function Stat({ icon, label, value, bar, color, hint, num, invert, bipolar = false }: { icon: IconName; label: string; value: string | number; bar?: number; color: string; hint?: string; num?: number; invert?: boolean; bipolar?: boolean }) {
  const bump = useBump(num ?? bar ?? 0, invert);
  return (
    <div className="stat" title={hint ? `${label}: ${hint}` : label}>
      {bump.dir && <span className={`stat-glow ${bump.dir}`} key={`g${bump.k}`} aria-hidden="true" />}
      <div className="stat-label"><span aria-hidden><Icon name={icon} /></span>{label}</div>
      <div className={`stat-value${bump.dir ? ` bump-${bump.dir}` : ''}`} key={bump.k}>{value}</div>
      {bar !== undefined && <div className={bipolar ? 'bar bipolar' : 'bar'} aria-hidden="true"><div style={{ width: `${bipolar ? Math.min(100, Math.abs(bar)) / 2 : Math.max(0, Math.min(100, bar))}%`, left: bipolar ? `${bar < 0 ? 50 - Math.min(100, Math.abs(bar)) / 2 : 50}%` : undefined, background: color }} /></div>}
      {bipolar && <span className="meter-caption">−100 · 0 · +100</span>}
    </div>
  );
}

function LogCard({ entries, title, onMore }: { entries: LogEntry[]; title: string; onMore: () => void }) {
  if (!entries.length) return null;
  return (
    <section className="card">
      <div className="card-head">
        <p className="eyebrow">{title}</p>
        <button className="link" onClick={onMore}>Full log <Icon name="arrow" /></button>
      </div>
      <ul className="log">
        {entries.map((e, i) => <LogItem key={i} e={e} />)}
      </ul>
    </section>
  );
}

function LogItem({ e }: { e: LogEntry }) {
  return (
    <li className={`log-item log-${e.kind}`}>
      <span className="when">{formatDate(e.date)}</span>
      <p>{e.text}</p>
    </li>
  );
}

function ActTab({ state, actions, energy, onAct }: { state: GameState; actions: ActionView[]; energy: number; onAct: (id: string) => void }) {
  const [category, setCategory] = useState<ActionGroup | 'All'>('All');
  const groups = ACTION_GROUPS.filter(g => actions.some(a => a.group === g));
  const active = category !== 'All' && groups.includes(category) ? category : 'All';
  if (!state.character.alive) return <section className="card"><p className="muted">Nothing left to do in this life.</p></section>;
  if (state.pending) return <section className="card"><p className="muted">Answer the choice above first.</p></section>;
  return (
    <>
      <div className="act-heading">
        <h2>Activities</h2>
        <span><Icon name="bolt" /> {energy} / {ENERGY} energy</span>
      </div>
      {groups.length > 0 && <div className="activity-index" role="group" aria-label="Activity categories">
        {(['All', ...groups] as const).map(g => (
          <button key={g} aria-pressed={active === g} onClick={() => setCategory(g)}>
            <Icon name={g === 'All' ? 'all' : GROUP_META[g].icon} />{g}
          </button>
        ))}
      </div>}
      {energy === 0 && actions.length > 0 && <p className="warn page-note">Out of energy. Age up to refill. Actions costing 0 energy are still available.</p>}
      {(active === 'All' ? groups : [active]).map((g) => {
        const list = actions.filter((a) => a.group === g);
        const openings = g === 'Work' ? list.filter(a => a.id.startsWith('apply-')) : [];
        const rows = g === 'Work' ? list.filter(a => !a.id.startsWith('apply-') && (openings.length === 0 || a.id !== 'job-hunt')) : list;
        if (!list.length) return null;
        return (
          <section key={g} id={`group-${g.replaceAll(' ', '-')}`} className="activity-section">
            <h3 className="section-title"><i style={{ background: GROUP_META[g].dot }} />{g}</h3>
            {g === 'School' && <SchoolStatus state={state} />}
            {g === 'Work' && <WorkStatus state={state} openings={openings} onApply={onAct} />}
            {rows.length > 0 && <ul className="action-list">
              {rows.map(a => (
                <li key={a.id}>
                  <button className="action-row" disabled={!!a.disabled} onClick={() => onAct(a.id)}>
                    <Icon name={ACTION_ICONS[a.id] ?? GROUP_META[g].icon} />
                    <span className="action-name">{a.label}
                      {MINIGAMES[a.id] && <small><Icon name="game" /> Mini-game</small>}
                      {a.disabled && <small className="why">{a.disabled}</small>}
                    </span>
                    <span className="action-cost">
                      <span><Icon name="bolt" />{a.cost}<span className="sr-only"> energy</span></span>
                      {a.price > 0 && <span>{compactMoney(a.price)}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>}
          </section>
        );
      })}
      {actions.length === 0 && <section className="card"><p className="muted">Nothing to do right now.</p></section>}
    </>
  );
}

function LogTab({ log }: { log: LogEntry[] }) {
  const [filter, setFilter] = useState<LogEntry['kind'] | 'all'>('all');
  const kinds = useMemo(() => (Object.keys(KIND_LABELS) as LogEntry['kind'][]).filter((k) => log.some((e) => e.kind === k)), [log]);
  // Newest year first; within a year, oldest first.
  const years = useMemo(() => {
    const groups = new Map<number, LogEntry[]>();
    for (const e of log) if (filter === 'all' || e.kind === filter) groups.set(e.date.year, [...(groups.get(e.date.year) ?? []), e]);
    return [...groups.entries()].sort((a, b) => b[0] - a[0]);
  }, [log, filter]);

  return (
    <>
      <div className="page-head"><h2>Life log</h2></div>
      <div className="filter-row">
        <button className={`pill small${filter === 'all' ? ' active' : ''}`} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All</button>
        {kinds.map((k) => <button key={k} className={`pill small${filter === k ? ' active' : ''}`} aria-pressed={filter === k} onClick={() => setFilter(k)}>{KIND_LABELS[k]}</button>)}
      </div>
      <section className="card">
        {years.map(([year, entries]) => (
          <div key={year}>
            <h3 className="year">{year}</h3>
            <ul className="log">{entries.map((e, i) => <LogItem key={i} e={e} />)}</ul>
          </div>
        ))}
      </section>
    </>
  );
}

function SelfTab({ state }: { state: GameState }) {
  const c = state.character;
  return (
    <>
      <div className="page-head"><h2>Character</h2></div>
      <section className="card">
        <dl className="sheet">
          {sheetRows(state).map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}
        </dl>
      </section>
      {c.graded && c.powers.length > 0 && (
        <section className="card">
          <p className="eyebrow">Powers</p>
          {c.powers.map((p, i) => (
            <div key={i} className="power-row">
              <span className="rank">{p.rank}</span>
              <div>
                <strong>{RANK_INFO[p.rank].name} · {CATEGORIES[p.category]}</strong>
                {p.description && <p className="muted">{p.description}</p>}
                <p className="muted">Grade {c.grade ?? 'I'}{c.powersGone ? ' · gone dark' : ''}</p>
              </div>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

function MoreTab({ state, onLoad, onNew, onTest }: { state: GameState; onLoad: (g: GameState) => void; onNew: () => void; onTest: () => void }) {
  const [, refresh] = useState(0);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  function save(n: Slot) {
    if (slotInfo(n) && !confirm(`Overwrite slot ${n}?`)) return;
    setMsg(saveSlot(n, state) ? `Saved to slot ${n}.` : 'Could not save. Storage may be full or blocked.');
    refresh((x) => x + 1);
  }
  function load(n: Slot) {
    const g = loadSlot(n);
    if (!g) return setMsg('That save could not be read.');
    if (confirm(`Load slot ${n}? Unsaved progress in this life is lost.`)) onLoad(g);
  }
  function remove(n: Slot) {
    if (!confirm(`Delete slot ${n}?`)) return;
    deleteSlot(n);
    refresh((x) => x + 1);
  }
  async function copy() {
    const text = exportCode(state);
    try {
      await navigator.clipboard.writeText(text);
      setMsg('Save code copied. Paste it into a note to keep it safe.');
    } catch {
      setCode(text);
      setMsg('Copy failed, so the code is in the box below. Select it and copy it by hand.');
    }
  }
  function paste() {
    const g = importCode(code);
    if (!g) return setMsg('That is not a GRADED save code.');
    if (confirm(`Load ${g.character.name}? Unsaved progress in this life is lost.`)) onLoad(g);
  }

  return (
    <>
      <div className="page-head">
        <h2>Settings &amp; saves</h2>
        <p className="muted">Saves and this life. The game also saves itself after every move.</p>
        <p className="build-tag">{__BUILD__}</p>
      </div>
      <section className="card">
        <h3>Cheat menu</h3>
        <p className="hint">Try powers, fights and stat changes on a temporary copy. Your saves stay untouched.</p>
        <button className="pill active" onClick={onTest}>Start testing</button>
      </section>
      <ThemeSettings />
      <EffectsSettings />
      <section className="card">
        <h3>Save slots</h3>
        <p className="hint">Saves stay on this device.</p>
        <div className="slot-list">
          {SLOTS.map((n) => {
            const info = slotInfo(n);
            return (
              <div key={n} className="slot">
                <div>
                  <strong>Slot {n}</strong>
                  <p className="muted">{info ? `${info.summary} · saved ${new Date(info.savedAt).toLocaleString()}` : 'Empty'}</p>
                </div>
                <div className="slot-buttons">
                  <button className="pill small" onClick={() => save(n)}>Save</button>
                  {info && <button className="pill small" onClick={() => load(n)}>Load</button>}
                  {info && <button className="pill small" onClick={() => remove(n)} aria-label={`Delete slot ${n}`}>Delete</button>}
                </div>
              </div>
            );
          })}
        </div>
        {msg && <p className="warn" role="status">{msg}</p>}
      </section>
      <section className="card">
        <h3>Back up or move a save</h3>
        <p className="hint">Copy a save code to keep it somewhere safe, or paste one to load it (for example, from your PC to your phone).</p>
        <button className="pill" onClick={copy}><Icon name="log" /> Copy save code</button>
        <label className="field" style={{ marginTop: 12 }}>
          <span>Paste a save code</span>
          <textarea className="code-box" value={code} onChange={(e) => setCode(e.target.value)} rows={3} placeholder="GRADED1:..." />
        </label>
        <button className="pill" onClick={paste} disabled={!code.trim()} style={{ marginTop: 8 }}>Load from code</button>
      </section>
      <section className="card">
        <h3>Start a new life</h3>
        <p className="hint">Starting over replaces your current character. Save to a slot first to keep them{anySlots() ? '' : ' (you have no saves yet)'}.</p>
        <button className="pill" onClick={() => { if (confirm('Start a new life? Unsaved progress in this one is lost.')) onNew(); }}>
          <Icon name="seed" /> New life
        </button>
      </section>
    </>
  );
}
