const DATA = __DATA__;
const GROUP_OF={'국내여행 더보기':'여행','해외여행 더보기':'여행','묵어봄':'여행','리빙':'리빙','요리 더보기':'리빙','맛집 더보기':'맛집'};
const GROUPS=['여행','리빙','맛집','기타'];
const GCOL={};const cv=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const TODAY=new Date(Date.now()+9*36e5).toISOString().slice(0,10);
const DAT=DATA.checkedAt;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n==null||n===''||isNaN(n)?'-':Number(n).toLocaleString('ko-KR');
const dAdd=(d,n)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const dow=d=>new Date(d+'T00:00:00Z').getUTCDay();
const dDiff=(a,b)=>Math.round((new Date(a+'T00:00:00Z')-new Date(b+'T00:00:00Z'))/864e5);
const mAdd=(m,n)=>{const d=new Date(m+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7)};
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const pct=(a,b)=>b?Math.round(a/b*100):0;
const chg=(cur,base)=>{if(cur==null||!base)return '';const p=Math.round((cur-base)/base*100);return `<span class="${p>=0?'up':'down'}">${p>=0?'▲':'▼'} ${Math.abs(p)}%</span>`};
const W=['일','월','화','수','목','금','토'];

// ---- 저장소 ----
let ST=window.__ST||{};
function norm(){ST.feed=ST.feed||[];ST.daily=ST.daily||{};ST.autoV=ST.autoV||{};ST.src=ST.src||[];ST.kw=ST.kw||[];ST.events=ST.events||[];ST.set=Object.assign({week:3,share:70,visit:150},ST.set||{})}
norm();
DATA.visitors.forEach(v=>{if(!v.partial)ST.autoV[v.date]=v.cnt});
const save=()=>window.__persist(ST);save();

// ---- 글 ----
const POSTS=DATA.posts.map(p=>({...p,g:GROUP_OF[p.cat]||'기타',m:p.date.slice(0,7)}));
const SEO=POSTS.filter(p=>p.kw);
const rankCls=r=>r==null?'b-out':r<=5?'b-top':r<=10?'b-mid':'b-low';
const rankTxt=r=>r==null?'30위 밖':r+'위';
const gBadge=g=>`<span class="badge g-${g}">${g}</span>`;
const LT=p=>p.g==='리빙'||p.g==='여행';

function visitSeries(){const m={...ST.autoV};Object.entries(ST.daily).forEach(([d,o])=>{if(o.visit!=null)m[d]=o.visit});const ds=Object.keys(m).sort();if(!ds.length)return [];const out=[];for(let d=ds[0];d<=ds.at(-1);d=dAdd(d,1))out.push({date:d,visit:m[d]??null,views:ST.daily[d]?.views??null});return out}

// ---- 차트 공통 ----
const charts={};
const hasChart=()=>typeof Chart!=='undefined';
function mk(id,cfg){const el=document.getElementById(id);if(!hasChart()){el.parentElement.innerHTML='<div class="empty">그래프를 불러오지 못했어요 (인터넷 연결 필요)</div>';return}charts[id]?.destroy();charts[id]=new Chart(el,cfg)}
const evPlugin={id:'ev',afterDatasetsDraw(c){const x=c.scales.x;if(!x||!c.data.labels)return;const ctx=c.ctx;ST.events.forEach(e=>{const i=c.data.labels.indexOf(e.date);if(i<0)return;const px=x.getPixelForValue(i);ctx.save();ctx.strokeStyle=cv('--ch-ev');ctx.setLineDash([4,4]);ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(px,c.chartArea.top);ctx.lineTo(px,c.chartArea.bottom);ctx.stroke();ctx.fillStyle=cv('--ch-ev');ctx.font='11px "Malgun Gothic",sans-serif';ctx.fillText(e.memo.slice(0,14),Math.min(px+4,c.chartArea.right-80),c.chartArea.top+12);ctx.restore()})}};
const dateTick={callback(v){const l=this.getLabelForValue(v);return l?(+l.slice(5,7))+'/'+(+l.slice(8)):''},maxRotation:0,autoSkip:true,maxTicksLimit:10};

function applyTheme(){document.documentElement.dataset.theme=ST.theme||'light';GROUPS.forEach(g=>GCOL[g]=cv('--c-'+g));if(hasChart()){Chart.defaults.color=cv('--ch-text');Chart.defaults.borderColor=cv('--ch-grid');Chart.defaults.font.family='"Malgun Gothic",system-ui,sans-serif'}themeBtn.textContent=ST.theme==='dark'?'☀️ 밝은 모드':'🌙 야간 모드'}
function toggleTheme(){ST.theme=ST.theme==='dark'?'light':'dark';save();applyTheme();refresh()}
applyTheme();

