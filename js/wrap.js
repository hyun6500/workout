/* ===== js/wrap.js =====
   한 해 결산. 한 장씩 넘기는 이야기로 보여 준다. 넘길수록 물이 깊어지고 옆의 수심이 늘어난다.
   openWrap(해, 'group') 은 시상식, openWrap(해, 이름) 은 그 사람의 한 해. */
const WR = { list: [], i: 0, y: 0, who: '' };
const DEPTH = ['#93DFEF', '#57C0DB', '#1E93B8', '#0E6A8E', '#0A4A68', '#06293C'];
function depthColor(t) {
  const k = clamp(t, 0, 1) * (DEPTH.length - 1), i = Math.min(DEPTH.length - 2, Math.floor(k)), f = k - i, h = (s, a) => parseInt(s.slice(a, a + 2), 16);
  return '#' + [1, 3, 5].map(a => p2h(Math.round(h(DEPTH[i], a) + (h(DEPTH[i + 1], a) - h(DEPTH[i], a)) * f))).join('');
}
const p2h = v => (v < 16 ? '0' : '') + v.toString(16);
const bars12 = (a, hi) => { const m = Math.max(1, ...a); return `<div class="wb">${a.map((v, i) => `<div class="${i === hi ? 'hi' : ''}"><b class="num">${v || ''}</b><i style="height:${pct(v, m)}"></i><em>${i + 1}</em></div>`).join('')}</div>`; };
const mapMini = (y, on) => { const a = []; const lead = (dowOf(y + '-01-01') + 6) % 7; for (let i = 0; i < lead; i++) a.push('<i class="x"></i>'); for (let k = dn(y + '-01-01'); k <= dn(y + '-12-31'); k++) a.push(`<i class="${on(ds(k)) ? 'on' : ''}"></i>`); return `<div class="wm">${a.join('')}</div>`; };
const S_ = (k, h, s, v) => ({ k, h, s, v });            // 작은 말, 큰 말, 덧붙임, 그림

