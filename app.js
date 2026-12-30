/* KAWAPOL – logika aplikacji */
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const web = !!window.KAWAPOL_WEB;
const native = window.KawapolNative || null;   // most do Androida; w przeglądarce go nie ma

/* ---------- zapis danych ---------- */
const DEF = {lang:'pl', dose:'g', water:'g', temp:'C', cur:'zł', sound:'all', vibe:true};
let db = {v:1, set:{...DEF}, entries:[], draft:null, last:{}, doses:{}, wc:null, waters:null, gear:null, opt:null, recipes:[], rdraft:null, shelf:[], bdraft:null, mixes:[], grinds:[], log:[], since:''};
function load() {
  let raw = null;
  try { raw = native ? native.load() : localStorage.getItem('kawapol'); } catch (e) {}
  if (raw) try { const d = JSON.parse(raw); db = {...db, ...d, set:{...DEF, ...d.set}, entries:d.entries || [], last:d.last || {}, doses:d.doses || {}, recipes:d.recipes || [], shelf:d.shelf || [], mixes:d.mixes || [], grinds:d.grinds || [], log:d.log || []}; fixSet(db.set); db.entries.forEach(migrate); if (db.draft) migrate(db.draft); } catch (e) {}
}
function save() {
  const s = JSON.stringify(db); NET.touch();
  try {
    if (native) { if (!native.save(s)) throw 0; } else localStorage.setItem('kawapol', s);
    return true;
  } catch (e) { return !native; }   // podgląd w przeglądarce może nie mieć pamięci
}

