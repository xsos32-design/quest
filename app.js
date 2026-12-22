/* 夜一二組個人達成戰報 — 資料來自原站 data/*.js（由 tools/update.sh 同步），本檔只負責呈現 */
(function(){
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('zh-TW');
const pct=(a,t)=>t>0?(a/t*100).toFixed(1)+'%':'—';
const clamp=v=>Math.max(0,Math.min(100,v));
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

/* ---------- 期間與預估 ---------- */
const rep=data.report;
const [Y,M,D]=rep.through.split('-').map(Number);
const monthDays=new Date(Date.UTC(Y,M,0)).getUTCDate();
const remain=Math.max(0,monthDays-D);
const proj=a=>a/D*monthDays;                       // 月底預估（日曆天線性推估）
const perDay=(gap)=>remain>0?Math.ceil(gap/remain):null;
const md=s=>s.slice(5).replace('-','/');
const GN={1:'一組',2:'二組'},STORE={1:'2140',2:'2153'};

/* ---------- 名單 ---------- */
const ALIAS={'陳怡（人予）':'陳怡伃'};
const roster=data.people.map(p=>({id:p.id,name:p.name,group:p.group}));
const byName=Object.fromEntries(roster.map(p=>[p.name,p]));
let me=store.get('me');if(!byName[me])me='';
let tab=store.get('tab')||'me';
const groupPref={v:store.get('grp')||'all'};

/* ---------- 稱號 ---------- */
const TITLES=[[2,'傳說','t5'],[1.5,'菁英','t4'],[1,'破關','t3'],[.5,'冒險','t2'],[0,'見習','t1']];
const title=(a,t)=>{if(a<=0||!t)return '';const r=a/t;const x=TITLES.find(z=>r>=z[0]);return `<span class="badge ${x[2]}">${x[1]}</span>`};

/* ---------- 每月促銷分類 ---------- */
const metrics=data.metrics.map(m=>{const pt=data.personalTargets[m.col]||0,kind=m.col<14?'wine':'choc';return {...m,kind,pt,unit:(pt>=1000||(m.target||0)>=1000)?'元':kind==='wine'?'瓶':'盒'}});
const shortName=n=>n.split(' / ')[0].replace(/ 0\.7L| 1L/g,'')+(n.includes(' / ')?' 等':'');
const val=(name,col)=>(data.people.find(p=>p.name===name)||{values:{}}).values[col]||0;

/* ---------- 通用元件 ---------- */
function kpis(list){return `<div class="kpis">${list.map(k=>`<div class="kpi ${k.c||''}"><span>${k.l}</span><b>${k.v}</b></div>`).join('')}</div>`}
function bar(a,t,showFc){const w=clamp(a/t*100),f=clamp(proj(a)/t*100);return `<div class="bar ${a>=t?'ok':''}"><i style="width:${w}%"></i>${showFc&&f>w?`<span class="fc" style="left:${f}%" title="月底預估"></span>`:''}</div>`}
function groupBtns(){const g=groupPref.v;return `<div class="grp">${[['all','兩組'],['1','一組 2140'],['2','二組 2153']].map(([v,l])=>`<button data-grp="${v}" aria-pressed="${g===v}">${l}</button>`).join('')}</div>`}
function inGroup(gr){return groupPref.v==='all'||String(gr)===groupPref.v}
function rankTable(rows,cols){ // rows:[{name,group,v,...}] 已排序
  if(!rows.length)return '<p class="empty">沒有資料</p>';
  return `<table><thead><tr><th class="rk">#</th><th>姓名</th>${cols.map(c=>`<th class="r">${c.h}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr class="${r.name===me?'me':''}"><td class="rk ${i<3?'top':''}">${i+1}</td><td><span class="nm">${esc(ALIAS[r.name]||r.name)}</span>${r.extra||''}${groupPref.v==='all'?`<span class="sm g${r.group}">${GN[r.group]}</span>`:''}</td>${cols.map(c=>`<td class="r">${c.f(r)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}


/* ---------- 巧克力圖鑑連結（wiki-map.js：品號前12碼 → 圖鑑） ---------- */
/* ---------- 當月巧克力折扣（即時讀 chocolatepromo 速查頁） ---------- */
const TCLS={T0:'t7',T1:'t85',A2:'t858',T3:'t85s',T2:'t8',FIX:'tfx'};
const TBADGE={T0:'7折',T1:'85/75',A2:'85/8',T3:'85折',T2:'3件8折'};
window.PROMO=window.PROMO||null;
if(!window.PROMO_LOADING){window.PROMO_LOADING=1;fetch('/chocolatepromo/?t='+Date.now()).then(r=>r.text()).then(h=>{const m=h.match(/<script id="CMP" type="application\/json">([\s\S]*?)<\/script>/);if(!m)return;const d=JSON.parse(m[1]);if(d.month!==M)return;const map={};[...d.new,...d.tchg,...(d.pchg||[]),...d.same].forEach(i=>{if(i.tier)map[String(i.code).slice(0,12)]=i});(d.gwponly||[]).forEach(i=>{const k=String(i.code).slice(0,12);if(!map[k])map[k]={...i,tier:null}});window.PROMO={map,TL:d.TL,sgwp:d.sgwp||[]};if(typeof render==='function')render()}).catch(()=>{})}
const promoOf=code=>window.PROMO&&window.PROMO.map[String(code).slice(0,12)]||null;
function pbadge(p){if(!p)return '';if(p.tier==='FIX')return `<em class="pb tfx">$${fmt(p.sale)}</em>`;if(p.tier)return `<em class="pb ${TCLS[p.tier]||''}">${TBADGE[p.tier]||p.tlabel}</em>`;return p.gwp&&p.gwp.length?'<em class="pb tgw">贈</em>':''}
const WIKI_URL='https://xsos32-design.github.io/chocolatewiki/';
function thumbs(c,limit){
  const W=window.WIKI||{};const hits=(c.products||[]).map(x=>W[String(x.code).slice(0,12)]).filter(Boolean);
  if(!hits.length)return '';
  const one=(w,hide)=>`<button type="button" class="tb${hide?' xh':''}" data-big="${esc(w[4]||(w[3]?'thumb/'+w[0].slice(0,12)+'.webp':''))}" data-cap="${esc(w[1]+'　'+w[2])}" aria-label="${esc(w[2])}">${pbadge(promoOf(w[0]))}${w[3]?`<img src="thumb/${w[0].slice(0,12)}.webp" alt="" loading="lazy">`:`<b>${esc(w[1])}</b>`}</button>`;
  const n=limit||hits.length,more=hits.length-n;
  return `<span class="th">${hits.map((w,i)=>one(w,i>=n)).join('')}${more>0?`<button type="button" class="more" data-expand>+${more}</button>`:''}</span>`;
}



/* ================= 獎勵雷達：我還差多少 ================= */
const PUSH_TH=(typeof report!=='undefined'&&report.through)||rep.through;
const pD=Number(PUSH_TH.slice(8))||D;
function dots(n,t){if(t>12)return `<div class="mini" style="width:110px"><i style="width:${clamp(n/t*100)}%"></i></div>`;let s='';for(let i=0;i<t;i++)s+=`<i class="${i<n?'on':''}"></i>`;return `<span class="dots">${s}</span>`}
function pushRows(name){
  const rp=people.find(x=>x.name===name);if(!rp)return null;
  return rp.items.map((it,i)=>{const c=campaigns[it.activity!=null?it.activity:i],t=c.threshold,v=Math.floor(it.qty/t),r=it.qty%t,pj=Math.floor(it.qty/pD*monthDays/t);return {i:it.activity!=null?it.activity:i,c,t,qty:it.qty,v,r,gap:t-r,pj}});
}

function comboBlock(rows){
  if(!window.PROMO)return '';
  const W=window.WIKI||{},by={},none=[];
  rows.forEach(r=>(r.c.products||[]).forEach(x=>{const p=promoOf(x.code),w=W[String(x.code).slice(0,12)];const it={x,p,w,r};if(p&&p.tier)(by[p.tier]=by[p.tier]||[]).push(it);else none.push(it)}));
  const order=['T0','T1','A2','T2','T3','FIX'].filter(t=>by[t]);
  if(!order.length)return '';
  const card=it=>{const big=it.w?(it.w[4]||(it.w[3]?'thumb/'+it.w[0].slice(0,12)+'.webp':'')):(it.p.img||'');const sm=it.w&&it.w[3]?'thumb/'+it.w[0].slice(0,12)+'.webp':(it.p.img||'');const nm=it.p.name||it.x.name;
    return `<button type="button" class="cb" data-big="${esc(big)}" data-cap="${esc((it.p.no||'')+'　'+nm+'　$'+fmt(it.p.price)+(it.p.sale?' → $'+fmt(it.p.sale):''))}">${sm?`<img src="${esc(sm)}" alt="" loading="lazy">`:`<b>${esc(it.p.no||'')}</b>`}<span class="cn">${esc(nm)}</span><span class="cp">${it.p.tier==='FIX'?`<s>$${fmt(it.p.price)}</s> <b>$${fmt(it.p.sale)}</b>`:'$'+fmt(it.p.price)}</span><span class="cc ${it.r.gap<=2?'near':''}">${esc(it.r.c.short)}・差${it.r.gap}</span></button>`};
  const ex=(t,list)=>{if(t==='FIX'||list.length<1)return '';const ps=list.map(i=>i.p.price).sort((a,b)=>a-b);const p2=(ps[0]+(ps[1]||ps[0])),r2=list[0].p.r2,r3=list[0].p.r3;let s='';if(r2)s+=`例：買 2 件（$${fmt(p2)}）→ <b>$${fmt(p2*r2)}</b>，省 ${fmt(p2*(1-r2))}`;if(r3){const p3=p2+(ps[2]||ps[ps.length-1]);s+=`；3 件（$${fmt(p3)}）→ <b>$${fmt(p3*r3)}</b>，省 ${fmt(p3*(1-r3))}`}return s?`<p class="cx">${s}</p>`:''};
  return `<h3 class="h3">搭配就有折扣 <small>同一個顏色可跨品牌、跨活動混搭；不同顏色不能互湊</small></h3>`+order.map(t=>{const list=by[t];const camps=[...new Set(list.map(i=>i.r.c.short))];return `<div class="cg ${TCLS[t]}"><div class="cgh"><b>${esc(window.PROMO.TL[t]||t)}</b><span>${list.length} 項・${camps.map(esc).join('＋')}</span></div>${ex(t,list)}<div class="cl">${list.sort((a,b)=>a.r.gap-b.r.gap).map(card).join('')}</div></div>`}).join('')+(none.length?`<p class="note">Push 活動裡另有 ${none.length} 項本月沒有件數折扣${none.some(i=>i.p&&i.p.gwp&&i.p.gwp.length)?'（部分只吃滿額贈）':''}。</p>`:'')+((window.PROMO.sgwp||[]).length?`<details><summary>滿額贈（可累送）</summary>${window.PROMO.sgwp.map(g=>`<div class="sm" style="padding:4px 0">${esc(g.brands.join('／'))}：${esc(g.text.replace(/（\d+）/g,''))}</div>`).join('')}</details>`:'');
}
function radarCard(name){
  const rows=pushRows(name),I=idealOf(name),out=[];
  let html='';
  if(rows){
    const tv=rows.reduce((s,r)=>s+r.v,0),pj=rows.reduce((s,r)=>s+r.pj,0);
    const near=[...rows].sort((a,b)=>a.gap/a.t-b.gap/b.t||a.gap-b.gap);
    const top=near.slice(0,3),rest=near.slice(3);
    const item=r=>`<div class="rr"><div class="rh"><button class="go" data-go="${r.i}">${esc(r.c.short||r.c.name)} <span>排名 ›</span></button><span class="tag ${r.gap<=2?'ok':''}">再 ${r.gap} 個 → +NT$100</span></div><div class="rb">${dots(r.r,r.t)}<span class="sm">${r.qty} 個・已拿 ${r.v} 張・每 ${r.t} 個 1 張</span></div>${thumbs(r.c,5)}</div>`;
    html+=`<div class="hero"><div class="hl"><span>Push money 已拿</span><b>NT$ ${fmt(tv*100)}</b><small>${tv} 張百元券・資料到 ${md(PUSH_TH)}</small></div><div class="hr"><span>照目前速度月底</span><b>約 ${pj} 張</b><small>估計，NT$ ${fmt(pj*100)}</small></div></div>
    <h3 class="h3">最快拿到下一張</h3>${top.map(item).join('')}${rest.length?`<details><summary>其他 ${rest.length} 項活動</summary>${rest.map(item).join('')}</details>`:''}`;
    html+=comboBlock(rows);
  }
  if(I){
    const left=I.days.filter(x=>x.d>I.upto&&x.w>0),need=Math.max(0,I.T-I.actual),nx=left[0];
    const gap=I.actual-I.idealNow;
    html+=`<h3 class="h3">非菸業績</h3><div class="todo"><div><span>進度</span><b class="${gap>=0?'okc':'bad'}">${gap>=0?'超前 '+fmt(gap):'落後 '+fmt(-gap)}</b></div><div><span>離整月目標</span><b>${need?'差 '+fmt(need):'<span class="okc">已達標</span>'}</b></div><div><span>剩 ${left.length} 個上班日・平均每天</span><b>${need&&left.length?fmt(need/left.length):'—'}</b></div>${nx?`<div><span>下一班 ${M}/${nx.d}（${esc(nx.code||'')}）理想</span><b>${fmt(nx.ideal)}</b></div>`:''}</div>`;
  }
  const items=metrics.filter(m=>m.pt>0).map(m=>{const a=val(name,m.col);return {...m,a,gap:Math.max(0,m.pt-a)}}).filter(i=>i.gap).sort((x,y)=>(y.a/y.pt)-(x.a/x.pt)).slice(0,3);
  if(items.length)html+=`<h3 class="h3">每月促銷最接近達標</h3>${items.map(i=>`<div class="row"><div class="l"><b>${esc(shortName(i.name))}</b><span class="sm">${fmt(i.a)}／${fmt(i.pt)} ${i.unit} · ${pct(i.a,i.pt)}</span><div class="mini" style="width:120px"><i style="width:${clamp(i.a/i.pt*100)}%"></i></div></div><span class="tag no">差 ${fmt(i.gap)} ${i.unit}</span></div>`).join('')}`;
  if(!html)return '';
  return `<div class="card radar"><h2>我還差多少<small>${esc(ALIAS[name]||name)}</small></h2>${html}<p class="note">Push money 只算到原站資料日；「月底約幾張」用目前速度推估，不是實際。</p></div>`;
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
  if(live&&(!list.length||list[list.length-1].through<rep.through))list.push({through:rep.through,v:live.non,live:true});
  return list.filter(s=>s.through.slice(0,7)===rep.through.slice(0,7)).map(s=>({...s,day:Number(s.through.slice(8))}));
}
function dailyOf(name,d){const k=`${Y}-${String(M).padStart(2,'0')}-${String(d).padStart(2,'0')}`;const r=((window.DAILY||{})[k]||{})[name];return r?r[1]+r[2]:(window.DAILY&&window.DAILY[k]?0:null)}
function idealOf(name){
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
  const ticks=[0,.5,1].map(f=>{const v=mx*f/1.08;return `<line x1="${P.l}" x2="${W-P.r}" y1="${Yv(v)}" y2="${Yv(v)}" stroke="#28313e"/><text x="${P.l-4}" y="${Yv(v)+3}" text-anchor="end" font-size="9" fill="#8b95a4">${(v/1e4).toFixed(0)}萬</text>`}).join('');
  const xt=[...new Set([1,Math.round(lastD/2),lastD])].filter(d=>d>=1).map(d=>`<text x="${X(d)}" y="${H-5}" text-anchor="${d===lastD?'end':d===1?'start':'middle'}" font-size="9" fill="#8b95a4">${M}/${d}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;margin-top:8px" role="img" aria-label="累計理想與實際走勢">${ticks}${xt}
  <path d="${line('i')}" fill="none" stroke="#8fd4ef" stroke-width="2"/>
  <path d="${line('a')}" fill="none" stroke="#f0c07a" stroke-width="2.5"/>
  ${pts.map(p=>`<circle cx="${X(p.d)}" cy="${Yv(p.a)}" r="${p.snap?3.5:2.2}" fill="${p.snap?'#f0c07a':'#0f131a'}" stroke="#f0c07a" stroke-width="1.5"/>`).join('')}</svg>
  <div class="lg"><span style="--c:#8fd4ef">累計理想</span><span style="--c:#f0c07a">累計實際（實心＝累計表真實值）</span></div>`;
}
function symCard(name){
  const S=symData('non'),q=S.people.find(x=>x.name===name);if(!q||!q.exp)return '';
  const p=byName[name]||{group:0};
  const grp=S.people.filter(x=>x.exp>0&&(byName[x.name]||{}).group===p.group).map(x=>({n:x.name,i:x.act/x.exp})).sort((a,b)=>b.i-a.i);
  const rank=grp.findIndex(x=>x.n===name)+1,idx=q.act/q.exp;
  const bySym={};q.days.forEach(r=>{const b=bySym[r.key]||(bySym[r.key]={k:r.key,n:0,a:0,e:0});b.n++;b.a+=r.v;b.e+=S.by[r.key].avg});
  const list=Object.values(bySym).map(b=>({...b,r:b.e?b.a/b.e:0})).sort((a,b)=>b.r-a.r);
  return `<div class="card"><h2>符號指數<small>${GN[p.group]||''}第 ${rank}／${grp.length} 名</small></h2>
  ${kpis([{l:'實際（酒＋巧）',v:fmt(q.act)},{l:'符號均值應有',v:fmt(q.exp)},{l:'指數',v:(idx*100).toFixed(0)+'%',c:idx>=1?'ok':'bad'}])}
  ${list.map(b=>`<div class="row"><div class="l"><b>${esc(b.k)}</b><span class="sm">${b.n} 天・你平均 ${fmt(b.a/b.n)}／符號平均 ${fmt(b.e/b.n)}</span></div><span class="tag ${b.r>=1?'ok':'no'}">${(b.r*100).toFixed(0)}%</span></div>`).join('')}
  <p class="note">100%＝跟排到同樣符號的人平均一樣；依日報（巧克力＋酒類）計算。</p></div>`;
}
let calSel=null;
function idealCard(name){
  const I=idealOf(name);
  if(!I)return SC?'':'<div class="card"><p class="note">讀不到本月點名班表，暫時無法算理想業績。</p></div>';
  const {days,last}=I,gap=I.actual-I.idealNow,rt=I.idealNow?I.actual/I.idealNow:0;
  const segOf=d=>I.snaps.find(sp=>d>=sp.from&&d<=sp.day);
  const first=new Date(Date.UTC(Y,M-1,1)).getUTCDay(); // 0=日
  const lead=(first+6)%7; // 週一開頭
  const today=I.upto;
  let cells='';for(let i=0;i<lead;i++)cells+='<span></span>';
  days.forEach(x=>{const sp=segOf(x.d);let cls=x.w?'':'off';
    if(x.act!=null&&(x.w||x.act))cls+=x.act>=x.ideal?' ok':' bad';else if(sp&&x.w)cls+=sp.seg>=sp.segIdeal?' ok':' bad';if(!sp&&x.act==null)cls+=' fut';if(x.d===today)cls+=' td';
    cells+=`<button type="button" class="${cls}" data-cal="${x.d}" aria-pressed="${calSel===x.d}"><b>${x.d}</b><span>${esc(x.code||'—')}</span><i>${x.w?(x.ideal/1e4).toFixed(1)+'萬':''}</i></button>`});
  let det='';
  if(calSel&&days[calSel-1]){const x=days[calSel-1],sp=segOf(x.d);
    det=`<div class="det"><div><b>${M}/${x.d}　${esc(x.raw||'—')}${x.run?'（'+esc(x.run)+'）':''}</b><span>權值 ${x.w?Math.round(x.w*15)+'/15':'0'}</span></div>
    <div><span>當天理想</span><b>${fmt(x.ideal)}</b></div><div><span>累計理想（至 ${M}/${x.d}）</span><b>${fmt(x.cum)}</b></div>
    ${(()=>{const k=symKey(x.code||'');if(!k)return '';const S=symData('non');const b=S.by[k];return b?`<div><span>${esc(k)} 符號平均（日報）</span><b>${fmt(b.avg)}</b></div>`:''})()}${x.act!=null?`<div><span>當天實際（日報 酒＋巧，估）</span><b>${fmt(x.act)}</b></div><div><span>當天差距／達成</span><b class="${x.act>=x.ideal?'okc':'bad'}">${x.act>=x.ideal?'+':''}${fmt(x.act-x.ideal)}　${x.ideal?pct(x.act,x.ideal):'休假日'}</b></div>`:''}
    ${sp?`<div><span>${sp.from===sp.day?`${M}/${sp.day} 實際`:`${M}/${sp.from}–${sp.day} 合計實際`}</span><b>${fmt(sp.seg)}</b></div><div><span>同期理想</span><b>${fmt(sp.segIdeal)}</b></div><div><span>差距／達成</span><b class="${sp.seg>=sp.segIdeal?'okc':'bad'}">${sp.seg>=sp.segIdeal?'+':''}${fmt(sp.seg-sp.segIdeal)}　${pct(sp.seg,sp.segIdeal)}</b></div>${sp.day===x.d?`<div><span>累計實際（至 ${M}/${sp.day}）</span><b>${fmt(sp.v)}　${pct(sp.v,sp.cumIdeal)}</b></div>`:''}`:(x.act==null?'<div><span>實際</span><span>尚無資料</span></div>':'')}</div>`}
  return `<div class="card"><h2>理想業績（非菸）<small>依班表符號・截至 ${M}/${I.upto}</small></h2>
  ${kpis([{l:'今天該賣到',v:fmt(I.idealNow)},{l:I.est?'已賣非菸（含估）':'已賣非菸',v:fmt(I.actual)},{l:'今天該到',v:pct(I.actual,I.idealNow),c:I.actual>=I.idealNow?'ok':'bad'}])}
  ${I.miss.length?`<p class="note bad">缺 ${I.miss.map(x=>M+'/'+x.d).join('、')} 日報：這幾天理想與實際都先不算</p>`:''}<p class="note">${gap>=0?`超前 <b class="okc">${fmt(gap)}</b> 元`:`落後 <b class="bad">${fmt(-gap)}</b> 元`} · 整月目標 ${fmt(I.T)}（依各日權值分配，屬估計）</p>
  ${trendSvg(I)}<div class="cal">${['一','二','三','四','五','六','日'].map((w,i)=>`<span class="wd ${i===5?'sat':i===6?'sun':''}">${w}</span>`).join('')}${cells}</div>
  <div class="lg"><span style="--c:#5fd49a">達理想</span><span style="--c:#ff8a7a">未達</span><span style="--c:#2a3340">休／L9</span><span style="--c:#2d6cf0">最新一天</span><span>格內＝符號＋當天理想</span></div>${det}
  <p class="note">權值：L1/L2＝1、1上/1下/2/外2＝1/15、3/$/5/7/8＝6/15、6＝4/15、44＝8/15、45上/下＝3/15、L9 與休假＝0。${I.est?`實際＝原站非菸累計（至 ${M}/${I.base}）＋ 之後日報「巧克力＋酒類」（估，不含其他非菸品）。`:''}單日顏色依日報；沒有日報的日子用原站累計區段比較。</p></div>`;
}


/* ================= 符號均值（日報實際，依點名班表符號分組） ================= */
let symMetric=store.get('symm')||'non',symOpen=null,symPerson=null;
const symKey=code=>{if(/^L9/.test(code))return 'L9';let k=code.replace(/^外[BT]2?/,'外2').replace(/^[BT]/,'');return (k in W15||k==='L9')?k:null};
const SYM_ORDER=['L1','L2','44','3','$','5','7','8','6','45上','45下','1上','1下','2','外2','L9'];
function dayVal(name,d,metric){const k=`${Y}-${String(M).padStart(2,'0')}-${String(d).padStart(2,'0')}`;const day=(window.DAILY||{})[k];if(!day)return null;const r=day[name];if(!r)return 0;return metric==='total'?r[0]:r[1]+r[2]}
function symData(metric){
  const recs=[];
  salesPeople.forEach(p=>{if(!inGroup(p.group))return;const days=schedOf(p.name);if(!days)return;
    days.forEach(x=>{const key=symKey(x.code);if(!key)return;const v=dayVal(p.name,x.d,metric);if(v==null)return;recs.push({name:p.name,group:p.group,d:x.d,key,code:x.code,v})})});
  const by={};recs.forEach(r=>{const b=by[r.key]||(by[r.key]={n:0,sum:0,max:0,zero:0});b.n++;b.sum+=r.v;b.max=Math.max(b.max,r.v);if(!r.v)b.zero++});
  Object.values(by).forEach(b=>b.avg=b.sum/b.n);
  const people={};recs.forEach(r=>{const q=people[r.name]||(people[r.name]={name:r.name,group:r.group,act:0,exp:0,n:0,days:[]});q.act+=r.v;q.exp+=by[r.key].avg;q.n++;q.days.push(r)});
  return {recs,by,people:Object.values(people)};
}
function viewSym(){
  const S=symData(symMetric),keys=SYM_ORDER.filter(k=>S.by[k]);
  const dates=Object.keys(window.DAILY||{}).sort();
  const lab=symMetric==='total'?'含菸總額':'非菸（酒＋巧）';
  const symRows=keys.map(k=>{const b=S.by[k],open=symOpen===k;
    const list=open?S.recs.filter(r=>r.key===k).sort((a,c)=>c.v-a.v).map(r=>`<div class="row"><div class="l"><b class="${r.name===me?'okc':''}">${esc(r.name)} <span class="sm" style="display:inline">${M}/${r.d}・${esc(r.code)}</span></b></div><span class="tag ${r.v>=b.avg?'ok':'no'}">${fmt(r.v)}</span></div>`).join(''):'';
    return `<tr data-sym="${k}" class="${open?'me':''}" style="cursor:pointer"><td><b>${esc(k)}</b><span class="sm">${W15[k]?Math.round(W15[k])+'/15':'不計'}</span></td><td class="r">${b.n}</td><td class="r"><b>${fmt(b.avg)}</b></td><td class="r">${fmt(b.max)}</td></tr>${open?`<tr><td colspan="4">${list}</td></tr>`:''}`}).join('');
  const ppl=S.people.filter(q=>q.exp>0).map(q=>({...q,idx:q.act/q.exp})).sort((a,b)=>b.idx-a.idx);
  const pRows=ppl.map((q,i)=>{const open=symPerson===q.name;
    const det=open?q.days.sort((a,b)=>a.d-b.d).map(r=>{const av=S.by[r.key].avg;return `<div class="row"><div class="l"><b>${M}/${r.d}　${esc(r.code)}</b><span class="sm">符號均值 ${fmt(av)}</span></div><span class="tag ${r.v>=av?'ok':'no'}">${fmt(r.v)}（${r.v>=av?'+':''}${fmt(r.v-av)}）</span></div>`}).join(''):'';
    return `<tr data-sp="${esc(q.name)}" class="${q.name===me?'me':''}" style="cursor:pointer"><td class="rk ${i<3?'top':''}">${i+1}</td><td><span class="nm">${esc(q.name)}</span>${groupPref.v==='all'?`<span class="sm g${q.group}">${GN[q.group]}</span>`:''}<span class="sm">${q.n} 個站位日</span></td><td class="r"><b>${fmt(q.act)}</b><span class="sm">均值應有 ${fmt(q.exp)}</span></td><td class="r"><b class="${q.idx>=1?'okc':'bad'}">${(q.idx*100).toFixed(0)}%</b><span class="sm">${q.act>=q.exp?'+':''}${fmt(q.act-q.exp)}</span></td></tr>${open?`<tr><td colspan="4">${det}</td></tr>`:''}`}).join('');
  return `<div class="seg">${[['non','非菸（酒＋巧）'],['total','含菸總額']].map(([v,l])=>`<button data-symm="${v}" aria-pressed="${symMetric===v}">${l}</button>`).join('')}</div>
  <div class="card">${groupBtns()}<h2>各符號平均實際<small>${dates.length?`${md(dates[0])}–${md(dates[dates.length-1])} 日報・${dates.length} 天`:'尚無日報'}</small></h2>
  <table><thead><tr><th>符號</th><th class="r">人次</th><th class="r">平均</th><th class="r">最高</th></tr></thead><tbody>${symRows}</tbody></table>
  <p class="note">點符號看每一筆。${lab}＝每日日報數字；只算點名班表上有站位的日子（休假不算），同號碼的 B／T 合併計算。</p></div>
  <div class="card"><h2>個人 vs 符號均值<small>實際 ÷ 依各自符號的均值合計</small></h2>
  <table><thead><tr><th class="rk">#</th><th>姓名</th><th class="r">實際</th><th class="r">指數</th></tr></thead><tbody>${pRows}</tbody></table>
  <p class="note">100% ＝ 跟排到同樣符號的人平均一樣；點人名看每天跟該符號均值的差距。換班未更新到點名表的日子會被算在原符號。</p></div>`;
}

/* ================= 我的戰報 ================= */
function viewMe(){
  if(!me)return `<div class="card"><p class="empty">先在上方選你的名字，<br>這頁會把五個戰報整理成你一個人的待辦。</p></div>`;
  const p=byName[me],out=[radarCard(me),idealCard(me),symCard(me)];
  // 個人業績
  const s=salesPeople.find(x=>x.name===me);
  if(s){
    const blk=(lab,a,t)=>{const gap=Math.max(0,t-a),pd=perDay(gap);return `<h3>${lab}</h3>${kpis([{l:'累計',v:fmt(a)},{l:'達成率',v:pct(a,t),c:a>=t?'ok':''},{l:'月底預估',v:pct(proj(a),t),c:proj(a)>=t?'ok':'bad'}])}${bar(a,t,true)}<p class="note">目標 ${fmt(t)} 元 · ${gap?`尚差 <b>${fmt(gap)}</b> 元${pd?`，剩 ${remain} 天平均每天 <b>${fmt(pd)}</b> 元`:''}`:'<span class="okc">已達標</span>'}</p>`};
    const grpRank=[...salesPeople].filter(x=>x.group===p.group).sort((a,b)=>b.total-a.total).findIndex(x=>x.name===me)+1;
    out.push(`<div class="card"><h2>個人業績<small>${GN[p.group]}第 ${grpRank} 名（含菸）</small></h2>${blk('含菸總業績',s.total,s.totalTarget)}<div style="height:8px"></div>${blk('非菸業績',s.non,s.nonTarget)}</div>`);
  }
  // 每月促銷
  const items=metrics.filter(m=>m.pt>0).map(m=>{const a=val(me,m.col);return {...m,a,gap:Math.max(0,m.pt-a)}});
  const done=items.filter(i=>!i.gap).length;
  const left=items.filter(i=>i.gap).sort((x,y)=>(x.a/x.pt)-(y.a/y.pt));
  out.push(`<div class="card"><h2>每月促銷<small>達標 ${done}／${items.length} 項</small></h2>${left.length?left.map(i=>`<div class="row"><div class="l"><b>${esc(shortName(i.name))}</b><span class="sm">${fmt(i.a)}／${fmt(i.pt)} ${i.unit} · ${pct(i.a,i.pt)}</span><div class="mini" style="width:120px"><i style="width:${clamp(i.a/i.pt*100)}%"></i></div></div><span class="tag no">差 ${fmt(i.gap)} ${i.unit}</span></div>`).join(''):'<p class="empty okc">全部達標 🎉</p>'}${done?`<details><summary>已達標 ${done} 項</summary>${items.filter(i=>!i.gap).map(i=>`<div class="row"><div class="l"><b>${esc(shortName(i.name))}</b><span class="sm">${fmt(i.a)}／${fmt(i.pt)} ${i.unit}</span></div><span>${title(i.a,i.pt)} <span class="tag ok">${pct(i.a,i.pt)}</span></span></div>`).join('')}</details>`:''}</div>`);
  // 經營王
  const kp=KING_ON&&kingData.people.find(x=>x.name===me);
  if(kp){
    const ended=kingData.through>=kingData.end;
    out.push(`<div class="card"><h2>經營王挑戰賽<small>${md(kingData.start)}～${md(kingData.end)}${ended?' · 已結束':''}</small></h2>${kingData.products.map(pr=>{const a=(kp.values[pr.sku]||{}).qty||0,t=kp.targets?kp.targets[pr.sku]:0;return `<div class="row"><div class="l"><b>${esc(pr.name)}</b><span class="sm">${a}${t?`／${t}`:''} 單位${t?` · ${pct(a,t)}`:''}</span></div>${t?`<span class="tag ${a>=t?'ok':'no'}">${a>=t?'達標':'差 '+(t-a)}</span>`:'<span class="tag">免設目標</span>'}</div>`}).join('')}</div>`);
  }
  // 帝王
  const dp=DEWARS_ON&&dewarsData.people.find(x=>x.name===me);
  if(dp){
    const g=dewarsData.people.filter(x=>x.group===p.group).sort((a,b)=>b.amount-a.amount);
    out.push(`<div class="card"><h2>帝王活動<small>${GN[p.group]}第 ${g.findIndex(x=>x.name===me)+1}／${g.length} 名</small></h2><div class="big">NT$ ${fmt(dp.amount)}</div><p class="note">全倉庫帝王累計實售金額</p></div>`);
  }
  return out.join('');
}

/* ================= 每月促銷 ================= */
let promoKind=store.get('pk')||'wine',promoCol=Number(store.get('pc'))||0;
function viewPromo(){
  const kinds=[['wine','酒類'],['choc','巧克力']].filter(([k])=>metrics.some(m=>m.kind===k));
  if(!kinds.length)return '<div class="card"><p class="empty">本月沒有促銷項目資料</p></div>';
  if(!kinds.some(([k])=>k===promoKind))promoKind=kinds[0][0];
  const list=metrics.filter(m=>m.kind===promoKind);
  if(!list.some(m=>m.col===promoCol))promoCol=(list.find(m=>m.pt>0)||list[0]).col;
  const m=list.find(x=>x.col===promoCol),hasT=m.pt>0,ct=m.combinedTarget||0;
  const tot=data.people.reduce((s,p)=>s+(p.values[m.col]||0),0);
  const gap=Math.max(0,ct-tot);
  const rows=data.people.filter(p=>inGroup(p.group)).map(p=>({name:p.name,group:p.group,v:p.values[m.col]||0})).sort((a,b)=>b.v-a.v);
  const hit=hasT?rows.filter(r=>r.v>=m.pt).length:0;
  if(hasT)rows.forEach(r=>r.extra=title(r.v,m.pt));
  return `<div class="seg kind">${kinds.map(([k,l])=>`<button data-pk="${k}" data-k="${k}" aria-pressed="${promoKind===k}">${l}（${metrics.filter(x=>x.kind===k).length}）</button>`).join('')}</div>
  <select class="full" id="promoSel">${list.map(x=>`<option value="${x.col}" ${x.col===m.col?'selected':''}>${esc(x.name)}${x.pt?'':'（未設目標）'}</option>`).join('')}</select>
  <div class="card"><h2>${esc(shortName(m.name))}<small>${hasT?`每人目標 ${fmt(m.pt)} ${m.unit}`:'本月未設個人目標'}</small></h2>
  ${ct?`${kpis([{l:'兩組累計',v:fmt(tot)},{l:'達成率',v:pct(tot,ct),c:tot>=ct?'ok':''},{l:'月底預估',v:pct(proj(tot),ct),c:proj(tot)>=ct?'ok':'bad'}])}${bar(tot,ct,true)}<p class="note">兩組目標 ${fmt(ct)} ${m.unit}${gap?` · 尚差 ${fmt(gap)}${remain?`，剩 ${remain} 天每天需 ${fmt(perDay(gap))}`:''}`:' · <span class="okc">已達標</span>'}</p>`:kpis([{l:'兩組累計',v:fmt(tot)+' '+m.unit},{l:'有銷售人數',v:data.people.filter(p=>p.values[m.col]).length+' 人'},{l:'月底預估',v:fmt(proj(tot))}])}</div>
  <div class="card">${groupBtns()}<h2>個人排名<small>${hasT?`達標 ${hit}／${rows.length} 人`:`${rows.length} 人`}</small></h2>
  ${rankTable(rows,hasT?[{h:'實績',f:r=>`<b>${fmt(r.v)}</b>`},{h:'達成',f:r=>`<span class="${r.v>=m.pt?'okc':''}">${pct(r.v,m.pt)}</span><div class="mini ${r.v>=m.pt?'ok':''}"><i style="width:${clamp(r.v/m.pt*100)}%"></i></div>`}]:[{h:'實績',f:r=>`<b>${fmt(r.v)}</b> ${m.unit}`}])}</div>`;
}

/* ================= Push money ================= */
let pushIdx=store.get('pi')||'all';
function viewWhisky(){
  const W=window.WHISKY;if(!W)return '<div class="card"><p class="empty">沒有酒類獎勵資料</p></div>';
  return `<div class="card"><h2>高單價酒類獎勵<small>${W.month.slice(5)} 月・共 ${W.groups.reduce((n,g)=>n+g.items.length,0)} 品項</small></h2><p class="note">獎金類為現金獎勵；Macallan／Royal Salute 為贈酒。黃色＝原表紅字項目。</p></div>`+
  W.groups.map(g=>`<div class="card wk${g.red?' red':''}"><h2>${esc(g.brand)}</h2><div class="rule">${esc(g.rule)}</div>${g.note?`<p class="note">※ ${esc(g.note)}</p>`:''}${g.items.map(([c,n])=>`<div class="row"><div class="l"><b>${esc(n)}</b><span class="sm">${esc(c)}</span></div></div>`).join('')}</div>`).join('');
}
function viewPush(){
  const vouch=(it)=>Math.floor(it.qty/campaigns[it.activity].threshold);
  const mr0=me&&pushRows(me),mtv=mr0?mr0.reduce((s,r)=>s+r.v,0):0;
  const sub=v=>{if(!mr0)return '';if(v==='all')return `<small>我 ${mtv} 張</small>`;const r=mr0.find(x=>String(x.i)===v);return r?`<small class="${r.gap<=2?'okc':''}">${r.v} 張・差 ${r.gap}</small>`:''};
  const chips=`<div class="seg pchips">${[['all','全部'],...campaigns.map((c,i)=>[String(i),c.short])].map(([v,l])=>`<button data-pi="${v}" aria-pressed="${pushIdx===v}">${esc(l)}${sub(v)}</button>`).join('')}</div>`;
  if(pushIdx==='wk')pushIdx='all';
  let rows,head,cols;
  if(pushIdx==='all'){
    rows=people.map(p=>({name:p.name,group:byName[p.name]?byName[p.name].group:0,qty:p.items.reduce((s,i)=>s+i.qty,0),v:p.items.reduce((s,i)=>s+vouch(i),0)}));
    head=`<h2>全部活動<small>每活動分開累積</small></h2>`;
    cols=[{h:'PCS',f:r=>fmt(r.qty)},{h:'百元券',f:r=>`<b>${r.v}</b> 張`}];
  }else{
    const i=Number(pushIdx),c=campaigns[i];
    rows=people.map(p=>{const it=p.items[i];return {name:p.name,group:byName[p.name]?byName[p.name].group:0,qty:it.qty,v:vouch(it),gap:c.threshold-it.qty%c.threshold}});
    head=`<h2>${esc(c.name)}<small>每 ${c.threshold} PCS 得 1 張</small></h2>${thumbs(c)}${(()=>{if(!window.PROMO)return '';const cnt={};c.products.forEach(x=>{const p=promoOf(x.code);const k=p&&p.tier||'none';cnt[k]=(cnt[k]||0)+1});return `<div class="tsum">${['T0','T1','A2','T2','T3','FIX'].filter(t=>cnt[t]).map(t=>`<span class="pb ${TCLS[t]}">${esc(window.PROMO.TL[t])} ${cnt[t]} 項</span>`).join('')}${cnt.none?`<span class="pb">無折扣 ${cnt.none} 項</span>`:''}</div>`})()}<details><summary>納入品號（${c.products.length}）</summary>${c.products.map(x=>`<div class="sm">${x.code} ${esc(x.name)}${x.sold?'':'（尚無銷售）'}</div>`).join('')}</details>`;
    cols=[{h:'PCS',f:r=>fmt(r.qty)},{h:'券',f:r=>`<b>${r.v}</b>`},{h:'下一張',f:r=>`<span class="${r.gap<=2?'okc':''}">差 ${r.gap}</span>${dots(c.threshold-r.gap,c.threshold)}`}];
  }
  let mine='';


  const all=rows;rows=rows.filter(r=>inGroup(r.group)).sort((a,b)=>b.v-a.v||b.qty-a.qty);
  const tv=all.reduce((s,r)=>s+r.v,0),tq=all.reduce((s,r)=>s+r.qty,0);
  return `${chips}${mine}
  <div class="card">${head}${kpis([{l:'兩組 PCS',v:fmt(tq)},{l:'百元券合計',v:fmt(tv)+' 張'},{l:'折合',v:'NT$ '+fmt(tv*100)}])}<p class="note">活動期間 ${M}/1–${M}/${monthDays}；每達門檻得 7-ELEVEN 100 元禮券，無上限。網站為試算，實際依公司公告。</p></div>
  <div class="card">${groupBtns()}${rankTable(rows,cols)}</div>`;
}

/* ================= 個人業績 ================= */
let salesMode=store.get('sm')||'total';
function viewSales(){
  const k=salesMode,tk=k+'Target';
  const segM=`<div class="seg">${[['total','含菸總業績'],['non','非菸業績']].map(([v,l])=>`<button data-sm="${v}" aria-pressed="${k===v}">${l}</button>`).join('')}</div>`;
  let cal='';
  if(k==='non'){const opts=dayOptions();if(opts.length){const o=dayKey==='m'?null:opts.find(x=>x.k===dayKey)||null;if(!o)dayKey='m';cal=calCard(o,opts);if(o)return segM+cal+viewDay(o,opts)}}
  const tot=salesPeople.reduce((s,p)=>s+p[k],0),tgt=salesTargets[1][k]+salesTargets[2][k];
  const grp=[1,2].map(g=>{const a=salesPeople.filter(p=>p.group===g).reduce((s,p)=>s+p[k],0),t=salesTargets[g][k];return `<div class="row"><div class="l"><b>${GN[g]}（${STORE[g]}）</b><span class="sm">${fmt(a)}／${fmt(t)} · 預估 ${pct(proj(a),t)}</span>${bar(a,t,true)}</div><span class="tag ${a>=t?'ok':'no'}">${pct(a,t)}</span></div>`}).join('');
  const nonI=k==='non'&&SC;
  // 非菸模式：實績統一用理想計算的同一截止日（累計表＋日報），避免兩個數字日期不同
  const rows=salesPeople.filter(p=>inGroup(p.group)).map(p=>{const I=nonI?idealOf(p.name):null;const v=I?I.actual:p[k],upto=I?I.upto:D;return {name:p.name,group:p.group,v,t:p[tk],id:I?I.idealNow:null,est:I&&I.est,pj:v/upto*monthDays}}).sort((a,b)=>{if(!nonI)return b.v-a.v;const r=x=>x.id?x.v/x.id:-1;return r(b)-r(a)||b.v-a.v});
  const asOf=nonI?Math.max(...rows.map(r=>0),0):0;
  const ex=rows.find(r=>r.name===me);
  const legend=`<div class="det" style="margin:0 0 10px"><div><b>怎麼看</b></div>
   <div><span style="flex:none;font-weight:700">整月完成</span><span style="flex:1">整個月的目標，已經賣了幾成（小字：照現在的速度，月底大概到幾成，估計）</span></div>
   ${nonI?`<div><span style="flex:none;font-weight:700">今天該到</span><span style="flex:1">照你排到的站位，到今天應該賣到的錢，你賣到了沒（100% 以上＝超前，小字＝多賣／少賣幾元）</span></div>`:''}
   ${ex?`<div><span style="flex:none;font-weight:700">例：${esc(ALIAS[ex.name]||ex.name)}</span><span style="flex:1">已賣 ${fmt(ex.v)}，整月目標 ${fmt(ex.t)} → 整月完成 ${pct(ex.v,ex.t)}${nonI&&ex.id?`；站位算到今天該賣 ${fmt(ex.id)} → 今天該到 ${pct(ex.v,ex.id)}，${ex.v>=ex.id?'多賣':'少賣'} ${fmt(Math.abs(ex.v-ex.id))}`:''}</span></div>`:''}</div>`;
  return `${segM}${cal}
  <div class="card"><h2>兩組合計<small>目標 ${fmt(tgt)}</small></h2>${kpis([{l:'累計',v:fmt(tot)},{l:'達成率',v:pct(tot,tgt),c:tot>=tgt?'ok':''},{l:'月底預估',v:pct(proj(tot),tgt),c:proj(tot)>=tgt?'ok':'bad'}])}${bar(tot,tgt,true)}${grp}</div>
  <div class="card">${groupBtns()}${legend}${rankTable(rows,[
    {h:'已賣',f:r=>`<b>${fmt(r.v)}</b><span class="sm">目標 ${fmt(r.t)}</span>`},
    {h:'整月完成',f:r=>`<b class="${r.v>=r.t?'okc':''}">${pct(r.v,r.t)}</b><span class="sm ${r.pj>=r.t?'okc':'bad'}">月底估 ${pct(r.pj,r.t)}</span>`},
    ...(nonI?[{h:'今天該到',f:r=>!r.id?'<span class="sm">至今沒排站位</span>':`<b class="${r.v>=r.id?'okc':'bad'}">${pct(r.v,r.id)}</b><span class="sm">${r.v>=r.id?'多 ':'少 '}${fmt(Math.abs(r.v-r.id))}</span>`}]:[])])}
  ${nonI?'<p class="note">依「今天該到」排序。已賣＝累計表真實值，累計表之後的日子用日報「巧克力＋酒類」估算。</p>':''}</div>`;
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
  <div class="card">${groupBtns()}<h2>個人實售<small>達個人目標 ${hit} 人</small></h2>${rankTable(rows,[{h:'實售',f:r=>`<b>${r.v}</b>`},{h:'目標',f:r=>r.t==null?'免設':`<span class="${r.v>=r.t?'okc':''}">${r.t}</span>`}])}</div>`;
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
const TABS=[['me','我的'],['sales','業績'],['promo','每月促銷'],['bonus','獎金活動']];
const KING_ON=typeof kingData!=='undefined'&&kingData.end>=rep.from&&kingData.through<kingData.end;   // 活動已結束或非本月就隱藏
const DEWARS_ON=typeof dewarsData!=='undefined'&&dewarsData.through>=rep.from;
const TABS_ON=TABS;

/* ================= 每日非菸（任選已知日期，每個人當天 巧克力＋酒） ================= */
const ymd=d=>`${Y}-${String(M).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
function dayOptions(){
  const D0=window.DAILY||{},opts=[];
  for(let d=1;d<=monthDays;d++)if(D0[ymd(d)])opts.push({k:String(d),d,from:d,lab:`${M}/${d}`,kind:'daily'});
  // 沒日報的日子：用前後兩張累計表相減推算（含其他非菸品）
  const S=(window.SNAPS||[]).filter(s=>s.through.slice(0,7)===rep.through.slice(0,7)).map(s=>({...s,day:Number(s.through.slice(8))}));
  S.forEach((b,i)=>{const a=i?S[i-1]:{day:0,non:{}};const miss=[];for(let d=a.day+1;d<=b.day;d++)if(!D0[ymd(d)])miss.push(d);
    if(!miss.length||(miss.length>1&&miss.some((x,j)=>j&&x!==miss[j-1]+1)))return;if(!i&&miss[0]===1&&miss.length>1)return;
    opts.push({k:'s'+b.day,d:miss[miss.length-1],from:miss[0],lab:miss.length>1?`${M}/${miss[0]}–${miss[miss.length-1]}`:`${M}/${miss[0]}`,kind:'snap',a,b,range:[a.day+1,b.day]})});
  return opts.sort((x,y)=>x.d-y.d);
}
let dayKey=store.get('dk2')||'m',daySort=store.get('ds')||'non',dayWho=null;
function dayRows(o){
  const D0=window.DAILY||{};
  return roster.map(p=>{const I=idealOf(p.name),days=I?I.days:schedOf(p.name);let ch=null,lq=null,non=0,ideal=0;
    if(o.kind==='daily'){const r=(D0[ymd(o.d)]||{})[p.name];ch=r?r[1]:0;lq=r?r[2]:0;non=ch+lq}
    else{non=(o.b.non[p.name]||0)-(o.a.non[p.name]||0);for(let d=o.range[0];d<=o.range[1];d++){const r=(D0[ymd(d)]||{})[p.name];if(r&&D0[ymd(d)])non-=r[1]+r[2]}}
    const cs=[];for(let d=o.from;d<=o.d;d++){const x=days&&days[d-1];if(x){cs.push(x.code||'休');ideal+=x.ideal||0}}
    return {name:p.name,group:p.group,ch,lq,non,ideal,code:cs.join('／')||'—',rt:ideal>0?non/ideal:null}});
}
function calCard(o,opts){
  const first=(new Date(Date.UTC(Y,M-1,1)).getUTCDay()+6)%7,byDay={};
  opts.forEach(x=>{const rs=dayRows(x).filter(r=>inGroup(r.group));const t=rs.reduce((a,r)=>a+r.non,0),mm=me&&rs.find(r=>r.name===me);for(let d=x.from;d<=x.d;d++)byDay[d]={x,t,mm}});
  let cells=['一','二','三','四','五','六','日'].map((w,i)=>`<span class="wd ${i===5?'sat':i===6?'sun':''}">${w}</span>`).join('');for(let i=0;i<first;i++)cells+='<span></span>';
  for(let d=1;d<=monthDays;d++){const c=byDay[d];if(!c){cells+=`<button type="button" class="off fut" disabled><b>${d}</b></button>`;continue}
    const mc=c.mm&&c.mm.ideal?(c.mm.non>=c.mm.ideal?'ok':'bad'):'';
    cells+=`<button type="button" class="${mc}" data-dk="${c.x.k}" aria-pressed="${!!o&&c.x.k===o.k}"><b>${d}</b><i>${(c.t/1e4).toFixed(c.t>=1e6?0:1)}萬</i>${c.x.kind==='snap'?'<span class="est">推算</span>':''}</button>`}
  const chips=`<div class="card dcal"><h2>點日期看當天<small>${groupPref.v==='all'?'格內＝兩組':'格內＝'+GN[groupPref.v]}當天非菸合計</small></h2><button type="button" class="allm" data-dk="m" aria-pressed="${!o}">整月累計</button><div class="cal">${cells}</div><div class="lg">${me?'<span style="--c:#5fd49a">我達理想</span><span style="--c:#ff8a7a">我未達</span>':''}<span>灰色＝還沒有資料</span><span>17–18 等推算日會一起選</span></div></div>`;
  return chips;
}
function viewDay(o,opts){
  const all=dayRows(o),rows=all.filter(r=>inGroup(r.group));
  const srt={non:(a,b)=>b.non-a.non,rt:(a,b)=>(b.rt??-1)-(a.rt??-1),name:(a,b)=>a.name.localeCompare(b.name,'zh-Hant')}[daySort]||((a,b)=>b.non-a.non);rows.sort(srt);
  const work=rows.filter(r=>r.non>0),tot=rows.reduce((t,r)=>t+r.non,0);
  const mine=me&&all.find(r=>r.name===me);
  let hist='';
  if(dayWho){const hp=byName[dayWho];const hr=opts.map(x=>{const r=dayRows(x).find(y=>y.name===dayWho);return {x,r}});
    hist=`<div class="card hist"><h2>${esc(ALIAS[dayWho]||dayWho)} 每日非菸<small>${hp?GN[hp.group]:''}・點姓名可收起</small></h2><table><thead><tr><th>日期</th><th>符號</th><th class="r">非菸</th><th class="r">當天理想</th><th class="r">達成</th></tr></thead><tbody>${hr.map(({x,r})=>`<tr><td>${x.lab}${x.kind==='snap'?'<span class="sm">推算</span>':''}</td><td>${esc(r.code)}</td><td class="r"><b>${fmt(r.non)}</b></td><td class="r">${r.ideal?fmt(r.ideal):'—'}</td><td class="r ${r.rt==null?'':r.rt>=1?'okc':'bad'}">${r.rt==null?'—':(r.rt*100).toFixed(0)+'%'}</td></tr>`).join('')}</tbody></table>
    <p class="note">逐日加總 ${fmt(hr.reduce((t,{r})=>t+r.non,0))}・有業績 ${hr.filter(({r})=>r.non>0).length} 天（日報只算巧克力＋酒，會比累計表略低；以累計表為準）</p></div>`}
  return `
  <div class="card"><h2>${o.lab} 非菸當天合計<small>${o.kind==='daily'?'日報 巧克力＋酒':'累計表相減推算（含其他非菸品）'}</small></h2>
  ${kpis([{l:(groupPref.v==='all'?'兩組':GN[groupPref.v])+'合計',v:fmt(tot)},{l:`有業績 ${work.length} 人・平均`,v:work.length?fmt(tot/work.length):'—'},mine?{l:'我',v:fmt(mine.non),c:mine.rt==null?'':mine.rt>=1?'ok':'bad'}:{l:'最高',v:work.length?fmt(Math.max(...work.map(r=>r.non))):'—'}])}
  ${mine&&mine.ideal?`<p class="note">你當天 ${esc(mine.code)}・理想 ${fmt(mine.ideal)}・${mine.non>=mine.ideal?'<span class="okc">多 '+fmt(mine.non-mine.ideal)+'</span>':'<span class="bad">差 '+fmt(mine.ideal-mine.non)+'</span>'}</p>`:''}</div>
  ${hist}
  <div class="card">${groupBtns()}
  <div class="dtools"><input type="search" id="dq" placeholder="搜尋姓名…" aria-label="搜尋姓名"><div class="sub sm3">${[['non','非菸高→低'],['rt','達成率'],['name','姓名']].map(([v,l])=>`<button data-ds="${v}" aria-pressed="${daySort===v}">${l}</button>`).join('')}</div></div>
  <table class="dtab"><thead><tr><th class="rk">#</th><th>姓名</th><th>符號</th><th class="r">非菸</th><th class="r">理想・達成</th></tr></thead><tbody>${rows.map((r,i)=>`<tr data-dw="${esc(r.name)}" class="${r.name===me?'me':''} ${r.non?'':'zero'}"><td class="rk ${i<3&&daySort==='non'&&r.non?'top':''}">${i+1}</td><td><span class="nm">${esc(ALIAS[r.name]||r.name)}</span>${groupPref.v==='all'?`<span class="sm g${r.group}">${GN[r.group]}</span>`:''}</td><td class="sm">${esc(r.code)}</td><td class="r"><b>${fmt(r.non)}</b>${o.kind==='daily'?`<span class="sm" style="display:block">巧 ${fmt(r.ch)}・酒 ${fmt(r.lq)}</span>`:''}</td><td class="r">${r.ideal?`<span class="sm">${fmt(r.ideal)}</span><br><b class="${r.rt>=1?'okc':'bad'}">${(r.rt*100).toFixed(0)}%</b>`:'<span class="sm">休／L9</span>'}</td></tr>`).join('')}</tbody></table>
  <p class="note">點任一列看那個人每天的非菸。日報只含巧克力＋酒；沒有日報的日子用前後兩張累計表相減推算，會含其他非菸品，標「推算」。理想＝依當天班表符號分配的整月非菸目標。</p></div>`;
}

let salesSub=store.get('ssub')||'perf';if(salesSub==='day')salesSub='perf',bonusSub=store.get('bsub')||'push';
function subBar(key,cur,items){return `<div class="sub">${items.map(([v,l])=>`<button data-${key}="${v}" aria-pressed="${cur===v}">${l}</button>`).join('')}</div>`}
function viewSalesWrap(){return subBar('ssub',salesSub,[['perf','個人業績'],['sym','符號均值']])+(salesSub==='sym'?viewSym():viewSales())}
function viewBonus(){
  const items=[['push','Push money'],...(window.WHISKY?[['wk','酒類獎金']]:[]),...(DEWARS_ON?[['dewars','帝王']]:[]),...(KING_ON?[['king','經營王']]:[])];
  if(!items.some(([v])=>v===bonusSub))bonusSub='push';
  const body={push:viewPush,wk:viewWhisky,dewars:viewDewars,king:viewKing}[bonusSub]();
  return subBar('bsub',bonusSub,items)+body;
}
const VIEWS={me:viewMe,sales:viewSalesWrap,promo:viewPromo,bonus:viewBonus};
function render(){
  if(!VIEWS[tab]||!TABS_ON.some(([k])=>k===tab))tab='me';
  document.body.classList.toggle('choc',tab==='promo'&&promoKind==='choc');
  document.querySelector('.who').hidden=tab!=='me';
  $('#dock').style.setProperty('--n',TABS_ON.length);$('#dock').innerHTML=TABS_ON.map(([k,l])=>`<button data-tab="${k}" aria-current="${tab===k}">${svg(k)}${l}</button>`).join('');
  $('#view').innerHTML=VIEWS[tab]();
  const sel=$('#promoSel');if(sel)sel.onchange=()=>{promoCol=Number(sel.value);store.set('pc',promoCol);render()};
  const dq=$('#dq');if(dq)dq.oninput=()=>{const q=dq.value.trim();document.querySelectorAll('.dtab tbody tr').forEach(tr=>{tr.hidden=q&&!tr.dataset.dw.includes(q)&&!(ALIAS[tr.dataset.dw]||'').includes(q)})};
  const mine=document.querySelector('tr.me');if(mine&&tab!=='me'&&render.scroll){mine.scrollIntoView({block:'center'});render.scroll=false}
}
function lightbox(list,start){
  let lb=document.getElementById('lb');
  if(!lb){lb=document.createElement('div');lb.id='lb';lb.innerHTML='<div class="lbtop"><b></b><button class="lbx" aria-label="關閉">✕</button></div><div class="lbtrack"></div><button class="lbn lbp" aria-label="上一張">‹</button><button class="lbn lbq" aria-label="下一張">›</button><span>左右滑動切換・點空白處關閉</span>';document.body.appendChild(lb);
    const tr=lb.querySelector('.lbtrack');
    const cur=()=>Math.round(tr.scrollLeft/tr.clientWidth);
    const upd=()=>{lb.querySelector('.lbtop b').textContent=(cur()+1)+' / '+tr.children.length};
    tr.addEventListener('scroll',()=>{clearTimeout(tr._t);tr._t=setTimeout(upd,60)});
    const go=k=>{tr.scrollTo({left:(cur()+k)*tr.clientWidth,behavior:'smooth'})};
    lb.onclick=e=>{e.stopPropagation();if(e.target.closest('.lbp'))return go(-1);if(e.target.closest('.lbq'))return go(1);if(e.target.closest('.lbx')||!e.target.closest('img,p'))lb.hidden=true};
    document.addEventListener('keydown',e=>{if(lb.hidden)return;if(e.key==='ArrowLeft')go(-1);else if(e.key==='ArrowRight')go(1);else if(e.key==='Escape')lb.hidden=true});
    lb._upd=upd}
  const tr=lb.querySelector('.lbtrack');
  tr.innerHTML=list.map(([src,cap])=>`<div class="lbs">${src?`<img alt="" src="${esc(src)}">`:''}<p>${esc(cap||'')}${src?'':'（圖鑑尚無照片）'}</p></div>`).join('');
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
  if('big' in d){const all=[...b.parentNode.querySelectorAll('button[data-big]')];lightbox(all.map(x=>[x.dataset.big,x.dataset.cap]),all.indexOf(b));return}
  if('expand' in d){b.parentNode.querySelectorAll('.xh').forEach(x=>x.classList.remove('xh'));b.remove();return}
  if(d.go!=null&&'go' in d){tab='bonus';bonusSub='push';pushIdx=d.go;store.set('tab',tab);store.set('bsub',bonusSub);store.set('pi',d.go);render.scroll=true;render();return}
  if(d.cal){calSel=calSel===Number(d.cal)?null:Number(d.cal);render();return}
  if(d.tab){tab=d.tab;store.set('tab',tab);render.scroll=true;render();window.scrollTo(0,0);return}
  if(d.grp){groupPref.v=d.grp;store.set('grp',d.grp)}
  else if(d.pk){promoKind=d.pk;store.set('pk',d.pk)}
  else if(d.pi){pushIdx=d.pi;store.set('pi',d.pi)}
  else if(d.sm){salesMode=d.sm;store.set('sm',d.sm)}
  else if(d.dk){dayKey=d.dk;store.set('dk2',d.dk);dayWho=null}
  else if(d.ds){daySort=d.ds;store.set('ds',d.ds)}
  else if(d.ssub){salesSub=d.ssub;store.set('ssub',d.ssub)}
  else if(d.bsub){bonusSub=d.bsub;store.set('bsub',d.bsub)}
  else if(d.symm){symMetric=d.symm;store.set('symm',d.symm)}
  else if(d.ks){kingSku=d.ks;store.set('ks',d.ks)}
  else return;
  render();
});
const who=$('#who');
who.innerHTML='<option value="">— 選擇我的名字 —</option>'+[1,2].map(g=>`<optgroup label="${GN[g]}（${STORE[g]}）">${roster.filter(p=>p.group===g).map(p=>`<option ${p.name===me?'selected':''}>${esc(p.name)}</option>`).join('')}</optgroup>`).join('');
who.onchange=()=>{me=who.value;store.set('me',me);render()};

$('#title').textContent=`${M}月份個人達成戰報`;
document.title=`${M}月 · 夜一二組個人達成戰報`;
$('#meta').innerHTML=`<span class="chip">統計 <b>${md(rep.from)}–${md(rep.through)}</b></span><span class="chip">${remain?`月底剩 <b>${remain}</b> 天`:'<b>本月結算</b>'}</span>${window.SYNC?`<span class="chip">${SYNC.live?'🟢 即時讀原站':'🟡 備份資料'}</span>`:''}`;
$('#foot').innerHTML=`月底預估＝累計 ÷ ${D} 天 × ${monthDays} 天（日曆天推估，非班表天數）<br>資料來源：<a href="${window.SYNC?esc(SYNC.source):'#'}" target="_blank" rel="noopener">原始戰報站</a>（${esc(rep.sourceFile)}）`;
render();
})();
