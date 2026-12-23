/* ===== js/inbody.js =====
   인바디. 재고 적은 값의 흐름을 보여 준다. 저장과 삭제는 PIN 이 맞아야 되고,
   본인이 나만 보기로 바꾸면 서버가 값을 아예 내려보내지 않는다. */
const IB_M = [
  ['weight', '몸무게', 'kg', 1, -1], ['smm', '골격근량', 'kg', 1, 1], ['bfm', '체지방량', 'kg', 1, -1], ['pbf', '체지방률', '%', 1, -1],
];
const IB_X = [['bmi', 'BMI', '', 1], ['whr', '복부지방률', '', 2], ['vfl', '내장지방레벨', '', 0], ['tbw', '체수분', 'L', 1], ['protein', '단백질', 'kg', 1], ['mineral', '무기질', 'kg', 2], ['bmr', '기초대사량', 'kcal', 0], ['score', '인바디 점수', '점', 0]];
let IB_OPEN = null;                                     // 나만 보기인 기록을 PIN 으로 연 경우 { n, records }

function ibRecs(n) {
  const src = IB_OPEN && IB_OPEN.n === n ? IB_OPEN.records : DB.inbody.records, h = (DB.inbody.members[n] || {}).height;
  return src.filter(r => r.name === n && r.date).map(r => ({ ...r, pbf: r.weight && r.bfm != null ? r.bfm / r.weight * 100 : null, bmi: r.weight && h ? r.weight / (h / 100) ** 2 : null }))
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.ts - b.ts);
}
function inbodyHtml(n) {
  const mine = me() === n, m = DB.inbody.members[n] || {}, hidden = m.private && !(IB_OPEN && IB_OPEN.n === n), a = ibRecs(n);
  if (hidden) return sec('인바디', `<p class="empty">${icon('lock', 18)} 본인만 볼 수 있게 해 둔 기록이에요</p>${mine ? `<div class="btns"><button class="btn ghost" onclick="openIbUnlock('${esc(n)}')">PIN으로 열기</button></div>` : ''}`, { cls: 'ib' });
  if (!a.length) return mine ? sec('인바디', `<p class="lead">재고 온 날 적어 두면 몸무게와 근육, 지방이 어떻게 바뀌는지 볼 수 있어요.</p><div class="btns"><button class="btn ghost" onclick="openIbForm()">${icon('plus', 19)}첫 기록 넣기</button></div>`, { cls: 'ib' }) : '';
  const L = a[a.length - 1], P = a[a.length - 2];
  const chg = (k, dec, good) => { if (!P || P[k] == null || L[k] == null) return ''; const d = L[k] - P[k]; if (Math.abs(d) < 0.5 * 10 ** -dec) return '<small>그대로</small>'; return `<small class="${d * good > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${d.toFixed(dec)}</small>`; };
  return sec('인바디', `<div class="ibs">${IB_M.map(([k, t, u, dec, good]) => { const p = a.filter(r => r[k] != null).map(r => ({ d: r.date, v: r[k] })); return p.length ? `<div><p>${t}</p><b class="num">${L[k] == null ? '-' : L[k].toFixed(dec)}</b><em>${u}</em>${chg(k, dec, good)}${p.length > 1 ? spark(p, { unit: u, dec }) : ''}</div>` : ''; }).join('')}</div>
    <p class="fine">마지막으로 잰 날은 ${L.date.replace(/-/g, '.')}, 모두 ${a.length}번이에요. 바뀐 폭은 바로 앞 측정과 견준 값이고, 선은 바닥이 0이 아니라 가장 낮았던 값이에요.</p>
    <details class="ib-all"><summary>측정 기록 모두 보기</summary><div class="scroll-x"><table class="tb"><thead><tr><th>날짜</th>${IB_M.map(x => `<th>${x[1]}</th>`).join('')}${mine ? '<th></th>' : ''}</tr></thead><tbody>${a.slice().reverse().map(r => `<tr><td>${r.date.slice(2).replace(/-/g, '.')}</td>${IB_M.map(([k, , , dec]) => `<td class="num">${r[k] == null ? '-' : r[k].toFixed(dec)}</td>`).join('')}${mine ? `<td><button onclick="openIbDel(${r.ts})" aria-label="${r.date} 기록 지우기">${icon('trash', 18)}</button></td>` : ''}</tr>`).join('')}</tbody></table></div>
      ${IB_X.some(([k]) => L[k] != null) ? `<p class="fine">${IB_X.filter(([k]) => L[k] != null).map(([k, t, u, dec]) => `${t} ${L[k].toFixed(dec)}${u}`).join(', ')}</p>` : ''}</details>
    ${mine ? `<div class="btns"><button class="btn ghost" onclick="openIbForm()">${icon('plus', 19)}새 측정 넣기</button>${serverReady() ? `<button class="btn ghost" onclick="openIbPriv()">${icon('lock', 18)}${m.private ? '모두에게 보이기' : '나만 보기'}</button>` : ''}</div>` : ''}`, { cls: 'ib' });
}

