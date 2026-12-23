/* ===== js/main.js =====
   켜기. 테마, 첫 그림, 새로 받기, 뒤로 가기. 반드시 맨 마지막에 읽힌다. */

/* 낮과 밤. 고른 적이 없으면 기기 설정을 따른다 */
const sysDark = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
function applyTheme() {
  const t = store.get('theme', null) || (sysDark() ? 'dark' : 'light');
  document.documentElement.dataset.theme = t;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#07181F' : '#F1F7F8';
  const b = $('themeBtn'); if (b) { b.innerHTML = icon(t === 'dark' ? 'sun' : 'moon'); b.setAttribute('aria-label', t === 'dark' ? '밝은 화면으로' : '어두운 화면으로'); }
}
function flipTheme() { store.set('theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); applyTheme(); }
if (typeof matchMedia === 'function') { const q = matchMedia('(prefers-color-scheme: dark)'); if (q.addEventListener) q.addEventListener('change', applyTheme); }

function stamp() {
  const t = new Date(DB.at + 9 * 3600 * 1000).toISOString(), n = me();
  $('stamp').innerHTML = DB.at ? `${mdText(t.slice(0, 10))} ${t.slice(11, 16)}에 받은 기록이에요. <button onclick="reload()">새로 받기</button>${n ? ` 이 기기는 ${esc(n)}님으로 기억하고 있어요. <button onclick="openWho()">바꾸기</button>` : ''}` : '';
}
function openWho() {
  openSheet(`<h2>누구세요?</h2><p class="lead">이 기기에서만 기억해요.</p><div class="caps">${DB.members.map(m => `<button onclick="closeSheet();chooseMe('${esc(m)}')">${cap(m, 44, true)}<b>${esc(m)}</b></button>`).join('')}</div>${me() ? '<div class="btns"><button class="btn ghost" onclick="closeSheet();setMe(null);paint();stamp()">고르지 않기</button></div>' : ''}`);
}

/* 달라진 게 있을 때만 다시 그린다. 창을 열고 무언가 적는 중이면 건드리지 않는다 */
let LAST_SIG = '';
const signature = () => { const d = Object.keys(DB.days).sort().slice(-40); return JSON.stringify([today(), DB.members, DB.targets, Object.keys(DB.days).length, d.map(k => DB.days[k]), DB.inbody.records.length, DB.quote && DB.quote.q, DB.server]); };
function repaint() {
  const s = signature(); stamp();
  if (s === LAST_SIG) return;
  LAST_SIG = s;
  if (!$('sheet').hidden || !$('wrap').hidden) return;
  const y = window.scrollY; paint(); window.scrollTo(0, y);
}
async function reload() { toast('새로 받고 있어요'); try { await refresh(); LAST_SIG = ''; repaint(); toast('새로 받았어요'); } catch (e) { toast('받지 못했어요. 인터넷 연결을 확인해 주세요'); } }

async function boot(force) {
  VIEW.err = null;
  Object.assign(VIEW, readHash());
  try { history.replaceState({ page: VIEW.page, arg: VIEW.arg }, '', location.href); } catch (e) { /* 막힘 */ }
  if (!force && readCache()) { LAST_SIG = signature(); stamp(); }
  paint();
  try { await refresh(); }
  catch (e) { if (!DB.members.length) { VIEW.err = e.message === 'NOTJSON' ? '서버가 엉뚱한 답을 보냈어요' : e.message; paint(); } else toast('새 기록을 받지 못해 지난번 기록을 보여 드려요', 3600); return; }
  repaint(); cheer();
}

window.addEventListener('popstate', e => {
  const s = e.state || {};
  if (!$('wrap').hidden && !s.wrap) hideWrap();
  if (!$('sheet').hidden && !s.sheet) { hideSheet(); if (s.page === VIEW.page && (s.arg || null) === VIEW.arg) { LAST_SIG = ''; repaint(); return; } }
  const h = s.page ? s : readHash();
  if (h.page !== VIEW.page || (h.arg || null) !== VIEW.arg) go(h.page, h.arg, 'pop');
});
window.addEventListener('hashchange', () => { const h = readHash(); if (h.page !== VIEW.page || h.arg !== VIEW.arg) go(h.page, h.arg, 'pop'); });
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) closeSheet(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('sheet').hidden) closeSheet(); else if (!$('wrap').hidden) closeWrap(); }
  if (!$('wrap').hidden && $('sheet').hidden) { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); wrapStep(1); } if (e.key === 'ArrowLeft') wrapStep(-1); }
});
/* 다시 보러 왔을 때 오래됐거나 날이 바뀌었으면 새로 받는다 */
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !DB.at) return;
  if (nowMs() - DB.at > 3 * 60 * 1000 || stat().T !== today()) { if (stat().T !== today()) { STAT = null; LAST_SIG = ''; } refresh().then(repaint).catch(() => {}); }
});
document.querySelectorAll('[data-ic]').forEach(e => { e.innerHTML = icon(e.dataset.ic, 25); });
applyTheme();
boot();
