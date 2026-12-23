/* ===== js/page-today.js =====
   오늘. 누가 했나, 나는 어디쯤인가, 이번 주는 어떤가. 이 순서대로 놓는다. */
let WK = null;                                          // 출석부가 보고 있는 주의 월요일

PAGES.today = () => {
  const S = stat(), T = S.T, done = whoOn(T), N = DB.members.length;
  const head = done.length === N ? '오늘 전원이 운동했어요' : done.length ? `오늘 ${done.length}명 운동했어요` : kstHour() < 12 ? '오늘은 누가 먼저 할까요' : '오늘은 아직 아무도 안 했어요';
  return `<div class="today-top">
    <p class="day">${mdText(T)} ${DOW[dowOf(T)]}요일</p>
    <h1>${head}</h1>
    ${done.length && done.length < N ? `<p class="did-list">${done.map(n => `<span>${esc(n)} ${DB.days[T][n].map(k => emo(k) + ' ' + esc(k)).join(', ')}</span>`).join('')}</p>` : ''}
  </div>
  ${poolHtml(S.Y)}
  <p class="pool-help">붉은 선은 오늘까지 와 있어야 할 자리예요. 수모에 색이 찬 사람은 오늘 운동한 사람이고, 앞선 사람일수록 가운데 레인이에요.</p>
  <div class="cols"><div>${mineHtml()}${seasonHtml()}${weekHtml()}</div><div>${sec('소식', `<ul class="news">${newsPick(7).map(newsRow).join('') || '<li class="empty">이번 주에는 조용하네요</li>'}</ul>`)}${quoteHtml()}</div></div>`;
};
PAGES['today:after'] = poolGo;

/* ---------- 나 ---------- */
function mineHtml() {
  const n = me();
  if (!n) return `<section class="sec pick"><header><h2>누구세요?</h2></header><p class="lead">한 번 고르면 이 기기에서 기억해요. 내 목표와 페이스를 여기서 바로 보여 드려요.</p>
    <div class="caps">${DB.members.map(m => `<button onclick="chooseMe('${esc(m)}')">${cap(m, 44, true)}<b>${esc(m)}</b></button>`).join('')}</div></section>`;
  const p = pace(n), st = streak(n), S = stat(), rk = rankMonth(S.YM).find(r => r.name === n);
  const [big, small] = paceWords(p);
  return `<section class="sec mine-sec"><header><h2>${esc(n)}</h2><button class="lnk" onclick="go('me','${esc(n)}')">내 기록 보기</button></header>
    <p class="big">${big}</p><p class="lead">${small}</p>
    <dl class="trio"><div><dt>올해</dt><dd><b class="num">${p.done}</b>일</dd></div><div><dt>${monthName(S.YM)}</dt><dd><b class="num">${rk.n}</b>일<small>${rk.n ? `${rk.tie ? '공동 ' : ''}${rk.rank}위` : '이제 시작'}</small></dd></div>
    <div><dt>연속</dt><dd><b class="num">${st.cur}</b>일<small>${st.cur ? (p.did === false || !didOn(n, S.T) ? '오늘 하면 ' + (st.cur + 1) + '일' : '최장 ' + st.best + '일') : st.last ? agoText(st.last) + ' 마지막' : ''}</small></dd></div></dl></section>`;
}
function chooseMe(n) { setMe(n); paint(); stamp(); toast(`${n}님, 반가워요`); cheer(); }

/* 페이스를 말로 풀기. [큰 문장, 덧붙이는 문장] */
function paceWords(p) {
  if (!p.target) return ['올해 목표가 아직 없어요', '목표를 정하면 며칠 남았는지, 얼마나 쉬어도 되는지 알려 드려요.'];
  if (!p.need) return [`목표 ${p.target}일을 채웠어요`, p.extra ? `${mdText(p.finish)}에 채우고 ${p.extra}일을 더 했어요.` : '오늘이 바로 그날이에요.'];
  if (p.rest < 0) {
    const y1 = person(p.name).y[p.year - 1] || 0;
    const cheer = y1 && p.done > y1 ? ` 그래도 작년 ${y1}일은 이미 넘었어요.` : y1 && p.done + p.left > y1 ? ` 작년 ${y1}일은 ${y1 - p.done + 1}일만 더 하면 넘어요.` : '';
    return [`목표까지 ${p.need}일`, `올해 남은 ${p.left}일을 다 해도 ${-p.rest}일이 모자라요.${cheer}`];
  }
  if (p.left > 45) return [`일주일에 ${p.perWeek < 1 ? '한 번' : p.perWeek.toFixed(1) + '번'}이면 돼요`, `목표 ${p.target}일까지 ${p.need}일 남았어요.${p.next ? ` 매일 하면 ${p.next.days}일 뒤 ${GRADE[p.next.to]}이에요.` : ''}`];
  const rest = p.rest === 0 ? '하루도 쉴 수 없어요' : p.rest === 1 ? '하루는 쉬어도 돼요' : `${p.rest}일은 쉬어도 돼요`;
  return [`목표까지 ${p.need}일`, `올해는 ${p.did ? '내일부터' : '오늘까지 쳐서'} ${p.left}일 남았고, ${rest}.`];
}

