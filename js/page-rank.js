/* ===== js/page-rank.js =====
   순위. 이번 달, 올해, 역대, 맞대결. 같은 수면 같은 순위로 친다. */
const RK = { mode: 'month', ym: null, y: null, a: null, b: null };
const tri = d => d === 0 ? '<span class="mv eq">-</span>' : `<span class="mv ${d > 0 ? 'up' : 'dn'}"><svg width="9" height="8" viewBox="0 0 9 8" aria-label="${d > 0 ? '올라감' : '내려감'}"><path d="${d > 0 ? 'M4.5 0 9 8H0z' : 'M4.5 8 0 0h9z'}" fill="currentColor"/></svg>${Math.abs(d)}</span>`;
const names = a => a.map(r => r.name || r).join(', ');

PAGES.rank = arg => {
  const p = String(arg || 'month').split('.');
  RK.mode = ['month', 'year', 'all', 'vs'].includes(p[0]) ? p[0] : 'month';
  if (RK.mode === 'vs' && p[2]) { RK.a = p[1]; RK.b = p[2]; }
  const S = stat(); RK.ym = RK.ym || S.YM; RK.y = RK.y || S.Y;
  const body = { month: rankMonthHtml, year: rankYearHtml, all: rankAllHtml, vs: vsHtml }[RK.mode]();
  return `<div class="top-seg">${seg([['month', '이번 달'], ['year', '올해'], ['all', '역대'], ['vs', '맞대결']], RK.mode, 'rankTo', '순위 기간')}</div>${body}`;
};
/* 탭을 바꾸면 보고 있던 달과 해는 지금으로 되돌린다 */
function rankTo(m) { RK.ym = RK.y = null; go('rank', m === 'month' ? null : m, 'replace'); }
function rankYm(v) { RK.ym = v; paint(); }
function rankY(v) { RK.y = +v; paint(); }

