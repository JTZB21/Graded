import type { Appearance } from '../engine/appearance';
import { RANKS, type Category, type Rank } from '../engine/rules';

export type Mood = 'calm' | 'happy' | 'angry' | 'sad' | 'afraid' | 'hurt' | 'tired';
export interface Subject {
  a: Appearance; age: number; mood?: Mood; power?: { category: Category; rank: Rank };
}
const palette = (s: string) => s.split(' ').map(c => '#' + c);
export const skin = palette('ffe3c7 ffd6ba f5c5a7 edbc96 e9b290 e1a47f d79a71 c78b67 bc7c5d af7054 a0644a 925741 814938 713e33 61372e 502e2a');
export const hair = palette('272333 392931 51352e 714335 945536 a76a43 cb9664 e3ba75 f3ddac b34832 803b33 8c7a76 d6d5d7 e95d87 944aa3 4f60ae 30888e 529668 f58f46 f7eee2');
export const irises = palette('49312d 82523b b57332 67934f 36735d 569ab1 4069a5 858496 8f59a7 b94650');
const coats = palette('354362 a95340 31766e 785787 be8540 375875 9c415d 51653e 605865 394153');
const sky = palette('367478 66588d af614c 395777 98623a 505f80 476857 8d516f');
const energy: Record<Category, string> = {
  COR:'#ff9068', KIN:'#52ffe3', MAT:'#c8d9ff', PSI:'#eb9bff', SPA:'#879aff',
  BIO:'#9afa70', TEC:'#50dcff', PER:'#ffdd55', CAU:'#ffa4bb', ANO:'#ff527d',
};
const ink = '#211d30', light = '#fff4df';
function mix(a: string, b: string, t: number) {
  return '#' + [1,3,5].map(i => Math.round(parseInt(a.slice(i,i+2),16)*(1-t) + parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
}

// Integer scanlines keep diagonals crisp at 1x and on scaled Android canvases.
export function drawPortrait(ctx: CanvasRenderingContext2D, { a, age, mood = 'calm', power }: Subject) {
  const r = (c: string, x: number, y: number, w = 1, h = 1) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  function oval(c: string, x: number, y: number, w: number, h: number) {
    for (let i = -h; i <= h; i++) {
      const d = Math.floor(w * Math.sqrt(1 - (i/(h+.25))**2));
      r(c,x-d,y+i,2*d+1);
    }
  }
  function poly(c: string, ...p: number[]) {
    const ys = p.filter((_,i) => i%2);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const xs: number[] = [];
      for (let i = 0; i < p.length; i += 2) {
        const j = (i + 2) % p.length;
        if ((p[i+1] > y) !== (p[j+1] > y))
          xs.push(Math.round(p[i]+(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])));
      }
      xs.sort((a,b) => a-b);
      for (let i = 0; i < xs.length; i+=2) r(c,xs[i],y,xs[i+1]-xs[i]);
    }
  }
  function spark(c: string, x: number, y: number, n: number) {
    r(c,x-n,y,n*2+1); r(c,x,y-n,1,n*2+1); r(light,x,y);
  }
  const baby = age < 3, child = age < 13, teen = age < 18, old = age >= 65;
  const glow = power && energy[power.category];
  const strength = power ? RANKS.indexOf(power.rank) : 0;
  const bg = sky[a.backdrop];
  r(mix(bg,ink,.52),0,0,96,96);
  for (let y=0;y<96;y+=8) r(mix(bg,ink,.5-y/200),0,y,96,8);
  oval(glow ? mix(bg, glow, .26 + strength*.04) : mix(bg,light,.28),48,47,40,40);
  for (let i=0;i<12;i++) {
    const x=i*9, y=62+(i*13+a.backdrop*5)%18;
    r(mix(bg,ink,.47),x,y,8,35);
    for(let j=0;j<3;j++) r(mix(bg,light,.6),x+2+j%2*3,y+3+j*4,2,2);
  }
  if (glow) for(let i=0;i<4+strength*2;i++) {
    const x=i%2 ? 92-(i*7)%20 : 3+(i*9)%20, y=7+(i*19)%68;
    if(power?.category==='SPA') r(glow,x-6,y,13,2);
    else if(power?.category==='KIN') poly(glow,x,y,x+6,y-8,x+3,y,x+5,y,x-3,y+8);
    else spark(glow,x,y,1+i%3);
  }
  const base = skin[a.skin], shade = mix(base,'#471e33',.33), dark = mix(base,ink,.62);
  const lit = mix(base,'#ffe7b6',.27), blush = mix(base,'#bf4746',.35);
  const gray = age<45 ? 0 : Math.min(.94,(age-44)/45);
  const hairBase = mix(hair[a.color],'#d4d1cd',gray);
  const hd = mix(hairBase,ink,.53), hl = mix(hairBase,'#ffdea7',.24);
  const style = Math.floor(a.hair/5), fringe = a.hair%5;
  const wide = 21 + a.face%4 + (child ? 2 : 0), jaw = Math.floor(a.face/4);
  const chin = baby ? 68 : child ? 69 : teen ? 71 : 72+jaw;
  const L=48-wide, R=48+wide;
  const cloth = coats[Math.floor(a.outfit/5)], seam = mix(cloth,ink,.49), trim = mix(cloth,light,.38);
  const cut=a.outfit%5;
  // Back hair and shoulders.
  if(!baby) {
    if([3,4,6,9,11].includes(style)) {
      const end=style===3 ? 61 : 83;
      oval(ink,48,40,30,32);r(ink,18,40,61,end-40);
      r(hd,20,40,57,end-42);
      for(const x of [21,25,67,72]) r(hairBase,x,49,2,end-53);
    }
    if(style===7 || style===9) {
      for(const x of style===7 ? [48] : [22,74]) {
        oval(ink,x,14,14,13);oval(hairBase,x,14,12,11);oval(hl,x-3,9,6,3);
      }
    }
    if(style===8) {oval(ink,72,41,13,30);oval(hd,72,41,11,28);}
  }
  const shoulder = child ? 17 : power?.category==='COR' ? 0 : 6;
  poly(ink,shoulder,96,shoulder+4,84,32,73,64,73,92-shoulder,84,96-shoulder,96);
  poly(cloth,shoulder+2,96,shoulder+6,85,34,74,62,74,90-shoulder,85,94-shoulder,96);
  poly(seam,54,78,71,79,90-shoulder,85,94-shoulder,96,54,96);
  poly(trim,shoulder+6,85,32,75,26,81,shoulder+6,89);
  r(ink,35,58,26,22); oval(ink,48,79,14,7);
  r(ink,32,74,4,5); r(ink,60,74,4,5);
  r(shade,37,58,22,22);oval(shade,48,79,11,5);poly(dark,37,67,59,65,59,76,41,81,37,78);
  if(cut===0) {oval(seam,48,86,17,7);r(cloth,32,86,33,10);r(trim,37,86,18,2);}
  if(cut===1 || cut===2) {
    for(const d of [-1,1]) {
      poly(cut===1 ? light : trim,48+d*13,70,48+d*25,81,48+d*12,91,48,85,48+d*12,78);
      poly(seam,48+d*22,79,48+d*25,87,48+d*12,96,48+d*15,88);
    }
    if(cut===1) poly(ink,43,86,53,86,51,91,53,96,43,96,45,91);
    else r(light,47,86,2,10);
  }
  if(cut===3) {r(ink,30,78,36,18);r(cloth,32,80,32,16);r(trim,32,80,32,2);r(seam,48,82,3,14);}
  if(cut===4) {r(trim,16,87,12,3);r(trim,68,87,12,3);r(ink,29,80,4,16);r(ink,63,80,4,16);}
  // Head silhouette, cast shadow and directional light.
  const eyeY = baby ? 48 : child ? 46 : 44;
  for(const x of [L,R]) {
    oval(ink,x,49,6,8);oval(shade,x,49,4,6);r(dark,x-1,47,3,5);
  }
  const j = (child ? 12 : 9) + jaw*3;
  function head(c: string, inset: number) {
    const l=L+inset, h=R-inset, y=chin-inset;
    oval(c,48,35,wide-inset,23-inset);
    poly(c,l,35,h+1,35,h,56,48+j, y-5,55,y,41,y,48-j,y-5,l+1,56);
  }
  head(ink,0);head(shade,2);
  oval(base,46,36,wide-4,20);
  poly(base,L+2,34,R-7,32,R-6,53,48+j-3,chin-7,51,chin-3,41,chin-3,50-j,chin-7,L+3,55);
  poly(lit,L+4,38,L+10,26,48,23,44,35,L+8,39);
  r(lit,L+5,50,6,2);r(lit,42,chin-6,8,2);
  if(age>=45) {
    for(const x of [L+6,R-10]) {r(shade,x,51,5);r(shade,x+1,53,3);r(dark,x,54);}
    if(old) {r(shade,39,29,17);r(shade,41,32,14);r(shade,37,60,1,5);r(dark,R-6,55,2,2);}
  }

  const scared=mood==='afraid', mad=mood==='angry', sad=mood==='sad', tired=mood==='tired';
  const eyeW=5+(a.eyes%2)+(child?1:0), eyeH=scared?5:tired?1:child?4:2+(a.eyes>>1)%2;
  for (const d of [-1,1]) {
    const x=48+d*(10+Math.floor(a.eyes/8)), y=eyeY;
    const tilt=mad?4:sad || scared?-4:a.brows%4-2;
    const browY=y-eyeH-4-(scared?2:0);
    const thick=2+Math.floor(a.brows/4);
    const tail = browY - tilt;
    poly(hd,x-d*7,browY+tilt,x+d,browY-1,x+d*7,tail,x+d*7,tail+2,x+d,browY+thick-1,x-d*7,browY+tilt+thick);
    if(tired || mood==='hurt') oval(mood==='hurt'&&d===1 ? '#925069':shade,x,y+3,7,3);
    oval(ink,x,y,eyeW+1,eyeH+1);
    oval(light,x,y+1,eyeW,eyeH);
    const iris = glow && strength>=3 ? glow : irises[a.iris];
    oval(iris,x,y+1,Math.min(eyeH+1,4),eyeH);
    r(ink,x-1,y-eyeH+1,3,eyeH*2);
    r(light,x-2,y-1,2,eyeH>1 ? 2 : 1);
    r(ink,x-eyeW,y-eyeH,eyeW*2+1,1);
    if(a.eyes%8>=4) r(ink,x+d*(eyeW+1)-1,y-eyeH-1,3,2);
    if(mood==='happy' || child) r(blush,x-3,y+6,7,2);
    if(sad) r('#8acee6',x+3*d,y+4,2,5);
    if(!baby && age>=45 && a.hair>4) r('#c7c4c0',48+d*(wide-2),37,2,8);
  }
  const noseY=eyeY+9+(a.nose%5)-(child?3:0), nw=a.nose<5?3:5;
  poly(shade,48,eyeY+1,49,eyeY+1,48+nw,noseY,46,noseY+1,49,noseY-2);
  r(dark,47-nw,noseY,2);r(dark,48+nw,noseY,2);r(lit,46,noseY-2,3,2);
  const mouthY = child?60:62, mw = 5+a.mouth%4;
  if(!teen && a.beard>0) {
    const kind=Math.floor(a.beard/5), fullness=a.beard%5;
    if(kind!==0) {
      const width=kind===1 ? 7+fullness : j+fullness;
      poly(hd,48-width,kind===3?51:60,41,65,55,65,48+width,kind===3?51:60,48+width,66,55,chin+fullness,41,chin+fullness,48-width,66);
      r(hairBase,42,chin-3,11,3);r(hl,43,chin-3,4);
    }
    if(kind!==1) poly(hd,38-fullness,62,43,57,53,57,58+fullness,62,50,60,46,60);
  }
  if(scared) oval(dark,48,mouthY,4,3);
  else {
    const bend=mood==='happy'?-3:sad||mad||mood==='hurt'?2:Math.floor(a.mouth/4)-1;
    r(mix(base,'#a72b49',.55),49-mw,mouthY,2*mw-1,2+Math.floor(a.mouth/6));
    r(ink,48-mw,mouthY,mw*2+1);
    for(const x of [48-mw,47+mw]) r(ink,x,mouthY+Math.min(0,bend),2,Math.abs(bend)+1);
    if(mood==='happy') r(light,49-mw,mouthY-1,2*mw-1,2);
  }
  if(mood==='hurt') {r('#e5c299',L+5,54,9,4);r(light,L+8,54,3,4);r('#923847',R-9,34,2,6);}
  // Twelve silhouettes with five fringe treatments.
  if(baby) {
    poly(hd,41,17,46,10,54,8,49,14,50,17);
  } else {
    const line=style===0 ? 20+fringe : 26+(old? -3:0);
    const crown=style===0?16:style===1?19:23;
    ctx.save(); ctx.beginPath(); ctx.rect(0,0,96,line); ctx.clip();
    oval(ink,48,29,wide+3,crown+2);
    oval(hairBase,48,29,wide+1,crown);
    ctx.restore();
    poly(hd,L-2,line,L+5,line-1,L+4,42,L,46);
    if(style===0) {
      r(hairBase,L+3,line-1,wide*2-6,fringe+1);
      for(let x=L+6;x<R-6;x+=3) r(hl,x,line-3+x%2);
    }
    poly(hd,R+2,line,R-6,line-1,R-4,43,R,46);
    if(old && [0,1,2,8].includes(style)) {
      poly(base,L+4,line+4,L+8,line-3,L+14,line+4);
      poly(shade,R-4,line+4,R-8,line-3,R-14,line+4);
    }
    if(style===5 || style===6) {
      for(let i=0;i<11;i++) {
        const x=19+6*i, y=10+Math.round((x-48)**2/40);
        oval(ink,x,y,7,8);oval(hairBase,x,y+1,6,7);oval(hl,x-2,y-2,3,2);
      }
    }
    if(style===10) for(let i=0;i<7;i++){
      const x=23+i*7;
      poly(hd,x,20,x+8,2+(i%3)*3,x+10,19);
      poly(hairBase,x+2,20,x+8,6+(i%3)*3,x+8,19);
    }
    if(style===11) for(const x of [L-1,R+1]) for(let i=0;i<8;i++) {
      oval(ink,x+i%2*2,33+i*6,5,5);oval(hairBase,x+i%2*2,33+i*6,4,4);r(hl,x-1,31+i*6,3,2);
    }
    if(style!==0) {
      const y=line;
      if(fringe===0) poly(hairBase,L,23,48,13,R,24,R-2,y+7,50,y-6,L+3,y+8);
      if(fringe===1) poly(hairBase,L,25,49,13,R,23,R-3,y+2,55,y-2,41,y+4,31,y+7);
      if(fringe===2) poly(hairBase,L,23,48,14,R,21,R-4,y+9,56,y+3,43,y-3,L+3,y+2);
      if(fringe===3) {r(hairBase,L+3,20,wide*2-5,y-16);r(hd,L+3,y+4,wide*2-5,2);r(base,39,y,2,6);}
      if(fringe===4) for(let i=0;i<5;i++) poly(hairBase,27+i*8,19,39+i*8,19,29+i*8,y+5+i%3);
      poly(hl,28,19,38,12,50,11,40,14,33,19);
      r(hl,34,20,6,2);r(hl,52,12,5,2);
      if([3,4,6,9].includes(style)) {
        const end=style===3?57:79;
        for(const x of [L-3,R+1]) {r(hairBase,x,27,5,end-27);r(hl,x,33,2,end-41);r(hd,x+4,35,2,end-35);}
      }
    }
  }

  const metal = ['#e5b861','#dae1ef','#5ee5d2','#f88382','#342840'][a.accessory%5];
  const acc = Math.floor(a.accessory/5);
  if(!baby && a.accessory) {
    if(acc===0 || acc===1) {
      for(const x of [37,59]) {
        const w=acc===0?8:9;
        r(metal,x-w,eyeY-5,w*2,2);r(metal,x-w,eyeY+6,w*2,2);
        r(metal,x-w,eyeY-4,2,10);r(metal,x+w-2,eyeY-4,2,10);
        if(acc===1) {r(ink,x-w+2,eyeY-3,2*w-4,9);r('#7c839b',x-5,eyeY-2,6,2);}
      }
      r(metal,44,eyeY-3,8,2);
    }
    if(acc===2) for(const x of [L-2,R+2]) {oval(ink,x,56,3,4);oval(metal,x,56,2,3);r(light,x-1,54,2,2);}
    if(acc===3) {r(metal,L-2,21,wide*2+5,5);r(light,L+2,22,12);}
    if(acc===4) {r(ink,60,13,9,9);spark(metal,64,17,4);r(metal,63,16,3,3);}
    if(acc===5) for(const x of [L-5,R+5]) {
      const d=x<48?1:-1;
      poly(ink,x-2,42,x-1,27,x+10*d,15,x+10*d,21,x+2,29,x+2,42);
      oval(ink,x,46,6,10);oval(metal,x,46,4,8);r(ink,x-1,42,3,8);
    }
  }
  if(glow && power) {
    const y=eyeY+6;
    switch(power.category) {
      case 'COR': for(const x of [L+6,R-10]) {r(glow,x,y,4,2);r(glow,x+1,y+3,4);} break;
      case 'KIN': poly(glow,59,y,65,y-2,61,y+3,65,y+2,56,y+10,60,y+5,56,y+6);break;
      case 'MAT': poly(glow,R-9,y,R-2,y-3,R-4,y+7,R-10,y+12);poly(light,R-7,y,R-2,y-3,R-5,y+4);break;
      case 'PSI': for(const x of [16,80]) spark(glow,x,31,5);spark(glow,48,31,4);break;
      case 'SPA': for(let i=0;i<3;i++)r(glow,68+i*3,44+i*5,15-i*3,2);break;
      case 'BIO': for(const d of [-1,1]) poly(glow,48+d*19,27,48+d*32,9,48+d*27,26);break;
      case 'TEC': r(glow,58,y,9,2);r(glow,65,y,2,7);r(glow,64,y+6,4,4);break;
      case 'PER': oval(ink,48,32,6,3);oval(glow,48,32,4,2);r(ink,47,30,2,5);break;
      case 'CAU': for(let i=0;i<8;i++)spark(glow,48+Math.cos(i*.785)*39,46+Math.sin(i*.785)*39,2);break;
      case 'ANO': for(const x of [35,58]) {r(glow,x,eyeY,5,2);r(glow,x+1,eyeY,2,9);} break;
    }
    if(strength>=6) for(const x of [37,59]) spark(glow,x,eyeY,4);
  }
}
