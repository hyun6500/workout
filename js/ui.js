/* ===== js/ui.js =====
   화면 조각. 아이콘, 수모 얼굴, 창(시트), 알림, 복사와 공유, 화면 이동.
   숫자를 세는 일은 stats.js 가 하고 여기서는 받은 값을 그리기만 한다. */

/* ---------- 아이콘 ----------
   24칸 격자에 선으로 그렸다. 이모지는 종목과 바다 생물에만 쓴다 */
const ICON = {
  today: '<path d="M3 8.5c1.8 0 1.8 1.5 3.6 1.5s1.8-1.5 3.6-1.5 1.8 1.5 3.6 1.5 1.8-1.5 3.6-1.5 1.8 1.5 3.6 1.5M3 14c1.8 0 1.8 1.5 3.6 1.5S8.4 14 10.2 14s1.8 1.5 3.6 1.5S15.6 14 17.4 14s1.8 1.5 3.6 1.5"/>',
  rank: '<path d="M9 20V9h6v11M3 20v-6h6M15 20v-8h6v8M2 20h20M12 3l.9 1.8 2 .3-1.45 1.4.35 2L12 7.55l-1.8.95.35-2L9.1 5.1l2-.3z"/>',
  us: '<rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/><path d="M3.5 9.5h17M8 2.5v4M16 2.5v4M7.5 13.5h2M11 13.5h2M14.5 13.5h2M7.5 17h2M11 17h2"/>',
  me: '<path d="M4.5 12.5a7.5 7.5 0 0 1 15 0c-2.2-1-4.8-1.5-7.5-1.5s-5.3.5-7.5 1.5z"/><path d="M4.5 12.5v1a7.5 7.5 0 0 0 15 0v-1"/><circle cx="9.2" cy="14.6" r="1.9"/><circle cx="14.8" cy="14.6" r="1.9"/><path d="M11.1 14.3h1.8"/>',
  find: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M6 9l6 6 6-6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="12" rx="2"/><path d="M15.5 8.5V5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  share: '<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="m4 17.5 5-4 3.5 2.5 3.5-3.5 4.5 4"/>',
  edit: '<path d="M4 20l1-4.5L16 4.5a1.9 1.9 0 0 1 2.7 0l.8.8a1.9 1.9 0 0 1 0 2.7L8.5 19z"/><path d="m14.5 6 3.5 3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7M10.5 10.5v5.5M13.5 10.5v5.5"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
  flag: '<path d="M5.5 21V4M5.5 4.5c4-2 7 2 13 0v9c-6 2-9-2-13 0"/>', camera: '<path d="M4 8h3.5L9 5.5h6L16.5 8H20a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.7"/>',
  swap: '<path d="M4 8.5h14M14 4.5l4 4-4 4M20 15.5H6M10 11.5l-4 4 4 4"/>',
  refresh: '<path d="M20 11.5A8 8 0 1 0 18 17M20 5v6.5h-6.5"/>',
};
const icon = (k, s) => `<svg class="ic" width="${s || 22}" height="${s || 22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k] || ''}</svg>`;

/* ---------- 수모 ----------
   사람마다 수모 색이 하나씩 있다. 색만으로 사람을 구분하게 하지 않고 늘 이름을 함께 쓴다 */
const CAPS = ['#E5382C', '#F08A12', '#F4C21F', '#7DB62B', '#12936A', '#1D3F8F', '#2F7DE1', '#7446D8', '#C240B4', '#F279A8', '#F4F7F8', '#6B4A34',
  '#0E7C86', '#A3203A', '#B8860B', '#4B5563', '#0EA5A5', '#D9572B', '#5B8C2A', '#8E6BE8'];
