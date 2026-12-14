const DATA = __DATA__;
const GROUP_OF={'국내여행 더보기':'여행','해외여행 더보기':'여행','묵어봄':'여행','리빙':'리빙','요리 더보기':'리빙','맛집 더보기':'맛집'};
const GROUPS=['여행','리빙','맛집','기타'];
const GCOL={};const cv=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
let TODAY=new Date(Date.now()+9*36e5).toISOString().slice(0,10);
let DAT=DATA.checkedAt;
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
const DOG_RE=/애견|강아지|반려견|반려동물|펫|댕댕|멍멍이|사탕이/;
const toPost=p=>{const dog=DOG_RE.test(p.title+' '+(p.tags||[]).join(' ')+' '+p.cat);return {...p,g:GROUP_OF[p.cat]||'기타',m:p.date.slice(0,7),dog,dk:dog?(p.cat.includes('사탕이')?'케어':'동반'):null}};
const POSTS=DATA.posts.map(toPost);
const dogMark=p=>p.dog?` <span class="badge g-여행 dog" title="애견${p.dk}">🐶 ${p.dk}</span>`:'';
const SEO=POSTS.filter(p=>p.kwSrc==='tag'&&p.kw&&!p.pending);
const PEND=POSTS.filter(p=>p.pending);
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
  ovDesc.innerHTML=`${esc(DATA.blog.name)} · 마지막 자동 업데이트 <b>${DATA.updatedAt||DAT}</b> (아침·밤 자동 갱신 · 발행 후 수동 동기화 가능)`;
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
  const miss=missList();if(miss.length)chips.push(['r',`🚨 누락 의심 새 글 ${miss.length}개 (검색 노출 탭 확인)`]);
  const downs=SEO.filter(p=>trend(p).d<=-5);if(downs.length)chips.push(['y',`📉 순위가 5계단 이상 떨어진 글 ${downs.length}개`]);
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
  rDog();
  tRecent.innerHTML='<tr><th>날짜</th><th>주제</th><th>카테고리</th><th>제목</th><th class="num">공감</th><th class="num">댓글</th><th>키워드 순위</th></tr>'+POSTS.slice(0,8).map(p=>`<tr><td>${p.date}</td><td>${gBadge(p.g)}</td><td class="note">${esc(p.cat)}</td><td><a class="ttl" href="${p.url}" target="_blank">${esc(p.title)}</a>${dogMark(p)}</td><td class="num">${p.s}</td><td class="num">${p.c}</td><td>${p.kw&&!p.pending?`<span class="badge ${rankCls(p.kwRank)}">${rankTxt(p.kwRank)}</span>`:'-'}</td></tr>`).join('');
}


