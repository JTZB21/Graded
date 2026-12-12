import { Icon, type IconName } from './Icon';
import { useEffect, useRef } from 'react';
import { look } from '../engine/appearance';
import { billing, blockedMove, bout, fightPower, level, LIMIT, locked, matchCard, moveIds, MOVES, nextLevel, type Move, type Training } from '../engine/fight';
import type { GameState } from '../engine/types';
import { Portrait, playerSubject } from './Portrait';
import { Rng } from '../engine/random';
import { write } from '../engine/writer/writer';
import { Ring } from './Ring';
import './fight.css';

const moveArt: Record<Move,IconName> = {
  jab: 'fight', heavy: 'impact', guard: 'shield', surge: 'bolt',
  flurry: 'flurry', counter: 'counter', finish: 'finisher',
};

type Battle = ReturnType<typeof bout>;
const cost = (id: Move) => (MOVES[id].cost < 0 ? '+' : '−') + Math.abs(MOVES[id].cost) + ' SP';

function Bars({ side }: { side: Battle['you'] }) {
  return <div className="bout-bars">
    <span>HP {side.hp}/{side.maxHp}</span>
    <meter aria-label="Health points" max={side.maxHp} value={side.hp} />
    <span>SP {side.sp}/{side.maxSp}</span>
    <meter aria-label="Stamina points" max={side.maxSp} value={side.sp} />
  </div>;
}

function Techniques({ xp, power }: { xp: Training; power: number }) {
  return <div className="training">
    <p>Earn 1 XP per use. Stronger attacks deal more damage and Guard blocks more. Progress carries over after wins and losses.</p>
    {moveIds.map(id => {
      const req = locked(id,xp,power);
      const target = nextLevel(xp,id);
      return <div key={id}>
        <span><strong><Icon name={moveArt[id]} />{MOVES[id].name}</strong> · {cost(id)}<small>{MOVES[id].hint}</small></span>
        <span>{req ? 'Requires ' + req : 'Lv ' + level(xp,id)}
          {!req && <small>{target ? (xp[id] ?? 0) + '/' + target + ' XP' : 'Mastered'}</small>}
        </span>
      </div>;
    })}
  </div>;
}

export function MoveBook({ state }: { state: GameState }) {
  return <details className="card move-book">
    <summary>Fight Club · Move book</summary>
    <Techniques xp={state.character.moveXP ?? {}} power={fightPower(matchCard(state).player)} />
  </details>;
}

export function Fight({ state, onTurn, onDone, onCancel }: {
  state: GameState; onTurn: (s: GameState) => void; onDone: () => void; onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const { card, you, rival, history, next, xp, done, won, progress } = bout(state);
  const last = history.at(-1);
  const exchange = !last || (!last.taken && !last.dealt) ? undefined
    : last.taken > last.dealt ? 'early' : last.rival === 'guard' && last.move !== 'flurry' ? 'glance' : 'clean';
  const scene = !last ? 'open' : last.move === 'guard' || last.move === 'counter' ? 'defense'
    : last.rival === 'guard' && last.move !== 'flurry' ? 'glance' : last.move === 'surge' ? 'power' : 'clean';
  const commentary = write(state, new Rng(state.rngState ^ history.length), 'act.fight.' + scene);
  function choose(move?: Move) {
    const fightTurns = move ? [...(state.fightTurns ?? []),move] : bout(state, state.fightTurns, true).history.map(t => t.move);
    onTurn({ ...state, fightTurns });
    if (!move || bout(state,fightTurns).done) dialog.current?.scrollTo(0,0);
  }

  return <dialog ref={dialog} className="bout" aria-label="Fight for money"
    onCancel={e => { e.preventDefault(); if (!last) onCancel(); }}>
    <header><h2>Fight Club</h2><strong>{done ? 'Final bell' : 'Turn ' + (history.length+1) + ' / ' + LIMIT}</strong></header>
    <div className="bout-faces">
      <Portrait size="small" subject={{...playerSubject(state), mood: you.hp < you.maxHp*.3 ? 'hurt' : 'angry'}} />
      <div><strong>You · {billing(card.player)}</strong><Bars side={you} /></div>
      <div><strong>Rival · {billing(card.opponent)}</strong><Bars side={rival} /></div>
      <Portrait size="small" subject={{a:look('ring:' + state.rngState), power:card.opponentPower,
        age:26 + Math.abs(state.rngState % 16), mood:rival.hp < rival.maxHp*.3 ? 'hurt' : 'angry'}} />
    </div>
    <Ring key={history.length} exchange={exchange} powered={you.power > 0} opening={false} />
    <div className="turn-report" aria-live="polite">
      <strong>{done ? (won ? 'Victory' : 'Defeat') + (!you.hp || !rival.hp ? ' · KO' : ' · Decision') : 'Rival plans ' + MOVES[next].name}</strong>
      {last ? <p>Your {MOVES[last.move].name} dealt {last.dealt}. {!rival.hp && last.move !== 'counter' ? 'Rival down.' : 'Their ' + MOVES[last.rival].name + ' dealt ' + last.taken + '.'}</p>
        : <p>Power {you.power} vs {rival.power}. Pick a move whenever you’re ready.</p>}
    </div>
    {progress.length > 0 && <p className="learned">{progress.join(' · ')}</p>}
    {done ? <button className="age-up" onClick={onDone}>Finish bout · 2 energy</button> : <>
      <div className="move-grid">
        {moveIds.filter(id => !locked(id,xp,you.power)).map(id => {
          const reason = blockedMove(id,xp,you,rival);
          return <button key={id} disabled={!!reason} onClick={() => choose(id)}>
            <strong><Icon name={moveArt[id]} />{MOVES[id].name} <small>Lv {level(xp,id)}</small></strong>
            <span>{cost(id)} · {reason ?? MOVES[id].hint}</span>
          </button>;
        })}
      </div>
      <footer>{!last ? <button className="link" onClick={onCancel}>Back</button> : <span>Power {you.power} vs {rival.power}</span>}
        <button className="link" onClick={() => choose()}>Auto-fight</button>
      </footer>
    </>}
    <p className="ringside">{commentary}</p>
    <details className="move-book">
      <summary>Moves &amp; rules</summary>
      <p>HP is health for this bout. SP is stamina. You act first. Guard recovers SP and reduces damage. Counter returns half the hit. At turn {LIMIT}, higher remaining HP percentage wins. Ties go to your rival.</p>
      <p>Rank and Grade determine power. Body, Nerve and gear affect HP, SP and damage. A knockout ends the match. Injuries and power Strain carry into your life.</p>
      <Techniques xp={xp} power={you.power} />
    </details>
    {!!last && <details className="turn-log"><summary>Fight log · {history.length}</summary>
      {history.map((t,i) => <p key={i}>{i+1}. {MOVES[t.move].name} dealt {t.dealt} · {MOVES[t.rival].name} dealt {t.taken}</p>)}
    </details>}
  </dialog>;
}
