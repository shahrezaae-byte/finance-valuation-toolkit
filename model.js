/* Transparent calculations; all amounts must use consistent units. */
(function(root){
'use strict';
function forecast(a){
 const required=['revenue','growth','margin','tax','da','capex','nwc','wacc','terminalGrowth','cash','debt','shares'];
 if(required.some(k=>!Number.isFinite(a[k]))) throw Error('Enter a valid number for every assumption.');
 if(a.revenue<0 || a.shares<=0 || a.cash<0 || a.debt<0) throw Error('Revenue, cash and debt must be nonnegative, and shares must be positive.');
 if(a.growth<=-100 || a.terminalGrowth<=-100 || a.wacc<=-100 || a.tax<0 || a.tax>100 || a.da<0 || a.capex<0) throw Error('Growth and WACC must exceed -100%; tax must be 0–100%; D&A and capex must be nonnegative.');
 if(a.wacc<=a.terminalGrowth) throw Error('WACC must exceed terminal growth for the perpetual-growth formula.');
 let rev=a.revenue; const rows=[]; let pv=0;
 for(let y=1;y<=5;y++){rev*=1+a.growth/100; const ebit=rev*a.margin/100, tax=Math.max(0,ebit)*a.tax/100, da=rev*a.da/100, capex=rev*a.capex/100, nwc=rev*a.nwc/100, fcf=ebit-tax+da-capex-nwc, discounted=fcf/Math.pow(1+a.wacc/100,y); pv+=discounted; rows.push({year:y,revenue:rev,ebit,tax,da,capex,nwc,fcf,discounted});}
 const terminalFcf=rows[4].fcf*(1+a.terminalGrowth/100), terminal=terminalFcf/((a.wacc-a.terminalGrowth)/100), pvTerminal=terminal/Math.pow(1+a.wacc/100,5), ev=pv+pvTerminal, equity=ev+a.cash-a.debt;
 return {rows,pv,terminalFcf,terminal,pvTerminal,ev,equity,perShare:equity/a.shares};
}
function multiples(a){const ev=a.ebitda*a.evMultiple, eq=ev+a.cash-a.debt;return {ev,evEquity:eq,evPerShare:eq/a.shares,peEquity:a.netIncome*a.peMultiple,pePerShare:a.netIncome*a.peMultiple/a.shares};}
function balance(a){const assets=a.cash+a.receivables+a.inventory+a.otherCurrentAssets+a.ppe+a.otherAssets, liabilities=a.payables+a.currentDebt+a.otherCurrentLiabilities+a.longDebt+a.otherLiabilities, equity=a.equity, difference=assets-liabilities-equity;return {assets,liabilities,equity,difference,balanced:Math.abs(difference)<0.005};}
const api={forecast,multiples,balance};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.FinanceModel=api;
})(typeof globalThis!=='undefined'?globalThis:this);
