/* ===== js/record.js =====
   PIN 으로 본인임을 확인하고 하는 일. 내 기록 고치기, 새해 목표 정하기.
   평소 기록은 카톡으로 하고, 여기서는 빠뜨렸거나 잘못 적힌 날을 바로잡는다.
   바꾼 내용은 시트의 '수정이력' 탭에 남는다. */
let PIN = null;                                         // 이번에 앱을 켠 동안만 기억한다. 기기에는 남기지 않는다
const hasPin = n => !!(DB.inbody.members[n] && DB.inbody.members[n].hasPin);

function pinFields(n, opt) {
  opt = opt || {};
  if (hasPin(n)) return `<label class="fd"><span>PIN 숫자 4자리</span><input id="pin1" type="password" inputmode="numeric" maxlength="4" autocomplete="off" value="${PIN && PIN.n === n ? PIN.pin : ''}"></label>`;
  return `<div class="note"><b>${esc(n)}님은 처음이라 PIN을 정해요.</b> 다른 사람이 내 기록을 바꾸지 못하게 하는 숫자 4자리예요.</div>
    <div class="two-f"><label class="fd"><span>PIN 정하기</span><input id="pin1" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label><label class="fd"><span>한 번 더</span><input id="pin2" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label></div>${opt.height ? '<label class="fd"><span>키 (cm). BMI를 셈할 때 써요</span><input id="pinH" type="number" inputmode="decimal" step="0.1" placeholder="175"></label>' : ''}`;
}
const msg = (t, ok) => { const m = $('fmsg'); if (m) { m.textContent = t || ''; m.className = 'fmsg' + (ok ? ' ok' : ''); } };
/* PIN 을 확인하고 서버에 보낸다. 실패하면 이유를 적고 false 를 준다 */
async function send(n, body, btn) {
  const pin = ($('pin1') || {}).value || '', first = !hasPin(n);
  if (!/^\d{4}$/.test(pin)) { msg('PIN은 숫자 4자리예요'); return false; }
  if (first && $('pin2').value !== pin) { msg('두 PIN이 서로 달라요'); return false; }
  const h = $('pinH') ? Number($('pinH').value) : 0;
  if ($('pinH') && !(h > 100 && h < 230)) { msg('키를 확인해 주세요'); return false; }
  const label = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = '보내는 중'; }
  try {
    if (first) {
      const r = await post({ action: 'setup', name: n, pin, height: h || '' });
      if (!r.ok) { msg(r.error || 'PIN을 정하지 못했어요'); return false; }
      DB.inbody.members[n] = { ...(DB.inbody.members[n] || {}), height: h || null, hasPin: true };
    }
    const r = await post({ ...body, name: n, pin });
    if (!r.ok) { msg(r.error || '저장하지 못했어요'); return false; }
    PIN = { n, pin };
    return r;
  } catch (e) { msg('인터넷 연결이 고르지 않아요. 잠시 뒤 다시 눌러 주세요'); return false; }
  finally { if (btn && btn.isConnected) { btn.disabled = false; btn.textContent = label; } }
}
const needServer = what => openSheet(`<h2>${what}</h2><p class="lead">서버를 새 버전으로 올린 뒤에 쓸 수 있어요. 그때까지는 카톡이나 시트에서 해 주세요.</p>
  <details class="how"><summary>관리자가 할 일</summary><ol><li>시트에서 확장 프로그램, Apps Script를 열어요</li><li>새 코드를 붙여 넣고 저장해요</li><li>배포, 배포 관리, 연필, 버전을 새 버전으로, 배포를 눌러요. 새 배포를 누르면 주소가 바뀌니 누르지 않아요</li></ol></details>`);

/* ---------- 내 기록 고치기 ---------- */
function openEdit(d) {
  const n = me(); if (!n) return;
  if (!serverReady()) return needServer('기록 고치기');
  const raw = (DB.cells[d] && DB.cells[d][n]) || '', mine = Object.entries(person(n).sp).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const chips = [...mine, ...Object.keys(SPORT)].filter((k, i, a) => a.indexOf(k) === i && !['기타', '출산'].includes(k));
  openSheet(`<h2>${mdText(d)} ${DOW[dowOf(d)]}요일</h2><p class="lead">${esc(n)}님의 이날 기록이에요. 평소 기록은 카톡으로 남겨 주세요.</p>
    <label class="fd"><span>한 운동</span><input id="edTx" value="${esc(raw)}" placeholder="수영, 헬스" oninput="edSync()" autocomplete="off"></label>
    <div class="chips" id="edCh">${chips.map((k, i) => `<button type="button" class="${i > 11 ? 'more' : ''}" data-k="${esc(k)}" onclick="edToggle('${esc(k)}')">${emo(k)} ${esc(k)}</button>`).join('')}<button type="button" class="plus" onclick="$('edCh').classList.add('all');this.remove()">더 보기</button></div>
    ${pinFields(n)}<p id="fmsg" class="fmsg" role="status"></p>
    <div class="btns"><button class="btn" onclick="saveEdit('${d}',this)">저장</button>${raw ? `<button class="btn ghost" onclick="$('edTx').value='';edSync();saveEdit('${d}',this)">이날 기록 지우기</button>` : ''}</div>`);
  edSync();
}
const edList = () => $('edTx').value.split(/[,\u00b7]+/).map(s => s.trim()).filter(Boolean);
function edSync() { const on = readCell($('edTx').value); document.querySelectorAll('#edCh [data-k]').forEach(b => b.classList.toggle('on', on.includes(b.dataset.k))); }
function edToggle(k) { const a = edList(), i = a.findIndex(x => readCell(x).includes(k)); if (i >= 0) a.splice(i, 1); else a.push(k); $('edTx').value = a.join(', '); edSync(); }
async function saveEdit(d, btn) {
  const n = me(), text = edList().join(', ');
  if (/^[\d\s.]+$/.test(text) && text) return msg('숫자만으로는 적을 수 없어요');
  const r = await send(n, { action: 'log', date: d, text }, btn); if (!r) return;
  if (text) { (DB.days[d] = DB.days[d] || {})[n] = readCell(text); (DB.cells[d] = DB.cells[d] || {})[n] = text; }
  else if (DB.days[d]) { delete DB.days[d][n]; if (DB.cells[d]) delete DB.cells[d][n]; if (!Object.keys(DB.days[d]).length) delete DB.days[d]; }
  STAT = null; closeSheet(); paint(); toast(text ? '저장했어요' : '지웠어요');
  refresh().then(paint).catch(() => {});
}

