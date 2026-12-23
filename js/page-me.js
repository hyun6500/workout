/* ===== js/page-me.js =====
   한 사람의 기록. 누구 것이든 볼 수 있고, 내 것이면 고칠 수 있다. */
const MP = { y: null, ym: null, n: null };

PAGES.me = arg => {
  const S = stat(), n = DB.members.includes(arg) ? arg : me() || rankYear(S.Y)[0].name;
  if (MP.n !== n) { MP.n = n; MP.y = null; MP.ym = null; }
  const y = MP.y || S.Y, pr = person(n), total = totalOf(n), lv = levelOf(total), st = streak(n), stn = standing(n), mine = me() === n;
  return `<nav class="faces" aria-label="사람 고르기">${DB.members.map(m => `<button class="${m === n ? 'on' : ''}" ${m === n ? 'aria-current="true"' : ''} onclick="go('me','${esc(m)}','replace')">${cap(m, 42)}<b>${esc(m)}</b></button>`).join('')}</nav>
  <div class="me-top"><span class="me-cap">${cap(n, 92)}</span><div><h1>${esc(n)}</h1>
    <p>${groupYear(S.Y) ? `${stn.e} 올해 달성률 ${stn.tie ? '공동 ' : ''}${stn.rank}위, ${stn.name}. ${stn.line}` : `${S.Y}년 첫 기록을 기다리고 있어요`}</p></div></div>
  <section class="sec lv"><header><h2>${lv.name}</h2><button class="lnk" onclick="openLevels('${esc(n)}')">반 편성 기준</button></header>
    <div class="lvb"><i style="width:${(lv.p * 100).toFixed(1)}%"></i></div><p class="fine">${S.years[0]}년부터 ${comma(total)}일.${lv.next ? ` ${lv.need}일 더 하면 ${lv.next}` : ' 더 올라갈 반이 없어요'}</p></section>
  ${paceSec(n)}
  <div class="cols me3"><div>
    <div id="mcal">${calHtml(n)}</div>
    ${celebSec(n)}
    ${sec('모은 타일', badgesHtml(n))}
  </div>
  <div class="c-yr"><div id="myr">${yearSec(n, y)}</div></div>
  <div class="c-ib"><div id="inbody">${inbodyHtml(n)}</div></div></div>
  <div class="me-act">${mine ? '' : `<button class="lnk" onclick="chooseMe('${esc(n)}')">${me() ? `${josa(n, '으로/로')} 바꾸기` : `제가 ${josa(n, '이에요/예요')}`}</button>`}</div>`;
};
PAGES['me:after'] = () => { poolGo(); const on = document.querySelector('.faces .on'); if (on) { const b = on.parentElement; b.scrollLeft = on.offsetLeft - b.clientWidth / 2 + on.offsetWidth / 2; } };

/* ---------- 올해 페이스와 내 레인 ---------- */
function paceSec(n) {
  const S = stat(), p = pace(n), [big, small] = paceWords(p), st = streak(n), ly = S.years.includes(S.Y - 1) ? countIn(n, S.Y - 1 + '-01-01', S.Y - 1 + S.T.slice(4)) : null;
  const x = v => clamp(v, 0, 1).toFixed(4), over = p.target && !p.need;
  const lane = p.target ? `<div class="pool one${POOL_RAN || REDUCED ? '' : ' start'}" id="pool"><div class="pool-cap"><span class="pc-now" style="--x:${x(p.exp)}">오늘 <b class="num">${p.exp < 1 ? Math.min(99, Math.round(p.exp * 100)) : 100}%</b></span><span class="pc-goal">목표 ${p.target}</span></div>
    <div class="pool-in"><div class="water" aria-hidden="true"><div class="ripple"></div><i class="pline" style="--x:${x(p.exp)}"></i></div><div class="ln${p.did ? ' did' : ''}"><span class="ln-n num">${p.done}</span><span class="ln-w"><span class="sw" style="--x:${x(p.rate)};--c:${capColor(n)}">${swimmer(p.did)}</span></span><span class="ln-b">${over ? `<b class="num">+${p.extra}</b>` : `<i class="num">-${p.need}</i>`}</span></div></div></div>` : '';
  return `<section class="sec"><header><h2>올해 페이스</h2>${p.target ? `<span class="pill t-${p.grade}"><span class="dot ${p.grade}"></span>${over ? '목표 완주' : GRADE[p.grade]}</span>` : ''}</header><p class="big">${big}</p><p class="lead">${small}${p.need && p.rest >= 0 && p.left <= 45 && p.next ? ` 매일 하면 ${p.next.days}일 뒤 ${GRADE[p.next.to]}이에요.` : ''}</p></section>${lane}
  <section class="sec tight"><dl class="trio four"><div><dt>올해</dt><dd><b class="num">${p.done}</b>일${ly != null ? `<small>작년 이맘때 ${ly}</small>` : ''}</dd></div>
    <div><dt>${monthName(S.YM)}</dt><dd><b class="num">${person(n).ym[S.YM] || 0}</b>일<small>전달 ${person(n).ym[addMonth(S.YM, -1)] || 0}일</small></dd></div>
    <div><dt>지금 연속</dt><dd><b class="num">${st.cur}</b>일<small>${st.cur ? mdShort(st.curFrom) + '부터' : st.last ? agoText(st.last) : ''}</small></dd></div>
    <div><dt>최장 연속</dt><dd><b class="num">${st.best}</b>일<small>${st.bestFrom ? `${st.bestFrom.slice(2, 4)}년 ${+st.bestFrom.slice(5, 7)}월` : ''}</small></dd></div></dl></section>`;
}

