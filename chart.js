// Daily chart. Prices are always drawn from source candles, including when panned.
// Comparisons align on exchange dates and rebase both closes to the first shared date.
function createChart(data) {
  'use strict';
  const {id,esc,icon,read,save,num,digits,price,signed,pct,dir,date,search,popup,showAlerts,toast}=Terminal;
  const panel=id('chartPanel'), plot=id('plot'), svg=id('barsChart');
  const green='#18c9a0',red='#fa5a6c',blue='#598ffe',amber='#f3b45b';
  const ranges=['1M','3M','6M','YTD','1Y','2Y','All'];
  const views={candles:['Candlesticks','candlestick-chart'],line:['Line','chart-line'],area:['Area','chart-area']};
  const studies={20:['SMA 20',blue],50:['SMA 50',amber],200:['SMA 200','#c590ff'],volume:['Volume','#9da9bd']};
  const enabled=read('indicators',{20:true,50:true,volume:true});
  const initialRange=matchMedia('(max-width:710px)').matches?'3M':'6M';
  let period=initialRange,mode='candles',symbol,compare=null,start=0,end=0,frame,drag,cursor;
  const bars=()=>data[symbol].bars;
  const shown=()=>bars().slice(start,end);
  const button=(name,label,iconName,extra='',size=17)=>`<button id="${name}" title="${label}" aria-label="${label}" class="${extra}">${icon(iconName,size)}</button>`;
  id('chartActions').innerHTML=`<button id="compare" title="Compare instruments">${icon('circle-plus',16)}<span>Compare</span></button>
    <button id="indicators" title="Chart indicators">${icon('chart-no-axes-combined',17)}<span>Indicators</span></button>
    <button id="chartRisk" title="Performance and risk">${icon('activity',16)}<span>Risk</span></button>
    <span class="v-divider"></span>${button('chartMore','Chart options','ellipsis','icon-button',20)}
    ${button('expandChart','Expand chart','maximize','icon-button',18)}`;
  id('periods').innerHTML=ranges.map(p=>`<button data-range="${p}">${p}</button>`).join('');
  id('plotTools').innerHTML=`<button class="reset-view" hidden id="resetZoom">${icon('rotate-ccw',14)} Reset</button>
    <div class="switch-mode">${button('candle','Candlesticks','candlestick-chart')}${button('line','Line chart','chart-line')}${button('area','Area chart','chart-area')}</div>
    <span class="v-divider"></span>${button('priceAlert','Create price alert','bell-plus','icon-button')}`;
  function chooseRange(p) {
    period=p;
    const a=bars();
    const d=new Date(a.at(-1)[0]+'T00:00:00Z');
    if(p==='YTD')d.setUTCMonth(0,1);
    else if(p.endsWith('Y'))d.setUTCFullYear(d.getUTCFullYear()-parseInt(p));
    else if(p.endsWith('M')){
      const day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-parseInt(p));
      d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));
    }
    end=a.length;
    start=p==='All'?0:a.findIndex(q=>q[0]>=d.toISOString().slice(0,10));
    draw();
  }
  function setSymbol(s) {
    symbol=s;compare=null;id('chartRisk').hidden=s==='US10Y';
    chooseRange(period||initialRange);
  }
  function setMode(m) {mode=m;compare=null;draw();}
  id('candle').onclick=()=>setMode('candles');
  id('line').onclick=()=>setMode('line');
  id('area').onclick=()=>setMode('area');
  id('chartRisk').onclick=()=>showRisk(symbol,shown(),data.SPX.bars);
  id('priceAlert').onclick=()=>showAlerts(symbol);
  id('resetZoom').onclick=()=>chooseRange(initialRange);
  id('periods').onclick=e=>{if(e.target.dataset.range)chooseRange(e.target.dataset.range);};
  id('compare').onclick=()=>{
    if(compare){compare=null;draw();return;}
    search({title:'Compare with '+symbol,action:s=>{compare=s;draw();window.MarketDesk.refresh(s);},filter:s=>s!==symbol,all:false});
  };
  id('indicators').onclick=e=>{
    popup(e.currentTarget,'<div class="md-group">Daily indicators</div>'+Object.entries(studies).map(([key,[name,c]])=>
      `<button data-value="${key}" role="menuitemcheckbox" aria-checked="${!!enabled[key]}" ${compare&&key!=='volume'?'disabled':''}>
        <span style="width:10px;height:3px;background:${c}"></span>${name}${enabled[key]?icon('check',15):''}</button>`).join('')+
        (compare?'<div class="md-note" style="padding:8px">Moving averages are hidden<br>during comparison.</div>':''),k=>{
      enabled[k]=!enabled[k];save('indicators',enabled);draw();
    });
  };
  function expand(){
    const full=panel.classList.toggle('expanded');
    const b=id('expandChart');
    document.body.classList.toggle('chart-open',full);
    b.innerHTML=icon(full?'minimize':'maximize',18);
    b.title=full?'Exit expanded view':'Expand chart';
    b.setAttribute('aria-label',b.title);
  }
  id('expandChart').onclick=expand;
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!Terminal.dialog.open&&panel.classList.contains('expanded'))expand();});
  id('chartMore').onclick=e=>{
    const rows=[['risk','activity','Performance & risk'],['csv','download','Export '+symbol+' CSV'],['reset','rotate-ccw','Reset chart'],['source','database','Data sources']];
    if(symbol==='US10Y'||id('chartRisk').offsetWidth)rows.shift();
    if(Terminal.equity(symbol))rows.push(['quote','calculator','Use price in valuation'],['filings','landmark','View SEC filings']);
    popup(e.currentTarget,rows.map(([key,i,label])=>`<button data-value="${key}">${icon(i,16)}${label}</button>`).join(''),key=>{
      if(key==='reset'){compare=null;mode='candles';chooseRange(initialRange);}
      if(key==='source')id('dataSource').click();
      if(key==='risk')showRisk(symbol,shown(),data.SPX.bars);
      if(key==='quote')location.href='valuation.html?quote='+symbol;
      if(key==='filings')location.href='valuation.html?issuer='+symbol+'#filings';
      if(key==='csv'){
        const lines=['Date,Open,High,Low,Close,Volume',...shown().map(r=>r.join(','))];
        const link=document.createElement('a');
        link.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/csv'}));
        link.download=symbol+'-'+bars()[start][0]+'-'+bars()[end-1][0]+'.csv';
        link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      }
    });
  };
  const round=v=>Math.round(v*10)/10;
  const path=(vs,x,y)=>vs.map((v,i)=>v==null?'':(i===0||vs[i-1]==null?'M':'L')+round(x(i))+' '+round(y(v))).join('');
  const short=v=>v>=1e9?num(v/1e9,2)+'B':v>=1e6?num(v/1e6,1)+'M':v>=1e3?num(v/1e3,1)+'K':num(v,0);
  function average(length){
    const a=bars();let sum=0;
    const values=[];
    for(let i=Math.max(0,start-length+1);i<end;i++){
      sum+=Math.round(a[i][4]*1e6);
      if(i>=start){
        values.push(i<length-1?null:sum/(length*1e6));
        if(i>=length-1)sum-=Math.round(a[i-length+1][4]*1e6);
      }
    }
    return values;
  }
  function nice(interval) {
    const exp=10**Math.floor(Math.log10(interval));
    return [1,1.5,2,2.5,3,4,5,6,8,10].find(n=>n*exp>=interval)*exp;
  }
  function draw(){
    if(!symbol)return;
    const w=plot.clientWidth,h=plot.clientHeight;
    if(w<80||h<80)return;
    conceal();
    Array.from(id('periods').children).forEach(b=>b.setAttribute('aria-pressed',b.dataset.range===period));
    id('resetZoom').hidden=!!period;
    id('compare').innerHTML=compare?icon('x',16)+' '+compare:icon('circle-plus',16)+'<span>Compare</span>';
    id('compare').classList.toggle('comparing',!!compare);
    ['candle','line','area'].forEach(m=>id(m).setAttribute('aria-pressed',m===(compare?'line':mode==='candles'?'candle':mode)));
    const a=shown(),n=a.length;
    const candle=mode==='candles'&&!compare;
    const volume=enabled.volume&&a.some(r=>r[5]>0);
    const left=w<520?9:18,right=w-(symbol==='BTCUSD'||['NDX','DJI'].includes(symbol)?85:70),bottom=h-30;
    const step=(right-left)/(n+Math.max(1.2,n*.024));
    const x=i=>left+step*(i+.55);
    const prices=a.map(r=>r[4]);
    let lines=Object.keys(studies).filter(k=>enabled[k]&&k!=='volume'&&!compare).map(k=>({name:studies[k][0],color:studies[k][1],values:average(+k)}));
    const main={name:symbol,color:blue,values:prices};
    let peak=candle?a.map(r=>r[2]):prices,low=candle?a.map(r=>r[3]):prices;
    if(compare){
      const ref=new Map(data[compare].bars.map(q=>[q[0],q[4]]));
      const other=a.map(q=>ref.get(q[0]));
      const base=other.findIndex(Boolean);
      if(base<0){compare=null;toast('No shared dates in this range.');return draw();}
      let prev;
      main.values=prices.map((v,i)=>i<base?null:(v/prices[base]-1)*100);
      lines=[main,{name:compare,color:amber,values:other.map((v,i)=>{
        if(v)prev=v;
        return i<base?null:(prev/other[base]-1)*100;
      })}];peak=low=main.values.filter(Number.isFinite);
    }
    const ext=lines.flatMap(s=>s.values).filter(Number.isFinite);
    const high=Math.max(...peak,...ext),min=Math.min(...low,...ext);
    const span=high-min||Math.max(.001,high*.01);
    const top=lines.length||volume?38:14,baseY=bottom-(volume?Math.max(42,bottom*.2):12);
    const y=v=>top+(high-v)/span*(baseY-top);
    const value=p=>high-(p-top)*span/(baseY-top);
    const format=v=>compare?num(v,2)+'%':num(v,digits(symbol));
    const latest=(compare?main.values:prices).at(-1);
    const lastColor=compare||!candle?blue:latest>=(prices.at(-2)??a[0][1])?green:red;
    const lastY=y(latest);
    const out=[];
    const tick=nice((value(0)-value(bottom))/Math.max(5,(bottom/42)));
    for(let v=Math.ceil(value(bottom-6)/tick)*tick;v<value(8);v+=tick){
      const py=round(y(v));
      out.push(`<path d="M${left} ${py}H${right}" class="grid-line"/>`);
      if(Math.abs(py-lastY)>18)out.push(`<text x="${right+10}" y="${py+4}">${format(Math.abs(v)<1e-8?0:v)}</text>`);
    }
    let lastX=-100;
    const months=n>90, stride=Math.ceil(n/(Math.max(1,(right-left)/84)));
    for(let i=0;i<n;i++){
      const d=a[i][0],prev=bars()[start+i-1]?.[0],px=round(x(i));
      if(months?(prev?.slice(0,7)===d.slice(0,7)):(i%stride!==0))continue;
      if(px-lastX<54||px>right-7)continue;
      const label=months?d.slice(5,7)==='01'?d.slice(0,4):new Date(d).toLocaleDateString('en-US',{month:'short',timeZone:'UTC'}):date(d,false);
      const tx=Math.max(px,months?20:31);
      out.push(`<path class="grid-line" d="M${px} 6V${bottom}"/><text x="${tx}" y="${h-9}" text-anchor="middle">${label}</text>`);
      lastX=px;
    }
    out.push(`<path d="M${left} ${bottom}H${right}" class="grid-line"/>`);
    const maxVol=Math.max(...a.map(q=>q[5]));
    const body=Math.max(.65,Math.min(24,step*.72)),vWidth=Math.min(step*.78,28);
    a.forEach((q,i)=>{
      const [,o,hi,lo,c,vol]=q,px=round(x(i)),col=c>=o?green:red;
      if(volume){
        const vh=round(vol/maxVol*bottom*.18);
        out.push(`<rect x="${round(px-vWidth/2)}" y="${bottom-vh}" width="${round(vWidth)}" height="${vh}" fill="${col}" opacity=".48"/>`);
      }
      if(candle){
        out.push(`<path stroke="${col}" d="M${px} ${round(y(hi))}V${round(y(lo))}"/><rect x="${round(px-body/2)}" y="${round(y(Math.max(o,c)))}" width="${round(body)}" height="${Math.max(1.1,round(Math.abs(y(o)-y(c))))}" fill="${col}"/>`);
      }
    });
    if(!candle&&!compare){
      const d=path(prices,x,y);
      if(mode==='area')out.push(`<defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${blue}" stop-opacity=".33"/><stop offset="1" stop-color="${blue}" stop-opacity=".01"/></linearGradient></defs><path fill="url(#fill)" d="${d}V${bottom}H${x(0)}Z"/>`);
      out.push(`<path d="${d}" stroke="${blue}" stroke-linejoin="round" stroke-width="2" fill="none"/>`);
    }
    for(const row of lines)out.push(`<path d="${path(row.values,x,y)}" stroke="${row.color}" stroke-width="${compare?2:1.6}" fill="none" stroke-linejoin="round"/>`);
    const ty=round(lastY);
    out.push(`<path d="M${left} ${ty}H${right}" stroke="${lastColor}" stroke-width="1" opacity=".83" stroke-dasharray="4 3"/>
      <rect x="${right+1}" y="${ty-10}" rx="3" width="${w-right-4}" height="20" fill="${lastColor}"/>
      <text class="last-price" x="${(w+right)/2}" y="${ty+4}" text-anchor="middle">${format(latest)}</text>`);
    svg.setAttribute('aria-label',symbol+' daily '+(compare?'relative return vs '+compare:views[mode][0])+' · '+a[0][0]+' – '+a.at(-1)[0]);
    svg.innerHTML=out.join('');
    frame={x,y,value,format,a,lines,bottom,right,left,step,volume};
    legend(n-1);
  }
  function legend(i){
    const {lines,format,a,volume}=frame;
    id('studyLegend').innerHTML=lines.map(line=>`<span style="color:${line.color}"><i></i>${line.name} <b>${line.values[i]!=null?format(line.values[i]):'—'}</b></span>`).join('')+
      (volume?`<span>Vol <b>${short(a[i][5])}</b></span>`:'');
  }
  function inspect(i,py){
    const {x,y,a,value,format,bottom,right}=frame;
    if(i<0||i>=a.length)return conceal();
    cursor=i;
    const [d,o,h,l,c,v]=a[i],px=x(i);
    if(py==null)py=y(compare?frame.lines[0].values[i]||0:c);
    py=Math.min(bottom,Math.max(10,py));
    id('crosshair').hidden=false;
    id('crossV').style.left=px+'px';
    id('crossH').style.top=py+'px';
    id('crossValue').style.top=py+'px';
    id('crossValue').textContent=format(value(py));
    id('crossDate').style.left=Math.max(55,Math.min(right-50,px))+'px';
    id('crossDate').textContent=date(d);
    id('crossData').innerHTML=[['Open',o],['High',h],['Low',l],['Close',c],['Volume',v]].map(([k,n])=>`<div>${k}<b>${k==='Volume'?v?short(v):'—':price(symbol,n)}</b></div>`).join('');
    id('crossData').style.left=(px>right*.5?15:Math.max(right-177,px+12))+'px';
    legend(i);
  }
  function conceal(){id('crosshair').hidden=true;cursor=null;if(frame)legend(frame.a.length-1);}
  function move(at,n){
    start=Math.max(0,Math.min(bars().length-n,Math.round(at)));end=start+n;period=null;draw();
  }
  function zoom(factor,anchor=1){
    const count=end-start;
    const n=Math.max(6,Math.min(bars().length,Math.round(count*factor)));
    move(start+(count-n)*anchor,n);
  }
  plot.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!e.metaKey&&!panel.classList.contains('expanded')&&document.activeElement!==plot)return;
    e.preventDefault();
    const ratio=Math.min(1,Math.max(0,(e.clientX-plot.getBoundingClientRect().left-frame.left)/(frame.right-frame.left)));
    zoom(e.deltaY>0?1.2:.8,ratio);
  },{passive:false});
  plot.onpointerdown=e=>{
    if(e.button!==0)return;
    plot.setPointerCapture(e.pointerId);
    drag={x:e.clientX,start};
  };
  plot.onpointermove=e=>{
    if(!frame)return;
    if(drag&&Math.abs(e.clientX-drag.x)>5){
      move(drag.start-(e.clientX-drag.x)/frame.step,end-start);return;
    }
    const rect=plot.getBoundingClientRect(),px=e.clientX-rect.left;
    inspect(Math.floor((px-frame.left)/frame.step),e.clientY-rect.top);
  };
  plot.onpointerup=e=>{
    if(e.pointerType==='touch'&&drag&&Math.abs(e.clientX-drag.x)<=5){
      const box=plot.getBoundingClientRect();
      inspect(Math.floor((e.clientX-box.left-frame.left)/frame.step),e.clientY-box.top);
    }
  };
  plot.onlostpointercapture=()=>{drag=null;};
  plot.onpointerleave=e=>{if(e.pointerType!=='touch')conceal();};
  plot.onblur=conceal;
  plot.ondblclick=()=>chooseRange(initialRange);
  plot.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();inspect(Math.min(frame.a.length-1,Math.max(0,(cursor??frame.a.length-1)+(e.key==='ArrowRight'?1:-1))));
    }
    if(e.key==='+'||e.key==='=')zoom(.8);
    if(e.key==='-')zoom(1.2);
    if(e.key==='Home'){e.preventDefault();chooseRange(initialRange);}
    if(e.key==='Escape')conceal();
  };
  new ResizeObserver(draw).observe(plot);
  return {setSymbol,update(s){
    if(symbol===s&&period)chooseRange(period);
    else if(symbol===s||compare===s){if(end>bars().length)move(start,end-start);else draw();}
  }};
}

