/* ===== js/cheer.js =====
   축하. 목표를 끝낸 날, 등급이 오른 날, 모두가 운동한 날에 물방울이 올라온다.
   같은 일로 두 번 축하하지 않도록 이 기기에 적어 둔다. 움직임을 줄인 기기에서는 말만 띄운다. */
function bubbles() {
  if (REDUCED) return;
  const b = document.createElement('div'); b.className = 'cheer'; b.setAttribute('aria-hidden', 'true');
  b.innerHTML = Array.from({ length: 34 }, (_, i) => { const s = 12 + (i * 37 % 30); return `<i style="left:${(i * 61 + 7) % 100}%;width:${s}px;height:${s}px;--c:${CAPS[i % 11]};animation-delay:${(i * 53 % 90) / 100}s;animation-duration:${1.9 + (i * 29 % 12) / 10}s"></i>`; }).join('');
  document.body.appendChild(b); setTimeout(() => b.remove(), 4400);
}
function cheer() {
  if (!DB.members.length) return;
  const S = stat(), n = me(), seen = store.get('cheer', {}), was = JSON.stringify(seen);
  let msg = '';
  if (n) {
    const p = pace(n, S.Y), lv = levelOf(totalOf(n)), g = `goal:${n}:${S.Y}`, k = `level:${n}`;
    if (hasOwnTarget(n, S.Y) && p.done >= p.target && !seen[g]) { seen[g] = 1; msg = `올해 목표 ${p.target}일을 끝냈어요!`; }
    // 올라갔고, 그 문턱을 넘은 날이 요즘일 때만
    if (seen[k] && LEVELS.findIndex(x => x[1] === seen[k]) < lv.lv - 1 && recent(person(n).dates[lv.from - 1], 14) && !msg) msg = `${josa(lv.name, '이/가')} 됐어요!`;
    seen[k] = lv.name;
  }
  const a = 'all:' + S.T;
  if (!msg && DB.members.every(m => didOn(m, S.T)) && !seen[a]) { seen[a] = 1; msg = `오늘 ${DB.members.length}명이 모두 운동했어요!`; }
  if (JSON.stringify(seen) !== was) store.set('cheer', seen);
  if (msg) { bubbles(); toast(msg, 4200); }
}
