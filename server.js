// Optional local SEC reader. Node 18+ with no packages. Never proxy arbitrary URLs.
'use strict';
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {setTimeout:delay}=require('node:timers/promises');
const {createInterface}=require('node:readline/promises');
const assets=new Set(('index.html style.css research.css app.js model.js storage.js analysis.js desk.js filings.js workbook.js '+
  'nvidia.html nvda.js case.js case.css earnings.html earnings-model.js earnings.css earnings.js tracker.js '+
  'ai.html ai.css ai.js ai-model.js ai-feed.js AI.md learn.html learn.css learn.js lessons.js README.md NVIDIA.md EARNINGS.md RESEARCH.md').split(' '));
const types={html:'text/html',js:'text/javascript',css:'text/css',md:'text/plain'};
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
function createServer(lookup) {
  return http.createServer(async (req,res)=>{
    const host='127.0.0.1:'+req.socket.localPort;
    const reply=(status,text,mime='text/plain')=>{
      res.writeHead(status,{'Content-Type':mime+'; charset=utf-8','X-Content-Type-Options':'nosniff',
        'Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'});
      res.end(text);
    };
    if (req.method!=='GET'||req.headers.host!==host ||
        (req.headers.origin && req.headers.origin!=='http://'+host)) return reply(403,'Local requests only.');
    const asset=req.url==='/'?'index.html':req.url.slice(1);
    if (assets.has(asset)) {
      try { return reply(200,await fs.readFile(path.join(__dirname,asset)),types[asset.split('.').pop()]); }
      catch { return reply(404,'File missing. Extract the full toolkit.'); }
    }
    const code=/^\/sec\/([A-Z0-9.-]{1,12})$/.exec(req.url)?.[1];
    if (!code) return reply(404,'Unknown path.');
    if (req.headers['x-toolkit']!=='company-facts') return reply(403,'Open the local toolkit first.');
    try { return reply(200,JSON.stringify(await lookup(code)),'application/json'); }
    catch (e) { return reply(502,e.message+' You can also open a saved SEC JSON file.'); }
  });
}
async function start() {
  let agent=process.env.SEC_USER_AGENT;
  if (!agent) {
    const rl=createInterface({input:process.stdin,output:process.stdout});
    agent=await rl.question('Name and email for the SEC User-Agent header (sent to SEC only) > ');
    rl.close();
  }
  const app=createServer(reader(agent));
  app.on('error',e=>{console.error(e.message); process.exitCode=1;});
  app.listen(8765,'127.0.0.1',()=>console.log('Open http://127.0.0.1:8765/ · Ctrl+C stops the server.'));
}
if (require.main===module) start().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={reader,createServer};
