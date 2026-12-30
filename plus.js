/* KAWAPOL 1.9 – motyw, dźwięki, dziennik parzeń ze statystykami i podpowiedzi „Co poprawić?”.
   Ładowany przed app.js; korzysta z jego funkcji dopiero w trakcie działania. */
'use strict';

/* ---------- motyw: ustawienie zostaje na tym urządzeniu, nie wędruje z kontem ---------- */
const TH = {
  mode:'light', nat:window.KawapolNative || null, mq:matchMedia('(prefers-color-scheme:dark)'), night:false,
  load() { try { TH.mode = (TH.nat ? TH.nat.getTheme && TH.nat.getTheme() : localStorage.getItem('kawapol-theme')) || 'light'; } catch (e) {} if (!['light', 'dark', 'auto'].includes(TH.mode)) TH.mode = 'light'; try { TH.night = TH.nat ? !!(TH.nat.isNight && TH.nat.isNight()) : TH.mq.matches; } catch (e) {} TH.apply(); },
  dark:() => TH.mode === 'dark' || TH.mode === 'auto' && TH.night,
  apply() { const d = TH.dark(); document.documentElement.dataset.theme = d ? 'dark' : 'light'; const m = document.querySelector('meta[name=theme-color]'), c = document.querySelector('meta[name=color-scheme]'); if (m) m.content = d ? '#4a2e1f' : '#2f1c14'; if (c) c.content = d ? 'dark' : 'only light'; Object.assign(SCN, d ? {D:'#8f6548', P:'#5e4433', F:'#9a6644', R:'#e8806c', L:'#c2a27d', G:'#f3e7d6'} : {D:'#4a2c1f', P:'#ead9c2', F:'#5a3420', R:'#a23b2a', L:'#a98a66', G:'#fffaf3'}); },
  set(m) { TH.mode = m; try { TH.nat ? TH.nat.setTheme && TH.nat.setTheme(m) : localStorage.setItem('kawapol-theme', m); } catch (e) {} TH.apply(); keepRender(); }
};
window.kawapolNight = n => { TH.night = !!n; if (TH.mode === 'auto') { TH.apply(); keepRender(); } };
TH.mq.addEventListener && TH.mq.addEventListener('change', e => { if (!TH.nat) window.kawapolNight(e.matches); });

