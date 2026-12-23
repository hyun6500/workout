/* ===== js/awards.js =====
   한 해가 끝날 때 모두가 하나씩 받는 상. 상은 지어내지 않고 기록에서 찾는다.
   상마다 사람들의 값을 재고, 그 값이 1위인 사람에게 준다. 한 사람이 여러 상의 1위일 수 있으므로
   전원이 겹치지 않게 받도록 짝을 맞춘다. 어떤 상에서도 1위를 못 한 사람은 은메달이나 동메달로 적는다. */

/* 공휴일. 연휴에도 나온 사람을 찾을 때만 쓴다. 해가 바뀌면 한 줄 더한다.
   노동절(5월 1일)과 제헌절(7월 17일)은 2026년부터 공휴일이다 */
const HOLIDAYS = {
  2023: ['01-01', '01-21', '01-22', '01-23', '01-24', '03-01', '05-05', '05-27', '05-29', '06-06', '08-15', '09-28', '09-29', '09-30', '10-02', '10-03', '10-09', '12-25'],
  2024: ['01-01', '02-09', '02-10', '02-11', '02-12', '03-01', '04-10', '05-05', '05-06', '05-15', '06-06', '08-15', '09-16', '09-17', '09-18', '10-01', '10-03', '10-09', '12-25'],
  2025: ['01-01', '01-27', '01-28', '01-29', '01-30', '03-01', '03-03', '05-05', '05-06', '06-03', '06-06', '08-15', '10-03', '10-05', '10-06', '10-07', '10-08', '10-09', '12-25'],
  2026: ['01-01', '02-16', '02-17', '02-18', '03-01', '03-02', '05-01', '05-05', '05-24', '05-25', '06-03', '06-06', '07-17', '08-15', '08-17', '09-24', '09-25', '09-26', '10-03', '10-05', '10-09', '12-25'],
  2027: ['01-01', '02-06', '02-07', '02-08', '02-09', '03-01', '05-01', '05-03', '05-05', '05-13', '06-06', '07-17', '07-19', '08-15', '08-16', '09-14', '09-15', '09-16', '10-03', '10-04', '10-09', '10-11', '12-25', '12-27'],
};

const SHORT = { wkend: '주말', grow: '성장', new: '새 종목', peak: '한 달 최다', kinds: '종목 수', double: '하루 두 종목', holi: '공휴일', even: '고르게 하기', aim: '목표 적중', back: '복귀', one: '한 우물', late: '막판', early: '새해', rest: '짧은 휴식', dawn: '분기 상승' };

