/* ===== js/core.js =====
   모든 파일이 기대는 바닥. 날짜, 시트 읽기, 기기 캐시, 서버에 쓰기.
   화면을 그리는 일은 하지 않는다. config.js 다음, 다른 모든 파일보다 먼저 읽힌다. */

/* ---------- 작은 도구 ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => (n < 10 ? '0' : '') + n;
const sum = a => a.reduce((x, y) => x + y, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const comma = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 받침에 맞는 조사. josa('철수','이/가') => '철수가' */
function josa(word, pair) {
  const [a, b] = pair.split('/');
  const c = String(word).charCodeAt(String(word).length - 1);
  if (c >= 0xac00 && c <= 0xd7a3) { const f = (c - 0xac00) % 28; return word + (f && !(f === 8 && a === '으로') ? a : b); }
  return word + b;
}

/* ---------- 날짜 ----------
   날짜는 늘 'YYYY-MM-DD' 글자로 다룬다. 셈은 하루를 1로 세는 정수(dn)로 바꿔서 한다.
   기기의 시간대와 상관없이 한국 날짜를 기준으로 삼는다. 여행 중에 열어도 오늘이 어긋나지 않는다. */
const DAY = 86400000;
const dn = s => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY);
const ds = n => new Date(n * DAY).toISOString().slice(0, 10);
const addDays = (s, k) => ds(dn(s) + k);
const dowOf = s => (dn(s) + 4) % 7;                    // 0 일요일
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const weekStart = s => addDays(s, -((dowOf(s) + 6) % 7)); // 그 주 월요일
const ymOf = s => s.slice(0, 7);
const yOf = s => +s.slice(0, 4);
const daysIn = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
const addMonth = (ym, k) => {
  const t = +ym.slice(0, 4) * 12 + (+ym.slice(5, 7) - 1) + k;
  return Math.floor(t / 12) + '-' + p2(t % 12 + 1);
};
const yearDays = y => dn(y + 1 + '-01-01') - dn(y + '-01-01');
const dayOfYear = s => dn(s) - dn(s.slice(0, 4) + '-01-01') + 1;
const monthName = ym => +ym.slice(5, 7) + '월';
const mdText = s => +s.slice(5, 7) + '월 ' + +s.slice(8, 10) + '일';
const mdShort = s => +s.slice(5, 7) + '/' + +s.slice(8, 10);

let FAKE_NOW = null;                                    // 테스트에서만 쓴다
const nowMs = () => FAKE_NOW == null ? Date.now() : FAKE_NOW;
const today = () => new Date(nowMs() + 9 * 3600 * 1000).toISOString().slice(0, 10);
const kstHour = () => new Date(nowMs() + 9 * 3600 * 1000).getUTCHours();
/* 기록이 있는 날과 오늘 사이가 며칠인지 */
const agoText = s => {
  const d = dn(today()) - dn(s);
  return d <= 0 ? '오늘' : d === 1 ? '어제' : d + '일 전';
};

/* ---------- 기기에 남기는 것 ----------
   내가 누구인지, 낮밤 설정, 마지막으로 받은 기록. 막혀 있는 브라우저에서도 앱은 그대로 돌아야 한다 */
const store = {
  get(k, d) { try { const v = localStorage.getItem('ounwan.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ounwan.' + k, JSON.stringify(v)); } catch (e) { /* 가득 찼거나 막힘 */ } },
  del(k) { try { localStorage.removeItem('ounwan.' + k); } catch (e) { /* 막힘 */ } },
};

/* ---------- 기록 저장고 ----------
   members : 시트 2행에 적힌 순서 그대로의 이름
   days    : { '2026-12-23': { 철수: ['홈트'] } }   셀에 적힌 글자를 종목으로 바꾼 것
   targets : { 2026: { 철수: 130 } }
   server  : 2 는 옛 서버, 3 은 한 번에 다 주는 새 서버 */
const DB = {
  members: [], days: {}, cells: {}, targets: {}, server: 0, at: 0, fromCache: false, oldTo: '',
  quote: null, inbody: { loaded: false, records: [], members: {} }, edits: [],
};

/* 옛 서버(?Q=dashboard) 응답. 시트를 그대로 옮긴 2차원 배열이다.
   행 번호를 믿지 않고 A열에 적힌 말과 날짜만 보고 읽는다 */