function wrapMine(y, n) {
  const S = stat(), p = pace(n, y), pr = person(n), tot = pr.y[y] || 0, cur = y === S.Y && S.T.slice(5) < '12-31', out = [];
  const yr = y === S.Y ? '올해' : y + '년에', live = y >= seasonYear();   // 지난 해를 다시 볼 때는 지금 이야기를 섞지 않는다
  if (!tot) return [S_('', `${y}년에는 기록이 없어요`, `${n}님의 다른 해를 골라 보세요.`, '')];
  const mo = Array.from({ length: 12 }, (_, i) => pr.ym[y + '-' + p2(i + 1)] || 0), mx = Math.max(...mo), bm = mo.indexOf(mx), cm = cur ? +S.YM.slice(5) : 12, mn = Math.min(...mo.slice(0, cm)), lm = mo.indexOf(mn);
  const last = S.years.includes(y - 1) ? pr.y[y - 1] || 0 : null, st = streak(n, y + '-01-01', y + '-12-31'), sp = Object.entries(pr.spy[y]).sort((a, b) => b[1] - a[1]), wd = pr.dowy[y], wt = wd.indexOf(Math.max(...wd)), tg = together(n, y), aw = giveAwards(y)[n], first = pr.dates.find(d => yOf(d) === y);
  out.push(S_(`${y}년 1월 1일 출발`, `${n}의 한 해`, cur ? `${mdText(S.T)}까지의 기록이에요. 오른쪽을 눌러 내려가 보세요.` : '오른쪽을 눌러 내려가 보세요.', `<div class="wface">${cap(n, 190, true)}</div>`));
  out.push(S_(`${yr} 운동한 날`, `<b class="num">${tot}</b>일`, `${(((cur ? dayOfYear(S.T) : yearDays(y)) / tot)).toFixed(1)}일에 한 번꼴이에요.${last ? ` ${y - 1}년보다 ${tot === last ? '딱 그만큼이에요' : `${Math.abs(tot - last)}일 ${tot > last ? '많아요' : '적어요'}`}.` : ''} 첫 운동은 ${mdText(first)}, ${DB.days[first][n].join(', ')}이었어요.`, mapMini(y, d => didOn(n, d))));
  if (p.target) out.push(p.done >= p.target ? S_(`목표 ${p.target}일`, `${mdText(p.finish)}에<br>끝냈어요`, p.extra ? `남들이 마감에 쫓길 때 ${p.extra}일을 더 했어요.` : '딱 맞게 들어왔어요.', wrapLane(n, 1)) : S_(`목표 ${p.target}일`, `<b class="num">${Math.round(p.rate * 100)}%</b>까지 왔어요`, cur && p.rest >= 0 ? `아직 끝나지 않았어요. ${p.need}일만 더 하면 완주예요.` : `벽까지 ${p.need}일이 남았어요.${live ? ' 내년에는 더 멀리 가 봐요.' : ''}`, wrapLane(n, p.rate)));
  out.push(S_('가장 뜨거웠던 달', `${bm + 1}월, <b class="num">${mx}</b>일`, mn === mx ? '한 해 내내 한결같았어요.' : mn === 0 ? `${lm + 1}월에는 한 번도 안 했어요. 그런 달도 있는 거죠.` : `가장 조용했던 달은 ${lm + 1}월, ${mn}일이었어요.`, bars12(mo, bm)));
  out.push(S_('가장 많이 한 운동', `${emo(sp[0][0])} ${esc(sp[0][0])}`, `${sp[0][1]}번 했어요. ${sp.length > 1 ? `모두 ${sp.length}가지 종목을 했고, 그다음은 ${sp.slice(1, 3).map(x => `${x[0]} ${x[1]}번`).join(', ')}이에요.` : '한 종목만 팠어요.'}`, `<ul class="ws">${sp.slice(0, 5).map(([k, v]) => `<li><span>${emo(k)}</span><i style="width:${pct(v, sp[0][1])}"></i><b class="num">${v}</b></li>`).join('')}</ul>`));
  if (st.best > 1) out.push(S_('쉬지 않고 이어 간 날', `<b class="num">${st.best}</b>일 연속`, `${mdText(st.bestFrom)}부터 ${mdText(st.bestTo)}까지예요.${st.best >= 7 ? ' 일주일이 넘도록 하루도 안 빠졌어요.' : ''}`, `<div class="wdots">${Array.from({ length: Math.min(st.best, 21) }, () => '<i></i>').join('')}</div>`));
  out.push(S_('나의 요일', `${DOW[wt]}요일의 사람`, `${DOW[wt]}요일에 ${wd[wt]}일을 했어요. 주말은 토요일과 일요일을 더해 ${wd[0] + wd[6]}일이에요.`, `<div class="wb w7">${[1, 2, 3, 4, 5, 6, 0].map(i => `<div class="${i === wt ? 'hi' : ''}"><b class="num">${wd[i]}</b><i style="height:${pct(wd[i], Math.max(...wd))}"></i><em>${DOW[i]}</em></div>`).join('')}</div>`));
  if (tg[0] && tg[0].same) out.push(S_(`${yr} 가장 잘 맞은 짝`, `${esc(tg[0].name)}`, `같은 날 같은 종목을 ${tg[0].same}일, 같은 날 운동한 건 ${tg[0].days}일이에요.`, `<div class="wface two">${cap(n, 128, true)}${cap(tg[0].name, 128, true)}</div>`));
  if (aw) out.push(S_(`${n}에게 드리는 상`, esc(aw.title), `${esc(aw.say)}.${aw.note ? ' ' + esc(aw.note) + '이에요.' : ''}`, medal(aw.rank)));
  const till = pr.dates.filter(d => yOf(d) <= y).length, lv = levelOf(till);
  out.push(S_('', '수고했어요', `${S.years[0]}년부터 ${live ? `${comma(till)}일째예요. ${lv.next ? `${lv.next}까지 ${lv.need}일 남았어요.` : ''}` : `${y}년까지 모두 ${comma(till)}일을 했어요.`}`, `<div class="wbtn"><button class="btn" onclick="openStory('${esc(n)}',${y})">한 장으로 저장</button>${live ? `<button class="btn ghost" onclick="openGoal(${y + 1})">${y + 1}년 목표 정하기</button>` : ''}<button class="btn ghost" onclick="openWrap(${y},'group')">시상식 보기</button></div>`));
  return out;
}
const wrapLane = (n, r) => `<div class="wl"><i class="rope y"></i><span class="sw" style="--x:${clamp(r, 0, 1).toFixed(3)};--c:${capColor(n)}">${swimmer(true)}</span><i class="rope y b"></i></div>`;
const medal = r => `<div class="wmd r${r}"><svg viewBox="0 0 120 150" width="150" height="188" aria-hidden="true"><path d="M34 0h22l14 62H50z" fill="#D92A20"/><path d="M86 0H64L50 62h20z" fill="#2B62D9"/><circle cx="60" cy="98" r="44" fill="var(--md)"/><circle cx="60" cy="98" r="35" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="2.5"/><path d="M36 92c6 0 6 5 12 5s6-5 12-5 6 5 12 5 6-5 12-5M36 106c6 0 6 5 12 5s6-5 12-5 6 5 12 5 6-5 12-5" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/></svg></div>`;

