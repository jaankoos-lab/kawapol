/* KAWAPOL 1.8 – konto (opcjonalne), te same dane na każdym urządzeniu, wspólny ranking i baza kaw.
   Rozmawia z Firebase zwykłymi zapytaniami REST, bez dodatkowych bibliotek. Bez konta nic nie wychodzi z urządzenia. */
'use strict';
const FB = Object.assign({key:'AIzaSyDNHdf-koFcwUBcvEdKzkutB-VaFDO1uvc', project:'kawapol', auth:'https://identitytoolkit.googleapis.com/v1/', token:'https://securetoken.googleapis.com/v1/token', store:'https://firestore.googleapis.com/v1/', page:'https://jaankoos-lab.github.io/kawapol/'}, window.KAWAPOL_FB);
const DOCS = `projects/${FB.project}/databases/(default)/documents`;
const N0 = () => ({uid:null, auth:null, me:null, owner:false, members:[], ratings:{}, cats:{}, at:{}, base:{}, ph:{}, pub:{}, last:0, lv:1});
let net = N0();
const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
const norm = s => String(s || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const enc = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'boolean' ? {booleanValue:v} : {stringValue:String(v)}]));
const dcd = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, v.stringValue ?? v.booleanValue ?? v.timestampValue ?? null]));
const B64 = /^[A-Za-z0-9+/=]+$/;

/* ---------- sieć: w Androidzie przez most, w przeglądarce fetch ---------- */
const httpWait = {}; let httpN = 0;
window.kawapolHttp = (id, status, body) => { const f = httpWait[id]; delete httpWait[id]; if (f) f({status, body}); };
async function http(method, url, body, token, form) {
  const type = form ? 'application/x-www-form-urlencoded' : 'application/json', data = body == null ? null : form ? body : JSON.stringify(body); let r;
  if (native) { if (!native.http) throw {net:1}; r = await new Promise(ok => { const id = ++httpN; httpWait[id] = ok; setTimeout(() => window.kawapolHttp(id, 0, ''), 60000); native.http(id, method, url, data || '', type, token || ''); }); }
  else try { const x = await fetch(url, {method, body:data, headers:{...(data ? {'Content-Type':type} : {}), ...(token ? {Authorization:'Bearer ' + token} : {})}, signal:AbortSignal.timeout ? AbortSignal.timeout(60000) : undefined}); r = {status:x.status, body:await x.text()}; } catch (e) { r = {status:0}; }
  if (!r.status) throw {net:1};
  let j = null; try { j = JSON.parse(r.body); } catch (e) {}
  const er = Array.isArray(j) ? j[0] && j[0].error : j && j.error;
  if (r.status >= 400 || er) throw {status:r.status, code:String(er && (er.message || er) || ''), kind:er && er.status || ''};
  return j;
}
const authCall = (m, b) => http('POST', `${FB.auth}accounts:${m}?key=${FB.key}`, b);
let idTok = null, idExp = 0;
async function token(force) {
  if (!force && idTok && Date.now() < idExp - 3e5) return idTok;
  if (!net.auth) throw {out:1};
  let r; try { r = await http('POST', `${FB.token}?key=${FB.key}`, 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(net.auth.rt), null, true); }
  catch (e) { if (/TOKEN_EXPIRED|INVALID_REFRESH_TOKEN|USER_NOT_FOUND|USER_DISABLED|INVALID_GRANT_TYPE|MISSING_REFRESH_TOKEN/.test(e.code || '')) { NET.drop(); throw {out:1}; } throw e; }
  idTok = r.id_token; idExp = Date.now() + (+r.expires_in || 3600) * 1000; if (net.auth) { net.auth.rt = r.refresh_token; NET.store(); } return idTok;
}
async function fs(method, path, body) { const go = async f => http(method, FB.store + path, body, await token(f)); try { return await go(); } catch (e) { if (e.status === 401) return go(true); throw e; } }
const getDoc = async p => { try { return dcd((await fs('GET', `${DOCS}/${p}`)).fields); } catch (e) { if (e.status === 404 && !/does not exist/i.test(e.code)) return null; throw e; } };
const W = {
  set:(p, o, stamp = true) => ({update:{name:`${DOCS}/${p}`, fields:enc(o)}, ...(stamp ? {updateTransforms:[{fieldPath:'s', setToServerValue:'REQUEST_TIME'}]} : {})}),
  mask:(p, o) => ({update:{name:`${DOCS}/${p}`, fields:enc(o)}, updateMask:{fieldPaths:Object.keys(o)}, updateTransforms:[{fieldPath:'s', setToServerValue:'REQUEST_TIME'}]}),
  del:p => ({delete:`${DOCS}/${p}`})
};
/* reguły sprawdzają członkostwo przy każdym zapisie, a Firestore ma na to limit 20 sprawdzeń w paczce */
const CH = 18;
const commit = writes => fs('POST', `${DOCS}:commit`, {writes});
/* pobiera dokumenty zmienione od ostatniego razu; mały zapas czasu, bo zapisy mogą się minąć */
async function pull(parent, col, key, page, cb) {
  let last = null, max = net.at[key] || '';
  const from = max ? new Date(Date.parse(max) - 15000).toISOString() : '';
  for (;;) {
    const q = {from:[{collectionId:col}], orderBy:[{field:{fieldPath:'s'}, direction:'ASCENDING'}, {field:{fieldPath:'__name__'}, direction:'ASCENDING'}], limit:page};
    if (from) q.where = {fieldFilter:{field:{fieldPath:'s'}, op:'GREATER_THAN_OR_EQUAL', value:{timestampValue:from}}};
    if (last) q.startAt = {values:[{timestampValue:last.s}, {referenceValue:last.name}], before:false};
    const r = (await fs('POST', `${DOCS}${parent}:runQuery`, {structuredQuery:q}) || []).filter(x => x.document);
    for (const {document:d} of r) { const o = dcd(d.fields), id = d.name.split('/').pop(); last = {s:o.s, name:d.name}; if (!max || Date.parse(o.s) > Date.parse(max)) max = o.s; cb(id, o); }
    if (r.length < page) break;
  }
  net.at[key] = max;
}
async function listAll(parent, col, fields) {
  const o = []; let t = '';
  do { const r = await fs('GET', `${DOCS}${parent}/${col}?pageSize=200${fields ? '&mask.fieldPaths=' + fields : ''}${t ? '&pageToken=' + encodeURIComponent(t) : ''}`) || {}; (r.documents || []).forEach(d => o.push({id:d.name.split('/').pop(), ...dcd(d.fields)})); t = r.nextPageToken || ''; } while (t);
  return o;
}

/* ---------- co jest moje: każda ocena, torebka i przepis to osobny dokument ---------- */
const LISTS = {e:'entries', b:'shelf', r:'recipes', x:'mixes', w:'waters', l:'log'};
function items() {
  const o = {}; for (const p in LISTS) (db[LISTS[p]] || []).forEach(x => o[p + '_' + x.id] = JSON.stringify(x));
  o.one_set = JSON.stringify({set:db.set, last:db.last, doses:db.doses, wc:db.wc, gear:db.gear, opt:db.opt}); o.one_grinds = JSON.stringify(db.grinds); return o;
}
function applyItem(id, j) {
  if (id === 'one_set') { if (!j) return; const d = JSON.parse(j); db.set = fixSet({...DEF, ...d.set}); ['last', 'doses'].forEach(k => db[k] = d[k] || {}); ['wc', 'gear', 'opt'].forEach(k => db[k] = d[k] || null); return; }
  if (id === 'one_grinds') { if (j) { const g = JSON.parse(j); db.grinds = net.base[id] ? g : g.concat(db.grinds.filter(x => !g.some(y => y.g === x.g && y.r === x.r && y.b === x.b))); } return; }
  const k = LISTS[id[0]]; if (!k || id[1] !== '_') return;
  const x = j ? JSON.parse(j) : null, l = db[k] ||= [], i = l.findIndex(y => y.id === id.slice(2)); if (x && id[0] === 'e') migrate(x);
  if (x) i < 0 ? l.push(x) : l[i] = x; else if (i >= 0) l.splice(i, 1);
}
const localOf = id => items()[id];
const wipe = () => { Object.assign(db, {entries:[], shelf:[], recipes:[], mixes:[], grinds:[], log:[], since:today(), waters:null, wc:null, gear:null, opt:null, doses:{}, last:{}, draft:null, bdraft:null, rdraft:null}); };
const b64of = id => { const s = native ? native.photo64(id) : (PH.mem[id] || '').split(',')[1]; return s && B64.test(s) ? s : ''; };
async function resize(b, max, q) { const i = new Image(); i.src = 'data:image/jpeg;base64,' + b; await i.decode(); return shrink(i, max, q); }
async function putPhoto(id, b) { if (!B64.test(b || '')) return false; return PH.put(id, b) && PH.put(id + '_t', await resize(b, 220, .82)); }

