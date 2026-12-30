/* KAWAPOL 1.3 – mój sprzęt, warianty przepisów, kawy mleczne, własne przepisy, zdjęcia.
   Ładowany przed app.js; korzysta z jego funkcji dopiero w trakcie działania. */
'use strict';

/* ---------- mój sprzęt ---------- */
const gear = () => db.gear ||= {own:{}, grinders:[], def:null, steam:false, flow:false};
const anyGear = () => [...GEAR, 'prismo', 'frother'].some(k => gear().own[k]);
const anyTeaGear = () => owns('chasen') || owns('sitko');
/* czym ubić matchę i czym spienić mleko */
const whiskOf = () => { const l = [owns('chasen') && 'chasen', owns('frother') && 'frother'].filter(Boolean), w = opt().whisk; return !l.length || l.includes(w) ? w || 'chasen' : l[0]; };
const frothOf = () => { const f = milkFroths(), w = opt().froth; return f.length ? f.includes(w) ? w : f[0] : w || 'frother'; };
const owns = k => !!gear().own[k];
const milkBases = () => Object.keys(BASES).filter(owns);
const milkFroths = () => [owns('espresso') && gear().steam && 'steam', owns('frother') && 'frother'].filter(Boolean);
/* czego brakuje do metody; pusty tekst = można parzyć */
function missing(m) {
  if (!anyGear() || m === 'tea') return '';
  if (m !== 'milk') return owns(m) ? '' : T('Nie masz na liście sprzętu', 'Not in your equipment');
  const b = milkBases().length, f = milkFroths().length;
  return b && f ? '' : !b ? T('Potrzebny ekspres, kawiarka lub AeroPress', 'Needs an espresso machine, moka pot or AeroPress') : T('Potrzebna dysza pary lub spieniacz', 'Needs a steam wand or a frother');
}
const sortedMethods = () => [...BREW_METHODS].sort((a, b) => !!missing(a) - !!missing(b));
const grinders = () => gear().grinders.filter(g => g.name);
const defGrinder = () => { const g = grinders(); return (g.find(x => x.id === gear().def) || g[0] || {}).name || ''; };
const opt = () => db.opt ||= {filter:'white', filterName:'', cap:'std', base:null, froth:null, grinder:null};

