'use strict';
const assert = require('node:assert/strict');
const { createNewsFeed, parseFeed } = require('./news-feed');
const snapshot = require('./data/news.json');

const time = Date.parse('2025-02-15T12:00:00Z');
const feed = ['Wire', 'https://wire.example/rss'];
const item = (title, url='https://wire.example/report', date=time) =>
  '<item><title><![CDATA['+title+']]></title><link>'+url+'</link>'+
  '<description>&lt;b&gt;Output &amp; trade&lt;/b&gt;</description>'+
  '<pubDate>'+new Date(date).toUTCString()+'</pubDate></item>';
const parse = xml => parseFeed(xml,feed,time);

async function main() {
  const [story] = parse(item('Brazil inflation &#38; wages'));
  assert.equal(story.country,'Brazil');
  assert.equal(story.region,'Americas');
  assert.equal(story.topic,'Economy');
  assert.equal(story.title,'Brazil inflation & wages');
  assert.equal(story.summary,'Output & trade');
  assert.equal(story.publishedAt,'2025-02-15T12:00:00.000Z');
  assert.equal(story.id,parse(item('Brazil inflation revised'))[0].id);

  assert.equal(parse(item('Oil exports from Japan to China'))[0].country,'Japan');
  assert.equal(parse(item('Bank of Thailand holds key rate'))[0].topic,'Monetary policy');
  assert.equal(parse(item('Japan football league')).length,0);
  assert.equal(parse(item('Unspecified trade story')).length,0);
  assert.equal(parse(item('Japan growth',undefined,time+60000)).length,0);
  assert.equal(parse(item('Japan growth',undefined,0)).length,0);
  assert.equal(parse('<item><title>Japan exports').length,0);
  for (const bad of ['javascript:alert(1)','https://wire.example.attacker.invalid','https://user@wire.example','https://wire.example:8080/story']) {
    assert.equal(parse(item('Japan growth',bad)).length,0);
  }
  const [release] = parseFeed(item('Monetary policy decision'),[...feed,'Japan'],time);
  assert.equal(release.city,'Tokyo');

  let clock = time, calls = 0;
  const cache = {...snapshot,items:[story],sources:['Wire'],asOf:story.publishedAt};
  const getNews = createNewsFeed(cache,async url => {
    calls += 1;
    if (clock!==time || !url.includes('ft.com')) throw Error('offline');
    return new Response(
      item('Thailand inflation', 'https://www.ft.com/a', time-120000)+
      item('Thailand inflation!', 'https://www.ft.com/b', time-60000)+
      item('Thailand revised inflation', 'https://www.ft.com/b', time-120000)
    );
  },()=>clock);
  const initial = await getNews();
  assert.deepEqual(initial,cache);
  const firstPass = calls;
  const [network,shared] = await Promise.all([getNews({wait:true}),getNews({wait:true})]);
  assert.equal(network,shared);
  assert.equal(network.mode,'network');
  assert.equal(calls,firstPass);
  assert.deepEqual(network.sources,['Financial Times']);
  assert.deepEqual(network.cachedSources,['Wire']);
  assert.deepEqual(network.items.map(s=>s.title),[story.title,'Thailand inflation!']);
  clock += 9*60000;
  assert.equal((await getNews({wait:true})).mode,'network');
  assert.equal(calls,firstPass);
  clock += 60000;
  const stale = await getNews({wait:true});
  assert.equal(calls,firstPass*2);
  assert.equal(stale.mode,'snapshot');
  assert.equal(stale.fetchedAt,network.fetchedAt);
  assert.deepEqual(stale.items,network.items);

  assert.equal(snapshot.mode,'snapshot');
  assert.equal(snapshot.asOf,snapshot.items[0].publishedAt);
  assert.equal(new Set(snapshot.items.map(s=>s.region)).size,5);
  assert.equal(new Set(snapshot.items.map(s=>s.id)).size,snapshot.items.length);
  for (const [i,s] of snapshot.items.entries()) {
    assert.equal(new URL(s.url).protocol,'https:');
    assert.ok(s.lat >= -90 && s.lat <= 90 && s.lon >= -180 && s.lon <= 180);
    assert.ok(s.title && s.source && s.topic && s.country && s.city);
    if (i) assert.ok(s.publishedAt <= snapshot.items[i-1].publishedAt);
  }
  console.log('Macro news tests passed');
}
main().catch(e => { console.error(e); process.exitCode=1; });