// ===== 공통: 순위 추이·누락·애견동반 =====
const R31=r=>r==null?31:r;
function trend(p){const h=p.rh||[];if(h.length<2)return {d:0,txt:'<span class="tr-same">-</span>'};const a=R31(h.at(-2)[1]),b=R31(h.at(-1)[1]);const d=a-b;return {d,txt:d>0?`<span class="tr-up">▲${d}</span>`:d<0?`<span class="tr-down">▼${-d}</span>`:'<span class="tr-same">—</span>'}}
function spark(p){const h=(p.rh||[]).slice(-14);if(h.length<2)return '<span class="note">기록 쌓는 중</span>';const w=70,hh=20,xs=i=>2+i*(w-4)/(h.length-1),ys=r=>2+(R31(r)-1)*(hh-4)/30;const d=h.map((x,i)=>(i?'L':'M')+xs(i).toFixed(1)+' '+ys(x[1]).toFixed(1)).join(' ');return `<svg class="spark" width="${w}" height="${hh}"><path d="${d}" fill="none" stroke="${cv('--ch-line')}" stroke-width="1.6"/><circle cx="${xs(h.length-1)}" cy="${ys(h.at(-1)[1])}" r="2.2" fill="${cv('--ch-line')}"/></svg>`}
function missList(){return SEO.filter(p=>dDiff(DAT,p.date)>=1&&dDiff(DAT,p.date)<=14&&p.titleRank!==1)}
const srcBadge=s=>s==='tag'?'<span class="src tag">첫 해시태그</span>':'<span class="src">확인 필요</span>';
function rDog(){
  const grp=[['동반',POSTS.filter(p=>p.dk==='동반')],['케어',POSTS.filter(p=>p.dk==='케어')],['그 외',POSTS.filter(p=>!p.dog)]];
  const st=L=>{const s=L.filter(p=>p.kw&&!p.pending);return {n:L.length,n90:L.filter(p=>dDiff(TODAY,p.date)<90).length,s:L.length?avg(L.map(p=>p.s)):null,c:L.length?avg(L.map(p=>p.c)):null,t10:s.length?pct(s.filter(p=>p.kwRank&&p.kwRank<=10).length,s.length):null,ns:s.length}};
  const S=grp.map(([l,L])=>[l,st(L)]);const o=S[2][1],d=S[0][1];
  const cmp=(a,b)=>a==null||b==null||!b?'':a>=b?` <span class="up">(${Math.round((a/b-1)*100)}%↑)</span>`:` <span class="down">(${Math.round((1-a/b)*100)}%↓)</span>`;
  const top=POSTS.filter(p=>p.dog).sort((a,b)=>b.s-a.s).slice(0,5);
  dogBox.innerHTML=`<div class="grid g2"><div><table><tr><th>구분</th><th class="num">글 수</th><th class="num">최근 90일</th><th class="num">평균 공감</th><th class="num">평균 댓글</th><th class="num">키워드 10위 안</th></tr>${S.map(([l,x])=>`<tr><td><b>${l==='그 외'?l:'🐶 '+l}</b></td><td class="num">${x.n}</td><td class="num">${x.n90}</td><td class="num">${x.s==null?'-':x.s.toFixed(1)}${l==='동반'?cmp(x.s,o.s):''}</td><td class="num">${x.c==null?'-':x.c.toFixed(1)}</td><td class="num">${x.t10==null?'-':x.t10+'%'} <span class="note">(${x.ns}개 중)</span></td></tr>`).join('')}</table>
  <p class="note" style="margin-top:10px">애견동반은 리빙·여행과 겹치면서 경쟁이 덜한 틈새예요. 동반 글이 '그 외'보다 공감·노출이 좋으면 비중을 늘려볼 만해요.</p></div>
  <div><p class="note" style="margin:0 0 6px"><b>공감 많은 애견 글 TOP 5</b></p>${top.map(p=>`<div class="evl"><span class="note">${p.date}</span><a class="ttl" style="flex:1;max-width:none" href="${p.url}" target="_blank">${esc(p.title)}</a><b>♥ ${p.s}</b></div>`).join('')||'<div class="empty">아직 없어요</div>'}</div></div>`;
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
  // 구독자
  const sm={...(DATA.subsHist||{})};Object.entries(ST.daily).forEach(([d,o])=>{if(o.subs)sm[d]=o.subs});const sd=Object.keys(sm).sort();
  const sv=d=>{const k=sd.filter(x=>x<=d).at(-1);return k?sm[k]:null};const cur=sd.length?sm[sd.at(-1)]:DATA.blog.subscribers;
  const dl=n=>{const b=sv(dAdd(sd.at(-1)||TODAY,-n));return b==null||!sd.length||sd[0]>dAdd(sd.at(-1),-n)?null:cur-b};
  const sg=v=>v==null?'-':(v>=0?'+':'')+v+'명';
  subKpis.innerHTML=[kpi('현재 구독자',fmt(cur)+'명',sd.length?sd.at(-1)+' 기준':''),kpi('7일 변화',sg(dl(7)),dl(7)==null?'기록이 7일 쌓이면 보여요':''),kpi('30일 변화',sg(dl(30)),dl(30)==null?'기록이 30일 쌓이면 보여요':''),kpi('기록',sd.length+'일',sd.length?sd[0]+'부터':'')].join('');
  if(sd.length){const days=[];for(let d=sd[0];d<=sd.at(-1);d=dAdd(d,1))days.push(d);
    mk('cSubs',{data:{labels:days,datasets:[{type:'line',label:'구독자',data:days.map(d=>sm[d]??null),borderColor:cv('--ch-line'),backgroundColor:cv('--ch-fill'),spanGaps:true,tension:.3,pointRadius:3,yAxisID:'y'},{type:'bar',label:'발행 글',data:days.map(d=>POSTS.filter(p=>p.date===d).length),backgroundColor:cv('--c-리빙'),borderRadius:4,yAxisID:'y1'}]},options:{maintainAspectRatio:false,scales:{x:{ticks:dateTick,grid:{display:false}},y:{position:'left'},y1:{position:'right',beginAtZero:true,suggestedMax:3,ticks:{precision:0},grid:{display:false}}},plugins:{legend:{position:'bottom'}}},plugins:[evPlugin]})}
  const evOf=d=>ST.events.filter(e=>e.date===d).map(e=>esc(e.memo)).join(', ');
  tDaily.innerHTML='<tr><th>날짜</th><th>요일</th><th class="num">방문자</th><th class="num">조회수</th><th class="num">평균 사용(초)</th><th class="num">재방문율</th><th class="num">구독자</th><th>이벤트 메모</th></tr>'+[...all].reverse().map(x=>{const o=ST.daily[x.date]||{};return `<tr><td>${x.date}</td><td>${W[dow(x.date)]}</td><td class="num">${fmt(x.visit)}</td><td class="num">${fmt(o.views)}</td><td class="num">${fmt(o.time)}</td><td class="num">${o.revisit!=null?o.revisit+'%':'-'}</td><td class="num">${fmt(o.subs)}</td><td class="note">${evOf(x.date)}</td></tr>`}).join('');
}

