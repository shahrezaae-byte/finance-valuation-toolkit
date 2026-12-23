'use strict';
const $ = id => document.getElementById(id);
const F = FinanceModel;
const cases = ['Bear','Base','Bull'];
const meta = {name:'Target company', units:'Currency and scale', period:'Valuation date / period', notes:'Source and analyst notes'};
const operating = {growth:'Revenue growth %',margin:'EBIT margin %',tax:'Tax rate %',da:'D&A / sales %',
  capex:'Capex / sales %',nwc:'Change in NWC / sales %',terminalGrowth:'Terminal growth %'};
const rates = {riskFree:'Risk-free rate %',beta:'Levered beta',premium:'Equity risk premium %',
  debtCost:'Cost of debt %',debtWeight:'Debt weight %',wacc:'Manual WACC %'};
const adjustments = {cash:'Cash',investments:'Other investments',debt:'Financial debt',preferred:'Preferred equity',
  minority:'Noncontrolling interests',leases:'Lease obligations',claims:'Other claims',shares:'Diluted shares'};
const balance = {cash:'Cash',receivables:'Receivables',inventory:'Inventory',otherCurrentAssets:'Other current assets',
  ppe:'Net PP&E',otherAssets:'Other non-current assets',payables:'Accounts payable',currentDebt:'Current debt',
  otherCurrentLiabilities:'Other current liabilities',longDebt:'Long-term debt',otherLiabilities:'Other liabilities',equity:'Book equity'};
const peerFields = {name:'Peer',cap:'Market cap',debt:'Debt',cash:'Cash',extra:'Other net claims',
  ebitda:'EBITDA',earnings:'Net income',why:'Selection rationale and sources',include:'Include'};
const methods = {median:'Median',min:'Minimum',max:'Maximum',custom:'Custom'};
const target = {ebitda:'Target EBITDA',netIncome:'Target net income',evPick:'EV/EBITDA selection',
  evMultiple:'Custom EV/EBITDA ×',pePick:'P/E selection',peMultiple:'Custom P/E ×'};
