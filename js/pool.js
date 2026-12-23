/* ===== js/pool.js =====
   이 앱의 얼굴. 한 해를 수영장 한 번 건너기로 보고, 사람마다 레인을 하나씩 준다.
   왼쪽 벽이 1월 1일(0%), 오른쪽 벽이 목표(100%)다. 붉은 선은 중계 화면의 세계기록 선처럼
   오늘까지 와 있어야 할 자리를 따라 움직인다.
   레인은 실제 대회처럼 배정한다. 앞선 사람이 가운데, 뒤로 갈수록 바깥이다. */

/* 순위 순서로 받은 사람을 레인 순서로 바꾼다. 12명이면 7,6,8,5,9,4 ... 차례로 채운다 */
function seedLanes(list) {
  const N = list.length, out = new Array(N), mid = Math.floor(N / 2);
  list.forEach((x, i) => { const k = Math.ceil(i / 2) * (i % 2 ? -1 : 1); out[clamp(mid + k, 0, N - 1)] = x; });
  // 짝수일 때 한쪽 끝이 비는 일이 없게 빈자리를 메운다
  const rest = list.filter(x => !out.includes(x));
  for (let i = 0; i < N; i++) if (!out[i]) out[i] = rest.shift();
  return out;
}

const swimmer = done => `<svg viewBox="0 0 46 20" width="46" height="20" aria-hidden="true">
  ${done ? '<g class="kick"><circle cx="3.6" cy="7.2" r="1.7"/><circle cx="6.4" cy="12.6" r="1.4"/><circle cx="1.6" cy="11.4" r="1.1"/><circle cx="7.6" cy="9.2" r="1"/></g>' : ''}
  <g class="body"><path d="M9 8.4 21 8.8M9 11.8l12-.4"/><ellipse cx="24" cy="10" rx="6.6" ry="4.5"/>
  <path class="arm a1" d="M27 6.8 43 8.6"/><path class="arm a2" d="M27 13.2 ${done ? '18 17.6' : '43 11.4'}"/></g>
  <circle class="hr" cx="32.6" cy="10" r="7.2"/><circle class="hd" cx="32.6" cy="10" r="5.3"/></svg>`;

let POOL_RAN = false;                                   // 입장하는 움직임은 앱을 켤 때 한 번만
function poolHtml(y) {
  const S = stat(), list = rankYear(y), lanes = seedLanes(list), cur = y === S.Y, mine = me();
  const exp = cur ? dayOfYear(S.T) / yearDays(y) : 1;
  const x = v => clamp(v, 0, 1).toFixed(4);
  const row = r => {
    const p = r.p, done = cur && didOn(r.name, S.T), over = p.target && p.done >= p.target;
    const say = p.target ? `${r.name}, 목표 ${p.target}일 중 ${p.done}일${cur ? (done ? ', 오늘 운동했음' : ', 오늘은 아직') : ''}` : `${r.name}, 목표 없음, ${p.done}일`;
    return `<button class="ln${r.name === mine ? ' mine' : ''}${done ? ' did' : ''}" onclick="go('me','${esc(r.name)}')" aria-label="${esc(say)}">
      <span class="ln-n">${esc(r.name)}</span>
      <span class="ln-w">${over ? '' : `<span class="sw" style="--x:${x(p.rate)};--c:${capColor(r.name)}">${swimmer(done)}</span>`}</span>
      <span class="ln-b">${over ? `${cap(r.name, 20, done)}<b class="num">+${p.extra}</b>` : `<i class="num">${p.target ? p.target - p.done : p.done}</i>`}</span>
    </button>`;
  };
  const marks = [3, 6, 9].map(m => `<i style="--x:${(dn(`${y}-${p2(m + 1)}-01`) - dn(`${y}-01-01`)) / yearDays(y)}">${m}월</i>`).join('');
  return `<div class="pool${POOL_RAN || REDUCED ? '' : ' start'}" id="pool">
    <div class="pool-cap"><span class="pc-now" style="--x:${x(exp)}">${cur ? `오늘 <b class="num">${exp < 1 ? Math.min(99, Math.round(exp * 100)) : 100}%</b>` : ''}</span><span class="pc-goal">남은 날</span></div>
    <div class="pool-in">
      <div class="water" aria-hidden="true"><div class="ripple"></div>${lanes.slice(1).map((_, i) => {
        const edge = Math.min(i, lanes.length - 2 - i), c = edge < 2 ? 'g' : edge < 4 ? 'b' : 'y';
        return `<i class="rope ${c}" style="--i:${i + 1}"></i>`;
      }).join('')}${cur ? `<i class="pline" style="--x:${x(exp)}"></i>` : ''}</div>
      ${lanes.map(row).join('')}
    </div>
    <div class="pool-ft">${marks}</div>
  </div>`;
}
function poolGo() {
  const p = $('pool'); if (!p || !p.classList.contains('start')) return;
  POOL_RAN = true;
  requestAnimationFrame(() => requestAnimationFrame(() => p.classList.remove('start')));
}