/* ---------- język i jednostki ---------- */
const T = (pl, en) => db.set.lang === 'en' ? en : pl;
const tr = p => p ? fmtText(db.set.lang === 'en' ? p[1] : p[0]) : '';
const nf = (n, d = 0) => Number(n).toLocaleString(db.set.lang === 'en' ? 'en-GB' : 'pl-PL', {maximumFractionDigits:d});
const uCoffee = g => db.set.dose === 'oz' ? nf(g / 28.3495, 2) + ' oz' : nf(g, 2) + ' g';
const uWater = g => db.set.water === 'floz' ? nf(g / 29.5735, 1) + ' fl oz' : nf(g) + (db.set.water === 'ml' ? ' ml' : ' g');
const uMilk = v => db.set.water === 'floz' ? nf(v / 29.5735, 1) + ' fl oz' : nf(v) + ' ml';
const uTemp = c => db.set.temp === 'F' ? nf(c * 9 / 5 + 32) + ' °F' : nf(c) + ' °C';
function fmtText(s) { return s.replace(/\{([cwtm]):([\d.]+)\}/g, (m, k, v) => ({c:uCoffee, w:uWater, t:uTemp, m:uMilk}[k](+v)).replace(/ /g, '\u00a0')); }
const money = n => Number(n).toLocaleString(db.set.lang === 'en' ? 'en-GB' : 'pl-PL', {minimumFractionDigits:2, maximumFractionDigits:2});
const mmss = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const loc = () => db.set.lang === 'en' ? 'en-GB' : 'pl-PL';
const parseD = s => new Date(s.length === 10 ? s + 'T12:00' : s);
const fDate = s => s ? parseD(s).toLocaleDateString(loc(), {day:'numeric', month:'short', year:'numeric'}) : '';
const nowLocal = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const dec = s => { const n = parseFloat(String(s ?? '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) && n >= 0 ? n : null; };
const daysBetween = (a, b) => Math.round((parseD(b.slice(0, 10)) - parseD(a)) / 864e5);
const per100 = e => e.price != null && e.pack > 0 ? e.price / e.pack * 100 : null;
const price100 = e => { const p = per100(e); if (p == null) return ''; const oz = db.set.dose === 'oz'; return money(oz ? p * .283495 : p) + ' ' + (e.cur || db.set.cur) + ' / ' + (oz ? 'oz' : '100 g'); };
const plDays = n => T(n === 1 ? '1 dzień' : n + ' dni', n === 1 ? '1 day' : n + ' days');
const coffeeName = c => c.name || [c.origin, c.process].filter(Boolean).join(', ') || c.roastery || T('Kawa bez nazwy', 'Unnamed coffee');
const coffeeSub = c => (c.name ? [c.roastery, c.origin, c.process] : c.origin || c.process ? [c.roastery, c.variety] : [c.variety]).filter(Boolean).join(' · ');

/* ocena automatyczna: średnia z ocen cząstkowych, bez całościowej; liczona zawsze z zapisanych ocen */
const PARTS = Object.keys(ATTRS).filter(k => k !== 'overall');
const autoAvg = sc => { const v = PARTS.map(k => sc[k]).filter(Boolean); return v.length ? {v:Math.round(v.reduce((x, y) => x + y, 0) / v.length * 10) / 10, n:v.length} : null; };
const nf1 = n => Number(n).toLocaleString(loc(), {minimumFractionDigits:1, maximumFractionDigits:1});
const autoText = sc => { const r = autoAvg(sc); return !r ? '–' : nf1(r.v) + (r.n < 7 ? ` <small>${T(`z ${r.n} z 7 cech`, `from ${r.n} of 7`)}</small>` : ''); };
const AUTO = ['Ocena automatyczna','Automatic score'];

/* ---------- rysunki ---------- */
const P = {
  v60:'<path d="M7 9h26l-9 15h-8z"/><path d="M33 11c5 0 5 7-3.5 6M12 24h16M14 24l-2 11h16l-2-11M15 9l3 15M25 9l-3 15"/>',
  aeropress:'<path d="M14 5h12M16 5v9M24 5v9M13 14h14v16H13zM10 30h20M15 30l1 5h8l1-5M13 21h14"/>',
  moka:'<path d="M13 9h14l3 11H11zM11 20h18l3 14H9zM14 9l1-3h10l1 3M20 6V4M28 11c6 0 7 3 6 11M11 12 7 9M15 27h10"/>',
  espresso:'<path d="M5 12h19v5a9 9 0 0 1-19 0zM24 13l13-2v4l-13 1M11 25l-1 4M18 25l1 4M8 33h13"/>',
  french:'<path d="M10 11h17v24H10zM27 15c7 0 7 13 0 13M18.500 11V4M15 4h7M10 20h17M13 20v11M24 20v11M9 11h19"/>',
  cupping:'<path d="M4 18h23c0 9-4 15-11.500 15S4 27 4 18zM8 22h15M28 29 37 9M35 5c3 0 4 3 2.500 5.500-1.500 2-4 1-4-1.500 0-2 .5-4 1.500-4zM10 13c-2-3 2-4 0-7M17 13c-2-3 2-4 0-7"/>',
  chemex:'<path d="M11 4l9 15-9 13a3 3 0 0 0 3 4h12a3 3 0 0 0 3-4l-9-13 9-15M15 16h10M15 21h10M11 4h18"/>',
  switch:'<path d="M7 7h26l-9 14h-8zM12 21h16v7H12zM28 24l6-3M17 28v3h6v-3M13 35h14M15 7l3 14M25 7l-3 14"/>',
  siphon:'<path d="M13 4h14v9a7 7 0 0 1-14 0zM20 20v3M13 27a7 6 0 1 0 14 0 7 6 0 1 0-14 0zM33 6v29M33 27h-6M8 36h28M14 11h12"/>',
  drip:'<path d="M8 5h24v7H8zM8 12v23h24M15 12h12l-2 6h-8zM14 22h14v9a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4zM28 24c4 0 4 6 0 6"/>',
  milk:'<path d="M11 8h16l4 5-3 1v18a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3zM11 14C5 14 5 26 11 26M11 21c4-3 6 2 9 0s4-2 8 0"/>',
  grinder:'<path d="M13 14h14v20a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2zM15 14l-1-5h12l-1 5M20 9V5h12M32 5v4M13 23h14"/>',
  cherry:'<path d="M9 27a6 6 0 1 0 12 0 6 6 0 1 0-12 0zM22 30a5.500 5.500 0 1 0 11 0 5.500 5.500 0 1 0-11 0zM16 21C17 13 21 8 27 5c1 7 1 13 0 19M27 5c-6-1-10 0-14 4 5 1 9 0 14-4"/>',
  globe:'<circle cx="20" cy="20" r="15"/><path d="M5 20h30M20 5c-9 9-9 21 0 30 9-9 9-21 0-30z"/>',
  recglass:'<path d="M10 5h20l-3 30H13zM11 13h18M15 18h6v6h-6zM20 26h5v5h-5z"/>',
  user:'<path d="M12 13a8 8 0 1 0 16 0 8 8 0 1 0-16 0zM5 35c1-9 7-12 15-12s14 3 15 12"/>',
  tea:'<path d="M6 14h23v8a11 11 0 0 1-11 11h-1A11 11 0 0 1 6 22zM29 17c7 0 7 9-.5 9M17 14V9M17 9c0-4 4-5 8-5 0 4-3 6-8 5z"/>',
  matcha:'<path d="M5 21h30c0 9-6 14-13 14h-4C11 35 5 30 5 21zM16 4h8v7h-8zM16 11l-3 10M20 11v10M24 11l3 10"/>',
  shelf:'<path d="M11 9h18l2 5v21H9V14zM11 9l2-4h14l2 4M9 14h22M16 22a5 4 0 1 0 8 0 5 4 0 1 0-8 0z"/>',
  eye:'<path d="M4 20c8-13 24-13 32 0-8 13-24 13-32 0zM8 33 32 7"/>',
  share:'<path d="M20 25V5M12 12l8-8 8 8M9 19H7v16h26V19h-2"/>',
  leaf:'<path d="M8 32C5 16 16 6 34 6c1 18-9 29-24 25M8 35c3-10 9-16 17-20M16 24v-7M22 18h-6"/>',
  other:'<path d="M7 14h22v9a10 10 0 0 1-10 10h-2A10 10 0 0 1 7 23zM29 16c7 0 7 10 0 10M13 10c-2-3 2-3 0-6M21 10c-2-3 2-3 0-6"/>',
  drop:'<path d="M20 4c7 9 11 14 11 20a11 11 0 0 1-22 0c0-6 4-11 11-20zM15 25c0 3 2 5 5 5"/>',
  home:'<path d="M6 18 20 6l14 12v16H24V24h-8v10H6z"/>',
  recipes:'<path d="M9 5h22v30H9zM14 13h12M14 20h12M14 27h7"/>',
  rate:'<path d="M20 5l4.700 9.600 10.500 1.500-7.600 7.400 1.800 10.500-9.400-5-9.400 5 1.800-10.500-7.600-7.400 10.500-1.500z"/>',
  ranking:'<path d="M6 35V21h9v14M15 35V8h10v27M25 35V16h9v19M4 35h32"/>',
  know:'<path d="M20 11c-4-4-9-4-14-4v24c5 0 10 0 14 4 4-4 9-4 14-4V7c-5 0-10 0-14 4zM20 11v24"/>',
  gear:'<path d="M5 12h17M30 12h5M5 28h5M18 28h17"/><circle cx="26" cy="12" r="4"/><circle cx="14" cy="28" r="4"/>',
  back:'<path d="M25 7 12 20l13 13"/>', chev:'<path d="M15 7l13 13-13 13"/>', x:'<path d="M9 9l22 22M31 9 9 31"/>',
  minus:'<path d="M7 20h26"/>',
  plus:'<path d="M20 7v26M7 20h26"/>', prev:'<path d="M29 8 15 20l14 12zM10 8v24"/>',
  pause:'<path d="M14 8v24M26 8v24"/>', play:'<path d="M12 7l20 13-20 13z"/>',
  desc:'<path d="M20 6v28M10 24l10 10 10-10"/>', asc:'<path d="M20 34V6M10 16 20 6l10 10"/>',
  calc:'<path d="M9 5h22v30H9zM14 11h12v5H14zM15 23h.1M20 23h.1M25 23h.1M15 29h.1M20 29h.1M25 29h.1"/>'
};
const ic = (n, c = '') => `<svg class="${c}" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
/* piana: suma kółek w kolorze strony, a nad nią pojedyncze pęcherzyki */
const wide = matchMedia('(min-width:900px)');
function foam(seed, big) {
  const w = wide.matches ? Math.max(1100, innerWidth - 212) : 400;
  let r = seed * 9301 + 7; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  const h = big ? 58 : 40; let o = '', b = '';
  for (let x = -6; x < w + 12;) { const q = (big ? 9 : 7) + rnd() * (big ? 15 : 10); o += `<circle cx="${x.toFixed(1)}" cy="${(h - 4 - rnd() * 5).toFixed(1)}" r="${q.toFixed(1)}"/>`;
    if (q > 15) b += `<path d="M${(x - q * .55).toFixed(1)} ${(h - 4 - q * .35).toFixed(1)}a${(q * .65).toFixed(1)} ${(q * .65).toFixed(1)} 0 0 1 ${(q * .4).toFixed(1)} -${(q * .33).toFixed(1)}" stroke="var(--fl1)"/>`;
    x += q * 1.150; }
  for (let i = 0; i < (big ? 13 : 7) * w / 400; i++) b += `<circle cx="${(rnd() * w).toFixed(1)}" cy="${(5 + rnd() * h * .42).toFixed(1)}" r="${(1.400 + rnd() * 3).toFixed(1)}" stroke="var(--fl2)" opacity=".8"/>`;
  return `<svg class="foam" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g fill="var(--milk)"><rect y="${h - 4}" width="${w}" height="5"/>${o}</g><g fill="none" stroke-width="1.300" stroke-linecap="round">${b}</g></svg>`;
}
const bubbles = c => `<svg class="${c}" viewBox="0 0 80 46" fill="currentColor" aria-hidden="true"><circle cx="17" cy="32" r="13"/><circle cx="38" cy="26" r="17"/><circle cx="60" cy="33" r="12"/><circle cx="75" cy="38" r="6"/><circle cx="56" cy="11" r="4"/><circle cx="13" cy="12" r="3"/><circle cx="68" cy="16" r="2"/></svg>`;
const cupBadge = n => `<div class="cup"><svg viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="26" fill="#e6d3bb"/><circle cx="27" cy="27" r="21.500" fill="#c08648"/><circle cx="27" cy="27" r="18.500" fill="#4a2b1c"/><g fill="#f5ece0"><circle cx="41" cy="12" r="4.500"/><circle cx="46" cy="18" r="3"/><circle cx="35" cy="9" r="2.500"/></g></svg><span class="num">${n ?? '–'}</span></div>`;

/* ---------- nawigacja ---------- */
let stack = [{v:'home'}];
const tabs = () => TABS.filter(t => t[0] !== 'cats' || NET.on());
const cur = () => stack[stack.length - 1];
const TABS = [['home','home',['Start','Home']],['methods','recipes',['Przepisy','Recipes']],['cats','shelf',['Baza kaw','Library']],['ranking','rate',['Oceny','Ratings']],['know','know',['Wiedza','Learn']]];
function go(v, p = {}) { cur().y = scrollY; stack.push({v, ...p}); mark(); render(); scrollTo(0, 0); }
function tab(v) { stack = v === 'home' ? [{v}] : [{v:'home'}, {v}]; mark(); render(); scrollTo(0, 0); }
function back() {
  if ($('#layer').firstChild) { closeLayer(); return true; }
  if (cur().v === 'brew' && brew && brew.i >= 0 && !brew.done) { confirmBox(T('Przerwać parzenie?', 'Stop brewing?'), T('Stoper zostanie wyzerowany.', 'The timer will be reset.'), T('Przerwij', 'Stop'), () => { endBrew(); pop(); }); return true; }
  if (cur().v === 'brew') endBrew();
  if (stack.length < 2) return false;
  pop(); return true;
}
function pop() { stack.pop(); render(); scrollTo(0, cur().y || 0); }
window.kawapolBack = back;
/* w przeglądarce systemowe „wstecz” cofa ekran aplikacji, a nie stronę */
const mark = () => { if (web) history.pushState(null, ''); };
if (web) { history.scrollRestoration = 'manual'; addEventListener('popstate', () => { const had = $('#layer').firstChild; if (!back()) history.back(); else if (had || $('#layer').firstChild) mark(); }); }

const logoBtn = () => `<button class="word" data-a="tab" data-v="home" aria-label="${T('KAWAPOL, strona startowa', 'KAWAPOL, home')}">KAWAPOL</button>`;
function head(title, sub, o = {}) {
  const root = stack.length < 3 && TABS.some(t => t[0] === cur().v);
  const left = root ? logoBtn() : `<button class="ib" data-a="back" aria-label="${T('Wstecz', 'Back')}">${ic('back')}</button>`;
  const right = cur().v === 'settings' ? '<span></span>' : `<button class="ib" data-a="go" data-v="settings" aria-label="${T('Ustawienia', 'Settings')}">${ic('gear')}</button>`;
  return `<header class="top ${o.big ? 'big' : ''}"><div class="bar">${left}${right}</div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}${foam(o.seed || 3, o.big)}</header>`;
}
function render() {
  const s = cur(), full = ['brew', 'form', 'recedit', 'bagedit'].includes(s.v);
  document.body.dataset.v = s.v;
  document.documentElement.lang = db.set.lang;
  document.body.classList.toggle('nonav', full);
  const active = {method:'methods', recipe:'methods', form:'ranking', rate:'ranking', stats:'settings', entry:'ranking', article:'know', water:'home', shelf:'home', bag:'home', blind:'ranking', card:'ranking', shared:'ranking', cat:'cats', account:'settings', gear:'settings', recedit:'methods'}[s.v] || s.v;
  $('#nav').innerHTML = logoBtn() + tabs().map(([v, i, n]) => `<button data-a="tab" data-v="${v}" ${active === v ? 'aria-current="page"' : ''}><i>${ic(i)}</i>${tr(n)}</button>`).join('');
  $('#view').innerHTML = VIEWS[s.v](s);
  if (s.v === 'brew') tick();
}

/* ---------- widoki ---------- */
const chev = () => ic('chev', 'chev');
/* czas etapu, jeśli da się go podać; null = nie wiadomo, ile potrwa */
const goalEnd = s => Array.isArray(s.goal) ? s.goal[1] : s.goal;
const stepTime = s => s.sec || s.drain || goalEnd(s) || s.approx || null;
/* łączny czas albo null, gdy po drodze czekamy na coś nieprzewidywalnego (ostatnie etapy bez czasu nie przeszkadzają) */
function recTime(r) { const t = r.s.map(stepTime); while (t.length && t[t.length - 1] == null) t.pop(); return t.length && t.every(x => x != null) ? t.reduce((a, b) => a + b, 0) : null; }
const goalText = s => Array.isArray(s.goal) ? T('cel ', 'aim for ') + s.goal.join('–') + ' s' : T('cel ok. ', 'aim for about ') + s.goal + ' s';
/* przepis przeliczony na wybraną ilość kawy: woda, dolewki, lód i teksty w tej samej proporcji */
const doseOf = r => db.doses[r.id] || r.c;
function scaled(r) {
  const c = doseOf(r), k = c / r.c; if (k === 1) return r;
  const w = x => Math.round(x * k * 10) / 10, ml5 = x => Math.max(5, Math.round(x * k / 5) * 5);
  const o = JSON.parse(JSON.stringify(r).replace(/\{([cwm]):([\d.]+)\}/g, (m, t, v) => `{${t}:${t === 'c' ? Math.round(v * k * 100) / 100 : t === 'm' ? ml5(+v) : w(+v)}}`));
  o.c = c; o.w = w(r.w); if (r.milk) o.milk = ml5(r.milk); o.s.forEach(x => { if (x.to) x.to = w(x.to); }); return o;
}
const doseIn = g => db.set.dose === 'oz' ? +(g / 28.3495).toFixed(2) : g;
function doseNote(r) {
  const k = doseOf(r) / r.c; if (k === 1) return '';
  const w = r.w * k, o = [];
  if (r.m === 'aeropress' && w > 230) o.push(T('Zwykły AeroPress mieści około 250 ml razem z kawą, więc tyle wody może się nie zmieścić.', 'A standard AeroPress holds about 250 ml including the coffee, so this much water may not fit.'));
  if (r.m === 'chemex' && w > 900 || r.m === 'switch' && w > 340) o.push(T('Sprawdź, czy tyle wody zmieści się w Twoim naczyniu.', 'Check that this much water fits your brewer.'));
  if (r.m === 'moka') o.push(T('Ilość zależy od rozmiaru kawiarki: sitko ma być pełne, a woda poniżej zaworu.', 'The amount depends on the pot size: fill the basket and keep water below the valve.'));
  if (r.m === 'espresso') o.push(T('Sprawdź, czy Twoje sitko mieści taką dawkę.', 'Check that your basket fits this dose.'));
  if (['v60', 'chemex', 'switch'].includes(r.m) && k >= 1.3) o.push(T('Większa porcja spływa dłużej. Zmiel trochę grubiej.', 'A bigger batch drains more slowly. Grind a little coarser.'));
  if (['v60', 'chemex', 'switch'].includes(r.m) && k <= .75) o.push(T('Mniejsza porcja spływa szybciej. Zmiel trochę drobniej.', 'A smaller batch drains faster. Grind a little finer.'));
  return o.join(' ');
}
const doseBox = r => `<div class="card dose"><div class="row"><label class="grow ttl" for="dose">${r.tea ? T('Ilość herbaty', 'Amount of tea') : T('Ilość kawy', 'Coffee dose')} (${db.set.dose})${r.m === 'cupping' ? `<div class="sub">${T('na jedną miseczkę', 'per bowl')}</div>` : ''}</label><button class="ib" data-a="dose" data-v="-1" data-id="${r.id}" aria-label="${T('Mniej', 'Less')}">${ic('minus')}</button><input class="i num" id="dose" data-dose="${r.id}" inputmode="decimal" autocomplete="off" value="${nf(doseIn(doseOf(r)), 2)}"><button class="ib" data-a="dose" data-v="1" data-id="${r.id}" aria-label="${T('Więcej', 'More')}">${ic('plus')}</button></div><div id="dn">${doseFoot(r)}</div></div>`;
const doseFoot = r => { const y = yieldLine(scaled(r)), n = doseNote(r), ch = doseOf(r) !== r.c; return ch ? `${y}${n ? `<p class="sub">${n}</p>` : ''}<button class="add" data-a="doserst" data-id="${r.id}">${T('Przywróć', 'Reset to')} ${uCoffee(r.c)}</button>` : `${y}<p class="sub">${T('Woda przelicza się w tej samej proporcji.', 'Water is adjusted in the same ratio.')}</p>`; };
function setDose(id, g, typed) {
  const r = rec(id); g = Math.round(Math.min(200, Math.max(1, g)) * 100) / 100;
  if (Math.abs(g - r.c) < .005) delete db.doses[id]; else db.doses[id] = g;
  if (!typed) $('#dose').value = nf(doseIn(g), 2);
  $('#dn').innerHTML = doseFoot(r);
  if (cur().v === 'brew') { brew.r = scaled(r); $('#scaled').innerHTML = prepBody(brew.r); } else $('#scaled').innerHTML = recipeBody(scaled(r));
  clearTimeout(saveT); saveT = setTimeout(save, 250);
}
const recWater = r => uWater(r.w);
const recMeta = r => `${uCoffee(r.c)} · ${recWater(r)}${r.milk ? ` · ${T('mleko', 'milk')} ${uMilk(r.milk)}` : ''}${recTime(r) ? ` · ${T('ok.', 'about')} ${mmss(recTime(r))}` : ''}`;
const entryRow = (e, right, pos) => `<button class="card" data-a="go" data-v="entry" data-id="${e.id}"><div class="row">${pos ? `<span class="pos">${pos}</span>` : ''}${e.photo ? `<div class="cup ph"><img src="${PH.url(e.photo, 1)}" alt="" loading="lazy"><b class="num">${e.scores.overall ?? '–'}</b></div>` : cupBadge(e.scores.overall)}<div class="grow"><div class="ttl">${esc(coffeeName(e))}</div><div class="sub">${esc(coffeeSub(e) || tr(METHODS[e.method]))}</div></div>${right}</div></button>`;

const recTabs = () => `<div class="seg rt">${[['coffee', T('Kawa', 'Coffee')], ['tea', T('Herbata', 'Tea')]].map(([k, n]) => `<button data-a="rectab" data-v="${k}" aria-pressed="${recTab === k}">${n}</button>`).join('')}</div>`;
const recCard = r => `<button class="card" data-a="go" data-v="recipe" data-id="${r.id}"><div class="row"><div class="grow"><div class="ttl">${tr(r.name)}</div><div class="sub">${r.tea ? tr(r.about) : r.by || tr(BASE)}</div><div class="sub num" style="color:var(--ink);margin-top:8px">${recMeta(scaled(r))}</div></div>${chev()}</div></button>`;
const rateTop = () => `${db.draft ? `<div style="margin-bottom:12px">${draftCard()}</div>` : ''}<button class="btn rtop" data-a="go" data-v="rate">${ic('plus').replace('<svg', '<svg width="20" height="20"')}${T('Oceń kawę', 'Rate a coffee')}</button><h2>Ranking</h2>`;
const VIEWS = {
  shelf() { return shelfView(); }, bag(s) { return bagView(s); }, bagedit() { return db.bdraft ? bagEditView() : ''; }, blind() { return blindView(); }, card(s) { return cardView(s); }, account() { return accountView(); }, shared(s) { return sharedView(s); }, cats() { return catsView(); }, cat(s) { return catView(s); },
  gear() { return gearView(); }, stats() { return statsView(); },
  recedit() { return db.rdraft ? receditView() : ''; },
  home() {
    const last = [...db.entries].sort(newest).slice(0, 3);
    return head(T('Co dziś parzymy?', 'What are we brewing today?'), '', {big:1, seed:5}) + `<div class="wrap">
    <div class="scroller">${sortedMethods().map(m => `<button class="meth ${missing(m) ? 'off' : ''}" data-a="go" data-v="method" data-id="${m}"><span class="mi">${ic(m)}</span>${tr(METHODS[m])}</button>`).join('')}</div>
    ${installCard()}${lastBrewAsk()}${db.draft ? draftCard() : ''}
    <h2>${T('Moja półka', 'My shelf')}</h2><div class="cards">${bagsOn().slice(0, 2).map(bagRow).join('')}<button class="card" data-a="go" data-v="shelf"><div class="row"><span class="mi">${ic('shelf')}</span><div class="grow"><div class="ttl">${db.shelf.length ? T('Cała półka', 'Whole shelf') : T('Dodaj kawy, które masz w domu', 'Add the coffees you have at home')}</div><div class="sub">${db.shelf.length ? T(`Kaw do wypicia: ${bagsOn().length}`, `Coffees to drink: ${bagsOn().length}`) : T('Dni od palenia i ile gramów zostało', 'Days off roast and grams left')}</div></div>${chev()}</div></button></div>
    <h2>${T('Oceń kawę', 'Rate coffee')}</h2>
    <div class="duo tri"><button class="tile dark" data-a="newrate" data-v="single">${ic('other')}<b>${T('Pojedyncza kawa', 'Single coffee')}</b>${bubbles('bub')}</button>
    <button class="tile dark" data-a="newrate" data-v="cupping">${ic('cupping')}<b>Cupping</b>${bubbles('bub')}</button>
    <button class="tile dark" data-a="blind">${ic('eye')}<b>${T('Ślepy cupping', 'Blind cupping')}</b>${bubbles('bub')}</button></div>
    <h2>${T('Herbata', 'Tea')}</h2><div class="scroller">${RECIPES.filter(r => r.tea).map(r => `<button class="meth" data-a="go" data-v="recipe" data-id="${r.id}"><span class="mi ${'t-' + r.tea}">${ic(r.tea === 'matcha' ? r.glass ? 'recglass' : 'matcha' : 'tea')}</span>${tr(r.name)}</button>`).join('')}</div>
    ${last.length ? `<h2>${T('Ostatnio oceniane', 'Recently rated')}</h2><div class="cards">${last.map(e => entryRow(e, `<div class="val"><small>${fDate(e.date)}</small></div>`)).join('')}</div>` : ''}
    <h2>${T('Narzędzia', 'Tools')}</h2>
    <div class="cards"><button class="card" data-a="go" data-v="water"><div class="row"><span class="mi">${ic('drop')}</span><div class="grow"><div class="ttl">${T('Kalkulator wody', 'Water calculator')}</div><div class="sub">${T('Kranowa, destylowana i minerały', 'Tap, distilled and minerals')}</div></div>${chev()}</div></button></div></div>`;
  },
  methods() {
    return head(T('Przepisy', 'Recipes'), recTab === 'tea' ? T('Proporcje, temperatura i czas', 'Ratio, temperature and time') : T('Wybierz sposób parzenia', 'Choose a brewing method'), {seed:9}) + `<div class="wrap">${recTabs()}<div class="cards">${recTab === 'tea' ? recsOf('tea').map(recCard).join('') + `<button class="card" data-a="go" data-v="article" data-id="tea"><div class="row"><span class="mi">${ic('leaf')}</span><div class="grow"><div class="ttl">${T('Rodzaje herbaty', 'Types of tea')}</div><div class="sub">${T('Czym się różnią i jak je parzyć', 'How they differ and how to brew them')}</div></div>${chev()}</div></button>` : sortedMethods().map(m => { const n = recsOf(m).length; return `<button class="card ${missing(m) ? 'off' : ''}" data-a="go" data-v="method" data-id="${m}"><div class="row"><span class="mi">${ic(m)}</span><div class="grow"><div class="ttl">${tr(METHODS[m])}</div><div class="sub">${missing(m) || tr(METHOD_INFO[m])}</div></div><span class="sub num" aria-label="${T('Liczba przepisów', 'Number of recipes')}: ${n}">${n}</span>${chev()}</div></button>`; }).join('')}</div></div>`;
  },
  method(s) {
    return head(tr(METHODS[s.id]), tr(METHOD_INFO[s.id]), {seed:12}) + `<div class="wrap stack">${missing(s.id) ? `<p class="note" style="margin:0">${missing(s.id)}. <button class="lnk" data-a="go" data-v="gear">${T('Mój sprzęt', 'My equipment')}</button></p>` : ''}${db.rdraft && db.rdraft.m === s.id ? `<button class="card" data-a="contrec"><div class="row"><div class="grow"><div class="ttl">${T('Dokończ przepis', 'Finish your recipe')}</div><div class="sub">${esc(db.rdraft.name || T('Bez nazwy', 'Untitled'))}</div></div>${chev()}</div></button>` : ''}${recsOf(s.id).map(recCard).join('')}${s.id === 'tea' ? `<button class="btn sec" data-a="go" data-v="article" data-id="tea">${T('Rodzaje herbaty', 'Types of tea')}</button>` : `<button class="btn sec" data-a="newrec" data-v="${s.id}">${T('Dodaj własny przepis', 'Add your own recipe')}</button>`}</div>`;
  },
  recipe(s) {
    const r = rec(s.id); if (!r) return '';
    return head(tr(r.name), r.tea ? tr(METHODS.tea) : `${tr(METHODS[r.m])} · ${r.by || tr(BASE)}`, {seed:15}) + `<div class="wrap two rec"><div class="ca">${tr(r.about) ? `<p class="lead">${tr(r.about)}</p>` : ''}${lastHint(r)}${doseBox(r)}${optBox(r)}</div><div class="cb" id="scaled">${recipeBody(scaled(r))}</div><div class="btns cc">${r.own ? `<button class="btn sec" data-a="delrec" data-id="${r.id}">${T('Usuń', 'Delete')}</button><button class="btn sec" data-a="editrec" data-id="${r.id}">${T('Edytuj', 'Edit')}</button>` : r.tea ? '' : `<button class="btn sec" data-a="copyrec" data-id="${r.id}">${T('Kopiuj i zmień', 'Copy and change')}</button>`}</div></div>
    <div class="sticky" style="bottom:calc(64px + var(--bb))"><button class="btn" data-a="startbrew" data-id="${r.id}">Start</button></div>`;
  },
  brew() { return brewView(); },
  rate() {
    return head(T('Ocena kawy', 'Rate coffee'), T('Osiem cech, skala 1–9', 'Eight attributes, 1–9 scale'), {seed:21}) + `<div class="wrap stack">${db.draft ? draftCard() : ''}
    ${[['single','other',T('Pojedyncza kawa', 'Single coffee'),T('Jedna kawa, dowolna metoda parzenia', 'One coffee, any brewing method')],['cupping','cupping','Cupping',T('Kilka kaw obok siebie, cecha po cesze', 'Several coffees side by side, attribute by attribute')],['blind','eye',T('Ślepy cupping', 'Blind cupping'),T('Oceniasz litery, nazwy odkrywasz na końcu', 'Score the letters, reveal the names at the end')]].map(x => `<button class="card" data-a="${x[0] === 'blind' ? 'blind' : 'newrate'}" data-v="${x[0]}"><div class="row"><span class="mi">${ic(x[1])}</span><div class="grow"><div class="ttl">${x[2]}</div><div class="sub">${x[3]}</div></div>${chev()}</div></button>`).join('')}
    <h2>${T('Skala jakości', 'Quality scale')}</h2><dl class="card kv">${SCALE.map((x, i) => i ? `<dt class="num">${i}</dt><dd style="text-align:left">${tr(x)}</dd>` : '').join('')}</dl></div>`;
  },
  form() { return formView(); },
  ranking() {
    const all = rkMode === 'all' && NET.on(), L = rkSrc();
    if (!L.length) return head(T('Oceny', 'Ratings'), '', {seed:27}) + `<div class="wrap">${rateTop()}${rkSwitch()}<div class="empty">${ic('cupping')}<h2>${T('Jeszcze pusto', 'Nothing here yet')}</h2><p>${all ? T('Nikt nie ma jeszcze widocznych ocen.', 'Nobody has visible ratings yet.') : T('Oceń pierwszą kawę, a pojawi się tutaj.', 'Rate your first coffee and it will show up here.')}</p></div></div>`;
    return head(T('Oceny', 'Ratings'), T(`Ocen: ${L.length}`, `Ratings: ${L.length}`), {seed:27}) + `<div class="wrap">${rateTop()}${rkSwitch()}${fltBox()}<div class="sort"><select class="i" data-sort aria-label="${T('Sortuj według', 'Sort by')}">${sortOpts()}</select><button class="ib" data-a="dir" aria-label="${rk.asc ? T('Rosnąco, zmień', 'Ascending, change') : T('Malejąco, zmień', 'Descending, change')}">${ic(rk.asc ? 'asc' : 'desc')}</button></div><div class="cards" id="rl">${rankList()}</div></div>`;
  },
  entry(s) {
    const e = db.entries.find(x => x.id === s.id); if (!e) return '';
    const kv = [[T('Palarnia', 'Roastery'), e.roastery],[T('Pochodzenie', 'Origin'), e.origin],[T('Obróbka', 'Process'), e.process],[T('Rodzaj', 'Variety'), e.variety],[T('Data picia', 'Tasted'), fDate(e.date)],[T('Data palenia', 'Roasted'), e.roastDate && fDate(e.roastDate)],[T('Od palenia do parzenia', 'Roast to brew'), e.roastDate && daysBetween(e.roastDate, e.date) >= 0 && plDays(daysBetween(e.roastDate, e.date))],[T('Metoda', 'Method'), tr(METHODS[e.method]) + (e.recipe && e.method !== 'milk' ? ', ' + recName(e.recipe, e.recName) : '')],...setupRows(e),[T('Woda', 'Water'), [e.waterName, e.waterV && waterPar(e.waterV) + ' mg/l'].filter(Boolean).join(', ')],[T('Młynek', 'Grinder'), [e.grinder, e.grind].filter(Boolean).join(', ')],[T('Cena', 'Price'), e.price != null && `${money(e.price)} ${e.cur}${e.pack ? ' / ' + uCoffee(e.pack) : ''}`],['', price100(e)]].filter(x => x[1]);
    const mates = e.kind === 'cupping' ? db.entries.filter(x => x.sid === e.sid && x.id !== e.id) : [];
    return head(esc(coffeeName(e)), e.blind ? T('Ślepy cupping', 'Blind cupping') : e.kind === 'cupping' ? 'Cupping' : T('Pojedyncza ocena', 'Single rating'), {seed:31}) + `<div class="wrap stack">
    ${e.photo ? `<button class="phb big2" data-a="zoom" data-id="${e.photo}" aria-label="${T('Powiększ zdjęcie', 'Enlarge photo')}"><img src="${PH.url(e.photo)}" alt=""></button>` : ''}
    <dl class="card kv">${kv.map(x => `<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>
    ${GROUPS.map(g => { const n = e.notes[g.id], d = (e.desc || {})[g.id] || [], sc = g.attrs.filter(a => e.scores[a]); if (!n && !d.length && !sc.length) return ''; return `<div class="card"><dl class="bars">${sc.map(a => `<dt style="${a === sc[0] ? 'margin-top:0' : ''}"><b>${tr(ATTRS[a])}</b><span>${e.scores[a]} · ${tr(SCALE[e.scores[a]])}</span></dt><dd aria-hidden="true">${'<i class="u"></i>'.repeat(e.scores[a]) + '<i></i>'.repeat(9 - e.scores[a])}</dd>`).join('')}</dl><div class="chips">${d.map(chip).join('')}</div>${n ? `<p class="quote">${esc(n)}</p>` : ''}</div>`; }).join('')}
    ${autoAvg(e.scores) ? `<div class="card row"><div class="grow"><div class="ttl">${tr(AUTO)}</div><div class="sub">${T('Średnia z ocen cząstkowych', 'Average of the partial scores')}</div></div><b class="big num">${autoText(e.scores)}</b></div>` : ''}
    ${e.dup ? `<p class="note" style="margin-bottom:0">${T(`Ta kawa była w dwóch miseczkach. Druga dostała ${e.dup}.`, `This coffee was in two bowls. The second one scored ${e.dup}.`)}</p>` : ''}
    ${NET.open() ? `<label class="ck card" style="margin-bottom:12px"><input type="checkbox" data-priv="${e.id}" ${e.priv ? 'checked' : ''}><span>${T('Tylko dla mnie', 'Only for me')}<small class="sub" style="display:block">${T('Nie pokazuj tej oceny znajomym.', 'Do not show this rating to friends.')}</small></span></label>` : ''}
    <button class="btn sec" data-a="card" data-id="${e.id}">${ic('share').replace('<svg', '<svg width="20" height="20"')}${T('Udostępnij kartę kawy', 'Share a coffee card')}</button>
    ${e.bag && bagOf(e.bag) ? `<button class="btn sec" style="margin-top:10px" data-a="go" data-v="bag" data-id="${e.bag}">${T('Pokaż na półce', 'Show on the shelf')}</button>` : ''}
    ${mates.length ? `<h2>${T('Z tego samego cuppingu', 'From the same cupping')}</h2>${mates.map(m => entryRow(m, chev())).join('')}` : ''}
    <div class="btns"><button class="btn sec" data-a="del" data-id="${e.id}">${T('Usuń', 'Delete')}</button><button class="btn" data-a="edit" data-id="${e.id}">${e.kind === 'cupping' ? T('Edytuj cupping', 'Edit cupping') : T('Edytuj', 'Edit')}</button></div></div>`;
  },
  water() { return waterView(); },
  know() {
    return head(T('Baza wiedzy', 'Learn'), '', {seed:35}) + `<div class="wrap"><div class="cards">${ARTICLES.map(a => `<button class="card" data-a="go" data-v="article" data-id="${a.id}"><div class="row"><span class="mi">${ic(a.icon)}</span><div class="grow"><div class="ttl">${tr(a.title)}</div><div class="sub">${tr(a.lead)}</div></div>${chev()}</div></button>`).join('')}</div><p class="sub" style="padding:8px 4px">${T('Kolejne tematy będą dochodzić z czasem.', 'More topics will be added over time.')}</p></div>`;
  },
  article(s) {
    const a = ARTICLES.find(x => x.id === s.id);
    const B = {cups:cupsBlock, p:b => `<p>${tr(b[1])}</p>`, h:b => `<h2>${tr(b[1])}</h2>`, note:b => `<div class="note">${tr(b[1])}</div>`,
      ul:b => `<ul class="dots">${b[1].map(x => `<li>${tr(x)}</li>`).join('')}</ul>`, ol:b => `<ol class="steps">${b[1].map(x => `<li>${tr(x)}</li>`).join('')}</ol>`,
      tbl:b => `<div class="tw"><table><tr>${b[1].map(x => `<th>${tr(x)}</th>`).join('')}</tr>${b[2].map(r => `<tr>${r.map(c => `<td>${tr(c)}</td>`).join('')}</tr>`).join('')}</table></div>`,
      btn:b => b[1] === 'go' ? `<button class="btn sec" data-a="go" data-v="${b[2]}">${tr(b[3])}</button>` : ['recipe', 'article', 'method'].includes(b[1]) ? `<button class="btn sec" data-a="go" data-v="${b[1]}" data-id="${b[2]}">${tr(b[3])}</button>` : `<button class="btn" data-a="${b[1]}" data-v="${b[2]}">${tr(b[3])}</button>`};
    return head(tr(a.title), tr(a.lead), {seed:41}) + `<div class="wrap art">${a.body.map(b => B[b[0]](b)).join('')}<h2>${T('Źródła', 'Sources')}</h2><ul class="src">${a.src.map(x => `<li><a href="${x[1]}" target="_blank" rel="noopener">${x[0]}</a></li>`).join('')}</ul></div>`;
  },
  settings() {
    const S = db.set, seg = (k, o) => `<div class="seg">${o.map(([v, n]) => `<button data-a="set" data-k="${k}" data-v="${v}" aria-pressed="${String(S[k]) === String(v)}">${n}</button>`).join('')}</div>`;
    const on = [[true, T('Wł.', 'On')],[false, T('Wył.', 'Off')]];
    const f = (n, h) => `<div class="f"><span>${n}</span>${h}</div>`;
    return head(T('Ustawienia', 'Settings'), '', {seed:45}) + `<div class="wrap fields">
    ${f(T('Język', 'Language'), seg('lang', [['pl','Polski'],['en','English']]))}
    ${f(T('Wygląd', 'Appearance'), `<div class="seg">${[['light', T('Jasny', 'Light')], ['dark', T('Ciemny', 'Dark')], ['auto', wide.matches ? T('Jak w systemie', 'Same as system') : T('Jak w telefonie', 'Same as phone')]].map(([v, n]) => `<button data-a="theme" data-v="${v}" aria-pressed="${TH.mode === v}">${n}</button>`).join('')}</div>`)}
    ${accCard()}
    <button class="card" data-a="go" data-v="stats"><div class="row"><span class="mi">${ic('ranking')}</span><div class="grow"><div class="ttl">${T('Moje statystyki', 'My statistics')}</div><div class="sub">${T('Wypite z KAWAPOL: ile, za ile i najlepsze kawy', 'Brewed with KAWAPOL: how much, what it cost and the best coffees')}</div></div>${chev()}</div></button>
    <button class="card" data-a="go" data-v="gear"><div class="row"><span class="mi">${ic('grinder')}</span><div class="grow"><div class="ttl">${T('Mój sprzęt', 'My equipment')}</div><div class="sub">${T('Młynki, zaparzacze, ekspres i spieniacz', 'Grinders, brewers, machine and frother')}</div></div>${chev()}</div></button>
    <h2>${T('Jednostki', 'Units')}</h2>
    ${f(T('Waga kawy', 'Coffee weight'), seg('dose', [['g','g'],['oz','oz']]))}
    ${f(T('Woda', 'Water'), seg('water', [['g','g'],['ml','ml'],['floz','fl oz']]))}
    ${f(T('Temperatura', 'Temperature'), seg('temp', [['C','°C'],['F','°F']]))}
    ${f(T('Waluta nowych ocen', 'Currency for new ratings'), seg('cur', [['zł','zł'],['€','€'],['$','$'],['£','£']]))}
    <h2>${T('Parzenie', 'Brewing')}</h2>
    ${f(T('Dźwięk przy parzeniu', 'Brewing sounds'), seg('sound', [['off', T('Wyłączony', 'Off')], ['tap', T('Sam trzask', 'Click only')], ['all', T('Trzask i woda', 'Click and water')]]))}
    ${f(T('Wibracja przy zmianie etapu', 'Vibration on step change'), seg('vibe', on))}
    ${window.KAWAPOL_PREVIEW ? '' : `<h2>${T('Twoje dane', 'Your data')}</h2>
    <p class="sub">${NET.on() ? T('Dane są na Twoim koncie i na tym urządzeniu. Kopia to dodatkowe zabezpieczenie.', 'Your data is in your account and on this device. A backup is an extra safeguard.') : T('Oceny są zapisane tylko na tym urządzeniu. Kopia pozwoli przenieść je na inny telefon lub komputer.', 'Ratings are stored only on this device. A backup lets you move them to another phone or computer.')}</p>
    <div class="btns" style="margin-top:12px"><button class="btn sec" data-a="export">${T('Zapisz kopię', 'Save backup')}</button><button class="btn sec" data-a="import">${T('Wczytaj kopię', 'Load backup')}</button></div>
    <input type="file" id="imp" accept="application/json,.json" hidden>`}
    <p class="sub" style="text-align:center;padding-top:14px">KAWAPOL 1.9</p></div>`;
  }
};
function recipeBody(r) {
  let t = 0, known = true;
    const tl = r.s.map(x => { const h = `<li><time class="num">${known ? mmss(t) : ''}</time><span class="${x.to ? 'pour' : ''}">${tr(x.x)}</span></li>`; if (stepTime(x)) t += stepTime(x); else known = false; return h; }).join('');
    return `<dl class="facts"><div><dt>${r.tea ? T('Herbata', 'Tea') : T('Kawa', 'Coffee')}</dt><dd>${uCoffee(r.c)}</dd></div><div><dt>${r.out ? T('Napar', 'Yield') : T('Woda', 'Water')}</dt><dd>${recWater(r)}${r.extra ? `<small>${tr(r.extra)}</small>` : ''}</dd></div>
    <div><dt>${T('Temperatura', 'Temperature')}</dt><dd>${r.temp ? uTemp(r.temp) : tr(r.tempText)}</dd></div>${recTime(r) ? `<div><dt>${T('Czas', 'Time')}</dt><dd class="num">${T('ok.', 'about')} ${mmss(recTime(r))}</dd></div>` : ''}
    ${r.milk ? `<div class="wide"><dt>${T('Mleko', 'Milk')}</dt><dd>${uMilk(r.milk)}</dd></div>` : ''}${r.tea ? '' : `<div class="wide"><dt>${T('Mielenie', 'Grind')}</dt><dd class="gd">${tr(r.grind)}${grindBtn(r)}</dd></div>`}</dl>
    ${r.prep.length ? `<h2>${T('Przygotowanie', 'Preparation')}</h2>` : ''}<ul class="dots">${r.prep.map(p => `<li>${tr(p)}</li>`).join('')}</ul>
    <h2>${T('Etapy', 'Steps')}</h2><ol class="tl">${tl}</ol>
    ${r.tips.length ? `<h2>${r.own ? T('Notatki', 'Notes') : T('Wskazówki', 'Tips')}</h2>` : ''}<ul class="dots">${r.tips.map(p => `<li>${tr(p)}</li>`).join('')}</ul>`;
}

const recName = (id, saved) => { const o = ownRec(id), r = RECIPES.find(x => x.id === id); return o ? o.name : r ? tr(r.name) : saved || ''; };   // zwykły tekst, do escapowania
const draftCard = () => `<button class="card" data-a="cont" style="margin-top:14px"><div class="row"><div class="grow"><div class="ttl">${db.draft.edit ? T('Dokończ edycję', 'Finish editing') : T('Dokończ ocenę', 'Finish your rating')}</div><div class="sub">${hidden(db.draft) ? T('Ślepy cupping, nazwy zakryte', 'Blind cupping, names hidden') : esc((db.draft.kind === 'cupping' ? 'Cupping: ' : '') + db.draft.coffees.map(coffeeName).join(', '))}</div></div>${chev()}</div></button>`;

/* ---------- ranking ---------- */
let rk = {by:'overall', asc:false};
const sortOpts = () => { const o = (v, n) => `<option value="${v}" ${rk.by === v ? 'selected' : ''}>${n}</option>`; return o('overall', tr(ATTRS.overall)) + o('auto', tr(AUTO)) + `<optgroup label="${T('Oceny cząstkowe', 'Partial scores')}">${Object.keys(ATTRS).filter(a => a !== 'overall').map(a => o(a, tr(ATTRS[a]))).join('')}</optgroup><optgroup label="${T('Inne', 'Other')}">${o('price', T('Cena', 'Price'))}${o('date', T('Data picia', 'Date tasted'))}${o('roast', T('Data palenia', 'Roast date'))}</optgroup>`; };
const rkVal = e => rk.by === 'auto' ? autoAvg(e.scores)?.v ?? null : rk.by === 'price' ? (per100(e) ?? null) : rk.by === 'date' ? e.date : rk.by === 'roast' ? e.roastDate || null : e.scores[rk.by] ?? null;
function sorted(list = db.entries) {
  return [...list].sort((a, b) => { const x = rkVal(a), y = rkVal(b); if (x == null || y == null) return x == null && y == null ? 0 : x == null ? 1 : -1;   // brak danych zawsze na końcu
    const c = x < y ? -1 : x > y ? 1 : 0; return c ? (rk.asc ? c : -c) : (b.scores.overall || 0) - (a.scores.overall || 0) || newest(a, b); });
}
function rankList() {
  const all = rkMode === 'all' && NET.on(), l = all ? sorted(groups(rkSrc().filter(fltPass))) : sorted().filter(fltPass); if (!l.length) return `<div class="empty"><p>${T('Żadna kawa nie pasuje do filtrów.', 'No coffee matches the filters.')}</p></div>`;
  return l.map((e, i) => { const v = rkVal(e); let r;
    if (rk.by === 'price') r = v == null ? '–' : price100(e).replace(' / ', '<small>/ ') + '</small>';
    else if (rk.by === 'date' || rk.by === 'roast') r = `<small>${v ? fDate(v) : '–'}</small>`;
    else if (rk.by === 'overall') r = `<small>${fDate(e.date)}</small>`;
    else if (rk.by === 'auto') r = (v == null ? '–' : nf1(v)) + `<small>${T('średnia', 'average')}</small>`;
    else r = (v ?? '–') + `<small>${tr(ATTRS[rk.by])}</small>`;
    if (all && rk.by === 'overall') r = `<small>${plRat(e.l.length)}</small>`;
    else if (all && rk.by !== 'auto' && rk.by in ATTRS) r = fnum(v) + `<small>${tr(ATTRS[rk.by])}</small>`;
    return (all ? groupRow : entryRow)(e, `<div class="val num">${r}</div>`, i + 1); }).join('');
}

/* ---------- formularz oceny ---------- */
const newCoffee = () => ({id:uid(), scores:{}, notes:{}, desc:{}, ...(NET.on() ? {pub:true} : {})});
function newDraft(kind, pre = {}) {
  db.draft = {kind, sid:uid(), date:today(), method:kind === 'cupping' ? 'cupping' : 'v60', waterName:db.last.waterName || '', grinder:defGrinder() || db.last.grinder || '', grind:'', filter:opt().filter, filterName:opt().filterName, cap:ownCap(), ...pre, coffees:kind === 'cupping' ? [newCoffee(), newCoffee(), newCoffee()] : [newCoffee()]};
  save();
}
const LET = i => String.fromCharCode(65 + i);
const KEYMAP = {};
WHEEL.forEach(([k, pl, col, subs]) => { KEYMAP[k] = [pl, k, col]; subs.forEach(([s, sp, lv]) => { KEYMAP[s] = [sp, s, col]; lv.forEach(([l, lp]) => KEYMAP[l] = [lp, l, col]); }); });
const chip = k => { const m = KEYMAP[k]; return m ? `<span class="chip" style="--k:${m[2]}">${esc(tr(m))}</span>` : ''; };
/* podpowiedzi z ocen i z półki: najnowsze pierwsze, bez powtórek różniących się wielkością liter lub spacjami */
const uniq = k => {
  const m = new Map();
  [...[...db.entries, ...db.shelf].sort((x, y) => (y.ts || 0) - (x.ts || 0)), ...Object.values(net.cats)].forEach(e => { const v = String(e[k] || '').trim().replace(/\s+/g, ' '), q = v.toLowerCase(); if (v && !m.has(q)) m.set(q, v); });
  return [...m.values()].slice(0, 200);
};
function formView() {
  const d = db.draft, cup = d.kind === 'cupping';
  const inp = (k, n, o = {}) => `<label class="f"><span>${n}</span><input class="i" data-k="${k}" ${o.c != null ? `data-c="${o.c}"` : ''} type="${o.type || 'text'}" ${o.dec ? 'inputmode="decimal"' : ''} ${o.list ? `list="${o.list}"` : ''} ${o.max ? `max="${o.max}"` : ''} value="${esc(o.val ?? '')}" placeholder="${o.ph || ''}" autocomplete="off">${o.hint ? `<small data-hint="${o.hint}${o.c}">${o.hintv || ''}</small>` : ''}</label>`;
  const packU = db.set.dose === 'oz' ? 'oz' : 'g';
  const packV = g => g == null ? '' : packU === 'oz' ? +(g / 28.3495).toFixed(2) : g;
  const hid = hidden(d);
  const info = (c, i) => `<div class="fields">${bagSelect(c, i)}
    ${inp('name', T('Nazwa kawy', 'Coffee name'), {c:i, val:c.name, ph:T('jak na opakowaniu', 'as on the bag')})}${sugBox(c, i)}
    ${inp('roastery', T('Palarnia', 'Roastery'), {c:i, val:c.roastery, list:'dl-roastery'})}
    ${inp('origin', T('Pochodzenie', 'Origin'), {c:i, val:c.origin, list:'dl-origin', ph:T('np. Etiopia, Guji', 'e.g. Ethiopia, Guji')})}<button class="add lk" data-a="go" data-v="article" data-id="origin">${T('Pochodzenie a smak', 'Origin and taste')}</button>
    <div class="g2">${inp('process', T('Obróbka', 'Process'), {c:i, val:c.process, list:'dl-process', ph:T('np. Washed', 'e.g. Washed')})}${inp('variety', T('Rodzaj', 'Variety'), {c:i, val:c.variety, ph:T('np. Bourbon', 'e.g. Bourbon')})}</div><button class="add lk" data-a="go" data-v="article" data-id="processing">${T('Sposoby obróbki', 'Processing methods')}</button>
    <div class="g2">${inp('price', T('Cena', 'Price') + ` (${c.cur || db.set.cur})`, {c:i, dec:1, val:c.price})}${inp('pack', T('Za ile kawy', 'For how much') + ` (${packU})`, {c:i, dec:1, val:packV(c.pack), ph:packU === 'oz' ? '12' : '250'})}</div>${photoBox(c, i)}${c.bag || d.edit ? '' : pubBox(c, i)}</div>`;
  const roast = (c, i, n) => inp('roastDate', n, {c:i, type:'date', val:c.roastDate, max:today(), hint:'rd', hintv:roastHint(c)});
  const row = (a, c, i) => { const v = c.scores[a]; return `<div class="sr ${cup ? '' : 'one'}"><div class="hd">${cup ? `<span class="let">${LET(i)}</span><span class="nm" data-nm="${i}">${hid ? '' : esc(coffeeName(c))}</span>` : '<span class="nm"></span>'}<output data-out="${a}${i}">${v ? tr(SCALE[v]) : ''}</output></div><div class="scale" role="group" aria-label="${tr(ATTRS[a])}${cup ? ' ' + LET(i) : ''}" data-s="${a}" data-c="${i}">${[1,2,3,4,5,6,7,8,9].map(n => `<button data-a="score" data-v="${n}" class="${v === n ? 'on' : v > n ? 'u' : ''}" aria-pressed="${v === n}" aria-label="${n}, ${tr(SCALE[n])}">${n}</button>`).join('')}</div></div>`; };
  const notes = (g, c, i) => `<div class="nt">${g.wheel ? `<button class="add" data-a="wheel" data-g="${g.id}" data-c="${i}">${ic('plus')}${T('Nuty', 'Notes')}${cup ? ' ' + LET(i) : ''}</button><div class="chips" data-chips="${g.id}${i}">${(c.desc[g.id] || []).map(chip).join('')}</div>` : ''}<textarea class="i" style="margin-top:8px" rows="2" data-n="${g.id}" data-c="${i}" aria-label="${T('Notatki', 'Comments')}${cup ? ' ' + LET(i) : ''}: ${tr(g.name)}" placeholder="${T('Notatki', 'Comments')}${cup ? ' ' + LET(i) : ''}">${esc(c.notes[g.id])}</textarea></div>`;
  return head(d.edit ? T('Edycja oceny', 'Edit rating') : hid || d.blind ? T('Ślepy cupping', 'Blind cupping') : cup ? 'Cupping' : T('Ocena kawy', 'Rate a coffee'), T('Zapisuje się na bieżąco jako szkic', 'Saved as a draft as you go'), {seed:51}) + `<div class="wrap two form"><div>
  ${['roastery', 'origin'].map(k => `<datalist id="dl-${k}">${uniq(k).map(x => `<option value="${esc(x)}">`).join('')}</datalist>`).join('')}
  <datalist id="dl-process">${['Washed', 'Natural', 'Honey', 'Anaerobic', 'Carbonic maceration', 'Wet hulled'].map(x => `<option value="${x}">`).join('')}</datalist>
  <h2>${cup ? T('Kawy', 'Coffees') : T('Kawa', 'Coffee')}</h2>
  ${hid ? blindBox(d) : cup ? `<div class="stack">${d.coffees.map((c, i) => `<details class="card" data-det="${i}" ${i === openC ? 'open' : ''}><summary><span class="let">${LET(i)}</span><span class="grow ttl" style="flex:1;min-width:0" data-nm="${i}">${esc(coffeeName(c))}</span>${chev()}</summary><div class="in">${info(c, i)}${d.coffees.length > 1 && !d.blind ? `<button class="add" style="margin-top:12px" data-a="rmcoffee" data-c="${i}">${ic('x')}${T('Usuń tę kawę', 'Remove this coffee')}</button>` : ''}</div></details>`).join('')}</div>${d.coffees.length < 12 && !d.blind ? `<button class="add" style="margin-top:8px" data-a="addcoffee">${ic('plus')}${T('Dodaj kawę', 'Add coffee')}</button>` : ''}` : `<div class="card">${info(d.coffees[0], 0)}</div>`}
  <h2>${T('Parzenie', 'Brewing')}</h2><div class="card fields">
    <div class="${cup ? '' : 'g2 top2'}"><label class="f"><span>${T('Data picia', 'Date tasted')}</span><input class="i" type="date" data-k="date" value="${esc(d.date)}"></label>${cup ? '' : roast(d.coffees[0], 0, T('Data palenia', 'Roast date'))}</div>
    ${cup && !hid ? d.coffees.map((c, i) => roast(c, i, T('Data palenia', 'Roast date') + ' ' + LET(i))).join('') : ''}
    ${cup ? `<button class="btn sec" data-a="go" data-v="recipe" data-id="cupping">${T('Stoper cuppingu', 'Cupping timer')}</button>` : `<label class="f"><span>${T('Metoda parzenia', 'Brewing method')}</span><select class="i" data-k="method">${Object.keys(METHODS).filter(m => m !== 'cupping' && m !== 'tea').map(m => `<option value="${m}" ${d.method === m ? 'selected' : ''}>${tr(METHODS[m])}</option>`).join('')}</select>${d.recipe ? `<small data-rec>${esc(recName(d.recipe, d.recName))}</small>` : ''}</label>`}
    ${waterField(d)}
    ${gearFields(d)}</div></div>
  <div><h2>${T('Wrażenie jakości', 'Impression of quality')}</h2><p class="legend">${T('1 to ekstremalnie niska jakość, 5 średnia, 9 ekstremalnie wysoka.', '1 is extremely low quality, 5 average, 9 extremely high.')}</p>
  <div class="stack" style="margin-top:12px">${GROUPS.map(g => `<div class="card">${g.attrs.map(a => `<div class="attr ${g.id === 'body' ? 'q' : ''}">${tr(ATTRS[a])}${g.id === 'body' ? ` <small>(${T('oceniana jest jakość, a nie siła', 'rate quality, not intensity')})</small>` : ''}</div>${d.coffees.map((c, i) => row(a, c, i)).join('')}`).join('')}${g.id === 'overall' ? autoBox(d, cup) : ''}${d.coffees.map((c, i) => notes(g, c, i)).join('')}</div>`).join('')}</div>
  ${NET.open() ? `<label class="ck card" style="margin-top:12px"><input type="checkbox" data-priv="draft" ${d.priv ? 'checked' : ''}><span>${T('Tylko dla mnie', 'Only for me')}<small class="sub" style="display:block">${T('Nie pokazuj tej oceny znajomym.', 'Do not show this rating to friends.')}</small></span></label>` : ''}
  <p class="err" id="err" role="alert" style="margin-top:14px"></p>
  <div class="btns"><button class="btn sec" data-a="discard">${T('Odrzuć', 'Discard')}</button>${hid ? `<button class="btn" data-a="blreveal">${T('Odkryj nazwy', 'Reveal the names')}</button>` : `<button class="btn" data-a="saverate">${T('Zapisz ocenę', 'Save rating')}</button>`}</div></div></div>`;
}
const autoBox = (d, cup) => `<div class="auto"><div class="attr">${tr(AUTO)} <small>${T('średnia z siedmiu ocen powyżej', 'average of the seven scores above')}</small></div>${d.coffees.map((c, i) => `<div class="al">${cup ? `<span class="let">${LET(i)}</span><span class="nm" data-nm="${i}">${hidden(d) ? '' : esc(coffeeName(c))}</span>` : ''}<b class="num" data-auto="${i}">${autoText(c.scores)}</b></div>`).join('')}</div>`;
let openC = 0;
const roastHint = c => { if (!c.roastDate) return ''; const n = daysBetween(c.roastDate, db.draft.date || today()); return n < 0 ? T('Data palenia jest późniejsza niż data picia', 'Roast date is after the tasting date') : T(`${plDays(n)} od palenia`, `${plDays(n)} off roast`); };
function rerenderForm() { const y = scrollY; render(); scrollTo(0, y); }
function saveRating() {
  const d = db.draft, hasInfo = c => c.name || c.roastery || c.origin, touched = c => hasInfo(c) || c.photo || Object.keys(c.scores).length || Object.values(c.notes).some(Boolean) || Object.values(c.desc).some(a => a.length);
  if (hidden(d)) return blReveal();
  let list = d.kind === 'cupping' ? d.coffees.filter(touched) : d.coffees;
  if (d.blind) list = list.filter((c, i) => { const f = list.find((x, k) => k < i && (c.bag ? x.bag === c.bag : sameCoffee(x, c))); if (f) f.dup = c.scores.overall; c.blind = true; return !f; });
  const L = c => d.kind === 'cupping' ? ' ' + LET(d.coffees.indexOf(c)) : '';
  let m = '';
  if (!list.length) m = T('Opisz i oceń przynajmniej jedną kawę.', 'Describe and score at least one coffee.');
  const a = list.find(c => !hasInfo(c)), b = list.find(c => !c.scores.overall);
  if (a) m = T(`Kawa${L(a)}: wpisz nazwę, palarnię albo pochodzenie.`, `Coffee${L(a)}: add a name, roastery or origin.`);
  else if (b) m = T(`Kawa${L(b)}: zaznacz ocenę całościową.`, `Coffee${L(b)}: choose an overall score.`);
  if (m) { $('#err').textContent = m; $('#err').scrollIntoView({block:'center'}); return; }
  const old = db.entries, oldDraft = d;
  const rows = list.map(c => ({...c, priv:d.priv || undefined, sid:d.sid, kind:d.kind, date:d.date || today(), ts:d.ts || Date.now(), rest:c.roastDate && daysBetween(c.roastDate, d.date || today()) >= 0 ? daysBetween(c.roastDate, d.date || today()) : null, method:d.method, recipe:d.recipe || null, recName:d.recipe ? recName(d.recipe, d.recName) : null, filter:d.filter, filterName:d.filterName, cap:d.cap, drink:d.drink || (d.method === 'milk' ? 'cappuccino' : null), milkName:d.milkName, base:d.base, froth:d.froth, waterName:d.waterName, waterV:waterSnap(d.waterName) || d.waterV || null, grinder:d.grinder, grind:d.grind, cur:c.cur || db.set.cur}));
  db.entries = db.entries.filter(e => e.sid !== d.sid).concat(rows);
  if (d.kind === 'single' && d.recipe) grSave({g:d.grinder || '', r:baseId(d.recipe), b:rows[0].bag || ''}, d.grind || (db.grinds.find(x => x.g === (d.grinder || '') && x.r === baseId(d.recipe) && x.b === (rows[0].bag || '')) || {}).v, coffeeName(rows[0]));
  db.last = {...db.last, waterName:d.waterName, grinder:d.grinder}; db.draft = null;
  if (!save()) { db.entries = old; db.draft = oldDraft; $('#err').textContent = T('Nie udało się zapisać. Sprawdź wolne miejsce w telefonie.', 'Could not save. Check free space on your phone.'); return; }
  PH.gc(); toast(T('Zapisano', 'Saved'));
  stack = [{v:'home'}, {v:'ranking'}]; if (rows.length === 1) stack.push({v:'entry', id:rows[0].id}); render(); scrollTo(0, 0);
}
function editEntry(id) {
  const e = db.entries.find(x => x.id === id), all = db.entries.filter(x => x.sid === e.sid);
  const start = () => { db.draft = JSON.parse(JSON.stringify({kind:e.kind, sid:e.sid, edit:true, priv:e.priv, date:e.date, ts:e.ts, method:e.method, recipe:e.recipe, recName:e.recName, filter:e.filter, filterName:e.filterName, cap:e.cap, drink:e.drink, milkName:e.milkName, base:e.base, froth:e.froth, waterName:e.waterName, waterV:e.waterV, grinder:e.grinder, grind:e.grind,
    coffees:all.map(({id, name, roastery, origin, process, variety, roastDate, price, pack, cur, scores, notes, desc, photo, bag, blind, dup, cat, pub}) => ({id, name, roastery, origin, process, variety, roastDate, price, pack, cur, scores, notes, desc, photo, bag, blind, dup, cat, pub}))})); openC = -1; save(); go('form'); };
  guardDraft(start);
}
function guardDraft(fn) { db.draft && draftHasData() ? confirmBox(T('Masz niedokończoną ocenę', 'You have an unfinished rating'), T('Zaczynając nową, stracisz szkic.', 'Starting a new one discards the draft.'), T('Zacznij nową', 'Start new'), fn) : fn(); }
const draftHasData = () => db.draft.edit || db.draft.blind || db.draft.coffees.some(c => c.photo || Object.keys(c.scores).length || c.name || c.roastery || c.origin || Object.values(c.notes).some(Boolean) || Object.values(c.desc).some(a => a.length));

/* ---------- okna ---------- */
let layerDone = null, layerFrom = null;
function layer(h, done) { layerFrom = document.activeElement; $('#layer').innerHTML = `<div class="ov"><div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${h}</div></div>`; layerDone = done; document.body.style.overflow = 'hidden'; $('.sheet').focus({preventScroll:true}); }
function closeLayer() { $('#layer').innerHTML = ''; document.body.style.overflow = ''; const f = layerDone; layerDone = null; if (f) f(); if (layerFrom && layerFrom.isConnected) layerFrom.focus({preventScroll:true}); }
let onYes = null;
function confirmBox(t, p, yes, fn) { onYes = fn; layer(`<h2>${t}</h2><p>${p}</p><div class="btns"><button class="btn sec" data-a="close">${T('Anuluj', 'Cancel')}</button><button class="btn warn" data-a="yes">${yes}</button></div>`); }
function wheel(g, i) {
  const c = db.draft.coffees[i], on = c.desc[g] ||= [];
  const ch = (k, sg) => `<button class="chip ${on.includes(k) ? 'on' : ''} ${sg ? 'sg' : ''}" data-a="note" data-v="${k}" aria-pressed="${on.includes(k)}">${tr(KEYMAP[k])}</button>`;
  wheelCtx = [g, i];
  layer(`<h2>${T('Nuty', 'Notes')}: ${tr(GROUPS.find(x => x.id === g).name)}${db.draft.kind === 'cupping' ? ' ' + LET(i) : ''}</h2><p class="sub">${T('Koło smaków z arkusza. Pogrubione są ogólne grupy.', 'The flavour wheel from the sheet. Bold ones are general groups.')}</p>${WHEEL.map(([k, , col, subs]) => `<div class="wg" style="--k:${col}"><h3>${tr(KEYMAP[k])}</h3><div class="chips">${subs.map(([s, , lv]) => ch(s, lv.length) + lv.map(l => ch(l[0])).join('')).join('')}</div></div>`).join('')}<div class="sticky"><button class="btn" data-a="close">${T('Gotowe', 'Done')}</button></div>`,
    () => { const el = $(`[data-chips="${g}${i}"]`); if (el) el.innerHTML = c.desc[g].map(chip).join(''); });
}
let wheelCtx = null, tt;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2400); }

