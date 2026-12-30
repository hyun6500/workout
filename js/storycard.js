/* =====================================================================
   storycard.js — 인스타 스토리 카드
   1080×1920 canvas 이미지 생성·다운로드 (개인 기록 탭 📸 버튼)
   ===================================================================== */
/* =================================================================
   개인 탭 — 인스타 스토리용 9:16 카드 이미지 생성 & 다운로드
   외부 라이브러리 없이 순수 canvas로 1080×1920 렌더링.
   멤버 색(HSL) 기반 그라데이션 배경.
   ================================================================= */
function memberHSL(name){
  const [h,s,l]=MEM_HSL[MEMBERS.indexOf(name)]||[210,62,56];
  return {h, s, l};
}
function roundRect(ctx,x,y,w,h,r){
  if(w<2*r)r=w/2; if(h<2*r)r=h/2;
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}

/* 흐름: 📸 버튼 → openStoryPreview(캔버스 생성 + 팝업 미리보기)
        → 팝업 안 ⬇️ 다운로드 버튼 → downloadStoryCard(파일 저장) */
let STORY_CV=null;   // 미리보기에서 생성한 캔버스 보관 (다운로드 시 재사용, 이중 렌더링 방지)

async function openStoryPreview(){
  if(!S.storyData) return;
  const btn=document.querySelector('.story-btn');
  if(btn){ btn.disabled=true; btn.innerHTML='<span style="font-size:15px">⏳</span> 이미지 만드는 중…'; }
  try{
    STORY_CV=renderStoryCanvas();
    const url=STORY_CV.toDataURL('image/png');
    const M=S.storyData.month;
    document.getElementById('storyModal').innerHTML=`
      <h3>📸 스토리 이미지 미리보기</h3>
      <div class="sub"><b>${S.storyData.name}</b>님의 ${S.storyData.year}년 기록 카드예요.
        달력은 ${M?`<b>${M.label}</b> 기준`:'이번 달 기준'}이고, 개인 탭의 🗓️ 운동 달력에서 달을 넘기면 그 달이 들어가요.</div>
      <div class="story-preview"><img src="${url}" alt="스토리 카드 미리보기"></div>
      <div class="ib-actions">
        <button class="lvl-close" onclick="closeStoryPreview()">닫기</button>
        <button class="ib-btn" onclick="downloadStoryCard()">⬇️ 이미지 다운로드</button>
      </div>`;
    document.getElementById('storyOverlay').classList.add('open');
    navPushModal('story');
  }catch(e){
    alert('이미지 생성 중 문제가 발생했어요: '+e.message);
  }finally{
    if(btn){ btn.disabled=false; btn.innerHTML='<span style="font-size:15px">📸</span> 스토리 이미지 저장'; }
  }
}
function storyRawClose(){
  document.getElementById('storyOverlay').classList.remove('open');
  STORY_CV=null;
}
function closeStoryPreview(){navCloseModal('story');}
registerModal('story',
  ()=>document.getElementById('storyOverlay').classList.contains('open'),
  storyRawClose);

/* 스토리 카드에 넣을 "그 달" 스냅샷.
   개인 탭 운동 달력이 보고 있는 달(profCalYM)을 그대로 따라간다. 기본값은 이번 달. */
function storyMonthData(name){
  const ym=(typeof profCalYM==='string'&&profCalYM)?profCalYM:nowYM;
  const [y,mo]=ym.split('-').map(Number);
  const map={};
  for(const e of S.raw){
    if(!e.date.startsWith(ym)||!e.data[name])continue;
    const d=Number(e.date.slice(8,10));
    const emos=[...new Set(e.data[name].map(normSport).filter(Boolean).map(sportEmoji))];
    map[d]=emos.length?emos:['💪'];
  }
  // 직전 달 비교 (DATA_START 이전이면 비교 자체를 생략)
  const pd=new Date(y,mo-2,1);
  const pym=`${pd.getFullYear()}-${String(pd.getMonth()+1).padStart(2,'0')}`;
  const hasPrev=pym>=DATA_START_YM;
  let prevCount=0;
  if(hasPrev)for(const e of S.raw){ if(e.date.startsWith(pym)&&e.data[name])prevCount++; }
  return {
    ym, label:`${mo}월`,
    first:new Date(y,mo-1,1).getDay(),
    days:new Date(y,mo,0).getDate(),
    map, count:Object.keys(map).length,
    hasPrev, prevCount,
    todayD:TODAY.startsWith(ym)?Number(TODAY.slice(8,10)):0,
  };
}

