// Public RSS only. No user-supplied URL, search, model or watchlist data is sent.
// Node 18+; start Node 24 with --use-env-proxy on networks requiring a proxy.
'use strict';
const { createHash } = require('node:crypto');
const fs = require('node:fs');

const MINUTE = 60000;
const REFRESH = 10 * MINUTE;
const HISTORY = 28 * 24 * 60 * MINUTE;
const MAX_SIZE = 1024 * 1024;
const feeds = [
  ['Financial Times', 'https://www.ft.com/global-economy?format=rss'],
  ['Bloomberg', 'https://www.bloomberg.com/feeds/economics/news.rss'],
  ['CNA', 'https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=6936'],
  ['The National', 'https://www.thenationalnews.com/arc/outboundfeeds/rss/category/business/?outputType=xml'],
  ['Africanews', 'https://www.africanews.com/feed/rss'],
  ['The Economic Times', 'https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms'],
  ['MercoPress', 'https://en.mercopress.com/rss/economy'],
  ['ABC News Australia', 'https://www.abc.net.au/news/feed/51892/rss.xml'],
  ['Federal Reserve', 'https://www.federalreserve.gov/feeds/press_monetary.xml', 'United States'],
  ['European Central Bank', 'https://www.ecb.europa.eu/rss/press.html', 'Euro area'],
  ['Bank of Japan', 'https://www.boj.or.jp/en/rss/whatsnew.xml', 'Japan']
];

