'use strict';
window.MarketDesk=(()=>{
  const {id,esc,icon,read,save,toast,modal,popup,search,names,longName,exchange,equity,valid,logo,sectors,num,digits,price,signed,pct,dir,date}=Terminal;
  const data=window.marketsSnapshot;
  const benchmarks=['SPX','NDX','DJI','US10Y','GOLD','BTCUSD'];
  const defaults=['AAPL','NVDA','MSFT','AMZN','GOOGL','TSLA','AVGO','JPM'];
  const watchlists=read('lists',[{name:'Watchlist',items:defaults},{name:'Cross-asset',items:['SPX','VIX','US10Y','GOLD','WTI','EURUSD','BTCUSD']},{name:'Financials',items:['JPM','V','MA','BRK-B','XLF']}]);
  const chart=createChart(data);
  const fromLink=new URL(location.href).searchParams.get('symbol');
  let selected=valid(fromLink)?fromLink:'AAPL';
  let current=Math.min(read('currentList',0),watchlists.length-1);
  const list=()=>watchlists[current];
  let sectorRange='1D',order=null,asc=false;
  for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon,el.closest('h2')?18:15);
  function quote(s){
    const bars=data[s].bars,latest=bars.at(-1),last=latest[4],prior=bars.at(-2)[4];
    return {refreshed:data[s].fallback===false,day:latest[0],last,change:last-prior,pct:(last/prior-1)*100};
  }
  function spark(s,wide=true){
    const series=data[s].bars.slice(wide?-46:-32).map(q=>q[4]);
    const hi=Math.max(...series),lo=Math.min(...series),range=hi-lo||1;
    const values=series.map((v,i)=>(i===0?'M':'L')+(i*100/(series.length-1)).toFixed(2)+' '+(3+(hi-v)/range*34).toFixed(2)).join('');
    const fill='gradient'+s;
    return `<svg aria-hidden="true" viewBox="0 0 100 44" preserveAspectRatio="none" class="spark ${dir(quote(s).pct)}">
      ${wide?`<defs><linearGradient id="${fill}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
        <path d="${values}V44H0Z" fill="url(#${fill})"/>`:''}
      <path d="${values}" fill="none" stroke="currentColor" stroke-width="${wide?1.6:1.45}" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }
  function marketCard(s){
    const q=quote(s);
    return `<button class="surface benchmark" data-symbol="${s}" title="${esc(longName(s))} · ${date(q.day)} · 46 daily closes">
      <span class="benchmark-name">${logo(s,22)}${esc(names[s])}</span>
      <strong>${price(s,q.last)}</strong>
      <span class="change ${dir(q.change)}">${icon(q.change>=0?'arrow-up-right':'arrow-down-right',15)}${s==='US10Y'?signed(q.change*100,1)+' bp':pct(q.pct)}</span>
      ${spark(s)}
    </button>`;
  }
  function title(){
    const s=selected,q=quote(s),src=data[s],unit=s==='US10Y'?'yield':['SPX','NDX','DJI','VIX'].includes(s)?'pts':'USD';
    const label=longName(s);
    id('stockTitle').innerHTML=`<div class="asset-id"><button id="changeSymbol" title="Change instrument">${logo(s,31)}<strong>${esc(label)}</strong>${icon('chevron-down',17)}</button>
      <span class="symbol-label">${s}</span><span class="exchange">${exchange(s)}</span></div>
      <div class="asset-quote"><b>${price(s,q.last)}</b><span class="denom">${unit}</span>
      <span class="${dir(q.change)}">${s==='US10Y'?signed(q.change*100,1)+' bp':signed(q.change,digits(s))+' ('+pct(q.pct)+')'}</span>
      <button id="quoteTime" title="Source and quote time">${date(q.day)}${src.fallback===false?'':' · Snapshot'}</button></div>`;
    id('changeSymbol').onclick=()=>search({title:'Select instrument',all:false});
    id('quoteTime').onclick=sources;
  }
  function select(s,bring=true){
    if(!valid(s))return;
    selected=s;
    const url=new URL(location.href);
    url.searchParams.set('symbol',s);
    try{history.replaceState(null,'',url);}catch{}
    title();watch();chart.setSymbol(s);refresh(s);
    if(bring&&!id('chartPanel').classList.contains('expanded')&&
      (id('chartPanel').getBoundingClientRect().top<0||innerWidth<850))
      id('chartPanel').scrollIntoView({block:'start',behavior:'smooth'});
  }
  for(const key of ['tickerStrip','watchRows','heatGrid'])id(key).onclick=e=>{
    const b=e.target.closest('[data-symbol]');
    if(b)select(b.dataset.symbol);
  };
  function persist(){
    save('lists',watchlists);save('currentList',current);watch();
  }
  function watch(){
    id('watchChoice').innerHTML=esc(list().name)+icon('chevron-down',16);
    id('watchLabels').innerHTML=[['symbol','Symbol'],['last','Last'],['pct','Chg %']].map(([key,label])=>
      `<button data-order="${key}">${label}${order===key?icon(asc?'arrow-up':'arrow-down',12):''}</button>`).join('')+'<span>Trend</span>';
    const stocks=list().items.filter(valid);
    if(order)stocks.sort((a,b)=>(asc?1:-1)*(order==='symbol'?a.localeCompare(b):quote(a)[order]-quote(b)[order]));
    id('watchRows').innerHTML=stocks.length?stocks.map(s=>{
      const q=quote(s);
      return `<button class="watch-line watch-stock" data-symbol="${s}" aria-pressed="${s===selected}" title="${esc(longName(s))} · ${date(q.day)} · 32 daily closes">
        <span class="watch-symbol">${logo(s,28)}<span><strong>${s}</strong><small>${esc(names[s])}</small></span></span><span>${price(s,q.last)}</span>
        <span class="${dir(q.change)}">${pct(q.pct)}</span>${spark(s,false)}</button>`;
    }).join(''):'<div class="blank">Use + to add symbols to this watchlist.</div>';
  }
  id('watchLabels').onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const next=b.dataset.order;
    if(order===next&&asc===(next!=='symbol'))order=null;
    else {asc=order===next?!asc:next==='symbol';order=next;}
    watch();
  };
  function editList(create=false){
    const items=create?[]:[...list().items];
    const render=()=>{
      id('editSymbols').innerHTML=items.map((s,i)=>`<div class="md-rule">${logo(s,24)}<b>${s}</b><span>${esc(names[s])}</span>
       <button type="button" class="md-icon" data-move="-1" data-i="${i}" aria-label="Move up" ${!i?'disabled':''}>${icon('arrow-up',15)}</button>
       <button type="button" class="md-icon" data-move="1" data-i="${i}" aria-label="Move down" ${i===items.length-1?'disabled':''}>${icon('arrow-down',15)}</button>
       <button type="button" class="md-icon" data-move="0" data-i="${i}" aria-label="Remove ${s}">${icon('x',16)}</button></div>`).join('');
    };
    modal(create?'Create watchlist':'Edit watchlist',`<form class="md-form" id="editWatch">
      <label>Watchlist name<input required maxlength="24" name="label" value="${create?'':esc(list().name)}"></label>
      <div id="editSymbols"></div>
      <button class="md-main">${create?'Create watchlist':'Save changes'}</button>
      ${!create&&watchlists.length>1?'<button id="deleteWatch" type="button" class="loss">Delete watchlist</button>':''}</form>`);
    render();
    id('editSymbols').onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      const i=+b.dataset.i,move=+b.dataset.move;
      if(move===0)items.splice(i,1);else [items[i],items[i+move]]=[items[i+move],items[i]];
      render();
    };
    id('editWatch').onsubmit=e=>{
      e.preventDefault();
      const name=new FormData(e.target).get('label').trim();
      if(!name||watchlists.some((l,i)=>(create||i!==current)&&l.name.toLowerCase()===name.toLowerCase())){
        const input=e.target.elements.label;input.setCustomValidity('Enter a unique watchlist name');input.reportValidity();input.oninput=()=>input.setCustomValidity('');return;
      }
      if(create)current=watchlists.length;
      watchlists[current]={name,items};order=null;persist();Terminal.dialog.close();
      if(create)id('watchAdd').click();
    };
    if(id('deleteWatch'))id('deleteWatch').onclick=()=>{
      if(confirm('Delete this watchlist from this browser?')){
        watchlists.splice(current,1);current=0;persist();Terminal.dialog.close();
      }
    };
  }
  id('watchChoice').onclick=e=>popup(e.currentTarget,watchlists.map((l,i)=>`<button data-value="${i}">${esc(l.name)}${current===i?icon('check',14):''}</button>`).join('')+
    '<hr><button data-value="add">'+icon('plus',15)+'New watchlist</button>',value=>{
    if(value==='add')editList(true);
    else {current=+value;order=null;id('watchRows').scrollTop=0;persist();}
  },'left');
  id('watchAdd').innerHTML=icon('plus',20);
  id('watchAdd').onclick=()=>search({title:'Add to '+list().name,all:false,filter:s=>!list().items.includes(s),action:s=>{
    list().items.unshift(s);order=null;id('watchRows').scrollTop=0;persist();refresh(s);toast(s+' added to '+list().name);
  }});
  id('watchMore').innerHTML=icon('ellipsis',20);
  id('watchMore').onclick=e=>popup(e.currentTarget,'<button data-value="edit">'+icon('list',17)+'Edit watchlist</button><button data-value="add">'+icon('plus',17)+'New watchlist</button><button data-value="csv">'+icon('download',17)+'Export CSV</button>',key=>{
    if(key==='csv'){
      const csv=['Symbol,Session,Last,Change,ChangePercent',...list().items.map(s=>{
        const q=quote(s);return [s,q.day,q.last,q.change.toFixed(digits(s)),q.pct.toFixed(3)].join(',');
      })].join('\r\n');
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='watchlist.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }else editList(key==='add');
  });
  function heat(){
    const offset={'1D':1,'1W':5,'1M':21,'3M':63}[sectorRange];
    id('sectorPeriod').innerHTML=sectorRange+icon('chevron-down',14);
    const tiles=['XLK','XLF','XLV','XLY','XLC','XLI','XLP','XLE','XLU','XLB','XLRE'];
    id('heatGrid').innerHTML=tiles.map(s=>{
      const bars=data[s].bars;
      const r=100*(bars.at(-1)[4]/bars.at(-1-offset)[4]-1);
      const strength=Math.min(Math.abs(r)/(Math.sqrt(offset)*.85),1);
      const color=r<0?`hsl(350 52% ${23+strength*24}%)`:`hsl(163 68% ${17+strength*17}%)`;
      return `<button data-symbol="${s}" style="background:${color}" title="${sectors[s]} · ${s} · ${offset} session return through ${date(bars.at(-1)[0])}">
        <span>${({XLC:'Comm.',XLY:'Cons. disc.',XLRE:'Real est.'})[s]||sectors[s]}</span><b>${pct(r)}</b></button>`;
    }).join('');
  }
  id('sectorPeriod').onclick=e=>popup(e.currentTarget,['1D','1W','1M','3M'].map(p=>`<button data-value="${p}">${p} · ${({'1D':1,'1W':5,'1M':21,'3M':63})[p]} session${p==='1D'?'':'s'}</button>`).join(''),v=>{sectorRange=v;heat();});
  function sources(){
    const s=selected,d=data[s];
    modal('Market data',`<div class="md-form"><div><b>${s} · ${esc(d.source)}</b><p class="md-note">${d.fallback===false?'Latest provider response':'Saved snapshot'} · ${new Date(d.asOf).toUTCString()}</p>
      <div class="md-note">Daily prices can be delayed. The most recent candle may be incomplete. Returns use the previous available close and exclude dividends. Gold and oil track futures. The US 10Y quote shows yield.</div>
      ${d.rollup?`<p class="md-note">The ${date(d.rollup)} session uses hourly observations and the provider’s prior close.</p>`:''}</div>
      <div class="md-note">The heatmap tracks 11 US sector ETFs. Tile size is for layout. Color shows price return. Sparklines show 46 sessions for benchmarks and 32 for watchlist instruments. Color reflects daily change.</div>
      <div class="md-note">News from ${Wire.feed.sources.length} publishers · ${Wire.feed.mode==='network'?'Feed':'Snapshot'} as of ${new Date(Wire.feed.asOf).toUTCString()}. Map locations are approximate.</div>
      <a href="MARKETS.md" class="md-main">Market data guide ${icon('arrow-up-right',15)}</a></div>`);
  }
  id('dataSource').onclick=sources;
  let paintTimer;
  function paint(){
    clearTimeout(paintTimer);
    paintTimer=setTimeout(()=>{
      watch();heat();id('tickerStrip').innerHTML=benchmarks.map(marketCard).join('');
      const fresh=Object.values(data).filter(d=>d.fallback===false).length;
      id('dataStatus').textContent='Yahoo Finance · Daily prices · '+(fresh===0?'Saved snapshot':fresh<Object.keys(data).length?'Includes saved prices':'May be delayed');
    },100);
  }
  const pending=new Map();
  async function refresh(s){
    if(location.protocol==='file:')return false;
    if(pending.has(s))return pending.get(s);
    const task=(async()=>{
      try{
        const r=await fetch('/api/market/'+s,{signal:AbortSignal.timeout(25000)});
        if(!r.ok)throw Error();
        const latest=await r.json();
        if(!latest.bars?.length||latest.asOf<data[s].asOf)throw Error();
        data[s]=latest;
        const q=quote(s);
        if(q.refreshed)Terminal.checkAlerts(s,q.last,q.day);
        if(s===selected)title();
        chart.update(s);paint();
        return !latest.fallback;
      }catch{data[s].fallback=true;if(s===selected)title();paint();return false;}
    })();
    pending.set(s,task);
    try{return await task;}finally{pending.delete(s);}
  }
  async function update(manual=false){
    const b=id('refreshQuotes');
    if(b.disabled)return;
    if(location.protocol==='file:'){id('dataStatus').textContent='Yahoo Finance · Saved snapshot';b.hidden=true;return;}
    b.disabled=true;
    const order=[...new Set([selected,...benchmarks,...list().items,...Object.keys(sectors),...Object.keys(data)])];
    // Reserve browser connections for charts, navigation, logos and news.
    let next=0;
    const ok=[];
    async function worker(){
      while(next<order.length){
        const s=order[next++];
        ok.push(await refresh(s));
      }
    }
    await Promise.all([worker(),worker(),worker()]);
    b.disabled=false;
    if(manual)toast(ok.every(Boolean)?'All '+order.length+' instruments checked.':ok.filter(Boolean).length+' of '+order.length+' instruments available from the provider. Other quotes use saved data.');
  }
  id('refreshQuotes').onclick=()=>update(true);
  id('tickerStrip').innerHTML=benchmarks.map(marketCard).join('');
  title();chart.setSymbol(selected);watch();heat();
  addEventListener('load',()=>update(),{once:true});setInterval(()=>{if(!document.hidden)update();},300000);
  return {get symbol(){return selected;},select,quote,refresh};
})();