/* 1080×1920 캔버스 렌더링 (순수 그리기 — 다운로드와 분리) */
function renderStoryCanvas(){
  const D=S.storyData;
  D.month=storyMonthData(D.name);
  const {h}=memberHSL(D.name);
  const W=1080, H=1920;
  const cv=document.createElement('canvas');
  cv.width=W; cv.height=H;
  const c=cv.getContext('2d');

  const PAD=90;
  const accentSoft=`hsl(${h}, 70%, 72%)`;
  const white='#ffffff';
  const dim='rgba(255,255,255,0.62)';
  const dim2='rgba(255,255,255,0.40)';

  // ---- 배경: 멤버 색 기반 대각 그라데이션 ----
  const g=c.createLinearGradient(0,0,W,H);
  g.addColorStop(0, `hsl(${h}, 58%, 20%)`);
  g.addColorStop(0.5, `hsl(${(h+18)%360}, 52%, 12%)`);
  g.addColorStop(1, `hsl(${(h+340)%360}, 45%, 8%)`);
  c.fillStyle=g; c.fillRect(0,0,W,H);

  // 은은한 광원(상단 오른쪽)
  const glow=c.createRadialGradient(W*0.78,H*0.10,50, W*0.78,H*0.10,700);
  glow.addColorStop(0, `hsla(${h}, 80%, 62%, 0.26)`);
  glow.addColorStop(1, 'hsla(0,0%,0%,0)');
  c.fillStyle=glow; c.fillRect(0,0,W,H);

  // 하단 어둡게(가독성)
  const bottom=c.createLinearGradient(0,H*0.6,0,H);
  bottom.addColorStop(0,'hsla(0,0%,0%,0)');
  bottom.addColorStop(1,'hsla(0,0%,0%,0.5)');
  c.fillStyle=bottom; c.fillRect(0,0,W,H);

  // ---- 순위 동물 워터마크: 상단을 꽉 채우는 초대형 이모지 ----
  if(D.rankAnimal){
    c.save();
    c.textAlign='center'; c.textBaseline='middle';
    const wg=c.createRadialGradient(W/2,H*0.22,80, W/2,H*0.22,760);
    wg.addColorStop(0, `hsla(${h}, 70%, 60%, 0.10)`);
    wg.addColorStop(1, 'hsla(0,0%,0%,0)');
    c.fillStyle=wg; c.fillRect(0,0,W,H);
    c.globalAlpha=0.11;
    c.font='900 900px "Noto Sans KR", sans-serif';
    c.fillText(D.rankAnimal.e, W/2, H*0.22);
    c.restore();
    c.textBaseline='alphabetic';
  }

  // ---- 상단 브랜드 ----
  c.textAlign='left'; c.textBaseline='alphabetic';
  c.font='400 42px "Black Han Sans", "Noto Sans KR", sans-serif';
  c.fillStyle=white;
  c.fillText('오운완', PAD, 148);
  c.font='500 26px "Noto Sans KR", sans-serif';
  c.fillStyle=dim;
  c.fillText('우리들의 운동 기록', PAD+165, 148);
  c.textAlign='right';
  c.font='700 30px "Archivo", "DM Mono", monospace';
  c.fillStyle=accentSoft;
  c.fillText(`${D.year}`, W-PAD, 148);

  // ---- 아바타 원형 + 이름 ----
  const avX=W/2, avY=340, avR=92;
  c.beginPath(); c.arc(avX,avY,avR+10,0,Math.PI*2);
  c.strokeStyle=`hsla(${h},80%,65%,0.55)`; c.lineWidth=6; c.stroke();
  const avg=c.createLinearGradient(avX-avR,avY-avR,avX+avR,avY+avR);
  avg.addColorStop(0,`hsl(${h},65%,58%)`);
  avg.addColorStop(1,`hsl(${(h+25)%360},60%,48%)`);
  c.beginPath(); c.arc(avX,avY,avR,0,Math.PI*2); c.fillStyle=avg; c.fill();
  c.textAlign='center'; c.textBaseline='middle';
  c.font='900 86px "Noto Sans KR", sans-serif'; c.fillStyle=white;
  c.fillText(initial(D.name), avX, avY+4);

  // 이름 + 레벨 칭호
  c.textBaseline='alphabetic';
  c.font='400 76px "Black Han Sans", "Noto Sans KR", sans-serif'; c.fillStyle=white;
  c.fillText(D.name, avX, 548);
  c.font='700 29px "Noto Sans KR", sans-serif'; c.fillStyle=accentSoft;
  c.fillText(`${D.lvEmoji} ${D.lvTitle}${D.rankAnimal?`   |   ${D.rankAnimal.e} ${D.rankAnimal.short} ${D.rankAnimal.rank}위`:''}`, avX, 594);
  c.font='500 26px "Noto Sans KR", sans-serif'; c.fillStyle=dim;
  c.fillText(`최애 운동 ${D.favSport}   |   가장 부지런한 ${D.bestWd}요일`, avX, 636);

  // ---- 히어로 스탯: 올해 누적 ----
  c.textAlign='center';
  c.font='600 28px "Noto Sans KR", sans-serif'; c.fillStyle=dim;
  c.fillText(`${D.year}년 누적 운동`, avX, 714);
  const bigFont='900 140px "Archivo", "DM Mono", monospace';
  c.font=bigFont; c.fillStyle=white;
  c.fillText(String(D.cumulYear), avX, 852);
  c.font='700 40px "Noto Sans KR", sans-serif'; c.fillStyle=accentSoft;
  c.fillText('일', avX + measureW(c,String(D.cumulYear),bigFont)/2 + 40, 852);

  // 목표 달성 바
  if(D.target>0){
    c.font='600 30px "Noto Sans KR", sans-serif'; c.fillStyle=dim;
    c.fillText(`목표 ${D.target}일 중 ${D.rate.toFixed(0)}% 달성`, avX, 906);
    const bw=W-PAD*2, bx=PAD, by=930, bh=16;
    c.save(); roundRect(c,bx,by,bw,bh,8); c.fillStyle='rgba(255,255,255,0.12)'; c.fill(); c.restore();
    const fw=Math.max(bh, bw*Math.min(1,D.rate/100));
    c.save(); roundRect(c,bx,by,fw,bh,8);
    const bg=c.createLinearGradient(bx,0,bx+fw,0);
    bg.addColorStop(0,`hsl(${h},70%,52%)`); bg.addColorStop(1,`hsl(${(h+26)%360},72%,56%)`);
    c.fillStyle=bg; c.fill(); c.restore();
  }

  // ---- 페이스 신호등 한 줄 ----
  // 초록불이면 "순항 중 + 다음 레벨까지", 노랑/빨강이면 "며칠 뒤 다음 불" 안내
  {
    const paceCol={green:'hsl(145,60%,55%)', amber:'hsl(42,90%,58%)', red:'hsl(350,75%,62%)'};
    let col=paceCol[D.paceLevel]||paceCol.green, txt;
    if(!D.target){
      col=paceCol.green;
      txt='아직 목표 미설정';
      if(D.lvNext) txt+=`   |   다음 레벨 ${D.lvNext.e} ${D.lvNext.title}까지 ${D.lvNext.need}회`;
    }else if(D.closing){
      txt=D.closing;
    }else if(D.paceLevel==='green'){
      txt='초록불 순항 중';
      txt += D.lvNext
        ? `   |   다음 레벨 ${D.lvNext.e} ${D.lvNext.title}까지 ${D.lvNext.need}회`
        : `   |   최고 레벨 달성 👑`;
    }else{
      txt=(D.paceLevel==='amber')?'노란불 조금만 더 힘내요':'빨간불 다시 리듬 찾는 중';
      if(D.nx && !D.nx.unreachable) txt+=`   |   매일 하면 ${D.nx.need}일 뒤 ${D.nx.toColor==='green'?'초록불':'노란불'}`;
      else if(D.nx && D.nx.unreachable) txt+=`   |   올해 도달은 어려워요`;
    }
    // 폭이 넘치면 글자를 한 단계 줄인다 (긴 칭호 대비)
    let size=28, pw=measureW(c,txt,`700 ${size}px "Noto Sans KR", sans-serif`);
    const maxW=W-PAD*2-70;
    while(pw>maxW && size>21){ size-=1; pw=measureW(c,txt,`700 ${size}px "Noto Sans KR", sans-serif`); }
    c.beginPath(); c.arc(avX-pw/2-26, 986, 13, 0, Math.PI*2); c.fillStyle=col; c.fill();
    c.font=`700 ${size}px "Noto Sans KR", sans-serif`; c.fillStyle=white; c.textAlign='center';
    c.fillText(txt, avX, 996);
  }

  // ---- 스탯 4칸 (한 줄) ----
  {
    const y=1036, gap=18, cardW=(W-PAD*2-gap*3)/4, cardH=138;
    const stats=[
      {label:'현재 연속', val:D.curStreak, unit:'일'},
      {label:'최장 연속', val:D.longestStreak, unit:'일'},
      {label:'25.01~ 누적', val:D.totalAll, unit:'회'},
      {label:'종목 장인', val:D.masteryCount, unit:'개'},
    ];
    stats.forEach((s,i)=>{
      const x=PAD+i*(cardW+gap);
      c.save();
      roundRect(c,x,y,cardW,cardH,26);
      c.fillStyle='rgba(255,255,255,0.07)'; c.fill();
      c.strokeStyle='rgba(255,255,255,0.13)'; c.lineWidth=1.5; c.stroke();
      c.restore();
      const cx=x+cardW/2;
      c.textAlign='center';
      c.font='600 24px "Noto Sans KR", sans-serif'; c.fillStyle=dim;
      c.fillText(s.label, cx, y+44);
      const nf='900 56px "Archivo", "DM Mono", monospace';
      const nw=measureW(c,String(s.val),nf);
      const uw=measureW(c,s.unit,'700 24px "Noto Sans KR", sans-serif');
      c.textAlign='left';
      c.font=nf; c.fillStyle=white;
      c.fillText(String(s.val), cx-(nw+uw+8)/2, y+110);
      c.font='700 24px "Noto Sans KR", sans-serif'; c.fillStyle=accentSoft;
      c.fillText(s.unit, cx-(nw+uw+8)/2+nw+8, y+110);
    });
  }

  // ---- 미니 운동 달력 (개인 탭 달력이 보고 있는 달) ----
  {
    const M=D.month;
    c.textAlign='left'; c.textBaseline='alphabetic';
    c.font='700 30px "Noto Sans KR", sans-serif'; c.fillStyle=white;
    c.fillText(`🗓️ ${M.label} 운동 달력`, PAD, 1240);
    c.textAlign='right';
    c.font='600 26px "Noto Sans KR", sans-serif'; c.fillStyle=accentSoft;
    const diff=M.count-M.prevCount;
    c.fillText(M.hasPrev
      ? `${M.count}일 운동   |   지난달보다 ${diff>=0?'+':''}${diff}일`
      : `${M.count}일 운동`, W-PAD, 1240);

    const colW=120, x0=120, cellW=100, cellH=52, rowPitch=62, rowY0=1330;
    c.textAlign='center';
    c.font='700 24px "Noto Sans KR", sans-serif';
    DOW_KR.forEach((d,i)=>{
      c.fillStyle = i===0 ? 'rgba(255,140,150,0.75)' : i===6 ? 'rgba(140,180,255,0.75)' : dim2;
      c.fillText(d, x0+colW*i+colW/2, 1290);
    });

    for(let d=1; d<=M.days; d++){
      const idx=M.first+d-1;
      const cx=x0+colW*(idx%7)+colW/2, cy=rowY0+Math.floor(idx/7)*rowPitch;
      const emos=M.map[d];
      const on=!!(emos&&emos.length);
      c.save();
      roundRect(c,cx-cellW/2,cy-cellH/2,cellW,cellH,17);
      if(on){
        const cg=c.createLinearGradient(cx-cellW/2,cy-cellH/2,cx+cellW/2,cy+cellH/2);
        cg.addColorStop(0,`hsla(${h},70%,58%,0.92)`);
        cg.addColorStop(1,`hsla(${(h+28)%360},65%,46%,0.92)`);
        c.fillStyle=cg;
      }else{
        c.fillStyle='rgba(255,255,255,0.055)';
      }
      c.fill();
      if(d===M.todayD){ c.strokeStyle='rgba(255,255,255,0.9)'; c.lineWidth=3; c.stroke(); }
      c.restore();
      if(on){
        c.textAlign='left'; c.textBaseline='middle';
        c.font='700 16px "Archivo", "DM Mono", monospace'; c.fillStyle='rgba(255,255,255,0.8)';
        c.fillText(String(d), cx-cellW/2+9, cy-13);
        c.textAlign='center';
        c.font='400 30px "Noto Sans KR", sans-serif'; c.fillStyle=white;
        c.fillText(emos[0], cx+6, cy+4);
      }else{
        c.textAlign='center'; c.textBaseline='middle';
        c.font='600 22px "Archivo", "DM Mono", monospace'; c.fillStyle='rgba(255,255,255,0.34)';
        c.fillText(String(d), cx, cy+1);
      }
    }
    c.textBaseline='alphabetic';
  }

  // ---- 종목 구성 스택 바 + 한 줄 범례 ----
  {
    const y=1730, bh=44, bw=W-PAD*2;
    const top=D.sportTop.slice(0,4);
    const total=D.sportTop.reduce((a,[,v])=>a+v,0)||1;
    const etc=total-top.reduce((a,[,v])=>a+v,0);
    const segs=top.map(([sp,v],i)=>({sp,v,col:`hsl(${(h+i*47)%360}, 62%, ${60-i*4}%)`}));
    if(etc>0) segs.push({sp:'기타', v:etc, col:'rgba(255,255,255,0.22)'});

    c.textAlign='left';
    c.font='600 24px "Noto Sans KR", sans-serif'; c.fillStyle=dim;
    c.fillText('종목 구성', PAD, 1706);
    c.textAlign='right'; c.fillStyle=dim2;
    c.fillText(`${D.sportTop.length}종목 ${total}회`, W-PAD, 1706);

    c.save();
    roundRect(c,PAD,y,bw,bh,22); c.clip();
    let x=PAD;
    segs.forEach(s=>{ const w=bw*s.v/total; c.fillStyle=s.col; c.fillRect(x,y,w+1,bh); x+=w; });
    c.restore();

    const legFont='600 25px "Noto Sans KR", sans-serif';
    const items=segs.map(s=>`${s.sp} ${Math.round(s.v/total*100)}%`);
    const widths=items.map(t=>measureW(c,t,legFont)+34);
    const gap=(bw-widths.reduce((a,b)=>a+b,0))/Math.max(1,items.length-1);
    let lx=PAD;
    c.textAlign='left'; c.textBaseline='middle';
    segs.forEach((s,i)=>{
      c.beginPath(); c.arc(lx+9, 1818, 9, 0, Math.PI*2); c.fillStyle=s.col; c.fill();
      c.font=legFont; c.fillStyle=dim;
      c.fillText(items[i], lx+26, 1819);
      lx+=widths[i]+gap;
    });
    c.textBaseline='alphabetic';
  }

  // ---- 푸터 ----
  c.textAlign='center';
  c.font='500 25px "Noto Sans KR", sans-serif'; c.fillStyle=dim2;
  const dateStr=`${NOW.getFullYear()}.${String(NOW.getMonth()+1).padStart(2,'0')}.${String(NOW.getDate()).padStart(2,'0')}`;
  c.fillText(`#오운완   |   함께한 지 ${D.monthsTogether}개월째   |   ${dateStr} 기준`, W/2, 1878);

  return cv;
}

/* 미리보기 팝업의 ⬇️ 버튼: 보관된 캔버스를 파일로 저장 */
async function downloadStoryCard(){
  const cv=STORY_CV;
  if(!cv||!S.storyData) return;
  const D=S.storyData;
  await new Promise(res=>{
    if(typeof URL==='undefined'||typeof URL.createObjectURL!=='function'){res();return;}
    cv.toBlob(blob=>{
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=url;
      a.download=`오운완_${D.name}_${D.year}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url), 1000);
      res();
    }, 'image/png');
  });
}
// 폰트 지정 후 텍스트 폭 측정 헬퍼 (원래 폰트 복원)
function measureW(c, text, font){
  const prev=c.font; c.font=font;
  const w=c.measureText(text).width; c.font=prev;
  return w;
}
