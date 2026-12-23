'use strict';
const assert = require('node:assert/strict');
const {createMarketReader, symbols} = require('./market-feed');
const snapshot = require('./data/markets.json');

// Check the actual bundled series, including date ordering and candle geometry.
assert.deepEqual(Object.keys(snapshot).sort(), [...symbols].sort());
for (const symbol of symbols) {
  const {asOf, source, bars} = snapshot[symbol];
  assert.equal(source, 'Yahoo Finance');
  assert.ok(Number.isFinite(Date.parse(asOf)));
  assert.ok(bars.length >= 500, symbol);
  let prior = '';
  for (const [day, open, high, low, close, volume] of bars) {
    assert.match(day, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(day > prior, symbol);
    assert.ok([open, high, low, close].every(n => Number.isFinite(n) && n > 0));
    assert.ok(low <= open && low <= close && high >= open && high >= close, symbol + ' ' + day);
    assert.ok(Number.isSafeInteger(volume) && volume >= 0);
    prior = day;
  }
}

async function checkReader() {
  const {asOf, bars} = snapshot.NVDA;
  const meta = {symbol:'NVDA', dataGranularity:'1d', regularMarketTime:Date.parse(asOf)/1000,
    exchangeTimezoneName:'America/New_York'};
  const timestamp = bars.map(([date]) => Date.parse(date+'T14:30:00Z') / 1000);
  const quote = {};
  ['open','high','low','close','volume'].forEach((field, i) => {quote[field] = bars.map(row => row[i+1]);});
  const daily = {meta, timestamp, indicators:{quote:[quote]}};
  const response = result => ({ok:true, json:async () => ({chart:{result:[result]}})});
  let calls = 0;
  const read = createMarketReader({request: async (url, opts) => {
    ++calls;
    assert.match(url, /^https:\/\/query1\.finance\.yahoo\.com\/v8\/finance\/chart\/NVDA\?/);
    assert.equal(opts.redirect, 'error');
    return response(daily);
  }});
  for (const invalid of ['unknown', 'constructor', '../SPX', '__proto__']) {
    await assert.rejects(read(invalid), /Unsupported/);
  }
  assert.equal(calls, 0);
  const [first, second] = await Promise.all([read('NVDA'), read('NVDA')]);
  assert.equal(first.fallback, false);
  assert.deepEqual(first.bars, bars);
  assert.strictEqual(first, second);
  assert.strictEqual(first, await read('NVDA'));
  assert.equal(calls, 1);

  const bad = createMarketReader({request:async () => response(daily)});
  const fallback = await bad('AAPL');
  assert.equal(fallback.fallback, true);
  assert.strictEqual(fallback.bars, snapshot.AAPL.bars);
  let retries = 0;
  const busy = createMarketReader({request:async () => {
    ++retries;
    return {ok:false, status:429, headers:{get:() => '900'}};
  }});
  assert.equal((await busy('AAPL')).fallback, true);
  assert.equal((await busy('NVDA')).fallback, true);
  assert.equal(retries, 1);

  // Rebuild a missing previous session from hourly data, retaining the published close.
  const prior = bars.at(-2);
  const [day, open, high, low, close, volume] = prior;
  const hourly = {
    meta:{...meta, dataGranularity:'1h', previousClose:close},
    timestamp:[timestamp.at(-2), timestamp.at(-2) + 3600],
    indicators:{quote:[{open:[open, low], high:[high, close], low:[low, low],
      close:[low, low], volume:[volume-1, 1]}]}
  };
  quote.open[quote.open.length-2] = null;
  const gap = createMarketReader({snapshot:{}, request:async url => response(url.includes('interval=60m') ? hourly : daily)});
  const repaired = await gap('NVDA');
  assert.equal(repaired.rollup, day);
  assert.deepEqual(repaired.bars.at(-2), prior);
}

checkReader()
  .then(() => console.log('Market data checks passed for ' + symbols.length + ' symbols.'))
  .catch(error => { console.error(error); process.exitCode = 1; });