const common = {revenue:'Starting revenue',...adjustments};
const drivers = {...operating,...rates};
const example = {
  active:'Base', measure:'perShare', research:Research.defaults,
  meta:{name:'Example Industries',units:'USD millions',period:'Illustrative LTM',notes:'Fictional teaching example'},
  common:{revenue:1000,cash:100,investments:0,debt:300,preferred:0,minority:0,leases:0,claims:0,shares:100},
  cases:cases.map((name,i) => ({
    growth:[2,5,8][i],margin:[15,18,21][i],tax:25,da:3,capex:4,nwc:1,terminalGrowth:[2,2.5,3][i],
    riskFree:4,beta:[1.5,1.3,1.1][i],premium:5,debtCost:6,debtWeight:15,wacc:[11,10,9][i],manual:false
  })),
  peers:[
    ['Alder',1700,200,100,0,180,100,'Similar product mix'],
    ['Birch',2200,360,160,0,200,110,'Comparable margins and scale'],
    ['Cedar',1400,250,50,0,200,100,'Mature competitor with slower growth']
  ].map(([name,cap,debt,cash,extra,ebitda,earnings,why]) => ({name,cap,debt,cash,extra,ebitda,earnings,why,include:true})),
  target:{ebitda:200,netIncome:90,evPick:'median',evMultiple:10,pePick:'median',peMultiple:15},
  balance:{cash:100,receivables:150,inventory:100,otherCurrentAssets:50,ppe:500,otherAssets:100,payables:100,
    currentDebt:50,otherCurrentLiabilities:50,longDebt:250,otherLiabilities:50,equity:500}
};
function matches(value, schema) {
  if (typeof schema === 'number') return Number.isFinite(value) || value === null;
  if (typeof schema === 'string') return typeof value === 'string' && value.length <= 4000;
  if (typeof schema === 'boolean') return typeof value === 'boolean';
  if (Array.isArray(schema)) return Array.isArray(value) && value.length <= 50 && value.every(v=>matches(v,schema[0]));
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === Object.keys(schema).length &&
    Object.keys(schema).every(k => Object.hasOwn(value,k) && matches(value[k],schema[k]));
}
function valid(data) {
  if (data && typeof data==='object' && !Object.hasOwn(data,'research')) data.research=Filings.blankResearch(Research.defaults);
  return matches(data,example) && data.cases.length === 3 && cases.includes(data.active) && ['perShare','ev'].includes(data.measure) &&
    [data.target.evPick,data.target.pePick].every(k=>Object.hasOwn(methods,k));
}
let state = structuredClone(example);
let save = () => {};
let impacts = [];
const active = () => state.cases[cases.indexOf(state.active)];
const esc = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt = (x,n=2) => Number.isFinite(x) ? x.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n}) : '—';
const pct = x => fmt(x) + '%';
const multi = x => Number.isFinite(x) ? fmt(x)+'×' : 'N/M';
function table(head, rows, cls='') {
  const tr = (row, header) => '<tr>'+row.map((x,i) => {
    const tag = header || !i ? 'th' : 'td';
    return '<'+tag+'>'+x+'</'+tag+'>';
  }).join('')+'</tr>';
  return '<div class="scroll" tabindex="0"><table class="'+cls+'"><thead>'+tr(head,true)+
    '</thead><tbody>'+rows.map(row=>tr(row,false)).join('')+'</tbody></table></div>';
}
function cards(items) {
  return '<div class="stats">'+items.map(([label,v])=>'<div>'+label+'<b>'+v+'</b></div>').join('')+'</div>';
}
function field(container, obj, key, label, impact=false) {
  const wrap = document.createElement('label');
  wrap.textContent = label;
  const select = key.endsWith('Pick');
  const el = document.createElement(select ? 'select' : 'input');
  el.name = key;
  const text = typeof obj[key] === 'string';
  if (select) {
    for (const [v,title] of Object.entries(methods)) el.add(new Option(title,v));
  } else if (key === 'include') el.type = 'checkbox';
  else if (text) el.maxLength = 4000;
  else { el.type = 'number'; el.step = 'any'; }
  if (key === 'include') el.checked = obj[key];
  else el.value = obj[key] ?? '';
  el.oninput = () => {
    obj[key] = key === 'include' ? el.checked : text ? el.value : Number.isFinite(el.valueAsNumber) ? el.valueAsNumber : null;
    update();
  };
  wrap.append(el);
  if (impact) {
    const hint = document.createElement('span');
    impacts.push({key,hint,el});
    wrap.append(hint);
  }
  container.append(wrap);
  return el;
}
function fields(id, obj, labels, impact=false) {
  $(id).replaceChildren();
  for (const [k,title] of Object.entries(labels)) field($(id),obj,k,title,impact);
}
function mount() {
  impacts = [];
  Desk.mount();
  fields('metadata',state.meta,meta);
  fields('operating',state.common,{revenue:common.revenue},true);
  for (const [k,title] of Object.entries(operating)) field($('operating'),active(),k,title,true);
  fields('rates',active(),rates,true);
  $('manual').checked = active().manual;
  $('measure').value = state.measure;
  fields('adjustments',state.common,adjustments,true);
  fields('balance',state.balance,balance);
  fields('target',state.target,target);
  $('peerInputs').replaceChildren();
  state.peers.forEach((p,i)=>{
    const group = document.createElement('div');
    group.className = 'peer fields';
    for (const [k,title] of Object.entries(peerFields)) field(group,p,k,title);
    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.onclick = () => { state.peers.splice(i,1); mount(); save(); };
    group.append(remove);
    $('peerInputs').append(group);
  });
  $('add').disabled = state.peers.length >= 50;
  render();
}
function update() { render(); save(); }
function restore(model) { state = model; mount(); }
$('add').onclick = () => {
  state.peers.push({name:'',cap:null,debt:0,cash:0,extra:0,ebitda:null,earnings:null,why:'',include:true});
  mount(); save();
};
$('measure').onchange = () => { state.measure = $('measure').value; update(); };
$('manual').onchange = () => { active().manual = $('manual').checked; update(); };
$('reset').onclick = () => {
  if (confirm('Replace the entire model, including research and transaction inputs, with the example?')) { restore(structuredClone(example)); save(); }
};
function attempt(fn) {
  try { return fn(); } catch (e) { return {error:e.message}; }
}
function impactRows(a,r) {
  return impacts.map(({key,hint,el})=>{
    const unused = key === 'wacc' ? !a.manual : a.manual && Object.hasOwn(rates,key);
    el.disabled = unused;
    const step = key === 'beta' ? 0.1 : 1;
    const unit = key === 'beta' ? '0.1' : Object.hasOwn(common,key) ? '1' : '1 pp';
    const delta = unused || r.error ? NaN : attempt(()=>F.value({...a,[key]:a[key]+step})).perShare - r.perShare;
    hint.textContent = unused ? 'Inactive' : !Number.isFinite(delta) ? 'Impact unavailable' :
      '+'+unit+' → '+(delta>0?'+':'')+fmt(delta,4)+' / share';
    return [common[key] || drivers[key],fmt(a[key],4),hint.textContent];
  });
}