// ---- 내비 ----
const TABS=[['overview','📋 통합 현황'],['feed','🌱 홈피드 발행'],['visit','📈 방문자 추이'],['seo','🔍 검색 노출'],['posts','📝 글별 성과'],['cal','📅 발행 캘린더']];
let CUR='overview';
document.getElementById('nav').innerHTML=TABS.map(([t,l])=>`<button class="pill" data-t="${t}" onclick="go('${t}')">${l}</button>`).join('');
prof.href='https://blog.naver.com/'+DATA.blog.id;prof.innerHTML=`<img src="${esc(DATA.blog.profile)}" alt="" referrerpolicy="no-referrer"><span>${esc(DATA.blog.nick)}</span>`;
function go(t){if(!RENDER[t])t='overview';CUR=t;document.querySelectorAll('.sec').forEach(s=>s.classList.toggle('on',s.id==='s-'+t));document.querySelectorAll('#nav .pill').forEach(b=>b.classList.toggle('on',b.dataset.t===t));history.replaceState(null,'','#'+t);RENDER[t]()}
function refresh(){RENDER[CUR]()}
const kpi=(l,v,s)=>`<div class="kpi"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s||''}</div></div>`;

// ===== 통합 현황 =====
function goalOf(){return Math.round(ST.set.week*4.3*ST.set.share/100)}
function rOverview(){
  ovDesc.innerHTML=`${esc(DATA.blog.name)} · 마지막 자동 업데이트 <b>${DATA.updatedAt||DAT}</b> (매일 아침·밤 자동 갱신)`;
  const vs=visitSeries().filter(x=>x.visit!=null);const last=vs.at(-1);const prev=vs.slice(-8,-1).map(x=>x.visit);
  const lastPost=POSTS[0];const gap=dDiff(TODAY,lastPost.date);
  const subsHist=Object.entries(ST.daily).filter(([d,m])=>m.subs).sort();const subs=subsHist.length?subsHist.at(-1)[1].subs:DATA.blog.subscribers;
  const top10=SEO.filter(p=>p.kwRank&&p.kwRank<=10).length,top30=SEO.filter(p=>p.kwRank).length;
  ovKpis.innerHTML=[
    kpi('최근 방문자',last?fmt(last.visit)+'명':'-',last?`${last.date} · 직전 평균 대비 ${chg(last.visit,avg(prev))}`+(DATA.today?`<br>오늘(${DATA.today.date}) 지금까지 ${fmt(DATA.today.cnt)}명`:''):''),
    kpi('구독자',fmt(subs)+'명',(()=>{const h=Object.entries(DATA.subsHist||{}).sort();const b=h.filter(([d])=>d<=dAdd(TODAY,-7)).at(-1)||h[0];return b&&b[0]!==h.at(-1)[0]?`${b[0]} 대비 ${subs-b[1]>=0?'+':''}${subs-b[1]}명 · `:''})()+`누적 방문자 ${fmt(DATA.blog.totalVisitors)}명`),
    kpi('마지막 발행',gap<=0?'오늘':gap+'일 전',`${lastPost.date} · ${esc(lastPost.title).slice(0,22)}…`),
    kpi('키워드 노출 (최근 글)',`${top10}/${SEO.length}`,`10위 안 ${top10}개 · 30위 안 ${top30}개`)].join('');
  const chips=[];
  if(gap>=7)chips.push(['r',`마지막 발행 후 ${gap}일째예요. 꾸준한 발행이 홈피드·검색 모두에 중요해요`]);else if(gap>=3)chips.push(['y',`마지막 발행 후 ${gap}일째`]);
  const d90=POSTS.filter(p=>dDiff(TODAY,p.date)<90);const share=pct(d90.filter(LT).length,d90.length);
  chips.push([share>=ST.set.share?'g':'y',`최근 90일 리빙+여행 비중 ${share}% (목표 ${ST.set.share}%)`]);
  const tOk=SEO.filter(p=>p.titleRank===1).length;chips.push([tOk>=SEO.length-3?'g':'y',`제목 검색 1위 ${tOk}/${SEO.length}개`]);
  if(last&&prev.length>=3&&last.visit<avg(prev)*0.8)chips.push(['y',`최근 방문자가 평균보다 ${100-pct(last.visit,avg(prev))}% 낮아요`]);
  if(!ST.events.length)chips.push(['b','방문자 변화 이유(AI 규제 등)는 통계 입력 → 이벤트 메모로 기록해 두세요']);
  ovChips.innerHTML=chips.map(([c,t])=>`<span class="chip ${c}">${t}</span>`).join('');
  // 목표
  const goal=goalOf(),thisM=TODAY.slice(0,7),prevM=mAdd(thisM,-1);
  const cM=m=>POSTS.filter(p=>p.m===m&&LT(p)).length;
  const ltSeo=SEO.filter(LT),ltTop=ltSeo.filter(p=>p.kwRank&&p.kwRank<=10).length;
  const row=(l,v,max,unit)=>`<div class="prow"><div class="pl">${l}</div><div class="bar"><i style="width:${Math.min(100,pct(v,max))}%"></i></div><div class="pv">${v}${unit} / ${max}${unit}</div></div>`;
  goalBox.innerHTML=row(`이번 달(${thisM}) 리빙+여행 발행`,cM(thisM),goal,'개')+row(`지난달(${prevM}) 리빙+여행 발행`,cM(prevM),goal,'개')+row('최근 90일 리빙+여행 비중',share,ST.set.share,'%')+row('리빙+여행 글 키워드 10위 안',ltTop,ltSeo.length,'개')+`<p class="note" style="margin-top:10px">월 목표 ${goal}개 = 주간 발행 목표 ${ST.set.week}개 × 4.3주 × 목표 비중 ${ST.set.share}% (통계 입력 → 설정·백업에서 바꿀 수 있어요)</p>`;
  mk('cTopic',{type:'doughnut',data:{labels:GROUPS,datasets:[{data:GROUPS.map(g=>d90.filter(p=>p.g===g).length),backgroundColor:GROUPS.map(g=>GCOL[g]),borderColor:cv('--ch-border'),borderWidth:2}]},options:{maintainAspectRatio:false,cutout:'62%',plugins:{legend:{position:'right'}}}});
  const months=[];for(let i=11;i>=0;i--)months.push(mAdd(thisM,-i));
  mk('cMonthly',{type:'bar',data:{labels:months.map(m=>m.slice(2).replace('-','.')),datasets:GROUPS.map(g=>({label:g,data:months.map(m=>POSTS.filter(p=>p.m===m&&p.g===g).length),backgroundColor:GCOL[g],borderRadius:4}))},options:{maintainAspectRatio:false,scales:{x:{stacked:true,grid:{display:false}},y:{stacked:true,beginAtZero:true,ticks:{precision:0}}},plugins:{legend:{position:'bottom'}}}});
  const v30=visitSeries().slice(-30);
  mk('cVisitMini',{type:'line',data:{labels:v30.map(x=>x.date),datasets:[{label:'방문자',data:v30.map(x=>x.visit),borderColor:cv('--ch-line'),backgroundColor:cv('--ch-fill'),fill:true,tension:.3,spanGaps:true,pointRadius:3}]},options:{maintainAspectRatio:false,scales:{x:{ticks:dateTick,grid:{display:false}},y:{beginAtZero:true}},plugins:{legend:{display:false}}},plugins:[evPlugin]});
  tRecent.innerHTML='<tr><th>날짜</th><th>주제</th><th>카테고리</th><th>제목</th><th class="num">공감</th><th class="num">댓글</th><th>키워드 순위</th></tr>'+POSTS.slice(0,8).map(p=>`<tr><td>${p.date}</td><td>${gBadge(p.g)}</td><td class="note">${esc(p.cat)}</td><td><a class="ttl" href="${p.url}" target="_blank">${esc(p.title)}</a></td><td class="num">${p.s}</td><td class="num">${p.c}</td><td>${p.kw?`<span class="badge ${rankCls(p.kwRank)}">${rankTxt(p.kwRank)}</span>`:'-'}</td></tr>`).join('');
}