/* ---------- 이번 달 ---------- */
function rankMonthHtml() {
  const S = stat(), ym = RK.ym, cur = ym === S.YM, prev = addMonth(ym, -1), day = cur ? +S.T.slice(8) : daysIn(ym);
  const a = rankMonth(ym), max = Math.max(1, a[0].n), mine = me();
  const was = {}; const hasPrev = prev >= ymOf(S.first);
  if (hasPrev) (cur ? rankMonthUntil(prev, day) : rankMonth(prev)).forEach(r => { was[r.name] = r.rank; });
  const lead = a.filter(r => r.rank === 1 && r.n), next = a.find(r => r.rank > 1 && r.n), tot = groupMonth(ym), ptot = hasPrev ? (cur ? groupIn(prev + '-01', prev + '-' + p2(Math.min(day, daysIn(prev)))) : groupMonth(prev)) : 0;
  const h = !lead.length ? `${monthName(ym)}은 이제 시작이에요` : cur ? `${monthName(ym)} 선두는 ${names(lead)}` : `${monthName(ym)} 1위는 ${names(lead)}`;
  const sub = !lead.length ? '첫 기록을 남겨 보세요.' : `${lead[0].n}일${lead.length > 1 ? ' 공동 1위' : ''}${next ? `, ${josa(next.name, '이/가')} ${lead[0].n - next.n}일 뒤에 있어요` : ''}.`;
  return `<div class="pg-top"><h1>${esc(h)}</h1><p class="lead">${esc(sub)}</p></div>
  ${sec('순위표', `<ol class="rk">${a.map(r => `<li class="${r.name === mine ? 'mine' : ''}${r.n ? '' : ' zero'}"><span class="rk-n num${r.rank === 1 ? ' one' : ''}">${r.n ? r.rank : ''}</span>${who(r.name, 30)}<span class="rk-b"><i style="width:${pct(r.n, max)}"></i></span><b class="num rk-v">${r.n}</b><span class="rk-g num">${r.n && r.rank > 1 ? '-' + (a[0].n - r.n) : ''}</span>${was[r.name] ? tri(r.n ? was[r.name] - r.rank : 0) : '<span class="mv"></span>'}</li>`).join('')}</ol>
    <p class="fine">${hasPrev ? `오른쪽 끝은 ${cur ? `지난달 ${Math.min(day, daysIn(prev))}일까지의 순위와` : '전달 순위와'} 비교한 것이에요. ` : ''}같은 일수면 같은 순위예요.</p>`,
    { side: stepper(`${ym.slice(0, 4)}년 ${monthName(ym)}`, prev >= ymOf(S.first) ? prev : null, ym < S.YM ? addMonth(ym, 1) : null, 'rankYm') })}
  <div class="cols"><div>${sec('다 같이', `<p class="big">${tot}일</p><p class="lead">${ptot ? `${cur ? '지난달 같은 날까지' : '전달'}보다 ${tot === ptot ? '똑같아요' : `${Math.abs(tot - ptot)}일 ${tot > ptot ? '많아요' : '적어요'}`}. ` : ''}${tot ? `하루 평균 ${(tot / day).toFixed(1)}명이 운동했어요.` : ''}</p>
      <div class="btns"><button class="btn ghost" onclick="openReport('month','${ym}')">${icon('copy', 19)}${monthName(ym)} 결산 글</button></div>`)}</div>
    <div>${sec(cur ? '이달의 종목' : `${monthName(ym)}의 종목`, sportBars(sportCount(null, null, ym).slice(0, 6), k => { const m = ranked(DB.members.map(n => ({ name: n, n: person(n).dates.filter(d => ymOf(d) === ym && DB.days[d][n].includes(k)).length }))); return names(m.filter(r => r.rank === 1).slice(0, 2)); }))}</div></div>`;
}
/* 종목 막대. 오른쪽에는 그 종목을 가장 많이 한 사람 */
function sportBars(list, top) {
  if (!list.length) return '<p class="empty">아직 기록이 없어요</p>';
  return hbars(list.map(([k, n]) => ({ l: `<span class="em">${emo(k)}</span>${esc(k)}`, n, c: `var(--g${GROUPS.indexOf(groupOf(k))})`, r: top ? esc(top(k)) : null })));
}