/* ---------- 넣기 ---------- */
const IB_F = [['weight', '몸무게 kg', '72.5'], ['smm', '골격근량 kg', '32.1'], ['bfm', '체지방량 kg', '14.2']];
function openIbForm() {
  const n = me(); if (!n) return;
  const f = ([k, t, ph]) => `<label class="fd"><span>${t}</span><input id="ib_${k}" type="number" inputmode="decimal" step="any" placeholder="${ph || ''}"></label>`;
  openSheet(`<h2>인바디 넣기</h2><p class="lead">결과지에 적힌 숫자를 그대로 옮겨 주세요. 체지방률과 BMI는 저절로 셈해요.</p>
    <label class="btn ghost wide scan">${icon('camera', 20)}<span id="ibScanT">결과지 사진으로 채우기</span><input type="file" accept="image/*" onchange="ibScan(this)" hidden></label>
    <label class="fd"><span>잰 날</span><input id="ib_date" type="date" value="${today()}" max="${today()}"></label>
    <div class="three-f">${IB_F.map(f).join('')}</div>
    <details class="how"><summary>더 적기 (안 적어도 돼요)</summary><div class="two-f">${IB_X.slice(1).map(([k, t, u]) => f([k, t + (u && u !== '점' ? ' ' + u : '')])).join('')}</div></details>
    ${pinFields(n, { height: true })}<p id="fmsg" class="fmsg" role="status"></p><div class="btns"><button class="btn wide" onclick="saveIb(this)">저장</button></div>`);
}
function ibValues() {
  const v = k => { const e = $('ib_' + k), s = e ? e.value.trim() : ''; return s === '' ? '' : Number(s); };
  const r = { date: $('ib_date').value }; [...IB_F, ...IB_X.slice(1)].forEach(([k]) => { r[k] = v(k); });
  if (!r.date || r.date > today()) return '잰 날을 확인해 주세요';
  if (!(r.weight > 20 && r.weight < 250)) return '몸무게를 확인해 주세요';
  if (!(r.smm > 5 && r.smm < 100)) return '골격근량을 확인해 주세요';
  if (!(r.bfm >= 0 && r.bfm < 150) || r.bfm === '') return '체지방량을 확인해 주세요';
  if (r.bfm >= r.weight) return '체지방량이 몸무게보다 클 수는 없어요';
  if (r.smm >= r.weight) return '골격근량이 몸무게보다 클 수는 없어요';
  return r;
}
async function saveIb(btn) {
  const n = me(), r = ibValues(); if (typeof r === 'string') return msg(r);
  const last = ibRecs(n).pop();
  if (last && Math.abs(last.weight - r.weight) > 8 && !btn.dataset.sure) { btn.dataset.sure = 1; btn.textContent = '맞아요, 저장'; return msg(`지난번 ${last.weight}kg과 차이가 커요. 숫자가 맞으면 한 번 더 눌러 주세요`); }
  const res = await send(n, { action: 'add', record: r }, btn); if (!res) return;
  if (res.added) { (IB_OPEN && IB_OPEN.n === n ? IB_OPEN.records : DB.inbody.records).push(res.added); DB.inbody.loaded = true; }
  closeSheet(); paint(); toast('인바디를 저장했어요');
}
/* 사진에서 숫자 읽기. 제미나이 키는 서버에만 있고 여기서는 줄인 사진만 보낸다 */
async function ibScan(inp) {
  const f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
  $('ibScanT').textContent = '사진을 읽고 있어요. 10초쯤 걸려요'; msg('');
  try {
    const r = await post({ action: 'scan', name: me(), image: await shrink(f, 1600) });
    if (!r.ok) { $('ibScanT').textContent = '결과지 사진으로 채우기'; return msg(r.error || '사진을 읽지 못했어요. 직접 적어 주세요'); }
    const d = r.data || {}; let c = 0;
    [...IB_F, ...IB_X.slice(1)].forEach(([k]) => { if (d[k] != null && $('ib_' + k)) { $('ib_' + k).value = d[k]; c++; } });
    if (d.date && d.date <= today()) $('ib_date').value = d.date;
    $('ibScanT').textContent = `${c}칸을 채웠어요. 숫자가 맞는지 꼭 확인해 주세요`;
  } catch (e) { $('ibScanT').textContent = '결과지 사진으로 채우기'; msg('사진을 보내지 못했어요. 직접 적어 주세요'); }
}
const shrink = (file, max) => new Promise((ok, no) => {
  const u = URL.createObjectURL(file), im = new Image();
  im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.85).split(',')[1]); };
  im.onerror = () => { URL.revokeObjectURL(u); no(new Error('사진')); }; im.src = u;
});

