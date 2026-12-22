'use strict';
const assert=require('node:assert/strict');
const F=require('./model');
const R=require('./analysis');
const T=require('./tracker');
const SEC=require('./filings');
const Workbook=require('./workbook');
const {reader,createServer}=require('./server');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' differs from '+b);
const a={revenue:1000,growth:0,margin:20,tax:25,da:0,capex:0,nwc:0,wacc:10,manual:true,terminalGrowth:0,
  cash:100,debt:200,shares:100,preferred:0,leases:0,minority:0,claims:0,investments:0,
  beta:1.2,riskFree:4,premium:5,debtCost:6,debtWeight:20};
const t={netIncome:100,ebitda:200};
const b={cash:100,receivables:100,inventory:50,otherCurrentAssets:50,payables:80,
  currentDebt:50,otherCurrentLiabilities:20,longDebt:150};
const state={active:'Base',common:a,target:t,cases:[a,a,a],research:R.defaults,meta:{name:'=Example <script>',notes:'a & b',units:'USD',period:'FY'}};
for (const growth of [-25,0,12,150]) {
  const model={...a,growth,claims:12,investments:55,manual:false};
  const x=F.value(model);
  const rev=R.reverse(model,x.perShare);
  near(rev.growth,growth);
  near(rev.ev,x.ev);
  near(rev.price,x.perShare);
}
assert.throws(()=>R.reverse(a,0));
assert.throws(()=>R.reverse({...a,cash:10000},1),/No implied/);
const ranges={growthBand:0,marginBand:0,rateBand:0,terminalBand:0,seed:42};
const flat=R.simulate(a,10,ranges);
near(flat.median,14);
near(flat.mean,14);
assert.equal(flat.above,100);
assert.equal(flat.bins.length,1);
const sim=R.simulate(a,14,R.defaults.ranges);
assert.equal(sim.draws.length,10000);
assert.equal(sim.bins.reduce((n,b)=>n+b.count,0),10000);
assert.ok(sim.p10<sim.median&&sim.p90>sim.median);
assert.deepEqual(R.simulate(a,14,R.defaults.ranges).bins,sim.bins);
assert.throws(()=>R.simulate(a,10,{...ranges,marginBand:20}),/cash flow/);
assert.throws(()=>R.simulate(a,10,{...ranges,rateBand:10}),/WACC/);
assert.throws(()=>R.simulate(a,10,{...ranges,seed:2.5}),/integer/);

const params={entry:5,exit:5,leverage:2,coupon:0,sweep:100,fees:0};
const d=R.lbo(a,200,params);
near(d.sponsor,600);
near(d.paid,400);
near(d.debt,0);
near(d.cash,350);
near(d.moic,2.25);
near(d.irr,100*(2.25**0.2-1));
assert.deepEqual(d.rows.map(y=>y.payment),[150,150,100,0,0]);
const levered=R.lbo(a,200,{...params,coupon:10,sweep:50});
near(levered.rows[0].tax,40);
near(levered.rows[0].payment,60);
near(levered.rows[1].interest,34);
near(levered.debt+levered.paid,levered.financing);
assert.equal(R.lbo({...a,margin:-2,da:4,capex:6},200,params).irr,null);
assert.throws(()=>R.lbo(a,200,{...params,leverage:5}),/equity/);
const p={buyerIncome:100,buyerShares:100,buyerPrice:10,premium:0,stock:100,borrow:0,interest:5,cashYield:4,synergy:0,amortization:0};
near(R.merger(a,100,10,p).change,0);
const merger=R.merger(a,60,10,{...p,stock:25,borrow:50});
near(merger.cash,250);
near(merger.interest,25);
near(merger.lost,10);
near(merger.after,133.75/125);
near(R.merger(a,60,10,{...p,stock:25,borrow:50,synergy:merger.breakEven}).change,0);
assert.equal(R.merger(a,60,10,{...p,buyerIncome:-10}).change,null);
assert.throws(()=>R.merger(a,100,10,{...p,borrow:2}),/stock/);
const healthy=R.health(a,b,t,R.defaults.health);
near(healthy.current,2);
near(healthy.leverage,0.5);
assert.deepEqual(healthy.checks.map(x=>x[1]),[false,false,false]);
const stress=R.health(a,{...b,currentDebt:950},{...t,netIncome:5},R.defaults.health);
assert.deepEqual(stress.checks.map(x=>x[1]),[true,true,true]);
assert.equal(R.health(a,b,{...t,ebitda:0},R.defaults.health).checks[1][1],true);
assert.equal(R.health(a,{...b,inventory:null},t,R.defaults.health).current,null);
const plan=R.allocation(a,100,10,R.defaults.plan);
near(plan.remaining,0);near(plan.debt,180);near(plan.retired,3);near(plan.profit,4.2);
near(plan.savings,.9);near(plan.economic,1.2);near(plan.after,105.1/97);
assert.throws(()=>R.allocation(a,100,10,{...R.defaults.plan,budget:50}),/exceed/);
assert.throws(()=>R.allocation(a,100,.01,R.defaults.plan),/shares/);

