/* ===== js/stats.js =====
   기록에서 숫자를 뽑는 곳. 화면은 여기서 나온 값만 쓴다.
   한 번 센 것은 STAT 에 두고, 새 기록을 받으면 core.js 가 STAT 을 비운다. */
let STAT = null;
const stat = () => STAT || (STAT = buildStat());

function buildStat() {
  const T = today(), S = { T, Y: +T.slice(0, 4), YM: ymOf(T), P: {}, dates: Object.keys(DB.days).sort(), ym: {}, y: {} };
  for (const n of DB.members) S.P[n] = { name: n, dates: [], set: new Set(), ym: {}, y: {}, sp: {}, spy: {}, dow: [0, 0, 0, 0, 0, 0, 0], dowy: {} };
  for (const d of S.dates) {
    const ym = ymOf(d), y = yOf(d), w = dowOf(d);
    for (const n in DB.days[d]) {
      const p = S.P[n]; if (!p) continue;
      p.dates.push(d); p.set.add(d);
      p.ym[ym] = (p.ym[ym] || 0) + 1; p.y[y] = (p.y[y] || 0) + 1;
      S.ym[ym] = (S.ym[ym] || 0) + 1; S.y[y] = (S.y[y] || 0) + 1;
      p.dow[w]++; (p.dowy[y] = p.dowy[y] || [0, 0, 0, 0, 0, 0, 0])[w]++;
      for (const k of DB.days[d][n]) {
        p.sp[k] = (p.sp[k] || 0) + 1;
        const sy = p.spy[y] = p.spy[y] || {}; sy[k] = (sy[k] || 0) + 1;
      }
    }
  }
  S.first = S.dates[0] || T;
  S.years = [];
  for (let y = yOf(S.first); y <= S.Y; y++) S.years.push(y);
  return S;
}
const person = n => stat().P[n] || { name: n, dates: [], set: new Set(), ym: {}, y: {}, sp: {}, spy: {}, dow: [0, 0, 0, 0, 0, 0, 0], dowy: {} };

/* ---------- 세기 ---------- */
const didOn = (n, d) => !!(DB.days[d] && DB.days[d][n]);
const whoOn = d => DB.members.filter(n => didOn(n, d));
const countIn = (n, from, to) => { let c = 0; for (const d of person(n).dates) if (d >= from && d <= to) c++; return c; };
const groupIn = (from, to) => sum(DB.members.map(n => countIn(n, from, to)));
/* 그룹 합계. 지금은 함께하지 않는 사람의 기록도 그 해 합계에는 들어간다 */
const formerOf = (y, m) => { const f = CONFIG.FORMER[y]; return f ? (m == null ? sum(f) : f[m - 1] || 0) : 0; };
const groupMonth = ym => (stat().ym[ym] || 0) + formerOf(+ym.slice(0, 4), +ym.slice(5, 7));
const groupYear = y => (stat().y[y] || 0) + formerOf(y);
/* 지난해 오늘까지의 그룹 합계. 올해 숫자는 늘 이것과 견준다. 떠난 사람은 달 합계만 남아 있어 그 달 몫까지 넣는다 */
function groupSame() {
  const S = stat(), y = S.Y - 1, md = S.T.slice(5) === '02-29' ? '02-28' : S.T.slice(5);
  let f = 0; for (let m = 1; m <= +md.slice(0, 2); m++) f += formerOf(y, m);
  return groupIn(`${y}-01-01`, `${y}-${md}`) + f;
}
const totalOf = n => person(n).dates.length;

/* 같은 수면 같은 순위. 셋이 공동 2위면 다음은 5위다 */
function ranked(rows, key) {
  key = key || 'n';
  const a = rows.slice().sort((x, y) => y[key] - x[key] || (y.sub || 0) - (x.sub || 0));
  a.forEach((r, i) => { r.rank = i && a[i - 1][key] === r[key] ? a[i - 1].rank : i + 1; });
  a.forEach((r, i) => { r.tie = !!((a[i - 1] && a[i - 1].rank === r.rank) || (a[i + 1] && a[i + 1].rank === r.rank)); });
  return a;
}
const rankMonth = ym => ranked(DB.members.map(n => ({ name: n, n: person(n).ym[ym] || 0, sub: person(n).y[+ym.slice(0, 4)] || 0 })));
/* 달성률 순위. 목표가 없는 사람은 뒤에 두고 일수로 줄 세운다 */
function rankYear(y) {
  return ranked(DB.members.map(n => {
    const p = pace(n, y);
    return { name: n, n: p.target ? Math.round(p.rate * 1000) / 1000 : -1, days: p.done, sub: p.done, p };
  }));
}
/* 지난달 같은 날까지의 순위. 달 중간에 지난달 전체와 비교하면 늘 지고 있는 것처럼 보인다 */
function rankMonthUntil(ym, day) {
  const from = ym + '-01', to = ym + '-' + p2(Math.min(day, daysIn(ym)));
  return ranked(DB.members.map(n => ({ name: n, n: countIn(n, from, to) })));
}

