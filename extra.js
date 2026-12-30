/* KAWAPOL 1.7 – półka z kawami, pamięć młynka, wybór wody, filtry rankingu, ślepy cupping, karta kawy.
   Ładowany przed app.js; korzysta z jego funkcji dopiero w trakcie działania. */
'use strict';

/* ---------- moja półka ---------- */
const BAGF = ['name', 'roastery', 'origin', 'process', 'variety', 'roastDate', 'price', 'pack', 'cur', 'photo'];
const bagOf = id => db.shelf.find(b => b.id === id) || null;
const bagsOn = () => db.shelf.filter(b => b.st !== 'done').sort((a, b) => (a.st === 'open' ? 0 : 1) - (b.st === 'open' ? 0 : 1) || (b.ts || 0) - (a.ts || 0));
const curBag = () => { const b = bagOf(opt().bag); return b && b.st !== 'done' ? b : null; };
const offRoast = b => b.roastDate && daysBetween(b.roastDate, today()) >= 0 ? daysBetween(b.roastDate, today()) : null;
const bagInfo = b => [offRoast(b) != null && T(`${plDays(offRoast(b))} od palenia`, `${plDays(offRoast(b))} off roast`), b.left != null && T('zostało ', 'left: ') + uCoffee(b.left)].filter(Boolean).join(' · ');
const fillBag = (c, b) => { BAGF.forEach(k => { if (b[k] != null && b[k] !== '') c[k] = b[k]; else delete c[k]; }); c.bag = b.id; delete c.cat; delete c.pub; return c; };
const sameCoffee = (a, b) => ['name', 'roastery', 'origin', 'process'].every(k => String(a[k] || '').trim().toLowerCase() === String(b[k] || '').trim().toLowerCase());
/* ocenione kawy, których nie ma jeszcze na półce */
const unshelved = () => { const o = []; [...db.entries].sort(newest).forEach(e => { if (!(e.bag && bagOf(e.bag)) && !db.shelf.some(b => sameCoffee(b, e)) && !o.some(x => sameCoffee(x, e))) o.push(e); }); return o; };
const bagRow = b => { const q = b.pack && b.left != null ? Math.min(1, b.left / b.pack) : null; return `<button class="card ${b.st === 'done' ? 'off' : ''}" data-a="go" data-v="bag" data-id="${b.id}"><div class="row">${b.photo ? `<div class="cup ph"><img src="${PH.url(b.photo, 1)}" alt="" loading="lazy"></div>` : `<span class="mi">${ic('shelf')}</span>`}<div class="grow"><div class="ttl">${esc(coffeeName(b))}</div><div class="sub">${esc(coffeeSub(b))}</div>${bagInfo(b) ? `<div class="sub num" style="color:var(--ink)">${bagInfo(b)}</div>` : ''}${q != null && b.st !== 'done' ? `<div class="left-bar" aria-hidden="true"><i style="width:${(q * 100).toFixed(0)}%"></i></div>` : ''}</div>${chev()}</div></button>`; };
function shelfView() {
  const g = (t, st) => { const l = db.shelf.filter(b => b.st === st).sort((a, b) => (b.ts || 0) - (a.ts || 0)); return l.length ? `<h2>${t}</h2><div class="cards">${l.map(bagRow).join('')}</div>` : ''; };
  const n = unshelved().length;
  return head(T('Moja półka', 'My shelf'), T('Kawy, które masz teraz w domu', 'The coffees you have at home'), {seed:19}) + `<div class="wrap">
  ${db.bdraft ? `<button class="card" data-a="go" data-v="bagedit"><div class="row"><div class="grow"><div class="ttl">${T('Dokończ dodawanie kawy', 'Finish adding a coffee')}</div><div class="sub">${esc(coffeeName(db.bdraft))}</div></div>${chev()}</div></button>` : ''}
  ${db.shelf.length ? '' : `<div class="empty">${ic('shelf')}<h2>${T('Półka jest pusta', 'Your shelf is empty')}</h2><p>${T('Dodaj torebkę raz, a potem wybieraj ją przy parzeniu i ocenianiu. Aplikacja policzy dni od palenia i ile gramów zostało.', 'Add a bag once, then pick it when you brew or rate. The app tracks days off roast and how many grams are left.')}</p></div>`}
  ${pubAll()}${g(T('Otwarte', 'Open'), 'open')}${g(T('Zapas', 'Unopened'), 'sealed')}${g(T('Skończone', 'Finished'), 'done')}
  <div class="btns"><button class="btn" data-a="newbag">${ic('plus').replace('<svg', '<svg width="20" height="20"')}${T('Dodaj kawę', 'Add a coffee')}</button></div>
  ${n ? `<button class="btn sec" style="margin-top:10px" data-a="bagfrom">${T('Dodaj z ocenionych kaw', 'Add from rated coffees')}</button>` : ''}${NET.on() ? `<button class="btn sec" style="margin-top:10px" data-a="tab" data-v="cats">${T('Baza kaw znajomych', 'Friends’ coffee library')}</button>` : ''}</div>`;
}
function bagView(s) {
  const b = bagOf(s.id); if (!b) return '';
  const rated = db.entries.filter(e => e.bag === b.id).sort(newest);
  const kv = [[T('Palarnia', 'Roastery'), b.roastery], [T('Pochodzenie', 'Origin'), b.origin], [T('Obróbka', 'Process'), b.process], [T('Rodzaj', 'Variety'), b.variety], [T('Data palenia', 'Roasted'), b.roastDate && fDate(b.roastDate)], [T('Od palenia', 'Off roast'), offRoast(b) != null && plDays(offRoast(b))], [T('Cena', 'Price'), b.price != null && `${money(b.price)} ${b.cur}${b.pack ? ' / ' + uCoffee(b.pack) : ''}`], ['', price100(b)]].filter(x => x[1]);
  return head(esc(coffeeName(b)), {open:T('Otwarta', 'Open'), sealed:T('Jeszcze zamknięta', 'Not opened yet'), done:T('Skończona', 'Finished')}[b.st], {seed:23}) + `<div class="wrap stack">
  ${b.photo ? `<button class="phb big2" data-a="zoom" data-id="${b.photo}" aria-label="${T('Powiększ zdjęcie', 'Enlarge photo')}"><img src="${PH.url(b.photo)}" alt=""></button>` : ''}
  ${b.st === 'done' ? '' : `<div class="btns" style="margin-top:12px"><button class="btn" data-a="brewbag" data-id="${b.id}">${T('Zaparz', 'Brew')}</button><button class="btn sec" data-a="ratebag" data-id="${b.id}">${T('Oceń', 'Rate')}</button></div>
  <div class="card"><label class="f"><span>${T('Ile zostało', 'How much is left')} (${db.set.dose})</span><input class="i num" inputmode="decimal" data-bagleft="${b.id}" value="${b.left == null ? '' : nf(doseIn(b.left), 2).replace(/\s/g, '')}" autocomplete="off"></label><p class="hint" style="margin-top:8px">${T('Po każdym parzeniu z tą kawą odejmuję użyte gramy. Tu możesz poprawić stan.', 'After each brew with this coffee the grams used are subtracted. Correct the amount here.')}</p></div>`}
  ${kv.length ? `<dl class="card kv">${kv.map(x => `<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>` : ''}
  ${bagCat(b)}
  <label class="ck card"><input type="checkbox" data-again="${b.id}" ${b.again ? 'checked' : ''}><span>${T('Kup ponownie', 'Buy again')}</span></label>
  ${rated.length ? `<h2>${T('Twoje oceny', 'Your ratings')}</h2>${rated.map(e => entryRow(e, `<div class="val"><small>${fDate(e.date)}</small></div>`)).join('')}` : ''}
  <div class="btns"><button class="btn sec" data-a="bagst" data-id="${b.id}" data-v="${b.st === 'open' ? 'done' : 'open'}">${b.st === 'open' ? T('Skończona', 'Finished') : b.st === 'done' ? T('Jednak jeszcze jest', 'There is some left') : T('Otwórz torebkę', 'Open the bag')}</button><button class="btn sec" data-a="editbag" data-id="${b.id}">${T('Edytuj', 'Edit')}</button></div>
  <button class="btn sec" style="margin-top:10px" data-a="delbag" data-id="${b.id}">${T('Usuń z półki', 'Remove from the shelf')}</button></div>`;
}
function bagEditView() {
  const b = db.bdraft, u = db.set.dose === 'oz' ? 'oz' : 'g';
  const inp = (k, n, o = {}) => `<label class="f"><span>${n}</span><input class="i" data-bk="${k}" type="${o.type || 'text'}" ${o.dec ? 'inputmode="decimal"' : ''} ${o.list ? `list="${o.list}"` : ''} ${o.max ? `max="${o.max}"` : ''} value="${esc(o.val !== undefined ? o.val ?? '' : b[k] ?? '')}" placeholder="${o.ph || ''}" autocomplete="off"></label>`;
  const nm = g => g == null ? '' : nf(doseIn(g), 2).replace(/\s/g, '');
  return head(bagOf(b.id) ? T('Edycja kawy', 'Edit coffee') : T('Nowa kawa na półce', 'New coffee on the shelf'), T('Zapisuje się na bieżąco jako szkic', 'Saved as a draft as you go'), {seed:29}) + `<div class="wrap">
  ${['roastery', 'origin'].map(k => `<datalist id="dl-${k}">${uniq(k).map(x => `<option value="${esc(x)}">`).join('')}</datalist>`).join('')}<datalist id="dl-process">${PROC.map(x => `<option value="${x}">`).join('')}</datalist>
  <div class="card fields">${inp('name', T('Nazwa kawy', 'Coffee name'), {ph:T('jak na opakowaniu', 'as on the bag')})}${sugBox(b, 'bag')}${inp('roastery', T('Palarnia', 'Roastery'), {list:'dl-roastery'})}${inp('origin', T('Pochodzenie', 'Origin'), {list:'dl-origin', ph:T('np. Etiopia, Guji', 'e.g. Ethiopia, Guji')})}
  <div class="g2">${inp('process', T('Obróbka', 'Process'), {list:'dl-process', ph:T('np. Washed', 'e.g. Washed')})}${inp('variety', T('Rodzaj', 'Variety'), {ph:T('np. Bourbon', 'e.g. Bourbon')})}</div>
  ${inp('roastDate', T('Data palenia', 'Roast date'), {type:'date', max:today()})}
  <div class="g2">${inp('pack', T('Waga opakowania', 'Bag weight') + ` (${u})`, {dec:1, val:nm(b.pack), ph:u === 'oz' ? '12' : '250'})}${inp('price', T('Cena', 'Price') + ` (${b.cur || db.set.cur})`, {dec:1})}</div>
  <div class="f"><span>${T('Stan', 'Status')}</span><div class="seg">${[['open', T('Otwarta', 'Open')], ['sealed', T('Zamknięta', 'Unopened')]].map(([k, n]) => `<button data-a="bdst" data-v="${k}" aria-pressed="${b.st === k}">${n}</button>`).join('')}</div></div>
  ${photoBox(b, 'bag')}${pubBox(b, 'bag')}</div>
  <p class="err" id="err" role="alert" style="margin-top:14px"></p>
  <div class="btns"><button class="btn sec" data-a="bdiscard">${T('Odrzuć', 'Discard')}</button><button class="btn" data-a="bsave">${T('Zapisz', 'Save')}</button></div></div>`;
}
const PROC = ['Washed', 'Natural', 'Honey', 'Anaerobic', 'Carbonic maceration', 'Wet hulled'];
const newBag = (o = {}) => ({id:'b' + uid(), st:'open', cur:db.set.cur, ts:Date.now(), ...(NET.on() ? {pub:true} : {}), ...o});
const bagSelect = (c, i) => { const l = bagsOn(), b = bagOf(c.bag); if (b && !l.includes(b)) l.push(b); return !l.length ? '' : `<label class="f"><span>${T('Z mojej półki', 'From my shelf')}</span><select class="i" data-bagsel="${i}"><option value="">${T('Wpiszę ręcznie', 'I will type it in')}</option>${l.map(x => `<option value="${x.id}" ${x.id === c.bag ? 'selected' : ''}>${esc(coffeeName(x))}${x.roastery && x.name ? ', ' + esc(x.roastery) : ''}</option>`).join('')}</select></label>`; };

/* ---------- pamięć ustawienia młynka ---------- */
const grKey = r => ({g:grinders().length ? curGrinder() : '', r:baseId(r.id), b:(curBag() || {}).id || ''});
const grFind = r => { const k = grKey(r), l = db.grinds.filter(x => x.g === k.g && x.r === k.r); return {own:l.find(x => x.b === k.b), other:l.filter(x => x.b !== k.b).sort((a, b) => b.ts - a.ts)[0]}; };
function grSave(k, v, n) {
  db.grinds = db.grinds.filter(x => !(x.g === k.g && x.r === k.r && x.b === k.b)); v = String(v || '').trim().slice(0, 40);
  if (v) db.grinds.push({...k, v, n:n || '', ts:Date.now()}); if (db.grinds.length > 300) db.grinds.splice(0, db.grinds.length - 300);
}
function grindField(r) {
  const {own, other} = grFind(r);
  return `<label class="f"><span>${T('Ustawienie młynka', 'Grinder setting')}</span><input class="i" data-gm="${r.id}" value="${esc(own ? own.v : '')}" placeholder="${T('np. 24 kliki', 'e.g. 24 clicks')}" autocomplete="off"></label>
  ${own ? `<p class="hint">${T('Zapamiętane z ostatniego razu', 'Remembered from last time')}${own.n ? ': ' + esc(own.n) : ''}.</p>` : other ? `<p class="hint">${T('Ostatnio przy tym przepisie', 'Last time with this recipe')}: <b>${esc(other.v)}</b>${other.n ? ` (${esc(other.n)})` : ''}. <button class="lnk" data-a="gmuse" data-id="${r.id}" data-v="${esc(other.v)}">${T('Użyj', 'Use')}</button></p>` : `<p class="hint">${T('Wpisz raz, a następnym razem podpowiem.', 'Enter it once and I will remind you next time.')}</p>`}`;
}
/* ---------- woda do wyboru ---------- */
const waterList = () => [...db.mixes.map(m => ({...m, mix:1})), ...(db.waters || [])].filter(w => w.name);
const waterPar = w => w && [w.mg != null && `Mg ${nf(w.mg)}`, w.ca != null && `Ca ${nf(w.ca)}`, w.kh != null && T('zasadowość ', 'alkalinity ') + nf(w.kh)].filter(Boolean).join(' · ');
function waterField(d) {
  const l = waterList(), hit = l.find(w => w.name === d.waterName), other = d.wOther || d.waterName && !hit;
  const txt = `<label class="f"><span>${l.length ? T('Jaka woda', 'Which water') : T('Woda', 'Water')}</span><input class="i" data-k="waterName" value="${esc(d.waterName || '')}" placeholder="${T('np. filtrowana, 120 ppm', 'e.g. filtered, 120 ppm')}" autocomplete="off"></label>`;
  if (!l.length) return txt;
  return `<label class="f"><span>${T('Woda', 'Water')}</span><select class="i" data-watersel="d"><option value="">${T('Nie zapisuj', 'Do not record')}</option>${l.map(w => `<option value="${esc(w.name)}" ${!other && w === hit ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}<option value="__other" ${other ? 'selected' : ''}>${T('Inna, wpiszę', 'Other, I will type it')}</option></select>${!other && hit && waterPar(hit) ? `<small>${waterPar(hit)} mg/l</small>` : ''}</label>${other ? txt : ''}`;
}
const waterSnap = name => { const w = waterList().find(x => x.name === name); return w ? {mg:w.mg, ca:w.ca, kh:w.kh} : null; };
/* pola wspólne dla ekranu przepisu i przygotowania: kawa z półki, woda, młynek */
function brewFields(r) {
  if (r.tea || r.m === 'cupping') return '';
  const h = [], l = bagsOn(), b = curBag(), w = waterList();
  if (l.length) h.push(`<label class="f"><span>${T('Kawa z półki', 'Coffee from the shelf')}</span><select class="i" data-opt="bag"><option value="">${T('Nie wybieram', 'None')}</option>${l.map(x => `<option value="${x.id}" ${x === b ? 'selected' : ''}>${esc(coffeeName(x))}</option>`).join('')}</select>${b && bagInfo(b) ? `<small class="num">${bagInfo(b)}</small>` : ''}</label>`);
  if (w.length) h.push(`<label class="f"><span>${T('Woda', 'Water')}</span><select class="i" data-opt="water"><option value="">${T('Nie wybieram', 'None')}</option>${w.map(x => `<option value="${esc(x.name)}" ${x.name === opt().water ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`);
  h.push(grindField(r)); return h.join('');
}
/* po parzeniu: użyte gramy schodzą z półki */
function useBag() { const b = brew.r.tea || brew.r.m === 'cupping' ? null : curBag(); if (!b) return; if (b.st === 'sealed') b.st = 'open'; brew.bag = b.id; brew.before = b.left; brew.used = brew.r.c; if (b.left != null) b.left = Math.max(0, Math.round((b.left - brew.r.c) * 10) / 10); save(); }
function usedBox() {
  const b = brew.bag && bagOf(brew.bag); if (!b || brew.before == null) return '';
  return `<div class="card" style="text-align:left;"><div class="row"><label class="grow" for="used"><div class="ttl">${esc(coffeeName(b))}</div><div class="sub" id="usedn">${usedNote(b)}</div></label><input class="i num" id="used" data-used="1" inputmode="decimal" style="width:84px;text-align:center" value="${nf(doseIn(brew.used), 2)}" aria-label="${T('Użyta kawa', 'Coffee used')} (${db.set.dose})"></div></div>`;
}
const usedNote = b => b.left < 1 ? T('Ta torebka jest już pusta.', 'This bag is now empty.') : T(`Odjęte z półki (${db.set.dose}). Zostało ${uCoffee(b.left)}.`, `Taken off the shelf (${db.set.dose}). ${uCoffee(b.left)} left.`);

/* ---------- filtry rankingu ---------- */
let flt = {q:'', country:'', process:'', roastery:'', method:'', grinder:''}, fltOpen = false;
const country = e => String(e.origin || '').split(/[,;/(–-]/)[0].trim();
const FLT = {country, process:e => (e.process || '').trim(), roastery:e => (e.roastery || '').trim(), method:e => e.method, grinder:e => (e.grinder || '').trim()};
const fltN = () => Object.keys(FLT).filter(k => flt[k]).length;
const low = s => String(s || '').toLowerCase();
function fltPass(e) {
  for (const k in FLT) if (flt[k] && low(FLT[k](e)) !== low(flt[k])) return false;
  const q = low(flt.q).split(/\s+/).filter(Boolean); if (!q.length) return true;
  const hay = low([e.name, e.roastery, e.origin, e.process, e.variety, e.grinder, e.waterName, tr(METHODS[e.method]), ...Object.values(e.notes || {}), ...Object.values(e.desc || {}).flat().map(k => KEYMAP[k] ? tr(KEYMAP[k]) : '')].join(' '));
  return q.every(w => hay.includes(w));
}
const fltCount = () => { const L = rkSrc(), n = L.filter(fltPass).length; return n === L.length ? '' : T(`Pasuje ${n} z ${L.length}.`, `${n} of ${L.length} match.`) + ` <button class="lnk" data-a="fltclear">${T('Wyczyść filtry', 'Clear filters')}</button>`; };
function fltBox() {
  const N = {country:T('Kraj', 'Country'), process:T('Obróbka', 'Process'), roastery:T('Palarnia', 'Roastery'), method:T('Metoda', 'Method'), grinder:T('Młynek', 'Grinder')};
  const sels = Object.keys(FLT).map(k => { const m = new Map(); rkSrc().forEach(e => { const v = FLT[k](e); if (v && !m.has(low(v))) m.set(low(v), v); }); const l = [...m.values()].sort((a, b) => a.localeCompare(b)); return l.length ? `<label class="f"><span>${N[k]}</span><select class="i" data-flt="${k}"><option value="">${T('Wszystkie', 'All')}</option>${l.map(v => `<option value="${esc(v)}" ${low(flt[k]) === low(v) ? 'selected' : ''}>${esc(k === 'method' ? tr(METHODS[v]) : v)}</option>`).join('')}</select></label>` : ''; }).join('');
  return `<div class="sort"><input class="i" type="search" data-flt="q" value="${esc(flt.q)}" placeholder="${T('Szukaj: nazwa, nuta, palarnia…', 'Search: name, note, roastery…')}" aria-label="${T('Szukaj', 'Search')}" autocomplete="off"><button class="btn sec sm fb" data-a="fltopen" aria-expanded="${fltOpen}">${T('Filtry', 'Filters')}${fltN() ? ` (${fltN()})` : ''}</button></div>${fltOpen ? `<div class="card fgrid">${sels}</div>` : ''}<p class="sub" id="fc" style="margin:0 4px 12px">${fltCount()}</p>`;
}

/* ---------- ślepy cupping ---------- */
const bp = (k, h) => `<svg class="bp" viewBox="0 0 280 120" role="img" aria-label="${k}"><defs><linearGradient id="kf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d4c2f"/><stop offset="1" stop-color="#2f1c14"/></linearGradient></defs>${h}</svg>`;
const bTag = (x, y, t, c = SCN.R) => `<rect x="${x - 15}" y="${y - 13}" width="30" height="24" rx="5" fill="#fffaf3" stroke="${c}" stroke-width="2.500"/><text x="${x}" y="${y + 5}" text-anchor="middle" style="font:700 14px Figtree" fill="${c}">${t}</text>`;
const phone = (x, y, h) => `<rect x="${x}" y="${y}" width="52" height="92" rx="9" fill="${SCN.D}"/><rect x="${x + 5}" y="${y + 8}" width="42" height="74" rx="3" fill="#f5ece0"/>${h}`;
const man = (x, c) => `<circle cx="${x}" cy="34" r="15" fill="${c}"/><path d="M${x - 26} 108c0-34 8-50 26-50s26 16 26 50z" fill="${c}"/>`;
const bowls3 = (y, f) => [48, 140, 232].map((x, i) => bowl(x - 33, y, 66, 1, 1) + (f ? f(x, i) : '')).join('');
const BP = {
  hand:() => bp(T('Podanie telefonu pomocnikowi', 'Handing the phone to a helper'), man(48, '#c9a57c') + man(232, '#8a5432') + phone(114, 14, `<text x="140" y="60" text-anchor="middle" style="font:700 20px Figtree" fill="${SCN.R}">A=?</text>`) + DR.arr(82, 104, 196, 104)),
  setup:() => bp(T('Pomocnik ustawia miseczki według listy', 'The helper sets the bowls by the list'), bowls3(58, (x, i) => bTag(x, 34, 'ABC'[i]))),
  under:() => bp(T('Karteczka z nazwą pod miseczką', 'A label with the name under the bowl'), [48, 140, 232].map(x => bowl(x - 33, 22, 66, 0, 0) + `<rect x="${x - 27}" y="82" width="54" height="22" rx="4" fill="#fffaf3" stroke="${SCN.L}" stroke-width="2"/><path d="M${x - 17} 90h34M${x - 17} 97h22" stroke="${SCN.L}" stroke-width="2.500" stroke-linecap="round"/>`).join('')),
  mix:() => bp(T('Zamiana miseczek miejscami', 'Swapping the bowls around'), bowls3(58) + DR.p('M52 48C70 12 120 12 136 44M136 44l-3-13M136 44l-13-4', 'none', SCN.R, 4) + DR.p('M228 48C210 12 160 12 144 44M144 44l3-13M144 44l13-4', 'none', SCN.R, 4)),
  letters:() => bp(T('Litery przed miseczkami', 'Letters in front of the bowls'), bowls3(12, (x, i) => bTag(x, 88, 'ABC'[i]))),
  reveal:() => bp(T('Podniesienie miseczki i odczytanie nazwy', 'Lifting the bowl and reading the name'), bowl(62, 10, 72, 1, 1) + `<rect x="66" y="86" width="64" height="24" rx="4" fill="#fffaf3" stroke="${SCN.L}" stroke-width="2"/><path d="M76 94h44M76 102h28" stroke="${SCN.L}" stroke-width="2.500" stroke-linecap="round"/>` + DR.arr(48, 76, 48, 34) + bTag(176, 98, 'A') + DR.p('M200 98h12', 'none', SCN.R, 4) + `<text x="222" y="104" style="font:700 17px Figtree" fill="#33201a">Guji</text>`)
};
/* dopóki nazwy są zakryte, nigdzie ich nie pokazujemy */
const hidden = d => !!(d && d.blind && !d.blind.open);
let bl = null;   // ustawienia przed startem
const blNew = () => ({mode:null, dup:false, list:[{}, {}, {}], step:0});
const blOk = () => bl.list.filter(c => c.name || c.bag);
const mixUp = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const r = new Uint32Array(1); crypto.getRandomValues(r); const j = r[0] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function blindView() {
  bl ||= blNew(); const back = `<button class="btn sec" data-a="blstep" data-v="-1">${T('Wróć', 'Back')}</button>`, next = (t, a = 'blstep') => `<button class="btn" data-a="${a}" data-v="1">${t}</button>`;
  const st = (n, t, d, pic) => `<li class="card">${pic}<div class="row" style="align-items:flex-start;margin-top:12px"><span class="let">${n}</span><div class="grow"><div class="ttl">${t}</div><div class="sub">${d}</div></div></div></li>`;
  const h = (s, b) => head(T('Ślepy cupping', 'Blind cupping'), s, {seed:37}) + `<div class="wrap narrow">${b}</div>`;
  if (!bl.mode) return h(T('Oceniasz, nie wiedząc, która kawa jest która', 'You score without knowing which coffee is which'), `<p class="lead">${T('Nazwa, cena i palarnia łatwo wpływają na ocenę. Tutaj widzisz tylko litery A, B, C, a nazwy odkrywasz na końcu.', 'The name, price and roastery easily sway a score. Here you see only the letters A, B, C and reveal the names at the end.')}</p><h2>${T('Kto przygotuje miseczki?', 'Who sets up the bowls?')}</h2><div class="cards">
    <button class="card" data-a="blmode" data-v="helper">${BP.hand()}<div class="ttl" style="margin-top:12px">${T('Ktoś mi pomoże', 'Someone will help me')}</div><div class="sub">${T('Aplikacja losuje litery i pokazuje je tylko pomocnikowi. Nazwy odkryją się same.', 'The app draws the letters and shows them only to the helper. The names reveal themselves.')}</div></button>
    <button class="card" data-a="blmode" data-v="alone">${BP.under()}<div class="ttl" style="margin-top:12px">${T('Robię to sam(a)', 'I am on my own')}</div><div class="sub">${T('Nazwy chowasz na karteczkach pod miseczkami i mieszasz miseczki. Na końcu zaglądasz pod spód.', 'You hide the names on labels under the bowls and shuffle them. At the end you look underneath.')}</div></button></div>`);
  if (bl.step === 0) return h(T('Krok 1 z 2: jakie kawy', 'Step 1 of 2: which coffees'), `<p class="lead">${bl.mode === 'helper' ? T('Wpisz kawy, które będziecie próbować. Kolejność nie ma znaczenia, aplikacja ją wymiesza.', 'Enter the coffees you will taste. The order does not matter, the app shuffles it.') : T('Wpisz kawy, które będziesz próbować. Przydadzą się na końcu, przy odkrywaniu nazw.', 'Enter the coffees you will taste. You will need them at the end, to reveal the names.')}</p>
    <div class="card fields">${bl.list.map((c, i) => `<div>${bagsOn().length ? `<select class="i" data-blb="${i}" style="margin-bottom:8px" aria-label="${T('Kawa z półki', 'Coffee from the shelf')} ${i + 1}"><option value="">${T('Wpisuję ręcznie', 'Typing it in')}</option>${bagsOn().map(b => `<option value="${b.id}" ${c.bag === b.id ? 'selected' : ''}>${esc(coffeeName(b))}</option>`).join('')}</select>` : ''}${c.bag ? '' : `<div class="gr"><input class="i" data-bln="${i}" value="${esc(c.name || '')}" placeholder="${T('Kawa', 'Coffee')} ${i + 1}" aria-label="${T('Nazwa kawy', 'Coffee name')} ${i + 1}" autocomplete="off">${bl.list.length > 2 ? `<button class="ib" data-a="bldel" data-i="${i}" aria-label="${T('Usuń', 'Remove')}">${ic('x')}</button>` : ''}</div>`}</div>`).join('')}
    ${bl.list.length < 6 ? `<button class="add" data-a="bladd">${ic('plus')}${T('Dodaj kawę', 'Add coffee')}</button>` : ''}</div>
    <label class="ck card" style="margin-top:12px"><input type="checkbox" data-bldup="1" ${bl.dup ? 'checked' : ''}><span>${T('Jedna kawa w dwóch miseczkach', 'One coffee in two bowls')}<small class="sub" style="display:block">${T('Sprawdzian dla Ciebie: tę samą kawę warto ocenić podobnie. Która to, dowiesz się na końcu.', 'A test for you: the same coffee should get similar scores. You find out which one at the end.')}</small></span></label>
    <p class="err" id="err" role="alert" style="margin-top:12px"></p><div class="btns">${back}${next(T('Dalej', 'Next'))}</div>`);
  if (bl.mode === 'alone') { const n = blOk().length + (bl.dup ? 1 : 0); return h(T('Krok 2 z 2: przygotuj miseczki', 'Step 2 of 2: set up the bowls'), `<ol class="cards bsteps">
    ${st(1, T('Podpisz spód miseczek', 'Label the bowls underneath'), T(`Weź ${n} ${n < 5 ? 'jednakowe miseczki' : 'jednakowych miseczek'}. Pod każdą przyklej karteczkę z nazwą kawy, tak żeby nie było jej widać z góry.${bl.dup ? ' Jedną wybraną kawę wsyp do dwóch miseczek.' : ''}`, `Take ${n} identical bowls. Stick a label with the coffee name under each one so it cannot be seen from above.${bl.dup ? ' Put one coffee of your choice in two bowls.' : ''}`), BP.under())}
    ${st(2, T('Wsyp kawy i wymieszaj miseczki', 'Add the coffees and shuffle'), T('Do każdej miseczki wsyp zmieloną kawę zgodną z karteczką. Zamknij oczy i zamieniaj miseczki miejscami, aż stracisz rachubę. Zrób to na sucho, przed zalaniem.', 'Put the matching ground coffee in each bowl. Close your eyes and swap the bowls around until you lose track. Do it dry, before adding water.'), BP.mix())}
    ${st(3, T('Postaw litery', 'Set out the letters'), T(`Przed miseczkami, od lewej, połóż litery ${Array.from({length:n}, (_, i) => LET(i)).join(', ')}. Od teraz nie przestawiaj miseczek.`, `From left to right, place the letters ${Array.from({length:n}, (_, i) => LET(i)).join(', ')} in front of the bowls. Do not move the bowls from now on.`), BP.letters())}
    ${st(4, T('Oceń, a potem zajrzyj pod spód', 'Score, then look underneath'), T('Aplikacja poprowadzi Cię przez ocenianie. Na końcu podniesiesz miseczki i wskażesz, która kawa była pod którą literą.', 'The app guides you through scoring. At the end you lift the bowls and say which coffee was under which letter.'), BP.reveal())}</ol>
    <div class="btns">${back}${next(T('Miseczki gotowe, zaczynam', 'Bowls ready, start'), 'blstart')}</div>`); }
  if (bl.step === 1) return h(T('Krok 2 z 2: oddaj telefon', 'Step 2 of 2: hand over the phone'), `${BP.hand()}<p class="lead" style="margin-top:16px">${T('Podaj telefon pomocnikowi i odwróć wzrok od stołu. Dopiero on stuka przycisk poniżej. Zobaczy listę, której na razie nie możesz znać.', 'Give the phone to your helper and look away from the table. Only the helper taps the button below. They will see a list you must not know yet.')}</p><div class="btns">${back}${next(T('Jestem pomocnikiem, pokaż listę', 'I am the helper, show the list'))}</div>`);
  return h(T('Tylko dla pomocnika', 'For the helper only'), `${BP.setup()}<h2>${T('Ustaw miseczki dokładnie tak', 'Set the bowls exactly like this')}</h2><ul class="card ml">${bl.map.map((c, i) => `<li><span class="let" style="flex:none">${LET(i)}</span><b style="flex:1;white-space:normal">${esc(coffeeName(c))}</b></li>`).join('')}</ul>
    <ol class="steps" style="margin-top:16px"><li>${T('Połóż litery od lewej do prawej i postaw za nimi miseczki.', 'Lay the letters from left to right and place the bowls behind them.')}</li><li>${T('Do każdej wsyp kawę z listy. Schowaj torebki.', 'Put the listed coffee in each bowl. Hide the bags.')}</li><li>${T('Stuknij „Gotowe”. Lista zniknie. Potem oddaj telefon i nic nie podpowiadaj.', 'Tap “Done”. The list disappears. Then give the phone back and do not drop any hints.')}</li></ol><div class="btns">${next(T('Gotowe, ukryj listę', 'Done, hide the list'), 'blstart')}</div>`);
}
function blStart() {
  const list = blOk(), n = list.length + (bl.dup ? 1 : 0), {mode, dup, map} = bl;
  guardDraft(() => { newDraft('cupping'); db.draft.coffees = Array.from({length:n}, newCoffee); db.draft.coffees.forEach(c => delete c.pub); db.draft.blind = {mode, dup, list, map:mode === 'helper' ? map : null}; bl = null; openC = -1; save(); stack = [{v:'home'}, {v:'rate'}, {v:'form'}]; render(); scrollTo(0, 0); });
}
const blindBox = d => `<div class="card"><div class="row"><span class="mi">${ic('eye')}</span><div class="grow"><div class="ttl">${T('Nazwy są zakryte', 'The names are hidden')}</div><div class="sub">${T(`Miseczki do oceny: ${d.coffees.map((_, i) => LET(i)).join(', ')}. Oceń każdą cechę po kolei, a na dole ekranu odkryjesz nazwy.`, `Bowls to score: ${d.coffees.map((_, i) => LET(i)).join(', ')}. Score each attribute in turn, then reveal the names at the bottom of the screen.`)}</div></div></div></div>`;
function blReveal() {
  const d = db.draft, no = d.coffees.findIndex(c => !c.scores.overall);
  if (no >= 0) { $('#err').textContent = T(`Kawa ${LET(no)}: zaznacz ocenę całościową, zanim odkryjesz nazwy.`, `Coffee ${LET(no)}: choose an overall score before revealing.`); return; }
  if (d.blind.map) return blOpen(d.blind.map);
  const o = d.blind.list;
  layer(`<h2>${T('Podnieś miseczki', 'Lift the bowls')}</h2>${BP.reveal()}<p class="sub" style="margin-top:10px">${T('Sprawdź karteczkę pod każdą miseczką i wybierz nazwę. Ocen już się nie zmienia.', 'Check the label under each bowl and choose the name. The scores stay as they are.')}</p><div class="fields" style="margin-top:14px">${d.coffees.map((_, i) => `<label class="row"><span class="let">${LET(i)}</span><select class="i grow" data-blmap="${i}"><option value="">${T('Wybierz kawę', 'Choose the coffee')}</option>${o.map((c, j) => `<option value="${j}">${esc(coffeeName(c))}</option>`).join('')}</select></label>`).join('')}</div><p class="err" id="blerr" role="alert" style="margin-top:12px"></p><div class="btns"><button class="btn sec" data-a="close">${T('Jeszcze nie', 'Not yet')}</button><button class="btn" data-a="blassign">${T('Odkryj', 'Reveal')}</button></div>`);
}
function blOpen(map) {
  const d = db.draft; map.forEach((c, i) => Object.assign(d.coffees[i], JSON.parse(JSON.stringify(c)))); d.blind.open = true; d.blind.map = null; save();
  const same = []; d.coffees.forEach((c, i) => { const j = d.coffees.findIndex((x, k) => k < i && (c.bag ? x.bag === c.bag : sameCoffee(x, c))); if (j >= 0) same.push([j, i]); });
  const rank = [...d.coffees.keys()].sort((a, b) => d.coffees[b].scores.overall - d.coffees[a].scores.overall);
  rerenderForm();
  layer(`<h2>${T('To były te kawy', 'Here they are')}</h2><ul class="ml">${rank.map(i => `<li><span class="let" style="flex:none">${LET(i)}</span><b style="flex:1;white-space:normal">${esc(coffeeName(d.coffees[i]))}</b>${cupBadge(d.coffees[i].scores.overall)}</li>`).join('')}</ul>${same.map(([a, b]) => { const x = d.coffees[a].scores.overall, y = d.coffees[b].scores.overall, q = Math.abs(x - y); return `<p class="note" style="margin-top:12px">${T(`Miseczki ${LET(a)} i ${LET(b)} to ta sama kawa. Oceny całościowe: ${x} i ${y}. `, `Bowls ${LET(a)} and ${LET(b)} were the same coffee. Overall scores: ${x} and ${y}. `)}${q <= 1 ? T('Bardzo równo!', 'Very consistent!') : T('Spora różnica. Pomaga spokojniejsze tempo i woda między łykami.', 'Quite a gap. A calmer pace and water between sips help.')} ${T('W rankingu zapisze się pierwsza z nich.', 'The first one goes into the ranking.')}</p>`; }).join('')}<button class="btn" style="margin-top:16px" data-a="close">${T('Zobacz i zapisz', 'Review and save')}</button>`);
}

/* ---------- karta kawy: obrazek do wysłania ---------- */
let cardO = {photo:true, notes:false, price:false}, cardBlob = null, cardN = 0;
function cardView(s) {
  const e = db.entries.find(x => x.id === s.id); if (!e) return '';
  const c = (k, n) => `<label class="ck"><input type="checkbox" data-card="${k}" ${cardO[k] ? 'checked' : ''}><span>${n}</span></label>`, txt = Object.values(e.notes || {}).some(Boolean);
  setTimeout(() => cardDraw(e), 0);
  return head(T('Karta kawy', 'Coffee card'), T('Obrazek z oceną, gotowy do wysłania', 'A picture of your rating, ready to send'), {seed:43}) + `<div class="wrap two"><div class="cardpv" id="cpv" role="img" aria-label="${T('Podgląd karty', 'Card preview')}"></div><div class="stack">
  <div class="card cks">${e.photo ? c('photo', T('Zdjęcie', 'Photo')) : ''}${txt ? c('notes', T('Moje notatki', 'My comments')) : ''}${e.price != null ? c('price', T('Cena', 'Price')) : ''}</div>
  <button class="btn" data-a="cardsend">${T('Wyślij', 'Send')}</button>${native ? '' : `<button class="btn sec" data-a="cardsave">${T('Zapisz obrazek', 'Save picture')}</button>`}</div></div>`;
}
const wrapT = (g, t, w, max) => { const o = []; let l = ''; for (const x of String(t).split(/\s+/)) { let y = l ? l + ' ' + x : x; if (g.measureText(y).width > w && l) { o.push(l); y = x; } while (g.measureText(y).width > w && y.length > 1) { let k = y.length; while (k > 1 && g.measureText(y.slice(0, k)).width > w) k--; o.push(y.slice(0, k)); y = y.slice(k); } l = y; } if (l) o.push(l); if (o.length > max) { o.length = max; while (o[max - 1] && g.measureText(o[max - 1] + '…').width > w) o[max - 1] = o[max - 1].slice(0, -1); o[max - 1] += '…'; } return o; };
async function cardDraw(e) {
  const me = ++cardN, W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  try { await Promise.all(['Corben', 'Figtree'].flatMap(f => ['Aż', 'ąęłśŻ'].map(t => document.fonts.load(`40px ${f}`, t)))); } catch (x) {}
  let img = null;
  if (cardO.photo && e.photo) try { const u = native ? native.photo64 && 'data:image/jpeg;base64,' + native.photo64(e.photo) : PH.url(e.photo); img = new Image(); img.src = u; await img.decode(); } catch (x) { img = null; }
  if (me !== cardN) return;
  const M = 72, C = {bg:'#f5ece0', foam:'#fffaf3', esp:'#2f1c14', soft:'#77594a', latte:'#e6d3bb', roast:'#6b412b', red:'#a23b2a'}, top = img ? 490 : 400;
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H); g.fillStyle = C.esp; g.fillRect(0, 0, W, top);
  if (img) { const k = Math.max(W / img.naturalWidth, top / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k; g.save(); g.beginPath(); g.rect(0, 0, W, top); g.clip(); g.drawImage(img, (W - w) / 2, (top - h) / 2, w, h); const s = g.createLinearGradient(0, 0, 0, 190); s.addColorStop(0, 'rgba(47,28,20,.72)'); s.addColorStop(1, 'rgba(47,28,20,0)'); g.fillStyle = s; g.fillRect(0, 0, W, 190); g.restore(); }
  else { g.strokeStyle = '#7d5a42'; g.lineWidth = 4; [[180, 250, 20], [250, 200, 11], [820, 180, 26], [900, 260, 14], [560, 220, 16], [400, 270, 9], [690, 280, 10]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }); }
  g.fillStyle = C.bg; let r = 71; for (let x = -10; x < W + 60;) { r = (r * 37 + 11) % 101; const q = 26 + r * .36; g.beginPath(); g.arc(x, top + 6, q, 0, 7); g.fill(); x += q * 1.2; } g.fillRect(0, top + 4, W, 60);
  g.fillStyle = C.foam; g.font = '44px Corben'; g.fillText('KAWAPOL', M, 98);
  let y = top + (img ? 112 : 128); const S = 206, bx = W - M - S / 2, by = top + 128;
  g.fillStyle = C.latte; g.beginPath(); g.arc(bx, by, S / 2, 0, 7); g.fill(); g.fillStyle = '#c08648'; g.beginPath(); g.arc(bx, by, S * .41, 0, 7); g.fill(); g.fillStyle = '#4a2b1c'; g.beginPath(); g.arc(bx, by, S * .355, 0, 7); g.fill();
  g.fillStyle = C.foam; g.textAlign = 'center'; g.font = '700 92px Figtree'; g.fillText(e.scores.overall ?? '–', bx, by + 32); g.fillStyle = C.soft; g.font = '600 27px Figtree'; g.fillText(T('ocena 1–9', 'score 1–9'), bx, by + S / 2 + 40);
  const av = autoAvg(e.scores); if (av) g.fillText(T('średnia ', 'average ') + nf1(av.v), bx, by + S / 2 + 76); g.textAlign = 'left';
  const tw = W - 2 * M - S - 40; g.fillStyle = C.esp; g.font = '58px Corben'; for (const l of wrapT(g, coffeeName(e), tw, 3)) { g.fillText(l, M, y); y += 74; }
  g.fillStyle = C.soft; g.font = '500 34px Figtree'; y += 2; const sub = e.name ? [e.roastery, [e.origin, e.process].filter(Boolean).join(', ')] : [e.roastery]; for (const t of sub.filter(Boolean)) for (const l of wrapT(g, t, tw, 2)) { g.fillText(l, M, y); y += 45; }
  y = Math.max(y + 22, by + S / 2 + 118);
  const keys = [...new Set(['taste', ...GROUPS.map(x => x.id)].flatMap(k => (e.desc || {})[k] || []))].filter(k => KEYMAP[k]).slice(0, 8), foot = H - 150;
  let x = M; g.font = '600 32px Figtree';
  for (const k of keys) { const t = tr(KEYMAP[k]), w = g.measureText(t).width + 82; if (x + w > W - M) { x = M; y += 76; } if (y + 62 > foot) break; g.fillStyle = C.foam; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, 62, 31) : g.rect(x, y, w, 62); g.fill(); g.fillStyle = KEYMAP[k][2]; g.beginPath(); g.arc(x + 32, y + 31, 11, 0, 7); g.fill(); g.fillStyle = C.esp; g.fillText(t, x + 54, y + 42); x += w + 14; }
  if (keys.length) y += 62 + 72; else y += 40;
  const nt = cardO.notes ? Object.values(e.notes || {}).map(s => String(s || '').trim()).filter(Boolean).join(' ') : '', facts = [e.kind === 'cupping' ? e.blind ? T('Ślepy cupping', 'Blind cupping') : 'Cupping' : tr(METHODS[e.method]) + (e.method === 'milk' && DRINKS[e.drink] ? ': ' + tr(DRINKS[e.drink].name) : ''), e.roastDate && daysBetween(e.roastDate, e.date) >= 0 && T(`${plDays(daysBetween(e.roastDate, e.date))} od palenia`, `${plDays(daysBetween(e.roastDate, e.date))} off roast`), cardO.price && e.price != null && `${money(e.price)} ${e.cur}${e.pack ? ' / ' + uCoffee(e.pack) : ''}`].filter(Boolean).join('  ·  ');
  if (nt) { g.fillStyle = C.roast; g.font = '500 34px Figtree'; const n = Math.floor((foot - y) / 46); if (n > 0) for (const l of wrapT(g, '„' + nt + '”', W - 2 * M, Math.min(n, 5))) { g.fillText(l, M, y); y += 46; } }
  else if (foot - y > 175) { const P = PARTS.filter(a => e.scores[a]), cw = (W - 2 * M - 50) / 2, rows = Math.ceil(P.length / 2), rh = Math.min(68, Math.floor((foot - y + 44) / 4)); P.slice(0, rows * 2).forEach((a, i) => { const px = M + (i % 2) * (cw + 50), py = y + Math.floor(i / 2) * rh; g.fillStyle = C.esp; g.font = '600 28px Figtree'; g.fillText(tr(ATTRS[a]), px, py); g.textAlign = 'right'; g.fillText(e.scores[a], px + cw, py); g.textAlign = 'left'; for (let j = 0; j < 9; j++) { g.fillStyle = j < e.scores[a] ? C.roast : C.latte; g.fillRect(px + j * (cw + 5) / 9, py + 13, (cw + 5) / 9 - 5, 11); } }); }
  g.fillStyle = C.latte; g.fillRect(M, H - 126, W - 2 * M, 3); g.fillStyle = C.soft; g.font = '600 31px Figtree'; g.fillText(wrapT(g, facts, W - 2 * M - 230, 1)[0] || '', M, H - 68); g.textAlign = 'right'; g.fillText(fDate(e.date), W - M, H - 68); g.textAlign = 'left';
  cardBlob = null; cv.toBlob(b => { if (me === cardN) cardBlob = b; }, 'image/png');
  const pv = $('#cpv'); if (pv) { cv.dataset.name = coffeeName(e); pv.replaceChildren(cv); }
}
const cardFile = () => { const cv = $('#cpv canvas'); return `KAWAPOL ${(cv ? cv.dataset.name : '').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 50)}.png`; };
function cardSave() { if (!cardBlob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(cardBlob); a.download = cardFile(); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
async function cardSend() {
  const cv = $('#cpv canvas'); if (!cv || !cardBlob) return;
  if (native) { if (!native.shareImage || !native.shareImage(cv.toDataURL('image/png').split(',')[1])) toast(T('Nie udało się udostępnić', 'Could not share')); return; }
  const f = new File([cardBlob], cardFile(), {type:'image/png'});
  if (navigator.canShare && navigator.canShare({files:[f]})) try { return await navigator.share({files:[f]}); } catch (e) { if (e.name === 'AbortError') return; }
  cardSave(); toast(T('Obrazek zapisany w pobranych plikach', 'Picture saved to your downloads'));
}

/* ---------- akcje ---------- */
const bagEdit = b => { const f = () => { db.bdraft = JSON.parse(JSON.stringify(b)); save(); go('bagedit'); }; db.bdraft && db.bdraft.id !== b.id ? confirmBox(T('Masz niedokończoną kawę', 'You have an unfinished coffee'), T('Zaczynając nową, stracisz szkic.', 'Starting a new one discards the draft.'), T('Zacznij nową', 'Start new'), f) : f(); };
Object.assign(ACT2, {
  newbag() { bagEdit(newBag()); }, editbag(d) { bagEdit(bagOf(d.id)); }, bdst(d) { db.bdraft.st = d.v; keepRender(); },
  bdiscard() { confirmBox(T('Odrzucić zmiany?', 'Discard changes?'), T('Tego nie da się cofnąć.', 'This cannot be undone.'), T('Odrzuć', 'Discard'), () => { db.bdraft = null; save(); PH.gc(); pop(); }); },
  bsave() {
    const b = db.bdraft, old = bagOf(b.id); if (!(b.name || b.roastery || b.origin)) { $('#err').textContent = T('Wpisz nazwę, palarnię albo pochodzenie.', 'Add a name, roastery or origin.'); return; }
    if (askSimilar(b)) return; delete b.simOk;
    if (!old) b.left = b.pack ?? null; else if (old.pack !== b.pack) b.left = b.pack == null ? null : Math.max(0, b.pack - ((old.pack ?? b.pack) - (old.left ?? old.pack ?? b.pack)));
    const prev = db.shelf; db.shelf = db.shelf.filter(x => x.id !== b.id).concat(b); db.bdraft = null;
    if (!save()) { db.shelf = prev; db.bdraft = b; $('#err').textContent = T('Nie udało się zapisać. Sprawdź wolne miejsce w telefonie.', 'Could not save. Check free space on your phone.'); return; }
    PH.gc(); stack = [{v:'home'}, {v:'shelf'}, {v:'bag', id:b.id}]; render(); scrollTo(0, 0); toast(T('Zapisano', 'Saved'));
  },
  delbag(d) { confirmBox(T('Usunąć z półki?', 'Remove from the shelf?'), T('Oceny tej kawy zostaną.', 'Your ratings of this coffee stay.'), T('Usuń', 'Remove'), () => { db.shelf = db.shelf.filter(b => b.id !== d.id); if (opt().bag === d.id) opt().bag = ''; save(); PH.gc(); pop(); toast(T('Usunięto', 'Removed')); }); },
  bagst(d) { const b = bagOf(d.id); b.st = d.v; if (d.v === 'done' && opt().bag === b.id) opt().bag = ''; keepRender(); },
  brewbag(d) { opt().bag = d.id; const b = bagOf(d.id); if (b.st === 'sealed') b.st = 'open'; save(); recTab = 'coffee'; go('methods'); toast(T('Teraz wybierz przepis', 'Now choose a recipe')); },
  ratebag(d) { guardDraft(() => { openC = 0; newDraft('single'); fillBag(db.draft.coffees[0], bagOf(d.id)); save(); go('form'); }); },
  bagfrom() { const l = unshelved().slice(0, 30); layer(`<h2>${T('Którą kawę masz w domu?', 'Which coffee do you have?')}</h2><div class="stack" style="margin-top:12px">${l.map(e => `<button class="card" data-a="bagentry" data-id="${e.id}"><div class="ttl">${esc(coffeeName(e))}</div><div class="sub">${esc(coffeeSub(e))}</div></button>`).join('')}</div>`); },
  bagentry(d) { const e = db.entries.find(x => x.id === d.id), b = newBag(); BAGF.forEach(k => { if (e[k] != null) b[k] = e[k]; }); closeLayer(); bagEdit(b); },
  gmuse(d) { grSave(grKey(rec(d.id)), d.v, (curBag() && coffeeName(curBag())) || ''); keepRender(); },
  fltopen() { fltOpen = !fltOpen; keepRender(); }, fltclear() { flt = {q:'', country:'', process:'', roastery:'', method:'', grinder:''}; keepRender(); },
  rectab(d) { recTab = d.v; render(); }, teahome() { recTab = 'tea'; tab('methods'); },
  mixsave() {
    const r = calcWater(wc(), curWater()); if (r.bad) return;
    layer(`<h2>${T('Zapisz tę wodę', 'Save this water')}</h2><p class="sub">${T('Potem wybierzesz ją przy parzeniu i ocenianiu.', 'You can then pick it when brewing and rating.')}</p><label class="f" style="margin-top:14px"><span>${T('Nazwa', 'Name')}</span><input class="i" id="mixn" maxlength="60" value="${esc(wc().norm === 'own' ? T('Moja mieszanka', 'My mix') : tr(NORMS[wc().norm].n))}" autocomplete="off"></label><p class="err" id="mixe" role="alert"></p><div class="btns"><button class="btn sec" data-a="close">${T('Anuluj', 'Cancel')}</button><button class="btn" data-a="mixok">${T('Zapisz', 'Save')}</button></div>`);
  },
  mixok() { const n = $('#mixn').value.trim(); if (!n) { $('#mixe').textContent = T('Wpisz nazwę.', 'Enter a name.'); return; } const g = calcWater(wc(), curWater()).got, R = x => Math.round(x * 10) / 10; if ((db.waters || []).some(w => w.name === n)) { $('#mixe').textContent = T('Masz już wodę o tej nazwie.', 'You already have a water with this name.'); return; } db.mixes = db.mixes.filter(m => m.name !== n).concat({id:'m' + uid(), name:n, mg:R(g.mg), ca:R(g.ca), kh:R(g.kh)}); closeLayer(); waterRedraw(); toast(T('Zapisano', 'Saved')); },
  mixdel(d) { const m = db.mixes.find(x => x.id === d.id); confirmBox(T('Usunąć tę wodę?', 'Delete this water?'), esc(m.name), T('Usuń', 'Delete'), () => { db.mixes = db.mixes.filter(x => x !== m); waterRedraw(); }); },
  blind() { bl = blNew(); go('blind'); }, blmode(d) { bl.mode = d.v; bl.step = 0; render(); scrollTo(0, 0); },
  blstep(d) {
    const v = +d.v; if (v < 0 && bl.step === 0) { bl.mode = null; render(); return scrollTo(0, 0); }
    if (v > 0 && bl.step === 0) { const l = blOk().map(c => low(coffeeName(c)).trim()); if (l.length < 2) { $('#err').textContent = T('Wpisz przynajmniej dwie kawy.', 'Enter at least two coffees.'); return; } if (new Set(l).size < l.length) { $('#err').textContent = T('Dwie kawy mają tę samą nazwę. Dopisz coś, żeby je odróżnić.', 'Two coffees have the same name. Add something to tell them apart.'); return; } }
    bl.step += v; if (bl.step === 2) { const l = blOk(); bl.map = mixUp(bl.dup ? [...l, mixUp(l)[0]] : l); } render(); scrollTo(0, 0);
  },
  bladd() { bl.list.push({}); keepRender(); }, bldel(d) { bl.list.splice(+d.i, 1); keepRender(); }, blstart:blStart, blreveal:blReveal,
  blassign() {
    const v = $$('[data-blmap]').map(s => s.value), d = db.draft, l = d.blind.list; if (v.some(x => x === '')) { $('#blerr').textContent = T('Wybierz kawę dla każdej litery.', 'Choose a coffee for every letter.'); return; }
    const miss = l.findIndex((_, j) => !v.includes(String(j))); if (miss >= 0) { $('#blerr').textContent = T(`Brakuje: ${coffeeName(l[miss])}.`, `Missing: ${coffeeName(l[miss])}.`); return; }
    closeLayer(); blOpen(v.map(j => l[+j]));
  },
  card(d) { cardO = {photo:true, notes:false, price:false}; go('card', {id:d.id}); }, cardsend:cardSend, cardsave:cardSave
});
let recTab = 'coffee';
document.addEventListener('input', e => {
  const t = e.target, D = t.dataset;
  if (D.bk) { const b = db.bdraft; b[D.bk] = D.bk === 'price' ? dec(t.value) : D.bk === 'pack' ? (g => g == null ? null : db.set.dose === 'oz' ? g * 28.3495 : g)(dec(t.value)) : t.value; $('#err').textContent = ''; }
  else if (D.bagleft) { const b = bagOf(D.bagleft), g = dec(t.value); b.left = g == null ? null : db.set.dose === 'oz' ? g * 28.3495 : g; }
  else if (D.gm) grSave(grKey(rec(D.gm)), t.value, (curBag() && coffeeName(curBag())) || '');
  else if (D.used) { const b = brew && bagOf(brew.bag), g = dec(t.value); if (!b || g == null) return; brew.used = db.set.dose === 'oz' ? g * 28.3495 : g; b.left = Math.max(0, Math.round((brew.before - brew.used) * 10) / 10); $('#usedn').textContent = usedNote(b); logGrams(brew.used); }
  else if (D.flt === 'q') { flt.q = t.value; $('#rl').innerHTML = rankList(); $('#fc').innerHTML = fltCount(); return; }
  else if (D.bln) { bl.list[+D.bln] = {name:t.value.slice(0, 80)}; return; }
  else return;
  clearTimeout(saveT); saveT = setTimeout(save, 250);
});
document.addEventListener('change', e => {
  const t = e.target, D = t.dataset;
  if (D.again) { bagOf(D.again).again = t.checked; save(); }
  else if (D.bagsel != null) { const c = db.draft.coffees[+D.bagsel], b = bagOf(t.value); if (b) fillBag(c, b); else { BAGF.forEach(k => delete c[k]); delete c.bag; } openC = +D.bagsel; save(); rerenderForm(); }
  else if (D.watersel) { const d = db.draft; d.wOther = t.value === '__other'; d.waterName = d.wOther ? '' : t.value; save(); rerenderForm(); if (d.wOther) { const x = $('[data-k=waterName]'); if (x) x.focus({preventScroll:true}); } }
  else if (D.flt && D.flt !== 'q') { flt[D.flt] = t.value; keepRender(); }
  else if (D.blb) { const b = bagOf(t.value); bl.list[+D.blb] = b ? fillBag({}, b) : {}; keepRender(); }
  else if (D.bldup) bl.dup = t.checked;
  else if (D.card) { cardO[D.card] = t.checked; cardDraw(db.entries.find(x => x.id === cur().id)); }
});
