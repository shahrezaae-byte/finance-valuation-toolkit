// Shared navigation, instrument directory, local preferences and keyboard search.
const Terminal = (() => {
  'use strict';
  const id = name => document.getElementById(name);
  const esc = str => String(str??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const icon = (name,size=18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${window.interfaceIcons[name]||''}</svg>`;
  function read(key, fallback) {
    try {return JSON.parse(localStorage.getItem('meridian.'+key))??fallback;} catch {return fallback;}
  }
  function save(key,value) {
    try {localStorage.setItem('meridian.'+key, JSON.stringify(value));} catch {toast('Browser storage unavailable. Changes last until you leave.');}
  }
  const sectors = {
    XLK:'Technology',XLF:'Financials',XLC:'Communication',XLY:'Discretionary',XLP:'Staples',XLE:'Energy',
    XLI:'Industrials',XLV:'Health care',XLB:'Materials',XLU:'Utilities',XLRE:'Real estate'
  };
  const names = {
    SPX:'S&P 500',NDX:'Nasdaq 100',DJI:'Dow Jones',US10Y:'US 10Y',GOLD:'Gold',BTCUSD:'Bitcoin',
    NVDA:'NVIDIA',AAPL:'Apple',MSFT:'Microsoft',AMZN:'Amazon',GOOGL:'Alphabet',META:'Meta Platforms',
    TSLA:'Tesla',AMD:'AMD',JPM:'JPMorgan Chase',NFLX:'Netflix',AVGO:'Broadcom','BRK-B':'Berkshire Hathaway',
    XOM:'Exxon Mobil',V:'Visa',MA:'Mastercard',PLTR:'Palantir',COST:'Costco',WMT:'Walmart',LLY:'Eli Lilly',ORCL:'Oracle',
    VIX:'Volatility Index',EURUSD:'EUR/USD',WTI:'WTI Crude',...sectors
  };
  const longName = s => ({
    SPX:'S&P 500 Index',NDX:'Nasdaq 100 Index',DJI:'Dow Jones Industrial Average',US10Y:'US 10 Year Treasury Yield',
    GOLD:'Gold Futures',BTCUSD:'Bitcoin / U.S. Dollar',NVDA:'NVIDIA Corporation',AAPL:'Apple Inc.',MSFT:'Microsoft Corporation',
    AMZN:'Amazon.com, Inc.',GOOGL:'Alphabet Inc.',META:'Meta Platforms, Inc.',TSLA:'Tesla, Inc.',JPM:'JPMorgan Chase & Co.',
    AMD:'Advanced Micro Devices',WTI:'WTI Crude Oil Futures',VIX:'CBOE Volatility Index',EURUSD:'Euro / U.S. Dollar',
    AVGO:'Broadcom Inc.',NFLX:'Netflix, Inc.',PLTR:'Palantir Technologies'
  })[s] || (sectors[s]?sectors[s]+' Select Sector SPDR':names[s]);
  const exchange = s => ({
    SPX:'S&P',NDX:'NASDAQ',DJI:'DJI',US10Y:'CBOE',VIX:'CBOE',GOLD:'COMEX',BTCUSD:'CRYPTO',EURUSD:'FX',WTI:'NYMEX'
  })[s] || (sectors[s]?'NYSE Arca':'JPM BRK-B XOM V MA LLY ORCL'.split(' ').includes(s)?'NYSE':'NASDAQ');
  const valid = s=>Object.hasOwn(names,s);
  const equity = s=>valid(s)&&!sectors[s]&&['NYSE','NASDAQ'].includes(exchange(s))&&s!=='NDX';
  const logo = (s,n=28)=>sectors[s]?`<span class="md-etf" style="width:${n}px;height:${n}px">${icon('layers',n*.62)}</span>`:
    `<img width="${n}" height="${n}" src="icons/${s}.svg" alt="">`;
  const digits = s=>s==='US10Y'?3:s==='EURUSD'?4:2;
  const num=(x,n=2)=>Number.isFinite(x)?x.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n}):'—';
  const price=(s,x)=>num(x,digits(s))+(s==='US10Y'?'%':'');
  const signed=(n,d=2)=>(n>0?'+':'')+num(n,d);
  const pct=x=>signed(x)+'%';
  const dir=x=>x>=0?'gain':'loss';
  const date=(d,year=true)=>new Date(d).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:year?'numeric':undefined});
  const links = [
    ['Markets','index.html','chart-candlestick'],['Macro','macro.html','globe'],['Valuation','valuation.html','calculator'],
    ['Earnings','earnings.html','chart-column']
  ];
  const research = [
    ['Investment thesis','valuation.html#thesis','file-text'],['SEC filings','valuation.html#filings','landmark'],
    ['AI trade monitor','ai.html','activity'],['NVIDIA case study','nvidia.html','telescope'],['Learn finance','learn.html','book-open']
  ];
  const tools = [...links,...research,['Reverse DCF & simulation','valuation.html#expectations','sigma'],
    ['LBO & M&A','valuation.html#transactions','briefcase-business'],['Financial health & allocation','valuation.html#strategy','activity'],
    ['Earnings surprise tracker','earnings.html#tracker','calendar-days'],['Peer analysis','valuation.html#peers','columns-2'],
    ['Cost of capital · WACC','valuation.html#capital','calculator'],['Financial glossary','learn.html#glossary','book-open']];
  const page = document.body.dataset.page;
  const top = document.createElement('div');
  top.className='md-top md-ui';
  const toolLinks=items=>items.map(([name,url,i])=>`<a href="${url}" ${page===name?'aria-current="page"':''}>${icon(i,17)}${name}</a>`).join('');
  top.innerHTML=`<div class="md-nav">
    <button class="md-icon md-mobile" aria-label="Menu" id="mdMenu">${icon('menu',22)}</button>
    <a href="index.html" class="md-brand" aria-label="Meridian home"><img src="assets/meridian.svg" alt="" width="33" height="31">Meridian</a>
    <div role="navigation" aria-label="Workspace" class="md-tabs">
      ${toolLinks(links)}<button id="mdResearch" ${!links.some(x=>x[0]===page)?'aria-current="page"':''}>${icon('book-open',17)}Research ${icon('chevron-down',14)}</button>
    </div>
    <div class="md-utility">
      <button id="mdSearch" aria-label="Search symbols and tools">${icon('search',17)}<span>Search symbols...</span><kbd>${navigator.platform.includes('Mac')?'⌘':'Ctrl'} K</kbd></button>
      <div class="md-clock"><span id="mdTime"></span><span id="mdZone"></span></div>
      <button class="md-icon" id="mdBell" title="Price alerts" aria-label="Price alerts">${icon('bell',20)}</button>
      <button id="mdProfile" aria-label="Workspace preferences" title="Workspace preferences"></button>
    </div>
  </div>`;
  document.body.prepend(top);
  document.body.insertAdjacentHTML('beforeend',`<div class="md-ui md-pop" id="mdPop" hidden></div>
    <dialog class="md-ui md-modal" id="mdDialog" aria-labelledby="mdTitle"></dialog>
    <div class="md-ui md-toast" role="status" id="mdToast" hidden></div>`);
  let timeout;
  function toast(text) {
    id('mdToast').textContent=text;
    id('mdToast').hidden=false;
    clearTimeout(timeout);
    timeout=setTimeout(()=>id('mdToast').hidden=true,3500);
  }
  const pop=id('mdPop'), dialog=id('mdDialog');
  let owner;
  function hide(){
    pop.hidden=true;
    owner?.setAttribute('aria-expanded','false');
    owner=null;
  }
  function popup(button,html,onChoose,align='right'){
    const same=owner===button;
    hide();
    if(same)return;
    owner=button;
    button.setAttribute('aria-expanded','true');
    pop.innerHTML=html;
    pop.hidden=false;
    const box=button.getBoundingClientRect();
    pop.style.left=Math.min(innerWidth-pop.offsetWidth-10,Math.max(10,align==='right'?box.right-pop.offsetWidth:box.left))+'px';
    pop.style.top=(box.bottom+pop.offsetHeight>innerHeight-12&&box.top>pop.offsetHeight+18?box.top-pop.offsetHeight-8:box.bottom+8)+'px';
    pop.onclick=e=>{
      const el=e.target.closest('a,button');
      if(el) { hide();onChoose?.(el.dataset.value); }
    };
    pop.querySelector('button,a')?.focus({preventScroll:true});
  }
  addEventListener('pointerdown',e=>{if(owner&&!owner.contains(e.target)&&!pop.contains(e.target))hide();});
  addEventListener('resize',hide);
  addEventListener('scroll',e=>{if(!pop.contains(e.target))hide();},true);
  function modal(title,content){
    hide();
    dialog.innerHTML=`<div class="md-title"><h2 id="mdTitle">${esc(title)}</h2><button class="md-icon" aria-label="Close">${icon('x',20)}</button></div>${content}`;
    dialog.querySelector('.md-title button').onclick=()=>dialog.close();
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    return dialog;
  }
  dialog.onclick=e=>{
    if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom)dialog.close();}
  };
  function choose(s) {
    if(window.MarketDesk)window.MarketDesk.select(s);
    else location.href='index.html?symbol='+s;
  }
  function search({title='Search markets & tools',action=choose,filter=()=>true,all=true}={}){
    modal(title,`<div class="md-query">${icon('search',20)}<input id="mdQuery" type="search" placeholder="${all?'Search symbols, companies or tools':'Find an instrument'}" aria-label="Search" autocomplete="off"></div><div id="mdResults"></div>`);
    const field=id('mdQuery'), list=id('mdResults');
    let index=0,items=[];
    function render(){
      const term=field.value.trim().toLowerCase().replace(/^\$/,'');
      const symbols=Object.keys(names).filter(s=>filter(s)&&(s+' '+names[s]+' '+longName(s)).toLowerCase().includes(term))
        .sort((a,b)=>Number(b.toLowerCase().startsWith(term))-Number(a.toLowerCase().startsWith(term)));
      const actions=all?tools.filter(([n])=>n.toLowerCase().includes(term)):[];
      const exact=symbols.includes(term.toUpperCase());
      list.innerHTML= (actions.length&&term&&!exact?toolLinks(actions):'')+
        symbols.map(s=>`<button data-symbol="${s}">${logo(s,25)}<b>${s}</b> <span>${esc(longName(s))}</span><em>${exchange(s)}</em></button>`).join('')+
        (all&&(!term||exact)?toolLinks(actions):'');
      items=[...list.children];
      if(!items.length)list.innerHTML='<div class="md-note">No matches in the available market coverage.</div>';
      index=0;
      items[0]?.classList.add('md-current');
      list.scrollTop=0;
    }
    list.onclick=e=>{
      const el=e.target.closest('a,button');
      if(!el)return;
      dialog.close();
      if(el.dataset.symbol)action(el.dataset.symbol);
    };
    field.oninput=render;
    field.onkeydown=e=>{
      if(e.key==='Enter'){e.preventDefault();items[index]?.click();return;}
      if(items.length&&['ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault();
        items[index].classList.remove('md-current');
        index=(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;
        items[index].classList.add('md-current');
        items[index].scrollIntoView({block:'nearest'});
      }
    };
    field.focus();render();
  }
  id('mdResearch').onclick=e=>popup(e.currentTarget,toolLinks(research),null,'left');
  id('mdMenu').onclick=e=>popup(e.currentTarget,toolLinks([...links,...research]),null,'left');
  id('mdSearch').onclick=()=>search();
  addEventListener('keydown',e=>{
    if(e.key==='Escape'&&owner){owner.focus();hide();return;}
    if(dialog.open)return;
    if(((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k') || (e.key==='/'&&!e.target.matches('input,select,textarea,[contenteditable]'))){
      e.preventDefault();search();
    }
  });
  const zones={'ET':'America/New_York','UTC':'UTC','London':'Europe/London','Tokyo':'Asia/Tokyo','Hong Kong':'Asia/Hong_Kong','Singapore':'Asia/Singapore','PT':'America/Los_Angeles'};
  let clock;
  function preferences(){
    const name=read('name','Research Desk');
    id('mdProfile').textContent=String(name).trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
    const zone=read('zone','ET');
    id('mdZone').textContent=zone;
    const format=new Intl.DateTimeFormat('en-US',{timeZone:zones[zone]||'UTC',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
    function tick(){id('mdTime').textContent=format.format(new Date());}
    clearInterval(clock);tick();clock=setInterval(tick,1000);
  }
  id('mdProfile').onclick=()=>{
    modal('Workspace preferences',`<form class="md-form" id="mdPrefs">
      <label>Display name<input name="display" required maxlength="40" value="${esc(read('name','Research Desk'))}"></label>
      <label>Clock time zone<select name="zone">${Object.keys(zones).map(z=>`<option ${z===read('zone','ET')?'selected':''}>${z}</option>`).join('')}</select></label>
      <div class="md-note">Preferences, watchlists, alerts and model drafts stay in this browser. Export models to keep a separate copy.</div>
      <button class="md-main">Save preferences</button></form>`);
    id('mdPrefs').onsubmit=e=>{
      e.preventDefault();const f=new FormData(e.target);
      save('name',f.get('display').trim()||'Research Desk');save('zone',f.get('zone'));preferences();dialog.close();
    };
  };
  let alerts=read('alerts',[]).filter(a=>valid(a.s)&&Number.isFinite(a.price));
  const badge=()=>id('mdBell').classList.toggle('md-mark',alerts.some(a=>a.fired));
  function checkAlerts(s,last,asOf){
    let changed=false;
    for(const a of alerts)if(a.s===s&&!a.fired&&(a.above?last>=a.price:last<=a.price)){
      a.fired=asOf;changed=true;
    }
    if(changed){save('alerts',alerts);badge();toast(s+' reached a price alert.');}
  }
  function showAlerts(s=window.MarketDesk?.symbol||'NVDA'){
    const quote=window.MarketDesk?.quote(s);
    modal('Price alerts',`<form class="md-form" id="mdAlerts">
      <label>Instrument<select name="symbol" id="mdAlertSymbol">${Object.keys(names).map(t=>`<option ${t===s?'selected':''} value="${t}">${t} · ${esc(names[t])}</option>`).join('')}</select></label>
      <div class="md-pair"><label>Condition<select name="condition"><option>At or above</option><option>At or below</option></select></label>
      <label>Level${s==='US10Y'?' (%)':''}<input required type="number" step="any" min="0.00001" name="price" placeholder="${quote?'Last '+price(s,quote.last):'Enter value'}"></label></div>
      <button class="md-main">Create alert</button>
      <div class="md-note">Checks refreshed daily quotes while Markets is open. Prices can be delayed. Saved snapshots never trigger alerts. Alerts appear only in this browser.</div>
      <div id="mdRules">${alerts.map((a,i)=>`<div class="md-rule">${logo(a.s,25)}<b>${a.s}</b> ${a.above?'≥':'≤'} ${price(a.s,a.price)}<span>${a.fired?'Reached '+date(a.fired):'Active'}</span><button class="md-icon" aria-label="Remove alert" type="button" data-remove="${i}">${icon('trash-2',16)}</button></div>`).join('')}</div></form>`);
    id('mdAlertSymbol').onchange=e=>showAlerts(e.target.value);
    id('mdAlerts').onsubmit=e=>{
      e.preventDefault();const f=new FormData(e.target);
      alerts.push({s,above:f.get('condition')==='At or above',price:Number(f.get('price'))});
      save('alerts',alerts);
      if(quote?.refreshed)checkAlerts(s,quote.last,quote.day);
      showAlerts(s);
    };
    id('mdRules').onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      alerts.splice(Number(b.dataset.remove),1);save('alerts',alerts);badge();showAlerts(s);
    };
  }
  id('mdBell').onclick=()=>showAlerts();
  preferences();badge();
  return {id,icon,esc,read,save,toast,popup,modal,dialog,search,choose,checkAlerts,showAlerts,sectors,names,longName,exchange,
    valid,equity,logo,digits,num,price,signed,pct,dir,date};
})();