function plot(rows,key,label) {
  const scale = Math.max(...rows.map(row=>row[key]));
  return '<article><h3>'+label+'</h3>'+rows.map(p=>'<div class="bar"><span>Y'+p.year+
    '</span><div><i style="width:'+100*(p[key]/scale)+'%"></i></div><strong>'+fmt(p[key])+'</strong></div>').join('')+'</article>';
}
function heat(a,r) {
  const steps = [-2,-1,0,1,2];
  const cells = steps.map(w=>steps.map(g=>attempt(()=>F.forecast({...a,wacc:r.rate+w,terminalGrowth:a.terminalGrowth+g}))[state.measure]));
  const validCells = cells.flat().filter(Number.isFinite);
  const lo = Math.min(...validCells), hi = Math.max(...validCells);
  const rows = cells.map((row,i)=>[pct(r.rate+steps[i]),...row.map((x,j)=>{
    if (!Number.isFinite(x)) return '—';
    const shade = 96-26*(x-lo)/(hi-lo || 1);
    return '<div class="'+(i===2 && j===2?'focus':'')+'" style="background:hsl(163 43% '+shade+'%)">'+fmt(x)+'</div>';
  })]);
  return table(['WACC ↓ / growth →',...steps.map(g=>pct(a.terminalGrowth+g))],rows,'heat');
}
const metrics = {revenue:'Revenue',ebit:'EBIT',tax:'Cash tax',da:'D&A',capex:'Capex',nwc:'Change in NWC',fcf:'Free cash flow',discounted:'PV of free cash flow'};
function drawDCF(a,r) {
  const costs = attempt(()=>F.wacc(a));
  $('cost').innerHTML = costs.error ? '<p>Calculated WACC unavailable. '+esc(costs.error)+'</p>' :
    cards([['Cost of equity',pct(costs.equityCost)],['Debt after tax',pct(costs.afterTax)],
      ['Equity contribution',fmt(costs.equityPart,3)+' pp'],['Debt contribution',fmt(costs.debtPart,3)+' pp'],['Calculated WACC',pct(costs.rate)]]);
  $('download').disabled = !!r.error;
  if (r.error) {
    for (const id of ['charts','rows','walk','sensitivity']) $(id).replaceChildren();
    $('overview').innerHTML = '<p class="warn">'+esc(r.error)+'</p>';
    return;
  }
  $('overview').innerHTML = cards([['Value per share',fmt(r.perShare)],['Enterprise value',fmt(r.ev)],
    ['Common equity',fmt(r.equity)],['WACC used',pct(r.rate)],['Terminal share of EV',pct(100*r.pvTerminal/r.ev)]]);
  $('charts').innerHTML = plot(r.rows,'revenue','Revenue')+plot(r.rows,'fcf','Unlevered free cash flow');
  $('rows').innerHTML = table(['Forecast',...r.rows.map(p=>'Year '+p.year)],
    Object.entries(metrics).map(([k,title])=>[title,...r.rows.map(p=>fmt(p[k]))]));
  $('sensitivity').innerHTML = heat(a,r);
  $('walk').innerHTML = table(['Bridge', 'Value'],[
    ['PV of forecast',fmt(r.pv)],['PV of terminal',fmt(r.pvTerminal)],['Enterprise value',fmt(r.ev)],
    ...Object.keys(adjustments).filter(k=>k!=='shares').map(k=>[adjustments[k],fmt((['cash','investments'].includes(k)?1:-1)*a[k])]),
    ['Common equity',fmt(r.equity)],['Diluted shares',fmt(a.shares)],['Value per share',fmt(r.perShare)]]);
}
function peerAnalysis() {
  const t = state.target;
  const peers = state.peers.map(F.peer);
  const included = peers.filter((p,i)=>state.peers[i].include && !p.invalid);
  const stats = [F.stats(included.map(p=>p.multiple)), F.stats(included.map(p=>p.pe))];
  const rows = peers.map((p,i)=>{
    const src = state.peers[i];
    const status = !src.include ? 'Excluded' : p.invalid ? 'Incomplete' : !src.why.trim() ? 'Missing rationale' : 'Included';
    return [esc(src.name)||'Unnamed',fmt(p.ev),multi(p.multiple),multi(p.pe),status];
  });
  $('peerTable').innerHTML = table(['Peer','Enterprise value','EV / EBITDA','P / E','Status'],rows) +
    table(['Multiple','Valid peers','Low','Median','High'],stats.map((s,i)=>
      [i?'P / E':'EV / EBITDA',s.n,multi(s.min),multi(s.median),multi(s.max)]))+
    '<p>N/M means the multiple is unavailable or nonpositive. Only positive multiples from included, complete rows enter the range. Exclusions are manual.</p>';
  const selections = stats.map((s,i)=>{
    const key = i ? 'pe' : 'ev';
    const choice = t[key+'Pick'];
    const custom = choice === 'custom';
    $('target').querySelector('[name="'+key+'Multiple"]').disabled = !custom;
    const picked = custom ? t[key+'Multiple'] : s[choice];
    const base = i ? t.netIncome : t.ebitda;
    const value = base * picked;
    const shares = state.common.shares;
    let calculated;
    if (base > 0 && picked > 0 && shares > 0 && Number.isFinite(value)) {
      calculated = i ? {equity:value,perShare:value/shares} : attempt(()=>F.bridge(value,state.common));
    }
    return [i?'P / E':'EV / EBITDA',methods[choice],multi(picked),
      !i && calculated ? fmt(value) : '—',fmt(calculated?.equity),fmt(calculated?.perShare)];
  });
  $('relative').innerHTML = table(['Method','Selection','Multiple','Enterprise','Equity','Per share'],selections);
  return [
    [stats.every(s=>s.n>=3),'Peer coverage',stats.map(s=>s.n).join(' / ')+' usable EV/EBITDA and P/E observations. Aim for at least three each.'],
    [state.peers.every((p,i)=>!p.include || (!peers[i].invalid && p.why.trim())),'Peer selection','Check included names, financial inputs and selection reasons.'],
    [selections.every(s=>s[5]!=='—'),'Target valuation','Requires positive earnings, multiples, shares and a valid EV bridge.']
  ];
}