function awardPool(y) {
  const S = stat(), inY = n => person(n).dates.filter(d => yOf(d) === y), A = [];
  const D = {}; DB.members.forEach(n => { D[n] = inY(n); });
  const active = DB.members.filter(n => D[n].length);
  // w 는 상의 무게. 같은 사람이 여러 상의 1위일 때 무거운 쪽을 먼저 준다. min 보다 작으면 상을 주지 않는다
  const add = (key, title, w, min, val, say, rev, short) => {
    const rows = ranked(active.map(n => ({ name: n, n: rev ? -val(n) : val(n) })).filter(r => Number.isFinite(r.n) && (rev || r.n >= min)));
    if (rows.length) A.push({ key, title, w, rows, short: short || SHORT[key] || title, say: n => say(rows.find(r => r.name === n).n * (rev ? -1 : 1), n) });
  };
  const cnt = (n, f) => D[n].filter(f).length, mo = d => +d.slice(5, 7);

  // 종목
  for (const [k, total] of sportCount(null, y)) add('s:' + k, `${k} 장인`, 60 + Math.min(14, total / 14), 5, n => (person(n).spy[y] || {})[k] || 0, v => `${emo(k)} ${k} ${v}번`, false, k);
  // 철
  [['봄', [3, 4, 5]], ['여름', [6, 7, 8]], ['가을', [9, 10, 11]], ['겨울', [12, 1, 2]]].forEach(([t, ms]) => add('q:' + t, `${t}의 주인`, 66, 10, n => cnt(n, d => ms.includes(mo(d))), v => `${t}에 ${v}일`, false, t));
  // 요일
  add('wkend', '주말에도 나온 사람', 70, 8, n => cnt(n, d => [0, 6].includes(dowOf(d))), v => `토요일과 일요일에 ${v}일`);
  [['월요병 없는 사람', 1], ['화요일 담당', 2], ['수요일 담당', 3], ['목요일 담당', 4], ['불금은 운동으로', 5]].forEach(([t, k]) => add('d:' + k, t, k === 1 || k === 5 ? 64 : 58, 8, n => cnt(n, d => dowOf(d) === k), v => `${DOW[k]}요일에 ${v}일`, false, DOW[k] + '요일'));
  // 습관
  const wk = n => { const c = {}; D[n].forEach(d => { const w = weekStart(d); c[w] = (c[w] || 0) + 1; }); return c; };
  add('wk3', '일주일에 세 번 지킨 사람', 70, 10, n => Object.values(wk(n)).filter(v => v >= 3).length, v => `주 3일을 채운 주가 ${v}번`, false, '주 3일');
  add('wk1', '한 주도 안 거른 사람', 69, 20, n => { const c = wk(n); let b = 0, run = 0, w = weekStart(y + '-01-01'); const end = y === S.Y ? S.T : y + '-12-31'; for (; w <= end; w = addDays(w, 7)) { run = c[w] ? run + 1 : 0; b = Math.max(b, run); } return b; }, v => `${v}주 내리 한 번은 운동`, false, '주간 개근');
  add('alt', '하루 걸러 하루', 60, 12, n => { let c = 0; for (let i = 1; i < D[n].length; i++) if (dn(D[n][i]) - dn(D[n][i - 1]) === 2) c++; return c; }, v => `하루 쉬고 다시 나온 게 ${v}번`, false, '격일');
  add('solo', '혼자서도 하는 사람', 66, 3, n => cnt(n, d => Object.keys(DB.days[d]).length === 1), v => `아무도 없던 날 혼자 ${v}번`, false, '혼자 하기');
  add('crowd', '같이 하는 사람', 62, 3, n => D[n].length < 30 ? NaN : Math.round(sum(D[n].map(d => Object.keys(DB.days[d]).length - 1)) / D[n].length * 10) / 10, v => `나온 날마다 평균 ${v}명과 함께`, false, '함께 하기');
  add('head', '월초에 강한 사람', 57, 10, n => cnt(n, d => +d.slice(8) <= 10), v => `매달 1일부터 10일 사이에 ${v}일`, false, '월초');
  add('tail', '월말에 강한 사람', 57, 10, n => cnt(n, d => +d.slice(8) >= 21), v => `매달 21일부터 말일까지 ${v}일`, false, '월말');
  add('rest', '길게 쉬지 않는 사람', 63, 0, n => { if (D[n].length < 60) return NaN; let g = 0; for (let i = 1; i < D[n].length; i++) g = Math.max(g, dn(D[n][i]) - dn(D[n][i - 1]) - 1); return g; }, v => `가장 길게 쉰 게 ${v}일`, true);
  for (let m = 1; m <= 12; m++) add('m:' + m, `${m}월의 주인`, 52, 9, n => person(n).ym[y + '-' + p2(m)] || 0, v => `${m}월에 ${v}일`, false, `${m}월`);
  if (y === S.Y) add('now', '지금도 달리는 사람', 71, 4, n => streak(n).cur, (v, n) => `${mdText(streak(n).curFrom)}부터 ${v}일째 연속`, false, '지금 연속');
  // 흐름
  if (S.years.includes(y - 1)) {
    add('grow', '가장 많이 는 사람', 78, 5, n => (person(n).y[y - 1] || 0) ? D[n].length - person(n).y[y - 1] : NaN, (v, n) => `${y - 1}년 ${person(n).y[y - 1]}일에서 ${D[n].length}일로`);
    add('new', '도전하는 사람', 71, 2, n => { const b = new Set(); person(n).dates.forEach(d => { if (yOf(d) < y) DB.days[d][n].forEach(k => b.add(k)); }); return b.size ? Object.keys(person(n).spy[y] || {}).filter(k => !b.has(k)).length : NaN; }, v => `처음 해 본 종목이 ${v}가지`);
  }
  add('peak', '한 달을 불태운 사람', 72, 10, n => Math.max(0, ...Array.from({ length: 12 }, (_, i) => person(n).ym[y + '-' + p2(i + 1)] || 0)), (v, n) => { const m = Array.from({ length: 12 }, (_, i) => i + 1).find(i => person(n).ym[y + '-' + p2(i)] === v); return `${m}월 한 달에 ${v}일`; });
  add('kinds', '무엇이든 하는 사람', 74, 4, n => Object.keys(person(n).spy[y] || {}).length, v => `종목 ${v}가지`);
  add('double', '하루에 두 번', 68, 3, n => cnt(n, d => DB.days[d][n].length > 1), v => `하루 두 종목 넘게 한 날이 ${v}일`);
  add('holi', '연휴에도 나온 사람', 67, 3, n => cnt(n, d => (HOLIDAYS[y] || []).includes(d.slice(5))), v => `공휴일에 ${v}일`);
  add('even', '한결같은 사람', 69, 0, n => { if (D[n].length < 40) return NaN; const a = Array.from({ length: y === S.Y ? +S.YM.slice(5) : 12 }, (_, i) => person(n).ym[y + '-' + p2(i + 1)] || 0), m = sum(a) / a.length; return Math.round(Math.sqrt(sum(a.map(v => (v - m) ** 2)) / a.length) / m * 100) / 100; }, (v, n) => { const a = Array.from({ length: y === S.Y ? +S.YM.slice(5) : 12 }, (_, i) => person(n).ym[y + '-' + p2(i + 1)] || 0); return `적은 달 ${Math.min(...a)}일, 많은 달 ${Math.max(...a)}일로 고르게`; }, true);
  add('aim', '목표를 정확히 맞힌 사람', 76, 0, n => { const p = pace(n, y); return hasOwnTarget(n, y) && p.done >= p.target ? p.extra : NaN; }, (v, n) => { const p = pace(n, y); return `목표 ${p.target}일에 ${p.done}일`; }, true);
  add('back', '다시 돌아온 사람', 62, 21, n => { let g = 0; for (let i = 1; i < D[n].length; i++) g = Math.max(g, dn(D[n][i]) - dn(D[n][i - 1])); return g; }, v => `${v}일을 쉬고도 돌아왔어요`);
  add('one', '한 우물 파는 사람', 61, 60, n => { const s = Object.values(person(n).spy[y] || {}); return D[n].length >= 20 ? Math.round(Math.max(...s) / sum(s) * 100) : NaN; }, (v, n) => { const t = Object.entries(person(n).spy[y]).sort((a, b) => b[1] - a[1])[0]; return `운동의 ${v}%가 ${t[0]}`; });
  add('late', '막판에 달린 사람', 65, 8, n => cnt(n, d => mo(d) >= 11), v => `11월과 12월에 ${v}일`);
  add('early', '새해를 가장 세게 연 사람', 65, 8, n => cnt(n, d => mo(d) <= 2), v => `1월과 2월에 ${v}일`);
  return A;
}