// Financial and policy hubs are representative. The first explicit geographic
// match in the headline wins, except for releases from the central banks.
const locations = [];
function addRegion(region, hubs) {
  for (const [country, city, lat, lon, pattern] of hubs) {
    locations.push({country, city, lat, lon, region, matcher: new RegExp('\\b(?:' + pattern + ')\\b','i')});
  }
}
addRegion('Americas', [
  ['United States', 'Washington', 38.9, -77.04, 'United States|US|U\\.S|American|Wall Street|Washington|Federal Reserve|Fed|FOMC|Treasurys|Treasuries|Nasdaq|S&P 500'],
  ['Canada', 'Ottawa', 45.42, -75.69, 'Canad(?:a|ian)|Ottawa|Toronto|BoC'],
  ['Mexico', 'Mexico City', 19.43, -99.13, 'Mexic(?:o|an)|Banxico'],
  ['Brazil', 'Brasília', -15.79, -47.88, 'Brazil(?:ian)?|Brasilia|São Paulo'],
  ['Argentina', 'Buenos Aires', -34.6, -58.38, 'Argentin(?:a|e|ian)|Buenos Aires|Milei'],
  ['Uruguay', 'Montevideo', -34.9, -56.16, 'Uruguay(?:an)?|Montevideo'],
  ['Chile', 'Santiago', -33.45, -70.67, 'Chile(?:an)?|Santiago'],
  ['Colombia', 'Bogotá', 4.71, -74.07, 'Colombia(?:n)?|Bogotá'],
  ['Peru', 'Lima', -12.05, -77.04, 'Peru(?:vian)?|Lima'],
  ['Venezuela', 'Caracas', 10.49, -66.88, 'Venezuela(?:n)?|Caracas']
]);
addRegion('Europe', [
  ['United Kingdom', 'London', 51.51, -0.13, 'UK|U\\.K|London|British|Britain|England|BoE|FTSE|gilts|sterling'],
  ['Euro area', 'Frankfurt', 50.11, 8.68, 'Euro|Eurozone|ECB|European Central Bank'],
  ['European Union', 'Brussels', 50.85, 4.35, 'European Union|EU|Brussels'],
  ['Germany', 'Berlin', 52.52, 13.4, 'German(?:y)?|Bundesbank|Berlin'],
  ['France', 'Paris', 48.86, 2.35, 'French|France|Paris'],
  ['Italy', 'Rome', 41.9, 12.5, 'Ital(?:y|ian)|Rome'],
  ['Spain', 'Madrid', 40.42, -3.7, 'Spain|Spanish|Madrid'],
  ['Switzerland', 'Zurich', 47.38, 8.54, 'Swiss|Switzerland|SNB|Zurich'],
  ['Sweden', 'Stockholm', 59.33, 18.07, 'Sweden|Swedish|Stockholm|Riksbank'],
  ['Norway', 'Oslo', 59.91, 10.75, 'Norw(?:ay|egian)|Oslo|Norges Bank'],
  ['Poland', 'Warsaw', 52.23, 21.01, 'Poland|Polish|Warsaw'],
  ['Russia', 'Moscow', 55.75, 37.62, 'Russia(?:n)?|Moscow|ruble|rouble'],
  ['Ukraine', 'Kyiv', 50.45, 30.52, 'Ukraine|Ukrainian|Kyiv'],
  ['Türkiye', 'Ankara', 39.93, 32.86, 'Turkey|Türkiye|Turkish|Ankara|Istanbul']
]);
addRegion('Asia Pacific', [
  ['Japan', 'Tokyo', 35.68, 139.69, 'Japan(?:ese)?|Tokyo|BoJ|yen|Nikkei 225'],
  ['China', 'Beijing', 39.9, 116.41, 'China|Chinese|Beijing|Shanghai|PBOC|yuan|renminbi'],
  ['Hong Kong', 'Hong Kong', 22.32, 114.17, 'Hong Kong|HKMA|Hang Seng'],
  ['Taiwan', 'Taipei', 25.03, 121.57, 'Taiwan(?:ese)?|Taipei'],
  ['India', 'Mumbai', 19.08, 72.88, 'India(?:n)?|New Delhi|Mumbai|RBI|Bharat|rupee'],
  ['South Korea', 'Seoul', 37.57, 126.98, '(?:South )?Korea(?:n)?|Seoul|KOSPI'],
  ['Singapore', 'Singapore', 1.35, 103.82, 'Singapore(?:an)?'],
  ['Indonesia', 'Jakarta', -6.21, 106.85, 'Indonesia(?:n)?|Jakarta|rupiah'],
  ['Thailand', 'Bangkok', 13.76, 100.5, 'Thailand|Thai|Bangkok|baht'],
  ['Philippines', 'Manila', 14.6, 120.98, 'Philippine(?:s)?|Manila'],
  ['Malaysia', 'Kuala Lumpur', 3.14, 101.69, 'Malaysia(?:n)?|Kuala Lumpur|ringgit'],
  ['Vietnam', 'Hanoi', 21.03, 105.85, 'Vietnam(?:ese)?|Hanoi'],
  ['Australia', 'Sydney', -33.87, 151.21, 'Australia(?:n)?|Sydney|Canberra|RBA|ASX'],
  ['New Zealand', 'Wellington', -41.29, 174.78, 'New Zealand|Wellington|RBNZ']
]);
addRegion('Middle East', [
  ['United Arab Emirates', 'Dubai', 25.2, 55.27, 'United Arab Emirates|Dubai|UAE|Emirati'],
  ['United Arab Emirates', 'Abu Dhabi', 24.45, 54.38, 'Abu Dhabi|Adnoc'],
  ['Saudi Arabia', 'Riyadh', 24.71, 46.68, 'Saudi(?: Arabia)?|Riyadh|Aramco'],
  ['Qatar', 'Doha', 25.29, 51.53, 'Qatar(?:i|Energy)?|Doha'],
  ['Kuwait', 'Kuwait City', 29.38, 47.98, 'Kuwait(?:i)?'],
  ['Iraq', 'Baghdad', 33.32, 44.37, 'Iraq(?:i)?|Baghdad|Basra'],
  ['Iran', 'Tehran', 35.69, 51.39, 'Iran(?:ian)?|Tehran'],
  ['Israel', 'Tel Aviv', 32.09, 34.78, 'Israel(?:i)?|Tel Aviv'],
  ['Oman', 'Muscat', 23.59, 58.41, 'Oman(?:i)?|Muscat']
]);
addRegion('Africa', [
  ['South Africa', 'Johannesburg', -26.2, 28.04, 'South Africa(?:n)?|Johannesburg|SARB'],
  ['Nigeria', 'Lagos', 6.52, 3.38, 'Nigeria(?:n)?|Lagos|naira'],
  ['Egypt', 'Cairo', 30.04, 31.24, 'Egypt(?:ian)?|Cairo'],
  ['Kenya', 'Nairobi', -1.29, 36.82, 'Kenya(?:n)?|Nairobi'],
  ['Ghana', 'Accra', 5.6, -0.19, 'Ghana(?:ian)?|Accra|cedi'],
  ['Senegal', 'Dakar', 14.72, -17.47, 'Senegal(?:ese)?|Dakar'],
  ['Morocco', 'Rabat', 34.02, -6.84, 'Morocc(?:o|an)|Rabat'],
  ['Libya', 'Tripoli', 32.89, 13.19, 'Libya(?:n)?|Tripoli'],
  ['Algeria', 'Algiers', 36.75, 3.06, 'Algeria(?:n)?|Algiers'],
  ['Malawi', 'Lilongwe', -13.96, 33.77, 'Malawi(?:an)?|Lilongwe'],
  ['Sudan', 'Khartoum', 15.5, 32.56, 'Sudan(?:ese)?|Khartoum'],
  ['Ethiopia', 'Addis Ababa', 9.03, 38.74, 'Ethiopia(?:n)?|Addis Ababa'],
  ['Zambia', 'Lusaka', -15.39, 28.32, 'Zambia(?:n)?|Lusaka']
]);