/* ---------- 새해 목표 ----------
   제안은 올해 실제로 한 날에서 나온다. 고르는 것은 본인이다 */
function goalIdeas(n, y) {
  const S = stat(), last = person(n).y[y - 1] || 0, k = y - 1 === S.Y ? dayOfYear(S.T) : yearDays(y - 1), full = Math.round(last / k * yearDays(y - 1));
  const base = Math.max(full, 24), r5 = v => Math.round(v / 5) * 5;
  return [['지금만큼', Math.max(10, r5(base))], ['조금 더', Math.max(15, r5(base * 1.1))], ['일주일에 세 번', 156]].filter((x, i, a) => a.findIndex(z => z[1] === x[1]) === i);
}
function openGoal(y) {
  y = +y; const S = stat(), n = me(), started = S.T >= `${y}-01-01`;
  const rows = DB.members.map(m => ({ m, last: pace(m, y - 1), v: hasOwnTarget(m, y) ? DB.targets[y][m] : 0 })).sort((a, b) => (b.m === n) - (a.m === n) || b.v - a.v || b.last.done - a.last.done);
  const tot = sum(rows.map(r => r.v)), cnt = rows.filter(r => r.v).length;
  const mine = n && pace(n, y - 1), cur = n && hasOwnTarget(n, y) ? DB.targets[y][n] : 0, ideas = n ? goalIdeas(n, y) : [];
  openSheet(`<h2>${y}년 목표</h2><p class="lead">${cnt ? `${cnt}명이 정했고, 모두 더하면 ${comma(tot)}일이에요.` : '아직 아무도 정하지 않았어요.'} ${started ? '' : '1월 1일부터 새 레인에서 출발해요.'}</p>
    ${n ? `<div class="goal"><p><b>${esc(n)}</b> ${y - 1}년에는 ${mine.target ? `목표 ${mine.target}일에 ` : ''}${mine.done}일 했어요.</p>
      <div class="gset"><button onclick="goalStep(-5)" aria-label="5일 줄이기">-5</button><input id="gv" class="num" type="number" inputmode="numeric" min="1" max="${yearDays(y)}" value="${cur || ideas[0][1]}" oninput="goalSay(${y})"><button onclick="goalStep(5)" aria-label="5일 늘리기">+5</button></div>
      <p id="gsay" class="gsay"></p><div class="chips">${ideas.map(([t, v]) => `<button type="button" class="show" onclick="$('gv').value=${v};goalSay(${y})">${t} ${v}일</button>`).join('')}</div>
      ${serverReady() ? `${pinFields(n)}<p id="fmsg" class="fmsg" role="status"></p><div class="btns"><button class="btn wide" onclick="saveGoal(${y},this)">${cur ? '목표 바꾸기' : '이걸로 정하기'}</button></div>` : `<p class="fine">지금은 여기서 바로 저장되지 않아요. 숫자를 정했으면 카톡방에 알려 주세요. 관리자는 시트의 '목표 일수 ${y}' 행에 적으면 돼요.</p><div class="btns"><button class="btn wide" onclick="copyText('${esc(n)} ${y}년 목표 '+$('gv').value+'일','복사했어요. 카톡방에 붙여 넣으세요')">${icon('copy', 19)}카톡에 알릴 글 복사</button></div>`}</div>` : `<p class="fine">첫 화면에서 본인을 고르면 여기서 목표를 정할 수 있어요.</p>`}
    <h3>모두의 목표</h3><ul class="gl">${rows.map(r => `<li>${who(r.m, 28)}<span>${y - 1}년 ${r.last.done}일</span><b class="num${r.v ? '' : ' no'}">${r.v || '-'}</b></li>`).join('')}</ul>`);
  if (n) goalSay(y);
}
function goalStep(k) { const i = $('gv'); i.value = clamp((+i.value || 0) + k, 1, 366); i.dispatchEvent(new Event('input')); }
function goalSay(y) {
  const v = +$('gv').value || 0, n = me(), last = person(n).y[y - 1] || 0, w = v / yearDays(y) * 7, e = $('gsay'); if (!e) return;
  e.textContent = v < 1 ? '' : `일주일에 ${w < 1 ? '한 번이 채 안 돼요' : w.toFixed(1) + '번꼴이에요'}. ${y - 1}년보다 ${v === last ? '같은 양이에요' : `${Math.abs(v - last)}일 ${v > last ? '많아요' : '적어요'}`}.`;
}
async function saveGoal(y, btn) {
  const n = me(), v = +$('gv').value;
  if (!(v >= 1 && v <= 366)) return msg('1에서 366 사이로 적어 주세요');
  const r = await send(n, { action: 'goal', year: y, days: v }, btn); if (!r) return;
  (DB.targets[y] = DB.targets[y] || {})[n] = v; STAT = null; paint(); openGoal(y); toast(`${y}년 목표 ${v}일로 정했어요`);
  refresh().then(paint).catch(() => {});
}
