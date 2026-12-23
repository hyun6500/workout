/* ===== js/story.js =====
   보관하고 자랑할 이미지. 1080 x 1920 한 장에 그린다. 외부 라이브러리 없이 canvas 만 쓴다.
   drawMine  : 한 사람의 한 해
   drawAwards: 그 해 시상식 전원 */
const CV = { W: 1080, H: 1920, ink: '#07222D', ink2: '#38555F', tile: '#F4F9FA', grid: '#DCE8EC', water: null };
const KR = (w, s) => `${w} ${s}px "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
const NU = (w, s) => `${w} ${s}px OWNum, "Pretendard Variable", Pretendard, sans-serif`;

async function readyArt(text) {
  const img = CV.water || new Promise(ok => { const i = new Image(); i.onload = () => { CV.water = i; ok(i); }; i.onerror = () => ok(null); i.src = 'img/water.webp'; });
  const F = document.fonts, jobs = [img];
  if (F && F.load) [[KR(850, 60), text], [KR(700, 40), text], [KR(500, 40), text], [NU(800, 60), '0123456789%+-.']].forEach(([f, t]) => jobs.push(F.load(f, t).catch(() => {})));
  // 글꼴이 늦으면 기다리다 그만두고 기본 글꼴로 그린다
  await Promise.race([Promise.all(jobs), new Promise(ok => setTimeout(ok, 4000))]);
}
const rr = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
function txt(c, s, x, y, font, color, align, max) {
  c.font = font; c.fillStyle = color; c.textAlign = align || 'left'; c.textBaseline = 'alphabetic';
  if (max) { let z = parseFloat(font.match(/([\d.]+)px/)[1]); while (z > 18 && c.measureText(s).width > max) { z -= 2; c.font = font.replace(/[\d.]+px/, z + 'px'); } }
  c.fillText(s, x, y); return c.measureText(s).width;
}
function paintTiles(c, y0, y1) {
  c.fillStyle = CV.tile; c.fillRect(0, y0, CV.W, y1 - y0); c.fillStyle = CV.grid;
  for (let x = 0; x <= CV.W; x += 60) c.fillRect(x, y0, 2, y1 - y0);
  for (let y = y0; y <= y1; y += 60) c.fillRect(0, y, CV.W, 2);
}
function paintWater(c, y0, y1, a, b) {
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a || '#8FDDEE'); g.addColorStop(1, b || '#3FB3D3'); c.fillStyle = g; c.fillRect(0, y0, CV.W, y1 - y0);
  if (CV.water && CV.water.width) { c.save(); c.beginPath(); c.rect(0, y0, CV.W, y1 - y0); c.clip(); c.globalAlpha = 0.6; for (let x = -60; x < CV.W; x += 620) for (let y = y0 - 40; y < y1; y += 470) c.drawImage(CV.water, x, y, 620, 470); c.restore(); }
}
function rope(c, y, col) { for (let x = 0; x < CV.W; x += 26) { c.fillStyle = x < 110 || x > CV.W - 130 ? '#D92A20' : col; rr(c, x, y - 7, 21, 14, 5); c.fill(); } }
/* 수모 얼굴. ui.js 의 cap() 과 같은 그림이다 */
function face(c, n, x, y, size, happy) {
  const P = d => new Path2D(d), k = size / 32; c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = 'round';
  c.fillStyle = '#F6D3AF'; c.beginPath(); c.arc(16, 17, 12.6, 0, 7); c.fill();
  c.fillStyle = capColor(n); const p = P('M3.4 16.9C3.4 9.3 9 3.6 16 3.6s12.6 5.7 12.6 13.3C24.8 15 20.5 14 16 14s-8.8 1-12.6 2.9z'); c.fill(p); c.strokeStyle = 'rgba(7,34,45,.3)'; c.lineWidth = 0.6; c.stroke(p);
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; c.stroke(P('M9 8.9c1.7-1.7 3.7-2.6 6-2.8'));
  c.strokeStyle = '#12303C'; c.lineWidth = 1.3; c.stroke(P('M3.6 17.7l4.3.4M28.4 17.7l-4.3.4M14.6 18.6h2.8')); c.fillStyle = '#12303C';
  [11.2, 20.8].forEach(cx => { c.beginPath(); c.ellipse(cx, 18.7, 3.5, 2.7, 0, 0, 7); c.fill(); });
  c.strokeStyle = '#8FE3F5'; c.lineWidth = 1; c.stroke(P('M9.6 17.7l1.5-.6M19.2 17.7l1.5-.6'));
  c.strokeStyle = '#12303C'; c.lineWidth = 1.4; c.stroke(P(happy === false ? 'M13.7 25h4.6' : 'M12.7 24.3c1.9 2 4.7 2 6.6 0')); c.restore();
}
function newCanvas() { const cv = document.createElement('canvas'); cv.width = CV.W; cv.height = CV.H; return [cv, cv.getContext('2d')]; }

/* ---------- 한 사람의 한 해 ---------- */
async function drawMine(n, y) {
  const S = stat(), p = pace(n, y), pr = person(n), tot = pr.y[y] || 0, lv = levelOf(totalOf(n)), st = streak(n, y + '-01-01', y + '-12-31'), aw = tot ? giveAwards(y)[n] : null;
  const sp = Object.entries(pr.spy[y] || {}).sort((a, b) => b[1] - a[1]).slice(0, 5), mo = Array.from({ length: 12 }, (_, i) => pr.ym[y + '-' + p2(i + 1)] || 0), bm = mo.indexOf(Math.max(...mo)), tg = together(n, y)[0];
  const cur = y === S.Y, sub = p.target ? (p.done >= p.target ? `목표 ${p.target}일 완주, ${p.extra}일 더` : `목표 ${p.target}일의 ${Math.round(p.rate * 100)}%`) : `${(yearDays(y) / Math.max(1, tot)).toFixed(1)}일에 한 번`;
  await readyArt([n, sub, aw ? aw.title + aw.say : '', sp.map(x => x[0]).join(''), lv.name, tg ? tg.name : '', '오운완년월일최장연속최고의달운동짝한해지도받은상부터까지함께목표완주더상반기하'].join(''));
  const [cv, c] = newCanvas(); paintTiles(c, 0, CV.H); paintWater(c, 0, 790);
  txt(c, '오운완', 72, 118, KR(850, 50), CV.ink); [['#D92A20', 0], ['#F6C324', 1], ['#2B62D9', 2], ['#1D9A63', 3]].forEach(([k, i]) => { c.fillStyle = k; c.fillRect(236 + i * 20, 94, 18, 12); });
  txt(c, `${y}년${cur && S.T.slice(5) < '12-31' ? ` ${mdShort(S.T)}까지` : ''}`, CV.W - 72, 118, KR(700, 42), CV.ink, 'right');
  face(c, n, 60, 168, 236); txt(c, n, 322, 292, KR(850, 104), CV.ink); txt(c, `${lv.name}, ${S.years[0]}년부터 ${comma(totalOf(n))}일`, 326, 354, KR(600, 36), CV.ink);
  const w = txt(c, String(tot), 68, 566, NU(850, 210), CV.ink); txt(c, '일', 80 + w, 566, KR(850, 70), CV.ink); txt(c, sub, CV.W - 72, 566, KR(700, 44), CV.ink, 'right', 560);
  // 레인
  rope(c, 610, '#F6C324'); rope(c, 774, '#F6C324'); c.fillStyle = 'rgba(5,58,78,.28)'; c.fillRect(110, 682, 800, 20); c.fillRect(890, 662, 20, 60);
  const X = 150 + clamp(p.target ? p.rate : tot / yearDays(y), 0, 1) * 830; c.fillStyle = 'rgba(4,62,84,.55)'; c.beginPath(); c.ellipse(X - 92, 692, 48, 31, 0, 0, 7); c.fill(); c.lineWidth = 19; c.lineCap = 'round'; c.strokeStyle = 'rgba(4,62,84,.55)'; c.beginPath(); c.moveTo(X - 196, 682); c.lineTo(X - 116, 684); c.moveTo(X - 196, 703); c.lineTo(X - 116, 700); c.moveTo(X - 66, 671); c.lineTo(X + 32, 682); c.moveTo(X - 66, 713); c.lineTo(X - 122, 742); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(X - 34, 692, 43, 0, 7); c.fill(); c.fillStyle = capColor(n); c.beginPath(); c.arc(X - 34, 692, 34, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.95)'; [[-224, 672, 10], [-240, 700, 8], [-212, 714, 7]].forEach(([a, b, r]) => { c.beginPath(); c.arc(X + a, b, r, 0, 7); c.fill(); });
  c.fillStyle = '#9FBAC4'; c.fillRect(0, 786, CV.W, 10);
  // 한 해 지도
  let ty = 862; const half = (a, b, name) => {
    const from = `${y}-${a}`, lead = (dowOf(from) + 6) % 7, N = dn(`${y}-${b}`) - dn(from) + 1, z = 34;
    txt(c, name, 72, ty, KR(700, 30), CV.ink2); ty += 18;
    for (let i = 0; i < N; i++) { const d = addDays(from, i), q = lead + i; rr(c, 72 + Math.floor(q / 7) * z, ty + (q % 7) * z, 30, 30, 6); c.fillStyle = d > S.T ? '#fff' : didOn(n, d) ? capColor(n) === '#F4F7F8' ? '#1E8DB2' : capColor(n) : '#DCE7EB'; c.fill(); }
    ty += 7 * z + 42;
  };
  half('01-01', '06-30', '상반기'); half('07-01', '12-31', '하반기');
  // 숫자 셋
  ty = 1504; [['최장 연속', st.best + '일'], [`최고의 달`, `${bm + 1}월 ${mo[bm]}일`], ['운동 짝', tg && tg.same ? tg.name : '아직']].forEach(([a, b], i) => { const x = 72 + i * 322; if (i) { c.fillStyle = '#9FBAC4'; c.fillRect(x - 26, ty - 36, 2, 104); } txt(c, a, x, ty, KR(600, 32), CV.ink2); txt(c, b, x, ty + 60, KR(850, 54), CV.ink, 'left', 280); });
  // 종목
  let sx = 72; for (const [k, v] of sp) { const t = `${k} ${v}`; c.font = KR(700, 36); const tw = c.measureText(t).width + 66; if (sx + tw > CV.W - 60) break; txt(c, emo(k), sx, 1690, KR(500, 44), CV.ink); txt(c, t, sx + 64, 1688, KR(700, 36), CV.ink); sx += tw + 34; }
  // 받은 상
  if (aw) { c.fillStyle = CV.ink; rr(c, 60, 1738, 960, 118, 24); c.fill(); txt(c, aw.title, 98, 1812, KR(850, 44), '#fff', 'left', 470); txt(c, aw.say.replace(/^\S+\s(?=\S+ \d+번)/, ''), 982, 1810, KR(600, 32), '#BFE9F4', 'right', 400); }
  return cv;
}

/* ---------- 시상식 전원 ---------- */
async function drawAwards(y) {
  const S = stat(), A = giveAwards(y), G = grandAwards(y).reverse(), L = DB.members.filter(n => A[n]);
  await readyArt(['오운완시상식년까지다같이일', L.map(n => n + A[n].title + A[n].say).join(''), G.map(g => g.title + g.who.join('') + g.say).join('')].join(''));
  const [cv, c] = newCanvas(); paintTiles(c, 0, CV.H); paintWater(c, 0, 640);
  txt(c, `${y} 오운완 시상식`, 72, 140, KR(850, 76), CV.ink); txt(c, `다 같이 ${comma(groupYear(y))}일${y === S.Y && S.T.slice(5) < '12-31' ? `, ${mdShort(S.T)}까지` : ''}`, 74, 200, KR(600, 38), CV.ink);
  G.forEach((g, i) => { const Y = 262 + i * 118; c.fillStyle = 'rgba(255,255,255,.86)'; rr(c, 60, Y, 960, 104, 20); c.fill(); g.who.slice(0, 2).forEach((n, k) => face(c, n, 78 + k * 58, Y + 12, 80)); const x = 78 + Math.min(2, g.who.length) * 58 + 40; txt(c, g.title, x, Y + 44, KR(600, 30), CV.ink2); txt(c, g.who.join(', '), x, Y + 86, KR(850, 42), CV.ink, 'left', 420); txt(c, g.big, 992, Y + 74, KR(850, 62), CV.ink, 'right'); });
  c.fillStyle = '#9FBAC4'; c.fillRect(0, 636, CV.W, 10);
  const h = Math.min(101, 1220 / L.length);
  L.forEach((n, i) => { const Y = 672 + i * h; if (i) { c.fillStyle = '#C6D8DE'; c.fillRect(72, Y - 2, 936, 2); } face(c, n, 66, Y + (h - 76) / 2, 76); txt(c, n, 158, Y + h / 2 + 15, KR(850, 40), CV.ink); txt(c, A[n].title, 256, Y + h / 2 - 3, KR(800, 38), CV.ink, 'left', 740); txt(c, A[n].say, 256, Y + h / 2 + 34, KR(500, 29), CV.ink2, 'left', 740); });
  return cv;
}

/* ---------- 보여 주고 저장하기 ---------- */
let SHOT = null;                                        // { blob, name }
async function openShot(title, make, name) {
  openSheet(`<h2>${esc(title)}</h2><div id="shot" class="shot"><p class="empty">그리고 있어요</p></div>`);
  try {
    const cv = await make(), url = cv.toDataURL('image/jpeg', 0.93);
    SHOT = { name, blob: await (await fetch(url)).blob() };
    if (!$('shot')) return;
    const f = typeof File === 'function' ? new File([SHOT.blob], name, { type: 'image/jpeg' }) : null, can = f && navigator.canShare && navigator.canShare({ files: [f] });
    $('shot').innerHTML = `<img src="${url}" alt="${esc(title)}"><p class="fine">${IN_KAKAO ? '카톡 안에서는 이미지를 길게 눌러 저장하세요.' : ''}</p><div class="btns">${can ? `<button class="btn" onclick="shareShot()">${icon('share', 19)}보내기</button>` : ''}<button class="btn${can ? ' ghost' : ''}" onclick="saveShot()">${icon('image', 19)}저장</button></div>`;
  } catch (e) { if ($('shot')) $('shot').innerHTML = `<p class="empty">이미지를 만들지 못했어요. 화면을 캡처해 주세요.</p>`; }
}
function saveShot() { if (!SHOT) return; const u = URL.createObjectURL(SHOT.blob), a = document.createElement('a'); a.href = u; a.download = SHOT.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
async function shareShot() { if (!SHOT) return; try { await navigator.share({ files: [new File([SHOT.blob], SHOT.name, { type: 'image/jpeg' })] }); } catch (e) { if (e && e.name !== 'AbortError') saveShot(); } }
const openStory = (n, y) => openShot(`${n}의 ${y}년`, () => drawMine(n, +y), `오운완 ${n} ${y}.jpg`);
const openAwardShot = y => openShot(`${y}년 시상식`, () => drawAwards(+y), `오운완 ${y} 시상식.jpg`);