/* ---------- parzenie: czas liczony z zegara, więc nie gubi się po wygaszeniu ekranu ---------- */
let brew = null, timer = null;
function startBrew(id) { brew = {r:scaled(rec(id)), i:-1, t0:0, st:0, pausedAt:0, done:false, tickS:-1, dur:[]}; go('brew'); awake(true); }
function endBrew() { SND.hush(); clearInterval(timer); timer = null; brew = null; awake(false); }
const awake = on => { try { if (native) native.keepAwake(on); else if (on && navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (brew) brew.lock = l; else l.release(); }).catch(() => {}); } catch (e) {} };
function beep(kind) {
  SND.hush();
  if (db.set.vibe && kind !== 'tick') try { native ? native.vibrate(kind === 'end' ? 400 : 160) : navigator.vibrate && navigator.vibrate(160); } catch (e) {}
  if (db.set.sound === 'off') return;
  try {
    if (kind !== 'end') { SND.play('ziarno', kind === 'tick' ? .3 : 1); if (kind === 'step' && brew && brew.i >= 0 && !brew.done && isWater(brew.r, brew.i)) SND.pour(brew.r.s[brew.i]); return; }
    const ac = SND.ctx(); [[523, 0, .2, .25], [659, .18, .2, .25], [784, .36, .4, .25]].forEach(([f, at, len, vol]) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.frequency.value = f; o.connect(g).connect(ac.destination); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + len); o.start(t); o.stop(t + len + .02); }); } catch (e) {}
}
const clockNow = () => brew.pausedAt || Date.now();
function begin() { const n = Date.now(); Object.assign(brew, {i:0, t0:n, st:n, pausedAt:0, dur:[]}); beep('step'); clearInterval(timer); timer = setInterval(tick, 200); render(); scrollTo(0, 0); }
function step(d) {
  if (brew.done) return; const n = clockNow(); if (d > 0) brew.dur[brew.i] = (n - brew.st) / 1000;
  if (d > 0 && brew.i >= brew.r.s.length - 1) return finish();
  brew.i = Math.max(0, brew.i + d); brew.st = n; brew.tickS = -1; beep('step'); render();
}
function finish() { brew.total = (clockNow() - brew.t0) / 1000; brew.done = true; useBag(); logBrew(); clearInterval(timer); timer = null; awake(false); beep('end'); render(); scrollTo(0, 0); }
function togglePause() { const n = Date.now(); if (brew.pausedAt) { const p = n - brew.pausedAt; brew.t0 += p; brew.st += p; brew.pausedAt = 0; } else { brew.pausedAt = n; SND.hush(); } render(); }
function tick() {
  if (!brew || brew.i < 0 || brew.done || cur().v !== 'brew') return;
  const n = clockNow(); let s = brew.r.s[brew.i], moved = false;
  while (s.sec && n - brew.st >= s.sec * 1000) { brew.st += s.sec * 1000; brew.dur[brew.i] = s.sec; if (brew.i >= brew.r.s.length - 1) { return finish(); } brew.i++; s = brew.r.s[brew.i]; moved = true; brew.tickS = -1; }
  if (moved) { beep('step'); return render(); }
  const el = (n - brew.st) / 1000, left = s.sec ? s.sec - el : null;
  $('#clock').textContent = mmss((n - brew.t0) / 1000);
  $('#left').textContent = left != null ? T('jeszcze ', '') + mmss(Math.ceil(left)) + T('', ' left') : s.goal ? mmss(el) + ' · ' + goalText(s) : '';
  if (left != null && s.sec >= 10 && left <= 3 && left > 0 && Math.ceil(left) !== brew.tickS && !brew.pausedAt) { brew.tickS = Math.ceil(left); beep('tick'); }
  setProg(s.sec ? el / s.sec : s.goal ? el / goalEnd(s) : s.drain ? el / s.drain : .7);
}
function stepHint(r, i) {
  const s = r.s[i]; if (s.hint) return tr(s.hint); if (!s.drain) return '';
  const t = r.s.slice(0, i + 1).map(stepTime); return t.every(Boolean) ? T('Zwykle kończy się ok. ', 'Usually done at about ') + mmss(t.reduce((a, b) => a + b, 0)) + T(' na stoperze', ' on the timer') : '';
}
/* rysunek etapu: ruchome części przesuwają się razem z czasem */
function setProg(p) { p = Math.min(1, Math.max(0, p)); document.querySelectorAll('.scn .lv').forEach(l => { const a = +l.dataset.a, b = +l.dataset.b; l.style.transform = `translateY(${(a + (b - a) * p).toFixed(1)}px)`; }); }
const prepBody = r => `<p class="sub num">${recMeta(r)}</p>${r.tea ? '' : `<p class="sub gd">${T('Mielenie', 'Grind')}: ${tr(r.grind).toLowerCase()}${grindBtn(r)}</p>`}<ul class="prep" style="margin-top:6px">${r.prep.map(p => `<li><label><input type="checkbox"><span>${tr(p)}</span></label></li>`).join('')}</ul><p class="next" style="margin-top:14px">${T('Pierwszy etap', 'First step')}: ${tr(r.s[0].x)}</p>`;
function brewView() {
  const r = brew.r, s = r.s[brew.i], nx = r.s[brew.i + 1];
  const bar = `<div class="bar"><button class="ib" data-a="back" aria-label="${T('Zamknij', 'Close')}">${ic('x')}</button><b>${r.tea ? '' : tr(METHODS[r.m]) + ', '}${tr(r.name)}</b><span class="ib"></span></div>`;
  if (brew.i < 0) return `<div class="brew">${bar}<div style="flex:1"><h1 style="font-size:25px;margin:14px 0 14px">${T('Przygotowanie', 'Preparation')}</h1>${lastHint(rec(r.id))}${doseBox(rec(r.id))}${optBox(rec(r.id))}<div id="scaled" style="margin-top:14px">${prepBody(r)}</div></div><button class="btn" style="position:sticky;bottom:calc(16px + var(--bb));flex:none" data-a="begin">${T('Włącz stoper', 'Start the timer')}</button></div>`;
  if (brew.done) return `<div class="brew done">${bar}<div style="text-align:center"><div class="glass">${scenePic(r, 0, true)}</div><h1 style="font-size:28px;margin-top:10px">${T('Smacznego!', 'Enjoy!')}</h1><p class="sub num">${T('Całkowity czas', 'Total time')}: ${mmss(brew.total)}</p></div><div class="stack" style="margin:16px 0 18px">${usedBox()}${brew.log ? tasteBox(brew.log) : ''}</div><div class="stack" style="margin-top:auto">${r.m === 'cupping' || r.tea ? '' : `<button class="btn" data-a="ratebrew">${T('Oceń tę kawę', 'Rate this coffee')}</button>`}<button class="btn sec" data-a="donebrew">${T('Zakończ', 'Finish')}</button>${brew.log && !r.tea ? `<button class="add" style="align-self:center;display:flex;margin:4px auto 0" data-a="nocount">${T('To była tylko próba, nie licz', 'Just a test, do not count it')}</button>` : ''}</div></div>`;
  return `<div class="brew">${bar}<div class="prog" role="img" aria-label="${T('Etap', 'Step')} ${brew.i + 1} / ${r.s.length}">${r.s.map((x, i) => `<i class="${i < brew.i ? 'd' : i === brew.i ? 'c' : ''}"></i>`).join('')}</div><div class="clock ${brew.pausedAt ? 'paused' : ''}" id="clock">0:00</div><div class="glass">${scenePic(r, brew.i)}</div><div class="now"><h2 aria-live="assertive" class="${tr(s.x).length > 80 ? 'long' : ''}">${tr(s.x)}</h2><div class="left" id="left"></div>${stepHint(brew.r, brew.i) ? `<p class="hint">${stepHint(brew.r, brew.i)}</p>` : ''}</div><p class="next">${nx ? T('Potem: ', 'Next: ') + tr(nx.x) : T('To ostatni etap', 'This is the last step')}</p>
  <div class="ctl"><button class="ib" data-a="step" data-v="-1" ${brew.i ? '' : 'disabled'} aria-label="${T('Poprzedni etap', 'Previous step')}">${ic('prev')}</button><button class="ib" data-a="pause" aria-label="${brew.pausedAt ? T('Wznów', 'Resume') : T('Pauza', 'Pause')}">${ic(brew.pausedAt ? 'play' : 'pause')}</button><button class="btn" data-a="step" data-v="1">${nx ? T('Następny etap', 'Next step') : T('Gotowe', 'Done')}</button></div></div>`;
}