/* 사람과 상을 짝짓는다. 전원 무게의 합이 가장 커지는 짝을 찾는다(헝가리안) */
function giveAwards(y) {
  const pool = awardPool(y), P = DB.members.filter(n => person(n).y[y]), out = {};
  if (!P.length) return out;
  const W = P.map(n => pool.map(a => { const r = a.rows.find(x => x.name === n); if (!r) return 0; const solo = r.rank === 1 && !r.tie ? 6 : 0; return r.rank === 1 ? 1000 + a.w + solo : r.rank === 2 ? 320 + a.w / 2 : r.rank === 3 ? 160 + a.w / 4 : 20; }));
  const N = P.length, M = Math.max(pool.length, N), INF = 1e9, u = new Array(N + 1).fill(0), v = new Array(M + 1).fill(0), q = new Array(M + 1).fill(0), way = new Array(M + 1).fill(0);
  const cost = (i, j) => -(W[i - 1][j - 1] || 0);
  for (let i = 1; i <= N; i++) {
    q[0] = i; let j0 = 0; const mn = new Array(M + 1).fill(INF), used = new Array(M + 1).fill(false);
    do {
      used[j0] = true; const i0 = q[j0]; let dl = INF, j1 = 0;
      for (let j = 1; j <= M; j++) if (!used[j]) { const c = cost(i0, j) - u[i0] - v[j]; if (c < mn[j]) { mn[j] = c; way[j] = j0; } if (mn[j] < dl) { dl = mn[j]; j1 = j; } }
      for (let j = 0; j <= M; j++) if (used[j]) { u[q[j]] += dl; v[j] -= dl; } else mn[j] -= dl;
      j0 = j1;
    } while (q[j0] !== 0);
    do { const j1 = way[j0]; q[j0] = q[j1]; j0 = j1; } while (j0);
  }
  for (let j = 1; j <= M; j++) if (q[j] && pool[j - 1] && W[q[j] - 1][j - 1]) {
    const n = P[q[j] - 1], a = pool[j - 1], r = a.rows.find(x => x.name === n);
    const co = r.rank === 1 && r.tie ? a.rows.filter(x => x.rank === 1 && x.name !== n).map(x => x.name) : [];
    out[n] = { title: r.rank === 1 ? a.title : `${a.short} ${r.rank === 2 ? '은메달' : r.rank === 3 ? '동메달' : r.rank + '위'}`, say: a.say(n), rank: r.rank, note: r.rank > 1 ? '' : co.length ? `${co.join(', ')}도 같은 기록` : '' };
  }
  return out;
}

