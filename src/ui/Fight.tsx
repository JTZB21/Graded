import { useEffect, useRef, useState } from 'react';
import { Rng } from '../engine/random';
import { billing, fightPower, matchCard, winChance } from '../engine/fight';
import type { GameState } from '../engine/types';
import { eligible, fill } from '../engine/writer/writer';
import { Ring, type Exchange } from './Ring';
import { look } from '../engine/appearance';
import { Portrait, playerSubject } from './Portrait';
import './fight.css';

const openings = ['open', 'middle', 'last'];
const labels = { clean: 'Clean hit', glance: 'Glancing blow', early: 'Countered', late: 'Miss' };

interface Round {
  exchange: Exchange;
  score: number;
  ms: number | null;
}

export function Fight({ state, onDone, onCancel }: {
  state: GameState;
  onDone: (score: number) => void;
  onCancel: () => void;
}) {
  const [rounds, setRounds] = useState<Round[]>([]);
  const [phase, setPhase] = useState<'ready' | 'wait' | 'go' | 'result'>('ready');
  const goAt = useRef(0);
  const pressedAt = useRef<number | null>(null);
  const last = phase === 'result' ? rounds.at(-1) : undefined;
  const index = last ? rounds.length - 1 : rounds.length;
  const finished = rounds.length === openings.length;
  const active = phase === 'wait' || phase === 'go';
  const card = matchCard(state);
  const powered = card.player.rank !== 'Baseline';
  const score = rounds.reduce((total, round) => total + round.score, 0) / openings.length;

  const projected = score + (openings.length - rounds.length) * .5;
  const odds = winChance(card.edge, projected);

  // Rotate through each reaction without repeating a line in the same match.
  const reaction = powered && last?.exchange === 'clean' ? 'power' : last?.exchange;
  const lines = eligible(state, 'act.fight.' + (reaction ?? openings[index]));
  const dice = new Rng(state.rngState);
  const line = fill(state, dice, lines[(dice.int(0, lines.length - 1) + index) % lines.length]);

  useEffect(() => {
    if (phase !== 'wait') return;
    const timer = window.setTimeout(() => {
      goAt.current = performance.now();
      setPhase('go');
    }, 900 + Math.random() * 1800);
    return () => window.clearTimeout(timer);
  }, [phase]);

  function strike() {
    if (!active) return;
    // Score on first contact, then change controls on release so one tap cannot skip a round.
    const time = pressedAt.current ?? performance.now();
    pressedAt.current = null;
    const ms = phase === 'go' && time >= goAt.current ? time - goAt.current : null;
    const score = ms === null ? 0 : Math.max(0, Math.min(1, (800 - ms) / 500));
    const exchange = ms === null ? 'early' : score >= 0.7 ? 'clean' : score > 0 ? 'glance' : 'late';
    setRounds([...rounds, { ms, score, exchange }]);
    setPhase('result');
  }

  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-label="Fight for money">
      <section className="sheet-panel bout">
        <header><h2>Fight for money</h2><strong>Round {index + 1} / {openings.length}</strong></header>
        <div className="bout-faces">
          <Portrait size="small" subject={{...playerSubject(state), mood: last?.exchange === 'early' ? 'hurt' : 'angry'}} />
          <div><strong>You</strong><span>{billing(card.player)}</span></div>
          <b>VS</b>
          <div><strong>Opponent</strong><span>{billing(card.opponent)}</span></div>
          <Portrait size="small" subject={{a: look('ring:' + state.rngState), power: card.opponentPower, age: 26 + Math.abs(state.rngState % 16), mood: last?.exchange === 'clean' ? 'hurt' : 'angry'}} />
        </div>
        <div className="bout-odds">
          <span>Power {fightPower(card.player)} vs {fightPower(card.opponent)}</span>
          <strong>{odds}% {finished ? 'win chance' : 'projected'}</strong>
        </div>
        <Ring exchange={last?.exchange} powered={powered} opening={phase === 'go'} />
        <div className="bout-history">
          {openings.map((key, i) => (
            <span key={key} data-hit={rounds[i]?.exchange}>{i + 1} · {rounds[i] ? labels[rounds[i].exchange] : '—'}</span>
          ))}
        </div>
        <div className="bout-copy" aria-live="polite">
          <strong>{last ? labels[last.exchange] : phase === 'go' ? 'Opening!' : state.character.district}
            {last && (last.ms === null ? ' · Too early' : ' · ' + Math.round(last.ms) + ' ms')}
          </strong>
          <p>{line}</p>
        </div>
        {active ? (
          <button key="strike" className="bout-cue" data-go={phase === 'go'} autoFocus onPointerDown={e => {
            if (e.isPrimary && e.button === 0) pressedAt.current = performance.now();
          }} onKeyDown={e => {
            if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) pressedAt.current = performance.now();
          }} onPointerCancel={() => { pressedAt.current = null; }} onClick={strike}>
            {phase === 'go' ? 'STRIKE!' : 'Wait…'}
          </button>
        ) : (
          <button key="advance" autoFocus className="age-up" onClick={() => finished ? onDone(score) : setPhase('wait')}>
            {finished ? 'See decision · ' + Math.round(score * 100) + '% timing' : last ? 'Next round' : 'Start round'}
          </button>
        )}
        <small>{finished ? 'Rank sets power. Grade controls how much you use. Body, Nerve, gear and timing decide the rest.'
          : phase === 'ready' ? 'Odds assume average timing. A power advantage reduces damage taken.'
          : 'Tap when STRIKE appears. Move too soon and you get countered.'}</small>
        {!finished && <footer><button className="link" onClick={onCancel}>Back</button>
          <button className="link" onClick={() => onDone(0.5)}>Skip · average timing</button></footer>}
      </section>
    </div>
  );
}
