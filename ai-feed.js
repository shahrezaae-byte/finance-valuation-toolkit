// Personal-use daily preview, one request per preset ticker. No uploaded symbols are sent.
const AIQuotes=(M=>{
  'use strict';
  async function refresh(request=fetch,onProgress=()=>{}) {
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),60000);
    const series=new Array(M.tickers.length);
    let next=0,done=0;
    async function worker() {
      while (next<M.tickers.length&&!controller.signal.aborted) {
        const i=next++, symbol=M.tickers[i];
        const url='https://getmarkethistory.com/api/v1/bars/stocks/us/'+symbol+'/1d';
        const res=await request(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,redirect:'error'});
        if (res.status===429) throw Error('Market History request limit reached. Wait at least a minute.');
        if (!res.ok) throw Error('Market History returned HTTP '+res.status+' for '+symbol+'.');
        series[i]=M.parseBars(await res.text(),symbol);
        if (series[i].length<63) throw Error('Incomplete daily history for '+symbol+'.');
        onProgress(++done,M.tickers.length);
      }
    }
    try {
      await Promise.all([worker(),worker(),worker()]);
      const rows=series.flat();
      const data=M.align(rows);
      if (data.symbols.length!==M.tickers.length-1) throw Error('Incomplete basket. Try again later.');
      return rows;
    } finally {
      clearTimeout(timeout);
      controller.abort();
    }
  }
  return {refresh};
})(typeof module==='undefined'?AIMarket:require('./ai-model.js'));
if (typeof module!=='undefined') module.exports=AIQuotes;