/* ---------- 올해 ---------- */
function rankYearHtml() {
  const S = stat(), y = RK.y, cur = y === S.Y, a = rankYear(y), mine = me(), goal = a.some(r => r.p.target);
  const list = goal ? a.filter(r => r.p.target || r.days) : ranked(DB.members.map(n => ({ name: n, n: person(n).y[y] || 0, days: person(n).y[y] || 0, p: pace(n, y) }))).filter(r => r.days);
  const done = a.filter(r => r.p.target && r.p.done >= r.p.target).length, withT = a.filter(r => r.p.target).length, max = Math.max(1, ...list.map(r => r.days));
  const none = cur && !groupYear(y), top = a.filter(r => r.rank === 1), ok = a.filter(r => r.p.target && r.p.grade === 'green').length, should = Math.round(dayOfYear(S.T) / yearDays(y) * 100);
  const h = none ? `${y}년, 이제 출발이에요` : goal ? (cur ? (done ? `${done}명이 목표를 채웠어요` : `${josa(names(top), '이/가')} 앞서 있어요`) : `${withT}명 중 ${done}명이 목표를 채웠어요`) : `${y}년에는 ${josa(list[0].name, '이/가')} 가장 많이 했어요`;
  const sub = none ? '첫 기록을 남기는 사람부터 순위가 생겨요.' : goal ? (cur ? `${done ? `목표가 있는 ${withT}명 가운데예요.` : `${withT}명 가운데 ${ok}명이 제 페이스로 가고 있어요.`} 오늘까지는 목표의 ${should}%를 했어야 제 페이스예요.` : `가장 멀리 간 사람은 ${a[0].name}, 목표의 ${Math.round(a[0].p.rate * 100)}%예요.`) : `${list[0].days}일이에요. 이때는 목표를 정하지 않아서 운동한 날로 줄 세웠어요.`;
  const df = groupYear(y) - (cur ? groupSame() : groupYear(y - 1));
  const row = r => {
    const p = r.p, c = creatureOf(r.rank, list.length);
    return `<li class="${r.name === mine ? 'mine' : ''}"><span class="rk-n num${r.rank === 1 ? ' one' : ''}">${none ? '' : r.rank}</span>${who(r.name, 30)}<span class="rk-m">${goal && p.target ? `<span class="rk-b2" style="--e:${pct(p.exp, 1.6)}"><i class="${cur ? p.grade : p.done >= p.target ? 'green' : 'none'}" style="width:${pct(p.rate, 1.6)}"></i>${cur ? '<u></u>' : ''}<s></s></span>` : `<span class="rk-b"><i style="width:${pct(r.days, max)}"></i></span>`}
      <small>${goal ? (p.target ? `${p.done}/${p.target}일${cur ? (p.need ? `, ${p.need}일 남음` : `, ${p.extra}일 더`) : ''}` : `${p.done}일, 목표 없음`) : ''}</small></span>
      <b class="num rk-v">${goal ? (p.target ? Math.round(p.rate * 100) + '%' : '') : r.days}</b>${none ? '<span></span>' : `<span class="rk-c" data-tip="${c.name}. ${c.line}" tabindex="0">${c.e}</span>`}</li>`;
  };
  return `<div class="pg-top"><h1>${esc(h)}</h1><p class="lead">${esc(sub)}</p></div>
  ${sec('순위표', `<ol class="rk yr">${list.map(row).join('')}</ol>${goal ? `<p class="key"><span><i class="ln100"></i>목표 100%</span>${cur ? '<span><i class="lnow"></i>오늘까지 했어야 할 만큼</span><span><span class="dot green"></span>제 페이스</span><span><span class="dot amber"></span>조금 늦음</span><span><span class="dot red"></span>많이 늦음</span>' : ''}</p>` : ''}
    <p class="fine">바다 생물은 이름이 아니라 순위에 붙어요. 순위가 바뀌면 생물도 바뀌어요.</p>`,
    { side: stepper(y + '년', y > S.years[0] ? y - 1 : null, y < S.Y ? y + 1 : null, 'rankY') })}
  <div class="cols"><div>${sec(`${y}년 종목 장인`, masterList(masters(y)))}</div><div>${sec('다 같이', `<p class="big">${comma(groupYear(y))}일</p><p class="lead">${y > S.years[0] ? `${y - 1}년 ${cur ? '같은 날까지' : ''}보다 ${df ? `${comma(Math.abs(df))}일 ${df > 0 ? '많아요' : '적어요'}` : '많지도 적지도 않아요'}.` : '기록을 시작한 해예요.'}</p>
    <div class="btns"><button class="btn ghost" onclick="openReport('year','${y}')">${icon('copy', 19)}${y}년 결산 글</button>${!cur || inSeason() ? `<button class="btn ghost" onclick="openWrap(${y},'group')">시상식 보기</button>` : ''}</div>`)}</div></div>`;
}
const masterList = list => list.length ? `<ul class="ms">${list.slice(0, 12).map(m => `<li><span class="em">${emo(m.k)}</span><b>${esc(m.k)}</b><span class="ms-w">${m.top.map(t => who(t.name, 22)).join('')}</span><b class="num">${m.top[0].n}</b><small>${m.second ? `${esc(m.second.name)} ${m.second.n}` : '혼자'}</small></li>`).join('')}</ul>` : '<p class="empty">다섯 번 이상 한 사람이 아직 없어요</p>';