/* ---------- 달력 ---------- */
function calHtml(n) {
  const S = stat(), ym = MP.ym || S.YM, lead = (dowOf(ym + '-01') + 6) % 7, N = daysIn(ym); let h = '', c = 0;
  for (let i = 0; i < lead; i++) h += '<i></i>';
  for (let d = 1; d <= N; d++) {
    const k = ym + '-' + p2(d), sp = DB.days[k] && DB.days[k][n]; if (sp) c++;
    h += k > S.T ? `<span class="fu"><em class="num">${d}</em></span>` : `<button class="${sp ? 'on' : ''}${k === S.T ? ' td' : ''}" onclick="openDay('${k}','${esc(n)}')" aria-label="${mdText(k)} ${sp ? esc(sp.join(', ')) : '기록 없음'}"><em class="num">${d}</em>${sp ? `<span>${sp.slice(0, 2).map(emo).join('')}</span>` : ''}</button>`;
  }
  const prev = addMonth(ym, -1), pc = person(n).ym[prev] || 0, cur = ym === S.YM;
  return sec('달력', `<div class="cal"><div class="cal-h">${[1, 2, 3, 4, 5, 6, 0].map(i => `<b class="${i === 0 ? 'su' : ''}">${DOW[i]}</b>`).join('')}</div><div class="cal-g">${h}</div></div>
    <p class="fine">${monthName(ym)}에 ${c}일 했어요.${prev >= ymOf(S.first) && !cur ? ` 전달보다 ${c === pc ? '많지도 적지도 않아요' : `${Math.abs(c - pc)}일 ${c > pc ? '많아요' : '적어요'}`}.` : ''} 날짜를 누르면 그날 기록이 나와요.</p>`,
    { side: stepper(`${ym.slice(0, 4)}년 ${monthName(ym)}`, prev >= ymOf(S.first) ? prev : null, ym < S.YM ? addMonth(ym, 1) : null, 'calGo') });
}
function calGo(ym) { MP.ym = ym; $('mcal').innerHTML = calHtml(MP.n); }

/* 하루를 눌렀을 때 */
function openDay(d, n) {
  const w = whoOn(d), mine = n && me() === n, raw = n && DB.cells[d] && DB.cells[d][n];
  openSheet(`<h2>${mdText(d)} ${DOW[dowOf(d)]}요일</h2>
    ${n ? `<div class="day-me">${cap(n, 48, !!raw)}<div><b>${esc(n)}</b><p>${raw ? DB.days[d][n].map(k => `${emo(k)} ${esc(k)}`).join(', ') + (raw !== DB.days[d][n].join(', ') ? `<small>적힌 그대로는 ${esc(raw)}</small>` : '') : '기록이 없어요'}</p></div></div>` : ''}
    ${mine && d <= DB.oldTo ? `<p class="fine">${d.slice(0, 4)}년 기록은 앱에서 고칠 수 없어요. 구글 시트의 ${d.slice(2, 4)}_전체 탭에서 고쳐 주세요.</p>` : mine ? `<div class="btns"><button class="btn" onclick="openEdit('${d}')">${icon(raw ? 'edit' : 'plus', 19)}${raw ? '고치기' : '기록 넣기'}</button></div>` : ''}
    <h3>${n ? '이날 함께 한 사람' : '이날 운동한 사람'}</h3>${w.filter(x => x !== n).length ? `<ul class="day-w">${w.filter(x => x !== n).map(x => `<li>${who(x, 28)}<span>${DB.days[d][x].map(k => emo(k) + ' ' + esc(k)).join(', ')}</span></li>`).join('')}</ul>` : '<p class="empty">아무도 없었어요</p>'}`);
}