function wrapGroup(y) {
  const S = stat(), cur = y === S.Y && S.T.slice(5) < '12-31', tot = groupYear(y), out = [], A = giveAwards(y), G = grandAwards(y), L = Object.keys(A);
  const mo = Array.from({ length: 12 }, (_, i) => groupMonth(y + '-' + p2(i + 1))), bm = mo.indexOf(Math.max(...mo)), act = S.dates.filter(d => yOf(d) === y), mxd = Math.max(...act.map(d => whoOn(d).length)), big = act.filter(d => whoOn(d).length === mxd), rl = longestRelay(y), sp = sportCount(null, y);
  out.push(S_(cur ? `${mdText(S.T)}까지의 기록` : '한 해 동안 수고하셨어요', `${y}년<br>오운완 시상식`, '큰 상 셋, 그리고 모두가 하나씩 받는 상이 있어요.', `<div class="wcrowd">${DB.members.filter(n => person(n).y[y]).map(n => cap(n, 62, true)).join('')}</div>`));
  out.push(S_('다 같이 운동한 날', `<b class="num">${comma(tot)}</b>일`, `하루 평균 ${(tot / (cur ? dayOfYear(S.T) : yearDays(y))).toFixed(1)}명.${S.years.includes(y - 1) ? ` ${y - 1}년보다 ${comma(Math.abs(tot - groupYear(y - 1)))}일 ${tot >= groupYear(y - 1) ? '많아요' : '적어요'}.` : ''} 가장 뜨거웠던 달은 ${bm + 1}월이에요.`, bars12(mo, bm)));
  out.push(S_('가장 붐빈 날', `${mdText(big[big.length - 1])}, <b class="num">${mxd}</b>명`, `${big.length > 1 ? `그런 날이 ${big.length}번 있었어요. ` : ''}${mdText(rl.from)}부터 ${rl.n}일 동안은 하루도 빠짐없이 누군가는 운동했어요.`, `<div class="wcrowd">${whoOn(big[big.length - 1]).map(n => cap(n, 62, true)).join('')}</div>`));
  out.push(S_('가장 많이 한 운동', `${emo(sp[0][0])} ${sp[0][0]}`, `${sp[0][1]}번. 모두 ${sp.length}가지 종목이 나왔어요.`, `<ul class="ws">${sp.slice(0, 5).map(([k, v]) => `<li><span>${emo(k)}</span><i style="width:${pct(v, sp[0][1])}"></i><b class="num">${v}</b></li>`).join('')}</ul>`));
  for (let i = 0; i < L.length; i += 3) out.push(S_(`모두가 하나씩, ${Math.ceil(L.length / 3)}장 중 ${i / 3 + 1}장`, '나만의 상', '', `<ul class="wa">${L.slice(i, i + 3).map(n => `<li>${cap(n, 74, true)}<div><b>${esc(n)}</b><strong>${esc(A[n].title)}</strong><small>${esc(A[n].say)}${A[n].note ? `. ${esc(A[n].note)}` : ''}</small></div></li>`).join('')}</ul>`));
  G.forEach((g, i) => out.push(S_(g.title, g.who.map(esc).join(', '), `${g.big}. ${esc(g.say)}.`, i === G.length - 1 ? `<div class="wgold">${medal(1)}<div>${g.who.map(n => cap(n, 120, true)).join('')}</div></div>` : `<div class="wface two">${g.who.slice(0, 3).map(n => cap(n, g.who.length > 1 ? 128 : 180, true)).join('')}</div>`)));
  const live = y >= seasonYear();
  out.push(S_('', live ? '내년에도 같이 해요' : `${y}년은<br>여기까지예요`, live ? `${y + 1}년에는 새 레인에서 출발해요.` : `다음 해에는 다 같이 ${comma(groupYear(y + 1))}일을 했어요.`, `<div class="wbtn"><button class="btn" onclick="openAwardShot(${y})">시상 결과 한 장으로 저장</button>${live ? `<button class="btn ghost" onclick="openGoal(${y + 1})">${y + 1}년 목표 정하기</button>` : ''}${me() ? `<button class="btn ghost" onclick="openWrap(${y},'${esc(me())}')">내 결산 보기</button>` : ''}</div>`));
  return out;
}