/* ---------- 역대 ---------- */
function rankAllHtml() {
  const S = stat(), a = ranked(DB.members.map(n => ({ name: n, n: totalOf(n) }))), max = a[0].n, mine = me(), R = allTime(), all = sum(S.years.map(groupYear));
  const at = v => v.at.length === 4 ? v.at + '년' : v.at.length === 7 ? `${v.at.slice(0, 4)}년 ${+v.at.slice(5)}월` : `${v.at.slice(0, 4)}년 ${mdText(v.at)}`;
  const rec = [
    ['한 달 최다', R.month.n + '일', R.month.who.map(w => `${w.name}, ${at(w)}`)],
    ['한 해 최다', R.year.n + '일', R.year.who.map(w => `${w.name}, ${at(w)}`)],
    ['최장 연속', R.streak.n + '일', R.streak.who.map(w => `${w.name}, ${w.from.slice(0, 4)}년 ${mdText(w.from)}부터`)],
    ['가장 많은 종목', R.sports.n + '가지', R.sports.who.map(w => w.name)],
    ['하루 최다 인원', R.day.n + '명', R.day.who.length > 2 ? [`${R.day.who.length}번. 마지막은 ${at(R.day.who[R.day.who.length - 1])}`] : R.day.who.map(at)],
    ['그룹 한 달 최다', R.groupMonth.n + '일', R.groupMonth.who.map(at)],
    ['끊기지 않은 날', R.relay.n + '일', [`${at({ at: R.relay.from })}부터 매일 누군가는 운동`]],
  ];
  return `<div class="pg-top"><h1>지금까지 ${comma(all)}일</h1><p class="lead">${S.years[0]}년 1월부터 다 같이 쌓은 운동이에요.</p></div>
  <div class="cols"><div>${sec('누적 순위', `<ol class="rk all">${a.map(r => `<li class="${r.name === mine ? 'mine' : ''}"><span class="rk-n num${r.rank === 1 ? ' one' : ''}">${r.rank}</span>${who(r.name, 30)}<span class="rk-m"><span class="rk-s">${S.years.map((y, i) => { const v = person(r.name).y[y] || 0; return v ? `<i style="width:${pct(v, max)};background:var(--y${(S.years.length - 1 - i) % 4})" data-tip="${esc(r.name)} ${y}년 ${v}일"></i>` : ''; }).join('')}</span><small>${levelOf(r.n).name}${levelOf(r.n).next ? `, ${levelOf(r.n).next}까지 ${levelOf(r.n).need}일` : ''}</small></span><b class="num rk-v">${comma(r.n)}</b></li>`).join('')}</ol>
    <p class="key">${S.years.map((y, i) => `<span><i style="background:var(--y${(S.years.length - 1 - i) % 4})"></i>${y}</span>`).join('')}</p>`)}</div>
  <div>${sec('명예의 전당', `<dl class="hall">${rec.map(([t, v, w]) => `<div><dt>${t}</dt><dd><b>${v}</b>${w.map(x => `<span>${esc(x)}</span>`).join('')}</dd></div>`).join('')}</dl>`)}${sec('역대 종목 장인', masterList(masters(null)))}</div></div>`;
}