// ===== 검색 노출 =====
let seoF='all';
function rSeo(){
  const t10=SEO.filter(p=>p.kwRank&&p.kwRank<=10),t30=SEO.filter(p=>p.kwRank),tOk=SEO.filter(p=>p.titleRank===1);
  const ups=SEO.filter(p=>trend(p).d>0),dns=SEO.filter(p=>trend(p).d<0);
  seoDesc.innerHTML=`${DATA.rankedAt||'순위 확인 대기'} 기준, 최근 180일 글 ${SEO.length}개를 발행 시 등록한 <b>첫 번째 해시태그 그대로</b> 네이버 블로그 탭에서 검색한 순위예요. 제목 추정·수동 지정은 사용하지 않아요. ${DATA.keywordSince||DAT}부터 새 기준으로 통일해 다시 기록해요.`;
  seoKpis.innerHTML=[kpi('키워드 10위 안',t10.length+'개',pct(t10.length,SEO.length)+'%'),kpi('키워드 30위 안',t30.length+'개',pct(t30.length,SEO.length)+'%'),kpi('제목 검색 1위',tOk.length+'개',(SEO.length-tOk.length)+'개는 1위가 아님'),kpi('직전 확인 대비',`<span class="up">▲${ups.length}</span> <span class="down">▼${dns.length}</span>`,'순위가 오른 글 / 떨어진 글')].join('');
  const miss=missList();
  missBox.innerHTML=(miss.length?miss.map(p=>`<div class="evl"><span class="badge b-out">누락 의심</span><span class="note">${p.date}</span><a class="ttl" style="flex:1;max-width:none" href="${p.url}" target="_blank">${esc(p.title)}</a><span class="note">제목 ${rankTxt(p.titleRank)}</span></div>`).join(''):'<div class="empty" style="padding:16px">검사 완료된 최근 14일 글에서는 제목 검색 누락 의심이 없어요.</div>')+(PEND.length?PEND.map(p=>`<div class="evl"><span class="badge b-mid">${p.noKeyword?(p.tagStatus==='none'?'등록 태그 없음':'태그 조회 대기'):'순위 확인 대기'}</span><span class="note">${p.date}</span><span class="ttl" style="flex:1;max-width:none">${esc(p.title)}</span></div>`).join(''):'')+'<p class="note" style="margin-top:8px">태그가 없는 글은 키워드 순위를 계산하지 않아요. 조회 실패는 태그 없음과 구분해 재확인해요. 빠른 동기화 후 순위 확인 대기인 글은 정기 순위 검사 때 확인해요. 누락은 발행 직후엔 정상일 수 있어요.</p>';
  const sdd=Object.keys(DATA.seoDaily||{}).sort();
  if(sdd.length){const days=[];for(let d=sdd[0];d<=sdd.at(-1);d=dAdd(d,1))days.push(d);const g=(d,k)=>DATA.seoDaily[d]?.[k]??null;
    mk('cSeo',{type:'line',data:{labels:days,datasets:[{label:'10위 안',data:days.map(d=>g(d,'top10')),borderColor:cv('--ch-line'),spanGaps:true,tension:.3,pointRadius:3},{label:'30위 안',data:days.map(d=>g(d,'top30')),borderColor:cv('--ch-line2'),spanGaps:true,tension:.3,pointRadius:3},{label:'제목 1위',data:days.map(d=>g(d,'title1')),borderColor:cv('--c-맛집'),spanGaps:true,tension:.3,pointRadius:3}]},options:{maintainAspectRatio:false,scales:{x:{ticks:dateTick,grid:{display:false}},y:{beginAtZero:true}},plugins:{legend:{position:'bottom'}}},plugins:[evPlugin]})}
  const F=[['all','전체'],['top','10위 안'],['mid','11~30위'],['out','30위 밖'],['up','▲ 상승'],['down','▼ 하락'],['notitle','제목 1위 아님'],['dog','🐶 애견동반'],['여행','여행'],['리빙','리빙'],['맛집','맛집'],['기타','기타']];
  seoFilter.innerHTML=F.map(([k,l])=>`<button class="btn sm ${seoF===k?'on':''}" onclick="seoF='${k}';rSeo()">${l}</button>`).join(' ');
  const L=SEO.filter(p=>seoF==='all'||(seoF==='top'&&p.kwRank&&p.kwRank<=10)||(seoF==='mid'&&p.kwRank>10)||(seoF==='out'&&!p.kwRank)||(seoF==='up'&&trend(p).d>0)||(seoF==='down'&&trend(p).d<0)||(seoF==='notitle'&&p.titleRank!==1)||(seoF==='dog'&&p.dog)||p.g===seoF);
  const q=s=>'https://search.naver.com/search.naver?ssc=tab.blog.all&query='+encodeURIComponent(s);
  tSeo.innerHTML='<tr><th>발행일</th><th>주제</th><th>제목</th><th>첫 번째 해시태그</th><th>키워드 순위</th><th>변화</th><th>추이</th><th>제목 순위</th><th>다른 글</th><th></th></tr>'+(L.map(p=>`<tr><td>${p.date}</td><td>${gBadge(p.g)}</td><td><a class="ttl" style="max-width:340px" href="${p.url}" target="_blank">${esc(p.title)}</a>${dogMark(p)}</td><td style="white-space:nowrap">${esc(p.kw)}${srcBadge(p.kwSrc)}<div class="note">확인 ${esc(p.rankAt||'-')}</div></td><td><span class="badge ${rankCls(p.kwRank)}">${rankTxt(p.kwRank)}</span></td><td>${trend(p).txt}</td><td>${spark(p)}</td><td><span class="badge ${p.titleRank===1?'b-top':rankCls(p.titleRank)}">${rankTxt(p.titleRank)}</span></td><td>${p.otherRank?p.otherRank+'위':'-'}</td><td><a class="btn sm" href="${q(p.kw)}" target="_blank">검색</a></td></tr>`).join('')||'<tr><td colspan="10"><div class="empty">해당하는 글이 없어요</div></td></tr>');
}