function openWrap(y, who) {
  WR.y = +y; WR.who = who; WR.i = 0; WR.list = who === 'group' ? wrapGroup(+y) : wrapMine(+y, who);
  const w = $('wrap'), was = !w.hidden; w.hidden = false; document.body.classList.add('locked');
  if (!was) pushNav({ wrap: 1 });
  drawWrap(); w.tabIndex = -1; w.focus({ preventScroll: true });
}
function drawWrap() {
  const w = $('wrap'), N = WR.list.length, i = WR.i, s = WR.list[i], t = N > 1 ? i / (N - 1) : 0, bg = depthColor(t), bg2 = depthColor(Math.min(1, t + 0.16)), dark = t > 0.36;
  w.className = dark ? 'dk' : ''; w.style.background = `linear-gradient(${bg},${bg2})`;
  w.innerHTML = `<div class="wrp"></div><div class="wtop"><div class="wbar" style="--n:${N}">${WR.list.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><span class="wdep num">${(0.9 + t * 4.1).toFixed(1)}m</span><button onclick="closeWrap()" aria-label="닫기">${icon('close', 24)}</button></div>
    <button class="wgo l" onclick="wrapStep(-1)" aria-label="앞 장" ${i ? '' : 'disabled'}></button><button class="wgo r" onclick="wrapStep(1)" aria-label="다음 장" ${i < N - 1 ? '' : 'disabled'}></button>
    <div class="wsl" aria-live="polite">${s.k ? `<p class="wk0">${s.k}</p>` : ''}<h2>${s.h}</h2>${s.s ? `<p class="ws0">${s.s}</p>` : ''}<div class="wv">${s.v}</div></div>`;
}
function wrapStep(d) { const k = WR.i + d; if (k < 0 || k >= WR.list.length) return; WR.i = k; drawWrap(); }
function hideWrap() { const w = $('wrap'); if (w.hidden) return; w.hidden = true; w.innerHTML = ''; if ($('sheet').hidden) document.body.classList.remove('locked'); }
function closeWrap() { if ($('wrap').hidden) return; hideWrap(); if (history.state && history.state.wrap) history.back(); }
{ let x0 = null; $('wrap').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); $('wrap').addEventListener('touchend', e => { if (x0 == null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 60) wrapStep(d < 0 ? 1 : -1); }, { passive: true }); }