/* ---------- 이번 주 출석부 ---------- */
function weekHtml() {
  const S = stat(), cw = weekStart(S.T); if (!WK || WK > cw) WK = cw;
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(WK, i)), mine = me(), Y = S.Y;
  const rows = DB.members.map(n => ({ n, c: days.filter(d => didOn(n, d)).length, y: person(n).y[Y] || 0 })).sort((a, b) => (b.n === mine) - (a.n === mine) || b.c - a.c || b.y - a.y);
  const perDay = days.map(d => whoOn(d).length);
  const cell = (n, d) => {
    if (d > S.T) return '<td class="fu"></td>';
    const sp = DB.days[d] && DB.days[d][n];
    return sp ? `<td${d === S.T ? ' class="td"' : ''}><span class="on" data-tip="${esc(n)} ${mdShort(d)} ${esc(sp.join(', '))}" tabindex="0">${emo(sp[0])}${sp.length > 1 ? `<sup>+${sp.length - 1}</sup>` : ''}</span></td>` : `<td${d === S.T ? ' class="td"' : ''}><span class="off"></span></td>`;
  };
  const label = WK === cw ? '이번 주' : WK === addDays(cw, -7) ? '지난주' : `${mdShort(WK)} 주`;
  return sec('출석부', `<table class="wk"><thead><tr><th></th>${days.map(d => `<th class="${d === S.T ? 'td' : ''}">${DOW[dowOf(d)]}<b class="num">${+d.slice(8)}</b></th>`).join('')}<th></th></tr></thead>
    <tbody>${rows.map(r => `<tr class="${r.n === mine ? 'mine' : ''}"><th>${who(r.n, 24)}</th>${days.map(d => cell(r.n, d)).join('')}<td class="n num">${r.c || ''}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th>인원</th>${days.map((d, i) => `<td class="num">${d > S.T ? '' : perDay[i]}</td>`).join('')}<td class="num">${sum(perDay)}</td></tr></tfoot></table>`,
  { side: stepper(label, WK > weekStart(S.first) ? addDays(WK, -7) : null, WK < cw ? addDays(WK, 7) : null, 'goWeek'), id: 'week' });
}
function goWeek(d) { WK = d; $('week').outerHTML = weekHtml(); }

/* ---------- 연말과 새해에만 나오는 자리 ---------- */
const inSeason = () => { const v = +today().slice(5, 7) * 100 + +today().slice(8); return v >= CONFIG.WRAP_FROM || v <= CONFIG.WRAP_TO; };
const seasonYear = () => +today().slice(5, 7) >= 7 ? stat().Y : stat().Y - 1;     // 1월에는 지난해를 결산한다
function seasonHtml() {
  if (!inSeason()) return '';
  const y = seasonYear(), n = me(), ny = y + 1, set = DB.members.filter(m => hasOwnTarget(m, ny)).length;
  return `<section class="season"><h2>${y}년 결산</h2><p>${set === DB.members.length ? '모두의 한 해를 정리했어요.' : `한 해를 정리하고 ${ny}년 목표를 정할 때예요.`}</p>
    <div class="btns"><button class="btn" onclick="openWrap(${y},'group')">시상식 보기</button>${n ? `<button class="btn ghost" onclick="openWrap(${y},'${esc(n)}')">내 결산</button>` : ''}<button class="btn ghost" onclick="openGoal(${ny})">${ny}년 목표${set ? ` ${set}명` : ''}</button></div></section>`;
}

/* ---------- 오늘의 한 줄 ---------- */
function quoteHtml() {
  const q = DB.quote; if (!q || !q.q) return '';
  return `<figure class="quote"><blockquote>${esc(q.q)}</blockquote><figcaption>${esc(q.by || '작자 미상')}${q.role ? `<span>${esc(q.role)}</span>` : ''}</figcaption></figure>`;
}