// ===== 방문자 =====
let vR=30;
function rVisit(){
  const all=visitSeries();const S=vR?all.slice(-vR):all;const vals=all.filter(x=>x.visit!=null);
  const l7=avg(vals.slice(-7).map(x=>x.visit)),p7=avg(vals.slice(-14,-7).map(x=>x.visit));const best=vals.reduce((a,b)=>!a||b.visit>a.visit?b:a,null);
  vKpis.innerHTML=[kpi('최근 7일 평균',l7?Math.round(l7)+'명':'-',p7?'이전 7일 대비 '+chg(l7,p7):'데이터가 쌓이면 비교돼요'),kpi('최고 방문일',best?fmt(best.visit)+'명':'-',best?best.date:''),kpi('하루 목표',fmt(ST.set.visit)+'명',l7?`최근 7일 평균 달성률 ${pct(l7,ST.set.visit)}%`:''),kpi('쌓인 데이터',vals.length+'일','매일 자동으로 하루씩 쌓여요. 이전 기록은 직접 입력으로 채울 수 있어요')].join('');
  vRange.innerHTML=[[14,'14일'],[30,'30일'],[90,'90일'],[0,'전체']].map(([n,l])=>`<button class="btn sm ${vR===n?'on':''}" onclick="vR=${n};rVisit()">${l}</button>`).join(' ');
  const ds=[{label:'방문자',data:S.map(x=>x.visit),borderColor:cv('--ch-line'),backgroundColor:cv('--ch-fill'),fill:true,tension:.3,spanGaps:true,pointRadius:3}];
  if(S.some(x=>x.views!=null))ds.push({label:'조회수',data:S.map(x=>x.views),borderColor:cv('--ch-line2'),tension:.3,spanGaps:true,pointRadius:2});
  ds.push({label:'목표',data:S.map(()=>ST.set.visit),borderColor:cv('--ch-target'),borderDash:[6,4],pointRadius:0,borderWidth:1.5});
  mk('cVisit',{type:'line',data:{labels:S.map(x=>x.date),datasets:ds},options:{maintainAspectRatio:false,interaction:{mode:'index',intersect:false},scales:{x:{ticks:dateTick,grid:{display:false}},y:{beginAtZero:true}},plugins:{legend:{position:'bottom'}}},plugins:[evPlugin]});
  const byD=[0,1,2,3,4,5,6].map(i=>avg(vals.filter(x=>dow(x.date)===i).map(x=>x.visit)));
  mk('cDow',{type:'bar',data:{labels:W,datasets:[{data:byD.map(v=>v==null?0:Math.round(v)),backgroundColor:cv('--ch-line'),borderRadius:6}]},options:{maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false}},y:{beginAtZero:true}}}});
  const s=ST.src.at(-1);
  if(s){srcDesc.textContent=`${s.label||s.saved} 기준`;mk('cSrc',{type:'doughnut',data:{labels:['검색','블로그·홈피드','SNS·외부','기타'],datasets:[{data:[s.search,s.feed,s.sns,s.etc].map(v=>v||0),backgroundColor:['--src1','--src2','--src3','--src4'].map(cv),borderColor:cv('--ch-border'),borderWidth:2}]},options:{maintainAspectRatio:false,cutout:'60%',plugins:{legend:{position:'bottom'}}}})}
  else{charts.cSrc?.destroy();delete charts.cSrc}
  const k=ST.kw.at(-1);
  if(k){kwDesc.textContent=`${k.label||k.saved} 기준 상위 10개`;const mx=Math.max(...k.items.map(i=>i.n),1);kwList.innerHTML=k.items.slice(0,10).map(i=>`<div class="prow"><div class="pl" style="width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(i.kw)}">${esc(i.kw)}</div><div class="bar" style="min-width:60px"><i style="width:${pct(i.n,mx)}%"></i></div><div class="pv" style="width:50px">${fmt(i.n)}</div></div>`).join('')}
  else kwList.innerHTML='<div class="empty">아직 입력한 키워드가 없어요</div>';
  const evOf=d=>ST.events.filter(e=>e.date===d).map(e=>esc(e.memo)).join(', ');
  tDaily.innerHTML='<tr><th>날짜</th><th>요일</th><th class="num">방문자</th><th class="num">조회수</th><th class="num">평균 사용(초)</th><th class="num">재방문율</th><th class="num">구독자</th><th>이벤트 메모</th></tr>'+[...all].reverse().map(x=>{const o=ST.daily[x.date]||{};return `<tr><td>${x.date}</td><td>${W[dow(x.date)]}</td><td class="num">${fmt(x.visit)}</td><td class="num">${fmt(o.views)}</td><td class="num">${fmt(o.time)}</td><td class="num">${o.revisit!=null?o.revisit+'%':'-'}</td><td class="num">${fmt(o.subs)}</td><td class="note">${evOf(x.date)}</td></tr>`}).join('');
}