// ===== 글별 성과 =====
let pSort='date',pDir=-1;
pY.innerHTML='<option value="">전체 기간</option>'+[...new Set(POSTS.map(p=>p.date.slice(0,4)))].map(y=>`<option>${y}</option>`).join('');
function sortBy(k){if(pSort===k)pDir*=-1;else{pSort=k;pDir=-1}rPosts()}
function rPosts(){
  rPattern();
  const y=pY.value,g=pG.value,qq=pQ.value.trim().toLowerCase();
  const L=POSTS.filter(p=>(!y||p.date.startsWith(y))&&(!g||(g==='dog'?p.dog:p.g===g))&&(!qq||p.title.toLowerCase().includes(qq))).sort((a,b)=>{const A=a[pSort],B=b[pSort];return (A>B?1:A<B?-1:0)*pDir});
  const sum=k=>L.reduce((s,p)=>s+(p[k]||0),0);const best=[...L].sort((a,b)=>b.s-a.s)[0];
  const gAvg=GROUPS.map(gg=>{const x=L.filter(p=>p.g===gg);return [gg,x.length?(avg(x.map(p=>p.s))).toFixed(1):'-']});
  pKpis.innerHTML=[kpi('글 수',L.length+'개',`전체 ${POSTS.length}개`),kpi('평균 공감',L.length?(sum('s')/L.length).toFixed(1):'-','댓글 평균 '+(L.length?(sum('c')/L.length).toFixed(1):'-')),kpi('주제별 평균 공감',gAvg.map(([a,b])=>`<span style="font-size:13px;margin-right:6px">${a} ${b}</span>`).join(''),''),kpi('공감 최다',best?best.s+'개':'-',best?esc(best.title).slice(0,26)+'…':'')].join('');
  const th=(k,l,c='')=>`<th class="s ${c}" onclick="sortBy('${k}')">${l}${pSort===k?(pDir<0?' ▼':' ▲'):''}</th>`;
  tPosts.innerHTML='<tr>'+th('date','날짜')+th('g','주제')+th('cat','카테고리')+th('title','제목')+th('s','공감','num')+th('c','댓글','num')+th('thumb','사진','num')+'</tr>'+(L.map(p=>`<tr><td>${p.date}</td><td>${gBadge(p.g)}</td><td class="note">${esc(p.cat)}</td><td><a class="ttl" href="${p.url}" target="_blank">${esc(p.title)}</a>${dogMark(p)}</td><td class="num">${p.s}</td><td class="num">${p.c}</td><td class="num">${p.thumb||'-'}</td></tr>`).join('')||'<tr><td colspan="7"><div class="empty">해당하는 글이 없어요</div></td></tr>');
}

