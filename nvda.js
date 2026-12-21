// USD millions. Source map and grouping conventions in NVIDIA.md.
// NVIDIA Q3 FY27 release and Form 10-Q for October 25, 2026.
const NvidiaCase = (() => {
  'use strict';

  const actual = Object.freeze({
    sales: 293681, cost: 73705, gross: 219976, opex: 20829 + 4356,
    ebit: 194791, other: 25636 + 728, interest: 728, pretax: 220427,
    tax: 37130, net: 183297,
    da: 3378, sbc: 6042, adjustments: 1658 + 829 - 25474 - 298,
    wcCash: -42642 - 18352 - 7846 + 8550 + 9666 + 3867,
    cfo: 122675, capex: -8856, investments: 47821 + 9493 - 58100 - 33191 - 3031,
    cfi: -45864, debtFlow: 24896 - 1000, dividends: -12316, buybacks: -61166,
    otherFin: 795 - 6238 - 2944 - 147 - 207, cff: -58327,
    start: 10605, change: 18484, end: 29089,
    cash: 29089, securities: 24423 + 44219, ar: 81033, inventory: 39724,
    prepaid: 3506, current: 221994, fixed: 19227 + 4056,
    otherAssets: 6383 + 26451 + 11383 + 65528 + 17166, assets: 372188,
    ap: 21074, accrued: 33287, debt: 32371, otherLiab: 5777 + 13013,
    liabilities: 105522, re: 256394, otherEquity: 24 + 10307 - 59, equity: 266666
  });

  // Q4 uses a 14-week stub. Each subsequent entry is one fiscal year.
  const defaults = Object.freeze({
    q4Sales: 130000, q4Margin: 71.5, q4Opex: 11000,
    growth: 25, fade: 5, margin: 71, opexRate: 9, taxRate: 17,
    dso: 64, dio: 124, dpo: 66, capexRate: 3.5, depreciation: 22,
    sbcRate: 2, interestRate: 5, debtFlow: 0, payout: 10, repurchase: 30,
    wacc: 10, terminal: 3
  });

  function project(prev, a, year) {
    const stub = year === 0;
    const days = stub ? 98 : 365;
    const weight = stub ? 98 / 365 : 1;
    const growth = (a.growth - a.fade * (year - 1)) / 100;
    const sales = stub ? a.q4Sales : prev.sales * (1 + growth);
    const gross = sales * (stub ? a.q4Margin : a.margin) / 100;
    const cost = sales - gross;
    const opex = stub ? a.q4Opex : sales * a.opexRate / 100;
    const ebit = gross - opex;
    const debtFlow = stub ? 0 : a.debtFlow;
    const debt = prev.debt + debtFlow;
    if (debt < 0) throw Error('Scheduled repayments exceed outstanding debt. Reduce annual net repayment.');
    const interest = (prev.debt + debt) / 2 * a.interestRate / 100 * weight;
    const pretax = ebit - interest;
    const tax = Math.max(0, pretax) * a.taxRate / 100;
    const net = pretax - tax;

    const ar = sales * a.dso / days;
    const inventory = cost * a.dio / days;
    const ap = cost * a.dpo / days;
    const wcCash = prev.ar - ar + prev.inventory - inventory + ap - prev.ap;
    const capex = -sales * a.capexRate / 100;
    const da = prev.fixed * a.depreciation / 100 * weight;
    const fixed = prev.fixed - capex - da;
    const sbc = sales * a.sbcRate / 100;
    const cfo = net + da + sbc + wcCash;
    const cfi = capex;
    const dividends = -Math.max(0, net) * a.payout / 100;
    const buybacks = -Math.max(0, net) * a.repurchase / 100;
    const cff = debtFlow + dividends + buybacks;
    const start = prev.cash;
    const change = cfo + cfi + cff;
    const end = start + change;
    const cash = end;
    const { securities, prepaid, otherAssets, accrued, otherLiab } = prev;
    const current = cash + securities + ar + inventory + prepaid;
    const assets = current + fixed + otherAssets;
    const liabilities = ap + accrued + debt + otherLiab;
    const re = prev.re + net + dividends + buybacks;
    const otherEquity = prev.otherEquity + sbc;
    const equity = re + otherEquity;
    // Retain SBC as an economic expense in the DCF.
    const ufcf = ebit - Math.max(0, ebit) * a.taxRate / 100 + da + capex + wcCash;
    return {
      sales, cost, gross, opex, ebit, other: 0, interest, pretax, tax, net,
      da, sbc, adjustments: 0, wcCash, cfo, capex, investments: 0, cfi,
      debtFlow, dividends, buybacks, otherFin: 0, cff, start, change, end,
      cash, securities, ar, inventory, prepaid, current, fixed, otherAssets,
      assets, ap, accrued, debt, otherLiab, liabilities, re, otherEquity, equity, ufcf
    };
  }

  // Add only flows. Both Q4 and full-year closing balances refer to the same date.
  function fiscalYear(stub) {
    const full = { ...stub, start: actual.start };
    delete full.ufcf;
    for (const key of [
      'sales','cost','gross','opex','ebit','other','interest','pretax','tax','net',
      'da','sbc','adjustments','wcCash','cfo','capex','investments','cfi',
      'debtFlow','dividends','buybacks','otherFin','cff','change'
    ]) full[key] += actual[key];
    return full;
  }

  function gaps(p, prev) {
    const out = {
      income: p.sales - p.cost - p.opex + p.other - p.interest - p.tax - p.net,
      operations: p.net + p.sbc + p.da + p.adjustments + p.wcCash - p.cfo,
      cash: p.start + p.cfo + p.cfi + p.cff - p.end,
      tie: p.end - p.cash,
      assets: p.cash + p.securities + p.ar + p.inventory + p.prepaid + p.fixed + p.otherAssets - p.assets,
      claims: p.ap + p.accrued + p.debt + p.otherLiab + p.re + p.otherEquity - p.assets,
      balance: p.assets - p.liabilities - p.equity
    };
    if (prev) {
      out.debtRoll = p.debt - prev.debt - p.debtFlow;
      out.equityRoll = p.equity - prev.equity - p.net - p.dividends - p.buybacks - p.sbc;
      out.fixedRoll = p.fixed - prev.fixed + p.capex + p.da;
    }
    return out;
  }

  function run(a = defaults) {
    for (const k of Object.keys(defaults)) {
      if (!Number.isFinite(a[k])) throw Error('Complete all assumptions with numbers.');
    }
    if (a.q4Sales <= 0 || a.q4Opex < 0 || Math.min(a.growth, a.growth - 4 * a.fade) <= -100)
      throw Error('Use positive revenue, nonnegative expenses and annual growth above −100%.');
    for (const k of ['margin','q4Margin','taxRate','depreciation','payout','repurchase','sbcRate']) {
      if (a[k] < 0 || a[k] > 100) throw Error('Use percentages between 0 and 100 for margins, tax, depreciation, SBC and payouts.');
    }
    if (Math.min(a.opexRate,a.interestRate,a.capexRate,a.dso,a.dio,a.dpo) < 0)
      throw Error('Days, expenses, interest rates and investment rates must be nonnegative.');

    const stub = project(actual, a, 0);
    const full = fiscalYear(stub);
    const periods = [actual, stub, full];
    const checks = [gaps(actual), gaps(stub, actual), gaps(full)];
    for (let year = 1; year <= 5; year++) {
      const prev = periods.at(-1);
      const p = project(prev, a, year);
      periods.push(p);
      checks.push(gaps(p, prev));
    }
    if (periods.some(p => !Object.values(p).every(Number.isFinite))) throw Error('Inputs exceed the calculation range.');
    const reconciled = checks.every(group => Object.values(group).every(x => Math.abs(x) < 0.005));
    const shortfall = periods.some(p => p.cash < 0);
    const result = { periods, checks, reconciled, shortfall };
    if (!reconciled || shortfall) return { ...result, issue: 'Resolve the funding or reconciliation issue before using the DCF.' };
    if (a.wacc <= 0 || a.wacc <= a.terminal || a.terminal <= -100 || periods.at(-1).ufcf <= 0)
      return { ...result, issue: 'Use positive WACC above terminal growth, growth above −100% and positive final cash flow.' };
    const factor = 1 + a.wacc / 100;
    const pv = periods.slice(3).map((p, i) => p.ufcf / factor ** (i + 1));
    const tv = periods.at(-1).ufcf * (1 + a.terminal / 100) / ((a.wacc - a.terminal) / 100);
    const pvTerminal = tv / factor ** 5;
    const ev = pv.reduce((sum, x) => sum + x, pvTerminal);
    if (![ev, pvTerminal, tv, ...pv].every(Number.isFinite)) throw Error('DCF exceeds the calculation range.');
    return { ...result, pv, pvTerminal, ev };
  }
  return { defaults, run, gaps };
})();
if (typeof module !== 'undefined') module.exports = NvidiaCase;
