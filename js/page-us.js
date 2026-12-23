/* ===== js/page-us.js =====
   우리. 다 같이 얼마나, 언제, 무엇을 했는지. 맨 위에서 해를 바꾸면 아래가 모두 따라 바뀐다. */
let US_Y = null;
function usYear(y) { US_Y = +y; paint(); }

PAGES.us = () => {
  const S = stat(), y = US_Y || S.Y, cur = y === S.Y, tot = groupYear(y), py = S.years.includes(y - 1);
  const same = !py ? 0 : cur ? groupSame() : groupYear(y - 1);
  const df = tot - same, k = cur ? dayOfYear(S.T) : yearDays(y);
  const months = yy => { const a = []; for (let m = 1; m <= 12; m++) a.push(groupMonth(yy + '-' + p2(m))); return a; };
  const day = d => whoOn(d).length;
  // 오늘은 아직 끝나지 않았으므로 아무도 안 한 날로 세지 않는다
  const act = S.dates.filter(d => yOf(d) === y), zero = k - act.length - (cur && !whoOn(S.T).length ? 1 : 0), mx = Math.max(1, ...act.map(day)), busiest = act.filter(d => day(d) === mx);
  const wd = [0, 0, 0, 0, 0, 0, 0]; act.forEach(d => { wd[dowOf(d)] += day(d); });
  const wTop = wd.indexOf(Math.max(...wd)), wLow = wd.indexOf(Math.min(...wd));
  const gm = []; for (let m = 1; m <= 12; m++) { const g = GROUPS.map(() => 0); sportCount(null, null, y + '-' + p2(m)).forEach(([s, n]) => { g[GROUPS.indexOf(groupOf(s))] += n; }); gm.push(g); }
  const sp = sportCount(null, y), kinds = sp.length, sTot = sum(sp.map(x => x[1]));
  const before = new Set(sportCount(null).map(x => x[0]).filter(s => S.dates.some(d => yOf(d) < y && Object.values(DB.days[d]).some(v => v.includes(s))))), fresh = y > S.years[0] ? sp.map(x => x[0]).filter(s => !before.has(s)) : [];
  const pairs = []; DB.members.forEach((a, i) => DB.members.slice(i + 1).forEach(b => { const t = together(a, y).find(x => x.name === b); if (t && t.same) pairs.push({ a, b, ...t }); }));
  pairs.sort((p, q) => q.same - p.same || q.days - p.days);
  const long = {}; for (let ym = ymOf(S.first).slice(0, 4) + '-01'; ym <= S.YM; ym = addMonth(ym, 1)) long[ym] = groupMonth(ym);

  return `<div class="pg-top row"><div><h1>${tot ? `${comma(tot)}일 운동했어요` : `${y}년 첫 기록을 기다려요`}</h1><p class="lead">${!tot ? '' : py ? `${y - 1}년 ${cur ? '같은 날까지보다' : '보다'} ${df === 0 ? '딱 그만큼이에요.' : `${comma(Math.abs(df))}일 ${df > 0 ? '많아요' : '적어요'}.`}` : '기록을 시작한 해예요.'} ${tot ? `하루 평균 ${(tot / k).toFixed(1)}명꼴이에요.` : ''}</p></div>${stepper(y + '년', y > S.years[0] ? y - 1 : null, y < S.Y ? y + 1 : null, 'usYear')}</div>
  <div class="cols"><div>
  ${sec('달마다', monthBars(y, months(y), py ? months(y - 1) : null))}
  ${sec('한 해 지도', yearMap(y, d => { const n = day(d); return !n ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : n <= 6 ? 3 : 4; }, d => { const w = whoOn(d); return `${mdText(d)} ${DOW[dowOf(d)]}요일, ${w.length}명${w.length ? '\n' + w.join(', ') : ''}`; }) + `<p class="key"><span><i class="l0"></i>0명</span><span><i class="l1"></i>1-2</span><span><i class="l2"></i>3-4</span><span><i class="l3"></i>5-6</span><span><i class="l4"></i>7명 이상</span></p>`,
    { lead: !tot ? '' : `가장 많이 모인 날은 ${busiest.slice(-2).map(mdText).join(', ')}${busiest.length > 2 ? ` 등 ${busiest.length}번` : ''}, ${mx}명이에요. ${zero ? `아무도 안 한 날은 ${zero}일이에요.` : '아무도 안 한 날이 하루도 없어요.'}` })}
  ${sec('무엇을 했나', tot ? stackBars(y, gm) : '<p class="empty">아직 기록이 없어요</p>', { lead: !tot ? '' : `${kinds}가지 종목을 했어요.${sp[0] ? ` 가장 많이 한 건 ${sp[0][0]}, 전체의 ${Math.round(sp[0][1] / sTot * 100)}%예요.` : ''}${fresh.length ? ` ${y}년에 처음 나온 종목은 ${fresh.slice(0, 4).join(', ')}${fresh.length > 4 ? ` 등 ${fresh.length}가지` : ''}예요.` : ''}` })}
  </div><div>
  ${sec('결산 글', `<p class="lead">카톡방에 바로 붙일 수 있게 정리해 드려요.</p><div class="btns"><button class="btn" onclick="openReport('week','${weekStart(S.T)}')">이번 주</button><button class="btn ghost" onclick="openReport('month','${S.YM}')">${monthName(S.YM)}</button><button class="btn ghost" onclick="openReport('month','${addMonth(S.YM, -1)}')">${monthName(addMonth(S.YM, -1))}</button><button class="btn ghost" onclick="openReport('year','${y}')">${y}년</button></div>`)}
  ${sec('종목 순위', sportBars(sp.slice(0, 10)) + (sp.length > 10 ? `<p class="fine">그 밖에 ${sp.slice(10, 18).map(([s, n]) => `${emo(s)} ${s} ${n}`).join(', ')}${sp.length > 18 ? ' 등' : ''}</p>` : ''))}
  ${sec('요일', tot ? dowBars(wd) : '<p class="empty">아직 기록이 없어요</p>', { lead: k < 28 || wd[wTop] === wd[wLow] ? '' : `${DOW[wTop]}요일에 가장 많이 하고 ${DOW[wLow]}요일에 가장 많이 쉬어요.` })}
  ${pairs.length ? sec('운동 짝', `<ul class="prs">${pairs.slice(0, 5).map(p => `<li><button onclick="go('rank','vs.${p.a}.${p.b}')"><span class="two">${cap(p.a, 34, true)}${cap(p.b, 34, true)}</span><b>${esc(p.a)}, ${esc(p.b)}</b><span class="num">${p.same}</span></button></li>`).join('')}</ul>`, { lead: '같은 날 같은 종목을 한 날이 많은 순서예요.' }) : ''}
  ${sec(`${S.years.length}년의 기록`, longStrip(long, (m, v) => `${m.slice(0, 4)}년 ${+m.slice(5)}월 ${v}일`, yy => comma(groupYear(+yy))))}
  </div></div>`;
};