const row={company:'Example',metric:'Basic EPS',units:'USD',t:8100,estimate:-.4,actual:null,saved:'2026-01-01'};
assert.ok(T.valid([row]));
assert.ok(!T.valid([row,row]));
const logs=T.match([row],[{...row,actual:-.3}]);
near(T.surprise(logs[0]).pct,25);
assert.equal(T.surprise({...row,actual:1,estimate:0}).pct,null);
assert.equal(T.match(logs,[{...row,actual:-.1}])[0].actual,-.3);
assert.equal(T.match([row],[{...row,metric:'Adjusted EPS',actual:2}])[0].actual,null);
const stats=T.summarize([...logs,{...row,t:8101,actual:-.5},{...row,t:8102},{...row,units:'CAD'}]);
assert.equal(stats.length,2);
near(stats[0].mae,.1);near(stats[0].bias,0);
assert.equal(stats[0].pending,1);
assert.equal(stats[1].mae,null);

// Synthetic Company Facts fixture with a later amendment, a quarterly period and separate short borrowings.
const fy={form:'10-K',fp:'FY',start:'2024-01-01',end:'2024-12-31',filed:'2025-02-01',accn:'0000123456-25-000001'};
const amount=(val,other={})=>({...fy,val:val*1e6,...other});
const usd=(...rows)=>({units:{USD:rows}});
const point=val=>usd(amount(val,{start:undefined}));
const facts={
  Revenues:usd(amount(120),amount(150,{form:'10-K/A',filed:'2025-03-01'}),amount(1000,{start:'2024-10-01'}),
    amount(500,{form:'10-Q',filed:'2025-04-02'}),amount(98,{start:'2023-01-01',end:'2023-12-31'})),
  OperatingIncomeLoss:usd(amount(30)),Depreciation:usd(amount(4)),AmortizationOfIntangibleAssets:usd(amount(2)),
  LongTermDebtCurrent:point(12),CommercialPaper:point(5),LongTermDebtNoncurrent:point(22),
  WeightedAverageNumberOfDilutedSharesOutstanding:{units:{shares:[amount(4)]}}
};
const payload={entityName:'Issuer',cik:123456,facts:{'us-gaap':facts}};
const annual=SEC.parse(payload);
assert.equal(annual.reports[0].revenue,150);
const imported=SEC.apply(annual,state);
assert.equal(imported.common.debt,39);
assert.equal(imported.common.shares,4);
assert.equal(imported.common.cash,null);
assert.equal(imported.target.ebitda,36);
assert.equal(imported.research.health.priorSales,98);
assert.equal(imported.research.market.price,null);
assert.equal(imported.cases[1].margin,20);
assert.equal(imported.cases[1].capex,null);
facts.DebtCurrent=point(20);
assert.equal(SEC.apply(SEC.parse(payload),state).common.debt,42);
assert.throws(()=>SEC.parse({}));
assert.throws(()=>SEC.parse({...payload,facts:{'us-gaap':{}}}));

const book=Workbook.build(state);
assert.deepEqual(book.omitted,[]);
const xml=Buffer.from(book.bytes).toString();
assert.ok(xml.startsWith('PK'));
assert.ok(xml.includes('=Example &lt;script&gt;'));
assert.ok(xml.includes('<f>Base!B32</f>'));
assert.ok(xml.includes('<f>B22^(1/5)-1</f>'));
assert.ok(xml.includes('xl/worksheets/sheet8.xml'));
assert.equal(Workbook.build({...state,cases:[{...a,wacc:0},a,a]}).omitted.length,1);
assert.throws(()=>Workbook.build({...state,cases:[a,{...a,wacc:0},a]}),/selected DCF/);

async function serverTests() {
  const hits=[];
  const lookup=reader('Test test@example.invalid',async(url,options)=>{
    hits.push(url);
    assert.ok(options.headers['User-Agent'].includes('test@example.invalid'));
    return {ok:true,json:()=>hits.length===1?{0:{ticker:'ABC',cik_str:123456}}:payload};
  });
  assert.throws(()=>reader('missing email'));
  await assert.rejects(lookup('../bad'));
  const server=createServer(lookup);
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base='http://127.0.0.1:'+server.address().port;
    const headers={'X-Toolkit':'company-facts'};
    assert.equal((await fetch(base+'/server.js')).status,404);
    assert.equal((await fetch(base+'/sec/ABC')).status,403);
    assert.equal((await fetch(base+'/sec/ABC',{headers:{...headers,origin:'https://example.org'}})).status,403);
    assert.equal((await (await fetch(base+'/sec/ABC',{headers})).json()).cik,123456);
    assert.equal((await lookup('123456')).cik,123456);
    assert.equal(hits.length,2);
    assert.equal(hits[1],'https://data.sec.gov/api/xbrl/companyfacts/CIK0000123456.json');
    console.log('Research models, simulation, tracker, Excel and SEC tests passed.');
  } finally {server.close();server.closeAllConnections();}
}
serverTests().catch(e=>{console.error(e);process.exitCode=1;});
