/* ===== js/report.js =====
   카톡방에 붙여 넣는 결산 글. 2023년에 월별 탭 옆에 손으로 적던 글의 차례를 그대로 따랐다.
   (이달의 인물, 이달의 운동, 월간 리포트) */
const line = (a, b) => a + ' ' + b;

function reportWeek(mon) {
  const T = today(), sun = addDays(mon, 6), to = sun > T ? T : sun, by = {};
  const L = [`[오운완] ${mdShort(mon)} - ${mdShort(sun)} 주간 출석`, ''];
  DB.members.forEach(n => { const c = countIn(n, mon, to); (by[c] = by[c] || []).push(n); });
  Object.keys(by).map(Number).sort((a, b) => b - a).forEach(c => L.push(c ? `${c}일  ${by[c].join(', ')}` : `쉬는 중  ${by[c].join(', ')}`));
  const ds7 = []; for (let d = mon; d <= to; d = addDays(d, 1)) ds7.push([d, whoOn(d).length]);
  const top = ds7.slice().sort((a, b) => b[1] - a[1])[0], tot = sum(ds7.map(x => x[1])), last = groupIn(addDays(mon, -7), addDays(to, -7));
  L.push('', `다 같이 ${tot}번 (지난주 같은 요일까지 ${last}번)`);
  if (top && top[1]) L.push(`가장 많았던 날은 ${DOW[dowOf(top[0])]}요일, ${top[1]}명`);
  return L.join('\n');
}

function reportMonth(ym) {
  const S = stat(), cur = ym === S.YM, day = cur ? +S.T.slice(8) : daysIn(ym), prev = addMonth(ym, -1), hasPrev = prev >= ymOf(S.first);
  const a = rankMonth(ym).filter(r => r.n), was = {}, L = [];
  if (hasPrev) rankMonth(prev).forEach(r => { if (r.n) was[r.name] = r.rank; });
  const mv = (o, r) => !o ? '' : o === r ? '' : o > r ? ` (${o - r}계단 상승)` : ` (${r - o}계단 하락)`;
  L.push(`[오운완] ${ym.slice(0, 4)}년 ${monthName(ym)} ${cur && day < daysIn(ym) ? `중간 결산 (${mdShort(S.T)}까지)` : '결산'}`, '', '1. 이달의 인물');
  a.filter(r => r.rank <= 5).forEach(r => L.push(`${r.rank}위 ${r.name} ${r.n}일${mv(was[r.name], r.rank)}`));
  const sp = sportCount(null, null, ym), pr = {}; if (hasPrev) ranked(sportCount(null, null, prev).map(([k, n]) => ({ name: k, n }))).forEach(r => { pr[r.name] = r.rank; });
  L.push('', '2. 이달의 운동');
  ranked(sp.map(([k, n]) => ({ name: k, n }))).slice(0, 5).forEach(r => L.push(`${r.rank}위 ${r.name} ${r.n}번${mv(pr[r.name], r.rank)}`));
  const tot = groupMonth(ym), ds0 = S.dates.filter(d => ymOf(d) === ym).map(d => [d, whoOn(d).length]).sort((x, y) => y[1] - x[1]);
  L.push('', '3. 월간 리포트', `다 같이 ${tot}일${hasPrev ? ` (전월 ${groupMonth(prev)}일)` : ''}`, `일평균 운동 참여 ${(tot / day).toFixed(1)}명`);
  if (ds0[0]) L.push(`운동 참여 최고 기록 ${ds0[0][1]}명 (${ds0.filter(x => x[1] === ds0[0][1]).slice(0, 3).map(x => mdShort(x[0])).join(', ')})`);
  if (a.length) L.push(`한 사람 평균 ${(tot / DB.members.length).toFixed(1)}일 (1위 ${a[0].n}일)`);
  return L.join('\n');
}

function reportYear(y) {
  const S = stat(), cur = y === S.Y && S.T.slice(5) !== '12-31', a = rankYear(y), goal = a.some(r => r.p.target), L = [`[오운완] ${y}년 ${cur ? `중간 결산 (${mdShort(S.T)}까지)` : '결산'}`, '', '1. 올해의 인물'];
  if (goal) a.filter(r => r.p.target).forEach(r => L.push(`${r.rank}위 ${r.name} ${Math.round(r.p.rate * 100)}% (${r.p.done}/${r.p.target}일)`));
  else ranked(DB.members.map(n => ({ name: n, n: person(n).y[y] || 0 }))).filter(r => r.n).forEach(r => L.push(`${r.rank}위 ${r.name} ${r.n}일`));
  L.push('', '2. 올해의 운동');
  ranked(sportCount(null, y).map(([k, n]) => ({ name: k, n }))).slice(0, 5).forEach(r => L.push(`${r.rank}위 ${r.name} ${r.n}번`));
  const ms = []; for (let m = 1; m <= 12; m++) ms.push([m, groupMonth(y + '-' + p2(m))]);
  ms.sort((p, q) => q[1] - p[1]);
  const st = ranked(DB.members.map(n => ({ name: n, n: streak(n, y + '-01-01', y + '-12-31').best }))), k = cur ? dayOfYear(S.T) : yearDays(y);
  L.push('', '3. 연간 리포트', `다 같이 ${comma(groupYear(y))}일${S.years.includes(y - 1) ? ` (${y - 1}년 ${comma(groupYear(y - 1))}일)` : ''}`, `일평균 운동 참여 ${(groupYear(y) / k).toFixed(1)}명`, `가장 뜨거웠던 달 ${ms[0][0]}월, ${ms[0][1]}일`, `최장 연속 ${st.filter(r => r.rank === 1).map(r => r.name).join(', ')} ${st[0].n}일`);
  if (goal) L.push(`목표를 채운 사람 ${a.filter(r => r.p.target && r.p.done >= r.p.target).length}명`);
  return L.join('\n');
}

function openReport(kind, key) {
  const any = kind === 'week' ? groupIn(key, addDays(key, 6)) : kind === 'month' ? groupMonth(key) : groupYear(+key);
  if (!any) return toast('아직 적힌 기록이 없어요');
  const text = kind === 'week' ? reportWeek(key) : kind === 'month' ? reportMonth(key) : reportYear(+key);
  openSheet(`<h2>카톡에 붙일 결산 글</h2><p class="lead">그대로 복사하거나 고쳐서 쓰세요.</p>
    <textarea id="repText" class="rep" rows="${Math.min(22, text.split('\n').length + 1)}" aria-label="결산 글">${esc(text)}</textarea>
    <div class="btns"><button class="btn" onclick="copyText($('repText').value,'복사했어요. 카톡방에 붙여 넣으세요')">${icon('copy', 19)}복사</button>${navigator.share ? `<button class="btn ghost" onclick="shareText($('repText').value)">${icon('share', 19)}보내기</button>` : ''}</div>`);
}
async function shareText(text) { try { await navigator.share({ text }); } catch (e) { if (e && e.name !== 'AbortError') copyText(text); } }