// ===== 검색 노출 =====
let seoF='all';
function rSeo(){
  const t10=SEO.filter(p=>p.kwRank&&p.kwRank<=10),t30=SEO.filter(p=>p.kwRank),tOk=SEO.filter(p=>p.titleRank===1);
  seoDesc.innerHTML=`${DATA.rankedAt||DAT} 기준, 네이버 블로그 탭에서 확인한 최근 180일 글 ${SEO.length}개의 노출 순위예요. 하루 한 번 자동으로 다시 확인해요.`;
  seoKpis.innerHTML=[kpi('키워드 10위 안',t10.length+'개',pct(t10.length,SEO.length)+'%'),kpi('키워드 30위 안',t30.length+'개',pct(t30.length,SEO.length)+'%'),kpi('제목 검색 1위',tOk.length+'개',(SEO.length-tOk.length)+'개는 1위가 아님'),kpi('리빙+여행 10위 안',SEO.filter(p=>LT(p)&&p.kwRank&&p.kwRank<=10).length+'개',`리빙+여행 글 ${SEO.filter(LT).length}개 중`)].join('');
  const F=[['all','전체'],['top','10위 안'],['mid','11~30위'],['out','30위 밖'],['notitle','제목 1위 아님'],['여행','여행'],['리빙','리빙'],['맛집','맛집'],['기타','기타']];
  seoFilter.innerHTML=F.map(([k,l])=>`<button class="btn sm ${seoF===k?'on':''}" onclick="seoF='${k}';rSeo()">${l}</button>`).join(' ');
  const L=SEO.filter(p=>seoF==='all'||(seoF==='top'&&p.kwRank&&p.kwRank<=10)||(seoF==='mid'&&p.kwRank>10)||(seoF==='out'&&!p.kwRank)||(seoF==='notitle'&&p.titleRank!==1)||p.g===seoF);
  const q=s=>'https://search.naver.com/search.naver?ssc=tab.blog.all&query='+encodeURIComponent(s);
  tSeo.innerHTML='<tr><th>발행일</th><th>주제</th><th>제목</th><th>키워드</th><th>키워드 순위</th><th>제목 순위</th><th>다른 글</th><th></th></tr>'+(L.map(p=>`<tr><td>${p.date}</td><td>${gBadge(p.g)}</td><td><a class="ttl" style="max-width:380px" href="${p.url}" target="_blank">${esc(p.title)}</a></td><td>${esc(p.kw)}</td><td><span class="badge ${rankCls(p.kwRank)}">${rankTxt(p.kwRank)}</span></td><td><span class="badge ${p.titleRank===1?'b-top':rankCls(p.titleRank)}">${rankTxt(p.titleRank)}</span></td><td>${p.otherRank?p.otherRank+'위':'-'}</td><td><a class="btn sm" href="${q(p.kw)}" target="_blank">검색</a></td></tr>`).join('')||'<tr><td colspan="8"><div class="empty">해당하는 글이 없어요</div></td></tr>');
}