/* ---------- dźwięki liczone w kodzie, bez nagrań; sndGen(nazwa, próbkowanie) → Float32Array ---------- */
function sndGen(name, sr) {
  let s = 7; const R = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2147483648 - 1, U = () => (R() + 1) / 2;
  const P2 = 2 * Math.PI, bq = (f, q) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0, c = {}; const set = (f, q) => { const w = P2 * f / sr, a = Math.sin(w) / (2 * q); c = {b:a / (1 + a), a1:-2 * Math.cos(w) / (1 + a), a2:(1 - a) / (1 + a)}; }; set(f, q); const g = x => { const y = c.b * (x - x2) - c.a1 * y1 - c.a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; g.set = set; return g; };
  const norm = (o, p) => { let m = 0; for (const x of o) m = Math.max(m, Math.abs(x)); for (let i = 0; i < o.length; i++) o[i] *= p / (m || 1); return o; };
  const crack = (o, t, f, q, dec, amp) => { const b = bq(f, q), a = Math.floor(t * sr); for (let i = 0; i < dec * 9 * sr && a + i < o.length; i++) o[a + i] += b(R() * (i < sr * .0012 ? 3 : 1)) * amp * Math.exp(-i / sr / dec); };
  const body = (o, t, f, dec, amp) => { const a = Math.floor(t * sr); for (let i = 0; i < dec * 9 * sr && a + i < o.length; i++) o[a + i] += Math.sin(P2 * f * i / sr) * amp * Math.exp(-i / sr / dec) * Math.min(1, i / sr / .0008); };
  if (name === 'ziarno') { const o = new Float32Array(sr * .09); crack(o, 0, 3200, 1.1, .004, 1); crack(o, .006, 5200, 1.6, .003, .5); body(o, 0, 900, .006, .25); return norm(o, .5); }
  if (name === 'galazka') { const o = new Float32Array(sr * .14); [[0, 2400, .005, 1], [.009, 3600, .003, .45], [.017, 2900, .003, .7], [.031, 4600, .002, .3], [.044, 3300, .002, .18]].forEach(([t, f, d, a]) => crack(o, t, f, 1.3, d, a)); body(o, 0, 420, .012, .3); return norm(o, .5); }
  if (name === 'czekolada') { const o = new Float32Array(sr * .16); crack(o, 0, 1500, .9, .007, 1); crack(o, .012, 2600, 1.4, .004, .4); body(o, 0, 260, .02, .55); body(o, .002, 610, .009, .3); return norm(o, .55); }
  // woda: szum strumienia i dużo małych pęcherzyków
  const V = {strumien:{d:3.2, f:1900, q:.6, hiss:.35, rate:55, lo:900, hi:2600, bub:.3, rise:1.12}, dzbanek:{d:3.6, f:1100, q:.5, hiss:.5, rate:80, lo:380, hi:1500, bub:.55, rise:1.35}, bulgot:{d:3.4, f:800, q:.6, hiss:.22, rate:34, lo:260, hi:950, bub:.9, rise:1.25}}[name];
  const o = new Float32Array(sr * V.d), n1 = bq(V.f, V.q), n2 = bq(V.f * 1.8, .7); let wob = 0, tw = 0;
  for (let i = 0; i < o.length; i++) { if (i % 400 === 0) { tw = R(); const k = 1 + (V.rise - 1) * i / o.length; n1.set(V.f * k, V.q); } wob += (tw - wob) * .0006; const x = R(); o[i] = (n1(x) + n2(x) * .12) * V.hiss * (1 + wob * .7); }
  for (let t = .03; t < V.d - .1; t += -Math.log(1 - U() * .999) / V.rate) { const k = 1 + (V.rise - 1) * t / V.d, f = V.lo * Math.pow(V.hi / V.lo, U()) * k, dec = .006 + 9 / f * U(), amp = V.bub * Math.pow(U(), 2.2) * .5, a = Math.floor(t * sr); let ph = 0; for (let i = 0; i < dec * 6 * sr && a + i < o.length; i++) { ph += P2 * f * (1 + i / sr / dec * .06) / sr; o[a + i] += Math.sin(ph) * amp * Math.exp(-i / sr / dec) * Math.min(1, i / sr / .001); } }
  for (let i = 0; i < o.length; i++) { const t = i / sr, l = V.d - t; o[i] *= Math.min(1, t / .25) * Math.min(1, Math.pow(l / .9, 1.5)); }
  return norm(o, name === 'dzbanek' ? .13 : .38);
}

const fixSet = s => { if (typeof s.sound === 'boolean') s.sound = s.sound ? 'all' : 'off'; return s; };
const SND = {
  ac:null, buf:{}, water:null,
  ctx() { SND.ac ||= new (window.AudioContext || window.webkitAudioContext)(); SND.ac.resume(); return SND.ac; },
  get(n) { if (!SND.buf[n]) { const ac = SND.ctx(), d = sndGen(n, ac.sampleRate); SND.buf[n] = ac.createBuffer(1, d.length, ac.sampleRate); SND.buf[n].getChannelData(0).set(d); } return SND.buf[n]; },
  play(n, vol, at = 0, len) { const ac = SND.ctx(), b = SND.get(n), s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + .02 + at; s.buffer = b; s.connect(g).connect(ac.destination); g.gain.setValueAtTime(vol, t); if (len && len < b.duration) { g.gain.setValueAtTime(vol, t + len * .6); g.gain.linearRampToValueAtTime(0, t + len); s.stop(t + len + .03); } s.start(t); return {s, g}; },
  hush() { const w = SND.water; SND.water = null; if (w) try { const t = SND.ac.currentTime; w.g.gain.cancelScheduledValues(t); w.g.gain.setValueAtTime(w.g.gain.value, t); w.g.gain.linearRampToValueAtTime(0, t + .08); w.s.stop(t + .1); } catch (e) {} },
  /* woda tylko tam, gdzie leje się wodę; w krótkich etapach kończy się przed odliczaniem */
  pour(s) { if (db.set.sound !== 'all') return; SND.water = SND.play('dzbanek', 1, .25, Math.max(1.2, s.sec ? Math.min(3.6, s.sec - 3.4) : 3.6)); }
};
const isWater = (r, i) => /^(ap\.)?(pour|shut|ipour|mpour)$/.test(r.s[i].sc || guessScene(r, i));