const capColor = n => { const i = DB.members.indexOf(n); return CAPS[(i < 0 ? 15 : i) % CAPS.length]; };
/* 얼굴 하나. 오늘 운동했으면 웃고, 아직이면 가만히 있는다 */
function cap(n, size, mood) {
  const c = capColor(n), happy = mood == null ? didOn(n, today()) : mood;
  return `<svg class="cap" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="17" r="12.6" fill="var(--skin)"/><path d="M3.4 16.9C3.4 9.3 9 3.6 16 3.6s12.6 5.7 12.6 13.3C24.8 15 20.5 14 16 14s-8.8 1-12.6 2.9z" fill="${c}" stroke="var(--cap-line)" stroke-width=".7"/><path d="M9 8.9c1.7-1.7 3.7-2.6 6-2.8" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round"/><path d="M3.6 17.7l4.3.4M28.4 17.7l-4.3.4M14.6 18.6h2.8" stroke="#12303C" stroke-width="1.3"/><ellipse cx="11.2" cy="18.7" rx="3.5" ry="2.7" fill="#12303C"/><ellipse cx="20.8" cy="18.7" rx="3.5" ry="2.7" fill="#12303C"/><path d="M9.6 17.7l1.5-.6M19.2 17.7l1.5-.6" stroke="#8FE3F5" stroke-width="1" stroke-linecap="round"/><path d="${happy ? 'M12.7 24.3c1.9 2 4.7 2 6.6 0' : 'M13.7 25h4.6'}" fill="none" stroke="#12303C" stroke-width="1.4" stroke-linecap="round"/></svg>`;
}

/* ---------- 나 ----------
   이 기기를 쓰는 사람. 로그인은 없고 한 번 고르면 기억한다 */
const me = () => { const n = store.get('me', null); return DB.members.includes(n) ? n : null; };
function setMe(n) { if (n) store.set('me', n); else store.del('me'); }

/* ---------- 알림 ---------- */
let TOAST_T = null;
function toast(msg, ms) {
  const t = $('toast'); if (!t) return;
  t.textContent = msg; t.classList.add('on');
  clearTimeout(TOAST_T); TOAST_T = setTimeout(() => t.classList.remove('on'), ms || 2400);
}

/* ---------- 창 ----------
   아래에서 올라오는 창 하나를 돌려 쓴다. 뒤로 가기를 누르면 창만 닫힌다 */
let SHEET_BACK = null;
/* 창이나 결산이 떠 있는 동안 뒤쪽은 눌리지도 읽히지도 않게 한다 */
function syncBehind() {
  const s = !$('sheet').hidden, w = !$('wrap').hidden;
  ['top', 'main', 'stamp', 'bar'].forEach(i => { $(i).inert = s || w; });
  $('wrap').inert = s;
  document.body.classList.toggle('locked', s || w);
}
function openSheet(html, opt) {
  opt = opt || {};
  const w = $('sheet'), wasOpen = !w.hidden;
  $('sheetBody').className = 'sheet-body ' + (opt.cls || '');
  $('sheetBody').innerHTML = `<button class="sheet-x" onclick="closeSheet()" aria-label="닫기">${icon('close', 20)}</button>${html}`;
  w.hidden = false; syncBehind();
  if (!wasOpen) { SHEET_BACK = document.activeElement; pushNav({ sheet: 1 }); }
  $('sheetBody').scrollTop = 0;
  const f = $('sheetBody').querySelector('[autofocus]') || $('sheetBody').querySelector('h2');
  if (f) { if (f.tagName === 'H2') f.tabIndex = -1; f.focus({ preventScroll: true }); }
}
function hideSheet() {
  const w = $('sheet'); if (w.hidden) return;
  w.hidden = true; $('sheetBody').innerHTML = ''; syncBehind();
  if (SHEET_BACK && SHEET_BACK.focus) { try { SHEET_BACK.focus({ preventScroll: true }); } catch (e) { /* 사라진 단추 */ } }
  SHEET_BACK = null;
}
function closeSheet() {
  if ($('sheet').hidden) return;
  hideSheet();
  if (history.state && history.state.sheet) history.back();
}

/* ---------- 화면 이동 ----------
   주소 뒤의 #me/철수 같은 말이 곧 화면이다. 링크를 보내면 같은 화면이 열린다 */