/* ---------- kopia zapasowa ---------- */
function exportData() {
  const json = JSON.stringify({app:'kawapol', v:1, saved:new Date().toISOString(), entries:db.entries, set:db.set, last:db.last, doses:db.doses, waters:db.waters, wc:db.wc, gear:db.gear, opt:db.opt, recipes:db.recipes, shelf:db.shelf, mixes:db.mixes, grinds:db.grinds, log:db.log, since:db.since, ...(native ? {} : {photos:Object.fromEntries([...PH.used()].filter(k => PH.mem[k]).map(k => [k, PH.mem[k].split(',')[1]]))})}), name = `kawapol-${nowLocal().slice(0, 10)}.json`;
  if (native) return native.exportFile(name, json, JSON.stringify([...PH.used()]));
  const file = new File([json], name, {type:'application/json'});
  if (isIOS() && navigator.canShare && navigator.canShare({files:[file]})) return navigator.share({files:[file]}).catch(() => {});
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], {type:'application/json'})); a.download = name; a.click();
}
window.kawapolExported = ok => toast(ok ? T('Kopia zapisana', 'Backup saved') : T('Nie udało się zapisać kopii', 'Could not save the backup'));
async function importData(file) {
  try {
    const d = JSON.parse(await file.text()); if (d.app !== 'kawapol' || !Array.isArray(d.entries)) throw 0;
    const ok = d.entries.filter(e => e && typeof e.id === 'string' && typeof e.sid === 'string' && typeof e.date === 'string' && e.date && !isNaN(parseD(e.date)) && e.scores && typeof e.scores === 'object')
      .map(e => migrate({...e, id:e.id.replace(/\W/g, ''), bag:typeof e.bag === 'string' ? e.bag.replace(/\W/g, '') : undefined, blind:e.blind ? true : undefined, dup:Number.isInteger(e.dup) ? e.dup : undefined, waterV:e.waterV && typeof e.waterV === 'object' ? {mg:num0(e.waterV.mg), ca:num0(e.waterV.ca), kh:num0(e.waterV.kh)} : null, photo:typeof e.photo === 'string' && d.photos && d.photos[e.photo] ? e.photo.replace(/\W/g, '') : undefined, notes:e.notes || {}, desc:e.desc || {}, method:METHODS[e.method] ? e.method : 'other', scores:Object.fromEntries(Object.entries(e.scores).filter(([k, v]) => ATTRS[k] && Number.isInteger(v) && v > 0 && v < 10)), cur:String(e.cur || 'zł').replace(/[<>&"']/g, '').slice(0, 4), price:typeof e.price === 'number' ? e.price : null, pack:typeof e.pack === 'number' ? e.pack : null}));
    const ids = new Set(db.entries.map(e => e.id)), add = ok.filter(e => !ids.has(e.id));
    const S = (x, n = 120) => String(x ?? '').slice(0, n), haveB = new Set(db.shelf.map(b => b.id)), bags = (Array.isArray(d.shelf) ? d.shelf : []).filter(b => b && typeof b.id === 'string' && !haveB.has(b.id.replace(/\W/g, '')))
      .map(b => ({id:b.id.replace(/\W/g, ''), st:['open', 'sealed', 'done'].includes(b.st) ? b.st : 'open', name:S(b.name), roastery:S(b.roastery), origin:S(b.origin), process:S(b.process), variety:S(b.variety), roastDate:/^\d{4}-\d\d-\d\d$/.test(b.roastDate) ? b.roastDate : '', price:num0(b.price), pack:num0(b.pack), left:num0(b.left), cur:S(b.cur || 'zł').replace(/[<>&"']/g, '').slice(0, 4), again:!!b.again, ts:num0(b.ts) || 0, cat:/^\w{1,40}$/.test(b.cat || '') ? b.cat : undefined, photo:typeof b.photo === 'string' && d.photos && d.photos[b.photo] ? b.photo.replace(/\W/g, '') : undefined}));
    db.shelf = db.shelf.concat(bags);
    if (Array.isArray(d.mixes)) { const h = new Set(db.mixes.map(m => m.name)); d.mixes.filter(m => m && m.name && !h.has(m.name)).forEach(m => db.mixes.push({id:'m' + uid(), name:S(m.name, 60), mg:num0(m.mg), ca:num0(m.ca), kh:num0(m.kh)})); }
    if (Array.isArray(d.grinds)) d.grinds.filter(g => g && g.v && !db.grinds.some(x => x.g === g.g && x.r === g.r && x.b === g.b)).slice(0, 300).forEach(g => db.grinds.push({g:S(g.g, 60), r:S(g.r, 40), b:S(g.b, 40), v:S(g.v, 40), n:S(g.n), ts:num0(g.ts) || 0}));
    if (Array.isArray(d.log)) { const h = new Set(db.log.map(l => l.id)); d.log.filter(l => l && typeof l.id === 'string' && !h.has(l.id.replace(/\W/g, '')) && /^\d{4}-\d\d-\d\d$/.test(l.date)).slice(0, 20000).forEach(l => db.log.push(cleanLog(l))); if (/^\d{4}-\d\d-\d\d$/.test(d.since || '') && d.since < db.since) db.since = d.since; }
    for (const e of [...add, ...bags]) if (e.photo) for (const k of [e.photo, e.photo + '_t']) { const b = d.photos[k]; if (typeof b === 'string' && /^[A-Za-z0-9+/=]+$/.test(b)) PH.put(k, b); }
    db.entries = db.entries.concat(add);
    if (Array.isArray(d.recipes)) { const have = new Set(db.recipes.map(r => r.id)), n = x => typeof x === 'number' && x > 0 ? x : null, st = x => String(x ?? '').slice(0, 2000);
      d.recipes.filter(r => r && typeof r.id === 'string' && !have.has(r.id) && METHODS[r.m] && n(r.c) && n(r.w) && Array.isArray(r.s)).forEach(r => db.recipes.push({id:r.id.replace(/\W/g, ''), m:r.m, drink:DRINKS[r.drink] ? r.drink : null, out:!!r.out, name:st(r.name), c:r.c, w:r.w, milk:n(r.milk), temp:n(r.temp), gl:[0, 1, 2, 3, 4].includes(r.gl) ? r.gl : null, grind:st(r.grind), prep:st(r.prep), notes:st(r.notes), s:r.s.map(x => ({x:st(x && x.x), to:n(x && x.to), sec:n(x && x.sec), auto:!!(x && x.auto), ly:['e', 'mf', 'all'].includes(x && x.ly) ? x.ly : undefined, sc:x && SCENES[r.m] && Object.hasOwn(SCENES[r.m], x.sc) ? x.sc : undefined}))})); }
    if (d.gear && !anyGear() && !grinders().length) db.gear = {own:Object.fromEntries([...GEAR, 'prismo', 'frother', 'chasen', 'sitko'].map(k => [k, !!(d.gear.own || {})[k]])), grinders:(Array.isArray(d.gear.grinders) ? d.gear.grinders : []).map(g => ({id:uid(), name:String(g && g.name || '').slice(0, 60)})), def:null, steam:!!d.gear.steam, flow:!!d.gear.flow};
    if (Array.isArray(d.waters)) { const have = new Set(waters().map(w => w.id)); d.waters.filter(w => w && typeof w.id === 'string' && !have.has(w.id)).forEach(w => db.waters.push({id:w.id.replace(/\W/g, ''), name:String(w.name || '').slice(0, 60), mg:num0(w.mg), ca:num0(w.ca), kh:num0(w.kh)})); }
    if (d.set && typeof d.set === 'object') { fixSet(d.set); const OK = {lang:['pl', 'en'], dose:['g', 'oz'], water:['g', 'ml', 'floz'], temp:['C', 'F'], cur:['zł', '€', '$', '£'], sound:['all', 'tap', 'off'], vibe:[true, false]}; for (const k in OK) if (OK[k].includes(d.set[k])) db.set[k] = d.set[k]; }
    const ok2 = save(); render(); if (NET.on()) NET.touch();
    toast(ok2 ? T(`Dodano: ${plRat(add.length)}, kawy na półkę: ${bags.length}`, `Added: ${plRat(add.length)}, shelf coffees: ${bags.length}`) : T('Nie udało się zapisać', 'Could not save'));
  } catch (e) { toast(T('To nie jest kopia z KAWAPOL', 'This is not a KAWAPOL backup')); }
}

/* ---------- kalkulator wody ----------
   Mg i Ca w mg/l jonu, zasadowość (KH) w mg/l jako CaCO3. Bilans liczony na całą objętość, razem z roztworami. */
const SALTS = {
  mg:{ epsom:[['Siarczan magnezu siedmiowodny (sól Epsom)','Magnesium sulphate heptahydrate (Epsom salt)'], .09861], mgso4:[['Siarczan magnezu bezwodny','Magnesium sulphate, anhydrous'], .20192], mgcl2:[['Chlorek magnezu sześciowodny','Magnesium chloride hexahydrate'], .11955] },
  ca:{ cacl2h2:[['Chlorek wapnia dwuwodny','Calcium chloride dihydrate'], .27262], cacl2:[['Chlorek wapnia bezwodny','Calcium chloride, anhydrous'], .36113], cacl2h6:[['Chlorek wapnia sześciowodny','Calcium chloride hexahydrate'], .18294] },
  kh:{ nahco3:[['Soda oczyszczona','Baking soda (sodium bicarbonate)'], .59567], khco3:[['Wodorowęglan potasu','Potassium bicarbonate'], .49985] }
};
const ION = {mg:['Magnez','Magnesium'], ca:['Wapń','Calcium'], kh:['Zasadowość','Alkalinity']};
const CAH = 2.4973, MGH = 4.1180;                                   // przeliczenie jonu na twardość jako CaCO3
const KHU = {caco3:[1, ['mg CaCO₃/l','mg CaCO₃/l']], dkh:[17.848, ['°dKH (wynik testu kropelkowego KH)','°dKH (KH drop test result)']], hco3:[.82022, ['mg HCO₃⁻/l','mg HCO₃⁻/l']]};
const NORMS = {
  own:{n:['Własne wartości','My own values']},
  sca:{n:['SCA, nowsza','SCA, newer'], cah:112.5, kh:40, r:{cah:[50, 175], kh:[40, 70]}, d:['Twardość wapniowa 50–175, zasadowość 40–70 (cel 40), pH 6–8. Norma nie podaje celu dla twardości, więc liczę na środek zakresu.','Calcium hardness 50–175, alkalinity 40–70 (target 40), pH 6–8. There is no hardness target, so the middle of the range is used.']},
  scaa:{n:['SCAA 2009','SCAA 2009'], cah:68, kh:40, r:{cah:[17, 85], kh:[36, 44]}, d:['Twardość wapniowa 68 (17–85), zasadowość ok. 40, pH 6,5–7,5, TDS 150 (75–250).','Calcium hardness 68 (17–85), alkalinity about 40, pH 6.5–7.5, TDS 150 (75–250).']}
};
[['mel','Melbourne',23.7,11.5],['bud','WOC Budapest',51.2,40.1],['scabh','SCA',68.6,40.1],['bh','Barista Hustle',80.7,40.1],['rao','Rao',75.7,50.1],['hen','Hendon',99.9,30.8],['ph','Pretty Hard',126.1,35.1],['af','Hard dot AF',176.8,45.2]]
  .forEach(([id, n, gh, kh]) => NORMS[id] = {n:[n, n], bh:1, gh, kh});
const num0 = x => typeof x === 'number' && isFinite(x) && x >= 0 ? x : null;
function waters() { return db.waters ||= [{id:'filtr', name:T('Kran po filtrze', 'Filtered tap'), mg:24, ca:35, kh:190}, {id:'kran', name:T('Kran', 'Tap'), mg:24, ca:145, kh:409}]; }
const wc = () => db.wc ||= {l:5, tap:true, dist:true, water:'filtr', khu:'caco3', norm:'own', split:'mg', t:{mg:12, ca:45, kh:50}, mg:{s:'epsom', m:'sol', g:2.45}, ca:{s:'cacl2h2', m:'sol', g:3.36}, kh:{s:'', m:'sol', g:1.68}};
const curWater = () => waters().find(w => w.id === wc().water) || waters()[0] || null;
function wcSet(path, v) { const p = path.split('.'); let o = wc(); while (p.length > 1) o = o[p.shift()]; o[p[0]] = v; }

/* c – ustawienia, w – parametry wody bazowej; zwraca ilości i to, co naprawdę wyjdzie */
function calcWater(c, w) {
  const V = c.l * 1000, N = NORMS[c.norm], W = c.tap ? w : {mg:0, ca:0, kh:0}, has = {}, k = {};
  for (const x of ['mg', 'ca', 'kh']) { has[x] = !!c[x].s && (c[x].m === 'dry' || c[x].g > 0); k[x] = c[x].s ? SALTS[x][c[x].s][1] : 0; }
  const t = c.norm === 'own' ? {mg:c.t.mg, ca:c.t.ca, kh:c.t.kh} : N.bh ? {gh:N.gh, kh:N.kh} : {ca:N.cah / CAH, kh:N.kh};
  const hard = (ca, mg) => ca * CAH + mg * MGH;
  let f = 1;
  if (c.tap && c.dist) {
    const lim = (goal, have) => goal == null || have <= 0 ? 1 : goal / have;
    f = Math.min(1, lim(t.kh, W.kh));
    if (has.kh || W.kh <= 0) f = Math.min(f, lim(t.ca, W.ca), lim(t.mg, W.mg), lim(t.gh, hard(W.ca, W.mg)));   // KH można uzupełnić, więc wolno rozcieńczyć mocniej
  }
  let T0 = 0, vol = 0, add = {};
  for (let i = 0; i < 60; i++) {
    T0 = c.tap ? (c.dist ? Math.min(f * V, V - vol) : V - vol) : 0;
    if (T0 < 0 || vol > V) return {bad:'weak'};
    const q = {kh:t.kh * V / 1000 - W.kh * T0 / 1000, mg:0, ca:0};
    if (t.gh != null) { const g = Math.max(0, t.gh * V / 1000 - hard(W.ca, W.mg) * T0 / 1000), s = c.split === 'mg' ? 1 : c.split === 'ca' ? 0 : .5; q.mg = g * s / MGH; q.ca = g * (1 - s) / CAH; }
    else { q.ca = t.ca * V / 1000 - W.ca * T0 / 1000; if (t.mg != null) q.mg = t.mg * V / 1000 - W.mg * T0 / 1000; }
    vol = 0; add = {};
    for (const x of ['mg', 'ca', 'kh']) if (has[x] && q[x] > 1e-6) { const g = q[x] / k[x] / 1000, ml = c[x].m === 'dry' ? 0 : g / c[x].g * 1000; add[x] = {ion:q[x], g, ml}; vol += ml; }
  }
  const D = c.dist ? Math.max(0, V - T0 - vol) : 0, got = {};
  if (!c.tap && !c.dist || vol > V) return {bad:'weak'};
  for (const x of ['mg', 'ca', 'kh']) got[x] = (W[x] * T0 / 1000 + (add[x] ? add[x].ion : 0)) / (V / 1000);
  got.gh = hard(got.ca, got.mg); got.cah = got.ca * CAH;
  got.na = c.kh.s === 'nahco3' && add.kh ? add.kh.g * 1000 * .27366 / (V / 1000) : 0;
  return {tap:T0, dist:D, add, got, t, has};
}
const ml = x => db.set.water === 'floz' ? nf(x / 29.5735, x < 300 ? 2 : 1) + ' fl oz' : nf(x, x < 20 ? 1 : 0) + ' ml';
const WCOL = {tap:'#7fa3ad', dist:'#c9dde0', mg:'#c08648', ca:'#6b412b', kh:'#a23b2a'};
function waterResult() {
  const c = wc(), w = curWater(), msg = h => `<p class="note" style="margin:0">${h}</p>`;
  if (!c.tap && !c.dist) return msg(T('Włącz wodę bazową albo destylowaną.', 'Turn on base water or distilled water.'));
  if (c.tap && (!w || [w.mg, w.ca, w.kh].some(x => x == null))) return msg(T('Uzupełnij magnez, wapń i zasadowość swojej wody. Jeśli czegoś w niej nie ma, wpisz 0.', 'Fill in magnesium, calcium and alkalinity of your water. If there is none, enter 0.'));
  if (!c.l) return msg(T('Wpisz, ile litrów wody chcesz zrobić.', 'Enter how many litres you want to make.'));
  if (c.norm === 'own' && ['mg', 'ca', 'kh'].some(x => c.t[x] == null)) return msg(T('Uzupełnij wartości docelowe.', 'Fill in the target values.'));
  const r = calcWater(c, w);
  if (r.bad) return msg(T('Roztwory są za słabe: potrzeba ich więcej niż całej wody. Zrób mocniejsze albo wsyp sól prosto do wody.', 'The solutions are too weak: you would need more of them than the whole batch. Make them stronger or add the salt directly.'));
  const saltN = x => tr(SALTS[x][c[x].s][0]), parts = [];
  if (r.dist > .05) parts.push(['dist', T('Woda destylowana', 'Distilled water'), r.dist]);
  if (r.tap > .05) parts.push(['tap', esc(w.name || T('Woda bazowa', 'Base water')), r.tap]);
  for (const x of ['mg', 'ca', 'kh']) if (r.add[x]) parts.push([x, (r.add[x].ml ? T('Roztwór: ', 'Solution: ') : '') + saltN(x), r.add[x].ml, r.add[x].g]);
  const gT = g => g < 1 ? nf(g, 3) : nf(g, 2), t = r.t, g = r.got, W = [];
  const rows = t.gh != null ? [[T('Twardość ogólna (GH)', 'Total hardness (GH)'), t.gh, g.gh, 'gh']] : [[tr(ION.mg), t.mg, g.mg, 'mg'], [tr(ION.ca), t.ca, g.ca, 'ca']];
  rows.push([tr(ION.kh), t.kh, g.kh, 'kh']);
  const off = (a, b) => a != null && Math.abs(a - b) > Math.max(.6, a * .03);
  for (const [n, a, b, x] of rows) if (off(a, b)) {
    if (b > a) W.push(!c.dist ? T(`${n}: za dużo. Włącz wodę destylowaną, żeby rozcieńczyć.`, `${n}: too high. Turn on distilled water to dilute.`) : T(`${n}: za dużo, bo rozcieńczenie jest ustawione pod zasadowość. Dodaj sodę lub wodorowęglan potasu, wtedy można rozcieńczyć mocniej.`, `${n}: too high, because dilution is set by alkalinity. Add baking soda or potassium bicarbonate, then it can be diluted further.`));
    else if (x === 'kh') W.push(T(`${n}: za mało. Dodaj sodę lub wodorowęglan potasu.`, `${n}: too low. Add baking soda or potassium bicarbonate.`));
    else W.push(x === 'gh' ? T(`${n}: za mało. Wybierz sól magnezu lub wapnia zgodną z ustawieniem „Twardość z”.`, `${n}: too low. Choose a magnesium or calcium salt that matches “Hardness from”.`) : T(`${n}: za mało. Wybierz sól, która go uzupełni.`, `${n}: too low. Choose a salt that adds it.`));
  }
  if (['mg', 'ca', 'kh'].some(x => r.add[x] && !r.add[x].ml && r.add[x].g < .5)) W.push(T('Tak małej ilości soli zwykła waga kuchenna nie odmierzy dokładnie. Zrób roztwór albo większą porcję wody.', 'A normal kitchen scale cannot weigh this little salt accurately. Use a solution or make a bigger batch.'));
  const cmp = k => { const R = NORMS[k].r, o = []; const q = (n, v, z) => { if (v < z[0] - .5 || v > z[1] + .5) o.push(`${n} ${nf(v)}, ${T('zakres', 'range')} ${z[0]}–${z[1]}`); }; q(T('twardość wapniowa', 'calcium hardness'), g.cah, R.cah); q(T('zasadowość', 'alkalinity'), g.kh, R.kh); return `<dt>${tr(NORMS[k].n)}</dt><dd>${o.length ? o.join('; ') : T('mieści się', 'within range')}</dd>`; };
  return `<div class="mix" aria-hidden="true">${parts.filter(p => p[2]).map(p => `<i style="flex:${p[2].toFixed(1)};background:${WCOL[p[0]]}"></i>`).join('')}</div>
  <ul class="ml">${parts.map(p => `<li><i style="background:${WCOL[p[0]]}"></i><span>${p[1]}</span><b class="num">${p[2] ? ml(p[2]) : gT(p[3]) + ' g'}</b></li>`).join('')}</ul>
  ${W.length ? `<ul class="warns">${W.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
  <h3 style="font-size:17px;margin:20px 0 2px">${T('Co wyjdzie na litr', 'Result per litre')}</h3>
  <table class="res"><tr><th></th><th>${T('Cel', 'Target')}</th><th>${T('Wynik', 'Result')}</th></tr>${rows.map(([n, a, b]) => `<tr><td>${n}</td><td class="num">${a == null ? T('dowolny', 'any') : nf(a, 1)}</td><td class="num"><b class="${off(a, b) ? 'no' : ''}">${nf(b, 1)}</b></td></tr>`).join('')}
  ${t.gh != null ? `<tr><td>${tr(ION.mg)}</td><td></td><td class="num">${nf(g.mg, 1)}</td></tr><tr><td>${tr(ION.ca)}</td><td></td><td class="num">${nf(g.ca, 1)}</td></tr>` : `<tr><td>${T('Twardość ogólna (GH)', 'Total hardness (GH)')}</td><td></td><td class="num">${nf(g.gh)}</td></tr>`}
  <tr><td>${T('Twardość wapniowa', 'Calcium hardness')}</td><td></td><td class="num">${nf(g.cah)}</td></tr>${g.na > .5 ? `<tr><td>${T('Sód z sody', 'Sodium from baking soda')}</td><td></td><td class="num">${nf(g.na, 1)}</td></tr>` : ''}</table>
  <p class="hint">${T('Magnez, wapń i sód w mg/l. Twardość i zasadowość w mg/l jako CaCO₃.', 'Magnesium, calcium and sodium in mg/l. Hardness and alkalinity in mg/l as CaCO₃.')}</p>
  <h3 style="font-size:17px;margin:18px 0 8px">${T('Porównanie z normami', 'Compared with the standards')}</h3><dl class="kv">${cmp('sca')}${cmp('scaa')}</dl>`;
}
function saltHint(x) {
  const c = wc()[x]; if (!c.s || c.m === 'dry') return '';
  if (!c.g) return T('Wpisz, ile gramów soli jest w litrze roztworu.', 'Enter how many grams of salt are in a litre of solution.');
  const mg = nf(c.g * SALTS[x][c.s][1] * 1000);
  return (x === 'kh' ? T(`Roztwór ma zasadowość ok. ${mg} mg/l jako CaCO₃.`, `The solution has an alkalinity of about ${mg} mg/l as CaCO₃.`) : T(`W litrze roztworu jest ok. ${mg} mg ${x === 'mg' ? 'magnezu' : 'wapnia'}.`, `A litre of solution has about ${mg} mg of ${x === 'mg' ? 'magnesium' : 'calcium'}.`)) + ' ' + T(`Na butelkę 500 ml wsyp ${nf(c.g / 2, 2)} g.`, `For a 500 ml bottle use ${nf(c.g / 2, 2)} g.`);
}
function waterView() {
  const c = wc(), w = curWater(), v = x => x == null ? '' : nf(x, 2).replace(/\s/g, '');
  const inp = (p, n, val, o = {}) => `<label class="f"><span>${n}</span><input class="i num" data-wi="${p}" ${o.text ? '' : 'inputmode="decimal"'} value="${esc(val)}" placeholder="${o.ph || ''}" autocomplete="off"></label>`;
  const seg = (k, val, o) => `<div class="seg">${o.map(([x, n]) => `<button data-a="wset" data-k="${k}" data-v="${x}" aria-pressed="${String(val) === String(x)}">${n}</button>`).join('')}</div>`;
  const on = [[true, T('Tak', 'Yes')], [false, T('Nie', 'No')]], N = NORMS[c.norm], ku = KHU[c.khu];
  const salt = x => `<div class="card fields"><label class="f"><span>${tr(ION[x])}</span><select class="i" data-ws="${x}.s"><option value="">${T('Nie dodaję', 'Not adding any')}</option>${Object.entries(SALTS[x]).map(([k, s]) => `<option value="${k}" ${c[x].s === k ? 'selected' : ''}>${tr(s[0])}</option>`).join('')}</select></label>${c[x].s ? `${seg(x + '.m', c[x].m, [['sol', T('Roztwór', 'Solution')], ['dry', T('Prosto do wody', 'Straight in')]])}${c[x].m === 'sol' ? inp(x + '.g', T('Gramy soli na litr roztworu', 'Grams of salt per litre of solution'), v(c[x].g)) : ''}<p class="hint" data-sh="${x}">${saltHint(x)}</p>` : ''}</div>`;
  const opt = k => `<option value="${k}" ${c.norm === k ? 'selected' : ''}>${tr(NORMS[k].n)}</option>`;
  return head(T('Kalkulator wody', 'Water calculator'), T('Zrób wodę o wybranych parametrach', 'Make water to the numbers you choose'), {seed:61}) + `<div class="wrap two water"><div>
  <h2>${T('Cel', 'Target')}</h2><div class="card fields">
    <label class="f"><span>${T('Norma lub przepis', 'Standard or recipe')}</span><select class="i" data-ws="norm">${opt('own')}<optgroup label="SCA">${opt('sca')}${opt('scaa')}</optgroup><optgroup label="Barista Hustle">${Object.keys(NORMS).filter(k => NORMS[k].bh).map(opt).join('')}</optgroup></select></label>
    ${c.norm === 'own' ? `<div class="g3">${inp('t.mg', T('Magnez', 'Magnesium'), v(c.t.mg))}${inp('t.ca', T('Wapń', 'Calcium'), v(c.t.ca))}${inp('t.kh', T('Zasadowość', 'Alkalinity'), v(c.t.kh))}</div><p class="hint">${T('Magnez i wapń w mg/l, zasadowość w mg/l jako CaCO₃.', 'Magnesium and calcium in mg/l, alkalinity in mg/l as CaCO₃.')}</p>` : N.bh ? `<p class="hint">${T('Twardość ogólna', 'Total hardness')} ${nf(N.gh)}, ${T('zasadowość', 'alkalinity')} ${nf(N.kh)} ${T('mg/l jako CaCO₃.', 'mg/l as CaCO₃.')}</p><div class="f"><span>${T('Twardość z', 'Hardness from')}</span>${seg('split', c.split, [['mg', T('Magnezu', 'Magnesium')], ['half', T('Pół na pół', 'Half and half')], ['ca', T('Wapnia', 'Calcium')]])}</div>` : `<p class="hint">${tr(N.d)}</p>`}
    ${inp('l', T('Ile litrów zrobić', 'Litres to make'), v(c.l))}</div>
  <h2>${T('Z czego robisz wodę', 'What you make it from')}</h2>
  <div class="stack"><div class="card fields"><div class="sw"><span>${T('Kranowa, filtrowana lub butelkowana', 'Tap, filtered or bottled')}</span>${seg('tap', c.tap, on)}</div>
    ${c.tap ? `<div class="pick">${waters().map(x => `<button data-a="wpick" data-id="${x.id}" data-wn="${x.id}" aria-pressed="${x === w}">${esc(x.name || T('Bez nazwy', 'Unnamed'))}</button>`).join('')}</div><button class="add" style="margin-top:6px" data-a="wadd">${ic('plus')}${T('Dodaj wodę', 'Add water')}</button>
    ${w ? `${inp('w.name', T('Nazwa', 'Name'), w.name, {text:1, ph:T('np. kran w domu', 'e.g. home tap')})}<div class="g2">${inp('w.mg', T('Magnez, mg/l', 'Magnesium, mg/l'), v(w.mg))}${inp('w.ca', T('Wapń, mg/l', 'Calcium, mg/l'), v(w.ca))}</div>
    <div class="g2">${inp('w.kh', T('Zasadowość', 'Alkalinity'), w.kh == null ? '' : v(w.kh / ku[0]))}<label class="f"><span>${T('Jednostka zasadowości', 'Alkalinity unit')}</span><select class="i" data-ws="khu">${Object.entries(KHU).map(([k, u]) => `<option value="${k}" ${c.khu === k ? 'selected' : ''}>${tr(u[1])}</option>`).join('')}</select></label></div>
    <p class="hint">${T('Wartości znajdziesz na stronie wodociągów, na etykiecie butelki albo zmierzysz testem kropelkowym. Na etykietach zasadowość to zwykle wodorowęglany (HCO₃⁻).', 'Find the values on your water supplier’s site, on the bottle label or with a drop test. Labels usually list alkalinity as bicarbonate (HCO₃⁻).')}</p><button class="add" data-a="wdel">${ic('x')}${T('Usuń tę wodę', 'Delete this water')}</button>` : ''}` : ''}</div>
  <div class="card sw"><span>${T('Destylowana lub demineralizowana', 'Distilled or deionised')}</span>${seg('dist', c.dist, on)}</div>
  ${salt('mg')}${salt('ca')}${salt('kh')}</div>
</div><div class="side"><h2>${T('Odmierz', 'Measure out')}</h2><div class="card" id="wr">${waterResult()}</div>
  <button class="btn sec" style="margin-top:12px" id="mixb" data-a="mixsave" ${mixOk() ? '' : 'disabled'}>${T('Zapisz tę wodę do wyboru', 'Save this water for later')}</button>
  ${db.mixes.length ? `<h2>${T('Zapisane mieszanki', 'Saved mixes')}</h2><ul class="card ml">${db.mixes.map(m => `<li><span><b style="white-space:normal;font-size:16px">${esc(m.name)}</b><small class="sub" style="display:block">${waterPar(m)} mg/l</small></span><button class="ib" data-a="mixdel" data-id="${m.id}" aria-label="${T('Usuń', 'Delete')}: ${esc(m.name)}">${ic('x')}</button></li>`).join('')}</ul>` : ''}
  <ul class="dots" style="margin-top:18px"><li>${T('Używaj tylko soli spożywczych i wody nadającej się do picia.', 'Use only food-grade salts and water that is safe to drink.')}</li><li>${T('Sprawdź na opakowaniu, jaką masz sól. Forma dwuwodna i bezwodna mają różną ilość minerału.', 'Check the package for the exact salt. Dihydrate and anhydrous forms contain different amounts of mineral.')}</li><li>${T('Trzymaj roztwór wapnia i roztwór sody w osobnych butelkach, bo razem mogą wytrącić osad.', 'Keep the calcium and soda solutions in separate bottles: together they can form a deposit.')}</li><li>${T('pH nie jest tu liczone. Zmierz je osobno, jeśli chcesz sprawdzić normę.', 'pH is not calculated here. Measure it separately if you want to check the standard.')}</li></ul></div></div>`;
}
const mixOk = () => { const c = wc(), w = curWater(); return !!(c.l && (c.tap || c.dist) && !(c.tap && (!w || [w.mg, w.ca, w.kh].some(x => x == null))) && !(c.norm === 'own' && ['mg', 'ca', 'kh'].some(x => c.t[x] == null)) && !calcWater(c, w).bad); };
function waterRedraw() { save(); const y = scrollY; render(); scrollTo(0, y); }
function waterInput(t) {
  const p = t.dataset.wi, c = wc(), w = curWater();
  if (p === 'w.name') { w.name = t.value.slice(0, 60); const b = $(`[data-wn="${w.id}"]`); if (b) b.textContent = w.name || T('Bez nazwy', 'Unnamed'); }
  else { const n = dec(t.value); if (p === 'w.kh') w.kh = n == null ? null : n * KHU[c.khu][0]; else if (p.startsWith('w.')) w[p.slice(2)] = n; else wcSet(p, n); }
  for (const x of ['mg', 'ca', 'kh']) { const h = $(`[data-sh="${x}"]`); if (h) h.textContent = saltHint(x); }
  $('#wr').innerHTML = waterResult(); $('#mixb').disabled = !mixOk(); clearTimeout(saveT); saveT = setTimeout(save, 250);
}

/* ---------- zdarzenia ---------- */
const ACT = {
  ...ACT2,
  back, tab:d => tab(d.v), go:d => go(d.v, d.id ? {id:d.id} : {}), close:closeLayer,
  yes() { const f = onYes; closeLayer(); f(); },
  dose(d) { const r = rec(d.id), st = ['espresso', 'cupping', 'milk', 'tea'].includes(r.m) ? .5 : 1; setDose(d.id, doseOf(r) + st * d.v); },
  doserst(d) { setDose(d.id, rec(d.id).c); },
  startbrew:d => startBrew(d.id), begin, step:d => step(+d.v), pause:togglePause,
  donebrew() { endBrew(); pop(); },
  ratebrew() { const r = brew.r, bagId = brew.bag; endBrew(); stack.pop(); guardDraft(() => { newDraft('single', {method:r.m, recipe:baseId(r.id), ...setupOf(r)}); const b = bagOf(bagId); if (b) { fillBag(db.draft.coffees[0], b); save(); } go('form'); }); if ($('#layer').firstChild) render(); },
  newrate(d) { guardDraft(() => { openC = 0; newDraft(d.v); go('form'); }); }, cont() { openC = -1; go('form'); },
  score(d, b) {
    const s = b.parentNode, a = s.dataset.s, i = +s.dataset.c, c = db.draft.coffees[i], v = +d.v;
    c.scores[a] === v ? delete c.scores[a] : c.scores[a] = v; const n = c.scores[a] || 0;
    $$('button', s).forEach((x, j) => { x.className = j + 1 === n ? 'on' : j + 1 < n ? 'u' : ''; x.setAttribute('aria-pressed', j + 1 === n); });
    $(`[data-out="${a}${i}"]`).textContent = n ? tr(SCALE[n]) : ''; $(`[data-auto="${i}"]`).innerHTML = autoText(c.scores); $('#err').textContent = ''; save();
  },
  wheel:d => wheel(d.g, +d.c),
  note(d, b) { const a = db.draft.coffees[wheelCtx[1]].desc[wheelCtx[0]], j = a.indexOf(d.v); j < 0 ? a.push(d.v) : a.splice(j, 1); b.classList.toggle('on', j < 0); b.setAttribute('aria-pressed', j < 0); save(); },
  addcoffee() { db.draft.coffees.push(newCoffee()); openC = db.draft.coffees.length - 1; save(); rerenderForm(); },
  rmcoffee(d) { confirmBox(T(`Usunąć kawę ${LET(+d.c)}?`, `Remove coffee ${LET(+d.c)}?`), T('Jej opis i oceny znikną z tego cuppingu.', 'Its details and scores will be removed from this cupping.'), T('Usuń', 'Remove'), () => { db.draft.coffees.splice(+d.c, 1); openC = -1; save(); rerenderForm(); }); },
  discard() { const f = () => { db.draft = null; save(); PH.gc(); pop(); }; draftHasData() ? confirmBox(db.draft.edit ? T('Odrzucić zmiany?', 'Discard changes?') : T('Odrzucić ocenę?', 'Discard this rating?'), T('Tego nie da się cofnąć.', 'This cannot be undone.'), T('Odrzuć', 'Discard'), f) : f(); },
  saverate:saveRating, edit:d => editEntry(d.id),
  del(d) { confirmBox(T('Usunąć tę ocenę?', 'Delete this rating?'), T('Tego nie da się cofnąć.', 'This cannot be undone.'), T('Usuń', 'Delete'), () => { db.entries = db.entries.filter(e => e.id !== d.id); save(); PH.gc(); pop(); toast(T('Usunięto', 'Deleted')); }); },
  dir() { rk.asc = !rk.asc; render(); },
  set(d) { db.set[d.k] = d.v === 'true' ? true : d.v === 'false' ? false : d.v; if (d.k === 'sound' && d.v !== 'off') { beep('step'); SND.hush(); if (d.v === 'all') try { SND.pour({}); } catch (e) {} } save(); const y = scrollY; render(); scrollTo(0, y); },
  wset(d) { wcSet(d.k, d.v === 'true' ? true : d.v === 'false' ? false : d.v); waterRedraw(); },
  wpick(d) { wc().water = d.id; waterRedraw(); },
  wadd() { const w = {id:uid(), name:'', mg:null, ca:null, kh:null}; waters().push(w); wc().water = w.id; waterRedraw(); const n = $('[data-wi="w.name"]'); if (n) n.focus({preventScroll:true}); },
  wdel() { const w = curWater(); confirmBox(T('Usunąć tę wodę?', 'Delete this water?'), esc(w.name || T('Woda bez nazwy', 'Unnamed water')), T('Usuń', 'Delete'), () => { db.waters = db.waters.filter(x => x !== w); wc().water = db.waters[0]?.id || null; waterRedraw(); }); },
  export:exportData, import() { $('#imp').click(); }
};
document.addEventListener('click', e => {
  if (e.target.classList.contains('ov')) return closeLayer();
  const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a](b.dataset, b);
});
let saveT;
document.addEventListener('input', e => {
  const t = e.target, d = db.draft;
  if (t.dataset.dose) { const g = dec(t.value); if (g) setDose(t.dataset.dose, db.set.dose === 'oz' ? g * 28.3495 : g, true); return; }
  if (t.dataset.wi) return waterInput(t);
  if (cur().v !== 'form' || !d) return;
  if (t.dataset.n) d.coffees[+t.dataset.c].notes[t.dataset.n] = t.value;
  else if (t.dataset.k) {
    const k = t.dataset.k, i = t.dataset.c, o = i != null ? d.coffees[+i] : d;
    if (k === 'price') o.price = dec(t.value); else if (k === 'pack') { const g = dec(t.value); o.pack = g == null ? null : db.set.dose === 'oz' ? g * 28.3495 : g; } else o[k] = t.value;
    if (i != null) $$(`[data-nm="${i}"]`).forEach(x => x.textContent = coffeeName(o));
    if (k === 'method') { d.recipe = d.recName = d.base = d.froth = null; const r = $('[data-rec]'); if (r) r.remove(); }
    if (k === 'roastDate' || k === 'date') d.coffees.forEach((c, j) => { const h = $(`[data-hint="rd${j}"]`); if (h) h.textContent = roastHint(c); });
  } else return;
  clearTimeout(saveT); saveT = setTimeout(save, 250);
});
document.addEventListener('change', e => {
  if (e.target.dataset.sort != null) { rk = {by:e.target.value, asc:e.target.value === 'price'}; render(); }
  if (e.target.dataset.dose) $('#dose').value = nf(doseIn(doseOf(rec(e.target.dataset.dose))), 2);
  if (e.target.dataset.ws) { wcSet(e.target.dataset.ws, e.target.value); waterRedraw(); }
  if (e.target.id === 'imp' && e.target.files[0]) { importData(e.target.files[0]); e.target.value = ''; }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else { tick(); if (brew && !brew.done && !native) awake(true); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') back(); });
/* dolny pasek chowa się pod klawiaturą */
const baseH = {w:0, h:0};
addEventListener('resize', () => { if (innerWidth !== baseH.w) { baseH.w = innerWidth; baseH.h = 0; } baseH.h = Math.max(baseH.h, innerHeight); document.body.classList.toggle('kb', innerHeight < baseH.h - 150 && !!document.activeElement.closest('input,textarea')); });
baseH.w = innerWidth; baseH.h = innerHeight;
TH.load(); load(); if (!db.since) { db.since = today(); save(); } NET.start(); PH.ready = PH.init(); render(); inviteFromUrl(); wide.addEventListener('change', () => { const y = scrollY; render(); scrollTo(0, y); }); if (web) webInit();
