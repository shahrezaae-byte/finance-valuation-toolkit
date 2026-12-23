// Daily OHLCV for an explicit universe. Never proxy a client URL.
'use strict';
const {setTimeout: delay} = require('node:timers/promises');
const tickers = {
  SPX: '^GSPC', NDX: '^NDX', DJI: '^DJI', US10Y: '^TNX', GOLD: 'GC=F',
  BTCUSD: 'BTC-USD', VIX: '^VIX', EURUSD: 'EURUSD=X', WTI: 'CL=F'
};
for (const key of ('AAPL MSFT NVDA AMZN GOOGL META TSLA JPM NFLX AMD AVGO BRK-B XOM V MA PLTR COST WMT LLY ORCL ' +
  'XLK XLF XLC XLY XLP XLE XLI XLV XLB XLU XLRE').split(' ')) tickers[key] = key;
const symbols = Object.freeze(Object.keys(tickers));

function dateFormatter(timeZone) {
  const fmt = new Intl.DateTimeFormat('sv-SE', {timeZone, year:'numeric', month:'2-digit', day:'2-digit'});
  return ts => fmt.format(ts * 1000);
}

// Preserve exchange dates and skip provider gaps, never filling them with zeros.
function candle(quote, i, day, precision) {
  const values = [quote.open[i], quote.high[i], quote.low[i], quote.close[i]];
  if (!values.every(n => Number.isFinite(n) && n > 0) || quote.high[i] < quote.low[i]) return null;
  const [open, high, low, close] = values.map(n => +n.toFixed(precision));
  const volume = quote.volume?.[i];
  // FX can have opening/closing prints just outside the quoted session range.
  return [day, open, Math.max(open, high, close), Math.min(open, low, close), close,
    Number.isSafeInteger(volume) && volume >= 0 ? volume : 0];
}

// Some daily responses temporarily omit yesterday. Use that session's actual
// intraday observations and the provider's published previous close.
function previousSession(hourly, day, precision, format) {
  const {timestamp, indicators, meta} = hourly;
  if (!Number.isFinite(meta.previousClose) || meta.previousClose <= 0) throw Error('Missing previous close');
  const rows = timestamp.flatMap((t, i) => format(t) === day ? [candle(indicators.quote[0], i, day, precision)] : []);
  if (!rows.length || rows.some(r => !r)) throw Error('Incomplete prior session');
  const close = +meta.previousClose.toFixed(precision);
  return [day, rows[0][1], Math.max(close, ...rows.map(r => r[2])), Math.min(close, ...rows.map(r => r[3])),
    close, rows.reduce((sum, r) => sum + r[5], 0)];
}

async function dailyHistory(symbol, requestChart, previous) {
  const {meta, timestamp, indicators} = await requestChart(symbol, '5y', '1d');
  const format = dateFormatter(meta.exchangeTimezoneName);
  const precision = symbol === 'EURUSD' ? 6 : (symbol === 'US10Y' || symbol === 'NDX' ? 3 : 2);
  if (!Number.isFinite(meta.regularMarketTime) || !Array.isArray(timestamp)) throw Error('Missing quote time');
  const asOf = new Date(meta.regularMarketTime * 1000).toISOString();
  const last = timestamp.length - 1;
  const firstDate = new Date(meta.regularMarketTime * 1000);
  firstDate.setUTCFullYear(firstDate.getUTCFullYear() - 3);
  const dates = new Map();
  let rollup;
  for (let i = 0; i <= last; i++) {
    if (timestamp[i] * 1000 < firstDate.getTime()) continue;
    const day = format(timestamp[i]);
    let bar = candle(indicators.quote[0], i, day, precision);
    if (!bar && i === last - 1 && !dates.has(day)) {
      // Reuse the same completed session across refreshes when possible.
      bar = previous?.bars.find(r => r[0] === day && r !== previous.bars.at(-1));
      if (!bar) {
        bar = previousSession(await requestChart(symbol, '5d', '60m'), day, precision, format);
        rollup = day;
      } else if (previous.rollup === day) rollup = day;
    }
    if (bar) dates.set(day, bar);
    else if (i === last) throw Error('Missing quote');
  }
  const bars = [...dates.values()];
  if (bars.length < 500 || bars.some((row, i) => i && row[0] <= bars[i-1][0])) throw Error('Incomplete history');
  return {source: 'Yahoo Finance', asOf, bars, ...(rollup ? {rollup} : {})};
}

