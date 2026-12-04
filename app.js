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
const roster=data.people.map(p=>({id:p.id,name:p.name,group:p.group}));
const byName=Object.fromEntries(roster.map(p=>[p.name,p]));
let me=store.get('me');if(!byName[me])me='';
let tab=store.get('tab')||'me';
const groupPref={v:store.get('grp')||'all'};

/* ---------- 稱號 ---------- */
const TITLES=[[2,'傳說','t5'],[1.5,'菁英','t4'],[1,'破關','t3'],[.5,'冒險','t2'],[0,'見習','t1']];
const title=(a,t)=>{if(a<=0||!t)return '';const r=a/t;const x=TITLES.find(z=>r>=z[0]);return `<span class="badge ${x[2]}">${x[1]}</span>`};

/* ---------- 每月促銷分類 ---------- */
const WINE=new Set([4,5,6,7,11,12,13]),MONEY=new Set([15,16,17]);
const metrics=data.metrics.map(m=>({...m,kind:WINE.has(m.col)?'wine':'choc',unit:MONEY.has(m.col)?'元':WINE.has(m.col)?'瓶':'盒',pt:data.personalTargets[m.col]||0}));
const shortName=n=>n.split(' / ')[0].replace(/ 0\.7L| 1L/g,'')+(n.includes(' / ')?' 等':'');
const val=(name,col)=>(data.people.find(p=>p.name===name)||{values:{}}).values[col]||0;