/* ---------- 연속 ----------
   오늘 아직 안 했어도 어제까지 이어졌으면 살아 있는 연속으로 본다 */
function streak(n, from, to) {
  const ds0 = person(n).dates.filter(d => (!from || d >= from) && (!to || d <= to));
  const o = { cur: 0, curFrom: null, best: 0, bestFrom: null, bestTo: null, last: ds0[ds0.length - 1] || null };
  let run = 0, st = null, prev = -9;
  for (const d of ds0) {
    const k = dn(d);
    if (k === prev + 1) run++; else { run = 1; st = d; }
    if (run > o.best) { o.best = run; o.bestFrom = st; o.bestTo = d; }
    prev = k;
  }
  if (o.last && dn(today()) - dn(o.last) <= 1) { o.cur = run; o.curFrom = st; }
  o.rest = o.last ? dn(today()) - dn(o.last) : null;
  return o;
}
/* 누군가는 운동한 날이 며칠째 이어지고 있나 */
function relay() {
  let d = today(), c = 0;
  if (!DB.days[d]) d = addDays(d, -1);
  while (DB.days[d]) { c++; d = addDays(d, -1); }
  return c;
}
function longestRelay(y) {
  let best = 0, run = 0, prev = -9, to = null;
  for (const d of stat().dates) {
    if (y && yOf(d) !== y) continue;
    run = dn(d) === prev + 1 ? run + 1 : 1; prev = dn(d);
    if (run > best) { best = run; to = d; }
  }
  return { n: best, to, from: to && addDays(to, 1 - best) };
}

/* ---------- 페이스 ----------
   exp  : 오늘까지 가 있어야 할 자리(0 to 1)
   need : 목표까지 남은 일수, left : 아직 운동할 수 있는 날 수(오늘 안 했으면 오늘 포함)
   rest : 목표를 지키면서 쉴 수 있는 날. 0 이면 하루도 못 쉰다, 음수면 매일 해도 모자란다 */
function pace(n, year) {
  const T = today(), y = +(year || T.slice(0, 4)), cur = y === +T.slice(0, 4);
  const pr = person(n), done = pr.y[y] || 0, target = targetOf(n, y);
  const N = yearDays(y), k = cur ? dayOfYear(T) : N, exp = k / N;
  const o = { name: n, year: y, cur, target, done, exp, rate: target ? done / target : 0, own: hasOwnTarget(n, y) };
  if (!target) { o.grade = 'none'; return o; }
  o.need = Math.max(0, target - done);
  o.extra = Math.max(0, done - target);
  if (done >= target) o.finish = pr.dates.filter(d => yOf(d) === y)[target - 1];
  const gradeAt = (dd, e) => (dd >= target || target * e - dd < 1) ? 'green' : dd / target >= e * CONFIG.PACE_AMBER ? 'amber' : 'red';
  o.grade = gradeAt(done, exp);
  if (cur) {
    const did = pr.set.has(T);
    o.did = did;
    o.left = N - k + (did ? 0 : 1);
    o.rest = o.left - o.need;
    o.perWeek = o.left ? o.need / o.left * 7 : 0;
    if (k >= 14) o.proj = Math.round(done / k * N);
    if (o.grade !== 'green') {
      const goal = o.grade === 'amber' ? ['green'] : ['amber', 'green'];
      for (let d = 1; d <= o.left; d++) if (goal.includes(gradeAt(done + d, (k + d - (did ? 0 : 1)) / N))) { o.next = { to: goal[0], days: d }; break; }
    }
  }
  return o;
}
const GRADE = { green: '초록불', amber: '노란불', red: '빨간불', none: '목표 없음' };

/* ---------- 레벨 ----------
   2023년부터 지금까지 운동한 날을 모두 더해 정한다. 수영장 반 이름을 빌렸다 */
const LEVELS = [
  [0, '물장구'], [25, '초급반'], [60, '중급반'], [120, '상급반'], [200, '연수반'],
  [300, '마스터즈'], [450, '선수반'], [600, '코치'], [800, '국가대표'], [1000, '명예의 전당'],
];
function levelOf(total) {
  let i = 0;
  while (i + 1 < LEVELS.length && total >= LEVELS[i + 1][0]) i++;
  const nx = LEVELS[i + 1];
  return { lv: i + 1, name: LEVELS[i][1], from: LEVELS[i][0], next: nx ? nx[1] : null, need: nx ? nx[0] - total : 0, p: nx ? (total - LEVELS[i][0]) / (nx[0] - LEVELS[i][0]) : 1 };
}