const topics = [
  ['Monetary policy', /\b(?:rate (?:hikes?|cuts?|rises?|increase|decision|hold)|(?:key|policy|interest|raise|cut|hold|holds|hike|hikes) rates?|FOMC|central bank|ECB|BoJ|Fed|RBI|monetary policy|quantitative (?:easing|tightening)|FX reserves)\b/i],
  ['Trade', /\b(?:trade|tariffs?|exports?|imports?|FTA|sanctions?|customs|duties)\b/i],
  ['Energy', /\b(?:oil|crude|brent|energy|OPEC|natural gas|LNG|fuel|hydrocarbons?|refiner(?:y|ies))\b/i],
  ['Fiscal policy', /\b(?:budget|public debt|debt[- ]servicing|government borrow\w*|tax(?:es|ation)?|fiscal|bailout|IMF|deficit|sovereign|lev(?:y|ies)|subsid(?:y|ies))\b/i],
  ['Economy', /\b(?:econom(?:y|ic)|recession|inflation\w*|deflation|CPI|PCE|GDP|PMI|jobless|payrolls?|labor market|labour market|unemployment|wages?|growth|consumer spending|food prices|industrial production|retail sales|manufacturing|lending|housing market)\b/i],
  ['Markets', /\b(?:stocks?|equities|bonds?|gilts|treasuries|securities|swap line|financial markets?|banks?|banking|debt|currency|yields?|dollar|euro|yen|gold|copper|ASX|FTSE|Nasdaq|S&P 500|renminbi)\b/i]
];
function locate(title, issuer) {
  let best, pos = Infinity;
  const text = title.replace(/\bus\b/g, '__').replace(/\bNorth Korea(n)?\b/gi,'__');
  for (const hub of locations) {
    if (issuer && hub.country === issuer) return hub;
    const index = text.search(hub.matcher);
    if (index >= 0 && index < pos) { best = hub; pos = index; }
  }
  return best;
}