/* ---------- 通用元件 ---------- */
function kpis(list){return `<div class="kpis">${list.map(k=>`<div class="kpi ${k.c||''}"><span>${k.l}</span><b>${k.v}</b></div>`).join('')}</div>`}
function bar(a,t,showFc){const w=clamp(a/t*100),f=clamp(proj(a)/t*100);return `<div class="bar ${a>=t?'ok':''}"><i style="width:${w}%"></i>${showFc&&f>w?`<span class="fc" style="left:${f}%" title="月底預估"></span>`:''}</div>`}
function groupBtns(){const g=groupPref.v;return `<div class="grp">${[['all','兩組'],['1','一組 2140'],['2','二組 2153']].map(([v,l])=>`<button data-grp="${v}" aria-pressed="${g===v}">${l}</button>`).join('')}</div>`}
function inGroup(gr){return groupPref.v==='all'||String(gr)===groupPref.v}
function rankTable(rows,cols){ // rows:[{name,group,v,...}] 已排序
  if(!rows.length)return '<p class="empty">沒有資料</p>';
  return `<table><thead><tr><th class="rk">#</th><th>姓名</th>${cols.map(c=>`<th class="r">${c.h}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr class="${r.name===me?'me':''}"><td class="rk ${i<3?'top':''}">${i+1}</td><td><span class="nm">${esc(r.name)}</span>${r.extra||''}${groupPref.v==='all'?`<span class="sm">${GN[r.group]}</span>`:''}</td>${cols.map(c=>`<td class="r">${c.f(r)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}


/* ---------- 巧克力圖鑑連結（wiki-map.js：品號前12碼 → 圖鑑） ---------- */
const WIKI_URL='https://xsos32-design.github.io/chocolatewiki/';
function thumbs(c,limit){
  const W=window.WIKI||{};const hits=(c.products||[]).map(x=>W[String(x.code).slice(0,12)]).filter(Boolean);
  if(!hits.length)return '';
  const one=(w,hide)=>`<button type="button" class="tb${hide?' xh':''}" data-big="${esc(w[4]||(w[3]?'thumb/'+w[0].slice(0,12)+'.webp':''))}" data-cap="${esc(w[1]+'　'+w[2])}" aria-label="${esc(w[2])}">${w[3]?`<img src="thumb/${w[0].slice(0,12)}.webp" alt="" loading="lazy">`:`<b>${esc(w[1])}</b>`}</button>`;
  const n=limit||hits.length,more=hits.length-n;
  return `<span class="th">${hits.map((w,i)=>one(w,i>=n)).join('')}${more>0?`<button type="button" class="more" data-expand>+${more}</button>`:''}</span>`;
}

/* ================= 我的戰報 ================= */
function viewMe(){
  if(!me)return `<div class="card"><p class="empty">先在上方選你的名字，<br>這頁會把五個戰報整理成你一個人的待辦。</p></div>`;
  const p=byName[me],out=[];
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
  // Push money
  const rp=people.find(x=>x.name===me);
  if(rp){
    const rows=rp.items.map(it=>{const c=campaigns[it.activity],v=Math.floor(it.qty/c.threshold);return {c,qty:it.qty,v,gap:c.threshold-it.qty%c.threshold}});
    const tv=rows.reduce((s,r)=>s+r.v,0);
    const near=[...rows].sort((a,b)=>a.gap-b.gap);
    out.push(`<div class="card"><h2>Push money<small>已得 ${tv} 張百元券（NT$ ${fmt(tv*100)}）</small></h2>${near.map(r=>`<div class="row"><div class="l"><b>${esc(r.c.name)}</b><span class="sm">${r.qty} PCS · 每 ${r.c.threshold} 得 1 張 · 已得 ${r.v} 張</span>${thumbs(r.c,4)}</div><span class="tag ${r.gap<=2?'ok':'no'}">再 ${r.gap} 得下一張</span></div>`).join('')}</div>`);
  }
  // 經營王
  const kp=kingData.people.find(x=>x.name===me);
  if(kp){
    const ended=kingData.through>=kingData.end;
    out.push(`<div class="card"><h2>經營王挑戰賽<small>${md(kingData.start)}～${md(kingData.end)}${ended?' · 已結束':''}</small></h2>${kingData.products.map(pr=>{const a=(kp.values[pr.sku]||{}).qty||0,t=kp.targets?kp.targets[pr.sku]:0;return `<div class="row"><div class="l"><b>${esc(pr.name)}</b><span class="sm">${a}${t?`／${t}`:''} 單位${t?` · ${pct(a,t)}`:''}</span></div>${t?`<span class="tag ${a>=t?'ok':'no'}">${a>=t?'達標':'差 '+(t-a)}</span>`:'<span class="tag">免設目標</span>'}</div>`}).join('')}</div>`);
  }
  // 帝王
  const dp=dewarsData.people.find(x=>x.name===me);
  if(dp){
    const g=dewarsData.people.filter(x=>x.group===p.group).sort((a,b)=>b.amount-a.amount);
    out.push(`<div class="card"><h2>帝王活動<small>${GN[p.group]}第 ${g.findIndex(x=>x.name===me)+1}／${g.length} 名</small></h2><div class="big">NT$ ${fmt(dp.amount)}</div><p class="note">全倉庫帝王累計實售金額</p></div>`);
  }
  return out.join('');
}

/* ================= 每月促銷 ================= */
let promoKind=store.get('pk')||'wine',promoCol=Number(store.get('pc'))||0;
function viewPromo(){
  const list=metrics.filter(m=>m.kind===promoKind&&m.pt>0);
  if(!list.some(m=>m.col===promoCol))promoCol=list[0].col;
  const m=list.find(x=>x.col===promoCol);
  const tot=data.people.reduce((s,p)=>s+(p.values[m.col]||0),0);
  const gap=Math.max(0,m.combinedTarget-tot);
  const rows=data.people.filter(p=>inGroup(p.group)).map(p=>({name:p.name,group:p.group,v:p.values[m.col]||0})).sort((a,b)=>b.v-a.v);
  const hit=rows.filter(r=>r.v>=m.pt).length;
  rows.forEach(r=>r.extra=title(r.v,m.pt));
  return `<div class="seg kind">${[['wine','🍷 酒類'],['choc','🍫 巧克力']].map(([k,l])=>`<button data-pk="${k}" data-k="${k}" aria-pressed="${promoKind===k}">${l}</button>`).join('')}</div>
  <select class="full" id="promoSel">${list.map(x=>`<option value="${x.col}" ${x.col===m.col?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
  <div class="card"><h2>${esc(shortName(m.name))}<small>每人目標 ${fmt(m.pt)} ${m.unit}</small></h2>
  ${kpis([{l:'兩組累計',v:fmt(tot)},{l:'達成率',v:pct(tot,m.combinedTarget),c:tot>=m.combinedTarget?'ok':''},{l:'月底預估',v:pct(proj(tot),m.combinedTarget),c:proj(tot)>=m.combinedTarget?'ok':'bad'}])}
  ${bar(tot,m.combinedTarget,true)}
  <p class="note">兩組目標 ${fmt(m.combinedTarget)} ${m.unit}${gap?` · 尚差 ${fmt(gap)}${remain?`，剩 ${remain} 天每天需 ${fmt(perDay(gap))}`:''}`:' · <span class="okc">已達標</span>'}</p></div>
  <div class="card">${groupBtns()}<h2>個人排名<small>達標 ${hit}／${rows.length} 人</small></h2>
  ${rankTable(rows,[{h:'實績',f:r=>`<b>${fmt(r.v)}</b>`},{h:'達成',f:r=>`<span class="${r.v>=m.pt?'okc':''}">${pct(r.v,m.pt)}</span><div class="mini ${r.v>=m.pt?'ok':''}"><i style="width:${clamp(r.v/m.pt*100)}%"></i></div>`}])}</div>`;
}

/* ================= Push money ================= */
let pushIdx=store.get('pi')||'all';
function viewPush(){
  const vouch=(it)=>Math.floor(it.qty/campaigns[it.activity].threshold);
  let rows,head,cols;
  if(pushIdx==='all'){
    rows=people.map(p=>({name:p.name,group:byName[p.name]?byName[p.name].group:0,qty:p.items.reduce((s,i)=>s+i.qty,0),v:p.items.reduce((s,i)=>s+vouch(i),0)}));
    head=`<h2>全部活動<small>每活動分開累積</small></h2>`;
    cols=[{h:'PCS',f:r=>fmt(r.qty)},{h:'百元券',f:r=>`<b>${r.v}</b> 張`}];
  }else{
    const i=Number(pushIdx),c=campaigns[i];
    rows=people.map(p=>{const it=p.items[i];return {name:p.name,group:byName[p.name]?byName[p.name].group:0,qty:it.qty,v:vouch(it),gap:c.threshold-it.qty%c.threshold}});
    head=`<h2>${esc(c.name)}<small>每 ${c.threshold} PCS 得 1 張</small></h2>${thumbs(c)}<details><summary>納入品號（${c.products.length}）</summary>${c.products.map(x=>`<div class="sm">${x.code} ${esc(x.name)}${x.sold?'':'（尚無銷售）'}</div>`).join('')}</details>`;
    cols=[{h:'PCS',f:r=>fmt(r.qty)},{h:'券',f:r=>`<b>${r.v}</b>`},{h:'下一張',f:r=>`差 ${r.gap}`}];
  }
  const all=rows;rows=rows.filter(r=>inGroup(r.group)).sort((a,b)=>b.v-a.v||b.qty-a.qty);
  const tv=all.reduce((s,r)=>s+r.v,0),tq=all.reduce((s,r)=>s+r.qty,0);
  return `<div class="seg">${[['all','全部'],...campaigns.map((c,i)=>[String(i),c.short])].map(([v,l])=>`<button data-pi="${v}" aria-pressed="${pushIdx===v}">${esc(l)}</button>`).join('')}</div>
  <div class="card">${head}${kpis([{l:'兩組 PCS',v:fmt(tq)},{l:'百元券合計',v:fmt(tv)+' 張'},{l:'折合',v:'NT$ '+fmt(tv*100)}])}<p class="note">活動期間 ${M}/1–${M}/${monthDays}；每達門檻得 7-ELEVEN 100 元禮券，無上限。網站為試算，實際依公司公告。</p></div>
  <div class="card">${groupBtns()}${rankTable(rows,cols)}</div>`;
}

/* ================= 個人業績 ================= */
let salesMode=store.get('sm')||'total';
function viewSales(){
  const k=salesMode,tk=k+'Target';
  const tot=salesPeople.reduce((s,p)=>s+p[k],0),tgt=salesTargets[1][k]+salesTargets[2][k];
  const grp=[1,2].map(g=>{const a=salesPeople.filter(p=>p.group===g).reduce((s,p)=>s+p[k],0),t=salesTargets[g][k];return `<div class="row"><div class="l"><b>${GN[g]}（${STORE[g]}）</b><span class="sm">${fmt(a)}／${fmt(t)} · 預估 ${pct(proj(a),t)}</span>${bar(a,t,true)}</div><span class="tag ${a>=t?'ok':'no'}">${pct(a,t)}</span></div>`}).join('');
  const rows=salesPeople.filter(p=>inGroup(p.group)).map(p=>({name:p.name,group:p.group,v:p[k],t:p[tk]})).sort((a,b)=>b.v-a.v);
  return `<div class="seg">${[['total','含菸總業績'],['non','非菸業績']].map(([v,l])=>`<button data-sm="${v}" aria-pressed="${k===v}">${l}</button>`).join('')}</div>
  <div class="card"><h2>兩組合計<small>目標 ${fmt(tgt)}</small></h2>${kpis([{l:'累計',v:fmt(tot)},{l:'達成率',v:pct(tot,tgt),c:tot>=tgt?'ok':''},{l:'月底預估',v:pct(proj(tot),tgt),c:proj(tot)>=tgt?'ok':'bad'}])}${bar(tot,tgt,true)}${grp}</div>
  <div class="card">${groupBtns()}${rankTable(rows,[{h:'業績',f:r=>`<b>${fmt(r.v)}</b><span class="sm">目標 ${fmt(r.t)}</span>`},{h:'達成／預估',f:r=>`<span class="${r.v>=r.t?'okc':''}">${pct(r.v,r.t)}</span><span class="sm ${proj(r.v)>=r.t?'okc':'bad'}">${pct(proj(r.v),r.t)}</span>`}])}</div>`;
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
const TABS=[['me','👤','我的'],['promo','🎯','每月促銷'],['push','🎟️','Push'],['sales','💰','業績'],['king','🏆','經營王'],['dewars','🥃','帝王']];
const VIEWS={me:viewMe,promo:viewPromo,push:viewPush,sales:viewSales,king:viewKing,dewars:viewDewars};
function render(){
  if(!VIEWS[tab])tab='me';
  document.body.classList.toggle('choc',tab==='promo'&&promoKind==='choc');
  $('#dock').innerHTML=TABS.map(([k,i,l])=>`<button data-tab="${k}" aria-current="${tab===k}"><i>${i}</i>${l}</button>`).join('');
  $('#view').innerHTML=VIEWS[tab]();
  const sel=$('#promoSel');if(sel)sel.onchange=()=>{promoCol=Number(sel.value);store.set('pc',promoCol);render()};
  const mine=document.querySelector('tr.me');if(mine&&tab!=='me'&&render.scroll){mine.scrollIntoView({block:'center'});render.scroll=false}
}
function lightbox(src,cap){
  if(!src)return;let lb=document.getElementById('lb');
  if(!lb){lb=document.createElement('div');lb.id='lb';lb.innerHTML='<img alt=""><p></p><span>點任意處關閉</span>';lb.onclick=()=>lb.hidden=true;document.body.appendChild(lb)}
  lb.querySelector('img').src=src;lb.querySelector('p').textContent=cap||'';lb.hidden=false;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('big' in d){lightbox(d.big,d.cap);return}
  if('expand' in d){b.parentNode.querySelectorAll('.xh').forEach(x=>x.classList.remove('xh'));b.remove();return}
  if(d.tab){tab=d.tab;store.set('tab',tab);render.scroll=true;render();window.scrollTo(0,0);return}
  if(d.grp){groupPref.v=d.grp;store.set('grp',d.grp)}
  else if(d.pk){promoKind=d.pk;store.set('pk',d.pk)}
  else if(d.pi){pushIdx=d.pi;store.set('pi',d.pi)}
  else if(d.sm){salesMode=d.sm;store.set('sm',d.sm)}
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