function fromGrid(rows) {
  const out = { m: [], g: {}, d: [] };
  const ti = rows.findIndex(r => String(r[0] || '').trim() === '목표 일수');
  const nameRow = rows[ti > 0 ? ti - 1 : 1] || [];
  for (let j = 1; j < nameRow.length; j++) {
    const n = String(nameRow[j] == null ? '' : nameRow[j]).trim();
    if (!n || n === '평균') break;
    out.m.push(n);
  }
  const N = out.m.length;
  let plain = null;
  // 이름 행보다 위에는 오늘 날짜(A1)가 있어 기록으로 잘못 읽힐 수 있다. 그 아래부터만 본다
  for (const r of rows.slice(ti > 0 ? ti : 2)) {
    const k = String(r[0] == null ? '' : r[0]).trim();
    if (k === '목표 일수') plain = r;
    const y = k.match(/^목표 일수\s*(\d{4})$/);
    if (y) { out.g[y[1]] = out.m.map((_, j) => +r[j + 1] || 0); continue; }
    if (!/^\d{4}-\d{2}-\d{2}/.test(k)) continue;
    const date = k.includes('T') ? new Date(new Date(k).getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10) : k.slice(0, 10);
    let line = null;
    for (let j = 0; j < N; j++) {
      const c = String(r[j + 1] == null ? '' : r[j + 1]).trim();
      if (!c || !isNaN(Number(c))) continue;            // 숫자는 집계 칸이다
      (line = line || {})[j] = c;
    }
    if (line) out.d.push([date, line]);
  }
  // 연도별 목표 행이 하나도 없던 시절의 시트라면 '목표 일수' 를 올해 목표로 본다
  const Y = today().slice(0, 4);
  if (plain && !out.g[Y]) out.g[Y] = out.m.map((_, j) => +plain[j + 1] || 0);
  return out;
}

/* 지난 해 기록의 보관 줄. 카톡봇이 25_전체 를 통째로 읽기 때문에 그 탭은 봇이 아는 모양 그대로 두고,
   오래된 해의 기록과 목표는 다른 탭에 둔 뒤 종목사전 아래쪽의 숨긴 줄로 받는다.
   기록은 한 줄이 한 달이고 목표는 한 줄이 한 해다.
   ['2023-01', '02 이름=클핏|03 이름=수영;이름=요가', '', '']
   ['2025 목표', '이름=100;이름=125', '', ''] */
const isOldRow = r => /^\d{4}(-\d{2}| 목표)$/.test(String(r[0]).trim());
const oldPairs = s => String(s).split(';').map(x => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; });
function oldDays(rows) {
  const out = [];
  for (const r of rows) for (const day of String(r[1]).split('|')) {
    const m = day.match(/^(\d{2}) (.+)$/), ym = String(r[0]).trim();
    if (m && ym[4] === '-') out.push([ym + '-' + m[1], oldPairs(m[2])]);
  }
  return out;
}

/* 받은 묶음(옛 서버든 새 서버든 같은 모양)을 저장고에 담는다 */
function ingest(pack) {
  const dict = pack.dict || [], olds = dict.filter(isOldRow);
  learnSports(dict.filter(r => !isOldRow(r)));
  DB.members = pack.m.slice();
  DB.targets = {};
  for (const r of olds) if (/목표$/.test(String(r[0]).trim())) {
    const g = DB.targets[String(r[0]).trim().slice(0, 4)] = {};
    oldPairs(r[1]).forEach(([n, v]) => { if (DB.members.includes(n) && +v > 0) g[n] = +v; });
  }
  for (const y in pack.g || {}) {
    DB.targets[y] = {};
    pack.m.forEach((n, j) => { const v = +pack.g[y][j] || 0; if (v > 0) DB.targets[y][n] = v; });
  }
  DB.days = {}; DB.cells = {};
  const T = today();
  const put = (date, n, text) => {
    const sp = readCell(text);
    if (!n || !sp.length || date < CONFIG.FIRST_DAY || date > T) return;
    (DB.days[date] = DB.days[date] || {})[n] = sp;       // 같은 날짜 행이 둘이어도 덮지 않고 모은다
    (DB.cells[date] = DB.cells[date] || {})[n] = text;
  };
  DB.oldTo = '';                                         // 이날까지는 앱에서 고치지 못한다. 서버가 그 탭에 쓰지 않는다
  for (const [date, who] of oldDays(olds)) {
    if (date.slice(0, 4) + '-12-31' > DB.oldTo) DB.oldTo = date.slice(0, 4) + '-12-31';
    who.forEach(([n, text]) => { if (DB.members.includes(n)) put(date, n, text); });
  }
  for (const [date, line] of pack.d) for (const j in line) put(date, pack.m[j], line[j]);
  if (pack.quote && pack.quote.q) DB.quote = pack.quote;
  if (pack.inbody) DB.inbody = { loaded: true, records: pack.inbody.records || [], members: pack.inbody.members || {} };
  if (pack.edits) DB.edits = pack.edits;
  if (pack.v) DB.server = pack.v;
  STAT = null;                                           // 계산해 둔 값은 버리고 다시 센다
}