/* 큰 상 셋. 여기서는 나누지 않고 정말 1위인 사람에게 모두 준다 */
function grandAwards(y) {
  const S = stat(), goal = DB.members.some(n => hasOwnTarget(n, y)), out = [];
  const top = rows => { const a = ranked(rows.filter(r => r.n > 0)); return a.filter(r => r.rank === 1); };
  const st = {}; DB.members.forEach(n => { st[n] = streak(n, y + '-01-01', y + '-12-31'); });
  const b = top(DB.members.map(n => ({ name: n, n: st[n].best })));
  if (b.length) out.push({ title: '최장 연속', who: b.map(r => r.name), big: b[0].n + '일', say: b.length === 1 ? `${mdText(st[b[0].name].bestFrom)}부터 ${mdText(st[b[0].name].bestTo)}까지 하루도 안 쉬었어요` : '하루도 안 쉬고 이어 간 날이에요' });
  const m = top(DB.members.map(n => ({ name: n, n: person(n).y[y] || 0 })));
  if (m.length) out.push({ title: '최다 출석', who: m.map(r => r.name), big: m[0].n + '일', say: `${((y === S.Y ? dayOfYear(S.T) : yearDays(y)) / m[0].n).toFixed(1)}일에 한 번은 운동했어요` });
  if (goal) { const g = top(DB.members.map(n => { const p = pace(n, y); return { name: n, n: hasOwnTarget(n, y) ? Math.round(p.rate * 100) : 0 }; })); if (g.length) out.push({ title: '올해의 완주', who: g.map(r => r.name), big: g[0].n + '%', say: g.length === 1 ? `목표 ${pace(g[0].name, y).target}일에 ${pace(g[0].name, y).done}일을 했어요` : '목표를 가장 멀리 넘었어요' }); }
  return out;
}