/* ---------- 해를 골라 보는 자리 ---------- */
function yearSec(n, y) {
  const S = stat(), p = person(n), mo = yy => { const a = []; for (let m = 1; m <= 12; m++) a.push(p.ym[yy + '-' + p2(m)] || 0); return a; };
  const sp = Object.entries(p.spy[y] || {}).sort((a, b) => b[1] - a[1]), tot = p.y[y] || 0, pc = pace(n, y), wd = p.dowy[y] || [0, 0, 0, 0, 0, 0, 0], tg = together(n, y), py = S.years.includes(y - 1);
  const wTop = wd.indexOf(Math.max(...wd));
  return sec(`${y}년`, !tot ? '<p class="empty">이 해에는 기록이 없어요</p>' : `<p class="lead">${tot}일 했어요.${pc.target ? (pc.done >= pc.target ? ` 목표 ${pc.target}일을 ${mdText(pc.finish)}에 채웠어요.` : pc.cur ? '' : ` 목표 ${pc.target}일의 ${Math.round(pc.rate * 100)}%였어요.`) : ''}</p>
    ${monthBars(y, mo(y), py ? mo(y - 1) : null)}
    <h3>한 해 지도</h3>${yearMap(y, d => didOn(n, d) ? 3 : 0, d => `${mdText(d)} ${DOW[dowOf(d)]}요일\n${didOn(n, d) ? DB.days[d][n].join(', ') : '쉼'}`)}
    <h3>종목</h3>${sportBars(sp.slice(0, 7))}${sp.length > 7 ? `<p class="fine">그 밖에 ${sp.slice(7).map(([k, v]) => `${esc(k)} ${v}`).join(', ')}</p>` : ''}
    <h3>요일</h3>${dowBars(wd)}
    ${tg[0] && tg[0].same ? `<h3>운동 짝</h3><ul class="prs">${tg.slice(0, 3).filter(t => t.same).map(t => `<li><button onclick="go('rank','vs.${n}.${t.name}')">${cap(t.name, 34, true)}<b>${esc(t.name)}</b><small>같은 날 ${t.days}일</small><span class="num">${t.same}</span></button></li>`).join('')}</ul><p class="fine">숫자는 같은 날 같은 종목을 한 날이에요.</p>` : ''}
    <div class="btns"><button class="btn ghost" onclick="openStory('${esc(n)}',${y})">${icon('image', 19)}이미지로 저장</button>${y < S.Y || inSeason() ? `<button class="btn ghost" onclick="openWrap(${y},'${esc(n)}')">${y}년 결산</button>` : ''}</div>`,
    { side: stepper(y + '년', y > S.years[0] ? y - 1 : null, y < S.Y ? y + 1 : null, 'meYear') });
}
function meYear(y) { MP.y = +y; $('myr').innerHTML = yearSec(MP.n, MP.y); }

function celebSec(n) { const a = newsAll().filter(x => x.n === n).slice(0, 4); return a.length ? sec('요즘', `<ul class="news">${a.map(x => `<li><div class="nw"><span class="grp">${icon({ goal: 'flag', level: 'star', near: 'star', streak: 'today', back: 'today', first: 'plus', pass: 'swap', lead: 'rank' }[x.k] || 'star', 19)}</span><span><b>${esc(x.t)}</b><small>${x.s ? `<span>${esc(x.s)}</span>` : ''}${x.d ? `<i>${agoText(x.d)}</i>` : ''}</small></span></div></li>`).join('')}</ul>`) : ''; }

