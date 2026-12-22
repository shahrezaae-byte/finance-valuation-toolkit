'use strict';
const Tracker=(()=>{
  const metrics=['Diluted EPS','Basic EPS','Adjusted EPS','EPS as supplied','Net income','Revenue'];
  const key=r=>JSON.stringify([r.company.trim().toLowerCase(),r.metric,r.units.trim().toLowerCase()]);
  const id=r=>key(r)+'/'+r.t;
  function valid(list) {
    const str=(s,n)=>typeof s==='string' && s.trim().length>0 && s.length<=n;
    return Array.isArray(list) && list.length<=500 && list.every(r=>r && Object.keys(r).length===7 &&
      str(r.company,90) && str(r.units,60) && str(r.saved,30) && metrics.includes(r.metric) &&
      Number.isInteger(r.t) && r.t>=4000 && r.t<40000 &&
      Number.isFinite(r.estimate) && (r.actual===null||Number.isFinite(r.actual))) &&
      new Set(list.map(id)).size===list.length;
  }
  function surprise(r) {
    if (r.actual===null) return {label:'Pending',delta:null,pct:null};
    const delta=r.actual-r.estimate;
    return {delta,pct:r.estimate===0?null:100*delta/Math.abs(r.estimate),
      label:Math.abs(delta)<1e-10?'Met':delta>0?'Beat':'Miss'};
  }
  function summarize(list) {
    const groups=new Map();
    for (const r of list) {
      const k=key(r);
      if (!groups.has(k)) groups.set(k,{row:r,n:0,pending:0,beats:0,misses:0,abs:0,bias:0});
      const s=groups.get(k), diff=surprise(r);
      if (diff.delta===null) {s.pending++;continue;}
      s.n++;
      if (diff.label==='Beat') s.beats++;
      if (diff.label==='Miss') s.misses++;
      s.abs+=Math.abs(diff.delta);
      s.bias+=diff.delta;
    }
    return [...groups.values()].map(s=>({...s,mae:s.n?s.abs/s.n:null,bias:s.n?s.bias/s.n:null}));
  }
  function match(list,reports) {
    const actuals=new Map(reports.map(r=>[id(r),r.actual]));
    return list.map(r=>r.actual===null && actuals.has(id(r))?{...r,actual:actuals.get(id(r))}:r);
  }
  return {valid,id,match,surprise,summarize};
})();
if (typeof module!=='undefined') module.exports=Tracker;
else (()=>{
  let log=[];
  const show=x=>x==null?'—':x.toLocaleString('en-US',{maximumFractionDigits:5});
  const say=text=>{$('logMessage').textContent=text;};
  function columns(id,head,body) {
    const table=document.createElement('table');
    const draw=(section,row,tag)=>{
      const tr=section.insertRow();
      for (const item of row) {
        const cell=document.createElement(tag);
        cell.append(item);
        tr.append(cell);
      }
    };
    draw(table.createTHead(),head,'th');
    const tbody=table.createTBody();
    for (const row of body) draw(tbody,row,'td');
    const scroll=document.createElement('div');
    scroll.className='scroll';
    scroll.append(table);
    $(id).replaceChildren(scroll);
  }
  function paint() {
    if (!log.length) {
      $('logTable').textContent='No saved forecasts yet.';
      $('logSummary').replaceChildren();
      return;
    }
    const detail=log.map((r,i)=>{
      const input=document.createElement('input');
      input.type='number'; input.step='any'; input.value=r.actual??'';
      input.placeholder='Pending';
      input.setAttribute('aria-label','Actual '+r.company+' '+E.label(r.t)+' '+r.metric);
      input.onchange=()=>{
        if (input.validity.badInput) {input.value=r.actual??'';return;}
        r.actual=input.value===''?null:input.valueAsNumber;
        paint(); saveLog(); say('Actual updated.');
      };
      const remove=document.createElement('button');
      remove.textContent='Remove';
      remove.onclick=()=>{
        if (confirm('Remove this forecast and actual?')) {log.splice(i,1);paint();saveLog();say('Forecast removed.');}
      };
      const s=Tracker.surprise(r);
      return [r.company,E.label(r.t),r.metric,r.units,show(r.estimate),input,show(s.delta),
        s.pct===null?'—':show(s.pct)+'%',s.label,r.saved.slice(0,10),remove];
    });
    columns('logTable',['Company','Quarter','Measure','Units','Forecast','Actual','Difference','Surprise','Result','Saved UTC','Edit'],detail);
    columns('logSummary',['Company','Measure','Units','Scored','Pending','Beats','Misses','MAE','Bias'],
      Tracker.summarize(log).map(s=>[s.row.company,s.row.metric,s.row.units,s.n,s.pending,s.beats,s.misses,show(s.mae),show(s.bias)]));
  }
  const saveLog=LocalModel.attach('earnings-tracker',()=>log,data=>{log=data;paint();say('');},Tracker.valid);
  function add(r) {
    r.saved=new Date().toISOString();
    if (log.some(x=>Tracker.id(x)===Tracker.id(r))) return say('Already tracked. Enter the actual on the existing row.');
    if (!Tracker.valid([...log,r])) return say('Enter a company, units and valid fiscal quarter. Limit 500 entries.');
    log.unshift(r);
    paint();saveLog();say('Forecast saved for '+r.company+' · '+E.label(r.t)+'.');
    return true;
  }
  const context=k=>({company:$('company').value.trim(),units:$('units').value.trim(),metric:nameOf(k)});
  $('lockForecast').onclick=()=>{
    if (!forecasts) return;
    add({...context(selected),t:rows.at(-1).t+1,estimate:forecasts[selected].point,actual:null});
    $('tracker').scrollIntoView();
  };
  $('manualForecast').onsubmit=e=>{
    e.preventDefault();
    try {
      if (add({company:$('logName').value.trim(),units:$('logUnits').value.trim(),metric:$('logMetric').value,
        t:E.period($('logPeriod').value),estimate:$('logEstimate').valueAsNumber,
        actual:$('logActual').value===''?null:$('logActual').valueAsNumber})) {
        for (const id of ['logPeriod','logActual','logEstimate']) $(id).value='';
      }
    } catch(err) {say(err.message);}
  };
  $('match').onclick=()=>{
    if (!forecasts) return say('Calculate the updated quarterly history first.');
    const reports=rows.flatMap(row=>Object.keys(forecasts).map(k=>({...context(k),t:row.t,actual:row[k]})));
    const next=Tracker.match(log,reports);
    const count=next.filter((r,i)=>r!==log[i]).length;
    if (!count) return say('No matching pending rows. Check company, units, fiscal quarter and EPS basis.');
    log=next; paint(); saveLog();say(count+' actuals matched. Existing reported results were preserved.');
  };
  paint();
})();