function render() {
  const a = {...state.common,...active()};
  const results = state.cases.map(c=>attempt(()=>F.value({...state.common,...c})));
  const r = results[cases.indexOf(state.active)];
  $('choices').replaceChildren();
  cases.forEach((name,i)=>{
    const b = document.createElement('button');
    b.setAttribute('aria-pressed',name === state.active);
    b.innerHTML = name+'<strong>'+ (results[i].error ? 'Review inputs' : fmt(results[i].perShare)+' / share')+'</strong>';
    b.onclick = () => { state.active=name; mount(); save(); };
    $('choices').append(b);
  });
  drawDCF(a,r);
  Desk.render(a,r,results);
  const effects = impactRows(a,r);
  const peerChecks = peerAnalysis();
  const bs = attempt(()=>F.balance(state.balance));
  $('totals').innerHTML = bs.error ? '<p>Complete the standalone balance sheet.</p>' :
    cards([['Assets',fmt(bs.assets)],['Liabilities',fmt(bs.liabilities)],['Equity',fmt(bs.equity)],['Difference',fmt(bs.difference)]]);
  const checks = results.map((res,i)=>[!res.error,cases[i]+' DCF',res.error ||
    'WACC '+pct(res.rate)+' exceeds growth '+pct(state.cases[i].terminalGrowth)+'. Terminal cash flow is positive.']);
  if (!r.error) {
    const evCheck = r.equity + a.debt + a.preferred + a.minority + a.leases + a.claims - a.cash - a.investments;
    checks.push([Math.abs(evCheck-r.ev)<0.005 && Math.abs(r.perShare*a.shares-r.equity)<0.005,
      'Equity bridge','Equity plus net claims reconciles to EV. Tolerance < 0.005 units.']);
    checks.push([r.pvTerminal/r.ev<=0.8,'Terminal exposure',pct(100*r.pvTerminal/r.ev)+' of EV. Above 80% triggers a review.']);
  }
  checks.push([results.every(x=>!x.error) && results[0].perShare<=results[1].perShare && results[1].perShare<=results[2].perShare,
    'Case order','Expected order is bear ≤ base ≤ bull.'], ...peerChecks,
    [bs.balanced,'Standalone balance',bs.error || 'Assets less liabilities and equity = '+fmt(bs.difference,4)+'. Tolerance < 0.005 units.']);
  $('review').innerHTML = checks.map(([ok,name,note])=>'<div class="'+(ok?'pass':'warn')+'"><strong>'+
    (ok?'Pass · ':'Review · ')+name+'</strong> '+esc(note)+'</div>').join('');
  $('report').disabled = !!r.error;
  $('report').onclick = () => exportReport(results,effects);
  $('download').onclick = () => {
    const keys = ['year',...Object.keys(metrics)];
    const lines = [keys.join(','),...r.rows.map(row=>keys.map(k=>row[k]).join(','))];
    LocalModel.download('forecast-'+state.active+'.csv','text/csv',lines.join('\r\n'));
  };
}

