/* Rysunki do etapów parzenia. Każdy etap ma kod sceny (sc), a scena jest rysowana z prostych części.
   Elementy .lv przesuwają się razem z postępem etapu: data-a i data-b to przesunięcie na początku i na końcu. */
const SCN = {L:'#a98a66', W:'#b4d8e6', C:'url(#kf)', M:'#fffdf8', G:'#fffaf3', D:'#4a2c1f', S:'#cdbfae', S2:'#a99a88', R:'#a23b2a', P:'#ead9c2'};
const svgA = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
const DR = {
  n:0,
  p:(d, f = 'none', s = SCN.L, w = 2.5) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`,
  r:(x, y, w, h, f, rx = 0, s = 'none') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" stroke="${s}" stroke-width="2"/>`,
  live:(a, b, h) => `<g class="lv" data-a="${a.toFixed(1)}" data-b="${b.toFixed(1)}" style="transform:translateY(${a.toFixed(1)}px)">${h}</g>`,
  // naczynie: d obrys, y0 poziom pełny, y1 dno, a→b wypełnienie 0–1
  ves(d, y0, y1, a, b, col = SCN.C, o = {}) {
    const id = 'c' + (++DR.n), H = y1 - y0, em = q => q <= .004 ? H + 14 : (1 - q) * H;
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${o.bg || SCN.G}"/><g clip-path="url(#${id})">${o.under || ''}${DR.live(em(a), em(b), `<rect x="0" y="${y0}" width="320" height="${H + 30}" fill="${col}"/>${o.foam ? `<rect x="0" y="${y0 - 5}" width="320" height="${o.foam}" fill="${o.fc || '#e7cda8'}"/>` : ''}`)}${o.in || ''}</g>${DR.p(d)}`;
  },
  kettle:(x, y, y2, col = SCN.W) => `${DR.flow(x, y + 1, y2, col)}<g transform="translate(${x} ${y})"><path d="M0 0C3-11 11-5 16 3L25 13" ${svgA} stroke="${SCN.D}" stroke-width="5"/><path d="M49-19c14-4 22 10 11 20" ${svgA} stroke="${SCN.D}" stroke-width="4"/><path d="M20-10L46-22L58 6L31 19z" fill="${SCN.D}" stroke="${SCN.D}" stroke-width="4" stroke-linejoin="round"/><circle cx="31" cy="-19" r="3" fill="${SCN.D}"/></g>`,
  flow:(x, y, y2, col = SCN.W, w = 4) => y2 <= y ? '' : `<path d="M${x} ${y}V${y2}" stroke="${col === SCN.C ? '#5a3420' : col}" stroke-width="${w}" stroke-linecap="round"/><path class="fl" d="M${x} ${y}V${y2}" stroke="#fff" opacity=".45" stroke-width="${w / 2.6}"/>`,
  drip:(x, y) => [0, 11, 22].map(i => `<circle cx="${x}" cy="${y + i}" r="${2.2}" fill="#5a3420"/>`).join(''),
  scale:t => `${DR.r(38, 187, 134, 15, SCN.D, 5)}${t ? `<rect x="80" y="189.500" width="50" height="10" rx="3" fill="#f5ece0"/><text x="105" y="198" text-anchor="middle" class="sc">${t}</text>` : ''}`,
  ground:() => `<path d="M30 188H180" stroke="${SCN.P}" stroke-width="4" stroke-linecap="round"/>`,
  steam:(x, y, n = 3) => Array.from({length:n}, (_, i) => `<path class="stm" style="animation-delay:${i * .4}s" d="M${x + (i - (n - 1) / 2) * 15} ${y}c-6-7 6-11 0-19" ${svgA} stroke="${SCN.S}" stroke-width="3"/>`).join(''),
  arr(x, y, x2, y2) { const a = Math.atan2(y2 - y, x2 - x), h = d => `${(x2 - 9 * Math.cos(a + d)).toFixed(1)} ${(y2 - 9 * Math.sin(a + d)).toFixed(1)}`; return `<path d="M${x} ${y}L${x2} ${y2}M${h(.6)}L${x2} ${y2}L${h(-.6)}" ${svgA} stroke="${SCN.R}" stroke-width="3.500"/>`; },
  swirl:(x, y, r = 22) => `<path d="M${x - r} ${y - 3}a${r} ${r * .38} 0 1 0 ${r * 1.1} ${-r * .3}M${x + r * .1 + 9} ${y - r * .3 - 9}l-9 5.500 7 8" ${svgA} stroke="${SCN.R}" stroke-width="3.500"/>`,
  spoon:(x, y, a = 20, col = SCN.S2) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0-6V-74" stroke="${col}" stroke-width="4.500" stroke-linecap="round"/><ellipse cx="0" cy="3" rx="7.500" ry="11" fill="${col}"/></g>`,
  flame:(x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${[-20, 0, 20].map(i => `<path d="M${i} 0c-9-7-2-13 0-20 3 6 10 12 0 20z" fill="#e08a3c"/><path d="M${i} 0c-4-4-1-7 0-10 2 3 5 6 0 10z" fill="#f7d08a"/>`).join('')}</g>`,
  hob:(on = 1) => `${on ? DR.flame(105, 186, on) : ''}${DR.r(62, 187, 86, 11, SCN.D, 4)}`,
  ice:(x, y) => `<g stroke="#8fc0d2" stroke-width="1.500" fill="#e4f3f8"><rect x="${x}" y="${y}" width="17" height="17" rx="3" transform="rotate(-10 ${x} ${y})"/><rect x="${x + 21}" y="${y - 3}" width="17" height="17" rx="3" transform="rotate(12 ${x + 21} ${y})"/></g>`,
  // filiżanka / kubek
  mug:(x, y, w, h, a, b, col = SCN.C, o = {}) => `<path d="M${x + w - 3} ${y + h * .22}c${h * .42}-4 ${h * .42} ${h * .56} -2 ${h * .5}" ${svgA} stroke="${SCN.L}" stroke-width="4"/>${DR.ves(`M${x} ${y}H${x + w}L${x + w - 5} ${y + h - 10}a10 10 0 0 1-10 9H${x + 15}a10 10 0 0 1-10-9z`, y + 8, y + h - 1, a, b, col, o)}`,
  layers(ly, x, y, w, h, tall) {   // napój w warstwach, od dołu
    const col = {e:SCN.D, c:'#2b1510', m:'#f3e4cf', f:'#fffdf8', w:'#8a5432', g:'#6f9a3f', mg:'#b9cf94', i:'#fbf4e8', j:SCN.D}; let yy = y + h, s = '';
    ly.forEach(([k, q]) => { const t = q * (h - 8); yy -= t; s += `<rect x="0" y="${yy.toFixed(1)}" width="210" height="${(t + 1).toFixed(1)}" fill="${col[k] || SCN.D}"/>`; if (k === 'f') s += [0, .2, .42, .63, .85, 1].map((p, i) => `<circle cx="${(x + p * w).toFixed(1)}" cy="${(yy + 2).toFixed(1)}" r="${[8, 9, 8, 10, 8, 8][i]}" fill="${col.f}"/>`).join(''); if (k === 'i' || k === 'j') s += DR.ice(x + w / 2 - 20, yy + 5); });
    const id = 'c' + (++DR.n), d = tall ? `M${x} ${y}H${x + w}L${x + w - 6} ${y + h - 6}a6 6 0 0 1-6 6H${x + 12}a6 6 0 0 1-6-6z` : `M${x} ${y}H${x + w}L${x + w - 9} ${y + h - 12}a12 12 0 0 1-12 12H${x + 21}a12 12 0 0 1-12-12z`;
    return `<clipPath id="${id}"><path d="${d}"/></clipPath>${tall ? '' : `<path d="M${x + w - 4} ${y + h * .2}c${h * .4}-4 ${h * .4} ${h * .5} -4 ${h * .46}" ${svgA} stroke="${SCN.L}" stroke-width="4"/>`}<path d="${d}" fill="#ecdfcd"/><g clip-path="url(#${id})">${s}</g>${DR.p(d)}`;
  },
  jug:(x, y, a, b, rot = 0, o = {}) => `<g transform="rotate(${rot} ${x + 30} ${y + 30})">${DR.p(`M${x + 58} ${y + 16}c24-2 22 34-3 34`, 'none', SCN.S2, 5)}${DR.ves(`M${x - 6} ${y}H${x + 58}L${x + 63} ${y + 60}a8 8 0 0 1-8 8H${x + 5}a8 8 0 0 1-8-8L${x + 3} ${y + 14}z`, y + 10, y + 68, a, b, SCN.M, {bg:'#ded3c5', ...o})}</g>`
};

/* --- przelewy --- */
const CONE = {
  v60:{d:'M62 58H148L115 104H95z', y0:63, y1:103, base:() => DR.r(74, 104, 62, 6, SCN.S2, 3), srv:'M80 114H130L141 172a11 11 0 0 1-11 13H80a11 11 0 0 1-11-13z', s0:126, s1:184, out:110},
  switch:{d:'M62 48H148L118 88H92z', y0:53, y1:87, base:() => DR.r(84, 88, 42, 16, SCN.D, 4) + DR.r(76, 104, 58, 6, SCN.S2, 3), srv:'M80 114H130L141 172a11 11 0 0 1-11 13H80a11 11 0 0 1-11-13z', s0:126, s1:184, out:104},
  chemex:{d:'M64 40H146L112 104H98z', y0:48, y1:103, base:() => '', srv:'M98 104H112L147 168a12 12 0 0 1-10 17H73a12 12 0 0 1-10-17z', s0:122, s1:184, out:104}
};
/* ile wody jest w filtrze (lejek), a ile już w dzbanku, przed etapem i po nim */
function dripState(r, i) {
  let srv = 0, cone = 0, prev = 0; const mx = Math.max(...r.s.map(s => s.to || 0), 1); let st;
  for (let j = 0; j <= i; j++) { const s = r.s[j], k = s.sc || '', cl = /shut|soak/.test(k), a = [srv, cone]; if (s.to) prev = s.to / mx;
    if (cl) cone = Math.min(1, s.to ? .9 : cone || .9);
    else if (s.to) { srv = Math.max(srv, prev * .8 - (j ? 0 : .8 * prev)); cone = j ? .85 : .3; }
    else if (/wait|drain|open/.test(k)) { const last = !r.s.slice(j + 1).some(x => x.to); srv = prev * (last ? 1 : .94); cone = last && !/wait/.test(k) ? 0 : .12; }
    else if (/lift|icestir|done/.test(k)) { srv = 1; cone = 0; }
    st = {a, b:[srv, cone]}; }
  return st;
}
function dripScene(r, i, k, o) {
  const v = CONE[r.m] || CONE.v60, {a, b} = dripState(r, i), ice = /iced/.test(r.id), pour = /pour|shut/.test(k), run = !/shut|soak|lift|icestir/.test(k) && !(i === 0);
  const lift = k === 'lift', bed = `<path d="${v.d}" fill="none"/>${DR.r(0, v.y1 - 13, 210, 20, '#5a3420')}`;
  const soak = /soak|open/.test(k), wcol = soak ? '#9a6b48' : SCN.W;
  const srv = DR.ves(v.srv, v.s0, v.s1, ice ? .18 + a[0] * .8 : a[0], ice ? .18 + b[0] * .8 : b[0], SCN.C, {in:ice && k !== 'icestir' ? DR.ice(84, 160) : ice ? DR.ice(86, 148) : ''});
  const paper = r.m === 'chemex' ? 'M58 36L98 104H112L152 36z' : v.d;
  let cone = `${DR.p(r.m === 'chemex' ? paper : v.d.replace(/^M62/, 'M58').replace('H148', 'H152'), '#fffdf8', '#d9c7ae', 2)}${DR.ves(v.d, v.y0, v.y1, a[1], b[1], wcol, {bg:'#fffdf8', in:bed})}${v.base()}`;
  if (r.m === 'chemex') cone += `<path d="M93 98H117L119 112H91z" fill="#8a5432"/>`;
  if (r.m === 'switch') { const sh = /shut|soak/.test(k); cone += `<g transform="rotate(${sh ? -24 : 24} 126 96)">${DR.r(124, 92, 26, 7, SCN.R, 3)}</g><circle cx="105" cy="96" r="4.500" fill="${sh ? SCN.S : '#5a3420'}"/><text x="152" y="${sh ? 88 : 116}" class="sm">${sh ? T('zamknięty', 'closed') : T('otwarty', 'open')}</text>`; }
  if (k === 'icestir') return srv + DR.spoon(108, 168, 14) + DR.swirl(104, 128, 17) + DR.scale('');
  const lt = lift ? -28 : 0;
  return `${srv}${run && !lift ? DR.flow(105, v.out, v.s0 + (1 - Math.max(.05, b[0])) * (v.s1 - v.s0), SCN.C, 2.6) : ''}${lift ? DR.drip(105, 88) + DR.arr(164, 92, 164, 58) : ''}<g transform="translate(0 ${lt})">${cone}</g>
  ${pour || k === 'open' && 0 ? DR.kettle(105, 24, v.y0 + 16) : ''}${k === 'swirl' ? DR.swirl(105, v.y0 - 12, 34) : ''}${k === 'stir' ? DR.spoon(108, v.y0 + 18, 16) + DR.swirl(100, v.y0 - 14, 26) : ''}${DR.scale(o.to)}`;
}

/* --- AeroPress --- */
function apScene(r, i, k, o) {
  const pr = o.cap && o.cap !== 'std', inv = k[0] === 'i', done = k === 'cupstir';
  const mx = Math.max(...r.s.map(s => s.to || 0)), any = mx > 0, pv = any ? r.s.slice(0, i).reduce((m, s) => s.to || m, 0) / mx : /pour/.test(k) ? 0 : 1, nw = any ? r.s[i].to ? r.s[i].to / mx : pv : 1;
  const mug = (a, b, y = 128) => DR.mug(76, y, 58, 57, a, b);
  if (done) return DR.mug(66, 108, 74, 76, .8, .8) + DR.spoon(102, 160, 14) + DR.swirl(100, 98, 24) + DR.steam(150, 104, 1) + DR.ground();
  if (k === 'flip') return `${DR.p('M120 30c42 14 46 78 10 104M140 126l-11 9 13 5', 'none', SCN.R, 4)}<g transform="translate(-14 -6)"><g transform="translate(0 98) scale(1 -1)">${DR.mug(62, 24, 56, 50, 0, 0)}</g></g><g transform="translate(-14 0)">${DR.ves('M70 80H110V150H70z', 84, 150, 1, 1, '#7a4a2e')}${DR.r(64, 74, 52, 8, SCN.D, 3)}${DR.r(74, 150, 32, 30, SCN.S2, 3)}${DR.r(66, 178, 48, 7, SCN.S2, 3)}</g>${DR.ground()}`;
  if (inv) { // odwrócony: tłok na dole, otwór u góry
    const pour = k === 'ipour';
    return `${DR.r(89, 142, 32, 34, SCN.S2, 3)}${DR.r(81, 176, 48, 9, SCN.S2, 3)}${DR.ves('M84 66H126V150H84z', 72, 140, pv * .92, nw * .92, pour ? '#9cc3cf' : '#7a4a2e', {in:DR.r(80, 128, 50, 12, '#5a3420') + DR.r(80, 139, 50, 12, SCN.D)})}${k === 'icap' ? DR.r(78, 58, 54, 9, SCN.D, 3) + DR.p('M80 52H130', 'none', '#fffdf8', 4) + DR.swirl(105, 40, 28) : ''}${k === 'istir' ? DR.spoon(108, 112, 14) : ''}${pour ? DR.kettle(105, 28, 82) : ''}${DR.scale(o.to)}`;
  }
  const press = k === 'press', y0 = press ? 0 : 0, plug = press || k === 'plug' || k === 'swirl' || (k === 'wait' && o.plug);
  const rod = `${DR.r(91, 8 + 0, 28, 46, SCN.S2, 3)}${DR.r(82, 3, 46, 8, SCN.S2, 3)}${DR.r(86, 50, 38, 11, SCN.D, 3)}`;
  return `${mug(press ? .06 : .02, press ? .8 : .02)}${press ? DR.flow(105, 126, 150, SCN.C, 3) : ''}
  ${DR.ves('M85 40H125V116H85z', 62, 108, press ? .96 : pv, press ? .1 : nw, k === 'pour' ? '#9cc3cf' : '#7a4a2e', {in:DR.r(80, 105, 50, 12, '#5a3420')})}
  ${plug ? press ? DR.live(0, 43, rod) + DR.arr(152, 22, 152, 62) : rod : ''}${DR.r(76, 112, 58, 6, SCN.L, 3)}${DR.r(82, 117, 46, pr ? 12 : 9, pr ? SCN.R : SCN.D, 3)}
  ${k === 'pour' ? DR.kettle(105, 24, 74) : ''}${k === 'stir' || k === 'unplug' ? DR.spoon(107, 88, 12) + DR.swirl(100, 32, 22) : ''}${k === 'swirl' ? DR.swirl(105, 78, 40) : ''}${DR.scale(o.to)}`;
}

/* --- french press --- */
function fpScene(r, i, k, o) {
  const jar = (a, b, col, x = {}) => `<path d="M136 74c30-4 30 78 0 74" ${svgA} stroke="${SCN.D}" stroke-width="7"/>${DR.ves('M72 60H136V176a8 8 0 0 1-8 8H80a8 8 0 0 1-8-8z', 76, 182, a, b, col, x)}<path d="M72 60l-9-5" stroke="${SCN.L}" stroke-width="3" stroke-linecap="round"/>`;
  const plunger = (y, l) => `<path d="M104 ${y}V${l}" stroke="${SCN.S2}" stroke-width="4"/><circle cx="104" cy="${y - 3}" r="7" fill="${SCN.D}"/><rect x="75" y="${l}" width="58" height="7" rx="2" fill="${SCN.S2}"/>`;
  const lid = `<path d="M68 60c0-12 72-12 72 0z" fill="${SCN.S2}"/>`, crust = DR.r(60, 76, 90, 10, '#5a3420');
  if (k === 'pour') return jar(0, 1, '#8c5f41', {in:''}) + DR.kettle(100, 26, 90) + DR.scale(o.to);
  if (k === 'wait') return jar(1, 1, SCN.C, {in:crust}) + DR.steam(104, 52) + DR.scale('');
  if (k === 'settle') return jar(1, 1, SCN.C, {in:DR.r(60, 172, 90, 14, '#1f120c')}) + DR.steam(104, 52, 2) + DR.scale('');
  if (k === 'crust') return jar(1, 1, SCN.C, {in:DR.r(60, 76, 34, 8, '#5a3420') + DR.r(116, 76, 34, 8, '#e7cda8')}) + DR.spoon(108, 84, 16) + DR.arr(66, 38, 90, 60) + DR.scale('');
  if (k === 'lid') return jar(1, 1, SCN.C, {in:crust}) + plunger(24, 66) + lid + DR.scale('');
  if (k === 'press') return jar(1, 1, SCN.C, {in:DR.live(0, 88, `<path d="M104 -80V70" stroke="${SCN.S2}" stroke-width="4"/><rect x="74" y="70" width="60" height="8" fill="${SCN.S}"/>`)}) + lid + DR.live(0, 34, `<path d="M104 18V52" stroke="${SCN.S2}" stroke-width="4"/><circle cx="104" cy="15" r="7" fill="${SCN.D}"/>`) + DR.arr(156, 14, 156, 48) + DR.scale('');
  return `<g transform="translate(34 -34) rotate(-52 104 120) scale(.82)">${jar(1, 1, SCN.C)}${lid}</g>${DR.flow(56, 96, 140, SCN.C)}${DR.mug(30, 128, 52, 56, .5, .7)}${DR.ground()}`;
}

/* --- kawiarka --- */
function mokaPot(q, o = {}) {
  const lid = o.open ? `<path d="M138 62L166 28L171 34L146 68z" fill="${SCN.S2}"/>` : `<path d="M76 62L105 48L134 62z" fill="${SCN.S2}"/><circle cx="105" cy="46" r="4.500" fill="${SCN.D}"/>`;
  return `${lid}<path d="M136 70c26-2 24 32 16 44" ${svgA} stroke="${SCN.D}" stroke-width="8"/>${DR.ves('M74 62H137L127 114H84L79 80L70 66z', 70, 113, q[0], q[1], SCN.C, {bg:'#e6dfd6'})}<path d="M105 113V${q[1] > 0 || o.flow ? 78 : 88}" stroke="${SCN.S2}" stroke-width="7"/>${o.flow ? `<path class="stm" d="M105 78c-9-8-13 0-14 12M105 78c9-8 13 0 14 12" ${svgA} stroke="#5a3420" stroke-width="4"/>` : ''}${DR.r(80, 114, 51, 9, SCN.S2, 2)}<path d="M83 123H128L140 166H71z" fill="${SCN.S}" stroke="${SCN.S2}" stroke-width="2.500" stroke-linejoin="round"/><circle cx="120" cy="144" r="3.500" fill="${SCN.S2}"/>`;
}
function mokaScene(r, i, k) {
  if (k === 'heat') return mokaPot([0, 0], {open:/hot/.test(r.id)}) + DR.hob(/hot/.test(r.id) ? .6 : .9);
  if (k === 'flow') return mokaPot([.1, .75], {open:/hot/.test(r.id), flow:1}) + DR.hob(.45);
  if (k === 'cool') return `<g transform="translate(-10 14)">${mokaPot([.8, .8], {open:1})}</g>${DR.p('M200 138H166V144', 'none', SCN.S2, 9)}${DR.flow(166, 150, 176)}<path d="M52 166c14 22 92 22 118-6" ${svgA} stroke="${SCN.W}" stroke-width="7"/><path d="M36 176a68 24 0 0 0 138 0" fill="${SCN.S}" stroke="${SCN.S2}" stroke-width="2.500"/>`;
  if (k === 'off') return `<g transform="translate(0 -26)">${mokaPot([.8, .8])}</g>${DR.steam(70, 34, 2)}${DR.arr(44, 146, 44, 108)}${DR.hob(0)}`;
  return `<g transform="translate(38 -40) rotate(-42 105 110) scale(.86)">${mokaPot([1, 1])}</g>${DR.flow(52, 92, 142, SCN.C)}${DR.mug(28, 132, 48, 52, .5, .7)}${DR.ground()}`;
}

/* --- ekspres ciśnieniowy --- */
const cupStir = () => DR.mug(66, 118, 70, 66, .7, .7, SCN.C, {foam:6}) + DR.spoon(102, 160, 14) + DR.swirl(100, 106, 22) + DR.ground();
function espScene(r, i, k, o) {
  if (k === 'cupstir') return cupStir();
  const two = [97, 113].map(x => DR.flow(x, 98, 150, SCN.C, 3)).join('');
  return `<path d="M40 14H168V56H146V184H168V198H40V184H62V56H40z" fill="${SCN.S}" opacity=".55"/>${DR.r(40, 14, 128, 42, SCN.D, 8)}<circle cx="142" cy="35" r="11" fill="#f5ece0"/><path d="M142 35l6-6" stroke="${SCN.R}" stroke-width="2.500" stroke-linecap="round"/>${DR.r(78, 56, 54, 13, SCN.S2, 3)}<path d="M80 69H130L124 88H86z" fill="${SCN.S2}"/>${DR.r(24, 73, 60, 9, SCN.D, 5)}<path d="M97 88v7M113 88v7" stroke="${SCN.S2}" stroke-width="7"/>${two}${DR.mug(78, 136, 52, 46, .02, .72, SCN.C, {foam:6})}${DR.scale(o.to)}`;
}

/* --- syfon --- */
function siphonScene(r, i, k) {
  const top = (a, b, col, x) => DR.ves('M80 22H130C138 60 134 84 114 92H96C76 84 72 60 80 22z', 36, 91, a, b, col, x), low = (a, b, col) => DR.ves('M98 116C62 122 66 172 105 172S148 122 112 116z', 124, 172, a, b, col);
  const tube = `<path d="M105 92V160" stroke="${SCN.L}" stroke-width="7"/><path d="M105 92V160" stroke="${SCN.G}" stroke-width="3"/>`, st = `<path d="M150 14V190M150 108H108" stroke="${SCN.S2}" stroke-width="5" stroke-linecap="round"/>${DR.r(96, 104, 18, 12, SCN.D, 3)}`;
  const burn = f => `${f ? `<path d="M105 194c-10-7-3-10 0-19 4 7 11 12 0 19z" fill="#e08a3c" transform="scale(${f}) translate(${(105 / f - 105).toFixed(1)} ${(195 / f - 195).toFixed(1)})"/>` : ''}${DR.r(86, 194, 38, 10, SCN.D, 4)}`;
  if (k === 'up') return st + low(.95, .1, SCN.W) + tube + top(.02, .9, SCN.W) + burn(1) + DR.arr(62, 132, 62, 92);
  if (k === 'add') return st + low(.1, .1, SCN.W) + tube + top(.9, .9, '#8c5f41') + burn(.7) + DR.spoon(108, 62, 14) + DR.swirl(98, 18, 20);
  if (k === 'soak') return st + low(.1, .1, SCN.W) + tube + top(.9, .9, SCN.C, {in:DR.r(60, 36, 90, 8, '#8a5432')}) + burn(.7) + DR.steam(105, 20, 2);
  if (k === 'off') return st + low(.1, .1, SCN.W) + tube + top(.9, .9, SCN.C) + burn(0) + DR.spoon(108, 62, 14) + DR.swirl(98, 18, 20);
  if (k === 'down') return st + tube.replace(/fffaf3/g, '5a3420') + low(.1, .9, SCN.C) + top(.9, .12, SCN.C, {in:DR.r(60, 82, 90, 14, '#5a3420')}) + burn(0) + DR.arr(62, 70, 62, 110);
  return `<g transform="translate(26 -46) rotate(-40 105 140)">${low(1, 1, SCN.C)}${DR.r(96, 104, 18, 14, SCN.D, 3)}<path d="M112 110H160" stroke="${SCN.D}" stroke-width="8" stroke-linecap="round"/></g>${DR.flow(72, 74, 140, SCN.C)}${DR.mug(46, 130, 54, 54, .5, .7)}${DR.ground()}`;
}

/* --- ekspres przelewowy --- */
function dripMachine(r, i, k) {
  const pot = (a, b, x = 0) => `<path d="M${134 + x} 126c24-2 24 44 0 44" ${svgA} stroke="${SCN.D}" stroke-width="7"/>${DR.ves(`M${80 + x} 116H${132 + x}L${140 + x} 172a10 10 0 0 1-10 11H${82 + x}a10 10 0 0 1-10-11z`, 128, 182, a, b)}`;
  if (k === 'serve') return `<g transform="translate(20 -44) rotate(-46 105 150)">${pot(1, 1)}</g>${DR.flow(56, 88, 140, SCN.C)}${DR.mug(30, 130, 54, 54, .5, .7)}${DR.ground()}`;
  return `<path d="M46 18H150V60H66V186H168V200H46z" fill="${SCN.D}"/><path d="M78 60H142L130 98H90z" fill="${SCN.S2}"/>${DR.r(78, 60, 64, 6, '#fffdf8')}<circle cx="136" cy="38" r="5" fill="#e08a3c"/>${DR.r(52, 70, 10, 90, SCN.W, 4)}${pot(.05, .8)}${DR.flow(106, 98, 150, SCN.C, 3)}`;
}

/* --- cupping --- */
const bowl = (x, y, w, a, b, o = {}) => DR.ves(`M${x} ${y}H${x + w}C${x + w - 3} ${y + w * .42} ${x + w * .72} ${y + w * .56} ${x + w * .68} ${y + w * .58}H${x + w * .32}C${x + w * .28} ${y + w * .56} ${x + 3} ${y + w * .42} ${x} ${y}z`, y + 7, y + w * .58, a, b, o.col || SCN.C, o);
function cupScene(r, i, k, o) {
  const c = (x, y) => DR.r(x, y, 100, 9, '#5a3420'), therm = t => `<g>${DR.p('M170 88V44a7 7 0 0 1 14 0V88a12 12 0 1 1-14 0z', SCN.G)}<circle cx="177" cy="98" r="8" fill="${SCN.R}"/><path d="M177 96V${t}" stroke="${SCN.R}" stroke-width="6" stroke-linecap="round"/></g>`;
  if (k === 'pour') return bowl(20, 134, 52, 1, 1, {in:c(10, 139)}) + bowl(138, 134, 52, 0, 0, {in:DR.r(130, 156, 70, 12, '#5a3420')}) + bowl(64, 118, 82, 0, 1, {in:'', col:'#9a6b48'}) + DR.kettle(105, 40, 126) + DR.scale(o.to);
  if (k === 'crust') return [[20, 134, 52], [138, 134, 52], [64, 118, 82]].map(([x, y, w]) => bowl(x, y, w, 1, 1, {in:DR.r(x, y + 5, w, 9, '#5a3420')})).join('') + DR.steam(105, 106) + DR.ground();
  if (k === 'break') return bowl(52, 112, 106, 1, 1, {in:DR.r(52, 117, 44, 10, '#5a3420') + DR.r(112, 117, 44, 10, '#5a3420')}) + DR.spoon(104, 126, 52) + DR.steam(72, 102, 2) + DR.arr(66, 74, 88, 62) + DR.ground() + `<path d="M36 26c10 6 8 18 18 24 6 4 2 12-6 10-8 6-16 2-16-4" ${svgA} stroke="${SCN.L}" stroke-width="4"/>`;
  if (k === 'skim') return bowl(52, 112, 106, 1, 1, {foam:9}) + DR.spoon(76, 122, -38) + DR.spoon(134, 122, 38) + DR.arr(92, 96, 78, 78) + DR.arr(118, 96, 132, 78) + DR.ground();
  if (k === 'cool') return bowl(40, 112, 106, 1, 1) + DR.steam(93, 100) + therm(66) + DR.ground();
  const cool = k === 'taste3' ? 90 : k === 'taste2' ? 80 : 70;
  return bowl(40, 122, 96, 1, 1) + (cool < 90 ? DR.steam(76, 112, cool < 80 ? 2 : 1) : '') + `<g transform="translate(124 60) rotate(74)"><path d="M0-6V-62" stroke="${SCN.S2}" stroke-width="4.500" stroke-linecap="round"/><ellipse cx="0" cy="4" rx="10" ry="15" fill="${SCN.S2}"/><ellipse cx="0" cy="4" rx="7" ry="11" fill="#4a2c1f"/></g>` + DR.arr(104, 104, 114, 82) + therm(cool) + DR.ground();
}

/* --- mleko --- */
const tallC = (a, b, o = {}) => DR.ves('M76 70H134L130 178a6 6 0 0 1-6 6H86a6 6 0 0 1-6-6z', 92, 183, a, b, SCN.M, {bg:'#ded3c5', ...o});
const frother = (y, on) => `<path d="M105 ${y - 74}V${y - 5}" stroke="${SCN.S2}" stroke-width="4"/><ellipse cx="105" cy="${y}" rx="13" ry="5" fill="none" stroke="${SCN.S2}" stroke-width="4"/>${DR.r(94, y - 122, 22, 50, SCN.D, 7)}${on ? `<path class="fl2" d="M86 ${y - 4}c-6 4-6 8 0 12M124 ${y - 4}c6 4 6 8 0 12" ${svgA} stroke="${SCN.R}" stroke-width="3"/>` : ''}`;
const wand = (y, on) => `${DR.r(30, 8, 120, 24, SCN.D, 8)}<path d="M126 30L114 ${y - 30}L110 ${y}" ${svgA} stroke="${SCN.S2}" stroke-width="6"/>${on ? `<circle cx="110" cy="${y + 4}" r="3" fill="#fff"/>` : ''}`;
const drinkOf = r => typeof DRINKS !== 'undefined' && DRINKS[r.drink] || (r.ly ? {ly:r.ly} : null);
const lyCup = (r, ly) => { const t = /lattemacchiato/.test(r.drink || '') || r.glass; return DR.layers(ly, t ? 74 : 62, t ? 72 : 96, t ? 62 : 86, t ? 112 : 88, t); };
function milkScene(r, i, k, o) {
  const D = drinkOf(r), ly = D ? D.ly : [['e', .4], ['m', .5], ['f', .1]], ec = ly.filter(([x]) => 'ec'.includes(x)), pan = (q, rot = 0) => `<g transform="rotate(${rot} 100 130)"><path d="M142 140H188" stroke="${SCN.D}" stroke-width="8" stroke-linecap="round"/>${DR.ves('M56 122H144V166a8 8 0 0 1-8 8H64a8 8 0 0 1-8-8z', 132, 173, q, q, SCN.M, {bg:SCN.S})}</g>`;
  const th = `<g transform="translate(-52 6)">${DR.p('M170 88V44a7 7 0 0 1 14 0V88a12 12 0 1 1-14 0z', SCN.G)}<circle cx="177" cy="98" r="8" fill="${SCN.R}"/>${`<path d="M177 96V64" stroke="${SCN.R}" stroke-width="6" stroke-linecap="round"/>`}<text x="192" y="68" class="sm">${uTemp(60)}</text></g>`;
  switch (k) {
    case 'heat': return pan(.7) + th + DR.steam(84, 116, 2) + DR.hob(.7);
    case 'transfer': return `<g transform="translate(24 -66)">${pan(1, -24)}</g>${DR.flow(76, 82, 150, SCN.M, 5)}<g transform="translate(-26 24) scale(.9)">${tallC(.05, .5)}</g>${DR.ground()}`;
    case 'jugin': return DR.jug(74, 112, .5, .5) + wand(131, 1) + DR.ground();
    case 'jugair': return DR.jug(74, 112, .5, .78, 0, {foam:12, fc:'#fff'}) + wand(127, 1) + DR.arr(48, 160, 48, 132) + DR.steam(76, 104, 2) + DR.ground();
    case 'jugdeep': return DR.jug(74, 112, .78, .82, 0, {foam:9, fc:'#fff'}) + wand(160, 1) + DR.swirl(92, 104, 24) + `<g transform="translate(-92 20)">${th}</g>` + DR.ground();
    case 'jugswirl': return DR.jug(74, 104, .82, .82, 0, {foam:8, fc:'#fff'}) + DR.swirl(102, 90, 32) + DR.arr(48, 128, 48, 168) + DR.ground();
    case 'frin': return tallC(.5, .5) + frother(139, 1) + DR.ground();
    case 'frair': return tallC(.5, .78, {foam:14, fc:'#fff'}) + frother(130, 1) + DR.arr(56, 146, 56, 112) + DR.ground();
    case 'frdeep': return tallC(.78, .8, {foam:10, fc:'#fff'}) + frother(168, 1) + DR.ground();
    case 'frswirl': return `<g transform="translate(-20 0)">${tallC(.8, .8, {foam:8, fc:'#fff'})}${DR.swirl(104, 56, 26)}</g><g transform="translate(62 62) rotate(8 105 100)">${frother(120, 0)}</g>${DR.ground()}`;
    case 'choc': return DR.layers([['c', .1], ['e', .3]], 62, 96, 86, 88) + [[84, 56], [102, 44], [116, 66]].map(([x, y]) => DR.r(x, y, 13, 13, '#3a1c12', 3)).join('') + DR.arr(105, 70, 105, 92) + DR.spoon(126, 160, 22) + DR.ground();
    case 'combine': return `<g transform="translate(98 64) scale(.78) translate(-72 -138)">${DR.jug(84, 96, 1, 1, -48)}</g>${DR.flow(98, 74, 118, SCN.M, 5)}<g transform="translate(-10 0)">${lyCup(r, ly.filter(([x]) => x !== 'f'))}</g>${DR.ground()}`;
    case 'dollop': return lyCup(r, ly) + DR.spoon(110, 78, 40) + `<ellipse cx="108" cy="76" rx="11" ry="7" fill="#fffdf8" stroke="${SCN.P}"/>` + DR.arr(76, 62, 90, 84) + DR.ground();
    case 'intoglass': return `<g transform="translate(98 46) scale(.78) translate(-72 -138)">${DR.jug(84, 96, 1, 1, -48)}</g>${DR.flow(98, 56, 96, SCN.M, 5)}<g transform="translate(-10 0)">${lyCup(r, ly.filter(([x]) => !'ecg'.includes(x)))}</g>${DR.ground()}`;
    case 'coffeein': return `<g transform="translate(22 -78) rotate(-46 120 120)">${DR.mug(94, 100, 44, 42, 1, 1)}</g>${DR.flow(106, 42, 96, SCN.C, 4)}${lyCup(r, ly)}${DR.ground()}`;
    case 'pull': return espScene(r, i, 'pull', o);
    case 'mheat': return mokaScene({id:''}, i, 'heat');
    case 'mserve': return mokaScene({id:''}, i, 'serve');
  }
  return '';
}
/* --- herbata i matcha --- */
const TEAC = {black:'#a4481f', green:'#c9cc74', white:'#ecd59a'};
const infuser = (y, col, wet) => `<path d="M84 ${y}H126L121 ${y + 48}a6 6 0 0 1-6 5H95a6 6 0 0 1-6-5z" fill="${wet ? 'rgba(255,255,255,.3)' : SCN.G}" stroke="${SCN.S2}" stroke-width="2.500" stroke-dasharray="3 3"/>${DR.r(76, y - 4, 58, 5, SCN.S2, 2)}${[[96, 40], [104, 44], [112, 40], [100, 34], [109, 33], [92, 44], [117, 45]].map(([x, d], i) => `<path d="M${x - 4} ${y + d}q4-5 8 0q-4 4-8 0z" fill="${['#3f5a2b', '#2f1c14', '#55713a'][i % 3] && col}" transform="rotate(${i * 37} ${x} ${y + d})"/>`).join('')}`;
function teaScene(r, i, k, o) {
  const tc = TEAC[r.tea] || TEAC.black, leaf = {black:'#3a2016', green:'#4f6b32', white:'#9aa57c'}[r.tea] || '#3a2016';
  const tm = (a, b, col) => DR.mug(64, 88, 82, 96, a, b, col);
  if (k === 'pour') return tm(0, .85, SCN.W) + infuser(92, leaf, 1) + DR.kettle(100, 30, 112) + DR.scale(o.to);
  if (k === 'soak') return tm(.85, .85, tc) + infuser(92, leaf, 1) + DR.steam(105, 78) + DR.ground();
  if (k === 'out') return tm(.8, .8, tc) + infuser(16, leaf, 0) + `<circle cx="105" cy="78" r="2.500" fill="${tc}"/>` + DR.arr(158, 70, 158, 34) + DR.ground();
  // matcha
  const G = '#7fa648', b = (a, c, x = {}) => bowl(42, 104, 126, a, c, {col:G, ...x}), fr = r.whisk === 'frother';
  const chasen = `<g transform="rotate(10 106 90)">${DR.r(97, 44, 18, 34, '#e3c58e', 4)}<path d="M97 76L88 136M101 76L97 140M106 76V142M111 76L115 140M115 76L124 136M88 136Q106 150 124 136" ${svgA} stroke="#cfa765" stroke-width="2.500"/></g>`;
  if (k === 'sift') return b(0, 0, {in:`<path d="M78 178q27-34 54 0z" fill="${G}"/>`}) + `<path d="M70 52a36 24 0 0 0 72 0z" fill="#efe9e0" stroke="${SCN.S2}" stroke-width="2.500" stroke-dasharray="3 2"/><path d="M66 52H146L184 42" ${svgA} stroke="${SCN.S2}" stroke-width="5"/><path d="M84 50q22-20 44 0z" fill="${G}"/>` + [92, 102, 112, 121].map((x, j) => `<path class="fl" d="M${x} 80V${136 + j % 2 * 8}" stroke="${G}" stroke-width="2.500"/>`).join('') + DR.ground();
  if (k === 'crush') return b(0, 0, {in:`<path d="M74 178q31-30 62 0z" fill="${G}"/>`}) + DR.spoon(112, 154, 34) + DR.arr(84, 84, 100, 112) + DR.ground();
  if (k === 'drink') return b(.6, .6, {foam:12, fc:'#c4dc94'}) + DR.steam(105, 92) + DR.ground();
  if (k === 'matchacup') return `<g transform="translate(34 -58) rotate(-34 100 120) scale(.8)">${b(1, 1)}</g>${DR.flow(84, 84, 120, G, 5)}<g transform="translate(-20 0)">${DR.layers([['g', .24]], 62, 96, 86, 88)}</g>` + DR.ground();
  if (k === 'mpour') return b(0, .42) + DR.kettle(104, 38, 152) + DR.scale(o.to);
  if (k === 'whisk') return b(.5, .62, {foam:10, fc:'#c4dc94'}) + (fr ? frother(150, 1) : chasen + `<path d="M62 84l10-16 10 16 10-16 10 16" ${svgA} stroke="${SCN.R}" stroke-width="3.500" transform="translate(-20 -16)"/>`) + DR.ground();
  if (k === 'iceglass') return DR.layers([['i', .62]], 74, 72, 62, 112, 1) + `<g transform="translate(98 46) scale(.78) translate(-72 -138)">${DR.jug(84, 96, 1, 1, -48)}</g>${DR.flow(104, 56, 110, SCN.M, 5)}` + DR.ground();
  if (k === 'matchain') return `<g transform="translate(34 -76) rotate(-34 100 120) scale(.8)">${b(1, 1)}</g>${DR.flow(84, 66, 100, G, 5)}<g transform="translate(-20 0)">${lyCup(r, r.ly)}</g>` + DR.ground();
  return '';
}
/* --- gotowy napój --- */
function doneScene(r) {
  if (r.m === 'milk') { const D = drinkOf(r); return lyCup(r, D ? D.ly : [['e', .35], ['m', .5], ['f', .15]]) + DR.ground(); }
  if (r.tea) return r.tea === 'matcha' ? (r.ly ? lyCup(r, r.ly) : bowl(42, 98, 126, .62, .62, {col:'#7fa648', foam:12, fc:'#c4dc94'}) + DR.steam(105, 86)) + DR.ground() : DR.mug(62, 96, 84, 88, .85, .85, TEAC[r.tea]) + DR.steam(105, 86) + DR.ground();
  if (r.m === 'cupping') return cupScene(r, 0, 'crust', {}).replace(/<rect x="(20|138|64)" y="\d+" width="\d+" height="9" rx="0" fill="#5a3420"[^>]*>/g, '');
  if (/iced/.test(r.id)) return DR.layers([['e', .5], ['j', .35]], 72, 72, 66, 112, 1) + DR.ground();
  if (r.m === 'espresso') return DR.mug(70, 118, 66, 66, .72, .72, SCN.C, {foam:7}) + DR.steam(102, 106, 2) + DR.ground();
  return DR.mug(58, 96, 86, 88, .85, .85) + DR.steam(100, 86) + DR.ground();
}

const DRIPS = {pour:['Wlewanie wody', 'Pouring water'], wait:['Woda przesiąka', 'Water draining'], swirl:['Zakręcenie dripperem', 'Swirling'], stir:['Mieszanie w filtrze', 'Stirring in the filter'], drain:['Woda spływa do końca', 'Final drawdown'], lift:['Zdjęcie drippera', 'Lifting the brewer']};
/* sceny dostępne przy własnych przepisach */
const SCENES = {
  v60:DRIPS, chemex:DRIPS, other:{},
  switch:{pour:['Wlewanie, zawór otwarty', 'Pouring, valve open'], wait:DRIPS.wait, shut:['Wlewanie, zawór zamknięty', 'Pouring, valve closed'], soak:['Parzenie, zawór zamknięty', 'Steeping, valve closed'], open:['Otwarcie zaworu', 'Opening the valve'], swirl:DRIPS.swirl, stir:DRIPS.stir},
  aeropress:{pour:['Wlewanie wody', 'Pouring water'], stir:['Mieszanie', 'Stirring'], plug:['Włożenie tłoka', 'Inserting the plunger'], wait:['Parzenie', 'Steeping'], swirl:['Zakręcenie', 'Swirling'], press:['Wciskanie', 'Pressing'], cupstir:['Mieszanie w kubku', 'Stirring in the mug'], ipour:['Odwrócony: wlewanie', 'Inverted: pouring'], iwait:['Odwrócony: parzenie', 'Inverted: steeping'], icap:['Odwrócony: zakręcanie sitka', 'Inverted: fitting the cap'], flip:['Obracanie na kubek', 'Flipping onto the mug']},
  french:{pour:['Wlewanie wody', 'Pouring water'], wait:['Parzenie', 'Steeping'], lid:['Parzenie pod pokrywką', 'Steeping with the lid on'], crust:['Zbieranie kożucha', 'Breaking the crust'], settle:['Opadanie drobin', 'Fines settling'], press:['Wciskanie tłoka', 'Pressing'], serve:['Nalewanie', 'Serving']},
  moka:{heat:['Podgrzewanie', 'Heating'], flow:['Kawa płynie', 'Coffee flowing'], off:['Zdjęcie z ognia', 'Off the heat'], cool:['Chłodzenie', 'Cooling the base'], serve:['Nalewanie', 'Serving']},
  espresso:{pull:['Ekstrakcja', 'Pulling the shot'], cupstir:['Mieszanie w filiżance', 'Stirring the cup']},
  siphon:{up:['Woda idzie do góry', 'Water rising'], add:['Wsypanie i mieszanie', 'Adding coffee, stirring'], soak:['Parzenie u góry', 'Steeping'], off:['Zgaszenie palnika', 'Burner off'], down:['Kawa spływa', 'Drawdown'], serve:['Nalewanie', 'Serving']},
  drip:{run:['Ekspres parzy', 'Brewing'], serve:['Nalewanie', 'Serving']},
  milk:{pull:['Espresso', 'Espresso'], mheat:['Kawiarka na ogniu', 'Moka pot heating'], mserve:['Nalewanie z kawiarki', 'Pouring from the moka pot'], 'ap.pour':['AeroPress: woda', 'AeroPress: water'], 'ap.wait':['AeroPress: parzenie', 'AeroPress: steeping'], 'ap.press':['AeroPress: wciskanie', 'AeroPress: pressing'], heat:['Podgrzewanie mleka', 'Heating milk'], transfer:['Przelanie mleka', 'Moving the milk'], jugin:['Dysza: start', 'Steam wand: start'], jugair:['Dysza płytko', 'Steam wand shallow'], jugdeep:['Dysza głębiej', 'Steam wand deeper'], jugswirl:['Zakręcenie dzbankiem', 'Swirling the jug'], frin:['Spieniacz: start', 'Frother: start'], frair:['Spieniacz płytko', 'Frother shallow'], frdeep:['Spieniacz głębiej', 'Frother deeper'], frswirl:['Zakręcenie mlekiem', 'Swirling the milk'], choc:['Czekolada', 'Chocolate'], combine:['Mleko do kawy', 'Milk into coffee'], dollop:['Piana łyżeczką', 'Spooning foam'], intoglass:['Mleko do szklanki', 'Milk into the glass'], coffeein:['Kawa do mleka', 'Coffee into the milk']}
};
/* przypisanie scen do wbudowanych przepisów, etap po etapie */
const SC = {
  'v60-hoffmann-1':'pour swirl wait pour wait pour wait pour wait pour swirl drain', 'v60-kasuya':'pour wait pour wait pour wait pour wait pour wait lift',
  'v60-hoffmann-2':'pour swirl wait pour pour stir swirl drain', 'v60-iced':'pour wait pour wait pour drain icestir', 'chemex-ozone':'pour wait pour pour drain', 'chemex-big':'pour wait pour wait pour drain',
  'switch-kasuya':'pour wait pour wait shut soak open', 'switch-chronicler':'pour wait shut soak open', 'switch-hario':'shut soak open',
  'ap-hoffmann':'pour plug swirl wait press', 'ap-wendelboe':'pour stir wait unplug press', 'ap-inverted':'ipour iwait ipour icap flip press', 'ap-soup':'pour wait press cupstir',
  'moka-hot':'heat flow cool serve', 'moka-classic':'heat flow off serve', 'esp-classic':'pull cupstir', 'esp-ristretto':'pull cupstir', 'esp-turbo':'pull cupstir', 'esp-soup':'pull cupstir',
  'fp-hoffmann':'pour wait crust settle serve', 'fp-classic':'pour lid lid press serve', 'siphon-classic':'up add soak off down serve', 'drip-daily':'run serve', 'drip-sca':'run serve', cupping:'pour crust break skim cool taste taste2 taste3'
};
/* scena etapu własnego przepisu, gdy użytkownik jej nie wybrał */
function guessScene(r, i) {
  const s = r.s[i], last = i === r.s.length - 1;
  switch (r.m) {
    case 'v60': case 'chemex': return s.to ? 'pour' : last ? 'drain' : 'wait';
    case 'switch': return s.to ? 'pour' : last ? 'open' : 'wait';
    case 'aeropress': return s.to ? 'pour' : last ? 'press' : 'wait';
    case 'french': return s.to ? 'pour' : last ? 'serve' : 'wait';
    case 'moka': return i === 0 && !last ? 'heat' : last && i ? 'serve' : 'flow';
    case 'espresso': return s.to || i === 0 ? 'pull' : 'cupstir';
    case 'siphon': return i === 0 ? 'up' : last ? 'serve' : 'soak';
    case 'drip': return last && i ? 'serve' : 'run';
    case 'milk': return s.ly === 'all' || last ? 'combine' : s.ly === 'mf' ? 'intoglass' : s.ly === 'e' || s.to || i === 0 ? 'pull' : 'jugair';
    default: return s.to ? 'pour' : 'wait';
  }
}
function scenePic(r, i, done) {
  DR.n = 0; let h;
  if (done) h = doneScene(r);
  else {
    const s = r.s[i]; let k = s.sc || guessScene(r, i), m = r.tea ? 'tea' : r.m;
    if (k.startsWith('ap.')) { m = 'aeropress'; k = k.slice(3); }
    let to = 0; for (let j = 0; j <= i; j++) to = r.s[j].to || to;
    const o = {to:to ? uWater(to) : '', cap:typeof ownCap === 'function' ? ownCap() : 'std', plug:r.s.slice(0, i).some(x => /plug|swirl|stir/.test(x.sc || '')) || r.m === 'milk'};
    const f = {v60:dripScene, chemex:dripScene, switch:dripScene, aeropress:apScene, french:fpScene, moka:mokaScene, espresso:espScene, siphon:siphonScene, drip:dripMachine, cupping:cupScene, milk:milkScene, tea:teaScene}[m] || dripScene;
    h = f(r, i, k, o) || (m === 'tea' ? milkScene(r, i, k, o) : '');
  }
  return `<svg class="scn" viewBox="14 0 192 206" aria-hidden="true"><defs><linearGradient id="kf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d4c2f"/><stop offset=".3" stop-color="#54301e"/><stop offset="1" stop-color="#2f1c14"/></linearGradient></defs>${h}</svg>`;
}

RECIPES.forEach(r => { if (SC[r.id]) SC[r.id].split(' ').forEach((k, i) => { if (r.s[i]) r.s[i].sc = k; }); });
[['espresso', 'pull'], ['moka', 'mheat mserve'], ['aeropress', 'ap.pour ap.wait ap.press']].forEach(([b, k]) => k.split(' ').forEach((x, i) => MILK_BASE[b].s[i].sc = x));
