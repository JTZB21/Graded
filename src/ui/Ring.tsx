import { useEffect, useRef } from 'react';
import { readEffects } from './fx';

export type Exchange = 'clean' | 'glance' | 'early' | 'late';
type Scene = { exchange?: Exchange; powered: boolean; opening: boolean };
const ink = '#100f22';
const teal = ['#105877', '#10c5bf', '#9cfff3'];
const red = ['#982844', '#fb534b', '#ffb275'];

// Draw on a low-resolution grid so the fight stays sharp on small screens.
function draw(ctx: CanvasRenderingContext2D, scene: Scene, time: number, moving: boolean) {
  function box(color: string, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function shape(color: string, ...points: number[]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fill();
  }

  const { exchange, powered, opening } = scene;
  const punch = !exchange ? 0 : moving ? Math.min(1, time / 110, Math.max(0, (480 - time) / 220)) : 1;
  const impact = exchange && exchange !== 'late' && punch > .88;
  const counter = exchange === 'early';
  const bob = moving ? Math.round(2 * Math.sin(time / 155)) : 0;

  box(ink, 0, 0, 240, 128);
  box('#24203a', 0, 20, 240, 70);
  for (let x = 0; x < 240; x += 24) {
    box('#423352', x, 25, 20, 29);
    box('#29223d', x + 9, 25, 2, 29);
    box('#29223d', x, 38, 20, 2);
  }
  for (const x of [42, 198]) {
    const center = x < 120 ? 93 : 147;
    shape('#ffcd8526', x - 14, 15, x + 14, 15, center + 68, 100, center - 68, 100);
    box('#665370', x - 17, 8, 34, 7);
    box('#e67b4c', x - 16, 13, 32, 4);
    box('#fff3af', x - 14, 14, 28, 2);
  }
  for (let i = 0; i < 33; i++) {
    const x = i * 8 - 5;
    const y = 56 + (i * 17 % 11) + (i % 3 === 0 ? bob : 0);
    const coat = i % 2 ? '#201c33' : ink;
    box(coat, x, y, 6, 9);
    box(coat, x - 3, y + 7, 12, 24);
    box('#9d6470', x, y, 4, 1);
    if (i % 5 === 0) box(coat, x + 6, y - 6, 3, 16);
  }
  box('#544361', 0, 86, 240, 42);
  shape('#816276', 27, 86, 213, 86, 240, 122, 0, 122);
  shape('#ad7a74', 62, 86, 178, 86, 220, 119, 20, 119);
  for (const y of [56, 69, 82]) {
    box(ink, 0, y, 240, 3);
    box('#e5a07f', 0, y, 240, 1);
  }
  for (const x of [8, 226]) {
    box(ink, x, 47, 7, 42);
    box(x < 120 ? teal[1] : red[1], x, 48, 5, 30);
  }

  function fighter(player: boolean) {
    ctx.save();
    if (!player) {
      ctx.translate(240, 0);
      ctx.scale(-1, 1);
    }
    const [shadow, main, light] = player ? teal : red;
    const attacking = player !== counter;
    const dodge = exchange === 'late' && !attacking;
    const recoil = !attacking && exchange !== 'glance' ? punch : 0;
    const step = Math.round(attacking ? 12 * punch : -6 * recoil);
    const skin = player ? '#b36253' : '#904858';
    const edge = player ? '#ffbb7a' : '#f48f63';
    ctx.translate(79 + step, 110);
    box('#503449', -33, 0, 62, 4);
    shape(ink, -12,-39, 10,-39, 22,-23, 18,-5, 25,-3, 25,1, 8,1, 10,-20, 0,-25, -17,-5, -14,0, -32,0, -31,-6);
    shape(skin, -13,-29, -5,-26, -21,-10, -26,-11);
    shape(skin, 5,-29, 17,-26, 15,-10, 11,-10, 13,-20);
    box(main, -31,-6, 12,2);
    box(main, 10,-7, 9,2);
    box(light, 10,-1, 14,1);
    box(light, -32,-1, 17,1);
    ctx.translate(Math.round(6 * (attacking ? punch : -recoil)), (player ? bob : -bob) + Math.round(dodge ? 15 * punch : 0));
    shape(ink, -16,-27, -14,-49, -19,-57, -10,-68, 7,-68, 16,-57, 9,-42, 15,-32, 6,-26, -3,-31);
    shape(skin, -10,-40, -16,-56, -9,-65, 6,-64, 12,-56, 6,-42);
    shape(edge, -15,-56, -9,-65, 3,-65, -7,-61);
    shape(shadow, -11,-40, 7,-40, 13,-31, 6,-28, -3,-34, -15,-29);
    box(main, -12,-42, 21,4);
    box(light, -10,-42, 17,1);
    box(main, -13,-37, 3,6);
    ctx.save();
    ctx.translate(-1, -2);
    ctx.scale(1.12, 1.04);
    box(ink, -2,-80, 17,17);
    box(skin, 1,-75, 13,11);
    box(edge, 12,-75, 2,8);
    box(edge, 14,-70, 2,2);
    box(ink, 0,-77, 7,7);
    box(ink, -1,-82, player ? 10 : 16,6);
    box('#fff0c1', 10,-72, 3,1);
    box(ink, 11,-67, 3,1);
    ctx.restore();
    function glove(x: number, y: number) {
      box(ink, x-7,y-7, 15,15);
      box(shadow, x-6,y-6, 13,12);
      box(main, x-5,y-6, 11,9);
      box(light, x-4,y-6, 8,2);
      box(main, x-8,y-1, 5,6);
    }
    const reach = attacking ? punch : 0;
    const hand = 24 + Math.round(29 * reach);
    const height = -59 - Math.round(11 * reach) + (opening && !player ? 9 : 0);
    shape(ink, 3,-65, hand,height-6, hand,height+6, 11,-49, 3,-53);
    shape(edge, 7,-63, hand,height-4, hand,height+3, 11,-55);
    glove(hand, height);
    shape(ink, -16,-59, -7,-59, -3,-51, 6,-64, 14,-60, 0,-42, -9,-43);
    shape(skin, -14,-58, -9,-57, -4,-48, 5,-60, 9,-57, 0,-45, -7,-45);
    glove(9, opening && !player ? -49 : -59);
    ctx.restore();
  }

  fighter(counter);
  fighter(!counter);
  if (impact) {
    ctx.save();
    ctx.translate(counter ? 90 : 150, 40);
    if (exchange === 'glance') ctx.scale(.55, .55);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      shape(powered && !counter ? teal[2] : '#ffda70', 3,-2, i % 2 ? 13 : 23,0, 3,2);
    }
    box('#fffbe5', -4,-4, 8,8);
    ctx.restore();
  }
  box(ink, 0, 120, 240, 8);
  box('#e3ad83', 0, 120, 240, 1);
  box(teal[1], 0, 124, 78, 2);
  box(red[1], 162, 124, 78, 2);
}

export function Ring({ exchange, powered, opening }: Scene) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const moving = readEffects() === 'full';
    const start = performance.now();
    let frame = 0;
    function paint() {
      const elapsed = performance.now() - start;
      draw(ctx!, { exchange, powered, opening }, elapsed, moving);
      if (moving && (!exchange || elapsed < 500)) frame = requestAnimationFrame(paint);
    }
    paint();
    return () => cancelAnimationFrame(frame);
  }, [exchange, powered, opening]);
  return <canvas ref={canvas} width={240} height={128} role="img" aria-label="You wear teal gloves on the left. Your opponent wears red." />;
}