/* ---------- 순위에 붙는 바다 생물 ----------
   이름이 아니라 올해 달성률 순위에 붙는다. 순위가 바뀌면 생물도 바뀐다 */
const CREATURES = [
  ['🦈', '상어', '앞에 아무도 없어요'], ['🐬', '돌고래', '숨도 안 차 보여요'], ['🐋', '고래', '느긋한데 빨라요'],
  ['🐧', '펭귄', '물에서는 진심이에요'], ['🦭', '물개', '박수받을 만해요'], ['🐢', '바다거북', '꾸준함이 무기예요'],
  ['🐟', '멸치', '작지만 떼로 움직여요'], ['🐡', '복어', '긴장하면 부풀어요'], ['🦀', '꽃게', '옆으로 가는 중이에요'],
  ['🐚', '소라', '집 밖에 잘 안 나와요'], ['⚓', '닻', '가라앉는 중이에요'], ['🪨', '돌멩이', '바닥에서 안 움직여요'],
];
function creatureOf(rank, of) {
  const N = CREATURES.length;
  const i = of <= N ? Math.min(rank - 1, N - 1) : Math.min(N - 1, Math.floor((rank - 1) / of * N));
  const [e, name, line] = CREATURES[i];
  return { e, name, line };
}
function standing(n, y) {
  const a = rankYear(y || stat().Y), r = a.find(x => x.name === n) || { rank: a.length };
  return { rank: r.rank, tie: r.tie, of: a.length, ...creatureOf(r.rank, a.length) };
}

/* ---------- 종목 ---------- */
function sportCount(names, y, ym) {
  const m = {};
  for (const d of stat().dates) {
    if (y && yOf(d) !== y) continue;
    if (ym && ymOf(d) !== ym) continue;
    for (const n of names || DB.members) for (const k of DB.days[d][n] || []) m[k] = (m[k] || 0) + 1;
  }
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
}
/* 종목마다 가장 많이 한 사람. 다섯 번은 해야 장인으로 친다 */
function masters(y) {
  const out = [];
  for (const [k, total] of sportCount(null, y)) {
    const a = ranked(DB.members.map(n => ({ name: n, n: (y ? (person(n).spy[y] || {})[k] : person(n).sp[k]) || 0 }))).filter(r => r.n);
    if (!a.length || a[0].n < 5) continue;
    out.push({ k, total, top: a.filter(r => r.rank === 1), second: a.find(r => r.rank > 1) || null, people: a.length });
  }
  return out;
}

/* ---------- 함께 한 날 ---------- */
function together(n, y) {
  const c = {}, s = {};
  for (const d of person(n).dates) {
    if (y && yOf(d) !== y) continue;
    for (const o in DB.days[d]) {
      if (o === n || !stat().P[o]) continue;
      c[o] = (c[o] || 0) + 1;
      if (DB.days[d][o].some(k => DB.days[d][n].includes(k))) s[o] = (s[o] || 0) + 1;
    }
  }
  return DB.members.filter(o => o !== n).map(o => ({ name: o, days: c[o] || 0, same: s[o] || 0 })).sort((a, b) => b.same - a.same || b.days - a.days);
}

/* ---------- 역대 기록 ---------- */
function allTime() {
  const S = stat(), o = {};
  const top = rows => { const m = Math.max(0, ...rows.map(r => r.n)); return { n: m, who: rows.filter(r => r.n === m && m > 0) }; };
  const mon = [], yr = [];
  for (const n of DB.members) {
    for (const ym in S.P[n].ym) mon.push({ name: n, at: ym, n: S.P[n].ym[ym] });
    for (const y in S.P[n].y) yr.push({ name: n, at: y, n: S.P[n].y[y] });
  }
  o.month = top(mon); o.year = top(yr);
  o.streak = top(DB.members.map(n => { const s = streak(n); return { name: n, n: s.best, from: s.bestFrom, to: s.bestTo }; }));
  o.sports = top(DB.members.map(n => ({ name: n, n: Object.keys(S.P[n].sp).length })));
  o.total = top(DB.members.map(n => ({ name: n, n: totalOf(n) })));
  o.day = top(S.dates.map(d => ({ at: d, n: Object.keys(DB.days[d]).length })));
  const gm = {}; Object.keys(S.ym).forEach(ym => { gm[ym] = groupMonth(ym); });
  o.groupMonth = top(Object.keys(gm).map(ym => ({ at: ym, n: gm[ym] })));
  o.relay = longestRelay();
  return o;
}