// ===== 글별 성과 =====
let pSort='date',pDir=-1;
pY.innerHTML='<option value="">전체 기간</option>'+[...new Set(POSTS.map(p=>p.date.slice(0,4)))].map(y=>`<option>${y}</option>`).join('');
function sortBy(k){if(pSort===k)pDir*=-1;else{pSort=k;pDir=-1}rPosts()}
function rPosts(){
  const y=pY.value,g=pG.value,qq=pQ.value.trim().toLowerCase();
  const L=POSTS.filter(p=>(!y||p.date.startsWith(y))&&(!g||p.g===g)&&(!qq||p.title.toLowerCase().includes(qq))).sort((a,b)=>{const A=a[pSort],B=b[pSort];return (A>B?1:A<B?-1:0)*pDir});
  const sum=k=>L.reduce((s,p)=>s+(p[k]||0),0);const best=[...L].sort((a,b)=>b.s-a.s)[0];
  const gAvg=GROUPS.map(gg=>{const x=L.filter(p=>p.g===gg);return [gg,x.length?(avg(x.map(p=>p.s))).toFixed(1):'-']});
  pKpis.innerHTML=[kpi('글 수',L.length+'개',`전체 ${POSTS.length}개`),kpi('평균 공감',L.length?(sum('s')/L.length).toFixed(1):'-','댓글 평균 '+(L.length?(sum('c')/L.length).toFixed(1):'-')),kpi('주제별 평균 공감',gAvg.map(([a,b])=>`<span style="font-size:13px;margin-right:6px">${a} ${b}</span>`).join(''),''),kpi('공감 최다',best?best.s+'개':'-',best?esc(best.title).slice(0,26)+'…':'')].join('');
  const th=(k,l,c='')=>`<th class="s ${c}" onclick="sortBy('${k}')">${l}${pSort===k?(pDir<0?' ▼':' ▲'):''}</th>`;
  tPosts.innerHTML='<tr>'+th('date','날짜')+th('g','주제')+th('cat','카테고리')+th('title','제목')+th('s','공감','num')+th('c','댓글','num')+th('thumb','사진','num')+'</tr>'+(L.map(p=>`<tr><td>${p.date}</td><td>${gBadge(p.g)}</td><td class="note">${esc(p.cat)}</td><td><a class="ttl" href="${p.url}" target="_blank">${esc(p.title)}</a></td><td class="num">${p.s}</td><td class="num">${p.c}</td><td class="num">${p.thumb||'-'}</td></tr>`).join('')||'<tr><td colspan="7"><div class="empty">해당하는 글이 없어요</div></td></tr>');
}

// ===== 캘린더 =====
let calM=TODAY.slice(0,7);
function calMove(n){calM=mAdd(calM,n);rCal()}
function rCal(){
  calT.textContent=calM.replace('-','년 ')+'월';
  calLegend.innerHTML=GROUPS.map(gBadge).join(' ');
  const start=dAdd(calM+'-01',-((dow(calM+'-01')+6)%7));
  let h=['월','화','수','목','금','토','일'].map(x=>`<div class="h">${x}</div>`).join('');
  for(let i=0;i<42;i++){const d=dAdd(start,i);if(i>=35&&d.slice(0,7)!==calM)break;
    const ps=POSTS.filter(p=>p.date===d),fs=ST.feed.filter(f=>f.date===d&&f.status!=='발행');
    h+=`<div class="d ${d.slice(0,7)!==calM?'x':''} ${d===TODAY?'t':''}"><div class="n">${+d.slice(8)}</div>${ps.map(p=>`<a class="g-${p.g}" href="${p.url}" target="_blank" title="${esc(p.title)}">${esc(p.title)}</a>`).join('')}${fs.map(f=>`<a href="javascript:openFeed('${f.id}')" style="border:1px dashed var(--accent);color:var(--sub)" title="계획: ${esc(f.title||f.sub)}">📝 ${esc(f.title||f.sub||'계획')}</a>`).join('')}</div>`}
  cal.innerHTML=h;
  const ms=POSTS.filter(p=>p.m===calM);
  calSum.innerHTML=ms.length?`이번 달 발행 ${ms.length}개 · `+GROUPS.map(g=>`${g} ${ms.filter(p=>p.g===g).length}`).join(' · ')+` · 리빙+여행 비중 ${pct(ms.filter(LT).length,ms.length)}%`:'이 달에는 발행한 글이 없어요.';
}