const chk = (k, v, n, on, sub) => `<label class="ck ${sub ? 'sub2' : ''}"><input type="checkbox" data-gear="${k}" value="${v}" ${on ? 'checked' : ''}><span>${n}</span></label>`;
function gearView() {
  const g = gear(), own = k => chk('own', k, tr(k === 'espresso' ? BASES.espresso : METHODS[k] || {...TEA_GEAR, frother:FROTHS.frother}[k]), g.own[k]);
  return head(T('Mój sprzęt', 'My equipment'), T('Na tej podstawie układam menu i przepisy', 'Used to order the menu and adapt recipes'), {seed:71}) + `<div class="wrap">
  <h2>${T('Do parzenia', 'For brewing')}</h2><div class="card cks">${GEAR.map(k => own(k)
    + (k === 'aeropress' && g.own.aeropress ? chk('own', 'prismo', T('Nakładka Fellow Prismo', 'Fellow Prismo attachment'), g.own.prismo, 1) : '')
    + (k === 'espresso' && g.own.espresso ? chk('steam', '1', T('Ma dyszę do spieniania mleka', 'Has a steam wand'), g.steam, 1) + chk('flow', '1', T('Ma dźwignię albo regulację ciśnienia lub przepływu', 'Has a lever or pressure/flow control'), g.flow, 1) : '')).join('')}</div>
  <h2>${T('Do mleka', 'For milk')}</h2><div class="card cks">${own('frother')}</div>
  <h2>${T('Do herbaty', 'For tea')}</h2><div class="card cks">${Object.keys(TEA_GEAR).map(own).join('')}</div>
  <h2>${T('Młynki', 'Grinders')}</h2><div class="card fields">${g.grinders.map((x, i) => `<div class="gr"><input class="i" data-grinder="${i}" value="${esc(x.name)}" placeholder="${T('np. Comandante C40', 'e.g. Comandante C40')}" aria-label="${T('Nazwa młynka', 'Grinder name')}" autocomplete="off"><button class="ib" data-a="rmgrinder" data-i="${i}" aria-label="${T('Usuń młynek', 'Remove grinder')}">${ic('x')}</button></div>`).join('')}
    <button class="add" data-a="addgrinder">${ic('plus')}${T('Dodaj młynek', 'Add grinder')}</button>
    ${g.grinders.length > 1 ? `<label class="f"><span>${T('Domyślny młynek', 'Default grinder')}</span><select class="i" data-gsel="def">${grinders().map(x => `<option value="${x.id}" ${x.name === defGrinder() ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}</div>
  <p class="sub" style="padding:14px 4px">${T('Sprzęt, którego nie zaznaczysz, będzie w menu na końcu i wyszarzony, ale nadal da się go otworzyć.', 'Equipment you do not tick moves to the end of the menu and is greyed out, but you can still open it.')}</p></div>`;
}

/* ---------- przepis dopasowany do sprzętu ---------- */
const ownRec = id => (db.recipes || []).find(r => r.id === id);
const baseId = id => String(id || '').split('@')[0];
function rec(id) {
  const k = baseId(id), o = ownRec(k); if (o) return own2rec(o);
  const r = RECIPES.find(x => x.id === k); return r && variant(r);
}
const recsOf = m => (db.recipes || []).filter(r => r.m === m).map(own2rec).concat(RECIPES.filter(r => r.m === m).map(variant));
const ownCap = () => anyGear() && !owns('prismo') && opt().cap !== 'std' ? 'std' : opt().cap;
function pickMilk() {
  const o = opt(), b = milkBases(), f = milkFroths();
  const base = b.length ? (b.includes(o.base) ? o.base : b[0]) : o.base || 'espresso';
  return {base, froth:f.length ? (f.includes(o.froth) ? o.froth : f[0]) : o.froth || (base === 'espresso' ? 'steam' : 'frother')};
}
function variant(r) {
  if (r.tea === 'matcha') return matchaRec(r);
  if (r.m === 'milk') return milkRec(r);
  if (r.m === 'v60' || r.m === 'switch') {
    const t = {meteor:['Filtry Meteor przepuszczają wodę znacznie szybciej. Zmiel trochę drobniej, żeby czas się zgadzał.','Meteor filters flow much faster. Grind a little finer to keep the time.'], misarashi:['Niebielony filtr przelej wrzątkiem dokładniej, żeby nie oddał smaku papieru.','Rinse the unbleached filter more thoroughly to avoid a papery taste.']}[opt().filter];
    return t ? {...r, tips:[t, ...r.tips]} : r;
  }
  if (r.m === 'aeropress') {
    const cap = ownCap(), p = cap !== 'std';
    if (!p) return r.capStd ? {...r, prep:r.prep.map(x => x || r.capStd)} : r;
    const x = r.prismo ? {...r, ...r.prismo, tips:[]} : {...r, prep:r.prep.map((y, i) => i === r.capAt ? null : y)};
    return {...x, prep:x.prep.map(y => y || CAP_PREP[cap]), tips:[...x.tips, PRISMO_TIP]};
  }
  return r;
}
/* podgrzewanie i spienianie mleka: wspólne dla kaw mlecznych i matcha latte */
function frothing(D, vol, froth) {
  const grow = [`Mleko ma urosnąć ${D.grow[0]}`, `The milk should grow ${D.grow[1]}`];
  const heat = [{x:[`Podgrzej w rondelku {m:${vol}} mleka do ok. {t:60}. Nie gotuj`, `Heat {m:${vol}} of milk in a pan to about {t:60}. Do not boil`], sc:'heat'}];
  const foam = froth === 'steam' ? [
    {x:['Przedmuchaj dyszę, zanurz jej końcówkę tuż pod powierzchnię mleka i włącz parę', 'Purge the steam wand, put its tip just under the milk surface and turn on the steam'], sc:'jugin'},
    {x:[`Trzymaj końcówkę dyszy tuż pod powierzchnią. ${grow[0]}`, `Keep the steam wand tip just under the surface. ${grow[1]}`], sec:D.air[0], sc:'jugair'},
    {x:['Zanurz końcówkę dyszy głębiej, ustaw wir i grzej do ok. {t:60}', 'Lower the steam wand tip, make a whirlpool and heat to about {t:60}'], sc:'jugdeep'},
    {x:['Zakręć parę, wytrzyj i przedmuchaj dyszę. Stuknij dzbankiem i zakręć mlekiem', 'Steam off, wipe and purge the wand. Tap the jug and swirl the milk'], sc:'jugswirl'}
  ] : [
    {x:['Przelej gorące mleko z rondelka do wysokiego naczynia', 'Pour the hot milk from the pan into a tall container'], sc:'transfer'},
    {x:['Zanurz końcówkę spieniacza tuż pod powierzchnię mleka i włącz go', 'Dip the frother whisk just under the milk surface and switch it on'], sc:'frin'},
    {x:[`Trzymaj końcówkę spieniacza tuż pod powierzchnią. ${grow[0]}`, `Keep the frother whisk just under the surface. ${grow[1]}`], sec:D.air[1], sc:'frair'},
    {x:['Zanurz końcówkę spieniacza głębiej i mieszaj, aż piana się wygładzi', 'Lower the frother whisk and mix until the foam is smooth'], sec:10, sc:'frdeep'},
    {x:['Wyłącz spieniacz, zanim go wyjmiesz. Stuknij naczyniem i zakręć mlekiem', 'Switch the frother off before lifting it out. Tap the container and swirl the milk'], sc:'frswirl'}
  ];
  return {heat:froth === 'frother' ? heat : [], foam};
}
/* cappuccino i spółka: baza kawowa + spienianie + łączenie, w kolejności zależnej od sprzętu */
function milkRec(r) {
  const D = DRINKS[r.drink], {base, froth} = pickMilk(), B = MILK_BASE[base], vol = Math.max(D.milk, D.min || 0);
  const cap = ownCap(), capT = CAP_PREP[cap] || ['Załóż sitko z mokrym filtrem i ustaw AeroPress na kubku', 'Fit the cap with a wet filter and set the AeroPress on a mug'];
  const {heat:heatS, foam} = frothing(D, vol, froth);
  // przy szklance z mlekiem kawa czeka w małym dzbanuszku, a nie w filiżance
  const jugged = p => D.milkFirst ? [p[0].replace(/do filiżanki/, 'do małego dzbanuszka'), p[1].replace(/into the cup/, 'into a small jug')] : p;
  const coffee = B.s.map(x => ({...x, x:jugged(x.x)}));
  if (D.choc) coffee.push({x:['Wrzuć {c:20} czekolady do gorącej kawy w filiżance i zamieszaj, aż się rozpuści', 'Add {c:20} of chocolate to the hot coffee in the cup and stir until it melts'], sc:'choc'});
  const end = {x:D.end, ly:'all', sc:D.milkFirst ? 'coffeein' : r.drink === 'macchiato' ? 'dollop' : 'combine'};
  // kawiarka parzy długo, więc mleko podgrzewa się dopiero po niej, żeby nie wystygło
  const s = D.milkFirst ? [...heatS, ...foam, {x:D.mid, ly:'mf', sc:'intoglass'}, ...coffee, end] : base === 'moka' ? [...coffee, ...heatS, ...foam, end] : [...heatS, ...coffee, ...foam, end];
  const prep = [[froth === 'steam' ? `Nalej {m:${vol}} zimnego mleka do zimnego dzbanka` : `Odmierz {m:${vol}} zimnego mleka i przygotuj wysokie naczynie`, froth === 'steam' ? `Pour {m:${vol}} of cold milk into a cold jug` : `Measure {m:${vol}} of cold milk and get a tall container`], ...B.prep.map(x => x || capT)];
  const tips = [];
  if (vol > D.milk) tips.push([`Tak małej ilości mleka nie da się dobrze spienić, dlatego robisz {m:${vol}}, a do kawy trafia {m:${D.milk}}.`, `Such a small amount cannot be frothed well, so you make {m:${vol}} and use {m:${D.milk}}.`]);
  if (base !== 'espresso') tips.push(NO_ESPRESSO);
  if (froth === 'frother' && ['flatwhite', 'cortado'].includes(r.drink)) tips.push(['Spieniacz daje grubszą pianę. Napowietrzaj krótko, a mieszaj dłużej.', 'A frother makes coarser foam. Add air briefly and mix for longer.']);
  if (base === 'aeropress' && cap !== 'std') tips.push(PRISMO_TIP);
  tips.push(['Mleko nalewaj od razu po spienieniu, bo szybko się rozwarstwia.', 'Pour right after frothing: the milk separates quickly.']);
  return {...r, id:r.id + '@' + base, c:B.c, w:B.w, out:B.out, temp:B.temp, grind:B.grind, gl:B.gl, milk:vol, prep, s, tips};
}
const sel = (k, n, o, v) => `<label class="f"><span>${n}</span><select class="i" data-opt="${k}">${o.map(([x, t]) => `<option value="${esc(x)}" ${x === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const pairs = (o, keys = Object.keys(o)) => keys.map(k => [k, tr(o[k])]);
function optBox(r) {
  const o = opt(), h = [];
  if (r.m === 'v60' || r.m === 'switch') { h.push(sel('filter', T('Filtr', 'Filter'), pairs(FILTERS), o.filter)); if (o.filter === 'other') h.push(`<input class="i" data-optt="filterName" value="${esc(o.filterName)}" placeholder="${T('Nazwa filtra', 'Filter name')}" aria-label="${T('Nazwa filtra', 'Filter name')}">`); }
  if (r.m === 'aeropress' || r.m === 'milk' && !r.own && pickMilk().base === 'aeropress') if (!anyGear() || owns('prismo')) h.push(sel('cap', T('Nakładka i filtr', 'Cap and filter'), pairs(CAPS), o.cap));
  if (r.m === 'milk' && !r.own) {
    const p = pickMilk(), b = milkBases(), f = milkFroths();
    if (b.length !== 1) h.push(sel('base', T('Kawa z', 'Coffee from'), pairs(BASES, b.length ? b : undefined), p.base));
    if (f.length !== 1) h.push(sel('froth', T('Spienianie', 'Frothing'), pairs(FROTHS, f.length ? f : undefined), p.froth));
  }
  if (r.tea === 'matcha') {
    const w = [owns('chasen') && 'chasen', owns('frother') && 'frother'].filter(Boolean), f = milkFroths();
    if (w.length !== 1) h.push(sel('whisk', T('Czym ubijasz matchę', 'What you whisk with'), pairs(WHISKS), whiskOf()));
    if (r.id === 'tea-matchalatte' && f.length !== 1) h.push(sel('froth', T('Spienianie mleka', 'Frothing the milk'), pairs(FROTHS, f.length ? f : undefined), frothOf()));
  }
  if (grinders().length && !r.tea) h.push(sel('grinder', T('Młynek', 'Grinder'), grinders().map(g => [g.name, g.name]), curGrinder()));
  h.push(brewFields(r));
  if (r.need === 'flow' && !gear().flow) h.push(`<p class="hint">${T('Potrzebny jest ekspres z dźwignią albo regulacją ciśnienia lub przepływu.', 'Needs a machine with a lever or pressure/flow control.')}</p>`);
  return h.some(Boolean) ? `<div class="card fields" style="margin-top:12px">${h.join('')}</div>` : '';
}
const curGrinder = () => grinders().some(g => g.name === opt().grinder) ? opt().grinder : defGrinder();
function setOpt(k, v) {
  opt()[k] = v; save();
  if (cur().v === 'brew') brew.r = scaled(rec(brew.r.id));
  const y = scrollY; render(); scrollTo(0, y);
}
/* co z parzenia trafia do oceny */
function setupOf(r) {
  const o = opt(), x = {};
  if (r.m === 'v60' || r.m === 'switch') { x.filter = o.filter; x.filterName = o.filter === 'other' ? o.filterName : ''; }
  if (r.m === 'aeropress') x.cap = ownCap();
  if (r.m === 'milk' && !r.own) { Object.assign(x, pickMilk()); x.drink = r.drink; }
  if (grinders().length) x.grinder = curGrinder();
  if (opt().water && waterList().some(w => w.name === opt().water)) x.waterName = opt().water;
  const gm = grFind(r).own; if (gm) x.grind = gm.v;
  return x;
}

/* ---------- podpowiedź o mieleniu ---------- */
function grindLevel(r) { if (r.gl != null) return r.gl; const i = GRINDS.findIndex(g => g.n[0] === r.grind[0]); return i < 0 ? null : i; }
const grindBtn = r => grindLevel(r) == null ? '' : `<button class="inf" data-a="grind" data-v="${grindLevel(r)}" aria-label="${T('Co to znaczy?', 'What does this mean?')}">i</button>`;
function grains(px, on) {
  let r = Math.round(px * 1000) + 11; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280, st = px * 1.9, o = [];
  for (let y = st / 2 + 1; y < 47; y += st) for (let x = st / 2 + 1; x < 47; x += st) { const q = px * (.62 + rnd() * .36), a = rnd() * 6.3, cx = x + (rnd() - .5) * px * .5, cy = y + (rnd() - .5) * px * .5;
    o.push(`<path d="M${[0, 1, 2, 3, 4].map(k => { const t = a + k * 1.257, z = q * (.72 + rnd() * .4); return (cx + Math.cos(t) * z).toFixed(1) + ' ' + (cy + Math.sin(t) * z).toFixed(1); }).join('L')}z"/>`); }
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="${on ? '#4a2b1c' : '#a58670'}">${o.join('')}</g></svg>`;
}
function grindSheet(v, rg) {
  const lo = rg ? rg[0] : Math.floor(v), hi = rg ? rg[1] : Math.ceil(v), on = i => i >= lo && i <= hi, a = GRINDS[lo], b = GRINDS[hi];
  const nm = hi - lo > 1 ? T('Od: ', 'From: ') + tr(a.n).toLowerCase() + T(' do: ', ' to: ') + tr(b.n).toLowerCase() : lo === hi ? tr(a.n) : T('Między: ', 'Between: ') + tr(a.n).toLowerCase() + T(' a ', ' and ') + tr(b.n).toLowerCase();
  layer(`<h2>${nm}</h2><p>${lo === hi ? T('Zmielona kawa powinna wyglądać ', 'Ground coffee should look ') + tr(a.like) + '. ' + tr(a.feel) : rg ? T(`Od „${tr(a.like)}” do „${tr(b.like)}”.`, `From “${tr(a.like)}” to “${tr(b.like)}”.`) : T(`Trochę grubsze niż „${tr(a.like)}”, ale drobniejsze niż „${tr(b.like)}”.`, `A bit coarser than “${tr(a.like)}”, but finer than “${tr(b.like)}”.`)}</p>
  <ul class="grs">${GRINDS.map((g, i) => `<li class="${on(i) ? 'on' : ''}">${grains(g.px, on(i))}<div><b>${tr(g.n)}</b><span>${tr(g.like)}</span></div></li>`).join('')}</ul>
  <p class="hint">${T('Rysunki pokazują różnice między stopniami, a nie prawdziwą wielkość.', 'The drawings show the difference between sizes, not actual size.')}</p>
  <h3 class="gh">${T('A potem spróbuj', 'Then taste it')}</h3><ul class="dots"><li>${T('Kwaśno i wodniście: następnym razem zmiel drobniej.', 'Sour and watery: grind finer next time.')}</li><li>${T('Gorzko i cierpko: zmiel grubiej.', 'Bitter and drying: grind coarser.')}</li></ul>
  <button class="add" data-a="grindart">${T('Więcej o młynkach i mieleniu', 'More about grinders and grinding')}</button><div class="btns" style="margin-top:10px"><button class="btn" data-a="close">${T('Rozumiem', 'Got it')}</button></div>`);
}

/* ---------- rysunek filiżanki z warstw ---------- */
function layerCup(ly, show = 99, cls = '') {
  let y = 104; const o = [];
  ly.slice(0, show).forEach(([k, h]) => { const q = h * 86; y -= q; o.push(`<rect x="0" y="${y.toFixed(1)}" width="100" height="${(q + .6).toFixed(1)}" fill="${LC[k]}"/>`);
    if (k === 'f') o.push([12, 27, 44, 60, 76, 90].map((x, i) => `<circle cx="${x}" cy="${(y + 1).toFixed(1)}" r="${[8, 10, 9, 11, 9, 8][i]}" fill="${LC.f}"/>`).join(''));
    if (k === 'i') o.push(`<path d="M22 ${y + 6}h15v15H22zM52 ${y + 3}h15v15H52z" fill="#fff" opacity=".75"/>`); });
  const cup = 'M12 6h76l-7 88a11 11 0 0 1-11 10H30a11 11 0 0 1-11-10z', id = 'lc' + (layerCup.n = (layerCup.n || 0) + 1);
  return `<svg class="${cls}" viewBox="0 0 100 110" aria-hidden="true"><defs><clipPath id="${id}"><path d="${cup}"/></clipPath></defs><path d="${cup}" fill="#ecdfcd"/><g clip-path="url(#${id})">${o.join('')}</g><path d="${cup}" fill="none" stroke="#d3b896" stroke-width="2.5"/></svg>`;
}
const cupsBlock = b => `<div class="stack" style="margin-bottom:14px">${b[1].map(([ly, n, size, tx, link]) => { const L = link && link.split(':')[1]; return `<${L ? `button data-a="go" data-v="recipe" data-id="${L}"` : 'div'} class="card"><div class="row">${layerCup(ly, 99, 'dc')}<div class="grow"><div class="ttl">${tr(n)} <small class="sub num">${tr(size)}</small></div><div class="sub">${tr(tx)}</div></div>${L ? chev() : ''}</div></${L ? 'button' : 'div'}>`; }).join('')}</div>`;

/* ---------- własne przepisy ----------
   Tekst użytkownika jest escapowany; [ilość], [kawa] i [woda] zamieniają się na gramy i skalują się z porcją. */
const uText = (s, o, to) => { const h = esc(s).replace(/\{/g, '&#123;').replace(/\[(ilość|amount)\]/gi, to ? `{w:${to}}` : '').replace(/\[(kawa|coffee)\]/gi, `{c:${o.c}}`).replace(/\[(woda|water)\]/gi, `{w:${o.w}}`).replace(/\[(mleko|milk)\]/gi, o.milk ? `{m:${o.milk}}` : ''); return [h, h]; };
const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
function own2rec(o) {
  const dash = ['–', '–'];
  return {id:o.id, own:true, m:o.m, drink:o.drink, name:[esc(o.name), esc(o.name)], raw:o.name, by:T('Własny', 'My recipe'), c:o.c, w:o.w, milk:o.milk || null, out:o.m === 'espresso' || !!o.out, temp:o.temp || null, tempText:dash, grind:o.gl != null || o.grind ? own2grind(o) : dash, gl:o.gl ?? null, about:['', ''],
    prep:lines(o.prep).map(x => uText(x, o)), tips:lines(o.notes).map(x => uText(x, o)),
    s:o.s.map(x => ({x:uText(x.x, o, x.to), sec:x.auto && x.sec || undefined, goal:!x.auto && x.sec || undefined, to:x.to || undefined, ly:x.ly, sc:x.sc || undefined}))};
}
const own2grind = o => { const u = o.grind ? uText(o.grind, o) : null, g = o.gl != null ? GRINDS[o.gl].n : null; return [0, 1].map(i => [g && g[i], u && u[i]].filter(Boolean).join(', ')); };
const tok = () => ({a:T('[ilość]', '[amount]'), c:T('[kawa]', '[coffee]'), w:T('[woda]', '[water]'), m:T('[mleko]', '[milk]')});
const untag = h => { const t = document.createElement('textarea'); t.innerHTML = h; return t.value; };
function newRec(m) { return {id:'u' + uid(), m, name:'', c:m === 'espresso' || m === 'milk' ? 18 : 15, w:m === 'espresso' || m === 'milk' ? 36 : 250, milk:m === 'milk' ? 150 : null, temp:93, grind:'', prep:'', notes:'', s:[]}; }
function copyRec(id) {
  const k0 = baseId(id), r = rec(id), t = tok(), pl = db.set.lang === 'en' ? 1 : 0;
  const conv = (p, to) => untag(fmtText(p[pl].replace(/\{([cwm]):([\d.]+)\}/g, (m, k, v) => k === 'w' && to && +v === to ? t.a : k === 'c' && +v === r.c ? t.c : k === 'w' && +v === r.w ? t.w : k === 'm' && +v === r.milk ? t.m : m)));
  db.rdraft = {id:'u' + uid(), m:r.m, drink:r.drink, out:r.out, name:untag(r.own ? r.raw : tr(r.name)) + T(' (moja wersja)', ' (my version)'), c:r.c, w:r.w, milk:r.milk || null, temp:r.temp || null, gl:Number.isInteger(grindLevel(r)) ? grindLevel(r) : null, grind:r.own ? (ownRec(k0) || {}).grind || '' : Number.isInteger(grindLevel(r)) ? '' : conv(r.grind), prep:r.prep.map(p => conv(p)).join('\n'), notes:r.tips.map(p => conv(p)).join('\n'),
    s:r.s.map(x => ({x:conv(x.x, x.to), to:x.to || null, sec:x.sec || goalEnd(x) || null, auto:!!x.sec, ly:x.ly, sc:x.sc}))};
  save(); go('recedit');
}
const secIn = v => { v = String(v || '').trim(); if (!v) return null; const m = v.match(/^(\d+):(\d{1,2})$/); const n = m ? +m[1] * 60 + +m[2] : Math.round(dec(v) || 0); return n > 0 ? n : null; };
function receditView() {
  const d = db.rdraft, isOld = !!ownRec(d.id), t = tok(), out = d.m === 'espresso' || d.m === 'milk';
  const f = (k, n, v, o = {}) => `<label class="f"><span>${n}</span><input class="i ${o.dec ? 'num' : ''}" data-rk="${k}" ${o.dec ? 'inputmode="decimal"' : ''} value="${esc(v ?? '')}" placeholder="${o.ph || ''}" autocomplete="off"></label>`;
  const num = v => v == null ? '' : String(+(+v).toFixed(2)).replace('.', db.set.lang === 'en' ? '.' : ',');
  return head(isOld ? T('Edycja przepisu', 'Edit recipe') : T('Nowy przepis', 'New recipe'), T('Zapisuje się na bieżąco jako szkic', 'Saved as a draft as you go'), {seed:81}) + `<div class="wrap">
  <div class="card fields">${f('name', T('Nazwa', 'Name'), d.name, {ph:T('np. Poranny V60', 'e.g. Morning V60')})}
    <label class="f"><span>${T('Metoda', 'Method')}</span><select class="i" data-rk="m">${BREW_METHODS.map(m => `<option value="${m}" ${d.m === m ? 'selected' : ''}>${tr(METHODS[m])}</option>`).join('')}</select></label>
    <div class="g2">${f('c', T('Kawa, g', 'Coffee, g'), num(d.c), {dec:1})}${f('w', out ? T('Napar, g', 'Yield, g') : T('Woda, g', 'Water, g'), num(d.w), {dec:1})}</div>
    <div class="g2">${f('temp', T('Temperatura, °C', 'Temperature, °C'), num(d.temp), {dec:1})}${d.m === 'milk' ? f('milk', T('Mleko, ml', 'Milk, ml'), num(d.milk), {dec:1}) : f('grind', T('Ustawienie młynka', 'Grinder setting'), d.grind, {ph:T('np. 24 kliki', 'e.g. 24 clicks')})}</div>
    <label class="f"><span>${T('Stopień mielenia', 'Grind size')}</span><select class="i" data-rk="gl"><option value="">–</option>${GRINDS.map((g, i) => `<option value="${i}" ${d.gl === i ? 'selected' : ''}>${tr(g.n)}, ${tr(g.like)}</option>`).join('')}</select></label>
    ${d.m === 'milk' ? f('grind', T('Ustawienie młynka', 'Grinder setting'), d.grind, {ph:T('np. 24 kliki', 'e.g. 24 clicks')}) : ''}
    <label class="f"><span>${T('Przygotowanie', 'Preparation')}</span><textarea class="i" rows="3" data-rk="prep" placeholder="${T('Każda rzecz w nowej linii', 'One item per line')}">${esc(d.prep)}</textarea></label></div>
  <h2>${T('Etapy', 'Steps')}</h2><p class="hint">${T(`Słowo ${t.a} w opisie zamieni się na gramy z pola „Dolej do” i przeliczy się, gdy zmienisz porcję. Podobnie działają ${t.c} i ${t.w}.`, `The word ${t.a} in a description turns into the grams from “Pour to” and scales with the dose. ${t.c} and ${t.w} work the same way.`)}</p>
  <div class="stack" style="margin-top:12px">${d.s.map((s, i) => `<div class="card fields"><div class="row" style="gap:4px"><span class="let">${i + 1}</span><span class="grow"></span><button class="ib" data-a="rsmove" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="${T('W górę', 'Move up')}">${ic('asc')}</button><button class="ib" data-a="rsmove" data-i="${i}" data-d="1" ${i < d.s.length - 1 ? '' : 'disabled'} aria-label="${T('W dół', 'Move down')}">${ic('desc')}</button><button class="ib" data-a="rsdel" data-i="${i}" aria-label="${T('Usuń etap', 'Delete step')}">${ic('x')}</button></div>
    <label class="f"><span>${T('Co zrobić', 'What to do')}</span><textarea class="i" rows="2" data-rs="x" data-i="${i}">${esc(s.x)}</textarea></label>
    <div class="g2"><label class="f"><span>${out ? T('Zatrzymaj przy, g', 'Stop at, g') : T('Dolej do, g', 'Pour to, g')}</span><input class="i num" inputmode="decimal" data-rs="to" data-i="${i}" value="${num(s.to)}" placeholder="–"></label><label class="f"><span>${s.auto ? T('Czas', 'Time') : T('Czas docelowy', 'Target time')}</span><input class="i num" data-rs="sec" data-i="${i}" value="${s.sec ? mmss(s.sec) : ''}" placeholder="0:30"></label></div>
    <div class="f"><span>${T('Następny etap', 'Next step')}</span><div class="seg"><button data-a="rsauto" data-i="${i}" data-v="1" aria-pressed="${!!s.auto}">${T('Sam, po czasie', 'Automatic')}</button><button data-a="rsauto" data-i="${i}" data-v="" aria-pressed="${!s.auto}">${T('Po kliknięciu', 'When I tap')}</button></div></div>
    ${Object.keys(SCENES[d.m] || {}).length ? `<label class="f"><span>${T('Rysunek przy etapie', 'Picture for this step')}</span><select class="i" data-rs="sc" data-i="${i}"><option value="">${T('Dobierz sam', 'Choose for me')}</option>${pairs(SCENES[d.m]).map(([k, n]) => `<option value="${k}" ${s.sc === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}</div>`).join('')}</div>
  <div class="pick" style="margin-top:12px">${[['pour', out ? T('Kawa', 'Coffee') : T('Dolewka', 'Pour')], ['wait', T('Czekanie', 'Wait')], ['other', T('Inny etap', 'Other step')]].map(([k, n]) => `<button class="lt" data-a="rsadd" data-v="${k}">+ ${n}</button>`).join('')}</div>
  <h2>${T('Notatki', 'Notes')}</h2><textarea class="i" rows="3" data-rk="notes" aria-label="${T('Notatki', 'Notes')}">${esc(d.notes)}</textarea>
  <p class="err" id="err" role="alert" style="margin-top:14px"></p>
  <div class="btns"><button class="btn sec" data-a="rdiscard">${T('Odrzuć', 'Discard')}</button><button class="btn" data-a="rsave">${T('Zapisz przepis', 'Save recipe')}</button></div></div>`;
}
function recError(d) {
  if (!d.name.trim()) return T('Wpisz nazwę przepisu.', 'Enter a recipe name.');
  if (!d.c || !d.w) return T('Wpisz ilość kawy i wody.', 'Enter the coffee and water amounts.');
  if (!d.s.length) return T('Dodaj przynajmniej jeden etap.', 'Add at least one step.');
  let p = 0;
  for (let i = 0; i < d.s.length; i++) { const s = d.s[i], n = i + 1;
    if (!s.x.trim()) return T(`Etap ${n}: wpisz, co zrobić.`, `Step ${n}: say what to do.`);
    if (/\[(ilość|amount)\]/i.test(s.x) && !s.to) return T(`Etap ${n}: wpisz, do ilu gramów dolać.`, `Step ${n}: enter the grams to pour to.`);
    if (s.auto && !s.sec) return T(`Etap ${n}: żeby zmieniał się sam, potrzebuje czasu.`, `Step ${n}: it needs a time to advance automatically.`);
    if (s.to && s.to <= p) return T(`Etap ${n}: „Dolej do” to łączna ilość na wadze, więc musi być większa niż ${nf(p)} g.`, `Step ${n}: “Pour to” is the total on the scale, so it must be more than ${nf(p)} g.`);
    if (s.to && s.to > d.w + .5) return T(`Etap ${n}: ${nf(s.to)} g to więcej niż cała woda (${nf(d.w)} g).`, `Step ${n}: ${nf(s.to)} g is more than the total water (${nf(d.w)} g).`);
    if (s.to) p = s.to; }
  return '';
}
const keepRender = () => { save(); const y = scrollY; render(); scrollTo(0, y); };

/* ---------- zdjęcia: osobne pliki, w przeglądarkowym podglądzie IndexedDB ---------- */
const PH = {
  mem:{}, dbp:null,
  idb() { return PH.dbp ||= new Promise((ok, no) => { const r = indexedDB.open('kawapol', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); },
  async tx(mode, f) { try { const d = await PH.idb(); return await new Promise((ok, no) => { const t = d.transaction('p', mode), q = f(t.objectStore('p')); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); }); } catch (e) { return null; } },
  async init() { if (native) return; const k = await PH.tx('readonly', s => s.getAllKeys()), v = await PH.tx('readonly', s => s.getAll()); if (k && k.length) { k.forEach((x, i) => PH.mem[x] = v[i]); if (['home', 'ranking', 'entry', 'shelf', 'bag'].includes(cur().v)) render(); } },
  url(id, th) { const k = id + (th ? '_t' : ''); return native ? 'https://photos.kawapol.invalid/' + k + '.jpg' : PH.mem[k] || PH.mem[id] || ''; },
  put(k, b64) { if (native) return native.savePhoto(k, b64); PH.mem[k] = 'data:image/jpeg;base64,' + b64; PH.tx('readwrite', s => s.put(PH.mem[k], k)); return true; },
  used() { const u = new Set(); [...db.entries, ...(db.draft ? [...db.draft.coffees, ...(db.draft.blind ? db.draft.blind.list : [])] : []), ...db.shelf, ...(db.bdraft ? [db.bdraft] : []), ...Object.keys(net.cats).map(k => ({photo:'k' + k}))].forEach(e => { if (e.photo) { u.add(e.photo); u.add(e.photo + '_t'); } }); return u; },
  /* usuwa pliki, do których nie prowadzi żadna ocena ani szkic */
  gc() { const u = PH.used(); if (native) return native.keepPhotos(JSON.stringify([...u])); Object.keys(PH.mem).filter(k => !u.has(k)).forEach(k => { delete PH.mem[k]; PH.tx('readwrite', s => s.delete(k)); }); }
};
const shrink = (img, max, q = .82) => { const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q).split(',')[1]; };
async function addPhoto(file, i) {
  const c = i === 'bag' ? db.bdraft : db.draft && db.draft.coffees[i], u = URL.createObjectURL(file); if (!c) return;
  try {
    const img = new Image(); img.src = u; await img.decode();
    const id = 'p' + uid();
    if (!PH.put(id, shrink(img, 1400)) || !PH.put(id + '_t', shrink(img, 220))) throw 0;
    c.photo = id; save(); if (i === 'bag') keepRender(); else if (cur().v === 'form') { openC = i; rerenderForm(); }
  } catch (e) { toast(T('Nie udało się dodać zdjęcia', 'Could not add the photo')); }
  URL.revokeObjectURL(u);
}
const photoBox = (c, i) => `<div class="f"><span>${T('Zdjęcie', 'Photo')}</span>${c.photo ? `<button class="phb" data-a="zoom" data-id="${c.photo}" aria-label="${T('Powiększ zdjęcie', 'Enlarge photo')}"><img src="${PH.url(c.photo)}" alt=""></button>` : ''}<div class="btns" style="margin-top:8px"><label class="btn sec sm">${T('Aparat', 'Camera')}<input type="file" accept="image/*" capture="environment" data-photo="${i}"></label><label class="btn sec sm">${T('Galeria', 'Gallery')}<input type="file" accept="image/*" data-photo="${i}"></label></div>${c.photo ? `<button class="add" data-a="rmphoto" data-c="${i}">${ic('x')}${T('Usuń zdjęcie', 'Remove photo')}</button>` : ''}</div>`;

/* ---------- pola sprzętu w formularzu oceny ---------- */
function gearFields(d) {
  const g = grinders(), h = [], S = (k, n, o, v) => `<label class="f"><span>${n}</span><select class="i" data-fk="${k}">${o.map(([x, t]) => `<option value="${esc(x)}" ${x === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const I = (k, n, v, ph) => `<label class="f"><span>${n}</span><input class="i" data-k="${k}" value="${esc(v ?? '')}" placeholder="${ph}" autocomplete="off"></label>`;
  if (d.kind !== 'cupping') {
    if (d.method === 'v60' || d.method === 'switch') { h.push(S('filter', T('Filtr', 'Filter'), pairs(FILTERS), d.filter || 'white')); if (d.filter === 'other') h.push(I('filterName', T('Nazwa filtra', 'Filter name'), d.filterName, '')); }
    if (d.method === 'aeropress') h.push(S('cap', T('Nakładka i filtr', 'Cap and filter'), pairs(CAPS), d.cap || 'std'));
    if (d.method === 'milk') h.push(S('drink', T('Napój', 'Drink'), Object.keys(DRINKS).map(k => [k, tr(DRINKS[k].name)]), d.drink || 'cappuccino'), I('milkName', T('Mleko', 'Milk'), d.milkName, T('np. 3,2%, owsiane barista', 'e.g. whole, barista oat')));
  }
  const listed = g.some(x => x.name === d.grinder), other = g.length && (d.gOther || d.grinder && !listed);
  if (g.length) h.push(S('grinder', T('Młynek', 'Grinder'), [...g.map(x => [x.name, x.name]), ['__other', T('Inny', 'Other')]], other ? '__other' : d.grinder || defGrinder()));
  const gi = I('grind', T('Ustawienie młynka', 'Grinder setting'), d.grind, T('np. 24 kliki', 'e.g. 24 clicks'));
  h.push(!g.length || other ? `<div class="g2">${I('grinder', T('Młynek', 'Grinder'), d.grinder, T('model', 'model'))}${gi}</div>` : gi);
  return h.join('');
}
function setField(k, v) {
  const d = db.draft;
  if (k === 'grinder') { d.gOther = v === '__other'; d.grinder = v === '__other' ? '' : v; } else d[k] = v;
  if (k === 'drink') d.recipe = null;
  save(); rerenderForm();
}
const setupRows = e => [
  [T('Filtr', 'Filter'), (e.method === 'v60' || e.method === 'switch') && e.filter && (e.filter === 'other' ? e.filterName : FILTERS[e.filter] && tr(FILTERS[e.filter]))],
  [T('Nakładka', 'Cap'), e.method === 'aeropress' && e.cap && CAPS[e.cap] && tr(CAPS[e.cap])],
  [T('Napój', 'Drink'), e.method === 'milk' && DRINKS[e.drink] && tr(DRINKS[e.drink].name)],
  [T('Mleko', 'Milk'), e.method === 'milk' && e.milkName],
  [T('Kawa z', 'Coffee from'), e.method === 'milk' && BASES[e.base] && tr(BASES[e.base])],
  [T('Spienianie', 'Frothing'), e.method === 'milk' && FROTHS[e.froth] && tr(FROTHS[e.froth])]
];

/* dawne oceny miały godzinę: zostaje sam dzień, a kolejność trzyma ts */
function migrate(e) { if (e.date && e.date.length > 10) { e.ts ||= +new Date(e.date) || 0; e.date = e.date.slice(0, 10); } return e; }
const today = () => nowLocal().slice(0, 10);
const newest = (a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0);

const ACT2 = {
  grind(d) { grindSheet(+d.v, d.r && d.r.split('-').map(Number)); },
  grindart() { const b = cur().v === 'brew'; closeLayer(); if (b) endBrew(), stack.pop(); go('article', {id:'grinders'}); },
  addgrinder() { const id = uid(); gear().grinders.push({id, name:''}); keepRender(); const n = $$('[data-grinder]').pop(); if (n) n.focus(); },
  rmgrinder(d) { gear().grinders.splice(+d.i, 1); keepRender(); },
  newrec(d) { const f = () => { db.rdraft = newRec(d.v); save(); go('recedit'); }; db.rdraft ? confirmBox(T('Masz niedokończony przepis', 'You have an unfinished recipe'), T('Zaczynając nowy, stracisz szkic.', 'Starting a new one discards the draft.'), T('Zacznij nowy', 'Start new'), f) : f(); },
  contrec() { go('recedit'); },
  copyrec(d) { const f = () => copyRec(d.id); db.rdraft ? confirmBox(T('Masz niedokończony przepis', 'You have an unfinished recipe'), T('Kopiując ten, stracisz szkic.', 'Copying this one discards the draft.'), T('Kopiuj', 'Copy'), f) : f(); },
  editrec(d) { const f = () => { db.rdraft = JSON.parse(JSON.stringify(ownRec(baseId(d.id)))); save(); go('recedit'); }; db.rdraft && db.rdraft.id !== baseId(d.id) ? confirmBox(T('Masz niedokończony przepis', 'You have an unfinished recipe'), T('Edytując ten, stracisz szkic.', 'Editing this one discards the draft.'), T('Edytuj', 'Edit'), f) : f(); },
  delrec(d) { confirmBox(T('Usunąć ten przepis?', 'Delete this recipe?'), T('Oceny kaw zostaną bez zmian.', 'Your coffee ratings stay unchanged.'), T('Usuń', 'Delete'), () => { db.recipes = db.recipes.filter(r => r.id !== d.id); delete db.doses[d.id]; save(); pop(); toast(T('Usunięto', 'Deleted')); }); },
  rsadd(d) { const t = tok(), s = db.rdraft.s, out = ['espresso', 'milk'].includes(db.rdraft.m); s.push(d.v === 'pour' ? {x:out ? T('Zaparz i zatrzymaj przy ', 'Brew and stop at ') + t.a : T('Dolej wody, aż waga pokaże ', 'Pour water until the scale shows ') + t.a, to:null, sec:out ? 28 : 10, auto:!out} : d.v === 'wait' ? {x:T('Poczekaj', 'Wait'), to:null, sec:30, auto:true} : {x:'', to:null, sec:null, auto:false}); keepRender(); },
  rsmove(d) { const s = db.rdraft.s, i = +d.i, j = i + +d.d; [s[i], s[j]] = [s[j], s[i]]; keepRender(); },
  rsdel(d) { db.rdraft.s.splice(+d.i, 1); keepRender(); },
  rsauto(d) { db.rdraft.s[+d.i].auto = !!d.v; keepRender(); },
  rdiscard() { confirmBox(T('Odrzucić zmiany?', 'Discard changes?'), T('Tego nie da się cofnąć.', 'This cannot be undone.'), T('Odrzuć', 'Discard'), () => { db.rdraft = null; save(); pop(); }); },
  rsave() {
    const d = db.rdraft, m = recError(d); if (m) { $('#err').textContent = m; $('#err').scrollIntoView({block:'center'}); return; }
    d.name = d.name.trim(); db.recipes = (db.recipes || []).filter(r => r.id !== d.id); db.recipes.unshift(d); delete db.doses[d.id]; db.rdraft = null;
    if (!save()) { db.rdraft = d; db.recipes.shift(); $('#err').textContent = T('Nie udało się zapisać. Sprawdź wolne miejsce w telefonie.', 'Could not save. Check free space on your phone.'); return; }
    stack = [{v:'home'}, {v:'methods'}, {v:'method', id:d.m}, {v:'recipe', id:d.id}]; render(); scrollTo(0, 0); toast(T('Zapisano', 'Saved'));
  },
  rmphoto(d) { if (d.c === 'bag') { delete db.bdraft.photo; return keepRender(); } delete db.draft.coffees[+d.c].photo; openC = +d.c; save(); rerenderForm(); },
  zoom(d) { layerFrom = document.activeElement; $('#layer').innerHTML = `<div class="ov zoom" data-a="close" role="dialog" aria-modal="true" aria-label="${T('Zdjęcie', 'Photo')}"><img src="${PH.url(d.id)}" alt=""></div>`; document.body.style.overflow = 'hidden'; }
};
document.addEventListener('input', e => {
  const t = e.target, D = t.dataset;
  if (D.rk && t.tagName !== 'SELECT') { const d = db.rdraft; d[D.rk] = ['c', 'w', 'temp', 'milk'].includes(D.rk) ? dec(t.value) : t.value; $('#err').textContent = ''; }
  else if (D.rs) { db.rdraft.s[+D.i][D.rs] = D.rs === 'x' ? t.value : D.rs === 'sc' ? t.value || undefined : D.rs === 'sec' ? secIn(t.value) : dec(t.value); $('#err').textContent = ''; }
  else if (D.grinder) gear().grinders[+D.grinder].name = t.value.slice(0, 60);
  else if (D.optt) opt()[D.optt] = t.value.slice(0, 60);
  else return;
  clearTimeout(saveT); saveT = setTimeout(save, 250);
});
document.addEventListener('change', e => {
  const t = e.target, D = t.dataset;
  if (D.photo) { if (t.files[0]) addPhoto(t.files[0], D.photo === 'bag' ? 'bag' : +D.photo); t.value = ''; }
  else if (D.gear) { const g = gear(); D.gear === 'own' ? g.own[t.value] = t.checked : g[D.gear] = t.checked; keepRender(); }
  else if (D.gsel) { gear().def = t.value; save(); }
  else if (D.opt) setOpt(D.opt, t.value);
  else if (D.fk) setField(D.fk, t.value);
  else if (D.k === 'method') { rerenderForm(); }
  else if (D.rk === 'gl') { db.rdraft.gl = t.value === '' ? null : +t.value; save(); }
  else if (D.rk === 'm') { const d = db.rdraft; d.m = t.value; d.drink = null; if (d.m === 'milk' && !d.milk) d.milk = 150; keepRender(); }
});
/* pamięta, która kawa w cuppingu była rozwinięta */
document.addEventListener('toggle', e => { if (e.target.dataset && e.target.dataset.det != null && e.target.isConnected) { if (e.target.open) openC = +e.target.dataset.det; else if (openC === +e.target.dataset.det) openC = -1; } }, true);

/* ---------- wersja webowa: ikona na ekranie, praca bez internetu ---------- */
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let installEv = null;
if (window.KAWAPOL_WEB) addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; if (cur().v === 'home' && !$('#layer').firstChild) render(); });
function webInit() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist && standalone()) navigator.storage.persist().catch(() => {});
}
function installCard() {
  if (!window.KAWAPOL_WEB || standalone() || db.set.noInstall || !isIOS() && !installEv) return '';
  return `<div class="card" style="margin-top:14px"><div class="ttl">${T('Dodaj KAWAPOL do ekranu', 'Add KAWAPOL to your screen')}</div><p class="sub">${isIOS() ? T('Będzie działać jak zwykła aplikacja, a Twoje oceny będą bezpieczniejsze.', 'It will work like a normal app and your ratings will be safer.') : T('Będzie działać jak zwykła aplikacja, także bez internetu.', 'It will work like a normal app, also offline.')}</p><div class="btns" style="margin-top:12px"><button class="btn sec sm" data-a="noinstall">${T('Nie teraz', 'Not now')}</button><button class="btn sm" data-a="install">${isIOS() ? T('Pokaż jak', 'Show me how') : T('Dodaj', 'Add')}</button></div></div>`;
}
Object.assign(ACT2, {
  noinstall() { db.set.noInstall = true; save(); keepRender(); },
  install() {
    if (installEv) { const e = installEv; installEv = null; e.prompt(); return keepRender(); }
    layer(`<h2>${T('Ikona na iPhonie', 'Icon on your iPhone')}</h2><ol class="steps" style="margin-top:14px"><li>${T('Otwórz tę stronę w Safari.', 'Open this page in Safari.')}</li><li>${T('Stuknij przycisk udostępniania: kwadrat ze strzałką w górę. Jeśli go nie widać, najpierw stuknij trzy kropki.', 'Tap the share button: a square with an arrow pointing up. If you cannot see it, tap the three dots first.')}</li><li>${T('Przewiń listę i wybierz „Do ekranu początkowego”.', 'Scroll down and choose “Add to Home Screen”.')}</li><li>${T('Stuknij „Dodaj”.', 'Tap “Add”.')}</li></ol><p class="note">${T('Potem otwieraj KAWAPOL już zawsze z tej ikony. Oceny wpisane wcześniej w Safari mogą się tam nie pojawić. Przeniesiesz je kopią z ustawień.', 'From then on, always open KAWAPOL from that icon. Ratings entered earlier in Safari may not appear there. Move them with a backup from settings.')}</p><button class="btn" data-a="close">${T('Rozumiem', 'Got it')}</button>`);
  }
});
