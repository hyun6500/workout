/* ===== js/chart.js =====
   그래프. 외부 라이브러리 없이 HTML 칸으로 그린다. 글자 크기가 화면 폭에 따라 줄지 않고,
   값은 되도록 글자로 바로 보이며, 자세한 것은 누르면 나온다. */
const pct = (v, m) => (m ? clamp(v / m * 100, 0, 100) : 0).toFixed(1) + '%';
const tipAttr = t => `data-tip="${esc(t)}" tabindex="0"`;

/* 열두 달. 진한 막대가 올해, 뒤의 옅은 막대가 지난해 */
function monthBars(y, now, prev, opt) {
  opt = opt || {};
  const S = stat(), max = Math.max(1, ...now, ...(prev || [])), unit = opt.unit || '일', cm = y === S.Y ? +S.YM.slice(5) : 12;
  const best = Math.max(...now);
  return `<div class="mb" role="img" aria-label="${esc(y + '년 달마다 ' + now.slice(0, cm).map((v, i) => i + 1 + '월 ' + v).join(', '))}">${now.map((v, i) => {
    const fu = i + 1 > cm;
    return `<div class="mb-c${fu ? ' fu' : ''}${v === best && v ? ' top' : ''}" ${tipAttr(`${i + 1}월 ${fu ? '' : v + unit}${prev ? `${fu ? '' : '\n'}${y - 1}년 ${prev[i]}${unit}` : ''}`)}><span class="mb-p">${prev ? `<i class="g" style="height:${pct(prev[i], max)}"></i>` : ''}${fu ? '' : `<i class="v" style="height:${pct(v, max)}"></i><b class="num" style="bottom:${pct(Math.max(v, 0), max)}">${v || ''}</b>`}</span><em>${i + 1}</em></div>`;
  }).join('')}</div>${prev ? `<p class="key"><span><i style="background:var(--h3)"></i>${y}년</span><span><i style="background:var(--h0);box-shadow:inset 0 0 0 1px var(--line2)"></i>${y - 1}년</span></p>` : ''}`;
}

/* 가로 막대 줄. rows = [{ l:왼쪽 말(HTML), n, r:오른쪽 말(HTML), c:색, tip }] */
function hbars(rows, opt) {
  opt = opt || {};
  const max = opt.max || Math.max(1, ...rows.map(r => r.n));
  return `<ul class="hb ${opt.cls || ''}${rows.some(r => r.r != null) ? '' : ' nor'}">${rows.map(r => `<li${r.tip ? ' ' + tipAttr(r.tip) : ''}><span class="hb-l">${r.l}</span><span class="hb-t"><i style="width:${pct(r.n, max)};background:${r.c || 'var(--h3)'}"></i></span><b class="num">${r.v == null ? r.n : r.v}</b>${r.r != null ? `<span class="hb-r">${r.r}</span>` : ''}</li>`).join('')}</ul>`;
}

/* 묶음별로 쌓은 달 막대. data[달][묶음] */
function stackBars(y, data) {
  const S = stat(), cm = y === S.Y ? +S.YM.slice(5) : 12, tot = data.map(sum), max = Math.max(1, ...tot);
  return `<div class="mb st">${data.map((g, i) => `<div class="mb-c${i + 1 > cm ? ' fu' : ''}" ${tipAttr(`${i + 1}월 ${tot[i]}번\n` + GROUPS.map((n, k) => g[k] ? `${n} ${g[k]}` : '').filter(Boolean).join('\n'))}><span class="mb-p"><span class="stk" style="height:${pct(tot[i], max)}">${g.map((v, k) => v ? `<i style="flex:${v};background:var(--g${k})"></i>` : '').join('')}</span></span><em>${i + 1}</em></div>`).join('')}</div>
    <p class="key">${GROUPS.map((n, k) => sum(data.map(g => g[k])) ? `<span><i style="background:var(--g${k})"></i>${n}</span>` : '').join('')}</p>`;
}