// ===== 홈피드 발행 =====
const CHECKS=[
 ['topic','발행옵션 > 주제를 글 내용에 맞게 선택','네이버 블로그팀이 공식 권장한 설정이에요. 다만 노출을 보장하진 않아요.'],
 ['niche','세부 주제를 좁게: 주제 1 + 인접 관심사 1 + 구체 상황 1','예) 강원도 여행 X → 강아지 동반 · 겨울 · 강릉 호텔 O'],
 ['title','제목: 검색어는 앞에, 궁금증은 뒤에','단어 나열·낚시 제목 X. 숫자, 질문, 대상(나이·상황)을 넣으면 눈에 잘 띄어요.'],
 ['lead','첫 문단에서 제목이 약속한 답을 바로 주기','홈피드는 클릭뿐 아니라 끝까지 읽혔는지(만족)도 함께 봐요. 긴 인사말은 줄이기.'],
 ['photo','직접 찍은 사진 5장 이상 + 대표사진 직접 지정','피드에서는 제목과 대표사진이 전부예요. 실사, 밝고 선명한 컷으로.'],
 ['life','생활·지갑과 연결되거나 계절·이슈와 맞닿은 소재','예) 겨울 온천, 연말 호캉스, 살림비 아끼는 법, 할인·혜택 정보'],
 ['series','관련 내 글 링크로 이어지는 글 묶기','같은 관심사 후속 글이 다음 추천 후보가 되기 쉬워요.'],
 ['reply','발행 후 댓글 답글·이웃 소통','새 블로그 홈은 이웃 관계와 관심사를 반영해 추천해요.'],
];
let feedF='all';
const score=it=>CHECKS.filter(([k])=>it.checks?.[k]).length;
const linked=it=>it.url?POSTS.find(p=>it.url.includes(p.no)):(it.status==='발행'?POSTS.find(p=>p.date===it.date):null);
function pubDates(){const s=new Set(POSTS.map(p=>p.date));ST.feed.filter(i=>i.status==='발행').forEach(i=>s.add(i.date));return s}
function rFeed(){
  const pd=pubDates();
  let streak=0,d=pd.has(TODAY)?TODAY:dAdd(TODAY,-1);while(pd.has(d)){streak++;d=dAdd(d,-1)}
  const todayItems=ST.feed.filter(i=>i.date===TODAY);
  const todayDone=pd.has(TODAY),todayRes=todayItems.find(i=>i.status==='예약');
  const mStart=TODAY.slice(0,8)+'01',elapsed=dDiff(TODAY,mStart)+1;
  const mDays=[...pd].filter(x=>x>=mStart&&x<=TODAY).length;
  const checked=ST.feed.filter(i=>i.feed!=='미확인'&&i.status==='발행'),shown=checked.filter(i=>i.feed==='노출');
  const in30=ST.feed.filter(i=>dDiff(TODAY,i.date)<30&&dDiff(TODAY,i.date)>=0).reduce((s,i)=>s+(+i.inflow||0),0);
  fkpis.innerHTML=[
    kpi('오늘 발행',todayDone?'완료 ✓':todayRes?'예약됨':'아직',todayItems.length?esc(todayItems[0].title||todayItems[0].sub||'계획 있음').slice(0,30):`<a href="javascript:openFeed(null,TODAY)" style="color:var(--accent2)">오늘 글 계획하기 →</a>`),
    kpi('연속 발행',streak+'일',streak?'끊기지 않게 오늘도 한 편!':`마지막 발행 ${[...pd].sort().at(-1)}`),
    kpi('이번 달 발행일',`${mDays}/${elapsed}일`,`매일 발행 달성률 ${pct(mDays,elapsed)}%`),
    kpi('홈피드 노출',checked.length?`${shown.length}/${checked.length}`:'-',checked.length?`노출률 ${pct(shown.length,checked.length)}% · 최근 30일 홈피드 유입 ${fmt(in30)}`:'발행 후 노출 여부를 기록하면 계산돼요')].join('');
  week7.innerHTML=[0,1,2,3,4,5,6].map(n=>{const dd=dAdd(TODAY,n);const its=ST.feed.filter(i=>i.date===dd);const pub=POSTS.filter(p=>p.date===dd);
    return `<div class="day ${n===0?'today':''}" onclick="${its.length?`openFeed('${its[0].id}')`:`openFeed(null,'${dd}')`}"><div class="dh"><span>${+dd.slice(5,7)}/${+dd.slice(8)} (${W[dow(dd)]})</span>${n===0?'<span>오늘</span>':''}</div>${its.length?its.map(i=>`<div>${gBadge(i.g)} <span class="status st-${i.status}">${i.status}</span></div><div class="dt">${esc(i.title||i.sub||'(제목 미정)')}</div><div class="note">체크 ${score(i)}/${CHECKS.length}</div>`).join(''):pub.length?`<div class="dt">${esc(pub[0].title)}</div><div class="note">발행됨</div>`:'<div class="add">＋<br>글 계획하기</div>'}</div>`}).join('');
  feedFilter.innerHTML=[['all','전체'],['아이디어','아이디어'],['작성중','작성중'],['예약','예약'],['발행','발행']].map(([k,l])=>`<button class="btn sm ${feedF===k?'on':''}" onclick="feedF='${k}';rFeed()">${l}</button>`).join(' ');
  const L=ST.feed.filter(i=>feedF==='all'||i.status===feedF).sort((a,b)=>a.date<b.date?1:-1);
  tFeed.innerHTML=`<tr><th>날짜</th><th>주제</th><th>제목 · 세부 주제</th><th>상태</th><th class="num">체크</th><th>홈피드</th><th class="num">유입</th><th class="num">공감</th><th class="num">댓글</th><th></th></tr>`+(L.map(i=>{const p=linked(i);const sc=score(i);return `<tr><td>${i.date}</td><td>${gBadge(i.g)}</td><td>${p?`<a class="ttl" style="max-width:380px" href="${p.url}" target="_blank">${esc(i.title||p.title)}</a>`:`<span class="ttl" style="max-width:380px">${esc(i.title||'(제목 미정)')}</span>`}<span class="note">${esc(i.sub||'')}</span></td><td><span class="status st-${i.status}">${i.status}</span></td><td class="num"><span class="badge ${sc>=7?'b-top':sc>=5?'b-mid':'b-low'}">${sc}/${CHECKS.length}</span></td><td><span class="badge ${i.feed==='노출'?'b-top':i.feed==='미노출'?'b-out':'g-기타'}">${i.feed||'미확인'}</span></td><td class="num">${fmt(i.inflow)}</td><td class="num">${p?p.s:'-'}</td><td class="num">${p?p.c:'-'}</td><td><button class="btn sm" onclick="openFeed('${i.id}')">수정</button></td></tr>`}).join('')||`<tr><td colspan="10"><div class="empty">아직 계획한 글이 없어요. '+ 글 계획 추가'나 이번 주 플랜 칸을 눌러 시작해 보세요.</div></td></tr>`);
  const start=dAdd(TODAY,-34-((dow(dAdd(TODAY,-34))+6)%7));
  let g=['월','화','수','목','금','토','일'].map(x=>`<div class="h">${x}</div>`).join('');
  for(let dd=start;dd<=dAdd(TODAY,6-((dow(TODAY)+6)%7));dd=dAdd(dd,1)){const planned=ST.feed.some(i=>i.date===dd&&i.status!=='발행');g+=`<div class="${pd.has(dd)?'p':planned?'pl2':''} ${dd===TODAY?'t':''}" title="${dd}">${+dd.slice(8)}</div>`}
  grass.innerHTML=g;
  const fi=ST.feed.filter(i=>Math.abs(dDiff(TODAY,i.date))<30);
  feedTopic.innerHTML=fi.length?`<p class="note" style="margin:0 0 6px"><b>최근 30일 계획 주제</b></p>`+GROUPS.map(gg=>{const n=fi.filter(i=>i.g===gg).length;return `<div class="prow"><div class="pl" style="width:50px">${gBadge(gg)}</div><div class="bar" style="min-width:60px"><i style="width:${pct(n,fi.length)}%;background:${GCOL[gg]}"></i></div><div class="pv" style="width:50px">${n}개</div></div>`}).join(''):'<p class="note">글을 계획하면 주제 비중(리빙+여행)이 여기 표시돼요.</p>';
  tips.innerHTML=CHECKS.map(([k,t,s],n)=>`<div class="tip"><b>${n+1}</b><div>${t}<small>${s}</small></div></div>`).join('');
}
let feedEdit=null;
function openFeed(id,date){feedEdit=id?ST.feed.find(i=>i.id===id):null;const it=feedEdit||{date:date||TODAY,g:'여행',status:'아이디어',feed:'미확인',checks:{}};
  fmTitle.textContent=feedEdit?'홈피드 글 수정':'홈피드 글 계획';ffDate.value=it.date;ffG.value=it.g;ffSt.value=it.status;ffSub.value=it.sub||'';ffTitle.value=it.title||'';ffLen.textContent=(it.title||'').length+'자';ffUrl.value=it.url||'';ffFeed.value=it.feed||'미확인';ffIn.value=it.inflow??'';ffMemo.value=it.memo||'';ffDel.style.display=feedEdit?'':'none';
  ffChk.innerHTML=CHECKS.map(([k,t,s])=>`<label><input type="checkbox" data-k="${k}" ${it.checks?.[k]?'checked':''} onchange="ffUpd()"><span>${t}<small>${s}</small></span></label>`).join('');ffUpd();fmodal.classList.add('on')}
