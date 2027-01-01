/* 夜一二組個人達成戰報 — 資料來自原站 data/*.js（由 tools/update.sh 同步），本檔只負責呈現 */
(function(){
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('zh-TW');
const pct=(a,t)=>t>0?(a/t*100).toFixed(1)+'%':'—';
const clamp=v=>Math.max(0,Math.min(100,v));
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

/* ---------- 期間與預估 ---------- */
/* 換月：原站還停在上個月、但日報或累計表已經有新月份時，用點名表的名單和日報組出新月份（NEW）。
   VM＝正在看已結算的月份；MONS＝上方的月份切換 */
const NM=window.NEWM||'',NEW=!!NM,VM=window.VM||'';
if(NEW)(()=>{const D0=window.DAILY||{},ks=[...Object.keys(D0),...(window.SNAPS||[]).map(s=>s.through)].filter(k=>k.slice(0,7)===NM).sort();
  const al=(window.STAFF&&STAFF.alias)||{},old=Object.fromEntries(data.people.map(p=>[p.name,p])),real=n=>Object.keys(old).find(k=>k===n||al[k]===n)||n,L=[],add=(n,g)=>{n=real(n);if(n&&!L.some(p=>p.name===n))L.push({id:(old[n]||{}).id||n,name:n,group:g,values:{}})};
  const sc=window.SCHED||{};(sc.R1||[]).forEach(r=>add(r[1],1));(sc.R2||[]).forEach(r=>add(r[1],2));
  Object.keys(D0).filter(k=>k.slice(0,7)===NM).forEach(k=>Object.keys(D0[k]).forEach(n=>add(n,(old[n]||{}).group||1)));
  (window.SNAPS||[]).filter(s=>s.through.slice(0,7)===NM).forEach(s=>Object.keys(s.non).forEach(n=>add(n,(old[n]||{}).group||1)));
  data.report={from:NM+'-01',through:ks[ks.length-1]};data.people=L;data.personalTargets={};people.length=0;
  salesPeople.splice(0,salesPeople.length,...L.map(p=>({id:p.id,name:p.name,group:p.group,tobacco:0,non:0,total:0,nonTarget:0,totalTarget:0})));
  const gt=(window.SNAPS||[]).filter(s=>s.gt&&s.through.slice(0,7)===NM).pop();[1,2].forEach(g=>{salesTargets[g]=gt?{non:gt.gt[g][0],total:gt.gt[g][1]}:{non:0,total:0}})})();
const rep=data.report;
const [Y,M,D]=rep.through.split('-').map(Number);
/* 日報常在還沒結完時截圖。前後兩天都有累計表的日子，以累計差為準更正日報；被改的人標 x，不顯示酒巧拆分 */
const FIXED={};
/* 個人目標以累計表為準（snap.js 的 tgt：[非菸, 含菸]），只列跟原站不同的人 */
(window.SNAPS||[]).forEach(s=>{if(s.tgt&&s.through.slice(0,7)===rep.through.slice(0,7))salesPeople.forEach(p=>{const t=s.tgt[p.name];if(t){p.nonTarget=t[0];p.totalTarget=t[1]}})});
(()=>{const D0=window.DAILY||{},S=(window.SNAPS||[]).filter(s=>s.through.slice(0,7)===rep.through.slice(0,7)).sort((p,q)=>p.through<q.through?-1:1);
  S.forEach((b,i)=>{const p=S[i-1],k=b.through,day=D0[k];if(!p||!day||Number(k.slice(8))-Number(p.through.slice(8))!==1)return;
    Object.keys(b.non).forEach(n=>{if(p.non[n]==null)return;const r=day[n]||[0,0,0],c=b.non[n]-p.non[n],t=b.tot&&p.tot&&p.tot[n]!=null?b.tot[n]-p.tot[n]:r[0]-r[1]-r[2]+c;
      if(c===r[1]+r[2]&&t===r[0])return;const e=c===r[1]+r[2]?[t,r[1],r[2]]:[t,0,c];if(c!==r[1]+r[2])e.x=1;day[n]=e;FIXED[k]=(FIXED[k]||0)+1})})})();
const monthDays=new Date(Date.UTC(Y,M,0)).getUTCDate();
const remain=Math.max(0,monthDays-D);
const proj=a=>a/D*monthDays;                       // 月底預估（日曆天線性推估）
const perDay=(gap)=>remain>0?Math.ceil(gap/remain):null;
const md=s=>s.slice(5).replace('-','/');
const GN={1:'一組',2:'二組'},STORE={1:'2140',2:'2153'};

/* ---------- 名單 ---------- */
const ALIAS=(window.STAFF&&STAFF.alias)||{}; // 名單只放在 rollcall/staff.js
const roster=data.people.map(p=>({id:p.id,name:p.name,group:p.group}));
const byName=Object.fromEntries(roster.map(p=>[p.name,p]));
let me=store.get('me');if(!byName[me])me='';
let tab=store.get('tab')||'me';
const groupPref={v:store.get('grp')||'all'};

/* ---------- 每月促銷分類 ---------- */
const metrics=data.metrics.map(m=>{const pt=data.personalTargets[m.col]||0,kind=m.col<14?'wine':'choc';return {...m,kind,pt,unit:(pt>=1000||(m.target||0)>=1000)?'元':kind==='wine'?'瓶':'盒'}});
const shortName=n=>n.split(' / ')[0].replace(/ 0\.7L| 1L/g,'')+(n.includes(' / ')?' 等':'');
const val=(name,col)=>(data.people.find(p=>p.name===name)||{values:{}}).values[col]||0;

/* ---------- 通用元件 ---------- */
function kpis(list){return `<div class="kpis">${list.map(k=>`<div class="kpi ${k.c||''}"><span>${k.l}</span><b>${k.v}</b></div>`).join('')}</div>`}
function bar(a,t,showFc,pj){const w=clamp(a/t*100),f=clamp((pj==null?proj(a):pj)/t*100);return `<div class="bar ${a>=t?'ok':''}"><i style="width:${w}%"></i>${showFc&&f>w?`<span class="fc" style="left:${f}%" title="月底預估"></span>`:''}</div>`}
function groupBtns(){const g=groupPref.v;return `<div class="seg grp">${[['all','兩組'],['1','一組 2140'],['2','二組 2153']].map(([v,l])=>`<button data-grp="${v}" aria-pressed="${g===v}">${l}</button>`).join('')}</div>`}
function inGroup(gr){return groupPref.v==='all'||String(gr)===groupPref.v}
function rankTable(rows,cols){ // rows:[{name,group,v,...}] 已排序
  if(!rows.length)return '<p class="empty">沒有資料</p>';
  const at=me?rows.findIndex(r=>r.name===me):-1;
  return `${at>=0?`<p class="myrk">你第 <b>${at+1}</b> 名，共 ${rows.length} 人</p>`:''}<table><thead><tr><th class="rk"></th><th>姓名</th>${cols.map(c=>`<th class="r">${c.h}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr class="${r.name===me?'me':''}"><td class="rk ${i<3?'top':''}">${i+1}</td><td><span class="nm">${esc(ALIAS[r.name]||r.name)}</span>${groupPref.v==='all'?`<span class="gtag">${GN[r.group]}</span>`:''}${r.extra||''}</td>${cols.map(c=>`<td class="r">${c.f(r)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
/* 全站共用的一列：名稱、還差多少、進度條、下方小字。點了進去看商品和排名 */
function goalRow(o){const ok=o.t>0&&o.v>=o.t;
  return `<button type="button" class="pi" ${o.attr}><span class="pbody"><span class="pn"><b>${esc(o.name)}</b>${o.tag?`<em class="${ok?'okc':'need'}">${o.tag}</em>`:''}</span>${o.t>0&&me?`<span class="pb2 ${ok?'ok':''}"><i style="width:${clamp(o.v/o.t*100)}%"></i></span>`:''}<span class="pm"><span>${o.l||''}${me&&o.t>0&&o.v!==o.t&&!/data-(go|pi)=/.test(o.attr)?`，${gapEl(o.v,o.t)}`:''}</span><span>${o.r||''}</span></span></span></button>`}
const goalBox=o=>`<div class="camp">${goalRow(o)}${o.tiles||''}</div>`;
const overTxt=(v,t,u)=>v>t?`超過 ${fmt(v-t)}${u?' '+u:''}`:'剛好達標';
// 跟目標差幾 %：超過紅、少綠
const gapPct=(v,t)=>{if(!(t>0))return '';const p=(v/t-1)*100,s=Math.abs(p)<.05&&v!==t?'不到 0.1':Math.abs(p).toFixed(1);return v===t?'':`${v>t?'超過':'少'} ${s}%`};
const gapEl=(v,t)=>`<b class="${v>=t?'okc':'bad'}">${gapPct(v,t)}</b>`;
// 每 10% 一階：接下來兩階各還差多少
const steps=(v,t,n=2)=>{if(!(t>0))return [];const k=Math.floor(v/t*10+1e-9)+1;return Array.from({length:n},(_,i)=>({p:(k+i)*10,g:Math.ceil(t*(k+i)/10-v)}))};
const stepRow=(v,t)=>`<p class="stp">${steps(v,t).map((x,i)=>`<span>${i?'再下一階':'下一階'} ${x.p}%<b>還差 ${fmt(x.g)}</b></span>`).join('')}</p>`;
const how=(t,h)=>`<details class="how"><summary>${t}</summary><div>${h}</div></details>`;


/* ---------- 巧克力圖鑑連結（wiki-map.js：品號前12碼 → 圖鑑） ---------- */
/* ---------- 當月巧克力折扣（即時讀 chocolatepromo 速查頁） ---------- */
const TCLS={T0:'t7',T1:'t85',A2:'t858',T3:'t85s',T2:'t8',FIX:'tfx'};
const TLINES={T0:['2件7折','3件65折'],T1:['2件85折','3件75折'],A2:['2件85折','3件8折'],T3:['2件85折'],T2:['3件8折']};
const TBADGE=Object.fromEntries(Object.entries(TLINES).map(([k,v])=>[k,v.join('・')]));
window.PROMO=window.PROMO||null;
/* 主頁月份跟戰報不同時（例如 1 月的在 jan.html），自動改讀那個月的頁面 */
if(!window.PROMO_LOADING){window.PROMO_LOADING=1;(async()=>{
  const mon=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'][M-1];let d=null;
  for(const u of ['',mon+'.html']){try{const r=await fetch('/chocolatepromo/'+u+'?t='+Date.now());if(!r.ok)continue;const m=(await r.text()).match(/<script id="CMP" type="application\/json">([\s\S]*?)<\/script>/);const x=m&&JSON.parse(m[1]);if(x&&x.month===M){d=x;break}}catch(e){}}
  if(!d)return;const map={};[...d.new,...d.tchg,...(d.pchg||[]),...d.same].forEach(i=>{if(i.tier)map[String(i.code).slice(0,12)]=i});(d.gwponly||[]).forEach(i=>{const k=String(i.code).slice(0,12);if(!map[k])map[k]={...i,tier:null}});window.PROMO_M={map,TL:d.TL,sgwp:d.sgwp||[]};render()})()}
/* 商品編號、品名、照片：背景跟圖鑑同步（沒改就用瀏覽器快取，不重抓）；wiki-map.js 只當備用 */
function syncWiki(){fetch('/chocolatewiki/',{cache:'no-cache'}).then(r=>r.ok?r.text():'').then(h=>{
  const m=h.match(/<script id="DATA" type="application\/json">([\s\S]*?)<\/script>/);if(!m)return;const W=window.WIKI=window.WIKI||{};let ch=0;
  JSON.parse(m[1]).P.forEach(p=>{if(!p.code)return;const k=String(p.code).slice(0,12),o=W[k],big=(p.card2||p.photo)?new URL(p.card2||p.photo,WIKI_URL).href:'',nm=p.nameZh||p.nameEn||'';
    const n=[String(p.code),p.no||'',nm,o&&o[3]&&(!big||o[4]===big)?1:0,big||(o&&o[4])||'',p.sale||p.pv||0];if(!o||n.some((v,i)=>v!==o[i])){W[k]=n;ch++}});
  window.WIKI_SYNC=ch;const lb=document.getElementById('lb');if(ch&&!(lb&&!lb.hidden))render()}).catch(()=>{})}
setTimeout(syncWiki,2500);
const promoOf=code=>window.PROMO&&window.PROMO.map[String(code).slice(0,12)]||null;
function pbadge(p){if(!window.PROMO)return '';
  if(p&&p.tier==='FIX')return `<em class="pb tfx"><i>特價</i><i>$${fmt(p.sale)}</i></em>`;
  if(p&&p.tier)return `<em class="pb ${TCLS[p.tier]||''}">${(TLINES[p.tier]||[p.tlabel]).map(x=>`<i>${esc(x)}</i>`).join('')}</em>`;
  if(p&&p.gwp&&p.gwp.length)return '<em class="pb tgw"><i>滿額贈</i></em>';
  return '<em class="pb tno"><i>無折扣</i></em>'}
/* 放大圖下方：幾件幾折、實際付多少 */
function dealBox(code){
  if(!window.PROMO||!code)return '';const p=promoOf(code);
  if(p&&p.tier==='FIX')return `<div class="deal tfx"><b class="dh">單一促銷價・買 1 件就特價</b><div class="dr"><span>1 件</span><b>$${fmt(p.sale)}</b><i>原價 $${fmt(p.price)}，省 ${fmt(p.price-p.sale)}</i></div></div>`;
  if(p&&p.tier){const z=r=>String(Math.round(r*100)).replace(/0$/,'')+' 折',rw=(n,r)=>r?`<div class="dr"><span>${n} 件 <em>${z(r)}</em></span><b>$${fmt(p.price*n*r)}</b><i>原 $${fmt(p.price*n)}，省 ${fmt(p.price*n*(1-r))}</i></div>`:'';
    return `<div class="deal ${TCLS[p.tier]||''}"><b class="dh">${esc((TLINES[p.tier]||[p.tlabel]).map(x=>'任 '+x.replace('件',' 件 ').replace('折',' 折')).join('、'))}</b><div class="dr"><span>1 件</span><b>$${fmt(p.price)}</b><i>沒有折扣</i></div>${rw(2,p.r2)}${rw(3,p.r3)}<small>可以跟同樣折扣的其他巧克力湊件，不限品牌。金額以同款計算，實際以結帳系統為準。</small></div>`}
  if(p&&p.gwp&&p.gwp.length)return `<div class="deal tgw"><b class="dh">沒有件數折扣，只算滿額贈</b><small>${esc(p.gwp.join('；').replace(/（\d+）/g,''))}</small></div>`;
  return '<div class="deal"><b class="dh">本月沒有件數折扣</b></div>'}
const WIKI_URL='https://xsos32-design.github.io/chocolatewiki/';
const smallImg=w=>w[3]?`thumb/${w[0].slice(0,12)}.webp`:w[4]||'';
/* 全站共用的商品小圖：一項活動算的每一款都排出來，點了放大 */
function tiles(ps,limit){if(!ps.length)return '';const n=limit||24,more=ps.length-n;
  const one=(x,hide)=>`<button type="button" class="tb${hide?' xh':''}" data-big="${esc(x.big||'')}" data-code="${esc(x.code||'')}" data-cap="${esc(x.cap)}" data-href="${esc(x.href||'')}" data-tag="${esc(x.tag||'')}" aria-label="${esc(x.nm)}">${x.badge||''}${x.small?`<img src="${esc(x.small)}" alt="" loading="lazy">`:`<b>${esc(x.no||'無照片')}</b>`}</button>`;
  return `<span class="th${ps.length<6?' few':''}">${ps.map((x,i)=>one(x,i>=n)).join('')}${more>0?`<button type="button" class="more" data-expand>+${more}</button>`:''}</span>`}
const chocTile=w=>({nm:w[2],no:w[1],code:w[0],small:smallImg(w),big:w[4]||(w[3]?`thumb/${w[0].slice(0,12)}.webp`:''),cap:w[1]+'　'+w[2],badge:pbadge(promoOf(w[0])),href:w[1]?WIKI_URL+'#c'+w[0]:''});
// 只有品號、沒人賣過、圖鑑也沒有的不佔格子（品號清單裡仍看得到）
function thumbs(c){const W=window.WIKI||{};return tiles((c.products||[]).filter(x=>W[String(x.code).slice(0,12)]||x.sold).map(x=>chocTile(W[String(x.code).slice(0,12)]||[String(x.code),'',x.name||'',0,''])))}
const liqTile=x=>{const t=(x.tl||[]).map(zoneTxt),s=t.find(q=>/^任/.test(q));return {nm:x.nm,small:x.img,big:x.img,cap:x.nm+(x.pr?'　$'+fmt(x.pr):''),href:x.href,tag:t.join('、'),badge:s?`<em class="pb t85">${esc(s.replace(/\s/g,''))}</em>`:''}};
const promoTiles=m=>tiles(prodsOf(m).map(x=>x.w?chocTile(x.w):liqTile(x)));
const wineTiles=a=>tiles(wineProds(a).map(liqTile));



/* ================= 獎勵雷達：我還差多少 ================= */
const PUSH_TH=(typeof report!=='undefined'&&report.through)||rep.through;
const pD=Number(PUSH_TH.slice(8))||D;
function dots(n,t){if(t>12)return `<div class="mini" style="width:110px"><i style="width:${clamp(n/t*100)}%"></i></div>`;let s='';for(let i=0;i<t;i++)s+=`<i class="${i<n?'on':''}"></i>`;return `<span class="dots">${s}</span>`}
function pushRows(name){
  const rp=people.find(x=>x.name===name);if(!rp)return null;
  return rp.items.map((it,i)=>{const c=campaigns[it.activity!=null?it.activity:i],t=c.threshold,v=Math.floor(it.qty/t),r=it.qty%t,pj=Math.floor(projDuty(name,it.qty,pD)/t);return {i:it.activity!=null?it.activity:i,c,t,qty:it.qty,v,r,gap:t-r,pj}});
}

function comboBlock(rows){
  if(!window.PROMO)return '';
  const W=window.WIKI||{},by={},none=[];
  rows.forEach(r=>(r.c.products||[]).forEach(x=>{const p=promoOf(x.code),w=W[String(x.code).slice(0,12)];const it={x,p,w,r};if(p&&p.tier)(by[p.tier]=by[p.tier]||[]).push(it);else none.push(it)}));
  const order=['T0','T1','A2','T2','T3','FIX'].filter(t=>by[t]);
  if(!order.length)return '';
  const card=it=>{const big=it.w?(it.w[4]||(it.w[3]?'thumb/'+it.w[0].slice(0,12)+'.webp':'')):(it.p.img||'');const sm=it.w&&smallImg(it.w)||it.p.img||'';const nm=it.p.name||it.x.name;
    return `<button type="button" class="cb" data-code="${esc(it.x.code)}" data-big="${esc(big)}" data-cap="${esc((it.p.no||'')+'　'+nm+'　$'+fmt(it.p.price)+(it.p.sale?' → $'+fmt(it.p.sale):''))}">${sm?`<img src="${esc(sm)}" alt="" loading="lazy">`:`<b>${esc(it.p.no||'')}</b>`}<span class="cn">${esc(nm)}</span><span class="cp">${it.p.tier==='FIX'?`<s>$${fmt(it.p.price)}</s> <b>$${fmt(it.p.sale)}</b>`:'$'+fmt(it.p.price)}</span><span class="cc ${it.r.gap<=2?'near':''}">${esc(it.r.c.short)}・差${it.r.gap}</span></button>`};
  const ex=(t,list)=>{if(t==='FIX'||list.length<1)return '';const ps=list.map(i=>i.p.price).sort((a,b)=>a-b);const p2=(ps[0]+(ps[1]||ps[0])),r2=list[0].p.r2,r3=list[0].p.r3;let s='';if(r2)s+=`例：買 2 件（$${fmt(p2)}）→ <b>$${fmt(p2*r2)}</b>，省 ${fmt(p2*(1-r2))}`;if(r3){const p3=p2+(ps[2]||ps[ps.length-1]);s+=`；3 件（$${fmt(p3)}）→ <b>$${fmt(p3*r3)}</b>，省 ${fmt(p3*(1-r3))}`}return s?`<p class="cx">${s}</p>`:''};
  return `<details class="combo"><summary><b>搭配就有折扣</b>${order.map(t=>`<span class="pb ${TCLS[t]}">${t==='FIX'?'單件特價':TBADGE[t]}（${by[t].length} 項）</span>`).join('')}</summary><p class="note" style="margin-top:4px">同一個顏色可跨品牌、跨活動混搭；不同顏色不能互湊</p>`+order.map(t=>{const list=by[t];const camps=[...new Set(list.map(i=>i.r.c.short))];return `<div class="cg ${TCLS[t]}"><div class="cgh"><b>${esc(window.PROMO.TL[t]||t)}</b><span>${list.length} 項・${camps.map(esc).join('＋')}</span></div>${ex(t,list)}<div class="cl">${list.sort((a,b)=>a.r.gap-b.r.gap).map(card).join('')}</div></div>`}).join('')+(none.length?`<p class="note">百元券活動裡另有 ${none.length} 項本月沒有件數折扣${none.some(i=>i.p&&i.p.gwp&&i.p.gwp.length)?'（部分只吃滿額贈）':''}。</p>`:'')+((window.PROMO.sgwp||[]).length?`<details><summary>滿額贈（可累送）</summary>${window.PROMO.sgwp.map(g=>`<div class="sm" style="padding:4px 0">${esc(g.brands.join('／'))}：${esc(g.text.replace(/（\d+）/g,''))}</div>`).join('')}</details>`:'')+'</details>';
}

/* ================= 理想業績（非菸，依點名班表符號權值） ================= */
const W15={'L1':15,'L2':15,'1上':1,'1下':1,'2':1,'外2':1,'3':6,'$':6,'5':6,'7':6,'8':6,'6':4,'44':8,'45上':3,'45下':3};

const SC=window.SCHED&&SCHED.R1&&SCHED.MONTH===M&&SCHED.YEAR===Y?SCHED:null;
function schedOf(name){
  if(!SC)return null;const nm=ALIAS[name]||name;
  for(const [g,R] of [[1,SC.R1],[2,SC.R2]]){const row=R.find(r=>r[1]===nm);if(!row)continue;
    return row[2].split(',').slice(0,monthDays).map((raw,i)=>{
      let b=(raw||'').trim(),mark='';
      let m=b.match(/^進階/);if(m){mark='進階';b=b.slice(2)}
      m=b.match(/^(課|月會|視訊|基礎)/);if(m){mark+=m[1];b=b.slice(m[1].length)}
      m=b.match(/(課|月會|視訊|基礎)$/);if(m){mark+=m[1];b=b.slice(0,-m[1].length)}
      if(/^[1-8]$/.test(b))b=(g===1?'B':'T')+b;
      if(/^L9/.test(b))b='L9';
      const rf=((SC.RUNFIX[M]||{})[g]||{})[i+1];let run='';
      if(rf&&rf[b]){run=rf[b];b=b.replace(/\d$/,run.replace('跑',''))}
      const key=b.replace(/^外[BT]/,'外').replace(/^[BT]/,'');
      const w=(W15[key==='外'?'外2':key]||0)/15;
      return {d:i+1,raw:(raw||'').trim(),code:b,w,mark,run};
    });
  }
  return null;
}
function snapsFor(name){
  const list=(window.SNAPS||[]).map(s=>({through:s.through,v:s.non[name]})).filter(s=>s.v!=null);
  const live=salesPeople.find(p=>p.name===name);
  if(live&&!NEW&&(!list.length||list[list.length-1].through<rep.through))list.push({through:rep.through,v:live.non,live:true});
  return list.filter(s=>s.through.slice(0,7)===rep.through.slice(0,7)).map(s=>({...s,day:Number(s.through.slice(8))}));
}
/* 沒有理想可算的人（整月 L9）：最新累計表＋之後的日報 */
function nonAt(name){const l=snapsFor(name).pop();let a=l?l.v:0,upto=l?l.day:NEW?0:D;for(let d=upto+1;d<=monthDays;d++){const r=(window.DAILY||{})[dkey(d)];if(r){a+=r[name]?r[name][1]+r[name][2]:0;upto=d}}return {a,upto}}
const dkey=d=>`${Y}-${String(M).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
/* 沒有日報的日子，自己用累計表算：後一張累計 − 前一張累計 − 中間有日報的天數。
   一段缺兩天以上時照班表分：只有一天上班就全算那天；都有上班才照符號權值拆（split，估計） */
function derived(){return memo('derived',()=>{
  const D0=window.DAILY||{},mon=rep.through.slice(0,7),out={};
  const S=(window.SNAPS||[]).filter(s=>s.through.slice(0,7)===mon).map(s=>({...s,day:Number(s.through.slice(8))})).sort((a,b)=>a.day-b.day);
  const run=(list,key)=>{let a={day:0,[key]:{}};list.forEach(b=>{const ms=[],ds=[];for(let d=a.day+1;d<=b.day;d++)(D0[dkey(d)]?ds:ms).push(d);
    if(ms.length)salesPeople.forEach(p=>{const n=p.name;let v=(b[key][n]||0)-(a[key][n]||0);ds.forEach(d=>{const r=D0[dkey(d)][n];if(r)v-=key==='tot'?r[0]:r[1]+r[2]});
      const sc=schedOf(n)||[],on=ms.filter(d=>sc[d-1]&&onDuty(sc[d-1])),use=on.length?on:[ms[ms.length-1]];
      const W=use.map(d=>key==='tot'?1:(sc[d-1]?sc[d-1].w:0)),sw=W.reduce((x,y)=>x+y,0);let left=v;
      ms.forEach(d=>{const o=((out[d]=out[d]||{})[n]=out[d][n]||{});o[key]=0;o.split=use.length>1&&v!==0});
      use.forEach((d,i)=>{const q=i===use.length-1?left:Math.round(sw?v*W[i]/sw:v/use.length);left-=q;out[d][n][key]=q})});
    a=b})};
  run(S,'non');run(S.filter(s=>s.tot),'tot');return out})}
function dailyOf(name,d){const day=(window.DAILY||{})[dkey(d)];if(day){const r=day[name];return r?r[1]+r[2]:0}const v=derived()[d];return v&&v[name]&&v[name].non!=null?v[name].non:null}
// 有上班（會賣東西）的日子：排站位或 L9；休假（本、國、事假…）和 A 等行政班不算
const onDuty=x=>/^(L[1-9]|外|44|45|[BT]?[1-8$])/.test(x.code||'');
const todayD=()=>{const t=shiftDay(),a=t.y*12+t.m,b=Y*12+M;return a<b?1:a>b?monthDays+1:t.d};
const dutyN=(name,to,base)=>{const ds=schedOf(name);return ds?ds.filter(x=>onDuty(x)&&x.d<=to&&(base==null||x.d<=base||(window.DAILY||{})[dkey(x.d)])).length:0};
// 月底預估照班次：目前每班平均 × 整月班次；沒有班表的人才用日曆天
const projDuty=(name,a,upto,base)=>{const n=dutyN(name,upto,base);return n?a/n*dutyN(name,monthDays):a/upto*monthDays};
// 剩下的班：從今天起、還沒有業績資料的；gone＝已經過去但業績還沒進來的班
function leftOf(name,base){const ds=(schedOf(name)||[]).filter(x=>x.d>base&&onDuty(x)&&!(window.DAILY||{})[dkey(x.d)]),t=todayD();return {left:ds.filter(x=>x.d>=t),gone:ds.filter(x=>x.d<t)}}
const goneTxt=g=>g.length?`${g.map(x=>`${M}/${x.d}（${esc(x.code)}）`).join('、')}的業績還沒進來，補上後數字會變`:'';
const totSnap=()=>memo('totSnap',()=>(window.SNAPS||[]).filter(s=>s.tot&&s.through.slice(0,7)===rep.through.slice(0,7)&&(NEW||s.through>=rep.through)).pop()||null);
function totNow(name){const p=salesPeople.find(x=>x.name===name),L=totSnap(),ok=L&&L.tot[name]!=null;let a=ok?L.tot[name]:p.total,base=ok?Number(L.through.slice(8)):NEW?0:D,upto=base;for(let d=base+1;d<=monthDays;d++){const day=(window.DAILY||{})[dkey(d)];if(!day)continue;a+=day[name]?day[name][0]:0;upto=d}return {a,upto,base}}
function idealOf(name){return memo('I'+name,()=>idealOf0(name))}
function idealOf0(name){
  const s=salesPeople.find(p=>p.name===name),days=schedOf(name);if(!s||!days)return null;
  const tw=days.reduce((a,x)=>a+x.w,0);if(!tw)return null;
  const T=s.nonTarget;let c=0;days.forEach(x=>{x.ideal=T*x.w/tw;c+=x.ideal;x.cum=c;x.act=dailyOf(name,x.d)});
  const snaps=snapsFor(name);let prev={day:0,v:0};
  snaps.forEach(sp=>{sp.cumIdeal=days[sp.day-1].cum;sp.from=prev.day+1;sp.seg=sp.v-prev.v;sp.segIdeal=sp.cumIdeal-(prev.day?days[prev.day-1].cum:0);prev=sp});
  const last=snaps[snaps.length-1],base=last?last.day:0;
  let actual=last?last.v:0,upto=base,est=false;
  days.forEach(x=>{if(x.d>base&&x.act!=null){actual+=x.act;upto=x.d;est=true}});
  const miss=days.filter(x=>x.d>base&&x.d<upto&&x.act==null);   // 缺日報的日子：理想也不算進去
  const idealNow=(upto?days[upto-1].cum:0)-miss.reduce((t,x)=>t+x.ideal,0);
  return {days,T,snaps,last,actual,upto,est,base,miss,idealNow};
}
function trendSvg(I){
  // 累計理想 vs 累計實際（快照日用累計表真實值，其餘用日報估）
  const {days,snaps}=I,snapAt={};snaps.forEach(sp=>snapAt[sp.day]=sp.v);
  const pts=[];let cum=0;
  for(const x of days){if(x.d>I.upto)break;if(snapAt[x.d]!=null)cum=snapAt[x.d];else if(x.act!=null)cum+=x.act;pts.push({d:x.d,a:cum,i:x.cum,snap:snapAt[x.d]!=null})}
  if(pts.length<2)return '';
  const W=340,H=150,P={l:40,r:8,t:10,b:20},mx=Math.max(...pts.map(p=>Math.max(p.a,p.i)))*1.08||1;
  const lastD=pts[pts.length-1].d,X=d=>P.l+(d-1)/Math.max(1,lastD-1)*(W-P.l-P.r),Yv=v=>H-P.b-v/mx*(H-P.t-P.b);
  const line=(k)=>pts.map((p,i)=>(i?'L':'M')+X(p.d).toFixed(1)+' '+Yv(p[k]).toFixed(1)).join(' ');
  const idealAll=days.map((x,i)=>(i?'L':'M')+X(x.d).toFixed(1)+' '+Yv(Math.min(x.cum,mx)).toFixed(1)).join(' ');
  const ticks=[0,.5,1].map(f=>{const v=mx*f/1.08;return `<line x1="${P.l}" x2="${W-P.r}" y1="${Yv(v)}" y2="${Yv(v)}" stroke="#2B3D5A"/><text x="${P.l-4}" y="${Yv(v)+3}" text-anchor="end" font-size="9" fill="#A3B3CB">${(v/1e4).toFixed(0)}萬</text>`}).join('');
  const xt=[...new Set([1,Math.round(lastD/2),lastD])].filter(d=>d>=1).map(d=>`<text x="${X(d)}" y="${H-5}" text-anchor="${d===lastD?'end':d===1?'start':'middle'}" font-size="9" fill="#A3B3CB">${M}/${d}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;margin-top:8px" role="img" aria-label="累計理想與實際走勢">${ticks}${xt}
  <path d="${line('i')}" fill="none" stroke="#A3B3CB" stroke-width="2"/>
  <path d="${line('a')}" fill="none" stroke="#FFC83D" stroke-width="2.5"/>
  ${pts.map(p=>`<circle cx="${X(p.d)}" cy="${Yv(p.a)}" r="${p.snap?3.5:2.2}" fill="${p.snap?'#FFC83D':'#0F1A2B'}" stroke="#FFC83D" stroke-width="1.5"/>`).join('')}</svg>
  <div class="lg"><span style="--c:#A3B3CB">累計理想</span><span style="--c:#FFC83D">累計實際（實心＝累計表真實值）</span></div>`;
}
function symCard(name){
  const S=symData('non',1),q=S.people.find(x=>x.name===name);if(!q||!q.exp)return '';
  const p=byName[name]||{group:0};
  const grp=S.people.filter(x=>x.exp>0&&(byName[x.name]||{}).group===p.group).map(x=>({n:x.name,i:x.act/x.exp})).sort((a,b)=>b.i-a.i);
  const rank=grp.findIndex(x=>x.n===name)+1,idx=q.act/q.exp;
  const bySym={};q.days.forEach(r=>{const b=bySym[r.key]||(bySym[r.key]={k:r.key,n:0,a:0,e:0});b.n++;b.a+=r.v;b.e+=S.by[r.key].avg});
  const list=Object.values(bySym).map(b=>({...b,r:b.e?b.a/b.e:0})).sort((a,b)=>b.r-a.r);
  return `<div class="card"><h2>符號指數<small>${(idx*100).toFixed(0)}%・${GN[p.group]||''}第 ${rank}／${grp.length} 名</small></h2>
  ${kpis([{l:'實際（酒＋巧）',v:fmt(q.act)},{l:'符號均值應有',v:fmt(q.exp)},{l:'指數',v:(idx*100).toFixed(0)+'%',c:idx>=1?'ok':'bad'}])}
  ${list.map(b=>`<div class="row"><div class="l"><b>${esc(b.k)}</b><span class="sm">${b.n} 天・你平均 ${fmt(b.a/b.n)}／符號平均 ${fmt(b.e/b.n)}</span></div><span class="tag ${b.r>=1?'ok':'no'}">${(b.r*100).toFixed(0)}%</span></div>`).join('')}
  <p class="note">100%＝跟排到同樣符號的人平均一樣；依日報（巧克力＋酒類）計算。</p></div>`;
}
let calSel=null;const wan=v=>v<1000?fmt(v):v>=1e5?(v/1e4).toFixed(0)+'萬':(v/1e4).toFixed(1)+'萬';
function idealCard(name){
  const I=idealOf(name);
  if(!I)return SC?'':'<div class="card"><p class="note">讀不到本月點名班表，暫時無法算理想業績。</p></div>';
  const {days,last}=I,gap=I.actual-I.idealNow,rt=I.idealNow?I.actual/I.idealNow:0;
  const segOf=d=>I.snaps.find(sp=>d>=sp.from&&d<=sp.day);
  const first=new Date(Date.UTC(Y,M-1,1)).getUTCDay(); // 0=日
  const lead=(first+6)%7; // 週一開頭
  const today=I.upto;
  let cells='';for(let i=0;i<lead;i++)cells+='<span></span>';
  days.forEach(x=>{const sp=segOf(x.d);let cls=onDuty(x)?'':'off';
    if(!I.T)cls+='';else if(x.act!=null&&(x.w||x.act))cls+=x.act>=x.ideal?' ok':' bad';else if(sp&&x.w)cls+=sp.seg>=sp.segIdeal?' ok':' bad';if(!sp&&x.act==null)cls+=' fut';if(x.d===today)cls+=' td';
    cells+=`<button type="button" class="${cls}" data-cal="${x.d}" aria-pressed="${calSel===x.d}"><b>${x.d}</b><span>${esc(x.code||'—')}</span><i class="${I.T&&x.act!=null&&(x.w||x.act)?(x.act>=x.ideal?'okc':'bad'):''}">${!I.T?(x.act!=null&&onDuty(x)||x.act?wan(x.act):''):x.act!=null&&x.w?(x.act>=x.ideal?'+':'−')+wan(Math.abs(x.act-x.ideal)):x.act!=null&&x.act?'+'+wan(x.act):x.w?wan(x.ideal):''}</i></button>`});
  let det='';
  if(calSel&&days[calSel-1]){const x=days[calSel-1],sp=segOf(x.d);
    det=`<div class="det"><div><b>${M}/${x.d}　${esc(x.raw||'—')}${x.run?'（'+esc(x.run)+'）':''}</b><span>權值 ${x.w?Math.round(x.w*15)+'/15':'0'}</span></div>
    ${!I.T?'':`<div><span>當天理想</span><b>${fmt(x.ideal)}</b></div><div><span>累計理想（至 ${M}/${x.d}）</span><b>${fmt(x.cum)}</b></div>`}
    ${(()=>{const k=symKey(x.code||'');if(!k)return '';const S=symData('non',1);const b=S.by[k];return b?`<div><span>${esc(k)} 符號平均（日報）</span><b>${fmt(b.avg)}</b></div>`:''})()}${x.act!=null?`<div><span>當天實際（${FIXED[dkey(x.d)]?'累計表相減算出來':(window.DAILY||{})[dkey(x.d)]?'日報 酒＋巧，估':((derived()[x.d]||{})[name]||{}).split?'累計表相減，再照班次拆，估':'累計表相減算出來'}）</span><b>${fmt(x.act)}</b></div><div${I.T?'':' hidden'}><span>當天差距／達成</span><b class="${x.act>=x.ideal?'okc':'bad'}">${x.act>=x.ideal?'+':''}${fmt(x.act-x.ideal)}　${x.ideal?pct(x.act,x.ideal):onDuty(x)?'L9 不計理想':'休假日'}</b></div>`:''}
    ${sp?`<div><span>${sp.from===sp.day?`${M}/${sp.day} 實際`:`${M}/${sp.from}–${sp.day} 合計實際`}</span><b>${fmt(sp.seg)}</b></div><div${I.T?'':' hidden'}><span>同期理想</span><b>${fmt(sp.segIdeal)}</b></div><div${I.T?'':' hidden'}><span>差距／達成</span><b class="${sp.seg>=sp.segIdeal?'okc':'bad'}">${sp.seg>=sp.segIdeal?'+':''}${fmt(sp.seg-sp.segIdeal)}　${pct(sp.seg,sp.segIdeal)}</b></div>${sp.day===x.d?`<div><span>累計實際（至 ${M}/${sp.day}）</span><b>${fmt(sp.v)}　${pct(sp.v,sp.cumIdeal)}</b></div>`:''}`:(x.act==null?'<div><span>實際</span><span>尚無資料</span></div>':'')}</div>`}
  return `<div class="card"><h2>每天的班和業績<small>點日期看明細</small></h2>
  ${I.miss.length?`<p class="note bad">缺 ${I.miss.map(x=>M+'/'+x.d).join('、')} 的業績，這幾天先不算</p>`:''}
  <div class="cal">${['一','二','三','四','五','六','日'].map(w=>`<span class="wd">${w}</span>`).join('')}${cells}</div>${det}
  ${!I.T?`<p class="note">有數字的是當天非菸賣多少。${M} 月目標公告後，會加上每天該賣多少和多賣、少賣。</p></div>`:`<div class="lg"><span style="--c:var(--ok)">比理想多</span><span style="--c:var(--warn)">比理想少</span><span>灰字是那天的目標</span></div>
  <details class="how"><summary>看累計走勢</summary><div>${trendSvg(I)}</div></details>
  ${how('理想怎麼算',`整月非菸目標 ${fmt(I.T)} 元，照每天符號的權值分到各天：L1、L2＝1；44＝8/15；3、$、5、7、8＝6/15；6＝4/15；45上、45下＝3/15；1上、1下、2、外2＝1/15；L9 和休假＝0。${I.est?`<br>實際＝${I.base?`非菸累計表（到 ${M}/${I.base}）加上之後`:''}日報的巧克力＋酒類。`:''}<br>沒有日報的日子，用前後兩張累計表相減。`)}</div>`}`;
}


/* ================= 符號均值（日報實際，依點名班表符號分組） ================= */
let symMetric=store.get('symm')||'non',symOpen=null,symPerson=null;
const symKey=code=>{if(/^L9/.test(code))return 'L9';let k=code.replace(/^外[BT]2?/,'外2').replace(/^[BT]/,'');return (k in W15||k==='L9')?k:null};
const SYM_ORDER=['L1','L2','44','3','$','5','7','8','6','45上','45下','1上','1下','2','外2','L9'];
function dayVal(name,d,metric){const day=(window.DAILY||{})[dkey(d)];if(day){const r=day[name];return r?(metric==='total'?r[0]:r[1]+r[2]):0}const v=(derived()[d]||{})[name];if(!v||v.split)return null;const q=metric==='total'?v.tot:v.non;return q==null?null:q}
function symData(metric,all){
  const recs=[];
  salesPeople.forEach(p=>{if(!all&&!inGroup(p.group))return;const days=schedOf(p.name);if(!days)return;
    days.forEach(x=>{const key=symKey(x.code);if(!key)return;const v=dayVal(p.name,x.d,metric);if(v==null)return;recs.push({name:p.name,group:p.group,d:x.d,key,code:x.code,v})})});
  const by={};recs.forEach(r=>{const b=by[r.key]||(by[r.key]={n:0,sum:0,max:0,zero:0});b.n++;b.sum+=r.v;b.max=Math.max(b.max,r.v);if(!r.v)b.zero++});
  Object.values(by).forEach(b=>b.avg=b.sum/b.n);
  const people={};recs.forEach(r=>{const q=people[r.name]||(people[r.name]={name:r.name,group:r.group,act:0,exp:0,n:0,days:[]});q.act+=r.v;q.exp+=by[r.key].avg;q.n++;q.days.push(r)});
  return {recs,by,people:Object.values(people)};
}
function viewSym(){
  const S=symData(symMetric),keys=SYM_ORDER.filter(k=>S.by[k]);
  const dates=Object.keys(window.DAILY||{}).filter(k=>k.slice(0,7)===rep.through.slice(0,7)).sort();
  const lab=symMetric==='total'?'含菸總額':'非菸（酒＋巧）';
  const symRows=keys.map(k=>{const b=S.by[k],open=symOpen===k;
    const list=open?S.recs.filter(r=>r.key===k).sort((a,c)=>c.v-a.v).map(r=>`<div class="row"><div class="l"><b class="${r.name===me?'yl':''}">${esc(r.name)} <span class="sm" style="display:inline">${M}/${r.d}・${esc(r.code)}</span></b></div><span class="tag ${r.v>=b.avg?'ok':'no'}">${fmt(r.v)}</span></div>`).join(''):'';
    return `<tr data-sym="${k}" class="${open?'me':''}" style="cursor:pointer"><td><b>${esc(k)}</b><span class="sm">${W15[k]?Math.round(W15[k])+'/15':'不計'}</span></td><td class="r">${b.n}</td><td class="r"><b>${fmt(b.avg)}</b></td><td class="r">${fmt(b.max)}</td></tr>${open?`<tr><td colspan="4">${list}</td></tr>`:''}`}).join('');
  const ppl=S.people.filter(q=>q.exp>0).map(q=>({...q,idx:q.act/q.exp})).sort((a,b)=>b.idx-a.idx);
  const pRows=ppl.map((q,i)=>{const open=symPerson===q.name;
    const det=open?q.days.sort((a,b)=>a.d-b.d).map(r=>{const av=S.by[r.key].avg;return `<div class="row"><div class="l"><b>${M}/${r.d}　${esc(r.code)}</b><span class="sm">符號均值 ${fmt(av)}</span></div><span class="tag ${r.v>=av?'ok':'no'}">${fmt(r.v)}（${r.v>=av?'+':''}${fmt(r.v-av)}）</span></div>`}).join(''):'';
    return `<tr data-sp="${esc(q.name)}" class="${q.name===me?'me':''}" style="cursor:pointer"><td class="rk ${i<3?'top':''}">${i+1}</td><td><span class="nm">${esc(q.name)}</span>${groupPref.v==='all'?`<span class="gtag">${GN[q.group]}</span>`:''}<span class="sm">${q.n} 個站位日</span></td><td class="r"><b>${fmt(q.act)}</b><span class="sm">均值應有 ${fmt(q.exp)}</span></td><td class="r"><b class="${q.idx>=1?'okc':'bad'}">${(q.idx*100).toFixed(0)}%</b><span class="sm">${q.act>=q.exp?'+':''}${fmt(q.act-q.exp)}</span></td></tr>${open?`<tr><td colspan="4">${det}</td></tr>`:''}`}).join('');
  return `<div class="seg">${[['non','非菸（酒＋巧）'],['total','含菸總額']].map(([v,l])=>`<button data-symm="${v}" aria-pressed="${symMetric===v}">${l}</button>`).join('')}</div>
  ${groupBtns()}<div class="card"><h2>每個符號平均賣多少<small>${dates.length?`${md(dates[0])}–${md(dates[dates.length-1])} 日報・${dates.length} 天`:'尚無日報'}</small></h2>
  <table><thead><tr><th>符號</th><th class="r">人次</th><th class="r">平均</th><th class="r">最高</th></tr></thead><tbody>${symRows}</tbody></table>
  <p class="note">點符號看每一筆。${lab}＝每日日報數字；只算點名班表上有站位的日子（休假不算），同號碼的 B／T 合併計算。</p></div>
  <div class="card"><h2>跟同符號的人比<small>100%＝跟平均一樣</small></h2>
  <table><thead><tr><th class="rk">#</th><th>姓名</th><th class="r">實際</th><th class="r">指數</th></tr></thead><tbody>${pRows}</tbody></table>
  <p class="note">100% ＝ 跟排到同樣符號的人平均一樣；點人名看每天跟該符號均值的差距。換班未更新到點名表的日子會被算在原符號。</p></div>`;
}

/* ================= 我的戰報 ================= */

/* ================= 今日作戰卡 ＋ 個人戰報圖 ================= */
function shiftDay(){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',hour12:false}).formatToParts(new Date()).reduce((o,x)=>(o[x.type]=Number(x.value),o),{});
  const dt=new Date(Date.UTC(p.year,p.month-1,p.day));if(p.hour%24<6)dt.setUTCDate(dt.getUTCDate()-1);return {y:dt.getUTCFullYear(),m:dt.getUTCMonth()+1,d:dt.getUTCDate()}}
const dowOf=d=>'日一二三四五六'[new Date(Date.UTC(Y,M-1,d)).getUTCDay()];
/* 下一班的票：哪天、什麼符號、非菸要賣到多少 */
function ticket(name){
  const I=idealOf(name);if(!I)return '';const t=shiftDay(),same=t.y===Y&&t.m===M;
  const LF=same?leftOf(name,I.base):{left:[],gone:[]},left=LF.left.filter(x=>x.w>0),lw=left.reduce((s,x)=>s+x.w,0),need=Math.max(0,I.T-I.actual);
  const nd=LF.left[0];
  if(!nd)return `<div class="tk"><div class="tkm"><div class="tkc"><span>${M} 月</span><b>結束</b></div><div class="tkn"><span>非菸整月${need?'還差':'超過'}</span><b class="${need?'un':'ov'}">${fmt(need||I.actual-I.T)}</b></div></div><p class="tkp last">整月目標 ${fmt(I.T)}，目前 ${pct(I.actual,I.T)}<b class="${need?'un':'ov'}">${gapPct(I.actual,I.T)||'剛好達標'}</b></p>${stepRow(I.actual,I.T)}</div>${LF.gone.length?`<p class="note bad">${goneTxt(LF.gone)}</p>`:''}`;
  if(!I.T)return `<div class="tk"><div class="tkh"><b>${nd.d===t.d?'今天的班':'下一班'}</b><span>${M}/${nd.d}（${dowOf(nd.d)}）${nd.d!==t.d&&I.days[t.d-1]&&!onDuty(I.days[t.d-1])?'　今天休假':''}</span></div>
  <div class="tkm"><div class="tkc"><span>符號</span><b>${esc(nd.code)}</b></div><div class="tkn"><span>非菸這個月已賣</span><b>${fmt(I.actual)}</b></div></div>
  <p class="tkp last">${M} 月個人目標還沒公告，有了才能算這班要賣多少</p><div class="tkf"><span>這個月共<b>${I.days.filter(onDuty).length} 班</b></span><span>剩下的班<b>${LF.left.length} 班</b></span></div></div>
  ${LF.gone.length?`<p class="note bad">${goneTxt(LF.gone)}</p>`:''}`;
  const isT=nd.d===t.d,l9=!nd.w,sh=x=>need&&lw?need*x.w/lw:(I.days[x.d-1].ideal||0),over=I.actual-I.T,C=need?'un':'ov',nx=l9?left[0]:null;
  const td=I.days[t.d-1],off=td&&!onDuty(td);
  return `<div class="tk"><div class="tkh"><b>${isT?'今天的班':'下一班'}</b><span>${M}/${nd.d}（${dowOf(nd.d)}）${!isT&&off?'　今天休假':''}</span></div>
  <div class="tkm"><div class="tkc"><span>符號</span><b>${esc(nd.code)}</b></div><div class="tkn"><span>${!need?'非菸整月已超過':l9?'非菸整月還差':'非菸要賣到（估）'}</span><b class="${C}">${fmt(!need?over:l9?need:sh(nd))}</b></div></div>${`<p class="tkp">整月目標 ${fmt(I.T)}，目前 ${pct(I.actual,I.T)}<b class="${C}">${gapPct(I.actual,I.T)||'剛好達標'}</b></p>${stepRow(I.actual,I.T)}`}
  <div class="tkf">${l9?`<span>L9 沒有規定要賣多少，賣到的都算業績</span>${nx?`<span>再下一班 <b>${M}/${nx.d} ${esc(nx.code)}</b> ${need?'要賣到約':'理想'} <b>${fmt(sh(nx))}</b></span>`:''}`:`${need?`<span>整月還差<b class="un">${fmt(need)}</b></span>`:`<span>整月已賣<b>${fmt(I.actual)}</b></span>`}<span>剩下的班<b>${LF.left.length} 班</b></span>${need?`<span>平均每班<b>${left.length?fmt(need/left.length):'—'}</b></span>`:`<span>${isT?'今天':'當天'}理想<b>${fmt(sh(nd))}</b></span>`}`}</div></div>
  ${LF.gone.length?`<p class="note bad">${goneTxt(LF.gone)}</p>`:''}`;
}
function monthCard(name){
  const s=salesPeople.find(x=>x.name===name);if(!s)return '';const I=idealOf(name),TN=totNow(name),p=byName[name];
  const N0=nonAt(name),nA=I?I.actual:N0.a,nU=I?I.upto:N0.upto,nP=I&&I.idealNow?nA/I.idealNow*I.T:projDuty(name,nA,nU),tP=projDuty(name,TN.a,TN.upto,TN.base),gap=I?I.actual-I.idealNow:0;
  const rk=f=>[...salesPeople].filter(x=>x.group===p.group).sort((x,y)=>f(y)-f(x)).findIndex(x=>x.name===name)+1;
  const row=(lab,a,t,pj,mark,r,x)=>!t?`<div class="prog"><div class="ph"><span>${lab}</span><b class="num">${fmt(a)}</b></div><div class="pl2 mut"><span>${NEW?`${M} 月目標還沒公告`:'這個月沒有設個人目標'}</span><span>${GN[p.group]}第 ${r} 名</span></div></div>`:`<div class="prog"><div class="ph"><span>${lab}</span><b class="num ${a>=t?'okc':'bad'}">${pct(a,t)}</b></div><div class="bar ${a>=t?'ok':''}"><i style="width:${clamp(a/t*100)}%"></i>${mark?`<span class="fc" style="left:${clamp(mark/t*100)}%"></span>`:''}</div><div class="pl2"><span>${fmt(a)}／${fmt(t)}</span><span>${a>=t?`<b class="okc">${overTxt(a,t)}</b>`:`還差 <b class="bad">${fmt(t-a)}</b>`}${a===t?'':`<b class="${a>=t?'okc':'bad'}">（${gapPct(a,t).replace('超過 ','+').replace('少 ','−')}）</b>`}</span></div>${x?`<div class="pl2 mut pace"><span>${x}</span></div>`:''}${lab==='非菸'&&I?'':stepRow(a,t)}<div class="pl2 mut"><span>${GN[p.group]}第 ${r} 名</span><span>月底約 ${pct(pj,t)}（估計）</span></div></div>`;
  return `<section class="card"><h2>本月進度<small>到 ${M}/${Math.max(nU,TN.upto)}</small></h2>
  ${row('非菸',nA,s.nonTarget,nP,I?I.idealNow:0,rk(x=>{const J=idealOf(x.name);return (J?J.actual:nonAt(x.name).a)/(x.nonTarget||1)}),I&&nA<s.nonTarget?`照班表到 ${M}/${nU} 該賣 ${fmt(I.idealNow)}，你${gap>=0?`多賣 <b class="okc">${fmt(gap)}</b>`:`少賣 <b class="bad">${fmt(-gap)}</b>`}`:'')}
  ${row('含菸',TN.a,s.totalTarget,tP,0,rk(x=>totNow(x.name).a/(x.totalTarget||1)),'')}
  ${!s.nonTarget&&NEW?'':how('數字怎麼來的',`非菸進度條上的白線＝照你排到的符號，到今天應該賣到的位置；多賣或少賣是跟白線比，不是跟整月目標比。符號越重要的班，分到的目標越多，L9 和休假不算。<br>月底約＝照目前每班平均推估到整月 ${dutyN(name,monthDays)} 班，是估計。票上的「要賣到」＝還差的金額分給剩下的班，凌晨 6 點前算前一天的班。`)}</section>`;
}
/* 三種活動混在一起排，最接近拿到的在最上面 */
function nearCard(name){
  if(NEW)return `<section class="card"><h2>${M} 月活動<small>個人進度等原站更新才看得到</small></h2><div class="tri"><button data-gs="promo"><span>每月促銷</span><b>折扣</b><em>酒類、巧克力</em></button><button data-gs="push"><span>百元券</span><b>活動</b><em>幾盒拿 1 張</em></button><button data-gs="wk"><span>酒類獎金</span><b>獎金</b><em>賣什麼有獎</em></button></div></section>`;
  const its=[];
  const pA=metrics.filter(m=>m.pt>0),pDone=pA.filter(m=>val(name,m.col)>=m.pt).length;
  pA.forEach(m=>{const v=val(name,m.col);if(v>=m.pt)return;its.push({k:v/m.pt,attr:`data-pgo="${m.col}"`,name:shortName(m.name),tag:`還差 ${fmt(m.pt-v)} ${m.unit}`,v,t:m.pt,l:'每月促銷',r:`${fmt(v)}／${fmt(m.pt)} ${m.unit}`,tiles:promoTiles(m)})});
  const ps=pushRows(name)||[],tv=ps.reduce((s,r)=>s+r.v,0);
  ps.forEach(r=>{its.push({k:r.r/r.t,attr:`data-go="${r.i}"`,name:r.c.short||r.c.name,tag:`再 ${r.gap} 個`,v:r.r,t:r.t,l:'拿下一張 100 元券',r:`已拿 ${r.v} 張`,tiles:thumbs(r.c)})});
  const wm=wineMine(name),wg=wm.filter(x=>!x.gap).reduce((s,x)=>s+x.a.reward,0);
  wm.forEach(x=>{if(!x.gap)return;its.push({k:x.r,attr:`data-wgo="${x.i}"`,name:wName(x.a),tag:`再 ${fmt(x.gap)} 元`,v:x.v,t:x.a.target,l:`拿 ${fmt(x.a.reward)} 元獎金`,r:`${fmt(x.v)}／${fmt(x.a.target)}`,tiles:wineTiles(x.a)})});
  if(!its.length&&!ps.length)return '';its.sort((x,y)=>y.k-x.k);
  const top=its.slice(0,NX||VM?0:5),rest=its.slice(NX||VM?0:5);
  return `<section class="card"><h2>${NX||VM?`${M} 月活動結算<small>資料到 ${md(rep.through)}</small>`:'快拿到的<small>最接近的在最上面</small>'}</h2>
  <div class="tri"><button data-gs="promo"><span>每月促銷</span><b class="num">${pDone}<i>／${pA.length}</i></b><em>項達標</em></button>${ps.length?`<button data-gs="push"><span>百元券</span><b class="num">${tv}</b><em>張，${fmt(tv*100)} 元</em></button>`:''}${wm.length?`<button data-gs="wk"><span>酒類獎金</span><b class="num">${fmt(wg)}</b><em>元，${wm.filter(x=>!x.gap).length} 項達標</em></button>`:''}</div>
  ${top.map(goalBox).join('')}${rest.length?`<details class="more"><summary>${NX||VM?`沒拿到的 ${rest.length} 項`:`其他 ${rest.length} 項`}</summary>${rest.map(goalBox).join('')}</details>`:''}</section>`;
}
function shotData(name){
  const I=idealOf(name),s=salesPeople.find(x=>x.name===name),p=byName[name]||{group:0};
  const rows=pushRows(name)||[],tv=rows.reduce((a,r)=>a+r.v,0);
  const items=metrics.filter(m=>m.pt>0),done=items.filter(m=>val(name,m.col)>=m.pt).length;
  const act=I?I.actual:(s?nonAt(name).a:0),T=s?s.nonTarget:0;
  let symTxt='—';try{const S=symData('non',1),q=S.people.find(x=>x.name===name);if(q&&q.exp)symTxt=(q.act/q.exp*100).toFixed(0)+'%'}catch(e){}
  const grp=salesPeople.filter(x=>x.group===p.group).map(x=>{const J=idealOf(x.name);return {n:x.name,r:(J?J.actual:nonAt(x.name).a)/(x.nonTarget||1)}}).sort((a,b)=>b.r-a.r);
  return {name:ALIAS[name]||name,g:GN[p.group]||'',act,T,I,tv,done,n:items.length,symTxt,rank:grp.findIndex(x=>x.n===name)+1,gn:grp.length,upto:I?I.upto:D};
}
function makeShot(name){
  const d=shotData(name),W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const F=(w,s)=>`${w} ${s}px -apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif`;
  const rr=(X,Y0,w,h,r)=>{x.beginPath();x.moveTo(X+r,Y0);x.arcTo(X+w,Y0,X+w,Y0+h,r);x.arcTo(X+w,Y0+h,X,Y0+h,r);x.arcTo(X,Y0+h,X,Y0,r);x.arcTo(X,Y0,X+w,Y0,r);x.closePath()};
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#0F1A2B');g.addColorStop(1,'#0F1A2B');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.textBaseline='alphabetic';x.textAlign='left';
  x.fillStyle='#A3B3CB';x.font=F(600,34);x.fillText(`${M} 月份個人達成戰報・資料到 ${M}/${d.upto}`,70,110);
  const tg=x.createLinearGradient(70,0,700,0);tg.addColorStop(0,'#F3F6FB');tg.addColorStop(.55,'#F3F6FB');tg.addColorStop(1,'#F3F6FB');x.fillStyle=tg;x.font=F(800,96);x.fillText(d.name,70,225);
  x.fillStyle='#A3B3CB';x.font=F(600,36);x.fillText(`${d.g}・非菸${d.T?'完成率':''}第 ${d.rank}／${d.gn} 名`,70,285);
  // 主進度
  const r=d.T?d.act/d.T:0;rr(70,340,W-140,330,36);x.fillStyle='#18263C';x.fill();x.strokeStyle='#2B3D5A';x.lineWidth=2;x.stroke();
  x.fillStyle='#A3B3CB';x.font=F(600,36);x.fillText(d.T?'非菸・整月完成':'非菸・這個月已賣',110,410);
  x.fillStyle=r>=1?'#FF7F72':'#5FDBA7';x.font=F(800,150);if(!d.T)x.fillStyle='#FFC83D';x.fillText(d.T?(r*100).toFixed(1)+'%':fmt(d.act),110,555);
  if(d.T){rr(110,590,W-220,26,13);x.fillStyle='#2B3D5A';x.fill();rr(110,590,Math.max(26,(W-220)*Math.min(1,r)),26,13);x.fillStyle=r>=1?'#FF7F72':'#5FDBA7';x.fill();}
  x.fillStyle='#F3F6FB';x.font=F(600,34);x.fillText(d.T?`已賣 ${fmt(d.act)} ／ 目標 ${fmt(d.T)}`:`${M} 月目標還沒公告`,110,650);
  // 四格
  const box=(i,lab,v,sub,col)=>{const bx=70+(i%2)*(W-140+30)/2,by=710+Math.floor(i/2)*250,bw=(W-140-30)/2;rr(bx,by,bw,220,30);x.fillStyle='#18263C';x.fill();x.strokeStyle='#2B3D5A';x.stroke();
    x.fillStyle='#A3B3CB';x.font=F(600,32);x.fillText(lab,bx+34,by+60);x.fillStyle=col||'#F3F6FB';x.font=F(800,76);x.fillText(v,bx+34,by+145);x.fillStyle='#A3B3CB';x.font=F(500,28);x.fillText(sub,bx+34,by+192)};
  if(d.I&&!d.T)box(0,'含菸已賣',fmt(totNow(name).a),'菸＋酒＋巧克力','#F3F6FB');else if(d.I){const gp=d.I.actual-d.I.idealNow;box(0,'今天該到',pct(d.I.actual,d.I.idealNow),(gp>=0?'多賣 ':'少賣 ')+fmt(Math.abs(gp))+' 元',gp>=0?'#FF7F72':'#5FDBA7')}else box(0,'今天該到','—','沒有班表資料');
  box(1,'百元券',NEW?'—':d.tv+' 張',NEW?'資料還沒進來':'百元券 NT$ '+fmt(d.tv*100),'#FFC83D');
  box(2,'每月促銷',NEW?'—':`${d.done}／${d.n}`,NEW?'目標還沒公告':'項達標',d.done===d.n&&d.n?'#FF7F72':'#F3F6FB');
  box(3,'符號指數',d.symTxt,'100%＝跟同符號平均一樣','#8DB8F0');
  x.textAlign='center';x.fillStyle='#A3B3CB';x.font=F(800,34);x.fillText('製作人 · 朱韋任',W/2,1262);x.fillStyle='#A3B3CB';x.font=F(600,26);x.fillText('請不要未經同意就轉用、散布',W/2,1304);
  return c;
}
/* ================= 排名圖（一張圖分享，內容跟畫面上目前的組別、日期、排序一樣） ================= */
let RANK=null;
const RBTN='<div class="rbtn"><button type="button" class="btn" data-rimg>分享排名圖</button></div>';
function makeRank(R){
  const n=R.rows.length,W=1080,rh=n>24?62:72,top=R.legend?300:262,H=top+n*rh+(R.foot?56:0)+120,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const F=(w,s)=>`${w} ${s}px -apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif`;
  const T=(t,X,Y0,f,col,al)=>{x.font=f;x.fillStyle=col;x.textAlign=al||'left';x.fillText(t,X,Y0)};
  const box=(X,Y0,w,h,r)=>{r=Math.min(r,w/2,h/2);x.beginPath();x.moveTo(X+r,Y0);x.arcTo(X+w,Y0,X+w,Y0+h,r);x.arcTo(X+w,Y0+h,X,Y0+h,r);x.arcTo(X,Y0+h,X,Y0,r);x.arcTo(X,Y0,X+w,Y0,r);x.closePath()};
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0F1A2B');g.addColorStop(1,'#0F1A2B');x.fillStyle=g;x.fillRect(0,0,W,H);x.textBaseline='alphabetic';
  let fs=58;x.font=F(800,fs);while(x.measureText(R.title).width>W-120&&fs>34)x.font=F(800,--fs);
  T(R.title,60,98,F(800,fs),'#F3F6FB');T(R.sub,60,152,F(600,30),'#A3B3CB');
  let ly=196;if(R.legend){let lx=60;R.legend.forEach(([t,col])=>{x.fillStyle=col;box(lx,ly-20,22,22,6);x.fill();T(t,lx+30,ly,F(600,26),'#C9D4E5');lx+=30+x.measureText(t).width+34})}
  const hasSide=R.rows.some(r=>r.s),vx=hasSide?880:W-60,bx=340,bw=(hasSide?690:850)-bx,cy=top-18;
  T('姓名',130,cy,F(600,24),'#7F91AD');T(R.vh,vx,cy,F(600,24),'#7F91AD','right');if(hasSide)T(R.sh||'',W-60,cy,F(600,24),'#7F91AD','right');
  const mx=Math.max(1,...R.rows.map(r=>Math.abs(r.v)));
  R.rows.forEach((r,i)=>{const y=top+i*rh,m=y+rh/2;
    if(i%2===0){x.fillStyle='rgba(255,255,255,.035)';x.fillRect(40,y,W-80,rh)}
    T(String(i+1),100,m+11,F(800,30),i<3&&!R.plain?'#FFC83D':'#7F91AD','right');
    T(r.n,130,m+11,F(800,32),'#F3F6FB');if(r.k)T(r.k,242,m+9,F(600,23),r.g===1?'#A3B3CB':'#8DB8F0');
    box(bx,m-11,bw,22,11);x.fillStyle='#2B3D5A';x.fill();
    const w=Math.max(0,r.v)/mx*bw;if(w>1){x.save();box(bx,m-11,Math.max(w,8),22,11);x.clip();let X=bx;const sg=r.seg&&r.v>0?r.seg:[[r.v,'#FFC83D']],sm=sg.reduce((a,q)=>a+q[0],0)||1;sg.forEach(([v,col])=>{const q=v/sm*Math.max(w,8);x.fillStyle=col;x.fillRect(X,m-11,q+1,22);X+=q});x.restore()}
    T(r.t,vx,m+11,F(800,32),'#F3F6FB','right');if(r.s)T(r.s,W-60,m+10,F(800,27),r.c||'#A3B3CB','right')});
  let fy=top+n*rh;if(R.foot){T(R.foot,60,fy+42,F(500,24),'#A3B3CB');fy+=56}
  T('製作人 · 朱韋任',W/2,fy+58,F(800,28),'#A3B3CB','center');T('請不要未經同意就轉用、散布',W/2,fy+94,F(600,22),'#A3B3CB','center');
  return c;
}
function showCanvas(c,fn,ttl){c.toBlob(bl=>{if(!bl)return;const url=URL.createObjectURL(bl);
    let el=document.getElementById('shot');if(!el){el=document.createElement('div');el.id='shot';document.body.appendChild(el)}
    const file=typeof File!=='undefined'?new File([bl],fn,{type:'image/png'}):null,canShare=file&&navigator.canShare&&navigator.canShare({files:[file]});
    el.innerHTML=`<div class="shtop"><b>${esc(ttl)}</b><button class="lbx" data-shx aria-label="關閉">✕</button></div><div class="shimg"><img alt="${esc(ttl)}" src="${url}"></div><div class="shbtn">${canShare?'<button data-shs>分享／存到相簿</button>':''}<a download="${esc(fn)}" href="${url}">下載圖片</a></div><span>手機也可以長按圖片 → 加入「照片」</span>`;
    el.hidden=false;
    el.onclick=e=>{if(e.target.closest('[data-shx]')||e.target===el){el.hidden=true;URL.revokeObjectURL(url)}else if(e.target.closest('[data-shs]')){navigator.share({files:[file]}).catch(()=>{})}};
  },'image/png')}
function openShot(name){showCanvas(makeShot(name),`戰報_${ALIAS[name]||name}_${M}-${shotData(name).upto}.png`,'我的戰報圖')}
const gLab=()=>groupPref.v==='all'?'一組＋二組':GN[groupPref.v]+' '+STORE[groupPref.v],nmOf=n=>ALIAS[n]||n;

let FOLD=(()=>{try{return JSON.parse(store.get('fold')||'{}')}catch(e){return {}}})();
function fold(key,html,def){if(!html)return html;html=html.trim();if(!/^<div class="card[^"]*"><h2>/.test(html))return html;const st=key in FOLD?FOLD[key]:def;
  return html.replace(/^<div class="card([^"]*)"><h2>([\s\S]*?)<\/h2>/,(m,c,h)=>`<details class="card fold${c}" data-fold="${key}"${st?' open':''}><summary><h2>${h}</h2></summary>`).replace(/<\/div>$/,'</details>')}
document.addEventListener('toggle',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.fold;if(k){FOLD[k]=e.target.open;store.set('fold',JSON.stringify(FOLD))}},true);
function viewMe(){
  if(!me)return `<div class="card"><p class="empty">先在上面選你的名字，這頁就會列出你下一班要賣多少、哪些獎勵快拿到了。</p></div>`;
  return (NX&&!NEW?`<button type="button" class="nxb" data-nx="1"><b>${NX.m} 月活動更新了</b><span>折扣、百元券、酒類獎金</span></button>`:'')+ticket(me)+nearCard(me)+monthCard(me)+fold('cal2',idealCard(me),true)+fold('sym2',symCard(me),false)+`<button type="button" class="btn wide" data-shot>產生我的戰報圖</button>`;
}

/* ================= 每月促銷 ================= */
let promoKind='owe',promoCol=0,promoSort=store.get('pso')||'near';
/* ================= 促銷項目 → 商品卡（酒類圖鑑／巧克力圖鑑） ================= */
const LIQ_URL='https://xsos32-design.github.io/dutyliquorwiki/';
const CHOC_CODES={'SOUVENIR Biscuits 20PCS':['273270601191'],'SOUVENIR 3x4 Multipack TW':['273270601190'],'Mini Chocolate Bar Bag':['273270730030'],'Famous Irish Mini Chocbar':['273270730031']};
const CHOC_PRE={GODIVA:'2732706',LINDT:'2732713'};
const nrm=x=>String(x).replace(/[\s\/／]/g,'').toLowerCase();
const liqOk=()=>window.LIQ&&window.LIQ.p.indexOf(`${Y}/${M}/`)===0;
function prodsOf(m){
  if(m.kind==='wine'){const k=nrm(m.name);return liqOk()?window.LIQ.items.filter(x=>k.includes(nrm(x[1]))).map(x=>({nm:x[3],sub:x[1],pr:x[4],img:x[5],href:LIQ_URL+'#'+x[2],tl:x[6]||[],tags:(x[6]||[]).map(t=>`<em class="pb t85">${esc(zoneTxt(t))}</em>`).join('')})):[]}
  const W=window.WIKI||{},mk=k=>{const w=W[k],p=promoOf(k);if(!w)return null;return {w,nm:w[2],sub:w[1],pr:p&&p.tier==='FIX'?p.sale:(p&&p.price)||w[5]||0,img:smallImg(w),href:WIKI_URL+'#c'+w[0],tags:p&&p.tier?(p.tier==='FIX'?'<em class="pb tfx">單件特價</em>':`<em class="pb ${TCLS[p.tier]||''}">${esc(TBADGE[p.tier]||p.tlabel)}</em>`):'',deal:!!(p&&p.tier)}};
  if(CHOC_CODES[m.name])return CHOC_CODES[m.name].map(mk).filter(Boolean);
  const pre=CHOC_PRE[m.name]||(/^07/.test(m.name)?'27':null);if(!pre)return [];
  return Object.keys(W).filter(k=>k.startsWith(pre)&&promoOf(k)).map(mk).filter(x=>x&&x.pr).sort((x,y)=>y.deal-x.deal||y.pr-x.pr);
}
const moreLink=m=>m.kind==='choc'&&(CHOC_PRE[m.name]||/^07/.test(m.name))?`<a class="mlk" target="_blank" rel="noopener" href="https://xsos32-design.github.io/chocolatepromo/">看${CHOC_PRE[m.name]?esc(m.name):'全部巧克力'}這個月的折扣</a>`:'';
// 金額目標：這一項要再賣幾個（原價約略算）；數量目標：直接寫還差幾個
const needTxt=(x,gap,unit)=>gap>0&&unit==='元'&&x.pr?`再賣 ${Math.ceil(gap/x.pr)} 個就達標`:'';
function prodStrip(m,gap){const all=prodsOf(m),ps=all.slice(0,12);if(!ps.length)return moreLink(m)||`<p class="note">這項還沒有對到商品卡</p>`;
  return `<div class="cl">${ps.map(x=>`<a class="cb" target="_blank" rel="noopener" href="${esc(x.href)}">${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy">`:'<b>無照片</b>'}<span class="cn">${esc(x.nm)}</span><span class="cp">${x.pr?'$'+fmt(x.pr):''}</span>${x.tags}${needTxt(x,gap,m.unit)?`<span class="cc near">${needTxt(x,gap,m.unit)}</span>`:''}<span class="clk">看商品卡</span></a>`).join('')}</div>${moreLink(m)}`}
function prodList(m,gap){const all=prodsOf(m);if(!all.length)return moreLink(m)?`<div class="card">${moreLink(m)}</div>`:'';if(all.length>6)return `<div class="card"><h2>可以賣這些<small>有折扣的排前面</small></h2>${prodStrip(m,gap)}</div>`;
  return `<div class="card"><h2>${all.length>1?'賣這些都算':'就是賣這個'}<small>點了看商品卡</small></h2>${all.map(x=>`<a class="pc" target="_blank" rel="noopener" href="${esc(x.href)}">${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy">`:'<b>無照片</b>'}<span><b>${esc(x.nm)}</b><small>${esc(x.sub)}</small><span class="pcp">${x.pr?'$'+fmt(x.pr):''} ${x.tags}</span></span><i>商品卡</i></a>`).join('')}</div>`}
/* 酒類品項、照片、售價、折扣：開促銷分頁時跟酒類圖鑑同步一次 */
const zoneTxt=t=>/籍顧客限定$/.test(t)?t.replace('顧客限定','')+(window.LIQ.zone&&window.LIQ.zp===window.LIQ.p?'：'+window.LIQ.zone:'才有折扣'):t;
function syncLiq(){if(window.LIQ_SYNC)return;window.LIQ_SYNC=1;const g=u=>fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r});
  Promise.all([g('/dutyliquorwiki/').then(r=>r.text()),g('/dutyliquorwiki/search.json').then(r=>r.json()),g('/promotion/').then(r=>r.text()).catch(()=>'')]).then(([h,S,pm])=>{
    const lc=Object.assign({},window.LIQC),sn={};S.items.forEach(i=>{if(i.s==='w')(String(i.q||'').match(/\b28\d{10,11}\b/g)||[]).forEach(c=>{const k=c.slice(0,12);if(!sn[k]){sn[k]=1;lc[k]=[i.i,i.n,i.p||0,i.g||'']}})});window.LIQC=lc;
    const m=h.match(/<script id="SHPRESET" type="application\/json">([\s\S]*?)<\/script>/);if(!m)return;const d=JSON.parse(m[1]);if(String(d.period).indexOf(`${Y}/${M}/`)!==0)return;
    const by={},dc={};S.items.forEach(i=>{if(i.s==='w')by[i.i]=i});(d.disc||[]).forEach(q=>q.items.forEach(i=>{const id=i[i.length-1];(dc[id]=dc[id]||[]).push(q.grp)}));
    const nw={p:d.period,items:[].concat(...d.targets.map(t=>t.items.map(([c,n,id])=>{const x=by[id]||{};return [c,n,id,x.n||n,x.p||0,x.g||'',dc[id]||[]]})))};
    const z=pm.match(/"t": ?"日、韓、港、澳籍顧客限定"[^{}\[]*?"sub": ?"([^"・]+)/);if(z){nw.zone=z[1];nw.zp=nw.p}else if(window.LIQ.zp===nw.p){nw.zone=window.LIQ.zone;nw.zp=nw.p}
    window.LIQ_SYNC=2;if(JSON.stringify(nw)!==JSON.stringify(window.LIQ)){window.LIQ=nw;if(tab!=='sales')render()}}).catch(()=>{window.LIQ_SYNC=0})}
function viewPromo(){
  const kinds=[['wine','酒類'],['choc','巧克力']].filter(([k])=>metrics.some(m=>m.kind===k));
  if(!kinds.length)return '<div class="card"><p class="empty">本月沒有促銷項目資料</p></div>';
  syncLiq();
  const owe=me?metrics.filter(m=>m.pt>0).map(m=>{const a=val(me,m.col);return {...m,a,gap:Math.max(0,m.pt-a)}}).filter(m=>m.gap).sort((x,y)=>y.a/y.pt-x.a/x.pt||x.gap*(x.unit==='元'?0:1)-y.gap*(y.unit==='元'?0:1)):[];
  if(owe.length)kinds.unshift(['owe','還沒達標']);
  if(!kinds.some(([k])=>k===promoKind))promoKind=kinds[0][0];
  const list=promoKind==='owe'?metrics:metrics.filter(m=>m.kind===promoKind);
  const kindBar=`<div class="seg kind">${kinds.map(([k,l])=>`<button data-pk="${k}" data-k="${k}" aria-pressed="${promoKind===k}">${l} ${k==='owe'?owe.length:metrics.filter(x=>x.kind===k).length}</button>`).join('')}</div>`;
  if(!list.some(m=>m.col===promoCol)){
    promoCol=0;
    if(promoKind==='owe')return `${kindBar}${owe.map(m=>`<div class="card owe"><h2>${esc(shortName(m.name))}<small class="need">還差 ${fmt(m.gap)} ${m.unit}</small></h2><span class="pb2"><i style="width:${clamp(m.a/m.pt*100)}%"></i></span><div class="pm"><span>我 ${fmt(m.a)}／${fmt(m.pt)} ${m.unit}${m.name.includes(' / ')?'，下面任一款都算':''}</span><button type="button" class="go" data-pcol="${m.col}">看排名</button></div>${prodStrip(m,m.gap)}</div>`).join('')}<p class="note">點商品開商品卡。資料到 ${md(rep.through)}。${owe.some(m=>m.unit==='元')?'「再賣幾個」用原價約略算，有打折會再多一點。':''}</p>`;
    const its=list.map(m=>{const tot=data.people.reduce((s,p)=>s+(p.values[m.col]||0),0),ct=m.combinedTarget||0,a=me?val(me,m.col):0;
      const rk=me?1+data.people.filter(p=>(p.values[m.col]||0)>a).length:0;
      return {...m,tot,ct,a,rk,r:m.pt?a/m.pt:-1,gr:ct?tot/ct:-1,hit:m.pt?data.people.filter(p=>(p.values[m.col]||0)>=m.pt).length:0}});
    const S={near:(x,y)=>{const f=i=>i.r<0?-2:i.r>=1?-1:i.r;return f(y)-f(x)},grp:(x,y)=>(x.gr<0?9:x.gr)-(y.gr<0?9:y.gr),org:()=>0};
    const so=!me&&promoSort==='near'?'grp':promoSort;its.sort(S[so]||S.near);
    const wt=its.filter(i=>i.pt),dn=wt.filter(i=>i.a>=i.pt).length;
    return `${kindBar}<div class="card"><h2>${promoKind==='wine'?'酒類':'巧克力'}<small>${me?`達標 ${dn}／${wt.length} 項`:'到「我的」選名字可看自己進度'}</small></h2>
    <div class="seg sm3">${[...(me?[['near','我最接近達標']]:[]),['grp','兩組最落後'],['org','原表順序']].map(([v,l])=>`<button data-pso="${v}" aria-pressed="${so===v}">${l}</button>`).join('')}</div>
    ${its.map(i=>{return goalBox({attr:`data-pcol="${i.col}"`,name:shortName(i.name),tag:!me?'':i.pt?(i.a>=i.pt?overTxt(i.a,i.pt,i.unit):`還差 ${fmt(i.pt-i.a)} ${i.unit}`):'',v:i.a,t:i.pt,tiles:promoTiles(i),l:me?`我 ${fmt(i.a)}${i.pt?`／${fmt(i.pt)}`:''} ${i.unit}${i.a?`，第 ${i.rk} 名`:''}`:'',r:`兩組 ${i.ct?pct(i.tot,i.ct):fmt(i.tot)+' '+i.unit}`})}).join('')}
    <p class="note">資料到 ${md(rep.through)}。</p></div>`;
  }
  const m=list.find(x=>x.col===promoCol),hasT=m.pt>0,ct=m.combinedTarget||0;
  const tot=data.people.reduce((s,p)=>s+(p.values[m.col]||0),0);
  const gap=Math.max(0,ct-tot);
  const rows=data.people.filter(p=>inGroup(p.group)).map(p=>({name:p.name,group:p.group,v:p.values[m.col]||0})).sort((a,b)=>b.v-a.v);
  const hit=hasT?rows.filter(r=>r.v>=m.pt).length:0;
  
  const mv=me?val(me,m.col):0;
  {const h=rows.filter(r=>r.v>0);RANK={fn:`${M}月促銷_${shortName(m.name)}`,title:`${M} 月促銷・${shortName(m.name)}`,sub:`${gLab()}・資料到 ${md(rep.through)}${hasT?`・每人目標 ${fmt(m.pt)} ${m.unit}・${hit} 人達標`:''}`,vh:'實績',sh:hasT?'達成率':'',rows:h.map(r=>({n:nmOf(r.name),g:r.group,k:groupPref.v==='all'?GN[r.group]:'',v:r.v,t:fmt(r.v)+' '+m.unit,s:hasT?(r.v/m.pt*100).toFixed(0)+'%':'',c:hasT&&r.v>=m.pt?'#FF7F72':'#5FDBA7'})),foot:rows.length>h.length?`另有 ${rows.length-h.length} 人還沒有業績`:''}}
  return `<button type="button" class="back" data-pcol="0">‹ ${promoKind==='owe'?'還沒達標的':promoKind==='wine'?'全部酒類項目':'全部巧克力項目'}</button>
  <div class="card"><h2>${esc(shortName(m.name))}<small>${hasT?`每人目標 ${fmt(m.pt)} ${m.unit}`:'本月未設個人目標'}</small></h2>
  ${me&&hasT?`<p class="note" style="margin:0 2px 8px">我 ${fmt(mv)}／${fmt(m.pt)} ${m.unit}，${mv>=m.pt?`<span class="okc">${overTxt(mv,m.pt,m.unit)}</span>`:`<span class="need">還差 ${fmt(m.pt-mv)} ${m.unit}</span>`}</p>`:''}
  ${ct?`${kpis([{l:'兩組累計',v:fmt(tot)},{l:'達成率',v:pct(tot,ct),c:tot>=ct?'ok':''},{l:'月底預估',v:pct(proj(tot),ct),c:proj(tot)>=ct?'ok':'bad'}])}${bar(tot,ct,true)}<p class="note">兩組目標 ${fmt(ct)} ${m.unit}${gap?` · 尚差 ${fmt(gap)}${remain?`，${M}/${D} 之後還有 ${remain} 天，兩組平均每天要 ${fmt(perDay(gap))}`:''}`:`，<span class="okc">${overTxt(tot,ct,m.unit)}</span>`}</p>`:kpis([{l:'兩組累計',v:fmt(tot)+' '+m.unit},{l:'有銷售人數',v:data.people.filter(p=>p.values[m.col]).length+' 人'},{l:'月底預估',v:fmt(proj(tot))}])}</div>
  ${prodList(m,me&&hasT?Math.max(0,m.pt-mv):0)}
  <div class="card"><h2>個人排名<small>${hasT?`達標 ${hit}／${rows.length} 人`:`${rows.length} 人`}</small></h2>${groupBtns()}
  ${rankTable(rows,hasT?[{h:'實績',f:r=>`<b>${fmt(r.v)}</b>`},{h:'達成',f:r=>`<span class="${r.v>=m.pt?'okc':'bad'}">${pct(r.v,m.pt)}</span><div class="mini ${r.v>=m.pt?'ok':''}"><i style="width:${clamp(r.v/m.pt*100)}%"></i></div>`}]:[{h:'實績',f:r=>`<b>${fmt(r.v)}</b> ${m.unit}`}])}</div>`;
}

/* ================= 酒類獎金：單月滿額拿獎金（個人實績即時讀原站） ================= */
const WINE=(()=>{try{const W=wineActivities,ds=W.flatMap(a=>a.people.flatMap(p=>p.records.map(r=>r.date))).sort(),to=ds[ds.length-1]||'';return to.slice(0,7)===rep.through.slice(0,7)?{acts:W,to}:null}catch(e){return null}})();
let wineIdx=null;
const wName=a=>a.name.replace(/\s*指定\s*(\d+)\s*款/,' 指定 $1 款');
const wOf=(a,n)=>{const p=a.people.find(x=>x.name===n);return p?p.amount:0};
function wineMine(n){return WINE?WINE.acts.map((a,i)=>{const v=wOf(a,n);return {i,a,v,gap:Math.max(0,a.target-v),r:v/a.target}}):[]}
function wineProds(a){const L=window.LIQC||{};return a.products.map(p=>{const w=L[p.code],u=Math.max(0,...a.people.flatMap(q=>q.records.filter(r=>String(r.sku).indexOf(p.code)===0&&r.qty>0).map(r=>r.amount/r.qty)));return {nm:w?w[1]:p.name,sub:p.name,pr:(w&&w[2])||Math.round(u),img:w?w[3]:'',href:w?LIQ_URL+'#'+w[0]:''}})}
function viewWineOne(){
  const a=WINE.acts[wineIdx],v=me?wOf(a,me):0,gap=Math.max(0,a.target-v),mp=me&&a.people.find(x=>x.name===me),rec=mp?[...mp.records].sort((x,y)=>x.date<y.date?1:-1):[];
  const tot=a.people.reduce((s,p)=>s+p.amount,0),g=[1,2].map(n=>a.people.filter(p=>p.group===n).reduce((s,p)=>s+p.amount,0));
  const rows=a.people.filter(p=>inGroup(p.group)).map(p=>({name:p.name,group:p.group,v:p.amount})).sort((x,y)=>y.v-x.v),hit=rows.filter(r=>r.v>=a.target).length,h=rows.filter(r=>r.v>0);
  RANK={fn:`${M}月酒類獎金_${wName(a)}`,title:`${M} 月酒類獎金・${wName(a)}`,sub:`${gLab()}・資料到 ${md(WINE.to)}・滿 ${fmt(a.target)} 元拿 ${fmt(a.reward)} 元・${hit} 人達標`,vh:'實售',sh:'達成率',rows:h.map(r=>({n:nmOf(r.name),g:r.group,k:groupPref.v==='all'?GN[r.group]:'',v:r.v,t:fmt(r.v),s:(r.v/a.target*100).toFixed(0)+'%'})),foot:`單月累計滿 ${fmt(a.target)} 元，獎金 ${fmt(a.reward)} 元`};
  const ps=wineProds(a);
  return `<button type="button" class="back" data-wi="-1">‹ 全部酒類獎金</button>
  <div class="card"><h2>${esc(wName(a))}<small>滿 ${fmt(a.target)} 元拿 ${fmt(a.reward)} 元</small></h2>
  ${me?`<p class="note" style="margin:0 2px 8px">我 ${fmt(v)}／${fmt(a.target)} 元，${gap?`<span class="need">還差 ${fmt(gap)} 元</span>`:`<span class="okc">${overTxt(v,a.target,'元')}，獎金 ${fmt(a.reward)} 元</span>`}</p><span class="pb2 ${gap?'':'ok'}"><i style="width:${clamp(v/a.target*100)}%"></i></span>`:''}
  ${rec.length?`<div class="h3">我賣出的</div>${rec.map(r=>`<div class="row"><div class="l"><b>${esc(r.product)}</b><span class="sm">${md(r.date)}・${r.qty} 瓶</span></div><b>${fmt(r.amount)}</b></div>`).join('')}`:''}</div>
  <div class="card"><h2>${ps.length>1?'賣這些都算':'就是賣這個'}<small>點了看商品卡</small></h2>${ps.map(x=>`<${x.href?`a target="_blank" rel="noopener" href="${esc(x.href)}"`:'div'} class="pc">${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy">`:'<b>無照片</b>'}<span><b>${esc(x.nm)}</b><small>${esc(x.sub)}</small><span class="pcp">${x.pr?'$'+fmt(x.pr):''}${me&&gap&&x.pr?` <em class="need">再賣 ${Math.ceil(gap/x.pr)} 瓶就達標</em>`:''}</span></span>${x.href?'<i>商品卡</i>':''}</${x.href?'a':'div'}>`).join('')}${me&&gap?'<p class="note">「再賣幾瓶」用定價約略算，有打折會再多一點。</p>':''}</div>
  <div class="card"><h2>個人排名<small>達標 ${hit}／${rows.length} 人</small></h2>${groupBtns()}${kpis([{l:'兩組合計',v:fmt(tot)},{l:'一組',v:fmt(g[0])},{l:'二組',v:fmt(g[1])}])}
  ${rankTable(rows,[{h:'實售',f:r=>`<b>${fmt(r.v)}</b>`},{h:'達成',f:r=>`<span class="${r.v>=a.target?'okc':'bad'}">${pct(r.v,a.target)}</span><span class="sm">${r.v>=a.target?`拿 ${fmt(a.reward)} 元`:`差 ${fmt(a.target-r.v)}`}</span>`}])}<p class="note">二期入境夜一、二組，全區各倉庫實售，${M}/1–${md(WINE.to)}。</p></div>`;
}
function wineList(){
  if(!WINE)return '';const its=wineMine(me).sort((x,y)=>(x.gap?0:1)-(y.gap?0:1)||y.r-x.r),got=its.filter(x=>!x.gap).reduce((s,x)=>s+x.a.reward,0);if(!me)its.sort((x,y)=>x.i-y.i);
  return `<div class="card"><h2>單月滿額拿獎金<small>${me?`我達標 ${its.filter(x=>!x.gap).length}／${its.length} 項，獎金 ${fmt(got)} 元`:'到「我的」選名字可看自己進度'}</small></h2>
  ${its.map(x=>{return goalBox({attr:`data-wi="${x.i}"`,name:wName(x.a),tag:me?(x.gap?`再 ${fmt(x.gap)} 元`:overTxt(x.v,x.a.target,'元')):'',v:x.v,t:x.a.target,tiles:wineTiles(x.a),l:`滿 ${fmt(x.a.target)} 元拿 ${fmt(x.a.reward)} 元`,r:`${x.a.people.filter(p=>p.amount>=x.a.target).length} 人達標`})}).join('')}
  <p class="note">資料到 ${md(WINE.to)}。</p></div>`;
}
/* ================= Push money ================= */
let pushIdx='all';
function viewWhisky(){
  syncLiq();if(WINE&&wineIdx!=null&&WINE.acts[wineIdx])return viewWineOne();
  const W=window.WHISKY&&window.WHISKY.month===rep.through.slice(0,7)?window.WHISKY:null,L=window.LIQC||{};
  if(!W&&!WINE)return '<div class="card"><p class="empty">這個月還沒有酒類獎金資料</p></div>';
  const gs=W?W.groups.filter(g=>!(WINE&&/單月銷售累計滿/.test(g.rule))):[];
  const one=(g,[c,n])=>{const w=L[c.slice(0,12)],r=g.rule.replace(/^每銷售 1 瓶，/,'').replace('每瓶獎金','獎金'),T=w?'a':'div';
    return `<${T} class="pc" ${w?`target="_blank" rel="noopener" href="${esc(LIQ_URL+'#'+w[0])}"`:''}>${w&&w[3]?`<img src="${esc(w[3])}" alt="" loading="lazy">`:'<b>無照片</b>'}<span><b>${esc(w?w[1]:n)}</b><small>${esc(n)}，${esc(c)}</small><span class="pcp">${w&&w[2]?'$'+fmt(w[2]):''}</span><span class="rw">賣 1 瓶${/^送/.test(r)?'':'，'}${esc(r)}</span>${g.note?`<small>${esc(g.note)}</small>`:''}</span></${T}>`};
  return wineList()+(gs.length?`<div class="card"><h2>賣一瓶就有獎<small>${gs.reduce((n,g)=>n+g.items.length,0)} 款，點了開商品卡</small></h2>${gs.map(g=>g.items.map(i=>one(g,i)).join('')).join('')}</div>`:'');
}
function viewPush(){
  const vouch=it=>Math.floor(it.qty/campaigns[it.activity].threshold),mr=me&&pushRows(me);
  if(pushIdx!=='all'&&!campaigns[Number(pushIdx)])pushIdx='all';
  const all=pushIdx==='all',c=all?null:campaigns[Number(pushIdx)];
  const rows0=people.map(p=>{const g=byName[p.name]?byName[p.name].group:0;if(all)return {name:p.name,group:g,qty:p.items.reduce((s,i)=>s+i.qty,0),v:p.items.reduce((s,i)=>s+vouch(i),0)};const it=p.items[Number(pushIdx)];return {name:p.name,group:g,qty:it.qty,v:vouch(it),gap:c.threshold-it.qty%c.threshold}});
  const rows=rows0.filter(r=>inGroup(r.group)).sort((a,b)=>b.v-a.v||b.qty-a.qty),tv=rows0.reduce((s,r)=>s+r.v,0),tq=rows0.reduce((s,r)=>s+r.qty,0);
  {const h=rows.filter(r=>r.qty>0);RANK={fn:`${M}月_百元券_${c?c.short:'全部'}`,title:`${M} 月百元券・${c?c.short:'全部活動'}`,sub:`${gLab()}・資料到 ${md(PUSH_TH)}・${fmt(h.reduce((a,r)=>a+r.qty,0))} 個・${fmt(h.reduce((a,r)=>a+r.v,0))} 張券`,vh:'百元券',sh:'個數',rows:h.map(r=>({n:nmOf(r.name),g:r.group,k:groupPref.v==='all'?GN[r.group]:'',v:r.qty,t:r.v+' 張',s:fmt(r.qty)+' 個'})),foot:c?`每 ${c.threshold} 個得 1 張百元券`:'每個活動分開累積'}}
  const rank=(cols)=>`<div class="card"><h2>${all?'全部活動排名':'個人排名'}<small>兩組共 ${fmt(tv)} 張</small></h2>${groupBtns()}${rankTable(rows,cols)}${RBTN}</div>`;
  if(all){
    const its=campaigns.map((c,i)=>({c,i,r:mr&&mr.find(x=>x.i===i)}));if(mr)its.sort((a,b)=>a.r.gap/a.r.t-b.r.gap/b.r.t);
    const mv=mr?mr.reduce((s,r)=>s+r.v,0):0,pj=mr?mr.reduce((s,r)=>s+r.pj,0):0;
    return `<div class="card"><h2>${mr?`我拿到 ${mv} 張`:'百元券活動'}<small>${mr?`${fmt(mv*100)} 元，月底約 ${pj} 張`:'到「我的」選名字可看自己進度'}</small></h2>
    ${its.map(({c,i,r})=>`${goalBox({attr:`data-pi="${i}"`,name:c.short||c.name,tag:r?`再 ${r.gap} 個`:'',v:r?r.r:0,t:c.threshold,l:`每 ${c.threshold} 個拿 1 張 100 元券`,r:r?`賣 ${r.qty} 個，拿 ${r.v} 張`:'',tiles:thumbs(c)})}`).join('')}
    ${mr?comboBlock(mr):''}
    ${how('活動規則',`${M}/1 到 ${M}/${monthDays}，每個活動分開累積，每達門檻得 7-ELEVEN 100 元禮券，沒有上限。這裡是試算，實際依公司公告。資料到 ${md(PUSH_TH)}。`)}</div>${rank([{h:'賣出',f:r=>fmt(r.qty)+' 個'},{h:'百元券',f:r=>`<b>${r.v}</b> 張`}])}`;
  }
  const r=mr&&mr.find(x=>x.i===Number(pushIdx));
  return `<button type="button" class="back" data-pi="all">‹ 全部百元券活動</button><div class="card"><h2>${esc(c.name)}<small class="need">${r?`再 ${r.gap} 個`:''}</small></h2>
  ${r?`<span class="pb2"><i style="width:${clamp(r.r/r.t*100)}%"></i></span>`:''}<div class="pm"><span>每 ${c.threshold} 個拿 1 張 100 元券</span><span>${r?`賣 ${r.qty} 個，拿 ${r.v} 張`:''}</span></div>
  ${thumbs(c)}<details class="how"><summary>算在內的品號（${c.products.length}）</summary><div>${c.products.map(x=>`${x.code} ${esc(x.name)}${x.sold?'':'（還沒人賣出）'}`).join('<br>')}</div></details></div>
  ${rank([{h:'賣出',f:r=>fmt(r.qty)+' 個'},{h:'百元券',f:r=>`<b>${r.v}</b> 張`},{h:'下一張',f:r=>`<span class="${r.gap<=2?'yl':''}">差 ${r.gap}</span>`}])}`;
}

/* ================= 個人業績 ================= */
let salesMode=store.get('sm')||'total';
function viewSales(){
  const k=salesMode,tk=k+'Target';
  const segM=`<div class="seg">${[['total','含菸總業績'],['non','非菸業績']].map(([v,l])=>`<button data-sm="${v}" aria-pressed="${k===v}">${l}</button>`).join('')}</div>`;
  let cal='';
  if(PU().length){if(k==='total'&&!SEL.m&&!PU().some(u=>u.from>=SEL.f&&u.to<=SEL.t))SEL=quick('last');if(!SEL.m&&(SEL.f<1||SEL.t>monthDays||SEL.f>SEL.t))SEL={m:1};cal=calCard();if(!SEL.m)return segM+cal+viewPeriod()}
  const cur=p=>{if(k==='total')return totNow(p.name);const I=SC?idealOf(p.name):null;return I?{a:I.actual,upto:I.upto}:nonAt(p.name)};
  const U=Math.max(D,...salesPeople.map(p=>cur(p).upto)),pjU=a=>a/U*monthDays;
  const tot=salesPeople.reduce((s,p)=>s+cur(p).a,0),tgt=salesTargets[1][k]+salesTargets[2][k];
  const grp=[1,2].map(g=>{const a=salesPeople.filter(p=>p.group===g).reduce((s,p)=>s+cur(p).a,0),t=salesTargets[g][k];return `<div class="row"><div class="l"><b>${GN[g]}（${STORE[g]}）</b><span class="sm">${!t?`平均每人 ${fmt(a/(salesPeople.filter(p=>p.group===g&&cur(p).a>0).length||1))}（有業績的人）`:`${fmt(a)}／${fmt(t)}`}</span>${!t?`</div><b class="num">${fmt(a)}</b></div>`:`<span class="sm">${gapEl(a,t)}，月底約 ${pct(pjU(a),t)}（估計）</span>${stepRow(a,t)}${bar(a,t,true,pjU(a))}</div><b class="num ${a>=t?'okc':'bad'}">${pct(a,t)}</b></div>`}`}).join('');
  const nonI=k==='non'&&SC;
  // 非菸模式：實績統一用理想計算的同一截止日（累計表＋日報），避免兩個數字日期不同
  const rows=salesPeople.filter(p=>inGroup(p.group)).map(p=>{const I=nonI?idealOf(p.name):null;const c=cur(p),v=c.a,upto=c.upto;return {name:p.name,group:p.group,v,t:p[tk],id:I?I.idealNow:null,est:I&&I.est,pj:I&&I.idealNow?v/I.idealNow*I.T:projDuty(p.name,v,upto,c.base)}}).sort((a,b)=>{if(!nonI)return b.v-a.v;const r=x=>x.id?x.v/x.id:-1;return r(b)-r(a)||b.v-a.v});
  const asOf=nonI?Math.max(...rows.map(r=>0),0):0;
  const ex=rows.find(r=>r.name===me);
  {const up=nonI?Math.max(D,...rows.map(r=>{const I=idealOf(r.name);return I?I.upto:0})):U,sv=rows.reduce((a,r)=>a+r.v,0);
  RANK={fn:`${M}月累計_${WD()}`,title:`${M} 月${WD()}累計排名`,sub:`${gLab()}・到 ${M}/${up}・合計 ${fmt(sv)}`,vh:'已賣',sh:!tgt?'':nonI?'今天該到':'整月完成',rows:rows.filter(r=>r.v>0).map(r=>{const q=nonI?(r.id?r.v/r.id:null):(r.t?r.v/r.t:null);return {n:nmOf(r.name),g:r.group,k:groupPref.v==='all'?GN[r.group]:'',v:nonI&&tgt?(q||0):r.v,t:fmt(r.v),s:!tgt?'':q==null?'—':(q*100).toFixed(0)+'%',c:q==null?'#7F91AD':q>=1?'#FF7F72':'#5FDBA7'}}),foot:!tgt?'':nonI?'依「今天該到」排序：已賣÷照站位算到今天應該賣到的金額':'整月完成＝已賣÷整月目標'}}
  const legend=how('每一欄是什麼意思',`<b>整月完成</b>：整個月的目標已經賣了幾成。下面小字是照班表推估月底大概到幾成，休假不算。${nonI?`<br><b>今天該到</b>：照排到的符號，到今天應該賣到的錢賣到了沒。100% 以上就是賣得比該賣的多，下面小字是多賣或少賣幾元。${asOf||''}`:''}`);
  return `${segM}${cal}
  <div class="card"><h2>兩組合計<small>到 ${M}/${U}・${tgt?`目標 ${fmt(tgt)}`:`${M} 月目標還沒公告`}</small></h2>${!tgt?kpis([{l:'累計',v:fmt(tot)},{l:'有業績',v:salesPeople.filter(p=>cur(p).a>0).length+' 人'}])+grp:kpis([{l:'累計',v:fmt(tot)},{l:'達成率',v:pct(tot,tgt),c:tot>=tgt?'ok':''},{l:'月底預估',v:pct(pjU(tot),tgt),c:pjU(tot)>=tgt?'ok':'bad'}])}${!tgt?'':bar(tot,tgt,true,pjU(tot))+grp}</div>
  <div class="card"><h2>排名</h2>${groupBtns()}${rankTable(rows,[
    {h:'已賣',f:r=>`<b>${fmt(r.v)}</b>${r.t?`<span class="sm">目標 ${fmt(r.t)}</span>`:''}`},
    ...(!tgt?[]:[{h:'整月完成',f:r=>`<b class="${r.v>=r.t?'okc':'bad'}">${pct(r.v,r.t)}</b><span class="sm ${r.pj>=r.t?'okc':'bad'}">月底估 ${pct(r.pj,r.t)}</span>`}]),
    ...(nonI&&tgt?[{h:'今天該到',f:r=>!r.id?'<span class="sm">至今沒排站位</span>':`<b class="${r.v>=r.id?'okc':'bad'}">${pct(r.v,r.id)}</b><span class="sm">${r.v>=r.id?'多 ':'少 '}${fmt(Math.abs(r.v-r.id))}</span>`}]:[])])}
  ${RBTN}${tgt?legend:''}</div>`;
}

/* ================= 經營王 ================= */
let kingSku=store.get('ks')||kingData.products[0].sku;
function viewKing(){
  const kd=kingData;if(!kd.products.some(p=>p.sku===kingSku))kingSku=kd.products[0].sku;
  const ended=kd.through>=kd.end;
  const prodCards=kd.products.map(p=>{const a=kd.totals[p.sku];return `<div class="row"><div class="l"><b>${esc(p.name)}</b><span class="sm">${fmt(a.qty)}／${fmt(p.targetQty)} 單位 · 基礎 ${fmt(p.baselineQty)} · NT$ ${fmt(a.sales)}</span>${bar(a.qty,p.targetQty)}</div><span class="tag ${a.qty>=p.targetQty?'ok':'no'}">${pct(a.qty,p.targetQty)}</span></div>`}).join('');
  const pr=kd.products.find(p=>p.sku===kingSku);
  const rows=kd.people.filter(p=>inGroup(p.group)).map(p=>({name:p.name,group:p.group,v:(p.values[pr.sku]||{}).qty||0,t:p.targets?p.targets[pr.sku]:null})).sort((a,b)=>b.v-a.v);
  const hit=rows.filter(r=>r.t&&r.v>=r.t).length;
  return `<div class="card"><h2>兩款選品・兩組合計<small>${md(kd.start)}～${md(kd.end)}${ended?' · 已結束':''}</small></h2>${prodCards}<p class="note">兩款都達 150% 目標銷量才有組別排名資格；套組依原表銷售單位計。</p></div>
  <div class="seg">${kd.products.map(p=>`<button data-ks="${p.sku}" aria-pressed="${p.sku===kingSku}">${esc(p.name)}</button>`).join('')}</div>
  <div class="card">${groupBtns()}<h2>個人實售<small>達個人目標 ${hit} 人</small></h2>${rankTable(rows,[{h:'實售',f:r=>`<b>${r.v}</b>`},{h:'目標',f:r=>r.t==null?'免設':`<span class="${r.v>=r.t?'okc':'bad'}">${r.t}</span>`}])}</div>`;
}

/* ================= 帝王 ================= */
function viewDewars(){
  const dd=dewarsData;
  const g=[1,2].map(n=>dd.people.filter(p=>p.group===n).reduce((s,p)=>s+p.amount,0));
  const rows=dd.people.filter(p=>inGroup(p.group)).map(p=>({name:p.name,group:p.group,v:p.amount})).sort((a,b)=>b.v-a.v);
  const max=rows.length?rows[0].v:1;
  return `<div class="card"><h2>帝王 DEWAR'S 實售<small>${md(dd.from)}–${md(dd.through)}</small></h2>${kpis([{l:'兩組合計',v:fmt(dd.total)},{l:'一組',v:fmt(g[0])},{l:'二組',v:fmt(g[1])}])}<p class="note">${esc(dd.scope)}</p></div>
  <div class="card">${groupBtns()}${rankTable(rows,[{h:'金額',f:r=>`<b>${fmt(r.v)}</b><div class="mini"><i style="width:${clamp(r.v/max*100)}%"></i></div>`}])}</div>`;
}

/* ---------- 框架 ---------- */
const ICON={"bonus":"<path d=\"M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z\"/><path d=\"M13 5v2\"/><path d=\"M13 17v2\"/><path d=\"M13 11v2\"/>","sym":"<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\"/>","me": "<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\"/><circle cx=\"12\" cy=\"7\" r=\"4\"/>", "promo": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"6\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/>", "push": "<path d=\"M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z\"/><path d=\"M13 5v2\"/><path d=\"M13 17v2\"/><path d=\"M13 11v2\"/>", "sales": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"m19 9-5 5-4-4-3 3\"/>", "king": "<path d=\"M6 9H4.5a2.5 2.5 0 0 1 0-5H6\"/><path d=\"M18 9h1.5a2.5 2.5 0 0 0 0-5H18\"/><path d=\"M4 22h16\"/><path d=\"M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22\"/><path d=\"M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22\"/><path d=\"M18 2H6v7a6 6 0 0 0 12 0V2Z\"/>", "dewars": "<path d=\"M8 22h8\"/><path d=\"M7 10h10\"/><path d=\"M12 15v7\"/><path d=\"M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z\"/>"};
const svg=k=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
const TABS=[['me','我的'],['goal','促銷獎金'],['sales','全組業績']];
const KING_ON=typeof kingData!=='undefined'&&kingData.end>=rep.from&&kingData.through<kingData.end;   // 活動已結束或非本月就隱藏
// 酒類獎金裡已經有帝王時，不再另外放一頁
const DEWARS_ON=typeof dewarsData!=='undefined'&&dewarsData.through>=rep.from&&!(WINE&&WINE.acts.some(x=>/帝王/.test(x.name)));
const TABS_ON=TABS;

/* ================= 日期／區間（月曆選單日或一段日子，每個人非菸合計） ================= */
const ymd=d=>`${Y}-${String(M).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const _memo={};const memo=(k,f)=>k in _memo?_memo[k]:(_memo[k]=f());
// 資料單位＝一天。kind daily＝有日報；snap＝沒日報、用累計表相減算出來的
function units(){return memo('units',()=>{const D0=window.DAILY||{},dv=derived(),u=[];
  for(let d=1;d<=monthDays;d++){if(D0[ymd(d)])u.push({k:String(d),from:d,to:d,kind:'daily',hasTot:true});
    else if(dv[d]){const r=Object.values(dv[d]);u.push({k:'s'+d,from:d,to:d,kind:'snap',hasTot:r.some(v=>v.tot!=null),split:r.some(v=>v.split)})}}
  return u})}
function unitVals(u){return memo('u'+u.k,()=>{const D0=window.DAILY||{},dv=derived(),out={};
  roster.forEach(p=>{if(u.kind==='daily'){const r=(D0[ymd(u.from)]||{})[p.name];out[p.name]={ch:r?(r.x?null:r[1]):0,lq:r?(r.x?null:r[2]):0,non:r?r[1]+r[2]:0,tot:r?r[0]:0}}
    else{const v=(dv[u.from]||{})[p.name]||{};out[p.name]={ch:null,lq:null,non:v.non||0,tot:v.tot||0,split:v.split}}});
  return out})}
const idealM=n=>idealOf(n);
// 含菸模式：累計表有記總業績的，推算日也算得出來
const isTot=()=>salesMode==='total',PU=()=>isTot()?units().filter(u=>u.hasTot):units();
const PV=u=>isTot()?memo('t'+u.k,()=>Object.fromEntries(Object.entries(unitVals(u)).map(([n,v])=>[n,{...v,non:v.tot}]))):unitVals(u);
const WD=()=>isTot()?'含菸':'非菸';
const labOf=(f,t)=>f===t?`${M}/${f}`:`${M}/${f}–${t}`;
function periodRows(f,t){return memo(`p${salesMode}${f}-${t}`,()=>{
  const us=PU().filter(u=>u.from>=f&&u.to<=t),part=PU().filter(u=>!(u.from>=f&&u.to<=t)&&u.to>=f&&u.from<=t);
  const cov=new Set();us.forEach(u=>{for(let d=u.from;d<=u.to;d++)cov.add(d)});
  const rows=roster.map(p=>{const I=idealM(p.name),days=I?I.days:schedOf(p.name);let ch=0,lq=0,non=0,det=true,ideal=0,work=0;const cs=[];
    us.forEach(u=>{const v=PV(u)[p.name];non+=v.non;if(v.ch==null)det=false;else{ch+=v.ch;lq+=v.lq}});
    for(const d of cov){const x=days&&days[d-1];if(x){if(!isTot())ideal+=x.ideal||0;if(x.w>0)work++;cs.push(x.code||'休')}}
    return {name:p.name,group:p.group,ch:det?ch:null,lq:det?lq:null,non,ideal,work,code:cov.size===1?cs[0]||'—':(cs.length?`${work} 班`:'—'),rt:ideal>0?non/ideal:null}});
  return {rows,us,part,cov,est:us.some(u=>u.kind==='snap')};
})}
// 選取狀態
const cfg=(()=>{let c={};try{c=JSON.parse(store.get('cfg')||'{}')}catch(e){}return Object.assign({code:1,det:1,ideal:1,delta:1,sort:'non'},c)})();
const saveCfg=()=>store.set('cfg',JSON.stringify(cfg));
let SEL={m:1},rangeMode=false,rangeStart=null,dayWho=null;
const YM=Y+'-'+M,saveSel=q=>store.set('sel2',JSON.stringify({...SEL,q:q||'',ym:YM}));
const lastDay=()=>{const u=PU();return u.length?u[u.length-1].to:D};
function quick(q){const L=lastDay(),dow=(new Date(Date.UTC(Y,M-1,L)).getUTCDay()+6)%7,mon=L-dow;
  if(q==='m')return {m:1};if(q==='last')return {f:L,t:L};if(q==='wk')return {f:Math.max(1,mon),t:L};if(q==='pwk')return {f:Math.max(1,mon-7),t:mon-1};if(q==='7')return {f:Math.max(1,L-6),t:L}}
(()=>{const u=units();if(!u.length)return;const key=YM+'-'+u[u.length-1].to;
  if(store.get('seen')!==key){store.set('seen',key);SEL=quick('last');saveSel('last');return}
  try{const s=JSON.parse(store.get('sel2')||'null');if(s&&s.ym===YM)SEL=s.q?quick(s.q):s.f?{f:s.f,t:s.t}:{m:1}}catch(e){}})();
function calCard(){
  const first=(new Date(Date.UTC(Y,M-1,1)).getUTCDay()+6)%7,uOf={};PU().forEach(u=>{for(let d=u.from;d<=u.to;d++)uOf[d]=u});
  const inSel=d=>!SEL.m&&d>=SEL.f&&d<=SEL.t;
  let cells=['一','二','三','四','五','六','日'].map((w,i)=>`<span class="wd ${i===5?'sat':i===6?'sun':''}">${w}</span>`).join('');for(let i=0;i<first;i++)cells+='<span></span>';
  for(let d=1;d<=monthDays;d++){const u=uOf[d];if(!u){cells+=`<button type="button" class="off fut" disabled><b>${d}</b></button>`;continue}
    const rs=PV(u),t=roster.filter(p=>inGroup(p.group)).reduce((a,p)=>a+rs[p.name].non,0);
    let mc='';if(me&&rs[me]&&!isTot()){const I=idealM(me),x=I&&I.days[d-1];let id=0;if(I)for(let k=u.from;k<=u.to;k++)id+=I.days[k-1].ideal||0;if(id>0)mc=rs[me].non>=id?'ok':'bad'}
    const sel=inSel(d),edge=sel&&(d===SEL.f||d===SEL.t);
    cells+=`<button type="button" class="${mc}${sel?' insel':''}${rangeStart===d?' rs':''}" data-cd="${d}" aria-pressed="${edge&&SEL.f===SEL.t||(edge&&!rangeMode)}"><b>${d}</b><i>${(t/1e4).toFixed(t>=1e6?0:1)}萬</i>${u.kind==='snap'?'<span class="est">推算</span>':''}</button>`}
  const q=[['m','整月累計'],['last','最新一天'],['wk','本週'],['pwk','上週'],['7','近 7 天']];
  const cur=SEL.m?'m':q.map(([k])=>k).find(k=>{const s=quick(k);return !s.m&&s.f===SEL.f&&s.t===SEL.t})||'';
  return `<div class="card dcal"><div class="seg qr">${q.map(([k,l])=>`<button type="button" data-qr="${k}" aria-pressed="${cur===k}">${l}</button>`).join('')}</div>
  <details class="how pick" data-fold="pick"${FOLD.pick||rangeMode?' open':''}><summary>用月曆選日期${SEL.m?'':`（現在：${labOf(SEL.f,SEL.t)}）`}</summary><div><div class="calhead"><span>點一天看那天</span><button type="button" class="btn sm4" data-rm aria-pressed="${rangeMode}">${rangeMode?(rangeStart?'再點結束日':'點開始日'):'選一段日子'}</button></div>
  <div class="cal sm2">${cells}</div><div class="lg">${me&&!isTot()?'<span style="--c:#FF7F72">我達理想</span><span style="--c:#5FDBA7">我未達</span>':''}<span>格內＝${groupPref.v==='all'?'兩組':GN[groupPref.v]}當天${WD()}</span></div></div></details></div>`;
}
function viewPeriod(){
  const f=SEL.f,t=SEL.t,P=periodRows(f,t),len=t-f+1;
  const pf=f-len,pt=f-1,Pp=pf>=1?periodRows(pf,pt):null,prev={};if(Pp&&Pp.us.length)Pp.rows.forEach(r=>prev[r.name]=r.non);
  const hasPrev=Pp&&Pp.us.length;
  const all=P.rows,rows=all.filter(r=>inGroup(r.group));
  const S={non:(a,b)=>b.non-a.non,rt:(a,b)=>(b.rt??-1)-(a.rt??-1),delta:(a,b)=>((b.non-(prev[b.name]||0))-(a.non-(prev[a.name]||0))),name:(a,b)=>a.name.localeCompare(b.name,'zh-Hant')};
  rows.sort(S[cfg.sort]||S.non);
  const work=rows.filter(r=>r.non>0),tot=rows.reduce((s,r)=>s+r.non,0),mine=me&&all.find(r=>r.name===me),single=P.cov.size===1;
  const gl=groupPref.v==='all'?'兩組':GN[groupPref.v];
  window.COPYTXT=`【${labOf(f,t)} ${WD()}${single?'':'合計'}・${gl}】\n合計 ${fmt(tot)}｜${work.length} 人有業績｜平均 ${work.length?fmt(tot/work.length):'—'}\n`+[...rows].sort(S.non).filter(r=>r.non>0).slice(0,10).map((r,i)=>`${i+1}. ${ALIAS[r.name]||r.name} ${fmt(r.non)}${r.rt!=null?`（${(r.rt*100).toFixed(0)}%）`:''}`).join('\n')+`\n${isTot()?'（日報：菸＋酒＋巧克力）':`（日報：巧克力＋酒${P.est?'，含推算日':''}；括號＝當天理想達成率）`}`;
  {const so=cfg.sort==='rt'&&isTot()?'non':cfg.sort==='delta'&&!hasPrev?'non':cfg.sort,has=rows.filter(r=>r.non>0||(so==='delta'&&prev[r.name])),off=rows.length-has.length,dl=r=>r.non-(prev[r.name]||0),det=has.every(r=>r.ch!=null);
  RANK={fn:`${labOf(f,t)}_${WD()}`,plain:so==='name',title:`${labOf(f,t)} ${WD()}${{rt:'達成率',delta:'進步'}[so]||''}排名`,sub:`${gLab()}・合計 ${fmt(tot)}・${work.length} 人有業績・平均 ${work.length?fmt(tot/work.length):'—'}`,vh:WD(),sh:so==='delta'?'比前段':isTot()?'':'達成率',
   legend:det&&so!=='rt'&&so!=='delta'?[...(isTot()?[['菸','#6B7F9E']]:[]),['巧克力','#C3A6F2'],['酒','#FFC83D']]:null,
   rows:has.map(r=>({n:nmOf(r.name),g:r.group,k:r.code==='—'?'':r.code.length>4?'':r.code,v:so==='rt'?(r.rt||0):so==='delta'?dl(r):r.non,t:fmt(r.non),seg:det&&r.ch!=null&&so!=='rt'&&so!=='delta'?[...(isTot()?[[r.non-r.ch-r.lq,'#6B7F9E']]:[]),[r.ch,'#C3A6F2'],[r.lq,'#FFC83D']]:null,
     s:so==='delta'?(dl(r)>=0?'▲':'▼')+fmt(Math.abs(dl(r))):isTot()?'':r.rt!=null?(r.rt*100).toFixed(0)+'%':'不計',c:so==='delta'?(dl(r)>=0?'#FF7F72':'#5FDBA7'):r.rt==null?'#7F91AD':r.rt>=1?'#FF7F72':'#5FDBA7'})),
   foot:`${isTot()?P.est?'菸＋酒＋巧克力，含推算日':'菸＋酒＋巧克力':P.est?'含推算日':'巧克力＋酒'}${isTot()?'':'；達成率＝已賣÷當天站位理想'}${off?`；另有 ${off} 人沒有業績`:''}`}}
  const imp=hasPrev?[...rows].filter(r=>r.non>0||prev[r.name]).map(r=>({...r,dl:r.non-(prev[r.name]||0)})).sort((a,b)=>b.dl-a.dl).slice(0,3):[];
  let hist='';
  if(dayWho){const hp=byName[dayWho],I=idealM(dayWho);const hr=PU().map(u=>{const v=PV(u)[dayWho];let id=0;const cs=[];for(let d=u.from;d<=u.to;d++){const x=I&&I.days[d-1];if(x){if(!isTot())id+=x.ideal||0;cs.push(x.code||'休')}}return {u,v,id,code:cs.join('／')}});
    hist=`<div class="card hist"><h2>${esc(ALIAS[dayWho]||dayWho)} 每日${WD()}<small>${hp?GN[hp.group]:''}・再點一次姓名收起</small></h2><table><thead><tr><th>日期</th><th>符號</th><th class="r">${WD()}</th>${isTot()?'<th class="r">其中非菸</th>':'<th class="r">理想</th><th class="r">達成</th>'}</tr></thead><tbody>${hr.map(({u,v,id,code})=>`<tr class="${u.from>=f&&u.to<=t?'insel':''}"><td>${labOf(u.from,u.to)}${u.kind==='snap'?'<span class="sm">推算</span>':''}</td><td>${esc(code)}</td><td class="r"><b>${fmt(v.non)}</b></td>${isTot()?`<td class="r">${fmt(v.ch+v.lq)}</td>`:`<td class="r">${id?fmt(id):'—'}</td><td class="r ${!id?'':v.non>=id?'okc':'bad'}">${id?(v.non/id*100).toFixed(0)+'%':'—'}</td>`}</tr>`).join('')}</tbody></table><p class="note">藍底＝目前選的日期範圍。${isTot()?'':'日報只算巧克力＋酒，'}整月以累計表為準。</p></div>`}
  const cols=[];
  return `<div class="card"><h2>${labOf(f,t)} ${WD()}${single?'當天':''}<small>${P.est?(P.us.some(u=>u.split)?'累計表相減，部分照班表拆':single?'累計表相減算出來':'含推算日'):single&&FIXED[ymd(f)]?'日報，已用累計表更正':isTot()?'日報 菸＋酒＋巧克力':'日報 巧克力＋酒'}${single?'':`・${P.cov.size} 天`}</small></h2>
  ${kpis([{l:gl+'合計',v:fmt(tot)},{l:`有業績 ${work.length} 人・平均`,v:work.length?fmt(tot/work.length):'—'},mine?{l:'我',v:fmt(mine.non),c:mine.rt==null?'':mine.rt>=1?'ok':'bad'}:{l:'最高',v:work.length?fmt(Math.max(...work.map(r=>r.non))):'—'}])}
  ${mine&&mine.ideal?`<p class="note">你${single?'當天 '+esc(mine.code):'這段上 '+mine.work+' 班'}・理想 ${fmt(mine.ideal)}・${mine.non>=mine.ideal?'<span class="okc">多 '+fmt(mine.non-mine.ideal)+'</span>':'<span class="bad">差 '+fmt(mine.ideal-mine.non)+'</span>'}${hasPrev?`・比前${single?'一天':'一段'} ${(mine.non-(prev[me]||0))>=0?'<span class="okc">▲ ':'<span class="bad">▼ '}${fmt(Math.abs(mine.non-(prev[me]||0)))}</span>`:''}</p>`:''}
  ${P.part.length?`<p class="note bad">${P.part.map(u=>labOf(u.from,u.to)).join('、')} 是推算日、只選到一部分，沒算進來</p>`:''}
  ${imp.length?`<div class="imp"><b>進步最多</b><span class="sm">對比 ${labOf(pf,pt)}</span>${imp.map((r,i)=>`<span class="ip">${i+1}. ${esc(ALIAS[r.name]||r.name)} <em class="${r.dl>=0?'okc':'bad'}">${r.dl>=0?'▲':'▼'}${fmt(Math.abs(r.dl))}</em></span>`).join('')}</div>`:''}</div>
  ${hist}
  <div class="card"><h2>排名<small>${cfg.delta&&hasPrev?`${cfg.ideal&&!isTot()?'達成率、':''}比前${single?'一天':'一段'}多或少`:'點名字看每天'}</small></h2>
  <div class="c3"><select class="full" data-sel="grp" aria-label="組別">${[['all','兩組'],['1','一組'],['2','二組']].map(([v,l])=>`<option value="${v}"${groupPref.v===v?' selected':''}>${l}</option>`).join('')}</select><select class="full" data-sel="sort" aria-label="排序">${[['non','金額高到低'],...(isTot()?[]:[['rt','達成率']]),...(hasPrev?[['delta','進步最多']]:[]),['name','照姓名']].map(([v,l])=>`<option value="${v}"${cfg.sort===v?' selected':''}>${l}</option>`).join('')}</select><input type="search" id="dq" placeholder="搜尋姓名" aria-label="搜尋姓名"></div>
  ${(()=>{const at=me?rows.findIndex(r=>r.name===me):-1;return at>=0?`<p class="myrk">你第 <b>${at+1}</b> 名，共 ${rows.length} 人</p>`:''})()}
  <table class="dtab"><tbody>${rows.map((r,i)=>{const dl=r.non-(prev[r.name]||0),sub=[];if(cfg.det&&r.ch!=null){if(isTot())sub.push(`菸 ${fmt(r.non-r.ch-r.lq)}`);sub.push(`酒 ${fmt(r.lq)}`,`巧 ${fmt(r.ch)}`)}
    return `<tr data-dw="${esc(r.name)}" class="${r.name===me?'me':''} ${r.non?'':'zero'} ${dayWho===r.name?'open':''}"><td class="rk ${i<3&&cfg.sort==='non'&&r.non?'top':''}">${i+1}</td><td><span class="nm">${esc(ALIAS[r.name]||r.name)}</span>${cfg.code?`<span class="gtag">${esc(r.code)}</span>`:''}${groupPref.v==='all'?`<span class="gtag">${GN[r.group]}</span>`:''}${sub.length?`<span class="sm">${sub.map(x=>`<i>${x}</i>`).join('')}</span>`:''}</td><td class="r"><b>${fmt(r.non)}</b><span class="sm">${cfg.ideal&&!isTot()?(r.ideal?`<b class="${r.rt>=1?'okc':'bad'}">${(r.rt*100).toFixed(0)}%</b>`:/^L9/.test(r.code)?'L9 不計':/^(休|本|國)/.test(r.code)?'休假':NEW?'':'沒有理想'):''}${cfg.delta&&hasPrev?`${isTot()?'':'　'}<b class="${dl>=0?'okc':'bad'}">${dl>=0?'+':'−'}${fmt(Math.abs(dl))}</b>`:''}</span></td></tr>`}).join('')}</tbody></table>
  <div class="rbtn"><button type="button" class="btn" data-rimg>分享排名圖</button><button type="button" class="btn" data-copy>複製排名文字</button></div>
  <details class="how cfg"><summary>要顯示哪些欄位</summary><div class="seg">${[['code',single?'符號':'上班數'],['det',isTot()?'菸、酒、巧克力明細':'酒、巧克力明細'],...(isTot()?[]:[['ideal','理想和達成率']]),['delta','跟前面比']].map(([k,l])=>`<button type="button" data-cfg="${k}" aria-pressed="${!!cfg[k]}">${l}</button>`).join('')}</div></details>
  ${how('推算的日子怎麼來的',`沒有日報的日子，用後一張累計表減前一張，再減掉中間有日報的天數。連續缺兩天時照班表分：只有一天上班就全算那天，兩天都上班才照符號拆開（估計）。前後兩天都有累計表時，日報跟累計差不一樣的人會改用累計差，那天就不列酒、巧克力明細。${isTot()?'':'日報的非菸只含巧克力＋酒。'}`)}</div>`;
}

/* ================= 每人比較（2～3 人） ================= */
let cmpSel=(()=>{try{return JSON.parse(store.get('cmp')||'[]')}catch(e){return []}})();
function viewCmp(){
  let sel=cmpSel.filter(n=>byName[n]);if(!sel.length&&me)sel=[me];
  while(sel.length<2){const g=me&&byName[me]?byName[me].group:1;const cand=salesPeople.filter(p=>p.group===g&&!sel.includes(p.name)).sort((a,b)=>b.non-a.non)[0];if(!cand)break;sel.push(cand.name)}
  cmpSel=sel;
  const C=['#FFC83D','#8DB8F0','#C3A6F2'];
  const opt=(i)=>`<select class="full cmpsel" data-ci="${i}"><option value="">${i<2?'選人':'加一人'}</option>${[1,2].map(g=>`<optgroup label="${GN[g]}">${roster.filter(p=>p.group===g).map(p=>`<option ${sel[i]===p.name?'selected':''} value="${esc(p.name)}">${esc(ALIAS[p.name]||p.name)}</option>`).join('')}</optgroup>`).join('')}</select>`;
  const ppl=sel.filter(Boolean).map((n,i)=>{const I=idealM(n),s=salesPeople.find(x=>x.name===n);return {n,c:C[i],I,s}});
  const us=units();
  // 累計走勢（用累計表快照校正）
  const series=ppl.map(p=>{let c=0;const snaps={};(window.SNAPS||[]).forEach(s=>{if(s.through.slice(0,7)===rep.through.slice(0,7))snaps[Number(s.through.slice(8))]=s.non[p.n]});const pts=[];us.forEach(u=>{c+=unitVals(u)[p.n].non;if(snaps[u.to]!=null)c=snaps[u.to];pts.push([u.to,c])});return {...p,pts}});
  const L=lastDay(),mx=Math.max(1,...series.flatMap(s=>s.pts.map(x=>x[1])))*1.08,W=340,H=150,P={l:40,r:8,t:10,b:20};
  const X=d=>P.l+(d-1)/Math.max(1,L-1)*(W-P.l-P.r),Yv=v=>H-P.b-v/mx*(H-P.t-P.b);
  const svgc=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">${[0,.5,1].map(f=>{const v=mx*f/1.08;return `<line x1="${P.l}" x2="${W-P.r}" y1="${Yv(v)}" y2="${Yv(v)}" stroke="#2B3D5A"/><text x="${P.l-4}" y="${Yv(v)+3}" text-anchor="end" font-size="9" fill="#A3B3CB">${(v/1e4).toFixed(0)}萬</text>`}).join('')}${[1,Math.round(L/2),L].map(d=>`<text x="${X(d)}" y="${H-5}" text-anchor="${d===L?'end':d===1?'start':'middle'}" font-size="9" fill="#A3B3CB">${M}/${d}</text>`).join('')}${series.map(s=>`<path d="${s.pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+Yv(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="${s.c}" stroke-width="2.5"/>`).join('')}</svg>`;
  const kp=ppl.map(p=>{const a=p.I?p.I.actual:(p.s?nonAt(p.n).a:0),t=p.s?p.s.nonTarget:0;return `<div class="ck" style="--c:${p.c}"><b>${esc(ALIAS[p.n]||p.n)}</b><span>已賣 ${fmt(a)}</span>${t?`<span>整月完成 <em class="${a>=t?'okc':'bad'}">${pct(a,t)}</em></span>`:''}${p.I&&t?`<span>今天該到 <em class="${a>=p.I.idealNow?'okc':'bad'}">${pct(a,p.I.idealNow)}</em></span>`:''}</div>`}).join('');
  const tbl=`<table class="ctab"><thead><tr><th>日期</th>${ppl.map(p=>`<th class="r" style="color:${p.c}">${esc(ALIAS[p.n]||p.n)}</th>`).join('')}</tr></thead><tbody>${[...us].reverse().map(u=>`<tr><td>${labOf(u.from,u.to)}${u.kind==='snap'?'<span class="sm">推算</span>':''}</td>${ppl.map(p=>{const v=unitVals(u)[p.n].non;let id=0;const cs=[];for(let d=u.from;d<=u.to;d++){const x=p.I&&p.I.days[d-1];if(x){id+=x.ideal||0;cs.push(x.code||'休')}}const best=Math.max(...ppl.map(q=>unitVals(u)[q.n].non));return `<td class="r"><span class="sm">${esc(cs.join('／'))}</span><b class="${v&&v===best&&ppl.length>1?'win':''}">${fmt(v)}</b>${id?`<span class="sm ${v>=id?'okc':'bad'}" style="display:block">${(v/id*100).toFixed(0)}%</span>`:''}</td>`}).join('')}</tr>`).join('')}</tbody></table>`;
  return `<div class="card"><h2>每人比較<small>選 2～3 人</small></h2><div class="c3">${opt(0)}${opt(1)}${opt(2)}</div></div>
  <div class="card"><div class="cks">${kp}</div>${svgc}<div class="lg">${ppl.map(p=>`<span style="--c:${p.c}">${esc(ALIAS[p.n]||p.n)}</span>`).join('')}<span>累計非菸走勢（累計表日用真實值）</span></div></div>
  <div class="card"><h2>每天對照<small>有框的是當天最高</small></h2>${tbl}</div>`;
}

let salesSub=store.get('ssub')||'perf',goalSub=store.get('gs')||'promo';if(salesSub==='day')salesSub='perf';
if(tab==='promo'||tab==='bonus')tab='goal';
function subBar(key,cur,items){return `<div class="sub">${items.map(([v,l])=>`<button data-${key}="${v}" aria-pressed="${cur===v}">${l}</button>`).join('')}</div>`}
function viewSalesWrap(){return subBar('ssub',salesSub,[['perf','業績排名'],['cmp','兩三人比較'],['sym','各符號平均']])+(salesSub==='sym'?viewSym():salesSub==='cmp'?viewCmp():viewSales())}
/* ================= 換月：業績還沒進來前，先放新月份的促銷、百元券、酒類獎金（全部即時讀圖鑑和活動速查頁） ================= */
const NX=(()=>{const t=shiftDay();let y=Y,m=M+1;if(m>12){m=1;y++}return NEW?{y:Y,m:M,st:0,d:{}}:VM?null:t.y*12+t.m>Y*12+M?{y,m,st:0,d:{}}:null})();
let nxOn=!!NX,nxKind='wine';
const cutJson=(h,k)=>{let i=h.indexOf(k);if(i<0)return null;i=h.indexOf('{',i+k.length-1);let j=i,d=0,s=0;for(;j<h.length;j++){const c=h[j];if(s){if(c==='\\')j++;else if(c==='"')s=0}else if(c==='"')s=1;else if(c==='{'||c==='[')d++;else if((c==='}'||c===']')&&!--d)break}try{return JSON.parse(h.slice(i,j+1))}catch(e){return null}};
function loadNext(){if(!NX||NX.st)return;NX.st=1;const {y,m,d}=NX,mon=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'][m-1],tx=u=>fetch(u,{cache:'no-cache'}).then(r=>r.ok?r.text():'').catch(()=>''),tag=(h,id)=>{const x=h.match(new RegExp('<script id="'+id+'" type="application/json">([\\s\\S]*?)</'+'script>'));try{return x?JSON.parse(x[1]):null}catch(e){return null}},ym=new RegExp(y+'/'+m+'(?!\\d)');
  const choc=async()=>{for(const u of [mon+'.html','']){const x=tag(await tx('/chocolatepromo/'+u),'CMP');if(x&&x.month===m){const map={};[...x.new,...x.tchg,...(x.pchg||[]),...x.same].forEach(i=>{if(i.tier)map[String(i.code).slice(0,12)]=i});(x.gwponly||[]).forEach(i=>{const k=String(i.code).slice(0,12);if(!map[k])map[k]={...i,tier:null}});d.promo={map,TL:x.TL,sgwp:x.sgwp||[]};d.fresh=new Set([...x.new,...x.tchg].map(i=>String(i.code).slice(0,12)));return}}};
  const liq=async()=>{for(const u of [mon+'.html','']){const h=await tx('/promotion/'+u),t=(h.match(/<title>(.*?)<\/title>/)||[])[1]||'';if(!new RegExp('^'+m+' ?月').test(t))continue;const D=cutJson(h,'const DATA = '),W=cutJson(h,'WIKILINK');if(!D||!D.tiles||!W)continue;d.liq=D.tiles.map(g=>({t:g.t,sub:g.sub||'',items:g.items.map(x=>({n:x[0],mk:x[1],id:[].concat(W[x[0]]||[])[0]||''}))}));return}};
  const wiki=async()=>{const [h,s]=await Promise.all([tx('/dutyliquorwiki/'),fetch('/dutyliquorwiki/search.json',{cache:'no-cache'}).then(r=>r.json()).catch(()=>({items:[]}))]);d.by={};s.items.forEach(i=>{if(i.s==='w')d.by[i.i]=i});const x=tag(h,'SHPRESET');if(!x)return;if(ym.test(x.rwUpdated||x.period))d.rw=x.rewards;if(ym.test(x.period))d.tg=x.targets};
  const push=async()=>{const x=tag(await tx('/chocolatewiki/'),'SHPRESET');if(!x)return;if(ym.test(x.period)){d.push=x.push;d.ctg=x.targets}else if(x.push2&&ym.test(x.note2||''))d.push=x.push2};
  Promise.all([choc(),liq(),wiki(),push()].map(p=>p.catch(()=>{}))).then(()=>{NX.st=2;render()})}
const usePromo=()=>{window.PROMO=NX&&nxOn&&tab==='goal'?NX.d.promo||null:window.PROMO_M||null};
const nxLiq=(id,n,mk)=>{const x=(NX.d.by||{})[id]||{},g=(NX.d.liq||[]).filter(t=>t.items.some(i=>i.id===id)).map(t=>/籍顧客限定$/.test(t.t)?t.t.replace('顧客限定','')+'：'+t.sub.split('・')[0]:t.t);return {nm:x.n||n,img:x.g||'',pr:x.p||0,href:id?LIQ_URL+'#'+id:'',tl:g,mk}};
const nxChoc=(k,n)=>{const w=(window.WIKI||{})[k],p=NX.d.promo&&NX.d.promo.map[k];if(w)return chocTile(w);return {nm:n||p&&p.name||k,no:'',code:k,small:p&&p.img||'',big:p&&p.img||'',cap:n||p&&p.name||k,badge:pbadge(p),href:''}};
function nxPromo(){
  const d=NX.d,c=d.promo?Object.keys(d.promo.map).filter(k=>d.promo.map[k].tier):[],nL=(d.liq||[]).reduce((s,g)=>s+g.items.length,0);
  const tg=d.tg?'':`<p class="note" style="margin:0 0 12px">${NX.m} 月每人要賣幾瓶、幾盒還沒公告，公告後這裡會換成你的目標和進度。先看這個月的折扣。</p>`;
  const bar=`<div class="seg kind">${[['wine','酒類折扣',nL],['choc','巧克力折扣',c.length]].map(([k,l,n])=>`<button type="button" data-nk="${k}" aria-pressed="${nxKind===k}">${l} ${n}</button>`).join('')}</div>`;
  if(nxKind==='wine')return tg+bar+(nL?d.liq.map(g=>`<div class="card"><h2>${esc(/籍顧客限定$/.test(g.t)?g.t.replace('顧客限定','才有'):g.t)}<small>${g.items.length} 款</small></h2><p class="note" style="margin:-4px 0 8px">${esc(g.sub.replace(/・/g,'，').replace(/※/g,''))}</p>${tiles(g.items.map(i=>{const t=liqTile(nxLiq(i.id,i.n,i.mk));t.badge=i.mk?`<em class="pb t85">${i.mk==='新'?'新活動':esc(i.mk)}</em>`:'';return t}))}</div>`).join(''):'<p class="empty">酒類折扣讀不到，請重新整理</p>');
  return tg+bar+(c.length?['T0','T1','A2','T3','T2','FIX'].map(t=>{const ks=c.filter(k=>d.promo.map[k].tier===t).sort((x,y)=>d.fresh.has(y)-d.fresh.has(x)||d.promo.map[y].price-d.promo.map[x].price);if(!ks.length)return '';return `<div class="card"><h2>${esc(t==='FIX'?'單件就特價':(d.promo.TL[t]||t).replace('／','，'))}<small>${ks.length} 款</small></h2>${t==='FIX'?'':'<p class="note" style="margin:-4px 0 8px">這一組可以跨品牌湊件</p>'}${tiles(ks.map(k=>{const x=nxChoc(k);if(t!=='FIX')x.badge=d.fresh.has(k)?`<em class="pb ${TCLS[t]}">這月新的</em>`:'';return x}))}</div>`}).join('')+(d.promo.sgwp.length?`<div class="card"><h2>滿額送贈品<small>可累送</small></h2>${d.promo.sgwp.map(g=>`<div class="row"><div class="l"><b>${esc(g.brands.join('／'))}</b><span class="sm">${esc(g.text.replace(/（\d+）/g,'').replace(/・可累送/,''))}</span></div></div>`).join('')}</div>`:''):'<p class="empty">巧克力折扣讀不到，請重新整理</p>');
}
function nxPush(){
  const L=NX.d.push;if(!L||!L.length)return `<p class="empty">${NX.m} 月的百元券活動還沒公告</p>`;
  const rows=L.map(p=>{const t=Number((p.rule.match(/每銷售 (\d+)/)||[])[1])||0,nm=p.brand+(/混搭$/.test(p.brand)?'':'');return {t,nm,p,c:{short:p.brand,products:p.items.map(i=>({code:i[0],name:i[1]}))},gap:t}});
  return `<div class="card"><h2>${NX.m} 月百元券活動<small>${NX.m}/1 起重新累積，${L.length} 檔</small></h2>${rows.map(r=>`<div class="camp"><div class="pi"><span class="pbody"><span class="pn"><b>${esc(r.nm)}</b><em class="need">每 ${r.t} 盒拿 1 張</em></span><span class="pm"><span>${esc(r.p.scope.replace(/ ranges/,' 系列').replace('Gold','金裝').replace('Souvenir','台灣紀念').replace('Biscuit','餅乾').replace('Naps','薄片').replace('Wafer','威化').replace('全系列／全品牌','全系列').replace(/，五個品牌.*$/,''))}</span></span><span class="pm"><span>${/品牌、品項|五品牌/.test(r.p.rule+r.p.brand)?`五個品牌可以跨品牌混搭，${r.p.items.length} 款任選湊 ${r.t} 盒就算`:/可混搭/.test(r.p.rule)?`這 ${r.p.items.length} 款可以混搭`:`${r.p.items.length} 款，公告沒寫能不能混搭`}，沒有上限</span></span></span></div>${tiles(r.p.items.map(i=>nxChoc(String(i[0]).slice(0,12),i[1])),48)}</div>`).join('')}${comboBlock(rows)}
  ${how('活動規則',`${NX.m}/1 到 ${NX.m}/${new Date(NX.y,NX.m,0).getDate()}，每個活動分開累積，每達門檻得 7-ELEVEN 100 元禮券。Anthon Berg、Belgian、Hershey's、Mars、Mondelez 是同一個活動，可以跨品牌混搭。個人賣了幾盒，要等 ${NX.m} 月戰報資料進來才會顯示。`)}</div>`;
}
function nxWine(){
  const R=NX.d.rw;if(!R||!R.length)return `<p class="empty">${NX.m} 月的酒類獎金還沒公告</p>`;
  const by={};R.forEach(r=>{if(/累計滿/.test(r[3]))(by[r[3]]=by[r[3]]||[]).push(r)});
  const one=r=>{const x=nxLiq(r[4],r[1]),t=r[3].replace(/^每銷售 1 瓶，/,'').replace(/每瓶可得|可得/,'').replace(/（\d{4}\/.*?）/,''),[h,n]=t.split('；'),gift=!/獎金/.test(h);
    return `<a class="pc" target="_blank" rel="noopener" href="${esc(x.href)}">${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy">`:'<b>無照片</b>'}<span><b>${esc(x.nm)}</b><small>${esc(r[1])}，${esc(r[0])}</small><span class="pcp">${x.pr?'$'+fmt(x.pr):''}</span><span class="rw">賣 1 瓶${gift?'送 ':'，'}${esc(h.trim())}</span>${n?`<small>${esc(n)}</small>`:''}</span></a>`};
  const single=R.filter(r=>!/累計滿/.test(r[3]));
  return `<div class="card"><h2>單月滿額拿獎金<small>${NX.m}/1 起重新累積</small></h2>${Object.keys(by).map(k=>{const g=by[k],w=Number((k.match(/獎勵金 ([\d,]+) 元/)||[])[1]),t=Number(((k.match(/\$([\d,]+)/)||[])[1]||'0').replace(/,/g,'')),A=WINE&&WINE.acts.find(x=>x.products.some(p=>p.code===g[0][0]));return `<div class="camp"><div class="pi"><span class="pbody"><span class="pn"><b>${esc(A?wName(A):g[0][2])}</b><em class="need">拿 ${fmt(w)} 元</em></span><span class="pm"><span>${g.length>1?'這幾款合計':'單月'}賣滿 ${fmt(t)} 元</span></span></span></div>${tiles(g.map(r=>liqTile(nxLiq(r[4],r[1]))))}</div>`}).join('')}</div>
  <div class="card"><h2>賣一瓶就有獎<small>${single.length} 款，點了開商品卡</small></h2>${single.sort((x,y)=>/GF 30Y/.test(y[1])-/GF 30Y/.test(x[1])).map(one).join('')}</div>`;
}
function viewGoal(){
  if(NX){loadNext();const sw=NEW?'':`<div class="seg">${[[1,`${NX.m} 月活動`],[0,`${M} 月結算`]].map(([v,l])=>`<button type="button" data-nx="${v}" aria-pressed="${+nxOn===v}">${l}</button>`).join('')}</div>`;
    if(nxOn){if(!['promo','push','wk'].includes(goalSub))goalSub='promo';return sw+subBar('gs',goalSub,[['promo','每月促銷'],['push','百元券'],['wk','酒類獎金']])+(NX.st<2?'<p class="empty">讀取中…</p>':{promo:nxPromo,push:nxPush,wk:nxWine}[goalSub]())}
    return sw+goalBody()}
  return goalBody();
}
function goalBody(){
  const items=[['promo','每月促銷'],['push','百元券'],...(window.WHISKY||WINE?[['wk','酒類獎金']]:[]),...(DEWARS_ON?[['dewars','帝王']]:[]),...(KING_ON?[['king','經營王']]:[])];
  if(!items.some(([v])=>v===goalSub))goalSub='promo';
  return subBar('gs',goalSub,items)+{promo:viewPromo,push:viewPush,wk:viewWhisky,dewars:viewDewars,king:viewKing}[goalSub]();
}
const openGoal=(s,keep)=>{if(!keep)nxOn=NEW;tab='goal';goalSub=s;store.set('tab',tab);store.set('gs',s)};
/* 月份切換：現在這個月／已結算的上個月（選擇只記在這次開啟） */
const monSw=()=>{const o=window.OLDM||'';if(!o||(!VM&&rep.through.slice(0,7)===o))return '';const mm=s=>Number(s.slice(5));return `<div class="seg">${[['',`${mm(VM?window.CURM:rep.through.slice(0,7))} 月`],[o,`${mm(o)} 月結算`]].map(([v,l])=>`<button type="button" data-vm="${v}" aria-pressed="${VM===v}">${l}</button>`).join('')}</div>`};
const VIEWS={me:viewMe,sales:viewSalesWrap,goal:viewGoal};
const who=$('#who');
function render(){
  usePromo();
  if(!VIEWS[tab]||!TABS_ON.some(([k])=>k===tab))tab='me';
  document.querySelector('.who').hidden=tab!=='me';
  $('#dock').style.setProperty('--n',TABS_ON.length);$('#dock').innerHTML=TABS_ON.map(([k,l])=>`<button data-tab="${k}" aria-current="${tab===k}">${svg(k==='goal'?'promo':k)}${l}</button>`).join('');
  $('#view').innerHTML=monSw()+VIEWS[tab]();
  document.querySelectorAll('.cmpsel').forEach(el=>el.onchange=()=>{const i=Number(el.dataset.ci);cmpSel[i]=el.value;cmpSel=cmpSel.filter((v,j)=>v||j<i);store.set('cmp',JSON.stringify(cmpSel.filter(Boolean)));render()});
  document.querySelectorAll('[data-sel]').forEach(el=>el.onchange=()=>{if(el.dataset.sel==='grp'){groupPref.v=el.value;store.set('grp',el.value)}else{cfg.sort=el.value;saveCfg()}render()});
  who.style.width=(who.selectedOptions[0]?who.selectedOptions[0].text.length*26+34:200)+'px';
  const dq=$('#dq');if(dq)dq.oninput=()=>{const q=dq.value.trim();document.querySelectorAll('.dtab tbody tr').forEach(tr=>{tr.hidden=q&&!tr.dataset.dw.includes(q)&&!(ALIAS[tr.dataset.dw]||'').includes(q)})};
}
function lightbox(list,start){
  let lb=document.getElementById('lb');
  if(!lb){lb=document.createElement('div');lb.id='lb';lb.innerHTML='<div class="lbtop"><b></b><button class="lbx" aria-label="關閉">✕</button></div><div class="lbtrack"></div><button class="lbn lbp" aria-label="上一張">‹</button><button class="lbn lbq" aria-label="下一張">›</button><span>左右滑動切換・點空白處關閉</span>';document.body.appendChild(lb);
    const tr=lb.querySelector('.lbtrack');
    const cur=()=>Math.round(tr.scrollLeft/tr.clientWidth);
    const upd=()=>{lb.querySelector('.lbtop b').textContent=(cur()+1)+' / '+tr.children.length};
    tr.addEventListener('scroll',()=>{clearTimeout(tr._t);tr._t=setTimeout(upd,60)});
    const go=k=>{tr.scrollTo({left:(cur()+k)*tr.clientWidth,behavior:'smooth'})};
    lb.onclick=e=>{e.stopPropagation();if(e.target.closest('.lbp'))return go(-1);if(e.target.closest('.lbq'))return go(1);if(e.target.closest('.lbx')||!e.target.closest('img,p,.deal,a'))lb.hidden=true};
    document.addEventListener('keydown',e=>{if(lb.hidden)return;if(e.key==='ArrowLeft')go(-1);else if(e.key==='ArrowRight')go(1);else if(e.key==='Escape')lb.hidden=true});
    lb._upd=upd}
  const tr=lb.querySelector('.lbtrack');
  tr.innerHTML=list.map(([src,cap,code,href,tag])=>`<div class="lbs">${src?`<img alt="" src="${esc(src)}">`:''}<p>${esc(cap||'')}${src?'':'（圖鑑尚無照片）'}</p>${dealBox(code)}${tag?`<div class="deal t85"><b class="dh">${esc(tag)}</b></div>`:''}${href?`<a class="btn lbl" target="_blank" rel="noopener" href="${esc(href)}">看商品卡</a>`:''}</div>`).join('');
  lb.classList.toggle('one',list.length<2);
  lb.hidden=false;document.body.style.overflow='hidden';
  new MutationObserver((m,o)=>{if(lb.hidden){document.body.style.overflow='';o.disconnect()}}).observe(lb,{attributes:true,attributeFilter:['hidden']});
  requestAnimationFrame(()=>{tr.style.scrollBehavior='auto';tr.scrollLeft=start*tr.clientWidth;tr.style.scrollBehavior='';lb._upd()});
}
document.addEventListener('click',e=>{
  const dw=e.target.closest('tr[data-dw]');if(dw){dayWho=dayWho===dw.dataset.dw?null:dw.dataset.dw;render();if(dayWho){const h=document.querySelector('.hist');h&&h.scrollIntoView({behavior:'smooth',block:'start'})}return}
  const tr=e.target.closest('tr[data-sym],tr[data-sp]');
  if(tr){if(tr.dataset.sym){symOpen=symOpen===tr.dataset.sym?null:tr.dataset.sym}else{symPerson=symPerson===tr.dataset.sp?null:tr.dataset.sp}render();return}
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('big' in d){const all=[...b.parentNode.querySelectorAll('button[data-big]')];lightbox(all.map(x=>[x.dataset.big,x.dataset.cap,x.dataset.code,x.dataset.href,x.dataset.tag]),all.indexOf(b));return}
  if('expand' in d){b.parentNode.querySelectorAll('.xh').forEach(x=>x.classList.remove('xh'));b.remove();return}
  if(d.go!=null&&'go' in d){openGoal('push');pushIdx=d.go;render();window.scrollTo(0,0);return}
  if(d.nx!=null){nxOn=d.nx==='1';openGoal(goalSub,1);render();window.scrollTo(0,0);return}
  if('vm' in d){if(d.vm!==VM){try{sessionStorage.setItem('vm',d.vm)}catch(e){}location.reload()}return}
  if(d.nk){nxKind=d.nk;render();return}
  if(d.gs){openGoal(d.gs,tab==='goal');promoCol=0;promoKind='owe';wineIdx=null;pushIdx='all';render();window.scrollTo(0,0);return}
  if('rimg' in d){if(RANK&&RANK.rows.length)showCanvas(makeRank(RANK),`排名_${RANK.fn}.png`.replace(/[\/\s]/g,'-'),'排名圖');return}
  if('shot' in d){if(me)openShot(me);return}
  if('copy' in d){const t=window.COPYTXT||'';const done=()=>{b.textContent='✓ 已複製';setTimeout(()=>{b.textContent='複製排名文字'},1600)};const fb=()=>{const ta=document.createElement('textarea');ta.value=t;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(e){}ta.remove();done()};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,fb);else fb();return}
  if(d.cal){calSel=calSel===Number(d.cal)?null:Number(d.cal);render();return}
  if(d.pgo!=null){const c=Number(d.pgo);if(c){const m=metrics.find(x=>x.col===c);promoKind=me&&m.pt>val(me,c)?'owe':m.kind}else promoKind='owe';promoCol=c;openGoal('promo');render();window.scrollTo(0,0);return}
  if(d.wgo!=null||d.wi!=null){const w=Number(d.wgo!=null?d.wgo:d.wi);wineIdx=w<0?null:w;if(d.wgo!=null)openGoal('wk');render();window.scrollTo(0,0);return}
  if(d.pcol!=null){promoCol=Number(d.pcol);render();window.scrollTo(0,0);return}
  if(d.tab){nxOn=!!NX;tab=d.tab;promoCol=0;wineIdx=null;pushIdx='all';promoKind='owe';store.set('tab',tab);render();window.scrollTo(0,0);return}
  if(d.grp){groupPref.v=d.grp;store.set('grp',d.grp)}
  else if(d.pso){promoSort=d.pso;store.set('pso',d.pso)}
  else if(d.pk){promoCol=0;promoKind=d.pk;store.set('pk',d.pk)}
  else if(d.pi){pushIdx=d.pi;render();window.scrollTo(0,0);return}
  else if(d.sm){salesMode=d.sm;store.set('sm',d.sm)}
  else if(d.cd){const x=Number(d.cd);if(rangeMode){if(rangeStart==null){rangeStart=x;SEL={f:x,t:x}}else{SEL={f:Math.min(rangeStart,x),t:Math.max(rangeStart,x)};rangeStart=null;rangeMode=false}}else{const u=PU().find(u=>x>=u.from&&x<=u.to);SEL=u?{f:u.from,t:u.to}:{f:x,t:x}}saveSel();dayWho=null}
  else if('rm' in d){rangeMode=!rangeMode;rangeStart=null}
  else if(d.qr){SEL=quick(d.qr);rangeMode=false;rangeStart=null;saveSel(d.qr);dayWho=null}
  else if(d.ds){cfg.sort=d.ds;saveCfg()}
  else if(d.cfg){cfg[d.cfg]=cfg[d.cfg]?0:1;saveCfg();render();const c=document.querySelector('details.cfg');if(c)c.open=true;return}
  else if(d.ssub){salesSub=d.ssub;store.set('ssub',d.ssub)}
  else if(d.symm){symMetric=d.symm;store.set('symm',d.symm)}
  else if(d.ks){kingSku=d.ks;store.set('ks',d.ks)}
  else return;
  render();
});
who.innerHTML='<option value="">選你的名字</option>'+[1,2].map(g=>`<optgroup label="${GN[g]}（${STORE[g]}）">${roster.filter(p=>p.group===g).map(p=>`<option ${p.name===me?'selected':''}>${esc(p.name)}</option>`).join('')}</optgroup>`).join('');
who.onchange=()=>{me=who.value;store.set('me',me);render()};

$('#title').textContent=`${M} 月戰報`;
document.title=`${M}月 · 夜一二組個人達成戰報`;
const _dk=Object.keys(window.DAILY||{}).filter(k=>k.slice(0,7)===rep.through.slice(0,7)).sort(),_dl=_dk.length?Number(_dk[_dk.length-1].slice(8)):0,_st=(window.SNAPS||[]).map(x=>x.through).filter(k=>k.slice(0,7)===rep.through.slice(0,7)).sort().pop()||'',_left=Math.max(0,monthDays-todayD()+1);
$('#meta').innerHTML=`<summary>資料到 ${M}/${Math.max(_dl,Number(_st.slice(8))||0,D)}</summary><div><p><span>累計表</span><b>${_st?md(_st):'—'}</b></p><p><span>每日業績</span><b>${_dl?`${M}/${_dl}`:'—'}</b></p><p><span>促銷和百元券</span><b>${NEW?'還沒有':md(rep.through)}</b></p>${WINE?`<p><span>酒類獎金</span><b>${md(WINE.to)}</b></p>`:''}<p><span>到月底</span><b>${_left>0?`${_left} 天（含今天）`:'本月結算'}</b></p><p><span>來源</span><b>${NEW?'日報和點名表':VM?'結算資料':window.SYNC&&SYNC.live?'即時讀原站':'備份資料'}</b></p></div>`;
document.addEventListener('click',e=>{const f=$('#meta');if(f.open&&!f.contains(e.target))f.open=false});
$('#foot').innerHTML=`營三部二期入境夜班　一組 2140、二組 2153<br>資料來源：<a href="${window.SYNC?esc(SYNC.source):'#'}" target="_blank" rel="noopener">原始戰報站</a>`;
render();
})();