/* ---------- synchronizacja ---------- */
const NET = {
  busy:false, again:false, err:'', state:'', timer:null, code:'',
  avail:() => !window.KAWAPOL_PREVIEW && (!native || !!native.http),
  on:() => !!(net.auth && net.me), logged:() => !!net.auth, open:() => NET.on() && net.me.vis === 'friends',
  load() { try { const r = native ? native.loadNet && native.loadNet() : localStorage.getItem('kawapol-net'); if (r) { const o = JSON.parse(r); net = {...N0(), ...o}; if (!o.lv) { net.lv = 1; net.at.items = ''; } } } catch (e) {} },
  store() { const s = JSON.stringify(net); try { native ? native.saveNet && native.saveNet(s) : localStorage.setItem('kawapol-net', s); } catch (e) {} },
  touch() { if (!NET.logged() || NET.busy === 'apply') return; clearTimeout(NET.timer); NET.timer = setTimeout(() => NET.sync(), 3500); },
  /* wygasła sesja: dane zostają, trzeba się tylko zalogować ponownie */
  drop() { idTok = null; idExp = 0; Object.assign(net, {auth:null, me:null, owner:false, members:[], ratings:{}, cats:{}}); delete net.at.ratings; delete net.at.cats; NET.store(); PH.gc(); rkMode = 'mine'; },
  start() { if (!NET.avail()) return; NET.load(); const run = () => NET.logged() && NET.sync(true); (PH.ready || Promise.resolve()).then(run); addEventListener('online', run); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - net.last > 6e4) run(); }); },
  async sync(full) {
    if (!NET.logged()) return; if (NET.busy) { NET.again = true; return; }
    NET.busy = true; NET.err = ''; NET.paint(); const before = net.uid; let changed = false;
    try {
      const social = full || Date.now() - (net.soc || 0) > 6e4;
      if (social || !net.me) { net.me = await getDoc('members/' + net.uid); if (!net.me) { net.members = []; throw {nomem:1}; } net.owner = ((await getDoc('config/app')) || {}).owner === net.uid; net.members = (await listAll('', 'members')).map(m => ({id:m.id, nick:String(m.nick || '').slice(0, 24), vis:m.vis})); }
      if (await NET.syncItems()) changed = true;
      if (social) { if (await NET.pullShared()) changed = true; net.soc = Date.now(); }
      if (await NET.publishCats()) { changed = true; await NET.syncItems(); }
      await NET.publishRatings();
      if (await NET.syncPhotos()) changed = true;
      if (net.uid === before) net.last = Date.now();
    } catch (e) { NET.err = e; if (e.nomem) { Object.assign(net, {me:null, owner:false, members:[], ratings:{}, cats:{}}); delete net.at.ratings; delete net.at.cats; rkMode = 'mine'; } if (e.out) toast(T('Zaloguj się ponownie w Ustawieniach → Konto', 'Sign in again in Settings → Account')); if (!(e.net || e.out || e.nomem || e.status)) console.warn('sync', e && e.message); }
    NET.busy = false; NET.store(); NET.paint(); if (changed) NET.refresh();
    if (NET.again) { NET.again = false; NET.touch(); }
  },
  async syncItems() {
    const U = 'users/' + net.uid, got = {}; let ch = false;
    const cnt = (o, re) => Object.keys(o).filter(k => re.test(k)).length, lost = re => !cnt(items(), re) && cnt(net.base, re) > 3;
    if (lost(/^[ebr]_/) || lost(/^l_/)) { net.base = {}; net.at.items = ''; }   // dane lokalne zniknęły: odtwórz z konta, nie kasuj w chmurze
    await pull('/' + U, 'items', 'items', 200, (id, o) => { got[id] = o; });
    NET.busy = 'apply'; const loc = items();
    for (const id in got) {
      const o = got[id], j = o.d ? null : o.j, rh = o.d ? '' : hash(o.j), base = net.base[id], lh = loc[id] === undefined ? '' : hash(loc[id]);
      if (base ? base[1] === rh : o.d) continue;
      if (base && lh !== base[0] && lh !== rh && !(lh === '' && j)) { net.base[id] = [base[0], rh]; continue; }   // zmiana po obu stronach: zostaje ta z tego urządzenia
      if (lh === rh && lh) { net.base[id] = [lh, rh]; continue; }
      try { applyItem(id, j); } catch (e) { continue; }
      const now = localOf(id); if (now === undefined) delete net.base[id]; else net.base[id] = [hash(now), rh]; ch = true;
    }
    if (ch) save(); NET.busy = true;
    const now = items(), out = [];
    for (const id in now) { const h = hash(now[id]); if (!net.base[id] || net.base[id][0] !== h) out.push([id, now[id], h]); }
    for (const id in net.base) if (now[id] === undefined) out.push([id, null, '']);
    for (let i = 0; i < out.length; i += CH) { const p = out.slice(i, i + CH); await commit(p.map(([id, j]) => W.set(`${U}/items/${id}`, j == null ? {j:'', d:true} : {j, d:false}))); p.forEach(([id, j, h]) => { if (j == null) delete net.base[id]; else net.base[id] = [h, h]; }); NET.store(); }
    return ch;
  },
  async syncPhotos() {
    const used = [...PH.used()].filter(k => !/_t$|^k/.test(k)), P = `users/${net.uid}/photos/`; let ch = false; net.miss ||= {};
    for (const id of used) {
      if (net.ph[id]) continue; const b = b64of(id);
      if (b) { let s = await resize(b, 1000, .72); if (s.length > 9e5) s = await resize(b, 700, .6); await commit([W.set(P + id, {b:s}, false)]); net.ph[id] = 1; }
      else { if (Date.now() - (net.miss[id] || 0) < 6e4) continue; const d = await getDoc(P + id); if (d && await putPhoto(id, d.b)) { net.ph[id] = 1; delete net.miss[id]; ch = true; } else net.miss[id] = Date.now(); }
      NET.store();
    }
    const u = new Set(used), gone = Object.keys(net.ph).filter(id => !u.has(id));
    for (let i = 0; i < gone.length; i += CH) { const p = gone.slice(i, i + CH); await commit(p.map(id => W.del(P + id))); p.forEach(id => delete net.ph[id]); }
    return ch;
  },
  async pullShared() {
    let ch = false;
    await pull('', 'ratings', 'ratings', 200, (id, o) => { if (o.uid === net.uid) { if (o.d) delete net.pub[id]; else net.pub[id] = hash(o.j); return; } const r = o.d ? null : cleanRating(id, o); if (r) net.ratings[id] = r; else delete net.ratings[id]; ch = true; });
    await pull('', 'coffees', 'cats', 60, (id, o) => { if (!/^\w{1,40}$/.test(id)) return; if (o.d) { if (net.cats[id]) { delete net.cats[id]; ch = true; } return; } const c = cleanCat(o); if (JSON.stringify(net.cats[id]) !== JSON.stringify(c)) { net.cats[id] = c; ch = true; if (c.t) PH.put('k' + id + '_t', o.t); } });
    return ch;
  },
  async publishRatings() {
    const want = {}; if (NET.open()) db.entries.filter(e => !e.priv).forEach(e => want[net.uid + '_' + e.id] = JSON.stringify(pubRating(e)));
    const out = []; for (const id in want) if (net.pub[id] !== hash(want[id])) out.push([id, want[id]]); for (const id in net.pub) if (!want[id]) out.push([id, null]);
    for (let i = 0; i < out.length; i += CH) { const p = out.slice(i, i + CH); await commit(p.map(([id, j]) => W.set('ratings/' + id, {uid:net.uid, j:j || '', d:!j}))); p.forEach(([id, j]) => { if (j) net.pub[id] = hash(j); else delete net.pub[id]; }); }
  },
  async publishCats() {
    let ch = false;
    for (const c of [...db.shelf, ...db.entries]) {
      if (!c.pub || c.cat || !c.name || c.bag) continue; const id = catId(c), old = await getDoc('coffees/' + id);
      if (old && old.d) { delete c.pub; ch = true; continue; }
      if (!old) { const b = c.photo ? b64of(c.photo) : '', o = {uid:net.uid, j:JSON.stringify(catData(c)), t:b ? await resize(b, 200, .7) : '', d:false}, w = [W.set('coffees/' + id, o)]; if (b) w.push(W.set('pics/' + id, {uid:net.uid, b:await resize(b, 1000, .72)}, false)); await commit(w); net.cats[id] = cleanCat(o); if (o.t) PH.put('k' + id + '_t', o.t); }
      c.cat = id; delete c.pub; ch = true;
    }
    if (ch) save(); return ch;
  },
  /* po pobraniu nowości odświeża ekran, chyba że ktoś właśnie coś wpisuje */
  refresh() { const a = document.activeElement; if (['home', 'ranking', 'entry', 'shelf', 'bag', 'cats', 'cat', 'shared', 'account', 'methods', 'settings', 'gear'].includes(cur().v) && !$('#layer').firstChild && !(a && a.closest('input,select,textarea'))) { const y = scrollY; render(); scrollTo(0, y); } },
  paint() { const s = $('#syncst'); if (s) s.innerHTML = syncText(); },
  async reset() { net = N0(); idTok = null; NET.store(); }
};
const errText = e => {
  const c = e.code || '', M = [[/EMAIL_EXISTS/, ['Na ten e-mail jest już konto. Zaloguj się.', 'There is already an account for this e-mail. Sign in instead.']], [/INVALID_EMAIL|MISSING_EMAIL/, ['Sprawdź adres e-mail.', 'Check the e-mail address.']], [/WEAK_PASSWORD|MISSING_PASSWORD|PASSWORD_DOES_NOT/, ['Hasło musi mieć przynajmniej 8 znaków.', 'The password needs at least 8 characters.']],
    [/INVALID_LOGIN|EMAIL_NOT_FOUND|INVALID_PASSWORD/, ['Zły e-mail lub hasło.', 'Wrong e-mail or password.']], [/TOO_MANY/, ['Za dużo prób. Spróbuj za kilka minut.', 'Too many attempts. Try again in a few minutes.']], [/USER_DISABLED/, ['To konto zostało wyłączone.', 'This account has been disabled.']], [/OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND/, ['Logowanie e-mailem nie jest włączone w Firebase.', 'E-mail sign-in is not enabled in Firebase.']]];
  const m = M.find(x => x[0].test(c)); if (m) return tr(m[1]);
  if (e.net) return T('Brak połączenia z internetem.', 'No internet connection.'); if (e.out) return T('Zaloguj się ponownie.', 'Sign in again.'); if (e.nomem) return T('To konto nie ma dostępu do grupy.', 'This account has no access to the group.');
  if (e.status === 404) return T('Nie ma jeszcze bazy Firestore w Firebase.', 'There is no Firestore database in Firebase yet.');
  if (e.status === 403) return T('Baza odmówiła dostępu. Sprawdź, czy wklejone są aktualne reguły.', 'The database refused access. Check that the current rules are in place.');
  if (e.status === 429) return T('Dzienny limit bazy został wykorzystany. Dane zapiszą się jutro.', 'The daily database limit is used up. Your data will sync tomorrow.');
  return T('Coś poszło nie tak. Spróbuj ponownie.', 'Something went wrong. Try again.') + (e.status ? ` (${e.status})` : '');
};
const syncText = () => NET.busy ? T('Synchronizuję…', 'Syncing…') : NET.err ? errText(NET.err) + (NET.err.net ? ' ' + T('Zmiany wyślę, gdy wróci sieć.', 'Changes will sync when you are back online.') : '') : net.last ? T('Zsynchronizowano: ', 'Synced: ') + new Date(net.last).toLocaleString(loc(), {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'}) : '';

/* ---------- wspólne kawy i oceny: dane od innych zawsze czyszczone przed pokazaniem ---------- */
const CATF = ['name', 'roastery', 'origin', 'process', 'variety'];
const S120 = x => typeof x === 'string' ? x.slice(0, 120) : '';
const catData = c => Object.fromEntries(CATF.map(k => [k, String(c[k] || '').trim().slice(0, 120)]));
const catId = c => 'c' + hash(norm(c.name) + '|' + norm(c.roastery));
function cleanCat(o) { let j = {}; try { j = JSON.parse(o.j) || {}; } catch (e) {} return {...Object.fromEntries(CATF.map(k => [k, S120(j[k])])), uid:String(o.uid), t:!!(o.t && B64.test(o.t))}; }
const pubRating = e => { const cat = e.cat || (e.bag && (bagOf(e.bag) || {}).cat); return {...catData(e), roastDate:e.roastDate || '', price:e.price ?? null, pack:e.pack ?? null, cur:e.cur, scores:e.scores, notes:e.notes, desc:e.desc, date:e.date, method:e.method, drink:e.drink || null, ts:e.ts || 0, ...(cat ? {cat} : {})}; };
function cleanRating(id, o) {
  try {
    const j = JSON.parse(o.j), day = /^\d{4}-\d\d-\d\d$/, n = x => typeof x === 'number' && isFinite(x) && x >= 0 ? x : null; if (!day.test(String(j.date).slice(0, 10))) return null;
    return {id, uid:String(o.uid), ...Object.fromEntries(CATF.map(k => [k, S120(j[k])])), roastDate:day.test(j.roastDate) ? j.roastDate : '', price:n(j.price), pack:n(j.pack), cur:S120(j.cur).replace(/[<>&"']/g, '').slice(0, 4), date:String(j.date).slice(0, 10), ts:n(j.ts) || 0, method:Object.hasOwn(METHODS, j.method) ? j.method : 'other', drink:Object.hasOwn(DRINKS, j.drink || '') ? j.drink : null, cat:/^\w{1,40}$/.test(j.cat || '') ? j.cat : undefined,
      scores:Object.fromEntries(Object.entries(j.scores || {}).filter(([k, v]) => Object.hasOwn(ATTRS, k) && Number.isInteger(v) && v > 0 && v < 10)), notes:Object.fromEntries(Object.entries(j.notes || {}).filter(([k, v]) => /^\w+$/.test(k) && typeof v === 'string').map(([k, v]) => [k, v.slice(0, 2000)])), desc:Object.fromEntries(Object.entries(j.desc || {}).filter(([k, v]) => /^\w+$/.test(k) && Array.isArray(v)).map(([k, v]) => [k, v.filter(x => Object.hasOwn(KEYMAP, x))]))};
  } catch (e) { return null; }
}
const nickOf = u => u === net.uid ? T('Ty', 'You') : (net.members.find(m => m.id === u) || {}).nick || T('była osoba z grupy', 'former member');
let rkMode = 'mine';
const sharedList = () => [...(NET.open() ? db.entries.filter(e => !e.priv).map(e => ({...e, uid:net.uid, cat:e.cat || (e.bag && (bagOf(e.bag) || {}).cat)})) : []), ...Object.values(net.ratings).filter(r => net.members.some(m => m.id === r.uid && m.vis === 'friends'))];
const rkSrc = () => rkMode === 'all' && NET.on() ? sharedList() : db.entries;
/* ta sama kawa od kilku osób w jednym wierszu; średnia liczona z osób, więc nikt nie waży więcej przez liczbę ocen */
const grpKey = e => { const c = e.cat && net.cats[e.cat], x = c || e; return 'g' + hash(x.name ? norm(x.name) + '|' + norm(x.roastery) : ['', x.roastery, x.origin, x.process].map(norm).join('|')); };
function groups(list) {
  const m = new Map(); [...list].sort(newest).forEach(e => { const k = grpKey(e); m.has(k) ? m.get(k).push(e) : m.set(k, [e]); });
  return [...m].map(([key, l]) => {
    const c = l.map(e => e.cat && net.cats[e.cat]).find(Boolean), by = {}; l.forEach(e => (by[e.uid] ||= []).push(e)); const mean = a => a.reduce((x, y) => x + y, 0) / a.length, scores = {};
    for (const a in ATTRS) { const v = Object.values(by).map(x => x.map(e => e.scores[a]).filter(Boolean)).filter(x => x.length).map(mean); if (v.length) scores[a] = Math.round(mean(v) * 10) / 10; }
    const pr = l.find(e => per100(e) != null) || {}; return {key, l, by, scores, ...catData(c || l[0]), cat:l.map(e => e.cat).find(x => net.cats[x]), date:l[0].date, ts:l[0].ts, roastDate:l[0].roastDate, price:pr.price ?? null, pack:pr.pack, cur:pr.cur, method:l[0].method, notes:{}};
  });
}
const fnum = n => n == null ? '–' : Number(n).toLocaleString(loc(), {maximumFractionDigits:1});
const plRat = n => T(n === 1 ? '1 ocena' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? n + ' oceny' : n + ' ocen', n === 1 ? '1 rating' : n + ' ratings');
const catThumb = id => net.cats[id] && net.cats[id].t ? PH.url('k' + id, 1) : '';
const groupRow = (g, right, pos) => { const t = g.cat && catThumb(g.cat), n = fnum(g.scores.overall); return `<button class="card" data-a="go" data-v="shared" data-id="${g.key}"><div class="row">${pos ? `<span class="pos">${pos}</span>` : ''}${t ? `<div class="cup ph"><img src="${t}" alt="" loading="lazy"><b class="num">${n}</b></div>` : cupBadge(n)}<div class="grow"><div class="ttl">${esc(coffeeName(g))}</div><div class="sub">${esc(coffeeSub(g))}</div><div class="sub" style="color:var(--ink)">${Object.keys(g.by).slice(0, 4).map(u => `${esc(nickOf(u))} ${fnum(g.by[u].reduce((a, e) => a + (e.scores.overall || 0), 0) / g.by[u].length)}`).join(' · ')}${Object.keys(g.by).length > 4 ? ' …' : ''}</div></div>${right}</div></button>`; };
const rkSwitch = () => NET.on() ? `<div class="seg rt">${[['mine', T('Moje', 'Mine')], ['all', T('Wspólny', 'Shared')]].map(([k, n]) => `<button data-a="rkmode" data-v="${k}" aria-pressed="${rkMode === k}">${n}</button>`).join('')}</div>` : '';
function sharedView(s) {
  const g = groups(sharedList()).find(x => x.key === s.id); if (!g) return head('Ranking', '') + `<div class="wrap"><p>${T('Tej kawy nie ma już we wspólnym rankingu.', 'This coffee is no longer in the shared ranking.')}</p></div>`;
  const P1 = PARTS.filter(a => g.scores[a]);
  return head(esc(coffeeName(g)), esc(coffeeSub(g)), {seed:47}) + `<div class="wrap stack">
  <div class="card"><div class="row"><div class="grow"><div class="ttl">${T('Średnia grupy', 'Group average')}</div><div class="sub">${plRat(g.l.length)}</div></div><b class="big num">${fnum(g.scores.overall)}</b></div>${P1.length ? `<dl class="kv" style="margin-top:12px">${P1.map(a => `<dt>${tr(ATTRS[a])}</dt><dd>${fnum(g.scores[a])}</dd>`).join('')}</dl>` : ''}</div>
  ${g.l.map(e => { const d = [...new Set(Object.values(e.desc || {}).flat())], n = Object.values(e.notes || {}).map(x => String(x || '').trim()).filter(Boolean); return `<div class="card"><div class="row"><div class="grow"><div class="ttl">${esc(nickOf(e.uid))}</div><div class="sub">${[fDate(e.date), tr(METHODS[e.method]) + (e.drink ? ': ' + tr(DRINKS[e.drink].name) : ''), e.price != null && `${money(e.price)} ${esc(e.cur)}${e.pack ? ' / ' + uCoffee(e.pack) : ''}`].filter(Boolean).join(' · ')}</div></div><b class="big num">${e.scores.overall ?? '–'}</b></div>
    ${PARTS.some(a => e.scores[a]) ? `<p class="sub" style="margin-top:8px">${PARTS.filter(a => e.scores[a]).map(a => `${tr(ATTRS[a])} <b style="color:var(--ink)">${e.scores[a]}</b>`).join(' · ')}</p>` : ''}<div class="chips">${d.map(chip).join('')}</div>${n.length ? `<p class="quote">${esc(n.join(' '))}</p>` : ''}${e.uid === net.uid ? `<button class="add" data-a="go" data-v="entry" data-id="${e.id}">${T('Otwórz moją ocenę', 'Open my rating')}</button>` : ''}</div>`; }).join('')}
  ${g.cat ? `<button class="btn sec" data-a="go" data-v="cat" data-id="${g.cat}">${T('Pokaż w bazie kaw', 'Show in the coffee library')}</button>` : ''}</div>`;
}

/* ---------- baza kaw ---------- */
let catQ = '';
const catFind = q => { const w = norm(q).split(' ').filter(Boolean); if (!w.length) return []; return Object.entries(net.cats).map(([id, c]) => { const n = norm(c.name).split(' '), all = norm(CATF.map(k => c[k]).join(' ')).split(' '); if (!w.every(x => all.some(y => y.startsWith(x)))) return null; return {id, c, s:w.filter(x => n.some(y => y.startsWith(x))).length}; }).filter(Boolean).sort((a, b) => b.s - a.s || a.c.name.localeCompare(b.c.name)); };
const catRow = (id, c, a = `data-a="go" data-v="cat" data-id="${id}"`) => `<button class="card" ${a}><div class="row">${catThumb(id) ? `<div class="cup ph"><img src="${catThumb(id)}" alt="" loading="lazy"></div>` : `<span class="mi">${ic('shelf')}</span>`}<div class="grow"><div class="ttl">${esc(coffeeName(c))}</div><div class="sub">${esc(coffeeSub(c))}</div></div>${chev()}</div></button>`;
const catList = () => { const l = catQ.trim() ? catFind(catQ) : Object.entries(net.cats).map(([id, c]) => ({id, c})).sort((a, b) => a.c.name.localeCompare(b.c.name)); return l.length ? l.map(x => catRow(x.id, x.c)).join('') : `<p class="sub" style="padding:8px 4px">${catQ.trim() ? T('Nie ma takiej kawy w bazie.', 'No such coffee in the library.') : T('Baza jest jeszcze pusta. Pierwsza kawa pojawi się tu, gdy ktoś zapisze ją na półce.', 'The library is empty. The first coffee appears when someone adds it to their shelf.')}</p>`; };
const unpub = () => db.shelf.filter(b => b.name && !b.cat && !b.pub);
const catsView = () => head(T('Baza kaw', 'Coffee library'), T('Kawy dodane przez Waszą grupę', 'Coffees added by your group'), {seed:53}) + `<div class="wrap">${pubAll()}<div class="sort"><input class="i" type="search" data-catq="1" value="${esc(catQ)}" placeholder="${T('Szukaj: nazwa, palarnia, kraj…', 'Search: name, roastery, country…')}" aria-label="${T('Szukaj', 'Search')}" autocomplete="off"></div><div class="cards" id="cl">${catList()}</div></div>`;
const nameless = () => db.shelf.filter(b => !b.name && !b.cat).length;
const plCof = n => T(n === 1 ? '1 kawę' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? n + ' kawy' : n + ' kaw', n === 1 ? '1 coffee' : n + ' coffees');
/* kawy z półki, których nie ma jeszcze w bazie */
const pubAll = () => !NET.on() || !unpub().length && !nameless() ? '' : `<div class="card" style="margin-bottom:14px">${unpub().length ? `<div class="ttl">${T(`Masz na półce ${plCof(unpub().length)} spoza bazy`, `${plCof(unpub().length)} on your shelf ${unpub().length === 1 ? 'is' : 'are'} not in the library`)}</div><button class="btn sm" style="margin-top:10px" data-a="puball">${T('Dodaj moje kawy z półki', 'Add my shelf coffees')}</button>` : ''}${nameless() ? `<p class="hint" ${unpub().length ? 'style="margin-top:8px"' : ''}>${T(`Bez nazwy: ${nameless()}. Kawa trafi do bazy dopiero, gdy wpiszesz jej nazwę.`, `Unnamed: ${nameless()}. A coffee can join the library once you enter its name.`)}</p>` : ''}</div>`;
const bagCat = b => !NET.on() ? '' : b.cat ? net.cats[b.cat] ? `<button class="card" data-a="go" data-v="cat" data-id="${b.cat}"><div class="row"><div class="grow"><div class="ttl">${T('W bazie kaw', 'In the coffee library')}</div></div>${chev()}</div></button>` : '' : b.pub ? `<p class="sub">${T('Czeka na dodanie do bazy.', 'Waiting to be added to the library.')}</p>` : b.name ? `<button class="btn sec" data-a="pubone" data-id="${b.id}">${T('Dodaj do bazy kaw', 'Add to the coffee library')}</button>` : `<p class="hint">${T('Wpisz nazwę kawy, a będzie można dodać ją do bazy.', 'Enter the coffee’s name to add it to the library.')}</p>`;
const catPic = {};
function catView(s) {
  const c = net.cats[s.id]; if (!c) return head(T('Baza kaw', 'Coffee library'), '') + `<div class="wrap"><p>${T('Tej kawy nie ma już w bazie.', 'This coffee is no longer in the library.')}</p></div>`;
  const g = groups(sharedList()).find(x => x.key === grpKey({cat:s.id})), mine = c.uid === net.uid, kv = [[T('Palarnia', 'Roastery'), c.roastery], [T('Pochodzenie', 'Origin'), c.origin], [T('Obróbka', 'Process'), c.process], [T('Rodzaj', 'Variety'), c.variety], [T('Kto dodał', 'Added by'), nickOf(c.uid)]].filter(x => x[1]);
  if (c.t && !catPic[s.id]) { catPic[s.id] = 'data:,'; getDoc('pics/' + s.id).then(p => { if (p && B64.test(p.b || '')) { catPic[s.id] = 'data:image/jpeg;base64,' + p.b; const i = $('#catimg'); if (i && cur().id === s.id) i.src = catPic[s.id]; } }).catch(() => { delete catPic[s.id]; }); }
  return head(esc(coffeeName(c)), T('Baza kaw', 'Coffee library'), {seed:59}) + `<div class="wrap stack">${c.t ? `<div class="phb big2"><img id="catimg" src="${(catPic[s.id] || '').length > 9 ? catPic[s.id] : catThumb(s.id)}" alt=""></div>` : ''}<dl class="card kv">${kv.map(x => `<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>
  ${g ? groupRow(g, chev()) : ''}<div class="btns"><button class="btn" data-a="catbag" data-id="${s.id}">${T('Dodaj na moją półkę', 'Add to my shelf')}</button></div>
  ${mine || net.owner ? `<div class="btns"><button class="btn sec" data-a="catedit" data-id="${s.id}">${T('Popraw dane', 'Edit details')}</button>${net.owner ? `<button class="btn sec" data-a="catdel" data-id="${s.id}">${T('Usuń z bazy', 'Remove from the library')}</button>` : ''}</div>` : ''}</div>`;
}
/* podpowiedzi podczas wpisywania nazwy */
const sugHtml = (c, i) => { if (!NET.on() || c.cat || norm(c.name).length < 2) return ''; const l = catFind(c.name).slice(0, 5); return l.length ? `<p class="sub">${T('Jest już w bazie? Stuknij, a wypełnię resztę.', 'Already in the library? Tap to fill in the rest.')}</p>${l.map(x => catRow(x.id, x.c, `data-a="sgpick" data-id="${x.id}" data-c="${i}"`)).join('')}` : ''; };
const sugBox = (c, i) => `<div class="sg" data-sg="${i}">${sugHtml(c, i)}</div>`;
const pubBox = (c, i) => !NET.on() ? '' : c.cat ? net.cats[c.cat] ? `<p class="hint">${T('Ta kawa jest we wspólnej bazie.', 'This coffee is in the shared library.')}</p>` : '' : `<label class="ck"><input type="checkbox" data-pub="${i}" ${c.pub ? 'checked' : ''}><span>${T('Dodaj do wspólnej bazy', 'Add to the shared library')}<small class="sub" style="display:block">${T('Grupa zobaczy nazwę, palarnię, pochodzenie, obróbkę i zdjęcie. Ceny i daty palenia nie.', 'The group sees the name, roastery, origin, process and photo. Not the price or roast date.')}</small></span></label>`;
const similar = c => { const n = norm(c.name).split(' '), r = norm(c.roastery); return Object.entries(net.cats).filter(([, x]) => { const m = norm(x.name).split(' '), q = norm(x.roastery); return (!r || !q || r === q || r.startsWith(q) || q.startsWith(r)) && (n.every(w => m.includes(w)) || m.every(w => n.includes(w))); }).slice(0, 4); };
async function fillCat(c, id) {
  const k = net.cats[id]; if (!k) return; CATF.forEach(f => { if (k[f]) c[f] = k[f]; }); c.cat = id; delete c.pub; delete c.simOk;
  if (k.t && !c.photo) { let b = ''; try { b = ((await getDoc('pics/' + id)) || {}).b || ''; } catch (e) {} if (!B64.test(b)) b = b64of('k' + id + '_t'); const p = 'p' + uid(); try { if (b && await putPhoto(p, b)) c.photo = p; } catch (e) {} }
}

/* ---------- ekran konta ---------- */
let acc = {tab:'in', vis:'friends'};
const accIn = (k, n, t = 'text', o = '') => `<label class="f"><span>${n}</span><input class="i" type="${t}" data-acc="${k}" value="${t === 'password' ? '' : esc(acc[k] || '')}" ${o}></label>`;
const accCard = () => !NET.avail() ? '' : `<button class="card" data-a="go" data-v="account"><div class="row"><span class="mi">${ic('user')}</span><div class="grow"><div class="ttl">${NET.on() ? esc(net.me.nick) : T('Konto', 'Account')}</div><div class="sub">${NET.on() ? T('Konto, znajomi i synchronizacja', 'Account, friends and sync') : NET.logged() ? T('Dokończ dołączanie do grupy', 'Finish joining the group') : T('Te same dane na każdym urządzeniu, wspólny ranking i baza kaw', 'The same data on every device, a shared ranking and coffee library')}</div></div>${chev()}</div></button>`;
const visBox = v => `<div class="f"><span>${T('Mój ranking', 'My ranking')}</span><div class="seg">${[['friends', T('Widoczny dla znajomych', 'Visible to friends')], ['private', T('Prywatny', 'Private')]].map(([k, n]) => `<button data-a="accvis" data-v="${k}" aria-pressed="${v === k}">${n}</button>`).join('')}</div><small>${v === 'friends' ? T('Grupa widzi Twój nick, kawy, oceny, notatki, ceny i metody. Nie widzi e-maila, półki ani sprzętu.', 'The group sees your nickname, coffees, scores, comments, prices and methods. Not your e-mail, shelf or equipment.') : T('Nikt nie widzi Twoich ocen. Nadal możesz oglądać oceny innych.', 'Nobody sees your ratings. You can still see theirs.')}</small></div>`;
const inviteLink = c => FB.page + '?kod=' + c;
function accountView() {
  const wrap = (s, h) => head(T('Konto', 'Account'), s, {seed:63}) + `<div class="wrap fields">${h}</div>`, st = `<p class="sub" id="syncst" role="status">${syncText()}</p>`;
  if (!NET.logged()) {
    const up = acc.tab === 'up';
    return wrap(T('Aplikacja działa też bez konta', 'The app also works without an account'), `<div class="seg">${[['in', T('Zaloguj się', 'Sign in')], ['up', T('Załóż konto', 'Create account')]].map(([k, n]) => `<button data-a="acctab" data-v="${k}" aria-pressed="${acc.tab === k}">${n}</button>`).join('')}</div>
    <div class="card fields">${up ? accIn('code', T('Kod z zaproszenia', 'Invitation code'), 'text', 'autocapitalize="characters" autocomplete="off" spellcheck="false"') + accIn('nick', T('Nick, który zobaczą znajomi', 'Nickname your friends will see'), 'text', 'maxlength="24" autocomplete="nickname"') : ''}${accIn('email', 'E-mail', 'email', 'autocomplete="email" inputmode="email"')}${accIn('pass', T('Hasło', 'Password') + (up ? ` (${T('min. 8 znaków', 'min. 8 characters')})` : ''), 'password', `autocomplete="${up ? 'new' : 'current'}-password"`)}${up ? visBox(acc.vis) : ''}</div>
    <p class="err" id="err" role="alert"></p><button class="btn" data-a="${up ? 'signup' : 'signin'}">${up ? T('Załóż konto', 'Create account') : T('Zaloguj się', 'Sign in')}</button>${up ? `<p class="sub">${T('Konto założysz tylko z zaproszeniem od znajomego. Oceny i półka z tego urządzenia trafią na Twoje konto, a półkę zobaczysz tylko Ty.', 'You need an invitation from a friend. The ratings and shelf on this device move to your account, and only you see the shelf.')}</p>` : `<button class="add" data-a="accforgot">${T('Nie pamiętam hasła', 'I forgot my password')}</button>`}`);
  }
  if (!net.me) return wrap(esc(net.auth.email), `${st}${NET.err && NET.err.nomem ? `<p>${T('To konto nie należy do grupy. Jeśli masz nowe zaproszenie, wpisz kod.', 'This account is not in the group. If you have a new invitation, enter the code.')}</p><div class="card fields">${accIn('code', T('Kod z zaproszenia', 'Invitation code'), 'text', 'autocapitalize="characters" autocomplete="off"')}${accIn('nick', 'Nick', 'text', 'maxlength="24"')}</div><p class="err" id="err" role="alert"></p><button class="btn" data-a="accjoin">${T('Dołącz', 'Join')}</button>` : `<button class="btn" data-a="accsync">${T('Spróbuj ponownie', 'Try again')}</button>`}<button class="btn sec" data-a="signout">${T('Wyloguj się', 'Sign out')}</button>`);
  const inv = net.owner ? `<h2>${T('Zaproś znajomych', 'Invite friends')}</h2><div class="card">${net.code ? `<p class="sub">${T('Wyślij link. W aplikacji na Androida wystarczy wpisać kod.', 'Send the link. In the Android app, entering the code is enough.')}</p><p class="invc num">${esc(net.code)}</p><div class="btns"><button class="btn sec" data-a="invnew">${T('Nowy kod', 'New code')}</button><button class="btn" data-a="invcopy">${T('Kopiuj link', 'Copy link')}</button></div><p class="sub" style="margin-top:10px">${T('Nowy kod unieważnia poprzedni. Osoby, które już dołączyły, zostają.', 'A new code cancels the old one. People who already joined stay.')}</p>` : `<button class="btn" data-a="invnew">${T('Utwórz zaproszenie', 'Create an invitation')}</button>`}</div>` : '';
  return wrap(esc(net.auth.email), `<div class="card row"><div class="grow">${st}</div><button class="btn sec sm" style="width:auto" data-a="accsync">${T('Odśwież', 'Refresh')}</button></div>
  <div class="card fields"><label class="f"><span>Nick</span><input class="i" data-nick="1" maxlength="24" value="${esc(net.me.nick)}" autocomplete="off"></label>${visBox(net.me.vis)}</div>${inv}
  <h2>${T('Grupa', 'Group')}</h2><ul class="card ml">${net.members.map(m => `<li><span><b style="font-size:16px">${esc(m.nick)}</b><small class="sub" style="display:block">${m.id === net.uid ? T('To Ty', 'This is you') : m.vis === 'friends' ? T('Ranking widoczny', 'Ranking visible') : T('Ranking prywatny', 'Ranking private')}</small></span>${net.owner && m.id !== net.uid ? `<button class="ib" data-a="memdel" data-id="${esc(m.id)}" aria-label="${T('Usuń z grupy', 'Remove from the group')}: ${esc(m.nick)}">${ic('x')}</button>` : ''}</li>`).join('')}</ul>${net.owner ? `<button class="add" data-a="banlist">${T('Osoby usunięte z grupy', 'People removed from the group')}</button>` : ''}
  <button class="btn sec" data-a="signout">${T('Wyloguj się', 'Sign out')}</button>${net.owner ? '' : `<button class="add" data-a="accdel">${T('Usuń konto', 'Delete account')}</button>`}`);
}
const accErr = e => { const x = $('#err'); if (x) x.textContent = typeof e === 'string' ? e : errText(e); };
let accBusy = false;
const accRun = f => async (d, b) => { if (accBusy) return; accBusy = true; if (b) b.disabled = true; accErr(''); try { await f(d); } catch (e) { if (!e.status && !e.net && !e.out && !e.msg) console.warn(e); accErr(e.msg || e); } accBusy = false; if (b && b.isConnected) b.disabled = false; };
const need = (ok, pl, en) => { if (!ok) throw {msg:T(pl, en)}; };
const cleanCode = c => String(c || '').toUpperCase().replace(/^.*KOD=/, '').replace(/[^A-Z0-9-]/g, '');
const hasData = () => db.entries.length || db.shelf.length || db.recipes.length;
function joinWrites(uid, nick, code, vis) { const w = []; if (/^SZEF-/.test(code)) { w.push(W.set('config/app', {owner:uid, code}, false)); } w.push(W.set('members/' + uid, {nick, vis, code})); return w; }
async function enter(r, email) {
  const go1 = async () => { idTok = r.idToken; idExp = Date.now() + (+r.expiresIn || 3600) * 1000; if (net.uid !== r.localId) net = N0(); Object.assign(net, {uid:r.localId, auth:{email, rt:r.refreshToken}, me:null}); NET.store(); acc = {tab:'in', vis:'friends'}; NET.code = ''; render(); await NET.sync(true); render(); if (NET.on()) toast(T('Zalogowano', 'Signed in')); };
  if (net.uid && net.uid !== r.localId && hasData()) return new Promise(ok => { onYes = async () => { wipe(); save(); await go1(); ok(); }; layer(`<h2>${T('Na tym urządzeniu są dane innego konta', 'This device holds another account’s data')}</h2><p>${T('Zastąpię je danymi z konta, na które się logujesz. Jeśli chcesz je zachować, anuluj i najpierw zapisz kopię w Ustawieniach.', 'They will be replaced with the data of the account you are signing in to. To keep them, cancel and save a backup in Settings first.')}</p><div class="btns"><button class="btn sec" data-a="close">${T('Anuluj', 'Cancel')}</button><button class="btn warn" data-a="yes">${T('Zastąp', 'Replace')}</button></div>`, ok); });
  await go1();
}
Object.assign(ACT2, {
  acctab(d) { acc.tab = d.v; render(); }, accsync:() => NET.sync(true).then(() => NET.refresh()),
  accvis:async d => { if (!NET.on()) { acc.vis = d.v; const y = scrollY; render(); scrollTo(0, y); return; } const old = net.me.vis; net.me.vis = d.v; render(); try { await commit([W.mask('members/' + net.uid, {vis:d.v})]); (net.members.find(m => m.id === net.uid) || {}).vis = d.v; NET.store(); NET.sync(); toast(d.v === 'private' ? T('Twój ranking jest teraz prywatny', 'Your ranking is now private') : T('Znajomi widzą Twój ranking', 'Friends can see your ranking')); } catch (e) { net.me.vis = old; render(); toast(errText(e)); } },
  signin:accRun(async () => { need(acc.email && acc.pass, 'Wpisz e-mail i hasło.', 'Enter your e-mail and password.'); const email = acc.email.trim(), r = await authCall('signInWithPassword', {email, password:acc.pass, returnSecureToken:true}); await enter(r, email); }),
  signup:accRun(async () => {
    const code = cleanCode(acc.code), nick = (acc.nick || '').trim().slice(0, 24), email = (acc.email || '').trim();
    need(code.length > 5, 'Wpisz kod z zaproszenia.', 'Enter the invitation code.'); need(nick, 'Wpisz nick.', 'Enter a nickname.'); need(email, 'Wpisz e-mail.', 'Enter your e-mail.'); need((acc.pass || '').length >= 8, 'Hasło musi mieć przynajmniej 8 znaków.', 'The password needs at least 8 characters.');
    const r = await authCall('signUp', {email, password:acc.pass, returnSecureToken:true});
    try { await http('POST', `${FB.store}${DOCS}:commit`, {writes:joinWrites(r.localId, nick, code, acc.vis)}, r.idToken); }
    catch (e) { await authCall('delete', {idToken:r.idToken}).catch(() => {}); throw e.status === 403 ? {msg:T('Ten kod nie działa. Sprawdź go albo poproś o nowe zaproszenie.', 'This code does not work. Check it or ask for a new invitation.')} : e; }
    await enter(r, email); if (NET.on() && unpub().length) ACT2.puball();
  }),
  accjoin:accRun(async () => { const code = cleanCode(acc.code), nick = (acc.nick || '').trim().slice(0, 24); need(code.length > 5 && nick, 'Wpisz kod i nick.', 'Enter the code and a nickname.'); try { await commit(joinWrites(net.uid, nick, code, 'friends')); } catch (e) { throw e.status === 403 ? {msg:T('Ten kod nie działa.', 'This code does not work.')} : e; } await NET.sync(true); render(); }),
  accforgot:accRun(async () => { need(acc.email, 'Najpierw wpisz e-mail.', 'Enter your e-mail first.'); try { await authCall('sendOobCode', {requestType:'PASSWORD_RESET', email:acc.email.trim()}); } catch (e) { if (!/EMAIL_NOT_FOUND/.test(e.code || '')) throw e; } layer(`<h2>${T('Sprawdź pocztę', 'Check your inbox')}</h2><p>${T('Jeśli jest konto na ten adres, przyjdzie mail z linkiem do ustawienia nowego hasła. Zajrzyj też do spamu.', 'If there is an account for this address, you will get an e-mail with a link to set a new password. Check spam too.')}</p><button class="btn" data-a="close">OK</button>`); }),
  signout() { layer(`<h2>${T('Wylogować się?', 'Sign out?')}</h2><p>${T('Dane na koncie są bezpieczne. Co zrobić z ocenami i półką na tym urządzeniu?', 'Your account data is safe. What about the ratings and shelf on this device?')}</p><div class="stack" style="margin-top:16px"><button class="btn" data-a="outkeep">${T('Zostaw je tutaj', 'Keep them here')}</button><button class="btn sec" data-a="outwipe">${T('Usuń z tego urządzenia', 'Remove them from this device')}</button><button class="btn sec" data-a="close">${T('Anuluj', 'Cancel')}</button></div>`); },
  outkeep() { closeLayer(); NET.drop(); render(); toast(T('Wylogowano', 'Signed out')); },
  async outwipe() { closeLayer(); await NET.sync(true); if (NET.err || NET.busy) return confirmBox(T('Nie wszystko jest na koncie', 'Not everything is on your account'), T('Nie udało się wysłać ostatnich zmian. Jeśli usuniesz dane teraz, stracisz je.', 'The latest changes could not be sent. Removing the data now would lose them.'), T('Usuń mimo to', 'Remove anyway'), () => { NET.reset(); wipe(); save(); PH.gc(); tab('home'); }); await NET.reset(); wipe(); save(); PH.gc(); tab('home'); toast(T('Wylogowano, dane usunięte z urządzenia', 'Signed out, data removed from this device')); },
  invnew:async () => { const f = async () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(8)), code = 'KAWA-' + [...r].map(x => A[x % A.length]).join(''); try { const old = (await listAll('', 'invites')).filter(i => i.on).map(i => W.set('invites/' + i.id, {on:false}, false)); await commit([...old, W.set('invites/' + code, {on:true}, false)]); net.code = code; NET.store(); render(); } catch (e) { toast(errText(e)); } }; net.code ? confirmBox(T('Utworzyć nowy kod?', 'Create a new code?'), T('Poprzedni link przestanie działać.', 'The previous link will stop working.'), T('Utwórz', 'Create'), f) : f(); },
  async invcopy() { const l = inviteLink(net.code); try { await navigator.clipboard.writeText(l); toast(T('Link skopiowany', 'Link copied')); } catch (e) { layer(`<h2>${T('Link z zaproszeniem', 'Invitation link')}</h2><p>${T('Przytrzymaj i skopiuj.', 'Press and hold to copy.')}</p><input class="i" readonly value="${esc(l)}"><button class="btn" style="margin-top:14px" data-a="close">OK</button>`); const i = $('.sheet input'); i.focus(); i.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} if (ok) { closeLayer(); toast(T('Link skopiowany', 'Link copied')); } } },
  memdel(d) { const m = net.members.find(x => x.id === d.id); confirmBox(T('Usunąć z grupy?', 'Remove from the group?'), T(`${esc(m.nick)} straci dostęp do rankingu i bazy kaw. Swoje dane będzie mieć nadal na swoim urządzeniu.`, `${esc(m.nick)} will lose access to the ranking and coffee library. Their data stays on their device.`), T('Usuń', 'Remove'), async () => { try { await commit([W.set('banned/' + m.id, {nick:m.nick}, false), W.del('members/' + m.id)]); net.members = net.members.filter(x => x !== m); NET.store(); render(); toast(T('Usunięto z grupy', 'Removed from the group')); } catch (e) { toast(errText(e)); } }); },
  async banlist() { try { const l = await listAll('', 'banned'); layer(`<h2>${T('Osoby usunięte z grupy', 'People removed from the group')}</h2>${l.length ? `<ul class="ml">${l.map(x => `<li><b style="flex:1">${esc(x.nick)}</b><button class="btn sec sm" style="width:auto" data-a="unban" data-id="${esc(x.id)}">${T('Pozwól wrócić', 'Allow back')}</button></li>`).join('')}</ul><p class="sub">${T('Po odblokowaniu osoba musi jeszcze wpisać aktualny kod.', 'After that they still need the current code.')}</p>` : `<p>${T('Nikogo tu nie ma.', 'Nobody here.')}</p>`}<button class="btn" style="margin-top:14px" data-a="close">OK</button>`); } catch (e) { toast(errText(e)); } },
  async unban(d) { closeLayer(); try { await commit([W.del('banned/' + d.id)]); toast(T('Ta osoba może wrócić', 'They can come back')); } catch (e) { toast(errText(e)); } },
  accdel() { layer(`<h2>${T('Usunąć konto?', 'Delete your account?')}</h2><p>${T('Z serwera znikną Twoje oceny, półka i zdjęcia. Kawy dodane do wspólnej bazy zostaną, bez Twojego nicku. Dane na tym urządzeniu zostają.', 'Your ratings, shelf and photos disappear from the server. Coffees you added to the shared library stay, without your nickname. Data on this device stays.')}</p><label class="f" style="margin-top:14px"><span>${T('Hasło', 'Password')}</span><input class="i" type="password" id="delpw" autocomplete="current-password"></label><p class="err" id="derr" role="alert"></p><div class="btns"><button class="btn sec" data-a="close">${T('Anuluj', 'Cancel')}</button><button class="btn warn" data-a="accdel2">${T('Usuń konto', 'Delete account')}</button></div>`); },
  async accdel2(d, b) {
    b.disabled = true;
    try {
      const r = await authCall('signInWithPassword', {email:net.auth.email, password:$('#delpw').value, returnSecureToken:true}), U = 'users/' + net.uid; idTok = r.idToken; idExp = Date.now() + 36e5; net.auth.rt = r.refreshToken; clearTimeout(NET.timer);
      await NET.pullShared(); const ids = Object.keys(net.pub), del = []; for (const c of ['items', 'photos']) (await listAll('/' + U, c, 'd')).forEach(x => del.push(W.del(`${U}/${c}/${x.id}`)));
      const all = [...ids.map(id => W.set('ratings/' + id, {uid:net.uid, j:'', d:true})), ...del]; for (let i = 0; i < all.length; i += CH) await commit(all.slice(i, i + CH));
      await commit([W.del('members/' + net.uid)]); await authCall('delete', {idToken:r.idToken}); closeLayer(); await NET.reset(); PH.gc(); render(); toast(T('Konto usunięte', 'Account deleted'));
    } catch (e) { b.disabled = false; $('#derr').textContent = errText(e); }
  },
  rkmode(d) { rkMode = d.v; if (d.v === 'mine' || rk.by === 'roast') rk = {by:'overall', asc:false}; render(); if (d.v === 'all') NET.sync(); },
  async sgpick(d) { const bag = d.c === 'bag', c = bag ? db.bdraft : db.draft.coffees[+d.c]; await fillCat(c, d.id); save(); if (bag && cur().v === 'bagedit') keepRender(); else if (cur().v === 'form') rerenderForm(); toast(T('Uzupełnione z bazy', 'Filled in from the library')); },
  async catbag(d) { const b = newBag(); delete b.pub; await fillCat(b, d.id); bagEdit(b); },
  pubone(d) { const b = bagOf(d.id); b.pub = true; keepRender(); toast(T('Dodaję do bazy…', 'Adding to the library…')); NET.sync(true); },
  puball() { const n = unpub(); confirmBox(T('Dodać kawy do bazy?', 'Add coffees to the library?'), T(`Grupa zobaczy ich nazwy, palarnie i zdjęcia. Liczba kaw: ${n.length}.`, `The group will see their names, roasteries and photos. Coffees: ${n.length}.`), T('Dodaj', 'Add'), () => { n.forEach(b => b.pub = true); save(); toast(T('Dodaję do bazy…', 'Adding to the library…')); NET.sync(true); }); },
  catedit(d) { const c = net.cats[d.id]; layer(`<h2>${T('Popraw dane', 'Edit details')}</h2><div class="fields" style="margin-top:14px">${[['name', T('Nazwa kawy', 'Coffee name')], ['roastery', T('Palarnia', 'Roastery')], ['origin', T('Pochodzenie', 'Origin')], ['process', T('Obróbka', 'Process')], ['variety', T('Rodzaj', 'Variety')]].map(([k, n]) => `<label class="f"><span>${n}</span><input class="i" data-ce="${k}" maxlength="120" value="${esc(c[k])}" autocomplete="off"></label>`).join('')}</div><p class="err" id="derr" role="alert"></p><div class="btns"><button class="btn sec" data-a="close">${T('Anuluj', 'Cancel')}</button><button class="btn" data-a="catsave" data-id="${d.id}">${T('Zapisz', 'Save')}</button></div>`); },
  async catsave(d, b) { const o = catData(Object.fromEntries($$('[data-ce]').map(i => [i.dataset.ce, i.value]))); if (!o.name) { $('#derr').textContent = T('Wpisz nazwę.', 'Enter a name.'); return; } b.disabled = true; try { await commit([W.mask('coffees/' + d.id, {j:JSON.stringify(o)})]); Object.assign(net.cats[d.id], o); NET.store(); closeLayer(); render(); toast(T('Zapisano', 'Saved')); } catch (e) { b.disabled = false; $('#derr').textContent = errText(e); } },
  catdel(d) { confirmBox(T('Usunąć z bazy?', 'Remove from the library?'), T('Kawa zniknie z bazy całej grupy. Oceny zostaną.', 'It disappears for the whole group. Ratings stay.'), T('Usuń', 'Remove'), async () => { try { await commit([W.mask('coffees/' + d.id, {d:true, t:''}), W.del('pics/' + d.id)]); delete net.cats[d.id]; NET.store(); pop(); toast(T('Usunięto', 'Removed')); } catch (e) { toast(errText(e)); } }); },
  simpick(d) { closeLayer(); db.bdraft.cat = d.id; delete db.bdraft.pub; ACT.bsave(); }, simnew() { closeLayer(); db.bdraft.simOk = true; ACT.bsave(); }
});
/* przed zapisem nowej kawy pyta, czy to nie jest ta sama, co już w bazie; true = czekaj na odpowiedź */
function askSimilar(b) {
  if (!NET.on() || !b.pub || b.cat || b.simOk || !b.name) return false; const id = catId(b); if (net.cats[id]) { b.cat = id; delete b.pub; return false; }
  const l = similar(b); if (!l.length) return false;
  layer(`<h2>${T('Czy to ta sama kawa?', 'Is it the same coffee?')}</h2><p class="sub">${T('W bazie jest już coś podobnego.', 'Something similar is already in the library.')}</p><div class="stack" style="margin-top:12px">${l.map(([i, c]) => catRow(i, c, `data-a="simpick" data-id="${i}"`)).join('')}</div><button class="btn sec" style="margin-top:14px" data-a="simnew">${T('Nie, to inna kawa', 'No, it is a different one')}</button>`); return true;
}
document.addEventListener('input', e => {
  const t = e.target, D = t.dataset;
  if (D.acc) acc[D.acc] = t.value;
  else if (D.catq) { catQ = t.value; $('#cl').innerHTML = catList(); }
  else if (D.bk && CATF.includes(D.bk) || D.k && D.c != null && CATF.includes(D.k)) { const bag = !!D.bk, i = bag ? 'bag' : D.c, c = bag ? db.bdraft : db.draft && db.draft.coffees[+i], b = $(`[data-sg="${i}"]`); if (!c) return; if ((D.bk || D.k) === 'name') { c.name = t.value; if (c.cat) { delete c.cat; if (!c.bag) c.pub = true; } delete c.simOk; if (b) b.innerHTML = sugHtml(c, i); } }
});
document.addEventListener('change', async e => {
  const t = e.target, D = t.dataset;
  if (D.pub) { const c = D.pub === 'bag' ? db.bdraft : db.draft.coffees[+D.pub]; if (t.checked) c.pub = true; else delete c.pub; save(); }
  else if (D.priv) { if (D.priv === 'draft') db.draft.priv = t.checked || undefined; else { const x = db.entries.find(y => y.id === D.priv); if (t.checked) x.priv = true; else delete x.priv; } save(); }
  else if (D.nick) { const v = t.value.trim().slice(0, 24); if (!v) { t.value = net.me.nick; return; } try { await commit([W.mask('members/' + net.uid, {nick:v})]); net.me.nick = v; (net.members.find(m => m.id === net.uid) || {}).nick = v; NET.store(); toast(T('Zapisano', 'Saved')); } catch (x) { t.value = net.me.nick; toast(errText(x)); } }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.acc) { const b = $('[data-a=signin],[data-a=signup],[data-a=accjoin]'); if (b) b.click(); } });
/* link z zaproszeniem: ?kod=… otwiera zakładanie konta */
function inviteFromUrl() { if (!web) return; const c = cleanCode(new URLSearchParams(location.search).get('kod')); if (!c) return; history.replaceState(null, '', location.pathname); if (NET.logged()) return; acc = {tab:'up', vis:'friends', code:c}; go('account'); }

/* ---------- ile napoju wyjdzie ---------- */
function yieldOf(r) {
  if (r.m === 'cupping') return null; const base = rec(r.id), k = r.c / base.c, abs = 2 * r.c; let v, n = null;
  if (r.tea) { v = r.w + (r.milk || 0); if (r.tea === 'matcha') n = k; }
  else if (r.m === 'milk') { const D = !r.own && DRINKS[r.drink]; v = (/@moka/.test(r.id) ? 60 * k : /@aeropress/.test(r.id) ? r.w - abs : r.w) + (D ? r.milk * D.milk / Math.max(D.milk, D.min || 0) : r.milk || 0); n = k; }
  else if (r.m === 'espresso' || r.out) { v = r.w; n = k; }
  else if (r.m === 'moka') { v = (r.w - abs) * .85; n = v / 60; }
  else { const ice = r.extra && /lodu/.test(r.extra[0]) ? +(/\{w:([\d.]+)\}/.exec(r.extra[0]) || [0, 0])[1] : 0; v = r.w - abs + ice; }
  if (!(v > 5)) return null; return {ml:v < 100 ? Math.round(v) : Math.round(v / 10) * 10, n:Math.max(1, Math.round(n ?? v / 220))};
}
const yieldLine = r => { const y = yieldOf(r); if (!y) return ''; const n = y.n, p = T(n === 1 ? '1 porcja' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? n + ' porcje' : n + ' porcji', n === 1 ? '1 serving' : n + ' servings'); return `<p class="yl num">${T('Wyjdzie ok.', 'Makes about')} ${uMilk(y.ml)} (${p})</p>`; };
