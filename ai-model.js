// One set of aligned sessions feeds every chart, signal, replay and export.
const AIMarket=(()=>{
  'use strict';
  const groups={
    Chips:{NVDA:'NVIDIA',AMD:'AMD',AVGO:'Broadcom',TSM:'TSMC ADR'},
    Platforms:{MSFT:'Microsoft',AMZN:'Amazon',GOOGL:'Alphabet',META:'Meta'},
    Infrastructure:{ANET:'Arista Networks',VRT:'Vertiv',ETN:'Eaton',DELL:'Dell'}
  };
  const names=Object.assign({},...Object.values(groups));
  const tickers=['SPY',...Object.keys(names)];
  const groupOf=s=>Object.keys(groups).find(g=>Object.hasOwn(groups[g],s))||'Other';
  const limits={
    drawdown:['Peak decline %',10,1,90],breadth:['Breadth floor %',30,0,100],
    lag:['Lag vs SPY (pp)',5,0.1,100],vol:['Volatility multiple',1.8,1,20],
    selloff:['Stocks down 2% or more (%)',65,1,100],heavy:['Heavy sellers (%)',33,1,100],
    z:['Return deviation (σ)',2.5,1,10],volume:['Volume multiple',2,1,20]
  };
  const defaults=Object.fromEntries(Object.entries(limits).map(([k,v])=>[k,v[1]]));
  function thresholds(input) {
    const out={};
    for (const [k,[label,,lo,hi]] of Object.entries(limits)) {
      const v=input?.[k];
      if (!Number.isFinite(v)||v<lo||v>hi) throw Error(label+' must be between '+lo+' and '+hi+'.');
      out[k]=v;
    }
    return out;
  }
  // Absorb binary rounding at exact thresholds such as a decline from 100 to 90.
  const atLeast=(x,y)=>x>=y-1e-10;
  const atMost=(x,y)=>x<=y+1e-10;
  const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
  const deviation=xs=>{
    const avg=mean(xs);
    return Math.sqrt(xs.reduce((v,x)=>v+(x-avg)**2,0)/(xs.length-1));
  };
  function day(d) {
    const time=Date.parse(d+'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==d ||
        [0,6].includes(new Date(time).getUTCDay())) throw Error('Use valid weekday dates in YYYY-MM-DD format.');
    return time;
  }
  function align(rows) {
    if (!Array.isArray(rows)||rows.length>15500) throw Error('Use at most 500 sessions for 30 stocks and SPY.');
    const series=new Map();
    for (const r of rows) {
      if (!r||typeof r.symbol!=='string'||!/^[A-Z][A-Z0-9.-]{0,9}$/.test(r.symbol)) throw Error('Check ticker symbols.');
      if (typeof r.date!=='string') throw Error('Missing session date.');
      day(r.date);
      if (![r.close,r.volume].every(x=>Number.isFinite(x)&&x>0&&x<=1e14)||r.close<1e-6)
        throw Error(r.symbol+' · '+r.date+' needs a positive close and volume.');
      if (!series.has(r.symbol)) series.set(r.symbol,new Map());
      const map=series.get(r.symbol);
      if (map.has(r.date)) throw Error('Duplicate '+r.symbol+' on '+r.date+'.');
      map.set(r.date,r);
    }
    if (!series.has('SPY')) throw Error('Include SPY for the market comparison.');
    const symbols=[...series.keys()].filter(k=>k!=='SPY');
    if (symbols.length<3||symbols.length>30) throw Error('Include 3–30 stocks plus SPY.');
    const dates=[...series.get('SPY').keys()].sort();
    if (dates.length<63||dates.length>500) throw Error('Include 63–500 daily sessions per symbol.');
    const gaps=dates.filter((d,i)=>i&&day(d)-day(dates[i-1])>4*86400000);
    if (gaps.length) throw Error('Large gap before '+gaps[0]+'. Check for missing sessions.');
    const stocks=new Map();
    for (const [symbol,map] of series) {
      if (map.size!==dates.length||dates.some(d=>!map.has(d)))
        throw Error(symbol+' has different trading dates from SPY. Supply a complete common window.');
      const close=dates.map(d=>map.get(d).close);
      const volume=dates.map(d=>map.get(d).volume);
      const ret=close.map((p,i)=>i?100*(p/close[i-1]-1):0);
      const jumps=[];
      ret.forEach((v,i)=>{
        const factor=1+v/100;
        if (Math.abs(v)>=40||[1.5,2/3].some(x=>Math.abs(factor/x-1)<0.03)) jumps.push(i);
      });
      stocks.set(symbol,{symbol,close,volume,ret,jumps});
    }
    return {symbols,dates,stocks};
  }
  function parseCSV(text) {
    if (typeof text!=='string'||text.length>2000000) throw Error('Use a CSV smaller than 2 MB.');
    const lines=text.trim().replace(/^\uFEFF/,'').split(/\r?\n/);
    const split=s=>s.split(',').map(x=>x.trim().replace(/^"([^"]*)"$/,'$1').trim());
    const cols=split(lines.shift()).map(s=>s.toLowerCase());
    const expected=['date','symbol','close','volume'];
    if (cols.length!==4||expected.some(c=>!cols.includes(c))) throw Error('Expected four columns — date,symbol,close,volume.');
    const rows=lines.filter(x=>x.trim()).map((s,i)=>{
      const cells=split(s);
      if (cells.length!==4) throw Error('Check row '+(i+2)+'. Remove thousands separators.');
      const [date,symbol,close,volume]=expected.map(c=>cells[cols.indexOf(c)]);
      if (![close,volume].every(x=>/^\d+(?:\.\d+)?$/.test(x))) throw Error('Check numeric fields on row '+(i+2)+'.');
      return {date,symbol:symbol.toUpperCase(),close:Number(close),volume:Number(volume)};
    });
    return rows;
  }
  function parseBars(text,symbol) {
    return text.trim().split(/\r?\n/).map(line=>{
      const r=JSON.parse(line);
      if (r.symbol!==symbol || r.is_gap || typeof r.timestamp!=='string'||!r.timestamp.includes('T'))
        throw Error('Unexpected data or a gap for '+symbol+'.');
      return {date:r.timestamp.slice(0,10),symbol,close:r.close,volume:r.volume};
    });
  }
  // Daily equal weights. Only information through "end" can enter a displayed result.
  function basket(data,subset) {
    const members=subset.map(s=>data.stocks.get(s));
    if (members.length<3||new Set(subset).size!==subset.length||subset.includes('SPY')||members.some(x=>!x))
      throw Error('Choose at least three distinct stocks, excluding SPY.');
    const ret=data.dates.map((_,i)=>mean(members.map(s=>s.ret[i])));
    const close=[100];
    for (let i=1;i<ret.length;i++) close.push(close[i-1]*(1+ret[i]/100));
    return {members,ret,close,spy:data.stocks.get('SPY'),dates:data.dates};
  }
  const change=(x,i,n)=>100*(x[i]/x[i-n]-1);
  function stockStats(s,i,t) {
    const prior=s.ret.slice(i-20,i);
    const sd=deviation(prior);
    const move=s.ret[i];
    const z=sd>1e-9?(move-mean(prior))/sd:null;
    const volume=s.volume[i]/mean(s.volume.slice(i-20,i));
    const above=s.close[i]>mean(s.close.slice(i-49,i+1))*(1+1e-12);
    const unusual=z!=null&&atLeast(Math.abs(z),t.z);
    const surge=atLeast(volume,t.volume);
    const highSelling=atMost(move,-1)&&atLeast(volume,1.5);
    return {symbol:s.symbol,group:groupOf(s.symbol),move,week:change(s.close,i,5),month:change(s.close,i,20),
      dd:100*(s.close[i]/Math.max(...s.close.slice(i-62,i+1))-1),above,z,volume,unusual,surge,highSelling};
  }
  function assess(b,end,t=defaults) {
    if (!Number.isInteger(end)||end<62||end>=b.dates.length) throw Error('Select a session with 63 closes available.');
    const rows=b.members.map(s=>stockStats(s,end,t));
    const fraction=fn=>100*rows.filter(fn).length/rows.length;
    const breadth=fraction(r=>r.above);
    const selloff=fraction(r=>atMost(r.move,-2));
    const heavy=fraction(r=>r.highSelling);
    const dd=100*(b.close[end]/Math.max(...b.close.slice(end-62,end+1))-1);
    const month=change(b.close,end,20);
    const market=change(b.spy.close,end,20);
    const lead=month-market;
    const recent=deviation(b.ret.slice(end-9,end+1));
    const baseline=deviation(b.ret.slice(end-49,end-9));
    const ratio=baseline>1e-9?recent/baseline:null;
    const flags=[
      ['Drawdown',dd,'%',-t.drawdown,'≤','Distance below the highest basket close in 63 sessions.'],
      ['Weak participation',breadth,'%',t.breadth,'≤','Share of stocks above their own 50-session average.'],
      ['Lagging the market',lead,' pp',-t.lag,'≤','Basket return minus SPY return over 20 sessions.'],
      ['Volatility jump',ratio,'×',t.vol,'≥','Daily return volatility over 10 sessions divided by the previous 40.'],
      ['Broad sell-off',selloff,'%',t.selloff,'≥','Share of stocks down at least 2% in this session.'],
      ['Heavy selling',heavy,'%',t.heavy,'≥','Share falling at least 1% on 1.5× or more of normal volume.']
    ].map(([label,value,unit,limit,rule,note])=>({label,value,unit,limit,rule,note,
      hit:value==null?null:rule==='≤'?atMost(value,limit):atLeast(value,limit)}));
    const hits=flags.filter(f=>f.hit).length;
    const anomalies=rows.filter(r=>r.surge||r.unusual);
    const jumps=[b.spy,...b.members].flatMap(s=>s.jumps.filter(i=>i<=end && i>end-63)
      .map(i=>({date:b.dates[i],symbol:s.symbol,move:s.ret[i]})));
    return {end,date:b.dates[end],rows,move:b.ret[end],month,market,lead,dd,breadth,ratio,flags,hits,anomalies,jumps};
  }
  function segments(b,end) {
    const labels=[...new Set(b.members.map(s=>groupOf(s.symbol)))];
    return labels.map(label=>{
      const items=b.members.filter(s=>groupOf(s.symbol)===label);
      let index=1;
      for (let i=end-19;i<=end;i++) index*=1+mean(items.map(s=>s.ret[i]))/100;
      return {label,n:items.length,move:mean(items.map(s=>s.ret[end])),month:100*(index-1)};
    });
  }
  function example() {
    // Reproducible fictional scenario. No vendor history is distributed with this project.
    let seed=17;
    const random=()=>((seed=seed*16807%2147483647)/2147483647)-.5;
    const dates=[];
    for (let time=Date.UTC(2025,0,2);dates.length<100;time+=86400000) {
      const d=new Date(time);
      if (d.getUTCDay()%6) dates.push(d.toISOString().slice(0,10));
    }
    return tickers.flatMap((symbol,k)=>{
      let close=75+k*12;
      return dates.map((date,i)=>{
        const shock=i===99?(k===1?-.09:k%4===0?.007:-.036):i>=92?-.012:0;
        close*=1+.0015+random()*(k ? .032 : .012)+shock*(k?1:.18);
        const volume=Math.round((1200000+k*10000)*(1+random()*.4)*(i===99&&k%2?2.8:1));
        return {date,symbol,close:Number(close.toFixed(4)),volume};
      });
    });
  }
  function spending(data) {
    const [now,prior]=data.reports;
    const valid=y=>y && y.revenue>0 && Number.isFinite(y.capex) && y.capex>=0 && Number.isFinite(y.cfo);
    if (!valid(now)||!valid(prior)||Math.abs((Date.parse(now.end)-Date.parse(prior.end))/86400000-365)>31)
      throw Error('Two consecutive years of revenue, operating cash flow and capex are required.');
    const salesGrowth=100*(now.revenue/prior.revenue-1);
    const capexGrowth=prior.capex>0?100*(now.capex/prior.capex-1):null;
    const coverage=now.cfo>0?100*now.capex/now.cfo:null;
    const margin=y=>100*(y.cfo-y.capex)/y.revenue;
    const delta=margin(now)-margin(prior);
    const notes=[];
    if (now.cfo<=0) notes.push('Nonpositive operating cash flow');
    else if (now.capex>=now.cfo) notes.push('Capex absorbs operating cash');
    if (capexGrowth!=null&&capexGrowth>salesGrowth && capexGrowth>0 && delta<0)
      notes.push('Capex outgrows sales as FCF margin falls');
    if (now.sources.capex?.tag!==prior.sources.capex?.tag) notes.push('Check changed capex tag');
    return {cik:data.cik,company:data.company,end:now.end,salesGrowth,capexGrowth,coverage,delta,notes,
      capex:now.capex,cfo:now.cfo,margin:margin(now)};
  }
  return {spending,groups,names,tickers,groupOf,limits,defaults,thresholds,align,parseCSV,parseBars,
    basket,assess,segments,example,change};
})();
if (typeof module!=='undefined') module.exports=AIMarket;