// ===== 잘 되는 글 패턴 =====
let patR=365;
function rPattern(){
  patRange.innerHTML=[[365,'최근 1년'],[180,'최근 6개월'],[0,'전체']].map(([n,l])=>`<button class="btn sm ${patR===n?'on':''}" onclick="patR=${n};rPattern()">${l}</button>`).join(' ');
  const P=POSTS.filter(p=>!patR||dDiff(TODAY,p.date)<patR);
  const tl=p=>p.title.length;
  const DIMS=[
    ['제목 길이',[['~25자',p=>tl(p)<=25],['26~35자',p=>tl(p)>25&&tl(p)<=35],['36~45자',p=>tl(p)>35&&tl(p)<=45],['46자~',p=>tl(p)>45]]],
    ['사진 수',[['~10장',p=>p.thumb<=10],['11~20장',p=>p.thumb>10&&p.thumb<=20],['21~30장',p=>p.thumb>20&&p.thumb<=30],['31장~',p=>p.thumb>30]]],
    ['발행 요일',W.map((w,i)=>[w+'요일',p=>dow(p.date)===i])],
    ['발행 시간',[['새벽 0~6시',p=>p.h!=null&&p.h<6],['오전 6~12시',p=>p.h>=6&&p.h<12],['오후 12~18시',p=>p.h>=12&&p.h<18],['저녁 18~24시',p=>p.h>=18]]],
    ['주제',GROUPS.map(g=>[g,p=>p.g===g])],
    ['애견동반',[['🐶 동반',p=>p.dk==='동반'],['🐶 케어',p=>p.dk==='케어'],['그 외',p=>!p.dog]]],
  ];
  const best=[];
  patGrid.innerHTML=DIMS.map(([name,bs])=>{
    const rows=bs.map(([l,f])=>{const L=P.filter(f);const s=L.filter(p=>p.kw&&!p.pending);return {l,n:L.length,s:L.length?avg(L.map(p=>p.s)):null,c:L.length?avg(L.map(p=>p.c)):null,t:s.length?pct(s.filter(p=>p.kwRank&&p.kwRank<=10).length,s.length):null,ns:s.length}});
    const cand=rows.filter(r=>r.n>=3);const b=cand.length?cand.reduce((a,x)=>x.s>a.s?x:a):null;if(b)best.push([name,b.l]);
    return `<div><p class="note" style="margin:0 0 4px"><b>${name}</b></p><table><tr><th>조건</th><th class="num">글</th><th class="num">공감</th><th class="num">댓글</th><th class="num">10위 안</th></tr>${rows.map(r=>`<tr class="${r===b?'best':''}"><td>${r.l}</td><td class="num">${r.n}</td><td class="num">${r.s==null?'-':r.s.toFixed(1)}</td><td class="num">${r.c==null?'-':r.c.toFixed(1)}</td><td class="num">${r.t==null?'-':r.t+'%'}</td></tr>`).join('')}</table></div>`}).join('');
  patSum.innerHTML=P.length?`<span class="chip g">공감이 가장 높았던 조건 → ${best.map(([a,b])=>`${a} <b>${b}</b>`).join(' · ')}</span><span class="chip b">분석한 글 ${P.length}개 · 공감·댓글은 지금 시점 누적값이라 오래된 글이 조금 유리해요</span>`:'';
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
const SEASON={
 1:[['여행','겨울 온천·스파 여행','온천 · 겨울 · 커플/애견동반'],['여행','눈꽃·겨울 풍경 여행지','설경 · 당일치기 · 수도권 근교'],['여행','설 연휴 국내여행 코스','연휴 · 가족 · 1박 2일'],['리빙','새해 정리수납·비우기','정리 · 신혼집 · 수납템'],['리빙','난방비 아끼는 겨울 살림템','난방 · 절약 · 실사용 후기']],
 2:[['여행','설 연휴 가볼 만한 곳','연휴 · 실내 · 가족'],['여행','겨울 축제·실내 데이트 코스','축제 · 데이트 · 실내'],['여행','봄 여행 미리 예약 팁','얼리버드 · 숙소 · 항공'],['리빙','이사·신혼 준비 체크리스트','이사 · 혼수 · 가전'],['리빙','결로·곰팡이 관리법','겨울 · 결로 · 청소']],
 3:[['여행','벚꽃 명소 (개화 예상일)','벚꽃 · 지역 · 개화 시기'],['여행','봄 나들이 애견동반 카페','봄 · 애견동반 · 카페'],['리빙','봄맞이 대청소 루틴','청소 · 체크리스트 · 세제'],['리빙','미세먼지 대비 살림템','공기청정 · 환기 · 필터'],['리빙','이사 후 집 꾸미기','신혼집 · 인테리어 · 소품']],
 4:[['여행','벚꽃·튤립·유채꽃 축제','꽃축제 · 주말 · 주차 팁'],['여행','봄 캠핑·피크닉 장소','피크닉 · 준비물 · 애견동반'],['리빙','계절 옷·이불 정리','옷장 정리 · 압축팩 · 수납'],['리빙','베란다·홈가드닝','식물 · 초보 · 베란다'],['여행','5월 연휴 여행 미리 계획','연휴 · 예약 · 가족']],
 5:[['여행','가정의 달 가족 여행지','부모님 · 효도여행 · 1박'],['여행','연휴 호캉스 추천','호캉스 · 할인 · 애견동반 호텔'],['여행','장미·초여름 축제','축제 · 사진 명소 · 주말'],['리빙','어버이날 선물·살림템','선물 · 부모님 · 실사용'],['리빙','여름 가전 미리 사기','에어컨 · 제습기 · 할인 시기']],
 6:[['여행','여름휴가 미리 계획','휴가 · 얼리버드 · 국내/해외'],['여행','수국 명소','수국 · 제주 · 6월'],['리빙','에어컨 청소·필터 관리','에어컨 · 셀프 청소 · 전기세'],['리빙','장마 대비 제습·빨래','장마 · 제습 · 빨래 건조'],['여행','실내 데이트 코스','비 오는 날 · 실내 · 원데이클래스']],
 7:[['여행','국내 바다·계곡 휴가지','휴가 · 바다 · 애견동반'],['여행','해외여행 준비물 체크리스트','준비물 · 환전 · 유심'],['여행','애견동반 여름 여행지','애견동반 · 숙소 · 수영장'],['리빙','냉방비 아끼는 법','전기세 · 에어컨 · 절약'],['리빙','여름 침구·쿨매트','침구 · 쿨링 · 실사용']],
 8:[['여행','늦은 휴가·호캉스','호캉스 · 할인 · 8월 말'],['여행','실내 데이트·전시','전시 · 실내 · 더위 피하기'],['리빙','추석 선물 미리 준비','선물세트 · 가성비 · 예약'],['리빙','여름 벌레·곰팡이 관리','벌레 · 곰팡이 · 청소'],['여행','가을 여행 미리 예약','단풍 · 숙소 · 얼리버드']],
 9:[['여행','추석 연휴 여행 코스','연휴 · 근교 · 가족'],['여행','가을 캠핑·억새 명소','억새 · 캠핑 · 9월'],['리빙','환절기 침구 교체','이불 · 세탁 · 계절 교체'],['리빙','명절 음식·정리 팁','명절 · 정리 · 보관'],['여행','가을 등산 초보 코스','등산 · 준비물 · 초보']],
 10:[['여행','단풍 명소 (시기별)','단풍 · 절정 시기 · 주차'],['여행','등산 준비물·하산 팁','등산 · 우중산행 · 무릎'],['여행','가을 축제·제주 여행','축제 · 제주 · 드라이브'],['리빙','김장·겨울 준비','김장 · 보관 · 살림'],['리빙','난방 기구 점검·추천','난방 · 전기요 · 안전']],
 11:[['여행','은행나무·늦단풍 명소','은행나무 · 실시간 · 11월'],['여행','겨울 온천 여행','온천 · 데이트 · 수도권'],['여행','연말 여행·호캉스 예약','연말 · 호텔 · 얼리버드'],['리빙','블랙프라이데이 가전 쇼핑','가전 · 할인 · 혼수'],['리빙','겨울 이불·난방템','이불 · 난방 · 실사용']],
 12:[['여행','크리스마스 데이트·호캉스','크리스마스 · 호텔 · 데이트'],['여행','해돋이 명소','새해 · 일출 · 1박'],['여행','겨울 온천·스파','온천 · 겨울 · 애견동반'],['리빙','연말 대청소·정리','대청소 · 비우기 · 수납'],['리빙','크리스마스 홈데코','홈데코 · 트리 · 소품']],
};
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
  const cm=+TODAY.slice(5,7),nm=cm%12+1;
  season.innerHTML=[[cm,'이번 달'],[nm,'다음 달 (지금 준비하면 좋아요)']].map(([m,l])=>`<div><p class="note" style="margin:0 0 4px"><b>${m}월 · ${l}</b></p>${SEASON[m].map(([g,t,s],i)=>`<div class="idea">${gBadge(g)}<div>${t}<small>${s}</small></div><button class="btn sm" onclick="openFeed(null,null,SEASON[${m}][${i}])">+ 계획</button></div>`).join('')}</div>`).join('');
  tips.innerHTML=CHECKS.map(([k,t,s],n)=>`<div class="tip"><b>${n+1}</b><div>${t}<small>${s}</small></div></div>`).join('');
}
let feedEdit=null;
function openFeed(id,date,pre){feedEdit=id?ST.feed.find(i=>i.id===id):null;const it=feedEdit||{date:date||TODAY,g:pre?pre[0]:'여행',status:'아이디어',feed:'미확인',checks:{},sub:pre?pre[1]+' · '+pre[2]:''};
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

// ===== 업데이트 상태 점검 → 팝업 =====
const REPO='qkrgkdus0518/bakka-dash';
function showHealth(msgs){
  if(!msgs.length)return;
  const key=TODAY+'|'+msgs.join('|');if(ST.healthHide===key)return;
  const m=document.createElement('div');m.className='modal on';m.id='hmodal';
  m.innerHTML=`<div class="mbox" style="width:min(520px,100%)"><h3 style="margin:0 0 10px;color:var(--r-fg)">⚠️ 자동 업데이트에 문제가 있어요</h3>
   <div style="background:var(--r-bg);border:1px solid var(--r-bd);border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.8">${msgs.map(x=>'· '+esc(x)).join('<br>')}</div>
   <p class="note" style="margin:12px 0 0">네이버 구조가 바뀌었거나 일시적인 오류일 수 있어요.<br>1) <a href="https://github.com/${REPO}/actions/workflows/update.yml" target="_blank" style="color:var(--accent2)">GitHub Actions</a>에서 <b>Run workflow</b>를 한 번 눌러 다시 실행해 보세요.<br>2) 그래도 계속 뜨면 Aside에 <b>"대시보드 업데이트 고쳐줘"</b>라고 말해주세요.</p>
   <div style="display:flex;gap:8px;margin-top:16px;align-items:center"><label class="note" style="flex:1;display:flex;gap:6px;align-items:center"><input type="checkbox" id="hHide">오늘은 이 알림 그만 보기</label><button class="btn pri" id="hOk">확인</button></div></div>`;
  document.body.appendChild(m);
  hOk.onclick=()=>{if(hHide.checked){ST.healthHide=key;save()}m.remove()};
}
async function checkHealth(){
  const msgs=(DATA.warnings||[]).map(w=>'일부 데이터 수집 실패: '+w);
  const up=DATA.updatedAt?new Date(DATA.updatedAt.replace(' ','T')+':00+09:00'):null;
  let failed=false;
  try{
    const ctl=new AbortController();setTimeout(()=>ctl.abort(),6000);
    const j=await (await fetch(`https://api.github.com/repos/${REPO}/actions/runs?per_page=5`,{signal:ctl.signal})).json();
    const runs=(j.workflow_runs||[]).filter(r=>r.status==='completed');
    const last=runs[0];
    if(last&&last.conclusion!=='success'&&up&&new Date(last.run_started_at||last.created_at)>new Date(up.getTime()+60*1000)){
      failed=true;const t=new Date(new Date(last.run_started_at||last.created_at).getTime()+9*36e5).toISOString().slice(0,16).replace('T',' ');
      msgs.unshift(`가장 최근 자동 업데이트(${t})가 실패했어요. 지금 보이는 건 ${DATA.updatedAt} 데이터예요.`);
    }
  }catch(e){}
  if(up&&!failed){const hrs=(Date.now()-up)/36e5;if(hrs>18)msgs.unshift(`자동 업데이트가 ${Math.floor(hrs)}시간째 멈춰 있어요 (마지막 ${DATA.updatedAt}). GitHub 자동 실행이 꺼졌을 수 있어요.`)}
  showHealth(msgs);
}
setTimeout(checkHealth,400);
const RENDER={overview:rOverview,feed:rFeed,visit:rVisit,seo:rSeo,posts:rPosts,cal:rCal};
go((location.hash||'#overview').slice(1)||'overview');

// ===== 원클릭 최신 데이터 동기화 =====
(() => {
  const API='https://api.github.com/repos/'+REPO;
  const AUTH='bakkaDash.syncAuth.v1', PENDING='bakkaDash.syncPending.v1';
  const workflow='https://github.com/'+REPO+'/actions/workflows/update.yml';
  let busy=false, token='', pending=null;
  const bar=document.createElement('div');
  bar.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 16px';
  bar.innerHTML='<button class="btn pri" id="syncNow">최신 데이터 동기화</button><button class="btn" id="syncSettings">동기화 연결 설정</button><span class="note" id="syncStatus" role="status" aria-live="polite">최신 글·공감·댓글·방문자를 갱신해요. 검색 순위는 정기 검사 기준이에요.</span>';
  document.getElementById('ovDesc').after(bar);
  const btn=bar.querySelector('#syncNow'), status=bar.querySelector('#syncStatus');
  const setStatus=t=>status.textContent=t;
  function setBusy(v){busy=v;btn.disabled=v;btn.textContent=v?'동기화 중…':'최신 데이터 동기화'}
  async function api(endpoint,options={}){
    const response=await fetch(API+endpoint,{...options,headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',Authorization:'Bearer '+token,...(options.body?{'Content-Type':'application/json'}:{})},signal:AbortSignal.timeout(15000)});
    if(!response.ok){if(response.status===401)throw Error('연결 인증이 만료됐어요. 연결 설정에서 다시 등록해 주세요.');if(response.status===403||response.status===404)throw Error('저장소 선택과 Actions 읽기·쓰기 권한을 확인해 주세요.');throw Error('GitHub 요청에 실패했어요 ('+response.status+'). 잠시 뒤 다시 시도해 주세요.');}
    return response.status===204?null:response.json();
  }
  async function readToken(){
    if(token)return token;
    const raw=localStorage.getItem(AUTH);if(!raw)return '';
    try{const obj=JSON.parse(raw);token=await _dec(_SK,obj.iv,obj.ct);return token}catch(e){throw Error('저장된 인증을 열지 못했어요. 연결 설정에서 다시 등록해 주세요.')}
  }
  async function storeToken(value){
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},_SK,_te.encode(value));
    localStorage.setItem(AUTH,JSON.stringify({iv:_b64(iv),ct:_b64(ct)}));
  }
  function settings(){
    if(document.getElementById('syncModal'))return;
    const modal=document.createElement('div');modal.className='modal on';modal.id='syncModal';
    modal.innerHTML=`<div class="mbox" style="width:min(580px,100%)"><div style="display:flex;align-items:center;gap:12px"><h3 style="flex:1;margin:0">원클릭 동기화 연결</h3><button class="btn" id="syncClose">닫기</button></div><p class="note" style="line-height:1.9">최초 한 번만 GitHub의 fine-grained 토큰을 연결해 주세요.<br>Resource owner: <b>qkrgkdus0518</b><br>Repository access: <b>Only select repositories → bakka-dash</b><br>Repository permissions: <b>Actions → Read and write</b>만 추가<br>만료 기간은 30일을 권장해요. 만료되면 다시 연결해 주세요.</p><p class="note"><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">GitHub에서 제한된 토큰 만들기</a></p><label for="syncToken">GitHub 연결 토큰</label><input id="syncToken" type="password" autocomplete="off" spellcheck="false" style="display:block;width:100%;margin:8px 0" placeholder="여기에만 입력하세요. 채팅에는 보내지 마세요."><p class="note">인증값은 이 브라우저에 대시보드 비밀번호로 암호화되어 저장돼요. 공개 코드·수집 기록·입력값 내보내기에는 포함되지 않아요. 같은 기기를 신뢰할 수 있을 때만 연결해 주세요.</p><div id="syncConnectMsg" class="note" role="status" aria-live="polite"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn pri" id="syncConnect">연결 저장</button><button class="btn del" id="syncDisconnect">이 브라우저 연결 해제</button></div></div>`;
    document.body.appendChild(modal);
    const input=modal.querySelector('#syncToken'), msg=modal.querySelector('#syncConnectMsg'), connect=modal.querySelector('#syncConnect');
    const close=()=>{input.value='';modal.remove()};
    modal.querySelector('#syncClose').onclick=close;
    modal.onclick=e=>{if(e.target===modal)close()};
    modal.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
    modal.querySelector('#syncDisconnect').onclick=()=>{if(busy){msg.textContent='진행 중인 동기화 확인이 끝난 뒤 해제해 주세요.';return}localStorage.removeItem(AUTH);token='';msg.textContent='이 브라우저의 연결을 해제했어요. GitHub에서도 토큰을 삭제하면 권한이 완전히 취소돼요.';setStatus('연결 설정이 필요해요.');};
    connect.onclick=async()=>{
      if(busy){msg.textContent='진행 중인 동기화 확인이 끝난 뒤 변경해 주세요.';return}
      const value=input.value.trim();if(!/^github_pat_[A-Za-z0-9_]+$/.test(value)){msg.textContent='이 저장소만 선택한 fine-grained 토큰을 입력해 주세요.';return}
      connect.disabled=true;const previous=token;token=value;
      try{await api('/actions/workflows/update.yml');await storeToken(value);input.value='';msg.textContent='연결됐어요. 이제 최신 데이터 동기화 버튼을 누르세요.';setStatus('원클릭 동기화 연결 완료.');}
      catch(e){token=previous;msg.textContent=e.message}
      finally{connect.disabled=false}
    };
    input.focus();
  }
  function savePending(){sessionStorage.setItem(PENDING,JSON.stringify(pending))}
  function clearPending(){pending=null;sessionStorage.removeItem(PENDING)}
  async function latestData(){
    const url=new URL(location.href);url.hash='';url.searchParams.set('_sync',Date.now());
    const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw Error('배포된 화면을 아직 불러오지 못했어요.');
    const html=await response.text();const doc=new DOMParser().parseFromString(html,'text/html');
    const enc=JSON.parse(doc.getElementById('enc').textContent);
    return window.__readLatestData(enc);
  }
  async function applyData(next){
    if(!next||next.blog?.id!==DATA.blog.id||!Array.isArray(next.posts)||!next.posts.length||!Array.isArray(next.visitors))throw Error('새 데이터 형식을 확인하지 못했어요.');
    Object.keys(DATA).forEach(k=>delete DATA[k]);Object.assign(DATA,next);
    TODAY=new Date(Date.now()+9*36e5).toISOString().slice(0,10);DAT=DATA.checkedAt;
    POSTS.splice(0,POSTS.length,...DATA.posts.map(toPost));
    SEO.splice(0,SEO.length,...POSTS.filter(p=>p.kwSrc==='tag'&&p.kw&&!p.pending));
    PEND.splice(0,PEND.length,...POSTS.filter(p=>p.pending));
    DATA.visitors.forEach(v=>{if(!v.partial)ST.autoV[v.date]=v.cnt});
    await save();refresh();if(DATA.warnings?.length)showHealth(DATA.warnings.map(w=>'일부 데이터 수집 실패: '+w));
  }
  async function poll(){
    if(!pending)return;
    if(Date.now()>(pending.waitUntil||pending.started+20*60*1000)){setBusy(false);setStatus('아직 완료되지 않았어요. 진행 확인 버튼으로 이어서 확인할 수 있어요.');btn.textContent='진행 확인';return}
    try{
      let run;
      if(pending.runId)run=await api('/actions/runs/'+pending.runId);
      else{const result=await api('/actions/workflows/update.yml/runs?event=workflow_dispatch&branch=main&per_page=30');run=result.workflow_runs?.find(r=>r.display_title?.includes(pending.requestId));if(run){pending.runId=run.id;pending.url=run.html_url;savePending()}}
      if(!run)setStatus('GitHub 실행 대기 중… 보통 몇 분 안에 반영돼요.');
      else if(run.status!=='completed')setStatus('최신 글·통계 수집 및 사이트 배포 중… ('+(run.status==='queued'?'대기':'실행 중')+')');
      else if(run.conclusion!=='success'){clearPending();setBusy(false);setStatus('동기화가 완료되지 않았어요 ('+run.conclusion+'). GitHub 실행 기록을 확인해 주세요.');return}
      else{
        setStatus('배포 완료. 최신 데이터를 확인하고 있어요…');
        const next=await latestData();
        // GitHub Pages CDN이 이전 파일을 반환하면 성공으로 표시하지 않음.
        if(String(next.buildId)===String(run.id)){
          await applyData(next);clearPending();setBusy(false);
          setStatus('동기화 완료 · '+DATA.updatedAt+' · 최신 글 '+(POSTS[0]?.date||'')+(DATA.warnings?.length?' · 일부 항목 수집 경고 있음':''));return;
        }
        setStatus('배포 완료. CDN에 최신 화면이 반영되기를 기다리고 있어요…');
      }
      setTimeout(poll,12000);
    }catch(e){
      if(/만료|권한|저장소 선택/.test(e.message)){setBusy(false);setStatus(e.message+' 진행 확인 버튼으로 이어서 확인해 주세요.');btn.textContent='진행 확인';return}
      setStatus('연결이 잠시 불안정해요. 재확인 중…');setTimeout(poll,15000);
    }
  }
  btn.onclick=async()=>{
    if(busy)return;
    try{
      if(!await readToken()){settings();return}
      if(pending){pending.waitUntil=Date.now()+20*60*1000;savePending();setBusy(true);poll();return}
      setBusy(true);setStatus('동기화 실행 요청 중…');
      pending={requestId:crypto.randomUUID(),started:Date.now()};savePending();
      try{await api('/actions/workflows/update.yml/dispatches',{method:'POST',body:JSON.stringify({ref:'main',inputs:{refresh_mode:'quick',request_id:pending.requestId}})})}
      catch(e){if(/만료|권한|저장소 선택|GitHub 요청/.test(e.message))clearPending();throw e}
      setStatus('동기화가 시작됐어요. 이 화면을 열어두면 완료 후 자동으로 반영돼요.');setTimeout(poll,3000);
    }catch(e){setBusy(false);setStatus(e.message+(pending?' 요청이 접수됐을 수 있어요. 진행 확인을 눌러 확인해 주세요.':''));if(pending)btn.textContent='진행 확인'}
  };
  bar.querySelector('#syncSettings').onclick=settings;
  const runs=document.createElement('a');runs.href=workflow;runs.target='_blank';runs.rel='noopener noreferrer';runs.className='note';runs.textContent='실행 기록';bar.appendChild(runs);
  try{pending=JSON.parse(sessionStorage.getItem(PENDING)||'null');if(pending){setBusy(true);readToken().then(t=>{if(t)poll();else{setBusy(false);setStatus('연결 설정 후 진행 확인을 눌러 주세요.');btn.textContent='진행 확인'}}).catch(e=>{setBusy(false);setStatus(e.message)})}}catch(e){clearPending()}
})();