// Export only preformatted tables and escaped user text. No scripts or external assets.
function exportReport(results,effects) {
  const data = state.meta;
  const snapshot = id => $(id).innerHTML;
  const selected = state.active;
  const report = [
    '<!doctype html><html lang="en"><meta charset="utf-8"><title>Valuation summary</title>',
    '<style>body{font:14px/1.5 system-ui;color:#163938;max-width:1040px;margin:4% auto;padding:1em;overflow-wrap:anywhere}'+
    'h2{margin-top:2em;border-bottom:2px solid #115a52}h2,h3{break-after:avoid}table{border-collapse:collapse;width:100%;font-size:12px;margin:12px 0}'+
    'th,td{padding:6px;text-align:right;border-bottom:1px solid #cdd}th:first-child,td:first-child{text-align:left}th,.pass strong{color:#075949}'+
    '.warn{color:#a44029}.bar{display:grid;grid-template-columns:34px 1fr 100px;align-items:center;gap:10px}.bar i{display:block;height:10px;background:#258274}'+
    'article,.stats,tr{break-inside:avoid}.bar:has(strong){grid-template-columns:150px 1fr 100px}.below i{background:#a15931}.cross i{background:#54768e}.stats{display:flex;flex-wrap:wrap;gap:18px}.stats b{display:block;font-size:18px}.focus{outline:2px solid #153}'+
    'body{print-color-adjust:exact;-webkit-print-color-adjust:exact}@page{size:A4 landscape;margin:12mm}@media print{body{margin:0;padding:0}}</style><body>',
    '<h1>'+esc(data.name)+' · '+selected+' case</h1><p>'+esc(data.period)+' · '+esc(data.units)+'</p><p>'+esc(data.notes)+'</p>',
    snapshot('overview'),'<h2>Scenario comparison</h2>',
    table(['Case','WACC','Enterprise','Equity','Per share'],results.map((r,i)=>[cases[i],pct(r.rate),fmt(r.ev),fmt(r.equity),fmt(r.perShare)])),
    '<h2>Model checks</h2>',snapshot('review'),'<h2>Operating forecast</h2>',snapshot('charts'),snapshot('rows'),
    '<h2>Cost of capital and equity bridge</h2>',snapshot('cost'),snapshot('walk'),
    '<h3>'+(state.measure==='ev'?'Enterprise value':'Value per share')+' · WACC and terminal growth</h3>',snapshot('sensitivity'),
    '<h2>Assumptions across cases</h2>',table(['Input',...cases],[
      ['WACC method',...state.cases.map(c=>c.manual?'Manual':'Calculated')],
      ...Object.entries(drivers).map(([k,label])=>[label,...state.cases.map(c=>fmt(c[k],4))])]),
    '<h3>Selected inputs and one-at-a-time impacts</h3><p>pp = percentage point. Amounts use the stated units. Beta moves by 0.1.</p>',
    table(['Assumption','Input','Change per share'],effects),
    '<h2>Peer analysis</h2>',snapshot('peerTable'),snapshot('relative'),
    table(['Target EBITDA','Target income'],[[fmt(state.target.ebitda),fmt(state.target.netIncome)]]),
    table(['Peer','Cap','Debt','Cash','Net claims','EBITDA','Earnings'],state.peers.map(p=>
      [esc(p.name),...['cap','debt','cash','extra','ebitda','earnings'].map(k=>fmt(p[k]))])),
    ...state.peers.map(p=>'<p><b>'+esc(p.name)+'</b> · '+esc(p.why)+'</p>'),
    Desk.report(),
    '<h2>Standalone balance sheet</h2>',snapshot('totals'),table(['Item','Amount'],Object.entries(balance).map(([k,label])=>[label,fmt(state.balance[k])])),
    '<p>Year-end discounting · Perpetual growth terminal value · Positive EBIT taxed only · No automatic peer exclusions for outliers</p></body></html>'
  ].join('');
  LocalModel.download('valuation-'+selected+'.html','text/html;charset=utf-8',report);
}
Desk.init();
mount();
save = LocalModel.attach('valuation',()=>state,restore,valid);

