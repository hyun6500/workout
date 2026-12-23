/* ===== js/news.js =====
   최근에 무슨 일이 있었는지 기록에서 직접 찾아낸다. 따로 저장하지 않으므로 누가 어느 기기에서 봐도 같다.
   한 건은 { k:종류, n:이름(없으면 그룹), d:날짜, t:제목, s:덧붙임, w:무게 } */
const recent = (d, days) => d && dn(today()) - dn(d) < days;

function newsAll() {
  const S = stat(), T = S.T, Y = S.Y, out = [];
  const add = (k, n, d, w, t, s) => out.push({ k, n, d, w, t, s });
  const late = T.slice(5) >= '12-01';

  for (const n of DB.members) {
    const p = person(n), pc = pace(n), st = streak(n), total = p.dates.length;
    // 목표를 채운 날
    if (pc.finish && recent(pc.finish, late ? 28 : 14)) add('goal', n, pc.finish, 100, `${josa(n, '이/가')} 목표 ${pc.target}일을 채웠어요`, pc.extra ? `그 뒤로 ${pc.extra}일 더 했어요` : '오늘부터는 덤이에요');
    // 승급, 그리고 승급 직전
    const lv = levelOf(total);
    if (lv.from && recent(p.dates[lv.from - 1], 14)) add('level', n, p.dates[lv.from - 1], 92, `${n}, ${lv.name} 승급`, `${S.years[0]}년부터 ${comma(lv.from)}번째 운동이었어요`);
    else if (lv.next && lv.need <= 3) add('near', n, null, 74 - lv.need, `${n}, ${lv.next}까지 ${lv.need}일`, `지금까지 ${comma(total)}일 운동했어요`);
    // 자기 최장 연속을 새로 쓰는 중
    if (st.cur >= 5) {
      const before = streak(n, null, addDays(st.curFrom, -1)).best;
      if (st.cur === before) add('streak', n, st.last, 86, `${n} ${st.cur}일 연속, 본인 최장 기록과 같아요`, '하루만 더 하면 새 기록이에요');
      else if (st.cur > before) add('streak', n, st.last, 88, `${n} ${st.cur}일 연속, 본인 최장 기록`, before ? `종전 기록은 ${before}일이에요` : '');
      else {
        const yb = streak(n, Y + '-01-01', addDays(st.curFrom, -1)).best;
        if (st.cur > yb) add('streak', n, st.last, 66, `${n} ${st.cur}일 연속, 올해 최장`, `본인 최장은 ${before}일이에요`);
      }
    }
    // 오래 쉬었다가 돌아온 사람
    if (p.dates.length > 1 && recent(st.last, 5)) {
      const i = p.dates.length - 1;
      for (let k = i; k > 0 && recent(p.dates[k], 5); k--) {
        const gap = dn(p.dates[k]) - dn(p.dates[k - 1]);
        if (gap >= 14) { add('back', n, p.dates[k], 70, `${n}, ${gap}일 만에 돌아왔어요`, '반가운 얼굴이에요'); break; }
      }
    }
    // 처음 해 본 종목
    for (const k in p.sp) {
      if (p.sp[k] > 2) continue;
      const f = p.dates.find(d => DB.days[d][n].includes(k));
      if (recent(f, 7) && total > 20) add('first', n, f, 58, `${n}의 첫 ${k}`, `${emo(k)} 지금까지 해 본 종목이 ${Object.keys(p.sp).length}가지예요`);
    }
  }

  // 올해 누적에서 앞지른 사람
  const wk = addDays(T, -7);
  if (yOf(wk) === Y) {
    const now = {}, was = {};
    DB.members.forEach(n => { now[n] = person(n).y[Y] || 0; was[n] = countIn(n, Y + '-01-01', wk); });
    let best = null;
    for (const a of DB.members) for (const b of DB.members) if (was[a] < was[b] && now[a] > now[b] && now[a] > 10) { const g = was[b] - was[a]; if (!best || g > best.g) best = { a, b, g }; }
    if (best) add('pass', best.a, null, 62, `${josa(best.a, '이/가')} ${josa(best.b, '을/를')} 앞질렀어요`, `올해 누적 ${now[best.a]}일 대 ${now[best.b]}일`);
  }

  // 이번 달 선두
  const day = +T.slice(8);
  if (day >= 7) {
    const a = rankMonth(S.YM), lead = a.filter(r => r.rank === 1 && r.n);
    if (lead.length && lead.length <= 3) add('lead', lead.length === 1 ? lead[0].name : null, null, 55, `${monthName(S.YM)} 선두는 ${lead.map(r => r.name).join(', ')}`, `${lead[0].n}일째예요${lead.length === 1 && a[1] ? `. ${josa(a[1].name, '이/가')} ${lead[0].n - a[1].n}일 차이로 쫓고 있어요` : ''}`);
  }

  // 그룹
  const T0 = whoOn(T);
  if (T0.length && T0.length === DB.members.length) add('all', null, T, 120, '오늘 전원이 운동했어요', `${DB.members.length}명 모두예요`);
  const rl = relay();
  if (rl >= 14) add('relay', null, T, 50, `${rl}일째 하루도 빠짐없이 누군가는 운동 중`, `가장 길었던 기록은 ${longestRelay().n}일이에요`);
  // 그룹이 함께 쌓은 100번째마다
  const all = sum(S.years.map(y => groupYear(y))), cut = Math.floor(all / 100) * 100;
  if (cut) {
    let left = all, hit = null;
    for (let i = S.dates.length - 1; i >= 0 && !hit; i--) { const c = Object.keys(DB.days[S.dates[i]]).length; if (left - c < cut) hit = S.dates[i]; left -= c; }
    if (recent(hit, 10)) add('mile', null, hit, 64, `다 같이 ${comma(cut)}번째 운동을 넘겼어요`, `${S.years[0]}년 1월부터 지금까지 ${comma(all)}번이에요`);
  }
  return out.sort((a, b) => b.w - a.w);
}
/* 한 종류가 자리를 다 차지하지 않게 종류마다 둘까지만 고른다 */
function newsPick(max) {
  const c = {}, out = [];
  for (const x of newsAll()) { c[x.k] = (c[x.k] || 0) + 1; if (c[x.k] <= 2) out.push(x); if (out.length >= max) break; }
  return out;
}
const newsRow = x => `<li>${x.n ? `<button class="nw" onclick="go('me','${esc(x.n)}')">${cap(x.n, 34)}` : `<div class="nw"><span class="grp">${icon('us', 20)}</span>`}<span><b>${esc(x.t)}</b>${x.s || x.d ? `<small>${x.s ? `<span>${esc(x.s)}</span>` : ''}${x.d && x.k !== 'relay' ? `<i>${agoText(x.d)}</i>` : ''}</small>` : ''}</span>${x.n ? '</button>' : '</div>'}</li>`;
