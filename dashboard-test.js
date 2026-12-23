'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createServer} = require('./server');
const {symbols} = require('./market-feed');

async function main(){
  const app=createServer(null);
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
  try {
    const base='http://127.0.0.1:'+app.address().port+'/';
    const get=async file=>{
      const response=await fetch(base+file);
      assert.equal(response.status,200,file);
      return response.text();
    };
    const assets=new Set();
    for(const page of ['','valuation.html','earnings.html','nvidia.html','ai.html','learn.html','macro.html']){
      const html=await get(page);
      assert.ok(html.includes('terminal.js'));
      for(const [,src] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
        if(!src.startsWith('#')&&!src.includes('://'))assets.add(src.split('#')[0]);
      }
    }
    for(const file of assets)await get(file);
    for(const s of symbols)if(!s.startsWith('XL'))await get('icons/'+s+'.svg');
    for(const name of ['news','markets']){
      const file='data/'+name;
      const offline='window.'+name+'Snapshot='+JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,file+'.json'),'utf8')))+';\n';
      assert.ok(await get(file+'.js')===offline,'Run npm run snapshot to synchronize the '+name+' browser copy');
    }
    assert.deepEqual(JSON.parse(await get('api/status')),{sec:false});
    assert.equal((await fetch(base+'api/market/UNKNOWN')).status,404);
    assert.equal((await fetch(base+'sec/AAPL',{headers:{'x-toolkit':'company-facts'}})).status,503);
    console.log('Dashboard assets, issuer configuration and snapshot consistency passed.');
  } finally {
    app.close();
    app.closeAllConnections();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
