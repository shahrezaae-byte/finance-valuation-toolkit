'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {events,topics,terms,practice,search}=require('./lessons');
const file=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const ids=new Set(terms.map(t=>t.id));
assert.equal(ids.size,terms.length);
assert.ok(events.length>=12 && terms.length>=60);

for (const [i,e] of events.entries()) {
  assert.ok(!i || e.year>events[i-1].year);
  assert.ok(e.story && e.takeaway && e.question && e.why);
  assert.equal(new Set(e.options).size,3);
  assert.ok(e.options[e.answer]);
  assert.ok(e.terms.length && e.terms.every(k=>ids.has(k)));
  for (const [,url] of [e.source,e.extra].filter(Boolean)) assert.equal(new URL(url).protocol,'https:');
}
for (const t of terms) {
  assert.ok(topics[t.topic] && t.definition && t.example);
  assert.equal(search(t.name)[0].id,t.id);
  const [page,anchor]=t.tool.split('#');
  const html=file(page);
  if (anchor) assert.ok(html.includes('id="'+anchor+'"'),t.tool);
}
for (const page of ['index.html','valuation.html','earnings.html','nvidia.html']) {
  const html=file(page);
  assert.ok(html.includes('href="learn.html"'));
  for (const [,type,k] of html.matchAll(/learn\.html#(term|year)-([\w-]+)/g))
    assert.ok(type==='term'?ids.has(k):events.some(e=>e.year===Number(k)),k);
}
for (const [q,k] of [['P/E','pe'],['M&A','ma'],['EV','ev'],['D&A','da'],['wAcC','wacc'],['free cash flow','fcf']])
  assert.equal(search(q)[0].id,k);
assert.equal(search('P/E').length,1);
assert.equal(search('WACC','risk').length,0);
assert.deepEqual(search('unknown-term-x'),[]);
for (const topic of ['',...Object.keys(topics)]) {
  const all=search('',topic);
  const known=new Set(all.slice(5).map(t=>t.id));
  const round=practice(topic,known,()=>0.35);
  assert.equal(round.length,5);
  assert.equal(new Set(round.map(q=>q.term.id)).size,5);
  for (const q of round) {
    assert.ok(!known.has(q.term.id));
    assert.equal(q.term,q.options[q.answer]);
    assert.equal(new Set(q.options).size,3);
    assert.ok(q.options.every(t=>t.topic===q.term.topic));
  }
}
console.log('History, glossary, toolkit links and vocabulary practice passed.');