/* ---------- 맞대결 ---------- */
function vsPick(side, n) {
  if (side === 'a') { if (n === RK.b) RK.b = RK.a; RK.a = n; } else { if (n === RK.a) RK.a = RK.b; RK.b = n; }
  go('rank', `vs.${RK.a}.${RK.b}`, 'replace');
}
function vsHtml() {
  const S = stat(), M = DB.members;
  if (!M.includes(RK.a)) RK.a = me() || rankYear(S.Y)[0].name;
  if (!M.includes(RK.b) || RK.b === RK.a) {                // 처음에는 올해 누적이 가장 비슷한 사람을 붙인다
    const v = person(RK.a).y[S.Y] || 0;
    RK.b = M.filter(n => n !== RK.a).sort((x, y) => Math.abs((person(x).y[S.Y] || 0) - v) - Math.abs((person(y).y[S.Y] || 0) - v))[0];
  }
  const { a, b } = RK, m = n => { const p = pace(n), st = streak(n), yst = streak(n, S.Y + '-01-01'); return { month: person(n).ym[S.YM] || 0, year: p.done, rate: p.target ? Math.round(p.rate * 100) : 0, cur: st.cur, best: yst.best, kinds: Object.keys(person(n).spy[S.Y] || {}).length, all: totalOf(n) }; };
  const A = m(a), B = m(b), rows = [['month', monthName(S.YM)], ['year', '올해'], ['rate', '목표 달성률', '%'], ['cur', '지금 연속'], ['best', '올해 최장 연속'], ['kinds', '올해 종목 수'], ['all', S.years[0] + '년부터']];
  let wa = 0, wb = 0; rows.forEach(([k]) => { if (A[k] > B[k]) wa++; else if (B[k] > A[k]) wb++; });
  const mo = [], cm = +S.YM.slice(5); let ca = 0, cb = 0, win = [0, 0, 0];
  for (let i = 1; i <= cm; i++) { const k = S.Y + '-' + p2(i), x = person(a).ym[k] || 0, y = person(b).ym[k] || 0; ca += x; cb += y; mo.push([i, x, y, ca - cb]); win[x > y ? 0 : x < y ? 1 : 2]++; }
  const tg = together(a, S.Y).find(x => x.name === b), md = Math.max(1, ...mo.map(x => Math.abs(x[1] - x[2])));
  const pick = (side, v) => `<div class="vs-p"><span class="vs-cap">${cap(v, 84)}</span><select aria-label="비교할 사람" onchange="vsPick('${side}',this.value)">${M.map(n => `<option${n === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
  const h = wa === wb ? '막상막하예요' : `${josa(wa > wb ? a : b, '이/가')} 앞서요`;
  return `<div class="pg-top"><h1>${esc(h)}</h1><p class="lead">일곱 가지 가운데 ${esc(a)} ${wa}, ${esc(b)} ${wb}.${7 - wa - wb ? ` ${7 - wa - wb}가지는 같아요.` : ''}</p></div>
  <div class="vs">${pick('a', a)}<span class="vs-x">대</span>${pick('b', b)}</div>
  <div class="cols"><div>${sec('기록 비교', `<ul class="h2h">${rows.map(([k, t, u]) => { const mx = Math.max(A[k], B[k], 1); return `<li><b class="num${A[k] > B[k] ? ' w' : ''}">${A[k]}${u || ''}</b><span class="hl"><i style="width:${pct(A[k], mx)}" class="${A[k] >= B[k] ? 'w' : ''}"></i></span><em>${t}</em><span class="hr"><i style="width:${pct(B[k], mx)}" class="${B[k] >= A[k] ? 'w' : ''}"></i></span><b class="num${B[k] > A[k] ? ' w' : ''}">${B[k]}${u || ''}</b></li>`; }).join('')}</ul>`)}</div>
  <div>${sec('올해 달마다', `<p class="lead">${esc(a)} 기준 ${win[0]}승 ${win[2]}무 ${win[1]}패. 위로 솟은 달은 ${esc(a)}, 아래로 내려간 달은 ${josa(b, '이/가')} 더 했어요.</p>
    <div class="dv">${mo.map(([i, x, y]) => `<div ${tipAttr(`${i}월 ${a} ${x}일, ${b} ${y}일`)}><span class="u">${x > y ? `<b class="num">${x - y}</b><i style="height:${pct(x - y, md)}"></i>` : ''}</span><span class="d">${y > x ? `<i style="height:${pct(y - x, md)}"></i><b class="num">${y - x}</b>` : ''}</span><em>${i}</em></div>`).join('')}</div>`)}
  ${sec('함께', `<p class="big">${tg ? tg.days : 0}일</p><p class="lead">올해 같은 날 운동한 날이에요. 그 가운데 ${tg ? tg.same : 0}일은 종목도 같았어요.</p>`)}</div></div>`;
}