// Unadjusted price returns. Beta uses paired returns between consecutive
// common dates, so weekends in BTC do not shift the SPX observations.
function priceRisk(bars,benchmark,annualizer=252) {
  if(bars.length<2||bars.some(b=>!Number.isFinite(b[4])||b[4]<=0))return null;
  const closes=bars.map(b=>b[4]);
  const returns=a=>a.slice(1).map((v,i)=>v/a[i]-1);
  const mean=a=>a.reduce((n,x)=>n+x,0)/a.length;
  const moves=returns(closes),avg=mean(moves);
  let peak=closes[0];
  const underwater=closes.map(c=>{peak=Math.max(peak,c);return 100*(c/peak-1);});
  const ref=new Map(benchmark.map(b=>[b[0],b[4]]));
  const paired=bars.filter(b=>ref.get(b[0])>0);
  const x=returns(paired.map(b=>ref.get(b[0]))),y=returns(paired.map(b=>b[4]));
  const mx=mean(x),my=mean(y);
  const ss=x.reduce((t,v)=>t+(v-mx)**2,0);
  return {
    change:100*(closes.at(-1)/closes[0]-1),
    underwater,drawdown:Math.min(...underwater),
    volatility:moves.length>1?100*Math.sqrt(annualizer*moves.reduce((t,v)=>t+(v-avg)**2,0)/(moves.length-1)):null,
    beta:x.length>=2&&ss>0?x.reduce((t,v,i)=>t+(v-mx)*(y[i]-my),0)/ss:null,
    count:x.length
  };
}
if(typeof module!=='undefined')module.exports={priceRisk};