// A quote is a user-approved point-in-time input. Model prices never follow the feed automatically.
addEventListener('DOMContentLoaded',()=>{
  const {icon,logo,price,modal,dialog,equity,search,longName,toast}=Terminal;
  const picker=$('pickQuote');
  picker.innerHTML=icon('chart-candlestick',15)+' Import market price';
  picker.onclick=()=>search({title:'Import equity price',all:false,filter:equity,action:reviewQuote});
  const link=new URL(location.href);
  const symbol=link.searchParams.get('quote');
  if(equity(symbol)){
    link.searchParams.delete('quote');
    try{history.replaceState(null,'',link);}catch{}
    reviewQuote(symbol);
  }
  async function reviewQuote(s){
    const snapshot=window.marketsSnapshot[s];
    let quote=snapshot;
    modal('Import market price','<div class="md-form"><div class="md-note" id="quoteWaiting">Checking '+s+' daily price…</div></div>');
    const waiting=$('quoteWaiting');
    if(location.protocol!=='file:'){
      try{
        const res=await fetch('/api/market/'+s,{signal:AbortSignal.timeout(8000)});
        const result=await res.json();
        if(result.asOf>=snapshot.asOf&&result.bars?.at(-1)?.[4]>0)quote=result;
      }catch{/* The review dialog identifies any fallback to saved quotes. */}
    }
    if(!dialog.open||!waiting.isConnected)return;
    const last=quote.bars.at(-1)[4];
    const stamp=new Date(quote.asOf).toUTCString();
    const note=s+' share price USD '+price(s,last)+' · '+quote.source+' · '+stamp;
    modal('Review market price',`<form class="md-form" id="confirmQuote">
      <div class="import-price">${logo(s)} ${s} <b>${price(s,last)} USD</b></div>
      <div class="md-note">${esc(longName(s))} · ${esc(quote.source)} · ${quote.fallback===false?'Daily quote':'Saved snapshot'}<br>${stamp} · May be delayed or incomplete</div>
      <div>Current model · ${esc(state.meta.name)}<div class="md-note">${esc(state.meta.units)} · ${esc(state.meta.period)}<br>Existing price per share · ${fmt(state.research.market.price)}</div></div>
      <div class="md-note">Applying this quote updates the share price and adds a dated source note. Company financials and forecasts stay unchanged.</div>
      <label class="import-confirm"><input type="checkbox" required>I checked the issuer, currency and per-share units for this model.</label>
      <button class="md-main" disabled>Apply ${s} price</button></form>`);
    const form=$('confirmQuote');
    form.onchange=()=>form.querySelector('button').disabled=!form.querySelector('input').checked;
    form.onsubmit=e=>{
      e.preventDefault();
      const notes=[state.meta.notes,note].filter(Boolean).join(' | ');
      if(notes.length>4000){dialog.close();toast('Shorten the model’s source notes to include the new price. No changes made.');return;}
      state.research.market.price=last;state.meta.notes=notes;
      mount();save('Imported '+s+' at '+price(s,last)+' USD · '+stamp);dialog.close();
      toast('Price and source note added to this model.');
    };
  }
});
