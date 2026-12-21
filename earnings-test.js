const assert = require('node:assert/strict');
const E = require('./earnings-model.js');

const mixed = E.parse('\uFEFFQuarter,Net Income,EPS,Revenue\r\nQ1 FY2026,"($1,234)",(0.40),"3,510"');
assert.deepEqual(mixed[0],{t:8104,income:-1234,eps:-0.4,revenue:3510});
const batch = E.parse('Period\tDiluted EPS\n2025-Q4\t0\nFY2025 Q3\t.5');
const table = E.combine([E.parse('Quarter;EPS\n2026 Q1;−1'),batch]);
assert.deepEqual(table.map(p=>p.eps),[0.5,0,-1]);
assert.deepEqual(E.parse(E.csv(table)),table);
assert.throws(()=>E.combine([batch,batch]),/Duplicate/);
assert.throws(()=>E.combine([batch,mixed]),/same metrics/);
assert.throws(()=>E.combine([E.parse('Quarter,EPS\n2025Q1,1\n2025Q3,2')]),/Missing FY2025 Q2/);
assert.throws(()=>E.parse('Quarter,EPS\n2025Q4,'),/number/);
assert.throws(()=>E.parse('Quarter,EPS\n2025Q5,7'),/fiscal quarters/);
assert.throws(()=>E.parse('Quarter,Revenue\n2025Q1,7'),/Net Income/);
assert.throws(()=>E.parse('Quarter,EPS\n2025Q3,1,234'),/Column count/);
assert.throws(()=>E.parse('Quarter,EPS\n2025Q3,=4+4'),/number/);
assert.throws(()=>E.analyze(table),/four consecutive/);

const path = values=>values.map((eps,i)=>({t:8100+i,eps}));
const short = E.analyze(path([-3,-2,-1,0])).eps;
assert.equal(short.point,-1); // Average of +1 sequential and −3 seasonal
assert.equal(short.band,null);
assert.equal(short.mae,null);
const linear = E.analyze(path([0,1,2,3,4,5,6,7])).eps;
assert.equal(linear.point,8);
assert.equal(linear.tests.length,4);
assert.equal(linear.mae,0.5);
assert.equal(linear.benchmark,1);
assert.deepEqual(linear.band,[7.5,8.5]);
const shock = E.analyze(path([0,1,2,3,4,5,6,500])).eps;
assert.equal(shock.tests.at(-1).prediction,7); // The held-out quarter must not affect its prediction.
assert.equal(shock.tests.at(-1).error,493);
assert.equal(E.label(path([0,1,2,3]).at(-1).t+1),'FY2026 Q1');
const history = E.combine([E.parse(E.sample)]);
const demo = E.analyze(history);
assert.equal(history.length,11);
assert.equal(demo.income.point,73583.75);
assert.equal(demo.revenue.point,121046.25);
assert.ok(Math.abs(demo.eps.point - 3.045)<1e-9);
assert.equal(demo.eps.tests.length,7);
console.log('Quarterly imports, historical forecasts and error ranges passed.');