const VIEW = { page: 'today', arg: null };
const PAGES = {};                                       // page-*.js 가 자기 그리는 함수를 등록한다
function pushNav(extra) { try { history.pushState({ page: VIEW.page, arg: VIEW.arg, ...extra }, '', location.href); } catch (e) { /* 막힘 */ } }
const hashOf = (p, a) => '#' + p + (a ? '/' + encodeURIComponent(a) : '');
function readHash() {
  const [p, a] = location.hash.replace(/^#/, '').split('/');
  return { page: PAGES[p] ? p : 'today', arg: a ? decodeURIComponent(a) : null };
}
function go(page, arg, how) {
  // 창이 떠 있는 채로 다른 화면을 누르면 창의 기록을 지우고 넘어간다. 뒤로 가기가 엉키지 않게 하려는 것이다
  if (!$('sheet').hidden) { hideSheet(); try { history.replaceState({ page: VIEW.page, arg: VIEW.arg }, '', location.href); } catch (e) { /* 막힘 */ } }
  const same = VIEW.page === page && VIEW.arg === (arg || null);
  VIEW.page = page; VIEW.arg = arg || null;
  if (how !== 'pop') {
    try { history[same || how === 'replace' ? 'replaceState' : 'pushState']({ page, arg: arg || null }, '', hashOf(page, arg)); } catch (e) { /* 막힘 */ }
  }
  paint();
  if (!same || how === 'pop') window.scrollTo(0, 0);
}
function paint() {
  hideTip();
  document.querySelectorAll('[data-go]').forEach(b => { const on = b.dataset.go === VIEW.page; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const m = $('main');
  if (!DB.members.length) { m.innerHTML = VIEW.err ? errorHtml(VIEW.err) : loadingHtml(); return; }
  m.className = 'page-' + VIEW.page;
  m.innerHTML = PAGES[VIEW.page](VIEW.arg);
  const af = PAGES[VIEW.page + ':after']; if (af) af(VIEW.arg);
  document.title = (VIEW.page === 'me' && VIEW.arg ? VIEW.arg + ' | ' : '') + '오운완';
}
const loadingHtml = () => `<div class="wait"><div class="wait-lane"><i></i></div><p>기록을 불러오고 있어요</p></div>`;
const errorHtml = e => `<div class="wait"><h2>기록을 불러오지 못했어요</h2><p>인터넷 연결을 확인하고 다시 눌러 주세요.</p><button class="btn" onclick="boot(true)">다시 불러오기</button><p class="fine">${esc(e)}</p></div>`;

/* ---------- 고르는 줄 ---------- */
const seg = (items, cur, fn, label) => `<div class="seg" role="tablist" aria-label="${esc(label || '')}">${items.map(([k, t]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? 'on' : ''}" onclick="${fn}('${k}')">${esc(t)}</button>`).join('')}</div>`;
const stepper = (text, prev, next, fn) => `<div class="step"><button ${prev == null ? 'disabled' : ''} onclick="${fn}('${prev}')" aria-label="이전">${icon('back', 20)}</button><b>${esc(text)}</b><button ${next == null ? 'disabled' : ''} onclick="${fn}('${next}')" aria-label="다음">${icon('next', 20)}</button></div>`;
const sec = (title, body, opt) => { opt = opt || {}; return `<section class="sec ${opt.cls || ''}" ${opt.id ? `id="${opt.id}"` : ''}><header><h2>${title}</h2>${opt.side || ''}</header>${opt.lead ? `<p class="lead">${opt.lead}</p>` : ''}${body}</section>`; };
const who = (n, size) => `<button class="who" onclick="go('me','${esc(n)}')">${cap(n, size || 26)}<b>${esc(n)}</b></button>`;

/* ---------- 복사와 공유 ---------- */
async function copyText(t, done) {
  try { await navigator.clipboard.writeText(t); }
  catch (e) {
    const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a);
    a.select(); try { document.execCommand('copy'); } catch (x) { a.remove(); toast('복사하지 못했어요. 글을 길게 눌러 복사해 주세요'); return false; }
    a.remove();
  }
  toast(done || '복사했어요'); return true;
}
const IN_KAKAO = /KAKAOTALK/i.test(navigator.userAgent || '');

/* ---------- 눌러서 값 보기 ---------- */
function hideTip() { const t = $('tip'); if (t) t.hidden = true; }
function showTip(x, y, html) {
  const t = $('tip'); t.innerHTML = html; t.hidden = false;
  const w = t.offsetWidth, h = t.offsetHeight, W = document.documentElement.clientWidth;
  t.style.left = clamp(x - w / 2, 8, W - w - 8) + 'px';
  t.style.top = (y - h - 12 < 8 ? y + 16 : y - h - 12) + 'px';
}
/* data-tip 이 붙은 것은 누르거나 마우스를 올리면 값을 보여 준다 */
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest && e.target.closest('[data-tip]'); if (el) tipFor(el); else hideTip(); });
document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) tipFor(el); else hideTip(); });
document.addEventListener('focusin', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el && el.matches(':focus-visible')) tipFor(el); });
function tipFor(el) { const r = el.getBoundingClientRect(); showTip(r.left + r.width / 2, r.top, esc(el.dataset.tip).replace(/\n/g, '<br>')); }
