// Extract selected US GAAP statement lines from SEC Company Facts. All model amounts in millions.
const Filings=(()=>{
  'use strict';
  const lines={
    revenue:['Revenue','RevenueFromContractWithCustomerExcludingAssessedTax','Revenues','SalesRevenueNet','RevenueFromContractWithCustomerIncludingAssessedTax'],
    ebit:['Operating income','OperatingIncomeLoss'],
    income:['Net income','NetIncomeLoss','ProfitLoss'],
    shares:['Weighted diluted shares','WeightedAverageNumberOfDilutedSharesOutstanding'],
    cfo:['Operating cash flow','NetCashProvidedByUsedInOperatingActivities'],
    cfi:['Investing cash flow','NetCashProvidedByUsedInInvestingActivities'],
    cff:['Financing cash flow','NetCashProvidedByUsedInFinancingActivities'],
    capex:['Capital spending','PaymentsToAcquirePropertyPlantAndEquipment','PaymentsToAcquireProductiveAssets'],
    da:['D&A','DepreciationDepletionAndAmortization','DepreciationAndAmortization'],
    depreciation:['Depreciation','Depreciation'],
    amortization:['Intangible amortization','AmortizationOfIntangibleAssets'],
    securities:['Short-term investments','ShortTermInvestments','MarketableSecuritiesCurrent'],
    cash:['Cash and equivalents','CashAndCashEquivalentsAtCarryingValue'],
    ar:['Receivables','AccountsReceivableNetCurrent'],
    inventory:['Inventory','InventoryNet'],
    ca:['Current assets','AssetsCurrent'],
    ppe:['Net PP&E','PropertyPlantAndEquipmentNet'],
    assets:['Assets','Assets'],
    ap:['Payables','AccountsPayableCurrent'],
    currentDebt:['Current debt','DebtCurrent','ShortTermBorrowingsAndCurrentMaturitiesOfLongTermDebt','LongTermDebtCurrent'],
    short:['Short-term borrowings','ShortTermBorrowings','CommercialPaper'],
    cl:['Current liabilities','LiabilitiesCurrent'],
    longDebt:['Noncurrent debt','LongTermDebtNoncurrent'],
    liabilities:['Liabilities','Liabilities'],
    equity:['Equity','StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest','StockholdersEquity']
  };
  const flows=new Set(['revenue','ebit','income','shares','cfo','cfi','cff','capex','da','depreciation','amortization']);
  const date=s=>typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s));
  function parse(data) {
    const facts=data?.facts?.['us-gaap'];
    if (!facts || typeof data.entityName!=='string' || !/^\d{1,10}$/.test(String(data.cik)))
      throw Error('Choose an SEC Company Facts JSON file with US GAAP tags.');
    const years=new Map();
    for (const [key,[, ...tags]] of Object.entries(lines)) {
      const unit=key==='shares'?'shares':'USD';
      for (const [idx,tag] of tags.entries()) {
        const rows=facts[tag]?.units?.[unit];
        if (!Array.isArray(rows)) continue;
        for (const row of rows) {
          if (!row || !['10-K','10-K/A'].includes(row.form) || row.fp!=='FY' ||
              !date(row.end)||!date(row.filed)||!Number.isFinite(row.val)||
              !/^\d{10}-\d\d-\d{6}$/.test(row.accn)) continue;
          if (flows.has(key)) {
            const days=(Date.parse(row.end)-Date.parse(row.start))/86400000+1;
            if (!date(row.start)||!(days>=335&&days<=395)) continue;
          } else if (row.start) continue;
          if (!years.has(row.end)) years.set(row.end,{end:row.end,sources:{}});
          const y=years.get(row.end);
          const prev=y.sources[key];
          if (prev && (prev.filed>row.filed || (prev.filed===row.filed && prev.idx<=idx))) continue;
          y.sources[key]={tag,idx,filed:row.filed,accn:row.accn,form:row.form};
          y[key]=row.val/1e6;
        }
      }
    }
    const reports=[...years.values()].filter(y=>y.revenue>0 || Number.isFinite(y.income))
      .sort((a,b)=>b.end.localeCompare(a.end)).slice(0,3);
    if (!reports.length) throw Error('No supported annual US GAAP revenue or net income in USD found in 10-K filings.');
    return {company:data.entityName.slice(0,200),cik:String(data.cik).padStart(10,'0'),reports};
  }
  function apply(data,template) {
    const [y,prev]=data.reports;
    const prior=prev && Math.abs((Date.parse(y.end)-Date.parse(prev.end))/86400000-365)<31?prev:{};
    const calc=(fn,...values)=>values.every(Number.isFinite)?fn(...values):null;
    const residual=(total,...items)=>calc((t,...xs)=>xs.reduce((v,x)=>v-x,t),total,...items);
    const sum=(x,y)=>calc((a,b)=>a+b,x,y);
    const state=structuredClone(template);
    const da=y.da??sum(y.depreciation,y.amortization);
    const current=y.sources.currentDebt?.tag==='LongTermDebtCurrent'?sum(y.currentDebt,y.short??0):y.currentDebt;
    const source=y.sources.revenue||y.sources.income;
    const ref='https://data.sec.gov/api/xbrl/companyfacts/CIK'+data.cik+'.json';
    state.meta={name:data.company,period:'FY ended '+y.end,units:'USD millions',
      notes:'SEC '+source.form+' · '+source.accn+' · '+ref+' · Review debt, excess cash, other claims and weighted shares. Unmapped items need verification. Forecast and deal rates are illustrations.'};
    if (y.da==null && da!=null) state.meta.notes+=' D&A approximated by depreciation plus intangible amortization.';
    if (y.sources.currentDebt?.tag==='LongTermDebtCurrent')
      state.meta.notes+=' Current debt uses current maturities'+(y.short!=null?' plus '+y.sources.short.tag:'. Check for other short-term borrowing')+'.';
    state.meta.notes+=' Other investment and claim adjustments start at zero. Check marketable securities.';
    state.common={...state.common,revenue:y.revenue??null,cash:y.cash??null,debt:sum(current,y.longDebt),shares:y.shares??null};
    state.balance={cash:y.cash??null,receivables:y.ar??null,inventory:y.inventory??null,
      otherCurrentAssets:residual(y.ca,y.cash,y.ar,y.inventory),ppe:y.ppe??null,otherAssets:residual(y.assets,y.ca,y.ppe),
      payables:y.ap??null,currentDebt:current??null,otherCurrentLiabilities:residual(y.cl,y.ap,current),
      longDebt:y.longDebt??null,otherLiabilities:residual(y.liabilities,y.cl,y.longDebt),equity:y.equity??null};
    state.target.ebitda=sum(y.ebit,da);
    state.target.netIncome=y.income??null;
    state.peers=[];
    state.research=blankResearch(template.research);
    const r=state.research;
    r.health.priorSales=prior.revenue??null;
    r.health.priorIncome=prior.income??null;
    for (const c of state.cases) {
      for (const [k,v] of [['margin',y.ebit],['da',da],['capex',y.capex]])
        c[k]=Number.isFinite(v)&&y.revenue>0?100*v/y.revenue:null;
    }
    return state;
  }
  // Keep illustrative rates and multiples but never splice example dollars into a real company.
  function blankResearch(source) {
    const r=structuredClone(source);
    r.market.price=null;
    r.health.priorSales=r.health.priorIncome=null;
    for (const k of ['buyerIncome','buyerPrice','buyerShares','synergy','amortization']) r.merger[k]=null;
    for (const k of ['budget','dividend','buyback','reinvest','paydown']) r.plan[k]=null;
    r.buyout.fees=null;
    return r;
  }
  return {parse,lines,apply,blankResearch};
})();
if (typeof module!=='undefined') module.exports=Filings;