/* ---------- 받아 오기 ----------
   1. 지난번에 받은 것이 기기에 있으면 그것부터 바로 그린다
   2. 뒤에서 새로 받아 달라진 게 있으면 다시 그린다 */
async function getJson(q, ms) {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const t = ctl && setTimeout(() => ctl.abort(), ms || 25000);
  try {
    const r = await fetch(CONFIG.API + '?Q=' + q, ctl ? { signal: ctl.signal } : {});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const txt = await r.text();
    try { return JSON.parse(txt); } catch (e) { throw new Error(/업뎃할 사람이 없/.test(txt) ? 'OLD' : 'NOTJSON'); }   // 옛 서버는 모르는 주소에 이 말로 답한다
  } finally { if (t) clearTimeout(t); }
}

function readCache() {
  const c = store.get('data', null);
  if (!c || c.ver !== CONFIG.APP_VERSION || !c.pack || !c.pack.m) return false;
  try { ingest(c.pack); DB.at = c.at; DB.fromCache = true; return true; } catch (e) { store.del('data'); return false; }
}
function writeCache(pack) { store.set('data', { ver: CONFIG.APP_VERSION, at: DB.at, pack }); }

/* 새 서버의 ?Q=app 하나면 다 온다. 옛 서버로 되돌렸을 때만 세 번 나눠 묻는다.
   ?Q=dashboard 가 더 빨리 와도 먼저 쓰지 않는다. 거기에는 지난 해 보관 줄이 없어 누적과 등급이 틀리게 나온다 */
async function fetchPack() {
  const tryNew = async () => {
    const j = await getJson('app');
    if (!j || !j.v || !Array.isArray(j.m) || !j.m.length) throw new Error('NOTJSON');
    return j;
  };
  const old = async () => {
    const grid = await getJson('dashboard');
    if (!Array.isArray(grid)) throw new Error('기록을 읽지 못했어요');
    const pack = fromGrid(grid);
    if (!pack.m.length) throw new Error('시트에서 이름 행을 찾지 못했어요');
    pack.v = 2;
    // 명언과 인바디는 늦게 와도 되고 실패해도 된다
    pack.late = Promise.all([getJson('quotejson').catch(() => null), getJson('inbody').catch(() => null)]);
    return pack;
  };
  // 지난번에 옛 서버였으면 기다리는 동안 미리 물어 둔다. 그래도 새 서버가 답하면 그쪽을 쓴다
  const early = store.get('server', 0) === 2 ? old() : null;
  if (early) early.catch(() => {});
  for (let left = 1; ; left--) {
    try { return await tryNew(); }
    catch (e) {
      if (e.message === 'OLD') return early || old();
      // 구글이 이따금 엉뚱한 화면을 준다. 한 번만 다시 묻는다
      if (!left || !/^(HTTP|NOTJSON)/.test(e.message)) throw e;
      await new Promise(r => setTimeout(r, 700));
    }
  }
}

let LOADING = null;
async function refresh() {
  if (LOADING) return LOADING;
  LOADING = (async () => {
    const pack = await fetchPack();
    const late = pack.late; delete pack.late;
    DB.at = nowMs(); DB.fromCache = false;
    // 옛 서버에서는 명언과 인바디가 아직 없다. 지난번 것을 그대로 두어 화면이 깜빡이지 않게 한다
    ingest(pack);
    store.set('server', pack.v);
    writeCache(pack);
    if (late) {
      const [q, ib] = await late;
      if (q && q.q) pack.quote = q;
      if (ib && Array.isArray(ib.records) && !ib.error) pack.inbody = { records: ib.records, members: ib.members || {} };
      if (pack.quote) DB.quote = pack.quote;
      if (pack.inbody) DB.inbody = { loaded: true, records: pack.inbody.records, members: pack.inbody.members };
      writeCache(pack);
    }
    return pack;
  })();
  try { return await LOADING; } finally { LOADING = null; }
}

/* 서버에 쓰기. text/plain 으로 보내야 브라우저가 사전 확인(preflight)을 하지 않는다 */
async function post(body) {
  const r = await fetch(CONFIG.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
/* 새 서버에만 있는 일을 부를 수 있는지 */
const serverReady = () => DB.server >= 3;

/* 목표. 그 해에 정한 게 없으면 올해에 한해 작년 목표를 빌려 쓴다 (새해 첫날 화면이 비지 않게) */
function targetOf(name, year) {
  const y = String(year);
  const own = DB.targets[y] && DB.targets[y][name];
  if (own) return own;
  if (y === today().slice(0, 4)) { const prev = DB.targets[+y - 1]; return (prev && prev[name]) || 0; }
  return 0;
}
const hasOwnTarget = (name, year) => !!(DB.targets[year] && DB.targets[year][name]);