/* ---------- dziennik parzeń ---------- */
const mKey = r => r.m === 'milk' && !r.own ? 'milk@' + pickMilk().base : r.m;
const costOf = (b, c) => b && b.price != null && b.pack > 0 ? Math.round(b.price / b.pack * c * 1000) / 1000 : null;
/* czas, który coś mówi o przepływie: espresso – sama ekstrakcja, V60 – całe parzenie */
function flowTime(r) {
  const base = r.m === 'milk' && !r.own ? pickMilk().base : r.m;
  if (base === 'espresso') { const i = r.s.findIndex(s => s.goal || s.sc === 'pull'); return i >= 0 && brew.dur[i] >= 3 ? Math.round(brew.dur[i]) : null; }
  return r.m === 'v60' && brew.total >= 45 && r.s.slice(-2).some(s => !s.sec) ? Math.round(brew.total) : null;
}
function logBrew() {
  const r = brew.r; if (r.m === 'cupping') return; const b = r.tea ? null : bagOf(brew.bag), y = yieldOf(r), n = tr(r.name);
  const L = {id:'l' + uid(), ts:Date.now(), date:nowLocal().slice(0, 10), rid:r.id, m:r.m, mk:mKey(r), rn:n, c:r.c, w:r.w, ml:y ? y.ml : 0, bag:b ? b.id : '', name:b ? coffeeName(b) : '', cost:costOf(b, r.c), cur:b ? b.cur : '', g:r.tea || !grinders().length ? '' : curGrinder(), v:r.tea ? '' : (grFind(r).own || {}).v || '', t:flowTime(r), q:''};
  brew.log = L; if (r.tea) return; db.log.push(L); save();
}
/* poprawka użytych gramów na ekranie końcowym zmienia też wpis */
function logGrams(c) { const L = brew && brew.log; if (!L || !db.log.includes(L) || !(L.c > 0)) return; L.c = c; L.cost = costOf(bagOf(L.bag), c); }
/* wpis z kopii: tylko znane pola i typy */
function cleanLog(l) { const S = (x, n) => String(x ?? '').slice(0, n), W = x => String(x ?? '').replace(/[^\w@-]/g, '').slice(0, 60); return {id:l.id.replace(/\W/g, ''), ts:num0(l.ts) || 0, date:l.date, rid:W(l.rid), m:METHODS[l.m] ? l.m : 'other', mk:W(l.mk), rn:S(l.rn, 120), c:num0(l.c) || 0, w:num0(l.w) || 0, ml:num0(l.ml) || 0, bag:W(l.bag), name:S(l.name, 120), cost:num0(l.cost), cur:S(l.cur, 4).replace(/[<>&"']/g, ''), g:S(l.g, 60), v:S(l.v, 40), t:num0(l.t), q:QS[l.q] ? l.q : ''}; }
const vol = ml => db.set.water === 'floz' ? nf(ml / 29.5735) + ' fl oz' : ml >= 1000 ? nf(ml / 1000, 1) + ' l' : nf(ml) + ' ml';
const mass = g => db.set.dose === 'oz' ? nf(g / 28.3495, 1) + ' oz' : g >= 1000 ? nf(g / 1000, 2) + ' kg' : nf(g) + ' g';
let stP = null, stAll = false;
const bestOf = l => [...l].filter(e => e.scores.overall).sort((a, b) => b.scores.overall - a.scores.overall || (autoAvg(b.scores)?.v || 0) - (autoAvg(a.scores)?.v || 0) || newest(a, b))[0];
function statsView() {
  const yr = today().slice(0, 4), years = [...new Set([yr, ...db.log.map(l => l.date.slice(0, 4)), ...db.entries.map(e => e.date.slice(0, 4))])].sort().reverse(); if (!stP || stP !== 'all' && !years.includes(stP)) stP = yr;
  const inP = d => stP === 'all' || d.slice(0, 4) === stP, l = db.log.filter(x => inP(x.date)).sort((a, b) => b.ts - a.ts), sum = k => l.reduce((a, x) => a + (x[k] || 0), 0);
  const cur1 = {}; l.forEach(x => { if (x.cost != null) cur1[x.cur || db.set.cur] = (cur1[x.cur || db.set.cur] || 0) + x.cost; }); const paid = l.filter(x => x.cost != null).length;
  const since = [db.since || today(), ...db.log.map(x => x.date)].sort()[0], big = (v, n, s = '') => `<div class="card stat"><b class="num">${v}</b><span>${n}</span>${s ? `<small>${s}</small>` : ''}</div>`;
  const by = bestOf(db.entries.filter(e => e.date.slice(0, 4) === (stP === 'all' ? yr : stP))), ba = bestOf(db.entries), bestRow = (t, e) => e ? `<h2>${t}</h2><div class="cards">${entryRow(e, `<div class="val"><small>${fDate(e.date)}</small></div>`)}</div>` : '';
  return head(T('Wypite z KAWAPOL', 'Brewed with KAWAPOL'), T(`Kawy zaparzone ze stoperem, liczone od ${fDate(since)}`, `Coffees brewed with the timer, counted since ${fDate(since)}`), {seed:67}) + `<div class="wrap">
  <div class="seg rt">${[...years.slice(0, 3).map(y => [y, y]), ['all', T('Łącznie', 'All time')]].map(([k, n]) => `<button data-a="stper" data-v="${k}" aria-pressed="${stP === k}">${n}</button>`).join('')}</div>
  <div class="stats">${big(l.length, T(l.length === 1 ? 'parzenie' : l.length % 10 > 1 && l.length % 10 < 5 && (l.length % 100 < 12 || l.length % 100 > 14) ? 'parzenia' : 'parzeń', l.length === 1 ? 'brew' : 'brews'))}${big(mass(sum('c')), T('ziaren', 'of beans'))}${big(vol(sum('ml')), T('napoju', 'of coffee'))}${big(Object.keys(cur1).length ? Object.entries(cur1).map(([c, v]) => money(v) + ' ' + esc(c)).join('<br>') : '–', T('kosztowały ziarna', 'worth of beans'), l.length ? paid ? paid < l.length ? T(`policzone dla ${paid} z ${l.length} parzeń`, `known for ${paid} of ${l.length} brews`) : '' : T('Wybieraj kawę z półki z ceną i wagą', 'Pick a shelf coffee with a price and weight') : '')}</div>
  ${l.length ? '' : `<p class="sub" style="margin:12px 4px 0">${T('Zaparz kawę ze stoperem do końca, a pojawi się tutaj.', 'Finish a brew with the timer and it shows up here.')}</p>`}
  ${bestRow(T(`Najlepsza kawa ${stP === 'all' ? yr : stP} roku`, `Best coffee of ${stP === 'all' ? yr : stP}`), by)}${bestRow(T('Najlepiej oceniona w ogóle', 'Best rated ever'), ba)}
  ${l.length ? `<h2>${T('Ostatnie parzenia', 'Recent brews')}</h2><ul class="card ml">${l.slice(0, stAll ? 300 : 8).map(x => `<li><span><b style="font-size:16px;white-space:normal">${esc(x.name || x.rn)}</b><small class="sub" style="display:block">${[fDate(x.date), x.name ? esc(x.rn) : tr(METHODS[x.m] || METHODS.other), uCoffee(x.c), uMilk(x.ml), x.q && tr(QS[x.q])].filter(Boolean).join(' · ')}</small></span><button class="ib" data-a="logdel" data-id="${x.id}" aria-label="${T('Usuń parzenie', 'Delete brew')}: ${esc(x.name || x.rn)}">${ic('x')}</button></li>`).join('')}</ul>${l.length > 8 && !stAll ? `<button class="add" data-a="stall">${T('Pokaż wszystkie', 'Show all')} (${l.length})</button>` : ''}` : ''}</div>`;
}

/* ---------- „Jak smakowała?” i „Co poprawić?” ---------- */
const QS = {good:['Dobra','Good'], sour:['Kwaśna','Sour'], bitter:['Gorzka','Bitter'], dry:['Cierpka','Drying'], weak:['Wodnista','Watery'], strong:['Za mocna','Too strong']};
const TEAQ = ['good', 'bitter', 'strong', 'weak'];
/* przedział mielenia dla metody na skali GRINDS (0 bardzo drobne – 4 grube) */
const GR = {espresso:[0, 0], moka:[1, 1], aeropress:[1, 2], v60:[1, 2], switch:[1, 2], chemex:[2, 3], drip:[2, 3], siphon:[2, 3], french:[2, 4]};
function flowRange(L, r) {
  const base = L.mk.replace('milk@', '');
  if (base === 'espresso') { const s = r && r.s.find(x => x.goal), g = s && s.goal; return Array.isArray(g) ? g : g ? [g - 3, g + 3] : [25, 30]; }
  if (base !== 'v60') return null;
  const t = r && recTime(r), k = r ? L.c / r.c : 1; let lo, hi;
  if (t) { const sh = k >= 1.3 ? 30 : k <= .75 ? -20 : 0; lo = t - 30 + sh; hi = t + 30 + sh; } else [lo, hi] = L.w > 350 ? [180, 270] : [150, 210];
  return [Math.round(lo / 10) * 10, Math.round(hi / 10) * 10];
}
const logKey = L => L.bag ? [L.bag, L.mk, L.g].join('|') : null;
const sameLogs = (L, before = true) => { const k = logKey(L); return k ? db.log.filter(x => x !== L && x.q && logKey(x) === k && (!before || x.ts < L.ts)).sort((a, b) => b.ts - a.ts) : []; };
/* zwraca {h: rada, more: dopiski}; za każdym razem jedna rzecz do zmiany */
function adviceOf(L) {
  const r = rec(L.rid), base = L.mk.replace('milk@', ''), milk = L.m === 'milk', q = L.q, more = [], temp = r && r.temp, half = x => Math.round(x * 2) / 2;
  if (q === 'good') return {good:1, h:L.v ? T(`Zostaw wszystko tak, jak jest, razem z mieleniem: ${L.v}.`, `Keep everything as it is, including the grind: ${L.v}.`) : T('Zostaw wszystko tak, jak jest.', 'Keep everything as it is.'), more};
  if (r && r.tea) {
    const mt = r.tea === 'matcha', bl = r.tea === 'black';
    return {h:mt ? {bitter:T(`weź chłodniejszą wodę, ok. ${uTemp(75)}.`, `use cooler water, about ${uTemp(75)}.`), strong:T('daj trochę mniej matchy albo dolej wody.', 'use a little less matcha or add some water.'), weak:T('daj trochę więcej matchy albo mniej wody.', 'use a little more matcha or less water.')}[q]
      : {bitter:bl ? T('parz o minutę krócej. Możesz też wziąć trochę chłodniejszą wodę.', 'steep a minute less. Slightly cooler water helps too.') : T(`weź chłodniejszą wodę, ok. ${uTemp(temp - 5)}.`, `use cooler water, about ${uTemp(temp - 5)}.`), strong:T('parz trochę krócej albo daj mniej liści.', 'steep a little less or use fewer leaves.'), weak:T('parz dłużej, np. o minutę, albo daj więcej liści.', 'steep longer, for example by a minute, or use more leaves.')}[q], more};
  }
  const rg = flowRange(L, r), slow = rg && L.t && L.t > rg[1], fast = rg && L.t && L.t < rg[0], esp = base === 'espresso';
  const grind = (fine, extra) => ({g:1, h:(fine ? T('zmiel trochę drobniej', 'grind a little finer') : T('zmiel trochę grubiej', 'grind a little coarser')) + (extra || '') + '.'});
  const hot = temp && temp <= 96 && {h:T(`weź cieplejszą wodę, ok. ${uTemp(Math.min(100, temp + 3))}.`, `use hotter water, about ${uTemp(Math.min(100, temp + 3))}.`)}, cool = temp && temp >= 86 && {h:T(`weź chłodniejszą wodę, ok. ${uTemp(temp - 3)}.`, `use cooler water, about ${uTemp(temp - 3)}.`)};
  const more1 = {h:T(`daj trochę więcej kawy, np. ${uCoffee(half(L.c * 1.07 + .25))} zamiast ${uCoffee(L.c)}, a wody tyle samo.`, `use a little more coffee, e.g. ${uCoffee(half(L.c * 1.07 + .25))} instead of ${uCoffee(L.c)}, with the same water.`)}, less1 = {h:T(`daj trochę mniej kawy, np. ${uCoffee(half(L.c * .93 - .25))} zamiast ${uCoffee(L.c)}, a wody tyle samo.`, `use a little less coffee, e.g. ${uCoffee(half(L.c * .93 - .25))} instead of ${uCoffee(L.c)}, with the same water.`)};
  const yl = d => ({h:d > 0 ? T(`pozwól jej płynąć trochę dłużej, do ok. ${uWater(Math.round(L.w * 1.12))} w filiżance.`, `let it run a little longer, to about ${uWater(Math.round(L.w * 1.12))} in the cup.`) : T(`zatrzymaj ją trochę wcześniej, przy ok. ${uWater(Math.round(L.w * .88))} w filiżance.`, `stop it a little earlier, at about ${uWater(Math.round(L.w * .88))} in the cup.`)});
  const steep = d => ['french', 'aeropress', 'switch', 'siphon'].includes(base) && {h:d > 0 ? T('parz trochę dłużej, zanim oddzielisz kawę od fusów.', 'steep a little longer before separating the coffee from the grounds.') : T('parz trochę krócej.', 'steep a little less.')};
  const calm = {h:T('mniej mieszaj i lej spokojniej.', 'stir less and pour more gently.')}, heat = {h:T('zmniejsz ogień i zdejmij kawiarkę wcześniej, gdy tylko strumień zjaśnieje.', 'lower the heat and take the pot off sooner, as soon as the stream turns pale.')};
  const even = {h:esp ? T('rozprowadź kawę w sitku równiej, zanim ją ubijesz.', 'distribute the coffee more evenly before tamping.') : T('lej równiej i spokojniej, tak żeby woda objęła całą kawę.', 'pour more evenly and gently so the water reaches all the coffee.')}, cone = ['v60', 'chemex', 'switch'].includes(base);
  let o;
  if (milk && q === 'weak') o = [{h:T('daj trochę mniej mleka.', 'use a little less milk.')}, grind(1)]; else if (milk && q === 'strong') o = [{h:T('daj trochę więcej mleka.', 'use a little more milk.')}, grind(0)];
  else if (esp) o = {sour:[grind(1), yl(1), hot, even], bitter:[grind(0), yl(-1), cool], dry:[grind(0, T(' i równo rozprowadź oraz ubij kawę', ', and distribute and tamp evenly')), yl(-1), cool], weak:fast ? [grind(1), yl(-1)] : [yl(-1), grind(1)], strong:[yl(1), grind(0)]}[q];
  else if (base === 'moka') o = {sour:[grind(1), {h:T('zmniejsz ogień, żeby kawa płynęła wolniej.', 'lower the heat so the coffee flows more slowly.')}], bitter:[heat, grind(0)], dry:[heat, grind(0)], weak:[{h:T('napełnij sitko do pełna, ale nie ubijaj kawy.', 'fill the basket to the top, but do not tamp.')}, grind(1)], strong:[{h:T('dolej do filiżanki trochę gorącej wody.', 'add a little hot water to the cup.')}]}[q];
  else o = {sour:[grind(1), hot, steep(1), cone && even], bitter:[grind(0), cool, steep(-1)], dry:[grind(0, ['v60', 'chemex', 'switch', 'aeropress', 'siphon'].includes(base) ? T(' i mniej mieszaj', ' and stir less') : ''), ['v60', 'chemex', 'switch'].includes(base) && calm, cool, steep(-1)], weak:[more1, grind(1)], strong:[less1, grind(0)]}[q];
  o = o.filter(Boolean); const fineQ = ['sour', 'weak'].includes(q);
  /* czas przeczy smakowi: mielenie tylko pogorszyłoby sprawę */
  const clash = o[0].g && (fineQ && slow || !fineQ && fast); if (clash && o.some(x => !x.g)) o = o.filter(x => !x.g).sort((a, b) => (b === hot || b === cool) - (a === hot || a === cool));
  let n = 0; for (const x of sameLogs(L)) { if (x.q === q) n++; else break; }
  const a = o[Math.min(n, o.length - 1)], G = GR[base];
  if (a.g && G) more.push({r:G, t:T('Grubość wciąż powinna mieścić się w przedziale dla tej metody: ', 'The grind should still stay within the range for this method: ') + (G[0] === G[1] ? tr(GRINDS[G[0]].n) : tr(GRINDS[G[0]].n) + ' – ' + tr(GRINDS[G[1]].n)).toLowerCase()});
  if (rg) { const f = x => esp ? x + ' s' : mmss(x); more.push({t:(esp ? T('Kawa powinna płynąć ok. ', 'The shot should take about ') : T('Przy tym przepisie kawa powinna spłynąć w ok. ', 'With this recipe the coffee should drain in about ')) + (esp ? `${rg[0]}–${rg[1]} s` : `${mmss(rg[0])}–${mmss(rg[1])}`) + (L.t ? T('. Twoja: ', '. Yours: ') + f(L.t) + (slow ? T(', czyli za długo', ', which is too long') : fast ? T(', czyli za krótko', ', which is too short') : '') : '') + '.' + (clash && !a.g ? T(' Przy takim czasie zmiana mielenia mogłaby pogorszyć smak.', ' With this time, changing the grind could make things worse.') : '')}); }
  const b = bagOf(L.bag), d = b && b.roastDate ? daysBetween(b.roastDate, L.date) : null; if (q === 'sour' && d != null && d >= 0 && d < 5) more.push({t:T(`Kawa miała dopiero ${plDays(d)} od palenia. Po kilku dniach smak może się ułożyć.`, `The coffee was only ${plDays(d)} off roast. It may settle after a few more days.`)});
  if (n && n < o.length) more.push({t:T('Ostatnio smakowała tak samo, więc tym razem inna możliwość.', 'It tasted the same last time, so here is a different option.')});
  return {h:a.h, more};
}
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const adviceHtml = L => { const a = adviceOf(L); return `<p>${a.good ? esc(a.h) : `<b>${T('Jedna z możliwości:', 'One option:')}</b> ${esc(a.h)}`}</p>${a.more.map(m => `<p class="sub">${esc(m.t)}${m.r ? `<button class="inf" data-a="grind" data-v="${(m.r[0] + m.r[1]) / 2}" data-r="${m.r.join('-')}" aria-label="${T('Co to znaczy?', 'What does this mean?')}">i</button>` : ''}</p>`).join('')}`; };
const tasteBox = L => { const t = L.m === 'tea'; return `<div class="card taste" style="text-align:left"><div class="ttl">${T('Jak smakowała?', 'How did it taste?')}</div><div class="pick" style="margin-top:10px">${(t ? TEAQ : Object.keys(QS)).map(k => `<button data-a="taste" data-v="${k}" data-id="${L.id}" aria-pressed="${L.q === k}">${tr(QS[k])}</button>`).join('')}</div><div class="adv" role="status">${L.q ? adviceHtml(L) : ''}${L.q && !t ? `<p class="hint">${L.bag ? T('Przypomnę to przy następnym parzeniu tej kawy tą metodą.', 'I will remind you next time you brew this coffee this way.') : T('Wybierz kawę z półki przed parzeniem, a przypomnę radę następnym razem.', 'Pick a shelf coffee before brewing and I will remind you next time.')}</p>` : ''}</div></div>`; };
/* przypomnienie przed kolejnym parzeniem tej samej kawy tą samą metodą i na tym samym młynku */
function lastHint(r) {
  if (r.tea || r.m === 'cupping') return ''; const b = curBag(); if (!b) return '';
  const L = sameLogs({bag:b.id, mk:mKey(r), g:grinders().length ? curGrinder() : '', ts:Infinity}, false)[0]; if (!L) return '';
  const other = baseId(L.rid) !== baseId(r.id), h = T('Ostatnio', 'Last time') + (other ? T(` (przepis „${L.rn}”)`, ` (recipe “${L.rn}”)`) : '') + ': ' + tr(QS[L.q]).toLowerCase() + (L.v ? T(', mielenie: ', ', grind: ') + L.v : '');
  return `<div class="note" style="margin:0 0 12px"><b>${esc(h)}</b>${adviceHtml(L)}</div>`;
}
/* kawa bywa za gorąca, żeby ocenić ją od razu: przez kilka godzin pytanie czeka na Starcie */
const lastBrewAsk = () => { const L = db.log.reduce((a, x) => !a || x.ts > a.ts ? x : a, null); return L && !L.q && !L.skip && Date.now() - L.ts < 6 * 36e5 ? `<button class="card" data-a="tasteask" data-id="${L.id}" style="margin-top:12px"><div class="row"><span class="mi">${ic('other')}</span><div class="grow"><div class="ttl">${T('Jak smakowała?', 'How did it taste?')}</div><div class="sub">${esc([L.name || L.rn, L.name && L.rn].filter(Boolean).join(' · '))}</div></div>${chev()}</div></button>` : ''; };
const logOf = id => brew && brew.log && brew.log.id === id ? brew.log : db.log.find(l => l.id === id);

Object.assign(ACT2, {
  theme(d) { TH.set(d.v); }, stper(d) { stP = d.v; stAll = false; keepRender(); }, stall() { stAll = true; keepRender(); },
  taste(d, b) { const L = logOf(d.id); if (!L) return; L.q = L.q === d.v ? '' : d.v; save(); const c = b.closest('.taste'); c.outerHTML = tasteBox(L); },
  tasteask(d) { const L = logOf(d.id); layer(`<h2>${esc(L.name || L.rn)}</h2><div style="margin-top:12px">${tasteBox(L)}</div><div class="btns"><button class="btn sec" data-a="tasteskip" data-id="${L.id}">${T('Pomiń', 'Skip')}</button><button class="btn" data-a="tastedone">${T('Gotowe', 'Done')}</button></div>`); },
  tasteskip(d) { const L = logOf(d.id); if (L) L.skip = true; save(); closeLayer(); keepRender(); }, tastedone() { closeLayer(); keepRender(); },
  logdel(d) { confirmBox(T('Usunąć to parzenie?', 'Delete this brew?'), T('Zniknie ze statystyk. Stan kawy na półce się nie zmieni.', 'It disappears from the statistics. The shelf amount does not change.'), T('Usuń', 'Delete'), () => { db.log = db.log.filter(l => l.id !== d.id); keepRender(); }); },
  nocount() { const L = brew.log; db.log = db.log.filter(l => l !== L); const b = bagOf(brew.bag); if (b && brew.before != null) b.left = brew.before; brew.log = brew.bag = null; save(); render(); toast(T('Nie policzone', 'Not counted')); }
});
