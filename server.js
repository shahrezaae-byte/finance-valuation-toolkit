// Meridian terminal. Fixed data providers and a closed list of client assets.
'use strict';
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {setTimeout:delay}=require('node:timers/promises');
const {getMarket,symbols}=require('./market-feed');
const {getNews}=require('./news-feed');
const assets=new Set(('index.html style.css research.css app.js model.js storage.js analysis.js desk.js filings.js workbook.js '+
  'nvidia.html nvda.js case.js case.css earnings.html earnings-model.js earnings.css earnings.js tracker.js '+
  'ai.html ai.css ai.js ai-model.js ai-feed.js AI.md learn.html learn.css learn.js lessons.js README.md NVIDIA.md EARNINGS.md RESEARCH.md').split(' '));
for(const asset of ('valuation.html macro.html terminal.js terminal.css chart.js dashboard.js dashboard.css wire.js macro.js legacy.css '+
    'data/news.js data/markets.js assets/interface.js assets/meridian.svg assets/world.svg assets/inter.woff2 icons/CREDITS.md MARKETS.md').split(' '))assets.add(asset);
for(const s of symbols)if(!s.startsWith('XL'))assets.add('icons/'+s+'.svg');
const types={html:'text/html',js:'text/javascript',css:'text/css',md:'text/plain',svg:'image/svg+xml',woff2:'font/woff2'};
function reader(agent,request=fetch) {
  if (!/^[\x20-\x7e]{5,180}$/.test(agent)||!/[\w.+-]+@[\w.-]+\.[a-z]+/i.test(agent))
    throw Error('Provide a name and contact email for the SEC request header.');
  let next=0, tickers, busy=false, cache;
  async function get(url) {
    await delay(Math.max(0,next-Date.now()));
    next=Date.now()+300;
    const r=await request(url,{headers:{'User-Agent':agent,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(25000)});
    if (!r.ok) throw Error('SEC returned HTTP '+r.status+'. Check the identifier or try a saved Company Facts file.');
    return r.json();
  }
  return async code=>{
    if (busy) throw Error('An SEC lookup is already running.');
    if (!/^(?:[A-Z][A-Z0-9.-]{0,11}|\d{1,10})$/.test(code)) throw Error('Enter a ticker or numeric CIK.');
    busy=true;
    try {
      let cik=code;
      if (!/^\d+$/.test(cik)) {
        tickers??=await get('https://www.sec.gov/files/company_tickers.json');
        const company=Object.values(tickers).find(t=>t.ticker===code.replaceAll('.','-'));
        if (!company) throw Error('Unknown ticker. Try the numeric SEC CIK.');
        cik=String(company.cik_str);
      }
      if (!/^\d{1,10}$/.test(cik)) throw Error('Invalid CIK.');
      cik=cik.padStart(10,'0');
      if (cache?.cik===cik&&Date.now()-cache.time<300000) return cache.data;
      const data=await get('https://data.sec.gov/api/xbrl/companyfacts/CIK'+cik+'.json');
      if (Number(data.cik)!==Number(cik)) throw Error('SEC issuer mismatch.');
      cache={cik,time:Date.now(),data};
      return data;
    } finally { busy=false; }
  };
}
function createServer(lookup,previewHost) {
  return http.createServer(async (req,res)=>{
    const port=req.socket.localPort;
    const local=new Set(['127.0.0.1:'+port,'localhost:'+port,req.socket.localAddress+':'+port]);
    const host=req.headers.host;
    const preview=!!previewHost&&host===previewHost;
    const reply=(status,text,mime='text/plain')=>{
      res.writeHead(status,{'Content-Type':mime+'; charset=utf-8','X-Content-Type-Options':'nosniff',
        'Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'});
      res.end(text);
    };
    if (!['GET','HEAD'].includes(req.method)||(!local.has(host)&&!preview)||
        (req.headers.origin && req.headers.origin!=='http://'+host &&
          (!previewHost||req.headers.origin!=='https://'+previewHost))) return reply(403,'Same-origin requests only.');
    const route=req.url.split('?')[0];
    const asset=route==='/'?'index.html':route.slice(1);
    if (assets.has(asset)) {
      try { return reply(200,await fs.readFile(path.join(__dirname,asset)),types[asset.split('.').pop()]); }
      catch { return reply(404,'File missing. Extract the full toolkit.'); }
    }
    const json=value=>reply(200,JSON.stringify(value),'application/json');
    if(route==='/api/status')return json({sec:!!lookup});
    try {
      if(route==='/api/news')return json(await getNews({wait:true}));
      const ticker=/^\/api\/market\/([A-Z0-9-]+)$/.exec(route)?.[1];
      if(ticker&&symbols.includes(ticker))return json(await getMarket(ticker));
    } catch {return reply(503,'Data provider unavailable.');}
    const code=/^\/sec\/([A-Z0-9.-]{1,12})$/.exec(req.url)?.[1];
    if (!code) return reply(404,'Unknown path.');
    if (req.headers['x-toolkit']!=='company-facts') return reply(403,'Open the local toolkit first.');
    if(!lookup)return reply(503,'Configure SEC_USER_AGENT with a name and email on the server to enable direct lookups.');
    try { return reply(200,JSON.stringify(await lookup(code)),'application/json'); }
    catch (e) { return reply(502,e.message+' You can also open a saved SEC JSON file.'); }
  });
}
async function start() {
  const agent=process.env.SEC_USER_AGENT;
  const app=createServer(agent?reader(agent):null,process.env.CODEX_PREVIEW_HOST);
  const port=Number(process.env.PORT||3000);
  const bind=process.env.HOST||'127.0.0.1';
  app.on('error',e=>{console.error(e.message); process.exitCode=1;});
  app.listen(port,bind,()=>console.log('Meridian running at http://'+bind+':'+port+'/'));
}
if (require.main===module) start().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={reader,createServer};