function ffUpd(){ffScore.textContent=`${ffChk.querySelectorAll('input:checked').length}/${CHECKS.length}`}
function closeFeed(){fmodal.classList.remove('on')}
function saveFeed(){if(!ffDate.value)return alert('발행일을 넣어주세요');const checks={};ffChk.querySelectorAll('input').forEach(c=>{if(c.checked)checks[c.dataset.k]=true});
  const o={date:ffDate.value,g:ffG.value,status:ffSt.value,sub:ffSub.value.trim(),title:ffTitle.value.trim(),url:ffUrl.value.trim(),feed:ffFeed.value,inflow:ffIn.value===''?null:+ffIn.value,memo:ffMemo.value.trim(),checks};
  if(feedEdit)Object.assign(feedEdit,o);else ST.feed.push({id:Date.now().toString(36),...o});save();closeFeed();refresh()}
function delFeed(){if(feedEdit&&confirm('이 계획을 지울까요?')){ST.feed=ST.feed.filter(i=>i!==feedEdit);save();closeFeed();refresh()}}

// ===== 통계 입력 =====
const MT=[['daily','일별 통계'],['src','유입 경로'],['kw','유입 키워드'],['ev','이벤트 메모'],['set','설정·백업']];
mtabs.innerHTML=MT.map(([k,l])=>`<button data-k="${k}" onclick="mtab('${k}')">${l}</button>`).join('');
function mtab(k){mtabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));document.querySelectorAll('.mt').forEach(m=>m.classList.toggle('on',m.id==='mt-'+k))}
function openModal(k){fDate.value=dAdd(TODAY,-1);eDate.value=TODAY;tWeek.value=ST.set.week;tShare.value=ST.set.share;tVisit.value=ST.set.visit;renderSrcHist();renderKwHist();renderEv();mtab(k||'daily');modal.classList.add('on')}
function closeModal(){modal.classList.remove('on')}
const nv=id=>{const v=document.getElementById(id).value;return v===''?null:+v};
function saveDaily(){const d=fDate.value;if(!d)return alert('날짜를 넣어주세요');const o={visit:nv('fVisit'),views:nv('fViews'),time:nv('fTime'),revisit:nv('fRevisit'),subs:nv('fSubs')};Object.keys(o).forEach(k=>o[k]==null&&delete o[k]);if(!Object.keys(o).length)return alert('값을 하나 이상 넣어주세요');ST.daily[d]=Object.assign(ST.daily[d]||{},o);save();['fVisit','fViews','fTime','fRevisit','fSubs'].forEach(i=>document.getElementById(i).value='');fDate.value=dAdd(d,-1);refresh();alert(d+' 저장했어요')}
function saveBulk(){let n=0;fBulk.value.split(/\n/).forEach(l=>{const [d,v,w]=l.split(/[,\t]/).map(s=>s?.trim());if(!/^\d{4}-\d{2}-\d{2}$/.test(d||''))return;const o=ST.daily[d]||{};if(v)o.visit=+v.replace(/[^\d]/g,'');if(w)o.views=+w.replace(/[^\d]/g,'');ST.daily[d]=o;n++});save();fBulk.value='';refresh();alert(n+'일 저장했어요')}
function renderSrcHist(){srcHist.innerHTML=ST.src.length?'<table><tr><th>기간</th><th class="num">검색</th><th class="num">블로그·홈피드</th><th class="num">SNS·외부</th><th class="num">기타</th><th></th></tr>'+ST.src.map((s,i)=>`<tr><td>${esc(s.label||s.saved)}</td><td class="num">${fmt(s.search)}%</td><td class="num">${fmt(s.feed)}%</td><td class="num">${fmt(s.sns)}%</td><td class="num">${fmt(s.etc)}%</td><td><button class="btn sm del" onclick="ST.src.splice(${i},1);save();renderSrcHist();refresh()">삭제</button></td></tr>`).join('')+'</table>':''}
function saveSrc(){ST.src.push({label:sLabel.value.trim(),saved:TODAY,search:nv('sSearch'),feed:nv('sFeed'),sns:nv('sSns'),etc:nv('sEtc')});save();['sLabel','sSearch','sFeed','sSns','sEtc'].forEach(i=>document.getElementById(i).value='');renderSrcHist();refresh()}
function renderKwHist(){kwHist.innerHTML=ST.kw.map((k,i)=>`<div class="evl"><b style="flex:0 0 auto">${esc(k.label||k.saved)}</b><span class="note" style="flex:1">${k.items.slice(0,5).map(x=>esc(x.kw)).join(', ')}${k.items.length>5?' 외 '+(k.items.length-5)+'개':''}</span><button class="btn sm del" onclick="ST.kw.splice(${i},1);save();renderKwHist();refresh()">삭제</button></div>`).join('')}
function saveKw(){const items=kText.value.split(/\n/).map(l=>{const m=l.split(/[,\t]/);return {kw:(m[0]||'').trim(),n:+(m[1]||'').replace(/[^\d]/g,'')||0}}).filter(i=>i.kw);if(!items.length)return alert('키워드를 넣어주세요');items.sort((a,b)=>b.n-a.n);ST.kw.push({label:kLabel.value.trim(),saved:TODAY,items});save();kText.value='';kLabel.value='';renderKwHist();refresh()}
function renderEv(){evList.innerHTML=ST.events.length?[...ST.events].map((e,i)=>({...e,i})).sort((a,b)=>a.date<b.date?1:-1).map(e=>`<div class="evl"><b>${e.date}</b><span style="flex:1">${esc(e.memo)}</span><button class="btn sm del" onclick="ST.events.splice(${e.i},1);save();renderEv();refresh()">삭제</button></div>`).join(''):'<div class="empty">아직 메모가 없어요</div>'}
function saveEv(){if(!eDate.value||!eMemo.value.trim())return alert('날짜와 메모를 넣어주세요');ST.events.push({date:eDate.value,memo:eMemo.value.trim()});save();eMemo.value='';renderEv();refresh()}
function saveSet(){ST.set={week:nv('tWeek')||3,share:nv('tShare')||70,visit:nv('tVisit')||150};save();refresh();alert('설정 저장했어요')}
function exportData(){const b=new Blob([JSON.stringify(ST,null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='bakka-dashboard-입력값-'+TODAY+'.json';a.click()}
function importData(inp){const f=inp.files[0];if(!f)return;f.text().then(t=>{try{const o=JSON.parse(t);ST=Object.assign(ST,o);norm();save().then(()=>{alert('불러왔어요');closeModal();refresh()})}catch(e){alert('파일을 읽지 못했어요')}})}
function resetData(){if(confirm('직접 입력한 값을 모두 지울까요? (자동 수집 데이터는 그대로예요)')){ST={theme:ST.theme};norm();DATA.visitors.forEach(v=>{if(!v.partial)ST.autoV[v.date]=v.cnt});save();closeModal();refresh()}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();closeFeed()}});

const RENDER={overview:rOverview,feed:rFeed,visit:rVisit,seo:rSeo,posts:rPosts,cal:rCal};
go((location.hash||'#overview').slice(1)||'overview');