/* 한 해 지도. 한 칸이 하루, 세로가 요일이다. 좁은 화면에서는 상반기와 하반기를 위아래로 나눈다 */
function yearMap(y, level, tip) {
  const T = today(), half = (a, b, name) => {
    let h = '', from = `${y}-${a}`, to = `${y}-${b}`;
    const lead = (dowOf(from) + 6) % 7;
    for (let i = 0; i < lead; i++) h += '<i class="x"></i>';
    for (let k = dn(from); k <= dn(to); k++) {
      const d = ds(k);
      if (d > T) { h += '<i class="f"></i>'; continue; }
      const v = level(d);
      h += `<i class="l${v}${d === T ? ' t' : ''}" data-tip="${esc(tip(d))}"></i>`;
    }
    const weeks = Math.ceil((lead + dn(to) - dn(from) + 1) / 7);
    let ms = '';
    for (let m = +a.slice(0, 2); m <= +b.slice(0, 2); m++) ms += `<span style="grid-column:${Math.floor((lead + dn(`${y}-${p2(m)}-01`) - dn(from)) / 7) + 1}">${m}월</span>`;
    return `<div class="ym-h" style="--wk:${weeks}" aria-label="${name}"><div class="ym-m">${ms}</div><div class="ym-g">${h}</div></div>`;
  };
  return `<div class="ym">${half('01-01', '06-30', '상반기')}${half('07-01', '12-31', '하반기')}</div>`;
}

/* 요일 막대. 월요일부터 */
function dowBars(arr, unit) {
  const a = [1, 2, 3, 4, 5, 6, 0], max = Math.max(1, ...arr), top = Math.max(...arr);
  return `<div class="mb dw">${a.map(i => `<div class="mb-c${arr[i] === top && top ? ' top' : ''}"><span class="mb-p"><i class="v" style="height:${pct(arr[i], max)}"></i><b class="num" style="bottom:${pct(arr[i], max)}">${arr[i]}</b></span><em>${DOW[i]}</em></div>`).join('')}</div>`;
}

/* 여러 해를 이어 놓은 띠. 해가 바뀌는 곳에 빈 칸을 둔다 */
function longStrip(vals, tip, total) {
  const max = Math.max(1, ...Object.values(vals)), yms = Object.keys(vals).sort(), ys = [...new Set(yms.map(m => m.slice(0, 4)))];
  return `<div class="ls">${ys.map(y => `<div class="ls-y" style="flex:${yms.filter(m => m.startsWith(y)).length}"><div class="ls-b">${yms.filter(m => m.startsWith(y)).map(m => `<i class="${vals[m] === max ? 'top' : ''}" style="height:${pct(vals[m], max)}" data-tip="${esc(tip(m, vals[m]))}"></i>`).join('')}</div><em>${y}</em>${total ? `<b class="num">${total(y)}</b>` : ''}</div>`).join('')}</div>`;
}

/* 작은 꺾은선 하나. pts = [{ d:날짜, v }]. 축은 0 에서 시작하지 않으므로 양 끝 값을 늘 글자로 적는다 */
function spark(pts, opt) {
  opt = opt || {};
  const f = v => v.toFixed(opt.dec == null ? 1 : opt.dec), n = pts.length;
  const lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v)), sp = (hi - lo) || 1;
  const t0 = dn(pts[0].d), t1 = dn(pts[n - 1].d) || 1, W = 300, H = 64;
  const X = p => n === 1 ? W / 2 : (dn(p.d) - t0) / ((t1 - t0) || 1) * W, Y = p => H - 8 - (p.v - lo) / sp * (H - 16);
  return `<div class="sp"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map(p => X(p).toFixed(1) + ',' + Y(p).toFixed(1)).join(' ')}" fill="none" stroke="var(--h3)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>
    ${pts.map((p, i) => `<i class="${i === n - 1 ? 'last' : ''}" style="left:${(X(p) / W * 100).toFixed(1)}%;top:${(Y(p) / H * 100).toFixed(1)}%" data-tip="${esc(p.d.replace(/-/g, '.') + '\n' + f(p.v) + (opt.unit || ''))}"></i>`).join('')}</div>`;
}
