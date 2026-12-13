// Hand-drawn sprites. Each slash starts a scanline, dots are transparent.
// The shared ink contour keeps the silhouettes legible on both themes.
const sprites = {
  home: '.....r...rr/....rhr..rd/...rhrrr.rd/..rhrrrrrrd/.rhrrrrrrrrd/rhrrrrrrrrrrd/ddddddddddddd/.wwwwwwwwwwb/.wywwwwkbbwb/.wwwwggkbbwb/.wwwwgdwwwwb/.bbbbgdbbbbb',
  bolt: '.....yyyy/....ywwy/...ywwy/..ywwy/..ywy/...yyyyyy/..yyyyyyo/.....yyo/....yyo/...yyo/...yo/..o',
  log: 'rrrrrrrrrr/rddddddddd/rdwwwwwwbd/rdwbbbbwwd/rdwwwwwwwd/rdwbbbbwwd/rdwwwwwwwd/rdwbbbwwwd/rdwwwwwwwd/rdwwwwwwbd/rdddddrddd/......r',
  user: '...nnnn/...nnbbn/..nnbbbbn/..nbkkbkn/..nbyyybn/...bbbbb/....ooo/..tthwhtt/.ttttwttta/httttwtttaa/ttattwttaaa',
  more: '....bbb/.bb.bwb.bb/.bwbbbbwwb/..bbsssbb/bbbskkksbbb/bwbskkksbws/bbbskkksbbs/..bbsssbb/.bwbbbbbbb/.bb.bsb.bs/....sss',
  body: '..b......b/.bw......wb/.bw......wb/bbw......wbs/wbwwwwwwwwbs/bbbbbbbbbbbs/sbs......sbs/.bs......bs/.ss......ss/..s......s',
  book: 'wwww....wwww/wbbbw..wbbbw/wwwwwbbwwwwb/wwwwwbbwwwwb/wbbbwbbwbbwb/wwwwwbbwwwwb/wbbbwbbwbbwb/wwwwwbbwwwwb/ggggwbbwgggg/aaaaggggaaaa',
  rest: 'n/n..www/n.wwwwbttttt/nbbbbbhttttta/nwwwwwtttttta/nnnnnnnnnnnnn/ccccccccccccc/n..........n',
  health: '.rrr....rrr/rwwrr..rhrrr/rwhrrrrrrrrd/rrrrrrrrrrrd/rrrrrrrrrrdd/.rrrrrrrrdd/..rrrrrrdd/...rrrrdd/....rrdd/.....dd',
  clinic: '...bbbbbb/...bwrrwb/wwwwwrrwwwww/wbbwrrrrwbbw/wbbwwrrwwbbw/wwwwwrrwwwww/wbbwwwwwwbbw/wbbwwttwwbbw/wwwwwttwwwww/sssssaasssss',
  spark: '.....y...h/.....w..hhh/....ywy..h/....ywy/...yywyy/yywwwwwwwyy/...yywyy/....ywy/.h..ywy/hhh..w/.h...y',
  target: '....rrr....y/..rrwwwrr.yy/.rwwrrwwryyy/rwwrwwrrywwr/rwrwwwyywrwr/rwrwryyrwrwr/rwrwrrrwrwr/rwwrwwwrwwr/.rwwrrrwwr/..rrwwwrr/....rrr',
  strain: '...bbb/...bwb/...bwb/...bwbk/...brb/...brbk/...brb/..brrrb/.bwhrrrd/.brrrrrd/..rrrdd/...ddd',
  camera: '....sss/.yy.swws/bbbbbbbbbbbb/bkkkbbbbbrbs/bbbbaaaabbbs/bbbakwhkabbs/bbbakttkabbs/bbbakkkkabbs/sbbbaaaabbbs/ssssssssssss',
  shield: '.....y/...yywyy/yyywwwwwyyy/ywttthaatto/ywttttaaato/ywttttaaato/.yttttaaao/.yytttaaoo/..yyttaoo/...yyaoo/....yoo/.....o',
  tools: '.......bb..b/......bwb.bs/......bwbbbs/......bwwbs/.....bwbss/....bwbs/...bwbs/..bwbs/.bwbs/bkbs/bbs',
  briefcase: '....cccc/...c....c/nnnnnnnnnnnn/nccccccccccm/nccccccccccm/nmmmmyymmmmm/ccccyyyycccm/cccccyyccccm/cccccccccccm/mmmmmmmmmmmm',
  trend: '.......ggggg/.........wgg/........wg.g/...gg..wg..g/..ghggwg/.ghg.gg...gg/ghg.......gg/......gg..ga/..gg..gg..ga/..gg..ga..ga/..ga..ga..aa',
  door: 'cccccccc/cmnnnnnc/cmncccnc/cmncccnc/cmncccnc..g/cmnyccnggggg/cmncccnc..g/cmncccnc/cmncccnc/cmmmmmmc/sssssssss',
  people: '.......nnn/..ccc.nnoon/.cccco.nooo/.coooo..oo/..ooo..pppp/......ppppv/.gggggppppv/ghgggga.ppv/gggggga..vv/aaaaaaa',
  glass: 'wwwwwwwwwww/.w.......w/.bpppppppb/..bpppppb/...bpppb/....bvb/.....b/.....b/.....b/...bbbbb',
  box: '...yyyyyyy/..yywwyyyyo/.yywwyyyyyoo/yyywwyyyyyooo/oooowwooooocc/yyyoowoyyyocc/yyyooooyyyocc/yyyyyyyyyyocc/yyccccyyyyocc/yyccccyyyyoc/ooooooooooo',
  hand: '....o/..o.o.o/..o.o.o.o/..o.o.o.o/..ooooooo/o.owooooo/ooooooooc/.oooooooc/..oooooc/...cccc/..tttttt/..aaaaaa',
  fight: '...rrrrrr/..rhhrrrrr/.rhwrrrrrrd/.rhrrrrrrrd/.rrrrrrrrdd/rrrddrrrddd/rhrrdddddd/rrrrrrrrrd/.drrrrrrd/..dddddd/..wwwwww/..bbbyyb',
  mask: 'pp........pp/vppp....pppv/vppppppppppv/vkkkppppkkkv/.vwwkkkkwwv/.vppppppppv/..vvvvvvvv/...vv..vv',
  flurry: '.....h....h/....ht...ht/...ht...ht..h/..ht...ht..ht/.ht...ht..ht/ht...ht..ht/....ht..ht/...ht..ht/......ht',
  counter: '....t/...th/..thtttttt/.thhhhhhhht/thttttttttht/.tttt...atht/..ttt....att/...tt....att/....t...att/.......att',
  impact: '.....y/..r..y...r/..ryyyyyr/...yywyyr/oyyywwwyyyoo/.rywwwwwyr/..oywwwyyo/..ryywyyr/.rr..yy.rr/.....y',
  finisher: '..r.....or/..rr..rrro./..rorrroy..r/.rrorrooy.rr/rrroywyoyrro/royywwwyyroo/roywwwwwyroo/royywwwyyro/.royyyyyro/..rooyoor/...rrrrr',
  memorial: '...bbb/..bwwwb/.bwwwwwb/bwwwwwwwb/bwwwswwwb/bwssssswb/bwwwswwwb/bwwwswwwb/bwwwwwwwb/sssssssss/ggggggggg',
  dice: '.wwwwwwwwb/wwwwwwwwwbb/wkkwwwkkwbs/wkkwwwkkwbs/wwwwwwwwwbs/wwwwkwwwwbs/wwwwwwwwwbs/wkkwwwkkwbs/wkkwwwkkwbs/wwwwwwwwwb/.bbbbbbbb',
  money: 'gggggggggggg/ghhhhhhhhhhg/ghgggyyggghg/ghggyyyygghg/ghhgywyyghhg/ghggyyyygghg/ghgggyyggghg/ghhhhhhhhhhg/aaaaaaaaaaaa',
  lock: '...bbbb/..bw..bs/.bw....bs/.bw....bs/.bs....bs/yyyyyyyyyy/ywyyyyyyyo/ywyykkyyyo/yyyykkyyyo/yyyykkyyyo/yyyyyyyyyo/oooooooooo',
  mind: '...pp..pp/.pphp..phpp/phhpppppphpp/phppvppvpphp/ppppvppvpppp/.vppvppvppv/ppvvppppvvpp/phppppvppppv/vppvppvpppvv/.vpvppvppvv/...vvv.vv',
  chat: '.hhhhhhhhh/httttttttth/httttttttta/htkkkkkktta/httttttttta/htkkkktttta/httttttttta/.aaaaaaaaa/..tta/..ta',
  star: '.....y/....ywy/....ywy/...yywyy/yyyywwwyyyy/oyyyyyyyyyo/.oyyyyyyyo/..yyyyyyo/..yyyoyyo/.yyyo.oyyo/.yo.....oo',
  warning: '.....y/....ywy/....yyy/...yykyy/...yykyy/..yyykyyy/..yyykyyy/.yyyyyyyyy/.yyyykyyyy/yyyyyyyyyyy/ooooooooooo',
  pin: '...rrr/..rhrrr/.rhrrrrd/rhrwwwrrd/rrrwbwrrd/rrrwwwrrd/.rrrrrrd/..rrrrd/...rrd/....d',
  id: 'bbbbbssbbbbb/wwwwwwwwwwwb/wcccwwsssswb/wcoowwwwwwwb/wooowwsssswb/wwwwwwwwwwwb/wggggwssswwb/wgaagwwwwwwb/bbbbbbbbbbbb',
  scales: '.....y/....ywy/.yyyyyyyyy/.y...o...y/y.y..o..y.y/y.y..o..y.y/yyy..o..yyy/.o...o...o/.....o/...yyyyy/..ooooooo',
  seed: '........gggg/.......ghggg/gggg..ghggaa/ghggg.ghgga./ggghg.ggga/..ggagaa/....gg/.....g/.....g/...cccccc/..nnnnnnnn',
  sun: '.....y/.y...y...y/..y.....y/....yyy/...ywyyy/yy.yyyyo.yy/...yyyyo/....ooo/..y.....y/.y...y...y/.....y',
  moon: '....bb/...bw/..bwb...y/.bwwb..yyy/bwwbb...y/bwwbb/bwwbbb/.bwbbbb...b/..bbbbbbbb/...sssss',
  all: 'hhhhh.hhhhh/httta.httta/httta.httta/httta.httta/aaaaa.aaaaa/.........../hhhhh.hhhhh/httta.httta/httta.httta/httta.httta/aaaaa.aaaaa',
  car: '...rrrrrr/..rhhhhhhr/..rhbbbbbr/.rbbbbbbbbr/rrrrrrrrrrrr/rwwrrrrrrwwd/ryyrrrrrryyd/ddddbbbbdddd/.kk......kk/.ss......ss',
  chip: '..b.b.b.b/.aaaaaaaaa/batttttttab/.athhhhta/bathkkkhtab/.athkkkhta/bathhhhhtab/.attttttta/.aaaaaaaaa/..b.b.b.b',
  paint: '....yyyyy/..yywwyyyy/.yrryyggyyy/yhrryyggyyyo/yyyyyyyyyyyo/yttyyppyyyo/yttyyppyo/.yyyyyyo..yo/..yyyyyyyyoo/...ooooooo',
  shop: '.bbbbbbbbbb/.rrwwrrwwrr/rrwwrrwwrrww/ddbbddbbddbb/.c........c/.ctttttwwnc/.chttttwwnc/.ctttttwwnc/.cccccccccc/.nnnnnnnnnn',
  bank: '.....yy/...yywwyy/.yywwwwwwyy/oooooooooooo/.bb..bb..bb/.wb..wb..wb/.wb..wb..wb/.wb..wb..wb/.bs..bs..bs/bbbbbbbbbbbb/ssssssssssss',
  coffee: '...w..w/..w..w/...w..w/wwwwwwww/wnnnnnnwbb/wwwwwwww..b/bwrrrrrw..b/bwwrrrwwbb/.bwrrwwb/..bbbbb/bbbbbbbbbbb',
  smile: '...yyyyy/.yywwyyyyo/.yyyyyyyyo/yyyyyyyyyyo/yyykkyykkyyo/yyykkyykkyyo/yyyyyyyyyyo/.yykyyykyo/.yyykkkyyo/..yyyyyyo/...ooooo',
  gift: '...rr..rr/..rwwrrwwr/...rrrrrr/yyyyyrryyyyy/ooooorrooooo/.yyyyrryyyy/.yyyyrryyyy/.yyyyrryyyy/.yyyyrryyyy/.oooorroooo',
  phone: '.ggg/gghg/ghgg/gggg/agg.....g/.agg...ggg/..agg.gghgg/...aggggggg/....aagggg/......aaa',
  crown: '.....y/y...ywy...y/yy..yry..yy/yyy.yyy.yyy/oyyyyyyyyyo/.yyyyyyyyy/.oorooooro/.yyyyyyyyy/.ooooooooo',
  shirt: '...tt..tt/..httaattt/.hhtttttttt/hhttttttttta/ttattttttaaa/aa.tttttta/...tttttta/...tttttta/...aaaaaaa',
  game: '..bbbbbbbb/.bwwwwwwwbb/.wwkwwwwrwb/bwkkkwwgwwbs/bwwkwwwwwwbs/bwwwbbbbwwbs/bbbs....bbbs/ss........ss',
  arrow: '.....g/.....gg/.....ghg/gggggghgg/ahhhhhhhgg/aaaaaagga/.....gga/.....ga/.....a',
  close: 'rr.....rr/rhr...rhr/.rhr.rhr/..rhrhr/...rhr/..rhrhr/.rhr.rhr/rhr...rhr/rr.....rr',
} as const;
export type IconName = keyof typeof sprites;
const palette = {
  k:'#241e33', w:'#fff7da', b:'#afc5db', s:'#637799',
  r:'#f45458', d:'#a72d48', y:'#ffd45b', o:'#ec9140',
  g:'#50bc79', a:'#237060', h:'#bdf9e5', t:'#39c6c3',
  p:'#de8fdb', v:'#814b9e', n:'#67405a', c:'#bc7752', m:'#81463b',
};

// Merge pixels of the same colour into one SVG path, once per icon.
function renderSprite(sprite: string) {
  const rows = sprite.split('/');
  const dx = Math.floor((16 - Math.max(...rows.map(row => row.length))) / 2);
  const dy = Math.floor((16 - rows.length) / 2);
  const layers = new Map<string, string>();
  const pixel = (key: string, x: number, y: number) =>
    layers.set(key, (layers.get(key) ?? '') + `M${x+dx} ${y+dy}h1v1h-1z`);
  rows.forEach((row,y) => [...row].forEach((key,x) => {
    if (key === '.') return;
    for (const [i,j] of [[0,1],[0,-1],[1,0],[-1,0]]) {
      const neighbor = rows[y+j]?.[x+i];
      if (!neighbor || neighbor === '.') pixel('k',x+i,y+j);
    }
    pixel(key,x,y);
  }));
  return [...layers].map(([key,d]) => <path key={key} fill={palette[key as keyof typeof palette]} d={d} />);
}
const art = Object.fromEntries(Object.entries(sprites).map(([name,sprite]) => [name,renderSprite(sprite)]));
export function Icon({ name }: { name: IconName }) {
  return <svg className="icon" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" focusable="false">{art[name]}</svg>;
}