function showRisk(symbol,bars,spx){
  const {num,esc,price,date,modal,dir,pct}=Terminal;
  const yearly=symbol==='BTCUSD'?365:252;
  const r=priceRisk(bars,spx,yearly);
  if(!r){Terminal.toast('Select a longer range to calculate risk.');return;}
  const path=r.underwater.map((v,i)=>(i===0?'M':'L')+(i*400/(bars.length-1)).toFixed(2)+' '+(v*89/(r.drawdown||-1)).toFixed(2)).join('');
  const range=date(bars[0][0])+' – '+date(bars.at(-1)[0]);
  modal(symbol+' · Performance & risk',`<div class="md-form">
    <div class="md-note">${range} · ${bars.length} sessions</div>
    <div class="md-pair risk-stats">
      <div>Price return<b class="${dir(r.change)}">${pct(r.change)}</b></div>
      <div>Annualized volatility<b>${r.volatility==null?'—':num(r.volatility)+'%'}</b></div>
      <div>Maximum drawdown<b class="loss">${num(r.drawdown)}%</b></div>
      <div>Beta vs. S&amp;P 500<b>${num(r.beta)}</b></div>
    </div>
    <div>Drawdown from running high</div>
    <div class="drawdown">
      <svg viewBox="0 -4 400 100" width="100%" role="img" aria-label="Drawdown series from zero to ${num(r.drawdown)} percent">
        <path d="M0 0H400" stroke="#4b5768"/>
        <path d="${path}V0H0Z" fill="#fa5a6c22"/>
        <path d="${path}" fill="none" stroke="#ff6278" stroke-linejoin="round" stroke-width="1.5"/>
      </svg>
      <div><span>${date(bars[0][0])}</span><span>${date(bars.at(-1)[0])}</span></div>
    </div>
    <div class="md-note">Based on the visible daily closes, excluding dividends. The last session may be partial. Volatility uses sample standard deviation and ${yearly} sessions per year. Beta uses ${r.count} paired returns between common dates.</div>
    </div>`);
}
