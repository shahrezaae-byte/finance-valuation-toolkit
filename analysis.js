// Currency and shares use the same scale as the valuation. Rates are percentage points.
const Research = (F => {
  'use strict';
  const defaults = {
    market:{price:18},
    ranges:{growthBand:4,marginBand:3,rateBand:1.5,terminalBand:0.75,seed:42},
    buyout:{entry:9,exit:9,leverage:4,coupon:7,sweep:100,fees:25},
    merger:{buyerIncome:420,buyerShares:200,buyerPrice:36,premium:20,stock:50,borrow:30,
      interest:6,cashYield:3,synergy:30,amortization:8},
    health:{priorSales:920,priorIncome:88,currentFloor:1,leverageLimit:3},
    plan:{budget:100,dividend:20,buyback:30,reinvest:30,paydown:20,roic:14,cost:6},
    memo:{view:'',risk:'',catalyst:'',invalidate:''}
  };
  function numbers(...xs) {
    if (!xs.every(Number.isFinite)) throw Error('Complete the required numeric inputs.');
  }
  function positive(...xs) {
    numbers(...xs);
    if (xs.some(x=>x<=0)) throw Error('Check the inputs that must be positive.');
  }
  function nonnegative(...xs) {
    numbers(...xs);
    if (xs.some(x=>x<0)) throw Error('Use nonnegative amounts and rates.');
  }
  function rate(a) {
    const r = a.manual ? a.wacc : F.wacc(a).rate;
    positive(r);
    return r;
  }
  function reverse(a,price) {
    positive(price);
    // At constant margins and positive FCF, EV increases strictly with growth.
    const wacc=rate(a);
    const solve=growth=>F.forecast({...a,wacc,growth}).perShare;
    let lo=-99.99, hi=500;
    if (price<solve(lo) || price>solve(hi))
      throw Error('No implied growth between −99.99% and 500%. Review price, scale and net claims.');
    for (let i=0;i<60;i++) {
      const mid=(lo+hi)/2;
      if (solve(mid)<price) lo=mid;
      else hi=mid;
    }
    const growth=(lo+hi)/2;
    const result=F.forecast({...a,wacc,growth});
    return {growth,price:result.perShare,ev:result.ev,sales:result.rows[4].revenue};
  }
  function simulate(a,price,bands) {
    const {growthBand,marginBand,rateBand,terminalBand,seed}=bands;
    positive(price);
    nonnegative(growthBand,marginBand,rateBand,terminalBand);
    if (!Number.isInteger(seed)||seed<0||seed>4294967295) throw Error('Use an integer seed from 0 to 4,294,967,295.');
    const wacc=F.value(a).rate;
    if (wacc-rateBand <= Math.max(0,a.terminalGrowth+terminalBand) ||
        a.growth-growthBand<=-100 || a.terminalGrowth-terminalBand<=-100)
      throw Error('Narrow the ranges so every draw has positive WACC above perpetual growth and growth above −100%.');
    // Check the worst cash margin first. Never silently discard invalid draws.
    try { F.forecast({...a,wacc,margin:a.margin-marginBand}); }
    catch { throw Error('Narrow the margin range to keep terminal cash flow positive in every draw.'); }
    let s=seed;
    function random() {
      s=(Math.imul(1664525,s)+1013904223)>>>0;
      return s/4294967296;
    }
    const draw=(center,band)=>center+(random()-random())*band;
    const draws=[];
    for (let i=0;i<10000;i++) {
      const d={growth:draw(a.growth,growthBand),margin:draw(a.margin,marginBand),
        wacc:draw(wacc,rateBand),terminalGrowth:draw(a.terminalGrowth,terminalBand)};
      draws.push({...d,perShare:F.forecast({...a,...d}).perShare});
    }
    const values=draws.map(x=>x.perShare).sort((x,y)=>x-y);
    const n=values.length;
    const quantile=p=>{
      const x=p*(n-1), i=Math.floor(x);
      return values[i]+(values[i+1]-values[i])*(x-i);
    };
    const low=values[0], high=values[n-1];
    const width=(high-low)/20;
    const bins=Array.from({length:width?20:1},(_,i)=>({low:low+width*i,high:i===19?high:low+width*(i+1),count:0}));
    for (const v of values) bins[width?Math.min(19,Math.floor((v-low)/width)):0].count++;
    return {draws,bins,mean:values.reduce((sum,x)=>sum+x/n,0),p10:quantile(.1),median:quantile(.5),
      p90:quantile(.9),above:100*values.filter(v=>v>price).length/n};
  }

  // One tranche, opening-balance interest, residual cash retained until the exit.
  function lbo(a,ebitda,p) {
    positive(ebitda,p.entry,p.exit);
    nonnegative(p.leverage,p.coupon,p.sweep,p.fees);
    if (p.sweep>100) throw Error('The annual cash sweep cannot exceed 100%.');
    const ev=p.entry*ebitda, financing=p.leverage*ebitda;
    const sponsor=ev+p.fees-financing;
    if (sponsor<=0) throw Error('Reduce borrowing. Sponsor equity must be positive.');
    let debt=financing, cash=0;
    const rows=F.operations(a).map(o=>{
      const open=debt, interest=open*p.coupon/100;
      const tax=Math.max(0,o.ebit-interest)*a.tax/100;
      const available=o.ebit-interest-tax+o.da-o.capex-o.nwc;
      const payment=Math.min(debt,Math.max(0,available)*p.sweep/100);
      debt-=payment;
      cash+=available-payment;
      numbers(debt,cash);
      return {...o,ebitda:o.ebit+o.da,open,interest,tax,available,payment,debt,cash};
    });
    const shortfall=rows.find(o=>o.cash< -1e-8);
    const exitEV=rows.at(-1).ebitda*p.exit;
    if (exitEV<=0) throw Error('Exit EBITDA must be positive to use an exit multiple.');
    const proceeds=shortfall?null:Math.max(0,exitEV-debt+cash);
    const moic=shortfall?null:proceeds/sponsor;
    const irr=shortfall?null:100*(moic**(1/rows.length)-1);
    numbers(ev,financing,sponsor,exitEV,irr??0,moic??0);
    return {ev,financing,sponsor,rows,debt,paid:financing-debt,cash,exitEV,proceeds,moic,irr,shortfall:shortfall?.year};
  }
  function merger(a,income,price,p) {
    positive(price,a.shares,p.buyerPrice,p.buyerShares);
    numbers(p.buyerIncome,income,p.synergy,p.premium);
    nonnegative(p.stock,p.borrow,p.interest,p.cashYield,p.amortization,a.tax);
    if (p.premium<=-100||p.stock+p.borrow>100||a.tax>100)
      throw Error('Premium must exceed −100%. Check the tax rate and keep stock plus debt at or below 100%.');
    const offer=price*(1+p.premium/100);
    const purchase=offer*a.shares, stock=purchase*p.stock/100, borrowing=purchase*p.borrow/100;
    const cash=purchase*(100-p.stock-p.borrow)/100;
    const issued=stock/p.buyerPrice;
    const interest=borrowing*p.interest/100, lost=cash*p.cashYield/100;
    const adjustments=(p.synergy-interest-lost-p.amortization)*(1-a.tax/100);
    const combined=p.buyerIncome+income+adjustments;
    const before=p.buyerIncome/p.buyerShares, after=combined/(p.buyerShares+issued);
    const delta=after-before;
    const change=before>0?100*delta/before:null;
    const breakEven=a.tax===100?null:interest+lost+p.amortization+(before*issued-income)/(1-a.tax/100);
    numbers(offer,purchase,issued,before,after,change??0,breakEven??0);
    return {offer,purchase,stock,borrowing,cash,issued,interest,lost,adjustments,combined,before,after,delta,change,breakEven};
  }

  function health(a,b,t,h) {
    positive(h.currentFloor,h.leverageLimit);
    const sum=(...xs)=>xs.every(x=>Number.isFinite(x)&&x>=0)?xs.reduce((v,x)=>v+x,0):null;
    const ca=sum(b.cash,b.receivables,b.inventory,b.otherCurrentAssets);
    const cl=sum(b.payables,b.currentDebt,b.otherCurrentLiabilities);
    const debt=sum(b.currentDebt,b.longDebt);
    const current=ca!=null && cl>0?ca/cl:null;
    const net=debt!=null && Number.isFinite(b.cash) && b.cash>=0?debt-b.cash:null;
    const leverage=net!=null && t.ebitda>0?net/t.ebitda:null;
    const margin=(income,sales)=>Number.isFinite(income)&&sales>0?100*income/sales:null;
    const now=margin(t.netIncome,a.revenue), prior=margin(h.priorIncome,h.priorSales);
    const change=now!=null&&prior!=null?now-prior:null;
    const checks=[
      ['Liquidity',current==null?null:current<h.currentFloor,cl===0?'No current liabilities. Ratio undefined.':'Current assets ÷ current liabilities below '+h.currentFloor+'× triggers review.'],
      ['Leverage',Number.isFinite(t.ebitda)&&t.ebitda<=0?true:leverage==null?null:leverage>h.leverageLimit,
        'Net debt / EBITDA above '+h.leverageLimit+'× or nonpositive EBITDA triggers review.'],
      ['Profitability',change==null?null:change<0||now<0,'Falling or negative net margin triggers review.']
    ];
    return {ca,cl,net,current,leverage,now,prior,change,checks};
  }
  function allocation(a,income,price,p) {
    positive(price,a.shares);
    numbers(income,p.roic);
    nonnegative(a.debt,a.tax,p.budget,p.dividend,p.buyback,p.reinvest,p.paydown,p.cost);
    if (a.tax>100||p.paydown>a.debt) throw Error('Check tax and keep debt repayment within outstanding debt.');
    const remaining=p.budget-p.dividend-p.buyback-p.reinvest-p.paydown;
    if (remaining< -1e-8) throw Error('Allocations exceed available cash by '+(-remaining).toFixed(2)+'.');
    const retired=p.buyback/price;
    const shares=a.shares-retired;
    if (shares<=0) throw Error('Buybacks must leave shares outstanding.');
    const savings=p.paydown*p.cost/100*(1-a.tax/100);
    const profit=p.reinvest*p.roic/100;
    const before=income/a.shares, after=(income+savings+profit)/shares;
    const wacc=rate(a);
    const economic=p.reinvest*(p.roic-wacc)/100;
    numbers(remaining,before,after,economic);
    return {remaining,retired,shares,savings,profit,before,after,economic,wacc,
      dps:p.dividend/a.shares,yield:100*p.dividend/a.shares/price,debt:a.debt-p.paydown,
      buybackEPS:income/shares-before};
  }
  return {defaults,reverse,simulate,lbo,merger,health,allocation};
})(typeof module==='undefined'?FinanceModel:require('./model.js'));
if (typeof module!=='undefined') module.exports=Research;