const entities = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',rsquo:'’',lsquo:'‘',ndash:'–',mdash:'—',hellip:'…'};
function plain(value) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all,code) => {
      if (code[0] !== '#') return Object.hasOwn(entities,code) ? entities[code] : all;
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2),16) : Number(code.slice(1));
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    })
    .replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
}
// Only consume the four RSS fields we use. Never resolve external XML entities.
function parseFeed(xml, [source, feed, issuer], now = Date.now()) {
  const items = [], hostname = new URL(feed).hostname;
  for (const raw of xml.split(/<item\b[^>]*>/i).slice(1, 151)) {
    const end = raw.indexOf('</item>');
    if (end === -1) continue;
    const item = raw.slice(0,end);
    const field = tag => plain(item.match(new RegExp('<'+tag+'>([\\s\\S]*?)</'+tag+'>','i'))?.[1] || '');
    const title = field('title');
    if (!title || title.length > 350) continue;
    const topic = topics.find(([,match]) => match.test(title))?.[0];
    const place = locate(title,issuer);
    if (!topic || !place) continue;
    const time = Date.parse(field('pubDate'));
    if (!Number.isFinite(time) || time > now || time < now - HISTORY) continue;
    let link;
    try { link = new URL(field('link')); } catch { continue; }
    if (!['https:','http:'].includes(link.protocol) || link.hostname !== hostname || link.port || link.username || link.password) continue;
    link.protocol = 'https:';
    link.hash = '';
    for (const key of [...link.searchParams.keys()]) if (key.startsWith('utm_')) link.searchParams.delete(key);
    const url = link.href;
    const id = createHash('sha256').update(url).digest('hex').slice(0,16);
    const desc = field('description');
    const summary = desc === title ? '' : desc.length > 220 ? desc.slice(0,218).replace(/\s+\S*$/,'')+'…' : desc;
    const {region,country,city,lat,lon} = place;
    items.push({id,title,source,url,publishedAt:new Date(time).toISOString(),topic,region,country,city,lat,lon,summary});
  }
  return items;
}

async function readFeed(feed,request,now) {
  const res = await request(feed[1], {
    signal: AbortSignal.timeout(7000), redirect: 'error',
    headers:{Accept:'application/rss+xml, application/xml, text/xml', 'User-Agent':'Meridian/1.0 (financial research RSS)'}
  });
  if (!res.ok || !res.body || Number(res.headers.get('content-length')) > MAX_SIZE) {
    await res.body?.cancel();
    return [];
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.length;
    if (size > MAX_SIZE) return [];
    chunks.push(chunk);
  }
  return parseFeed(Buffer.concat(chunks).toString('utf8'), feed, now);
}

function select(items) {
  items.sort((a,b) => b.publishedAt.localeCompare(a.publishedAt));
  const links = new Set(), titles = new Set(), counts = new Map();
  return items.filter(item => {
    const key = item.title.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
    const n = counts.get(item.source) || 0;
    if (links.has(item.url) || titles.has(key) || n >= 7) return false;
    links.add(item.url);
    titles.add(key);
    counts.set(item.source, n+1);
    return true;
  });
}

async function refresh(previous, request, now) {
  const results = await Promise.all(feeds.map(feed => readFeed(feed,request,now).catch(() => [])));
  const fresh = results.flat();
  if (!fresh.length) return {...previous, mode:'snapshot'};
  const sources = [...new Set(fresh.map(x => x.source))];
  // Preserve previously seen stories when a publisher is temporarily unavailable.
  const backup = previous.items.filter(x => !sources.includes(x.source) &&
    Date.parse(x.publishedAt) >= now - HISTORY && Date.parse(x.publishedAt) <= now);
  const items = select([...fresh,...backup]);
  const cachedSources = [...new Set(backup.map(x => x.source))];
  return {mode:'network', asOf:items[0].publishedAt, fetchedAt:new Date(now).toISOString(), sources, cachedSources, items};
}

function createNewsFeed(snapshot, request = fetch, clock = Date.now) {
  let cached = snapshot, next = 0, running;
  return async function getNews({wait = false} = {}) {
    const now = clock();
    if (!running && now >= next) {
      next = now + REFRESH;
      running = refresh(cached,request,now)
        .then(result => (cached = result))
        .finally(() => { running = undefined; });
    }
    return wait && running ? running : cached;
  };
}

const file = __dirname+'/data/news.json';
if (require.main === module) {
  // Regenerate the offline snapshot explicitly. Ordinary requests are memory-only.
  refresh({items:[]},fetch,Date.now()).then(result => {
    if (result.sources?.length < 5 || new Set(result.items.map(x => x.region)).size < 5) {
      throw Error('Incomplete coverage. Kept the existing news snapshot.');
    }
    result.mode = 'snapshot';
    fs.writeFileSync(file,JSON.stringify(result,null,2)+'\n');
    console.log(result.asOf,result.sources.length,'sources,',result.items.length,'headlines');
  }).catch(err => { console.error(err.message); process.exitCode=1; });
} else {
  module.exports = { getNews:createNewsFeed(require('./data/news.json')), createNewsFeed, parseFeed };
}