/* ---------- 지우기, 보이는 범위 ---------- */
function openIbDel(ts) {
  const n = me(), r = ibRecs(n).find(x => x.ts === ts); if (!r) return;
  openSheet(`<h2>${r.date.replace(/-/g, '.')} 측정을 지울까요</h2><p class="lead">몸무게 ${r.weight}kg으로 적힌 기록이에요. 지우면 되돌릴 수 없어요.</p>${pinFields(n)}<p id="fmsg" class="fmsg" role="status"></p><div class="btns"><button class="btn red" onclick="doIbDel(${ts},this)">지우기</button><button class="btn ghost" onclick="closeSheet()">그만두기</button></div>`);
}
async function doIbDel(ts, btn) {
  const n = me(); if (!await send(n, { action: 'delete', ts }, btn)) return;
  const drop = a => { const i = a.findIndex(r => r.name === n && r.ts === ts); if (i >= 0) a.splice(i, 1); };
  drop(DB.inbody.records); if (IB_OPEN) drop(IB_OPEN.records);
  closeSheet(); paint(); toast('지웠어요');
}
function openIbPriv() {
  const n = me(), p = (DB.inbody.members[n] || {}).private;
  openSheet(`<h2>${p ? '모두에게 보이기' : '나만 보기'}</h2><p class="lead">${p ? '다른 사람도 내 인바디 기록을 볼 수 있게 돼요.' : '다른 사람에게는 값이 아예 보내지지 않아요. 나는 PIN을 넣어야 볼 수 있어요.'}</p>${pinFields(n)}<p id="fmsg" class="fmsg" role="status"></p><div class="btns"><button class="btn" onclick="doIbPriv(${p ? 0 : 1},this)">${p ? '모두에게 보이기' : '나만 보기'}</button></div>`);
}
async function doIbPriv(on, btn) {
  const n = me(), r = await send(n, { action: 'privacy', on: !!on }, btn); if (!r) return;
  DB.inbody.members[n].private = !!on;
  if (on) { IB_OPEN = { n, records: DB.inbody.records.filter(x => x.name === n) }; DB.inbody.records = DB.inbody.records.filter(x => x.name !== n); }
  else { if (IB_OPEN) DB.inbody.records.push(...IB_OPEN.records); IB_OPEN = null; }
  closeSheet(); paint(); toast(on ? '나만 볼 수 있어요' : '모두가 볼 수 있어요');
}
function openIbUnlock(n) { openSheet(`<h2>내 인바디 열기</h2>${pinFields(n)}<p id="fmsg" class="fmsg" role="status"></p><div class="btns"><button class="btn" onclick="doIbUnlock(this)">열기</button></div>`); }
async function doIbUnlock(btn) { const n = me(), r = await send(n, { action: 'body' }, btn); if (!r) return; IB_OPEN = { n, records: r.records || [] }; closeSheet(); paint(); }
