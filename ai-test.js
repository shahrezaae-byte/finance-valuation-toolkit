'use strict';
const assert=require('node:assert/strict');
const M=require('./ai-model');
const Q=require('./ai-feed');
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' vs '+y);
const demo=M.example();
const aligned=M.align(demo);
assert.equal(aligned.symbols.length,12);
assert.equal(aligned.dates.length,100);
const all=M.basket(aligned,aligned.symbols);
const shock=M.assess(all,99);
assert.equal(shock.flags.length,6);
assert.equal(shock.hits,5);
assert.equal(shock.anomalies.length,7);
assert.equal(shock.jumps.length,0);
assert.ok(shock.rows.find(r=>r.symbol==='NVDA').unusual);
assert.equal(M.segments(all,99).length,3);
assert.throws(()=>M.assess(all,61),/63/);
assert.throws(()=>M.basket(aligned,['SPY','AMD','NVDA']));
assert.throws(()=>M.thresholds({...M.defaults,z:0}));
assert.equal(M.thresholds({...M.defaults,z:5}).z,5);
const past=M.assess(all,88);
const cut=M.align(demo.filter(r=>r.date<=aligned.dates[88]));
assert.deepEqual(past,M.assess(M.basket(cut,cut.symbols),88));
const csv=['date,symbol,close,volume',...demo.map(r=>[r.date,r.symbol,r.close,r.volume].join(','))].join('\r\n');
assert.deepEqual(M.parseCSV(csv),demo);
assert.throws(()=>M.align(demo.concat(demo[0])),/Duplicate/);
assert.throws(()=>M.align(demo.slice(1)),/different/);
assert.throws(()=>M.align(demo.filter(r=>r.symbol!=='SPY')),/SPY/);
assert.throws(()=>M.align(demo.filter(r=>r.date<=aligned.dates[61])),/63/);
assert.throws(()=>M.align([{...demo[0],date:'2026-02-30'}]),/weekday/);
assert.throws(()=>M.align([{...demo[0],close:0}]),/positive/);
assert.throws(()=>M.align([{...demo[0],symbol:'=FORMULA'}]),/ticker/);
assert.throws(()=>M.parseCSV('Date,Close\n2023-01-01,123'),/columns/);
assert.throws(()=>M.parseBars('{"symbol":"NVDA","is_gap":true}','NVDA'));
assert.throws(()=>M.parseBars('{"symbol":"AMD"}','NVDA'));

// Flat reference history, then three different price moves with a common volume spike.
const finalDate=aligned.dates.at(-1);
const series=demo.filter(r=>['SPY','NVDA','AMD','META'].includes(r.symbol)).map(r=>{
  const last=r.date===finalDate;
  const lastClose={NVDA:85,AMD:90,META:95,SPY:100};
  return {...r,close:last?lastClose[r.symbol]:100,volume:last?300:100};
});
const test=M.align(series);
const b=M.basket(test,test.symbols);
const result=M.assess(b,99);
near(result.dd,-10); near(result.month,-10);near(result.lead,-10);
near(result.breadth,0);
assert.equal(result.ratio,null);
assert.equal(result.rows[0].z,null);
assert.equal(result.rows[0].volume,3);
assert.equal(result.flags[0].hit,true);
assert.equal(result.flags[3].hit,null);
assert.equal(result.flags[4].hit,true);
assert.equal(result.flags[5].hit,true);
assert.equal(result.anomalies.length,3);
const split=M.align(series.map(r=>r.date===finalDate&&r.symbol==='AMD'?{...r,close:50}:r));
const sb=M.basket(split,split.symbols);
assert.equal(M.assess(sb,98).jumps.length,0);
assert.equal(M.assess(sb,99).jumps[0].symbol,'AMD');
const reports=[{end:'2025-12-31',revenue:110,capex:30,cfo:25,sources:{}},
  {end:'2024-12-31',revenue:100,capex:10,cfo:30,sources:{}}];
const funding=M.spending({reports});
near(funding.salesGrowth,10);near(funding.capexGrowth,200);near(funding.coverage,120);
assert.equal(funding.notes.length,2);
assert.throws(()=>M.spending({reports:reports.slice(1)}));

async function feeds() {
  let requests=0;
  const load=async url=>{
    const ticker=url.split('/').at(-2);
    assert.ok(M.tickers.includes(ticker));
    requests++;
    return {ok:true,text:async()=>demo.filter(x=>x.symbol===ticker).map(x=>
      JSON.stringify({...x,timestamp:x.date+'T04:00:00Z',is_gap:false})).join('\n')};
  };
  assert.deepEqual(await Q.refresh(load),demo);
  assert.equal(requests,13);
  await assert.rejects(Q.refresh(async()=>({status:429})),/limit/);
  await assert.rejects(Q.refresh(async url=>url.includes('NVDA')?{status:503}:load(url)),/NVDA/);
  console.log('AI market data, equal weights, stress checks, anomalies, replay and spending passed.');
}
feeds().catch(e=>{console.error(e);process.exitCode=1;});