function createMarketReader({request = fetch, snapshot = require('./data/markets.json')} = {}) {
  const cache = new Map();
  const pending = new Map();
  let next = 0, pauseUntil = 0;
  async function requestChart(symbol, range, interval) {
    const slot = Math.max(Date.now(), next);
    if (Date.now() < pauseUntil) throw Error('Quote source busy');
    next = slot + 220;
    await delay(Math.max(0, slot - Date.now()));
    if (Date.now() < pauseUntil) throw Error('Quote source busy');
    const url = 'https://query1.finance.yahoo.com/v8/finance/chart/' +
      encodeURIComponent(tickers[symbol]) + '?range=' + range + '&interval=' + interval;
    const result = await request(url, {
      headers:{'User-Agent':'Mozilla/5.0 (compatible; FinanceValuationToolkit/1.0)', Accept:'application/json'},
      redirect:'error', signal:AbortSignal.timeout(6000)
    });
    if (result.status === 429) {
      const retry = result.headers.get('retry-after');
      const until = Date.parse(retry);
      pauseUntil = Math.max(Date.now() + 300000, /^\d+$/.test(retry) ? Date.now() + Number(retry) * 1000 : until || 0);
    }
    if (!result.ok) throw Error('Quote source HTTP ' + result.status);
    const chart = (await result.json()).chart?.result?.[0];
    const granularity = chart?.meta?.dataGranularity;
    const correctInterval = granularity === interval || (interval === '60m' && granularity === '1h');
    if (chart?.meta?.symbol !== tickers[symbol] || !correctInterval) throw Error('Quote mismatch');
    return chart;
  }
  return async function getMarket(symbol) {
    if (!symbols.includes(symbol)) throw Error('Unsupported market symbol');
    const prior = cache.get(symbol);
    if (prior && prior.expires > Date.now()) return prior.data;
    if (pending.has(symbol)) return pending.get(symbol);
    const previous = prior?.data ?? snapshot[symbol];
    const refresh = dailyHistory(symbol, requestChart, previous)
      .then(data => {
        if (previous && data.asOf < previous.asOf) throw Error('Outdated quote');
        return {...data, fallback:false};
      })
      .catch(error => {
        if (!previous) throw error;
        return {...previous, fallback:true};
      })
      .then(data => {
        cache.set(symbol, {data, expires:Date.now() + 300000});
        return data;
      })
      .finally(() => pending.delete(symbol));
    pending.set(symbol, refresh);
    return refresh;
  };
}

let defaultReader;
function getMarket(symbol) {
  defaultReader ??= createMarketReader();
  return defaultReader(symbol);
}

module.exports = {symbols, createMarketReader, getMarket};

// Explicit maintenance command. Replace the snapshot only after every quote succeeds.
if (require.main === module) (async () => {
  const fs = require('node:fs/promises');
  const path = require('node:path');
  const read = createMarketReader({snapshot:{}});
  const data = {};
  for (const symbol of symbols) {
    const {fallback, ...quote} = await read(symbol);
    data[symbol] = quote;
    console.log(symbol, quote.asOf, quote.bars.length);
  }
  const target = path.join(__dirname, 'data', 'markets.json');
  await fs.writeFile(target + '.new', JSON.stringify(data) + '\n');
  await fs.rename(target + '.new', target);
})().catch(error => { console.error(error.message); process.exitCode = 1; });
