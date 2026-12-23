'use strict';
(()=>{
  const M=AIMarket, $=id=>document.getElementById(id);
  const key='finance-toolkit.ai.v1.';
  const fmt=(v,n=2)=>v==null?'—':v.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n});
  const pct=v=>v==null?'—':fmt(v)+'%';
  const signed=v=>v==null?'—':(v>0?'+':'')+pct(v);
  const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const table=(head,rows)=>'<div class="scroll" tabindex="0"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((x,i)=>i?'<td>'+x+'</td>':'<th>'+x+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>';
  let data,basket,snapshot,origin,busy=false,limits=M.defaults,received=0;
  const read=k=>{try{return JSON.parse(localStorage.getItem(key+k));}catch{return null;}};
  function write(k,value) {
    try {
      if (value===null) localStorage.removeItem(key+k);
      else localStorage.setItem(key+k,JSON.stringify(value));
      return true;
    } catch {return false;}
  }
  function status(text,error=false) {
    $('status').textContent=text;
    $('status').className=error?'warn':'';
  }
  function setBusy(value) {
    busy=value;
    for (const id of ['csvButton','demo','refresh','forget']) $(id).disabled=value;
    $('loading').hidden=!value;
  }
  function chart(b,i) {
    const start=i-62;
    const series=[b.close,b.spy.close].map(xs=>xs.slice(start,i+1).map(x=>100*x/xs[start]));
    const min=Math.min(...series.flat()),max=Math.max(...series.flat());
    const pad=Math.max(1,(max-min)*.1);
    const y=v=>18+220*(max+pad-v)/(max-min+2*pad);
    const x=j=>50+620*j/62;
    const marks=[0,.25,.5,.75,1].map(n=>{
      const v=min-pad+n*(max-min+2*pad);
      return '<path d="M50 '+y(v)+' H670" stroke="#dfebe7"/><text x="43" y="'+(y(v)+5)+'" text-anchor="end">'+fmt(v,0)+'</text>';
    });
    const dates=[0,15,31,47,62].map(j=>'<text x="'+x(j)+'" y="263" text-anchor="middle">'+b.dates[start+j].slice(5)+'</text>');
    const lines=series.map((values,k)=>{
      const color=k?'#966024':'#00705d';
      return '<polyline points="'+values.map((v,j)=>x(j)+','+y(v)).join(' ')+'" fill="none" stroke="'+color+
        '" stroke-linejoin="round" stroke-width="3" '+(k?'stroke-dasharray="7 4"':'')+'/>'+
        '<circle cx="670" cy="'+y(values.at(-1))+'" r="4" fill="'+color+'"/>';
    });
    const label='AI basket '+signed(series[0].at(-1)-100)+' · SPY '+signed(series[1].at(-1)-100);
    $('legend').innerHTML='<span>Selected stocks '+signed(series[0].at(-1)-100)+'</span><span>SPY '+signed(series[1].at(-1)-100)+'</span>';
    $('chart').innerHTML='<svg viewBox="0 0 710 280" role="img" aria-label="Rebased price performance. '+label+'">'+
      marks.join('')+'<path d="M50 '+y(100)+' H670" stroke="#84a29a" stroke-dasharray="2 3"/>'+lines.join('')+dates.join('')+'</svg>';
  }
  function stockNotes(r) {
    return [r.unusual?(r.z>0?'Upside shock':'Downside shock'):'',r.surge?'Volume spike':'',r.highSelling?'Heavy seller':''].filter(Boolean).join(' · ')||'—';
  }
  function stocks() {
    const sort={move:(a,b)=>a.move-b.move,month:(a,b)=>b.month-a.month,volume:(a,b)=>b.volume-a.volume,
      unusual:(a,b)=>Number(b.unusual||b.surge)-Number(a.unusual||a.surge)||Math.abs(b.z)-Math.abs(a.z)};
    const selected=($('only').checked?snapshot.anomalies:snapshot.rows).slice().sort(sort[$('order').value]);
    $('stocks').innerHTML=selected.length?table(['Stock','Group','1 day','5 days','20 days','From peak','Above 50D','Return z','Volume','Observation'],
      selected.map(r=>[r.symbol+'<span>'+(M.names[r.symbol]||'Uploaded')+'</span>',r.group,signed(r.move),signed(r.week),signed(r.month),
        pct(r.dd),r.above?'Yes':'No',fmt(r.z),fmt(r.volume)+'×',stockNotes(r)])):'<p>No return or volume outliers in this session.</p>';
  }
  function render() {
    const end=Number($('asOf').value);
    const s=M.assess(basket,end,limits);
    snapshot=s;
    const waiting=s.jumps.length>0&&!$('allow').checked;
    $('latest').disabled=end===data.dates.length-1;
    $('count').textContent=s.rows.length+' stocks · Daily equal weights'+($('latest').disabled?'':' · Historical replay');
    $('confirmJump').hidden=!s.jumps.length;
    $('dataIssues').className=s.jumps.length?'warn':'';
    $('dataIssues').textContent=s.jumps.length?'Possible split or exceptional move. Verify the source or import corrected prices. '+
      s.jumps.slice(0,6).map(j=>j.symbol+' '+j.date+' '+signed(j.move)).join(' · ')+(s.jumps.length>6?' and '+(s.jumps.length-6)+' more.':''):'';
    $('dashboard').hidden=waiting;
    $('export').disabled=waiting;
    if (waiting) return;
    $('summary').innerHTML=[
      ['Stress flags',s.hits+' / '+s.flags.filter(f=>f.hit!=null).length],
      ['Basket · 1 day',signed(s.move)],['Basket · 20 days',signed(s.month)],
      ['20 days vs SPY',fmt(s.lead)+' pp'],['From 63-day high',pct(s.dd)],['Unusual stocks',s.anomalies.length+' / '+s.rows.length]
    ].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('');
    chart(basket,end);
    const groups=M.segments(basket,end);
    const scale=Math.max(1,...groups.map(g=>Math.abs(g.month)),Math.abs(s.market));
    $('segments').innerHTML=[...groups,{label:'SPY',month:s.market}].map(g=>
      '<div class="segment"><div class="tools">'+g.label+'<b>'+signed(g.month)+'</b></div><div class="track"><i style="width:'+
      100*Math.abs(g.month)/scale+'%;background:'+(g.month<0?'#b2603d':'#277865')+'"></i></div></div>').join('');
    const below=s.rows.filter(r=>!r.above).length;
    $('context').textContent=below+' of '+s.rows.length+' stocks closed at or below their 50-session average. '+
      (s.month>0&&below>s.rows.length/2?'The basket gained over 20 sessions despite narrow participation.':
       s.lead<0?'The basket trailed SPY over 20 sessions.':s.lead>0?'The basket outpaced SPY over 20 sessions.':'The basket matched SPY.');
    const chips=groups.find(g=>g.label==='Chips'),platforms=groups.find(g=>g.label==='Platforms');
    if (chips && platforms) {
      const diff=chips.month-platforms.month;
      $('context').textContent+=' Chips '+(diff>=0?'led':'trailed')+' platforms by '+fmt(Math.abs(diff))+' pp.';
    }
    const prev=end>62?M.assess(basket,end-1,limits):null;
    $('flags').innerHTML=s.flags.map((f,k)=>{
      const prior=prev?.flags[k].hit;
      const badge=f.hit==null?'Unavailable':f.hit?(prior===false?'New flag':'Flagged'):prior?'Cleared':'Below alert level';
      return '<article class="'+(f.hit?'triggered':'')+'"><div class="tools"><strong>'+f.label+'</strong><span>'+badge+'</span></div>'+
        '<b>'+(f.value==null?'—':fmt(f.value)+f.unit)+'</b><span>Flag if '+f.rule+' '+f.limit+f.unit+'</span><p>'+f.note+'</p></article>';
    }).join('');
    stocks();
    const history=[];
    for(let i=end;i>=Math.max(62,end-14);i--) {
      const h=M.assess(basket,i,limits);
      const outliers=h.anomalies.map(r=>r.symbol+' '+(r.unusual?fmt(r.z,1)+'σ ':'')+(r.surge?fmt(r.volume,1)+'× vol':'')).join(' · ');
      const review=h.jumps.length&&!$('allow').checked;
      history.push(['<button data-end="'+i+'" '+(i===end?'disabled':'')+'>'+h.date+'</button>',
        review?'—':signed(h.move),review?'—':pct(h.breadth),review?'—':h.hits,review?'Review price discontinuity':outliers||'—']);
    }
    $('historyRows').innerHTML=table(['Review session','1 day','Breadth','Flags','Return and volume anomalies'],history);
  }
  function changeGroup() {
    const symbols=data.symbols.filter(s=>!$('group').value||M.groupOf(s)===$('group').value);
    basket=M.basket(data,symbols);
    $('allow').checked=false;
    render();
  }
  function show(rows,kind,time,restored=false) {
    const next=M.align(rows);
    const latest=next.dates.at(-1);
    if (kind!=='demo'&&Date.parse(latest)>Date.now()) throw Error('History includes future dates.');
    if (kind==='market' && (next.symbols.length!==12||!M.tickers.every(s=>next.stocks.has(s)))) throw Error('Check market history coverage.');
    data=next;origin=kind;received=time;
    $('empty').hidden=true;
    $('controls').hidden=false;
    $('group').replaceChildren(new Option('All stocks',''));
    for(const g of new Set(data.symbols.map(M.groupOf))) {
      if (data.symbols.filter(s=>M.groupOf(s)===g).length>=3) $('group').add(new Option(g,g));
    }
    $('asOf').replaceChildren();
    for(let i=data.dates.length-1;i>=62;i--) $('asOf').add(new Option(data.dates[i],i));
    const old=(Date.now()-Date.parse(latest))/86400000>4;
    $('source').className=kind==='demo'||old?'warn':'stamp';
    $('source').textContent=kind==='demo'?'FICTIONAL SELL-OFF · All data is simulated. The tickers are illustrative.':
      (kind==='market'?'Market History · Raw daily prices':'Local CSV')+' · Through '+latest+
      (old?' · Older than four days. Check for missing sessions.':'')+(restored?' · Saved copy':'')+
      ' · Loaded '+new Date(time).toLocaleString();
    changeGroup();
    if (!restored) {
      const saved=write('history',kind==='demo'?{kind,time}:{kind,time,rows});
      status(saved?'':'Storage unavailable. This window will not persist.',!saved);
    }
  }
  function preference() { write('automatic',$('automatic').checked); }
  async function refresh() {
    if(busy) return;
    const last=read('attempt');
    if (last&&Date.now()>=last&&Date.now()-last<60000) {
      status('Wait one minute between refreshes to respect the provider’s limits.',true);return;
    }
    write('attempt',Date.now());
    setBusy(true);
    $('loading').value=0;
    status('Loading the 12-stock preset and SPY from Market History…');
    try {
      const rows=await AIQuotes.refresh(fetch,(done,total)=>{
        $('loading').value=done;
        status('Loading daily histories · '+done+' of '+total);
      });
      show(rows,'market',Date.now());
    } catch (e) {
      const reason=e instanceof TypeError?'Check your connection or the data provider.':e.message;
      status('Refresh failed. '+reason+(data?' Previous view retained.':' Import a CSV or load the fictional sell-off below.'),true);
    } finally {setBusy(false);}
  }
  $('refresh').onclick=refresh;
  $('automatic').onchange=preference;
  $('group').onchange=changeGroup;
  $('asOf').onchange=()=>{$('allow').checked=false;render();};
  $('latest').onclick=()=>{$('asOf').selectedIndex=0;$('asOf').onchange();};
  $('allow').onchange=render;
  $('order').onchange=$('only').onchange=stocks;
  $('historyRows').onclick=e=>{
    const id=e.target.dataset.end;
    if (id) { $('asOf').value=id;$('asOf').onchange();$('controls').scrollIntoView(); }
  };
  $('demo').onclick=()=>{
    $('automatic').checked=false;preference();
    show(M.example(),'demo',Date.now());window.scrollTo(0,0);
  };
  $('template').onclick=()=>LocalModel.download('ai-example.csv','text/csv',
    ['date,symbol,close,volume',...M.example().map(r=>[r.date,r.symbol,r.close,r.volume].join(','))].join('\r\n'));
  $('forget').onclick=()=>{
    if (!confirm('Remove saved AI prices and turn off automatic refresh?')) return;
    write('history',null);
    $('automatic').checked=false;preference();
    data=basket=snapshot=null;
    $('dashboard').hidden=$('controls').hidden=$('export').disabled=true;
    $('source').textContent='';
    $('source').className='';
    $('empty').hidden=false;
    status('Price window cleared.');
    window.scrollTo(0,0);
  };
  $('csvButton').onclick=()=>$('csvFile').click();
  $('csvFile').onchange=async()=>{
    const file=$('csvFile').files[0];$('csvFile').value='';
    if (!file||busy) return;
    setBusy(true);
    try {
      if(file.size>2000000) throw Error('Choose a CSV under 2 MB.');
      const rows=M.parseCSV(await file.text());
      const isExample=rows.length===1300 && JSON.stringify(rows)===JSON.stringify(M.example());
      show(rows,isExample?'demo':'csv',Date.now());
      $('automatic').checked=false;preference();
    } catch(e) {status(e.message+' Previous view retained.',true);}
    finally {setBusy(false);}
  };
  function controls() {
    $('limits').replaceChildren();
    for (const [k,[label,,min,max]] of Object.entries(M.limits)) {
      const wrap=document.createElement('label');
      const input=document.createElement('input');
      Object.assign(input,{type:'number',step:'any',required:true,min,max,name:k,value:limits[k]});
      wrap.append(label,input);
      $('limits').append(wrap);
    }
  }
  function setRules(v) {
    limits=M.thresholds(v);
    $('ruleStatus').textContent=write('limits',limits)?'Thresholds saved in this browser.':'Thresholds applied to this window only.';
    controls();
    render();
  }
  $('ruleForm').onsubmit=e=>{
    e.preventDefault();
    setRules(Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,Number(v)])));
  };
  $('restoreRules').onclick=()=>setRules(M.defaults);
  $('export').onclick=()=>{
    if (!snapshot||$('dashboard').hidden) return;
    const s=snapshot;
    const rows=[
      ['Session',s.date],['Source',origin==='demo'?'FICTIONAL DATA':origin==='csv'?'Uploaded CSV':'Market History raw daily bars'],
      ['Group',$('group').value||'All stocks'],['Loaded UTC',new Date(received).toISOString()],
      ['Basket return 1d pct',s.move],['Basket return 20d pct',s.month],['SPY return 20d pct',s.market],
      ...M.segments(basket,s.end).map(g=>[g.label+' return 20d pct',g.month]),
      ['Price jumps reviewed',s.jumps.length],['Return deviation limit',limits.z],['Volume multiple limit',limits.volume],[],
      ['Stress check','Reading','Units','Rule','Threshold','Status'],
      ...s.flags.map(f=>[f.label,f.value,f.unit,f.rule,f.limit,f.hit==null?'N/A':f.hit?'Flagged':'Clear']),[],
      ['Symbol','Business group','1d pct','5d pct','20d pct','Drawdown pct','Above 50D','Return z','Relative volume','Observation'],
      ...s.rows.map(r=>[r.symbol,r.group,r.move,r.week,r.month,r.dd,r.above,r.z,r.volume,stockNotes(r)]),
      [],['Descriptive flags only. No calibrated crash probability.']
    ];
    const csv=rows.map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
    LocalModel.download('ai-signals-'+s.date+'.csv','text/csv;charset=utf-8',csv);
  };
  // Annual statement diagnostics stay independent of daily replay and use the existing SEC reader.
  async function fundamentals(inputs,get) {
    $('fundFetch').disabled=$('fundFiles').disabled=true;
    const results=new Map(),errors=[];
    for (const x of inputs) {
      const label=typeof x==='string'?x:x.name;
      $('fundStatus').textContent='Reading '+label+'…';
      try {
        const r=M.spending(Filings.parse(await get(x)));
        results.set(r.cik,r);
      } catch(e) {errors.push(label+' · '+e.message);}
    }
    $('fundStatus').textContent=errors.join(' · ')||'Latest annual filings · USD millions · Independent of the market replay date';
    $('fundResults').innerHTML=results.size?table(['Issuer','FY end','Capex','Sales growth','Capex growth','Capex / CFO','FCF margin','Change','Review'],
      [...results.values()].map(r=>['<a href="https://data.sec.gov/api/xbrl/companyfacts/CIK'+r.cik+'.json" target="_blank" rel="noreferrer">'+esc(r.company)+'</a>',
        r.end,fmt(r.capex,0),signed(r.salesGrowth),signed(r.capexGrowth),pct(r.coverage),pct(r.margin),fmt(r.delta)+' pp',r.notes.join(' · ')||'No rule triggered']))+
      '<p>Operating cash flow (CFO) less capital spending, divided by sales, gives the free cash flow margin here. Check annual results against the issuer filings. A spending surge can reflect planned expansion.</p>':'';
    $('fundFiles').disabled=false;
    $('fundFetch').disabled=!local;
  }
  let local=false;
  if(location.protocol.startsWith('http')) fetch('/api/status').then(r=>r.json()).then(data=>{
    local=!!data.sec;
    $('secHelp').hidden=local;
    $('fundFetch').disabled=!local;
  }).catch(()=>{});
  $('secHelp').hidden=local;
  $('fundFetch').disabled=!local;
  $('fundFetch').onclick=()=>fundamentals(Object.keys(M.groups.Platforms),async symbol=>{
    const r=await fetch('/sec/'+symbol,{headers:{'X-Toolkit':'company-facts'}});
    if (!r.ok) throw Error((await r.text()).slice(0,220));
    return r.json();
  });
  $('fundFiles').onclick=()=>$('facts').click();
  $('facts').onchange=()=>{
    const files=Array.from($('facts').files);
    $('facts').value='';
    if (!files.length) return;
    if (files.length>8) { $('fundStatus').textContent='Choose up to eight SEC files.';return; }
    fundamentals(files,async f=>{
      if (f.size>60000000) throw Error('File exceeds 60 MB.');
      return JSON.parse(await f.text());
    });
  };
  try {limits=M.thresholds(read('limits'));} catch {limits=M.defaults;}
  controls();
  $('automatic').checked=read('automatic')!==false;
  const cache=read('history');
  if (cache && ['demo','csv','market'].includes(cache.kind)&&Number.isFinite(cache.time)) {
    try {show(cache.kind==='demo'?M.example():cache.rows,cache.kind,cache.time,true);}
    catch {status('Saved prices could not be restored. Refresh or import a new CSV.',true);}
  }
  setBusy(false);
  if ($('automatic').checked&&(!data||Date.now()-received>21600000)) refresh();
})();
