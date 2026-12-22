const assert=require('node:assert/strict');const m=require('./model.js');
const a={revenue:1000,growth:0,margin:20,tax:25,da:0,capex:0,nwc:0,wacc:10,terminalGrowth:0,cash:100,debt:200,shares:100};
const d=m.forecast(a);assert.ok(Math.abs(d.ev-1500)<1e-8);assert.ok(Math.abs(d.equity-1400)<1e-8);assert.ok(Math.abs(d.perShare-14)<1e-8);assert.equal(d.rows[0].fcf,150);assert.throws(()=>m.forecast({...a,wacc:2,terminalGrowth:2}));assert.throws(()=>m.forecast({...a,shares:0}));assert.throws(()=>m.forecast({...a,revenue:NaN}));
const b={cash:100,receivables:150,inventory:100,otherCurrentAssets:50,ppe:500,otherAssets:100,payables:100,currentDebt:50,otherCurrentLiabilities:50,longDebt:250,otherLiabilities:50,equity:500};assert.equal(m.balance(b).balanced,true);assert.equal(m.balance({...b,equity:499}).difference,1);
const c=m.multiples({ebitda:200,evMultiple:10,netIncome:90,peMultiple:15,cash:100,debt:300,shares:100});assert.equal(c.ev,2000);assert.equal(c.evPerShare,18);assert.equal(c.pePerShare,13.5);

const nv = require('./nvda.js');
const runCase = overrides => nv.run({ ...nv.defaults, ...overrides });
const near = (x,y) => assert.ok(Math.abs(x-y) < 1e-6, x + ' differs from ' + y);
const base = runCase({});
const [reported,stub,fy,fy28] = base.periods;
assert.equal(reported.cfo,122675);
assert.equal(reported.assets,372188);
assert.equal(reported.cfi, reported.capex + reported.investments);
assert.equal(reported.cff, reported.debtFlow + reported.dividends + reported.buybacks + reported.otherFin);
near(fy.sales,423681);
near(fy.ebit,276741);
near(fy.cash,stub.cash);
near(fy.start,10605);
near(fy28.start,fy.cash);
near(fy28.sales,529601.25);
near(stub.net,67657.80724109588);
near(stub.cfo,64490.58876304164);
near(fy28.ufcf,249376.19011339667);
near(base.ev,5020436.609557905);
assert.equal(nv.gaps({...fy28,ar:fy28.ar+1},fy).assets.toFixed(1),'1.0');

const slow = runCase({dso:74});
near(slow.periods[1].net,stub.net);
near(stub.cfo-slow.periods[1].cfo,130000*10/98);
near(slow.periods[1].assets,stub.assets);
const pressure = runCase({q4Margin:68.5,margin:68});
near(stub.net-pressure.periods[1].net,3900*0.83);
assert.ok(pressure.ev < slow.ev && slow.ev < base.ev);
const borrow = runCase({debtFlow:1000});
near(borrow.periods[3].debt,33371);
near(borrow.periods[3].interest-fy28.interest,25);
near(borrow.periods[3].cff-fy28.cff,1000+25*0.83*0.4);
near(borrow.ev,base.ev);
const losses = runCase({margin:5});
assert.equal(losses.periods[3].tax,0);
assert.equal(Math.abs(losses.periods[3].dividends),0);
for (const r of [base,slow,pressure,borrow,losses,runCase({debtFlow:-3000}),runCase({dso:200})]) {
  assert.ok(r.reconciled);
  for (const row of r.periods) near(row.assets,row.liabilities+row.equity);
}
assert.ok(runCase({wacc:11}).ev < base.ev);
assert.ok(runCase({dso:200}).shortfall);
assert.equal(runCase({dso:200}).ev,undefined);
assert.equal(runCase({wacc:3}).ev,undefined);
assert.throws(()=>runCase({debtFlow:-7000}),/repayments/);
assert.throws(()=>runCase({growth:NaN}),/numbers/);
assert.throws(()=>runCase({fade:40}),/growth/);

// A 75/25 market-value mix, 10% cost of equity, 6% coupon and 20% tax.
const capital = {...a, tax:20, debtWeight:25, riskFree:4, premium:5, beta:1.2, debtCost:6};
const cost = m.wacc(capital);
near(cost.equityCost,10);
near(cost.afterTax,4.8);
near(cost.rate,8.7);
near(m.wacc({...capital,debtWeight:0}).rate,10);
near(m.wacc({...capital,debtWeight:100}).rate,4.8);
assert.throws(()=>m.wacc({...capital,debtWeight:101}));
near(m.value(capital).ev,160/0.087);
near(m.value({...capital,manual:true,beta:0}).ev,1600);
assert.ok(m.value({...capital,beta:1.4}).ev < m.value(capital).ev);
assert.throws(()=>m.value({...capital,terminalGrowth:9}));
assert.throws(()=>m.value({...capital,margin:-10}));

const adjustments = {...a,investments:80,preferred:30,minority:25,leases:40,claims:10};
const adjusted = m.forecast(adjustments);
near(adjusted.ev,1500);
near(adjusted.equity,1375);
near(adjusted.perShare,13.75);
assert.throws(()=>m.forecast({...adjustments,leases:-1}));
const comparison = m.multiples({...adjustments,ebitda:150,evMultiple:10,netIncome:100,peMultiple:14});
near(comparison.evPerShare,13.75);
near(comparison.pePerShare,14);

const peerInput = {name:'Industrial',cap:100,debt:50,cash:10,extra:20,ebitda:20,earnings:5};
assert.deepEqual(m.peer(peerInput),{ev:160,multiple:8,pe:20});
assert.equal(m.peer({...peerInput,ebitda:0}).multiple,null);
assert.equal(m.peer({...peerInput,earnings:-4}).pe,null);
assert.equal(m.peer({...peerInput,cap:null}).invalid,true);
assert.deepEqual(m.stats([null,12,8,9,-4,0]),{min:8,max:12,n:3,median:9});
assert.equal(m.stats([6,7,15,30]).median,11);
assert.equal(m.stats([null,NaN,0]).n,0);

const storage = require('./storage.js');
const saved = storage.encode('valuation',capital);
assert.deepEqual(storage.decode('valuation',saved,x=>x.beta>0),capital);
assert.throws(()=>storage.decode('nvidia-fy27',saved,()=>true));
assert.throws(()=>storage.decode('valuation',saved,()=>false));
assert.throws(()=>storage.decode('valuation','broken',()=>true));
console.log('Calculator, NVIDIA, WACC, bridge, peer and file tests passed.');

require('./earnings-test.js');
require('./learn-test.js');
require('./ai-test.js');
require('./research-test.js');
