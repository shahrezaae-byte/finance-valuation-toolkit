// Rates in percentage points, amounts and shares in matching units.
const FinanceModel = (() => {
  'use strict';
  function check(values, message = 'Complete all numeric fields.') {
    if (!values.every(Number.isFinite)) throw Error(message);
  }
  function wacc(a) {
    const {riskFree, beta, premium, debtCost, debtWeight, tax} = a;
    check([riskFree, beta, premium, debtCost, debtWeight, tax]);
    if (Math.min(debtWeight, tax) < 0 || Math.max(debtWeight, tax) > 100 ||
        debtCost < 0 || premium < 0) throw Error('Check debt weight, tax rate, debt cost and equity premium.');
    const equityCost = riskFree + beta * premium;
    const afterTax = debtCost * (1 - tax / 100);
    const equityPart = equityCost * (1 - debtWeight / 100);
    const debtPart = afterTax * debtWeight / 100;
    const rate = equityPart + debtPart;
    check([equityCost, afterTax, rate]);
    return {equityCost, afterTax, equityPart, debtPart, rate};
  }

  function bridge(ev, {cash, investments = 0, debt, preferred = 0, minority = 0,
                       leases = 0, claims = 0, shares}) {
    const items = [cash, investments, debt, preferred, minority, leases, claims];
    check([ev, shares, ...items]);
    if (shares <= 0 || items.some(x => x < 0))
      throw Error('Enter positive diluted shares and nonnegative bridge amounts.');
    const equity = ev + cash + investments - debt - preferred - minority - leases - claims;
    check([equity, equity / shares], 'Bridge exceeds numeric limits.');
    return {equity, perShare:equity / shares};
  }

  function operations(a) {
    const {revenue, growth, margin, tax, da, capex, nwc} = a;
    check([revenue, growth, margin, tax, da, capex, nwc]);
    if (revenue <= 0 || growth <= -100 || tax < 0 || tax > 100 || da < 0 || capex < 0)
      throw Error('Use positive revenue, growth above −100%, tax of 0–100% and nonnegative D&A and capex.');
    let rev = revenue;
    const rows = [];
    for (let year = 1; year <= 5; year++) {
      rev *= 1 + growth / 100;
      const ebit = rev * margin / 100;
      const taxes = Math.max(0, ebit) * tax / 100;
      const dep = rev * da / 100;
      const spend = rev * capex / 100;
      const change = rev * nwc / 100;
      const fcf = ebit - taxes + dep - spend - change;
      rows.push({year, revenue:rev, ebit, tax:taxes, da:dep, capex:spend, nwc:change,
        fcf});
    }
    check(rows.flatMap(Object.values), 'Forecast exceeds numeric limits.');
    return rows;
  }
  function forecast(a) {
    const {wacc, terminalGrowth} = a;
    check([wacc, terminalGrowth]);
    if (wacc <= 0 || wacc <= terminalGrowth || terminalGrowth <= -100)
      throw Error('WACC must be positive and higher than terminal growth. Growth must exceed −100%.');
    const rows = operations(a).map(row => ({...row, discounted:row.fcf / (1 + wacc / 100) ** row.year}));
    const pv = rows.reduce((sum, row) => sum + row.discounted, 0);
    const terminalFcf = rows[4].fcf * (1 + terminalGrowth / 100);
    if (terminalFcf <= 0) throw Error('A perpetual growth DCF needs positive terminal free cash flow.');
    const terminal = terminalFcf / ((wacc - terminalGrowth) / 100);
    const pvTerminal = terminal / (1 + wacc / 100) ** 5;
    const ev = pv + pvTerminal;
    check([terminal, ev], 'Forecast exceeds numeric limits.');
    return {rows, pv, terminalFcf, terminal, pvTerminal, ev, ...bridge(ev,a)};
  }
  function value(a) {
    const rate = a.manual ? a.wacc : wacc(a).rate;
    return {...forecast({...a, wacc:rate}), rate};
  }

  function stats(values) {
    const xs = values.filter(x => Number.isFinite(x) && x > 0).sort((a,b) => a-b);
    const n = xs.length;
    if (!n) return {n};
    return {n, min:xs[0], max:xs[n-1], median:(xs[Math.floor((n-1)/2)] + xs[Math.floor(n/2)]) / 2};
  }
  function peer(p) {
    const {cap, debt, cash, extra, ebitda, earnings} = p;
    if (!p.name.trim() || ![cap,debt,cash,extra,ebitda,earnings].every(Number.isFinite) ||
        cap <= 0 || debt < 0 || cash < 0) return {invalid:true};
    const ev = cap + debt + extra - cash;
    return {ev, multiple:ebitda > 0 && ev > 0 ? ev/ebitda : null, pe:earnings > 0 ? cap/earnings : null};
  }
  function multiples(a) {
    const ev = a.ebitda * a.evMultiple;
    const {equity, perShare} = bridge(ev, a);
    const peEquity = a.netIncome * a.peMultiple;
    return {ev, evEquity:equity, evPerShare:perShare, peEquity, pePerShare:peEquity/a.shares};
  }
  function balance(a) {
    check(Object.values(a));
    const assets = a.cash+a.receivables+a.inventory+a.otherCurrentAssets+a.ppe+a.otherAssets;
    const liabilities = a.payables+a.currentDebt+a.otherCurrentLiabilities+a.longDebt+a.otherLiabilities;
    const difference = assets-liabilities-a.equity;
    return {assets, liabilities, equity:a.equity, difference, balanced:Math.abs(difference)<0.005};
  }
  return {wacc, bridge, operations, forecast, value, stats, peer, multiples, balance};
})();
if (typeof module !== 'undefined') module.exports = FinanceModel;
