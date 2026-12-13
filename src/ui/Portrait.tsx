import { Icon } from './Icon';
import { useEffect, useRef, useState } from 'react';
import { featureKeys, features, look, personLook, playerLook, type Appearance } from '../engine/appearance';
import { newSeed } from '../engine/random';
import { ageOf } from '../engine/state';
import type { GameState, Person } from '../engine/types';
import { drawPortrait, hair, irises, skin, type Subject } from './pixelPortrait';
import './portrait.css';

export function playerSubject(s: GameState): Subject {
  const c = s.character;
  return {
    age: ageOf(s), a: playerLook(c), power: c.graded && !c.powersGone ? c.powers[0] : undefined,
    mood: !c.alive ? 'calm' : c.health < 35 ? 'hurt' : c.strain >= 75 ? 'afraid'
      : s.energy === 0 ? 'tired' : (c.life?.stress ?? 0) >= 80 ? 'angry'
      : (c.life?.happiness ?? 65) < 35 ? 'sad' : (c.life?.happiness ?? 65) >= 75 ? 'happy' : 'calm',
  };
}

export function npcSubject(s: GameState, p: Person): Subject {
  return { a: personLook(p), age: p.ageAtDeath ?? s.date.year - p.born,
    mood: !p.alive ? 'calm' : p.estranged || p.relation === 'rival' ? 'angry' : p.bond >= 70 ? 'happy' : p.bond < 25 ? 'sad' : 'calm' };
}

export function Portrait({ subject, size = 'profile', label }: {
  subject: Subject; size?: 'small' | 'profile' | 'large'; label?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { a, age, mood, power } = subject;
  const key = JSON.stringify([a,age,mood,power?.category,power?.rank]);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) drawPortrait(ctx, subject);
  }, [key]);
  return <canvas width={96} height={96} ref={canvas} className={'portrait portrait-' + size + (power ? ' graded' : '')}
    aria-hidden={!label} role={label ? 'img' : undefined} aria-label={label} />;
}

const names: Record<keyof Appearance,string> = {
  face:'Face shape', skin:'Skin tone', hair:'Hairstyle', color:'Hair colour', eyes:'Eyes', iris:'Eye colour',
  brows:'Eyebrows', nose:'Nose', mouth:'Mouth', beard:'Facial hair', accessory:'Accessory', outfit:'Outfit', backdrop:'Background',
};
const swatches = { color: hair, skin, iris: irises };
const styles = ['Crop','Short','Sweep','Bob','Long','Curls','Long curls','Bun','Ponytail','Twin buns','Spikes','Braids'];
const stages = [1,8,15,25,50,75];

export function PortraitEditor({ subject, change }: { subject: Subject; change: (a: Appearance) => void }) {
  const [feature,setFeature] = useState<keyof Appearance>('hair');
  const [preview,setPreview] = useState<number>();
  const { a } = subject;
  const colors = swatches[feature as keyof typeof swatches];
  const value = a[feature], count = features[feature];
  const update = (n: number) => change({ ...a, [feature]: (n+count)%count });
  const age = preview ?? subject.age;
  const description = feature === 'hair' ? styles[Math.floor(value/5)] + ' ' + (1+value%5)
    : (feature === 'beard' || feature === 'accessory') && !value ? 'None' : names[feature] + ' ' + (value+1);
  return <div className="face-editor">
    <div className="face-preview">
      <Portrait subject={{...subject,age}} size="large" label={'Portrait at age ' + age} />
      <div>
        <label>Preview age<select value={preview ?? ''} onChange={e => setPreview(e.target.value ? Number(e.target.value) : undefined)}>
          <option value="">Current ({subject.age})</option>
          {stages.map(n => <option key={n} value={n}>{n} years</option>)}
        </select></label>
        <button type="button" className="pill small" onClick={() => change(look(String(newSeed())))}>Shuffle look</button>
      </div>
    </div>
    <div className="feature-list">
      {featureKeys.map(k => <button type="button" key={k} className={'pill small' + (feature === k ? ' active' : '')}
        aria-pressed={feature === k} onClick={() => setFeature(k)}>{names[k]}</button>)}
    </div>
    <div className="face-step">
      <button type="button" className="pill" aria-label="Previous style" onClick={() => update(value-1)}><Icon name="arrow" /></button>
      <strong>{description}<small>{value+1} / {count}</small></strong>
      <button type="button" className="pill" aria-label="Next style" onClick={() => update(value+1)}><Icon name="arrow" /></button>
    </div>
    {colors && <div className="face-colors">{colors.map((color,i) => <button type="button" key={color}
      style={{background:color}} aria-label={names[feature]+' '+(i+1)} aria-pressed={i===value} onClick={() => update(i)} />)}</div>}
    {age<18 && feature==='beard' && <small>Facial hair appears from age 18.</small>}
    {age<3 && <small>Hair and accessories appear from age 3.</small>}
  </div>;
}