/* ---------- 타일(배지) ----------
   수영장 바닥의 수심 표시 타일에서 따왔다. 채운 것은 진하게, 아직인 것은 얼마나 왔는지 보여 준다 */
function badges(n) {
  const S = stat(), p = person(n), st = streak(n), total = p.dates.length, kinds = Object.keys(p.sp).length;
  const bestM = Math.max(0, ...Object.values(p.ym)), bestY = Math.max(0, ...Object.values(p.y));
  const goals = S.years.filter(y => { const c = pace(n, y); return hasOwnTarget(n, y) && c.done >= c.target; });
  const ms = masters(null).filter(m => m.top.some(t => t.name === n)).map(m => m.k);
  const full = Math.max(0, ...S.years.map(y => Object.keys(p.ym).filter(m => m.startsWith(y)).length));
  const tri = Object.keys(p.ym).sort().find(ym => { const s = new Set(); p.dates.forEach(d => { if (ymOf(d) === ym) DB.days[d][n].forEach(k => s.add(k)); }); return s.has('수영') && s.has('자전거') && s.has('러닝'); });
  const on = md => p.dates.filter(d => d.slice(5) === md).map(yOf);
  const ny = on('01-01'), xm = on('12-25');
  const B = (t, l, got, s) => ({ t, l, got, s });
  return [
    B('7', '일주일 연속', st.best >= 7, `최장 ${st.best}일`), B('14', '2주 연속', st.best >= 14, `최장 ${st.best}일`),
    B('20', '한 달 20일', bestM >= 20, `최고 ${bestM}일`), B('100', '한 해 100일', bestY >= 100, `최고 ${bestY}일`),
    B('완주', '목표 완주', goals.length > 0, goals.length ? goals.join(', ') : '아직이에요'), B('300', '통산 300일', total >= 300, `${total}일`),
    B('8', '여덟 종목', kinds >= 8, `${kinds}가지`), B('장인', '종목 장인', ms.length > 0, ms.length ? ms[0] + (ms.length > 1 ? ` 등 ${ms.length}가지` : '') : '아직이에요'),
    B('12', '열두 달 개근', full >= 12, full >= 12 ? '빠진 달 없음' : `최고 ${full}달`), B('3종', '셀프 철인', !!tri, tri ? `${tri.slice(2, 4)}년 ${+tri.slice(5)}월` : '수영, 자전거, 러닝을 한 달에'),
    B('1.1', '새해 첫날', ny.length > 0, ny.length ? ny.join(', ') : '1월 1일에 운동'), B('12.25', '크리스마스', xm.length > 0, xm.length ? xm.join(', ') : '12월 25일에 운동'),
  ];
}
function badgesHtml(n) {
  const b = badges(n), c = b.filter(x => x.got).length;
  return `<p class="lead">열두 장 가운데 ${c}장을 모았어요.</p><ul class="tiles">${b.map(x => `<li class="${x.got ? 'on' : ''}"><span class="${/^[\d.]+$/.test(x.t) ? 'num' : 'ko'}">${x.t}</span><b>${x.l}</b><small>${esc(x.s)}</small></li>`).join('')}</ul>`;
}

/* ---------- 반 편성 ---------- */
function openLevels(n) {
  const T = totalOf(n), by = {}; DB.members.forEach(m => { const l = levelOf(totalOf(m)).lv; (by[l] = by[l] || []).push(m); });
  openSheet(`<h2>반 편성 기준</h2><p class="lead">${stat().years[0]}년부터 운동한 날을 모두 더해 정해요. 하루에 여러 종목을 해도 하루로 세요.</p>
    <ol class="lvs">${LEVELS.map(([min, name], i) => { const cur = levelOf(T).lv === i + 1; return `<li class="${cur ? 'on' : T >= min ? 'ok' : ''}"><span class="num">${comma(min)}</span><div><b>${name}</b>${(by[i + 1] || []).length ? `<div class="lvm">${by[i + 1].sort((a, b) => totalOf(b) - totalOf(a)).map(m => `<button onclick="go('me','${esc(m)}')">${cap(m, 22, true)}${esc(m)} <i class="num">${totalOf(m)}</i></button>`).join('')}</div>` : ''}</div></li>`; }).reverse().join('')}</ol>`);
}
