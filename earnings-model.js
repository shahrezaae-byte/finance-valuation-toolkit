// All calculations use fiscal quarters. No external data or time-dependent inputs.
const Earnings = (() => {
  'use strict';
  const sample = `Quarter,Revenue,Net Income,Diluted EPS
2025 Q1,26044,14881,0.60
2025 Q2,30040,16599,0.67
2025 Q3,35082,19309,0.78
2025 Q4,39331,22091,0.89
2026 Q1,44062,18775,0.76
2026 Q2,46743,26422,1.08
2026 Q3,57006,31910,1.30
2026 Q4,68127,42960,1.76
2027 Q1,81615,58321,2.39
2027 Q2,96221,59688,2.46
2027 Q3,115844,65287,2.70`;
  const metrics = {eps:'EPS', income:'Net income', revenue:'Revenue'};
  const aliases = {
    quarter:['quarter','period','fiscalquarter','fiscalperiod','fiscalyearquarter'],
    revenue:['revenue','revenues','totalrevenue','sales','netsales'],
    income:['income','netincome','netprofit','netearnings','netincomeloss'],
    eps:['eps','dilutedeps','epsdiluted','earningspershare','dilutedearningspershare','gaapeps','gaapdilutedeps']
  };

  function period(value) {
    const s = value.toUpperCase().replace(/[\s_\-/]/g,'');
    const first = /^(?:FY)?(\d{4})Q([1-4])$/.exec(s);
    const last = /^Q([1-4])(?:FY)?(\d{4})$/.exec(s);
    if (!first && !last) throw Error('Use fiscal quarters such as 2025 Q1 or Q1 FY2025.');
    return first ? 4 * Number(first[1]) + Number(first[2]) - 1 :
      4 * Number(last[2]) + Number(last[1]) - 1;
  }
  function label(t) {
    return 'FY' + Math.floor(t/4) + ' Q' + (t%4 + 1);
  }

  function amount(value) {
    let s = value.trim().replaceAll('−','-');
    const loss = s.startsWith('(') && s.endsWith(')');
    if (loss) s = s.slice(1,-1).trim();
    if (!/^(?:[+-]?\$?|\$[+-]?)(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)$/.test(s) ||
        (loss && /[+-]/.test(s))) throw Error('Enter a number using a decimal point. Keep units in the label.');
    const n = Number(s.replace(/[$,]/g,'')) * (loss ? -1 : 1);
    if (!Number.isFinite(n) || Math.abs(n) > 1e18) throw Error('Value outside the supported range.');
    return n;
  }

  // One record per line. Quoted thousands and doubled quotes are supported.
  function fields(line, sep) {
    const out = [];
    let token = '', quoted = false, closed = false;
    for (let i=0; i<line.length; i++) {
      const ch = line[i];
      if (quoted) {
        if (ch !== '"') token += ch;
        else if (line[i+1] === '"') { token += '"'; i++; }
        else { quoted = false; closed = true; }
      } else if (ch === sep) {
        out.push(token.trim()); token = ''; closed = false;
      } else if (ch === '"' && !token.trim() && !closed) quoted = true;
      else if (ch === '"' || (closed && ch.trim())) throw Error('Check the quotation marks.');
      else token += ch;
    }
    if (quoted) throw Error('Close the quoted field on the same line.');
    return [...out,token.trim()];
  }

  function parse(text) {
    if (text.length > 1000000) throw Error('Use a table smaller than 1 MB.');
    const lines = text.replace(/^\uFEFF/,'').split(/\r\n?|\n/).filter(s=>s.trim());
    if (lines.length < 2) throw Error('Include a header and one row per quarter.');
    const sep = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : ',';
    const header = fields(lines[0],sep).map(s=>s.toLowerCase().replace(/[^a-z0-9]/g,''));
    const columns = {};
    for (const [key,names] of Object.entries(aliases)) {
      const indices = header.flatMap((name,i)=>names.includes(name)?[i]:[]);
      if (indices.length > 1) throw Error('Keep just one column for '+(metrics[key] || key)+'.');
      if (indices.length) columns[key] = indices[0];
    }
    if (columns.quarter == null || (columns.eps == null && columns.income == null))
      throw Error('Include Quarter and either EPS or Net Income. Revenue is optional.');
    return lines.slice(1).map((line,i)=>{
      try {
        const values = fields(line,sep);
        if (values.length !== header.length) throw Error('Column count differs from header. Quote amounts containing commas.');
        const row = {t:period(values[columns.quarter])};
        for (const k of Object.keys(metrics)) {
          if (columns[k] == null) continue;
          try { row[k] = amount(values[columns[k]]); }
          catch (e) { throw Error(metrics[k] + ' — ' + e.message); }
        }
        if (row.revenue < 0) throw Error('Revenue must be nonnegative.');
        return row;
      } catch (e) { throw Error('Row '+(i+2)+' · '+e.message); }
    });
  }

  function combine(batches) {
    const rows = batches.flat().sort((a,b)=>a.t-b.t);
    if (!rows.length || rows.length>200) throw Error('Supply 1–200 fiscal quarters.');
    for (const [i,row] of rows.entries()) {
      if (Object.keys(metrics).some(k=>(row[k] == null) !== (rows[0][k] == null)))
        throw Error('Use the same metrics for every quarter and file.');
      if (!i) continue;
      const next = rows[i-1].t+1;
      if (row.t < next) throw Error('Duplicate '+label(row.t)+'. Include only one record per quarter.');
      if (row.t !== next) throw Error('Missing '+label(next)+'. Use consecutive quarterly results.');
    }
    return rows;
  }
  function csv(rows) {
    const keys = Object.keys(metrics).filter(k=>rows[0][k]!=null);
    return [['Quarter',...keys.map(k=>metrics[k])],...rows.map(row=>[label(row.t),...keys.map(k=>row[k].toLocaleString('en-US',{useGrouping:false,maximumSignificantDigits:17}))])]
      .map(r=>r.join(',')).join('\n');
  }

  function median(numbers) {
    const x = [...numbers].sort((a,b)=>a-b);
    return (x[Math.floor(x.length/2)] + x[Math.floor((x.length-1)/2)])/2;
  }
  function estimate(x, key) {
    const n = x.length;
    const drift = median(x.slice(-3).map((v,i)=>v-x[n-4+i]));
    const changes = [];
    for (let i=Math.max(4,n-4); i<n; i++) changes.push(x[i]-x[i-4]);
    const recent = x[n-1] + drift;
    const seasonal = x[n-4] + (changes.length ? median(changes) : 0);
    const point = (recent + seasonal)/2;
    return {recent,seasonal,point:key==='revenue' ? Math.max(0,point) : point};
  }
  function analyze(rows) {
    if (rows.length < 4) throw Error('Add at least four consecutive quarters. Eight or more enable an error range.');
    const result = {};
    for (const key of Object.keys(metrics)) {
      if (rows[0][key] == null) continue;
      const series = rows.map(row=>row[key]);
      const tests = [];
      for (let i=Math.max(4,series.length-8); i<series.length; i++) {
        const prediction = estimate(series.slice(0,i), key).point;
        tests.push({t:rows[i].t, actual:series[i], prediction, error:Math.abs(series[i]-prediction),
          baseline:Math.abs(series[i]-series[i-1])});
      }
      const mean = k=>tests.length ? tests.reduce((sum,p)=>sum+p[k],0)/tests.length : null;
      const forecast = estimate(series,key);
      const mae = mean('error');
      const low = forecast.point - mae;
      const band = tests.length>=4 ? [key==='revenue'?Math.max(0,low):low,forecast.point+mae] : null;
      result[key] = {...forecast,tests,mae,benchmark:mean('baseline'),band,series};
    }
    return result;
  }
  return {sample,metrics,label,period,parse,combine,csv,analyze};
})();
if (typeof module !== 'undefined') module.exports = Earnings;
