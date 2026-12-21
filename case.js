'use strict';

const $ = id => document.getElementById(id);
const years = ['9M FY27A','Q4 FY27E','FY27E','FY28E','FY29E','FY30E','FY31E','FY32E'];
const sections = {
  'Q4 FY27 bridge': {
    q4Sales:'Revenue ($M)', q4Margin:'Gross margin (%)', q4Opex:'Operating expenses ($M)'
  },
  'Annual operations · FY28–32': {
    growth:'FY28 growth (%)', fade:'Annual fade (points)', margin:'Gross margin (%)', opexRate:'OpEx / sales (%)'
  },
  'Working capital and reinvestment': {
    dso:'Collection days', dio:'Inventory days', dpo:'Payable days', capexRate:'Capex / sales (%)',
    depreciation:'Annual D&A / opening fixed assets (%)', sbcRate:'Stock compensation / sales (%)'
  },
  'Tax, financing and valuation': {
    taxRate:'Tax rate (%)', interestRate:'Annual debt rate (%)', debtFlow:'Net borrowing / year from FY28 ($M)',
    payout:'Dividends / profit (%)', repurchase:'Buybacks / profit (%)', wacc:'WACC (%)', terminal:'Terminal growth (%)'
  }
};

const sheets = {
  'Income statement': {
    sales:'Revenue', cost:'Cost of revenue', gross:'Gross profit', opex:'Operating expenses',
    ebit:'Operating income', other:'Other income before interest expense', interest:'Interest expense',
    pretax:'Pretax income', tax:'Income taxes', net:'Net income'
  },
  'Balance sheet': {
    cash:'Cash and equivalents', securities:'Marketable securities', ar:'Receivables', inventory:'Inventory',
    prepaid:'Other current assets', current:'Current assets', fixed:'Net PP&E and intangibles',
    otherAssets:'Other long-term assets', assets:'Total assets', ap:'Trade payables', accrued:'Other current liabilities',
    debt:'Total borrowings', otherLiab:'Other long-term liabilities', liabilities:'Total liabilities',
    re:'Retained earnings', otherEquity:'Other equity', equity:'Total equity'
  },
  'Cash flow': {
    net:'Net income', da:'D&A', sbc:'Stock compensation', adjustments:'Other adjustments',
    wcCash:'Operating balance changes', cfo:'Cash from operations', capex:'Capex and intangibles',
    investments:'Other investing flows', cfi:'Investing cash flow', debtFlow:'Net borrowing',
    dividends:'Dividends', buybacks:'Share repurchases', otherFin:'Other financing flows',
    cff:'Financing cash flow', change:'Change in cash', start:'Opening cash', end:'Closing cash'
  },
  'Checks': {
    income:'Earnings bridge', operations:'Operating cash bridge', cash:'Cash roll-forward',
    tie:'Closing cash vs balance sheet', assets:'Asset components', claims:'Liabilities and equity components',
    balance:'Assets less liabilities and equity', debtRoll:'Debt roll-forward',
    equityRoll:'Equity roll-forward', fixedRoll:'Fixed asset roll-forward'
  }
};
const inputs = {};
for (const [title, fields] of Object.entries(sections)) {
  const group = document.createElement('fieldset');
  group.innerHTML = '<legend>' + title + '</legend>';
  for (const [key, label] of Object.entries(fields)) {
    const item = document.createElement('label');
    item.textContent = label;
    const input = document.createElement('input');
    input.type = 'number';
    input.name = key;
    input.step = 'any';
    input.value = NvidiaCase.defaults[key];
    inputs[key] = input;
    item.append(input);
    group.append(item);
  }
  $('drivers').append(group);
}

const reference = NvidiaCase.run();
const number = n => Math.abs(n).toLocaleString('en-US', {maximumFractionDigits:0});
const amount = n => n == null ? '—' : n <= -0.5 ? '(' + number(n) + ')' : number(n);
const billions = n => (n < 0 ? '−' : '') + '$' + (Math.abs(n) / 1000).toFixed(2) + 'B';
const totals = new Set(['gross','ebit','net','current','assets','liabilities','equity','cfo','cfi','cff','end','ufcf','pv']);
let selected = 'Income statement';
let result;

function tabulate(labels, fields, periods, checks = false) {
  const rows = Object.entries(fields).map(([key,label]) => {
    const cells = periods.map(p => {
      const value = p[key];
      const fail = checks && Math.abs(value) >= 0.005;
      const display = checks && value != null ? (fail ? value.toFixed(3) : '0.00') : amount(value);
      return '<td class="' + (fail ? 'bad' : '') + '">' + display + '</td>';
    }).join('');
    return '<tr class="' + (totals.has(key) ? 'total' : '') + '"><th scope="row">' + label + '</th>' + cells + '</tr>';
  }).join('');
  return '<div class="scroll" tabindex="0"><table><thead><tr><th scope="col">USD millions</th>' +
    labels.map(y => '<th scope="col">' + y + '</th>').join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
}

function showSheet() {
  for (const button of $('views').children) button.setAttribute('aria-pressed', button.textContent === selected);
  if (!result) return;
  const checks = selected === 'Checks';
  $('sheet').innerHTML = tabulate(years, sheets[selected], checks ? result.checks : result.periods, checks) +
    (checks ? '<p>Absolute differences below $0.005M pass. Dashes mark roll-forwards tested only for individual forecast periods.</p>' : '');
}
for (const title of Object.keys(sheets)) {
  const b = document.createElement('button');
  b.textContent = title;
  b.onclick = () => { selected = title; showSheet(); };
  $('views').append(b);
}

function chart(periods) {
  const scale = Math.max(1, ...periods.flatMap(p => [Math.abs(p.net), Math.abs(p.cfo)]));
  const bar = (value, kind) => '<div class="bar ' + kind + (value < 0 ? ' negative' : '') +
    '"><i style="width:' + Math.abs(value) / scale * 100 + '%"></i><b>' + billions(value) + '</b></div>';
  return '<div class="legend"><b>Net income</b><b>Operating cash flow</b></div>' +
    periods.map((p,i) => '<div class="bars"><strong>' + years[i + 2] + '</strong><div>' +
      bar(p.net, 'profit') + bar(p.cfo, 'operating') + '</div></div>').join('');
}
const dcfRows = { ebit:'Operating income', opTax:'Tax on EBIT', da:'D&A', capex:'Capex and intangibles',
  wcCash:'Operating balance changes', ufcf:'Unlevered free cash flow', pv:'Discounted cash flow' };
function discounted(r, a) {
  return r.periods.slice(3).map((p,i) => ({...p, opTax:-Math.max(0,p.ebit)*a.taxRate/100, pv:r.pv[i]}));
}
function assumptions() {
  return Object.fromEntries(Object.entries(inputs).map(([k,v]) => [k,v.valueAsNumber]));
}
function render() {
  const a = assumptions();
  result = null;
  $('export').disabled = true;
  for (const id of ['overview','sheet','valuation','status','insight','error']) $(id).replaceChildren();
  try {
    result = NvidiaCase.run(a);
  } catch (error) {
    $('error').textContent = error.message;
    return;
  }
  const {periods,reconciled,shortfall,issue,pvTerminal,ev} = result;
  const q = periods[1];
  const delta = q.cfo - reference.periods[1].cfo;
  $('insight').textContent = 'Q4E operating cash flow is ' + billions(q.cfo) + ' on ' + billions(q.net) +
    ' of net income. ' + (Math.abs(delta) < 0.001 ? 'This matches base cash flow.' :
      'That puts cash flow ' + billions(Math.abs(delta)) + (delta < 0 ? ' below' : ' above') + ' the base case.');
  $('overview').innerHTML = chart(periods.slice(2));
  $('status').className = reconciled && !shortfall ? 'pass' : 'bad';
  $('status').textContent = (reconciled ? 'All 8 columns reconcile.' : 'Check failed. Review the differences.') +
    (shortfall ? ' Funding needed in ' + years.filter((_,i) => periods[i].cash < 0).join(', ') + '.' : '');
  showSheet();
  $('valuation').innerHTML = issue ? '<p class="bad">' + issue + '</p>' :
    '<div class="facts"><div>Enterprise value<b>' + billions(ev) + '</b></div><div>PV of terminal value<b>' +
    billions(pvTerminal) + '</b></div><div>Terminal share of EV<b>' +
    (ev > 0 ? (100 * pvTerminal / ev).toFixed(1) + '%' : 'N/M') + '</b></div></div>' +
    tabulate(years.slice(3), dcfRows, discounted(result,a));
  $('export').disabled = false;
}

$('drivers').onsubmit = e => e.preventDefault();
function setCase(name, persist = true) {
  for (const b of $('scenarios').children) b.setAttribute('aria-pressed', b.dataset.case === name);
  $('caseName').textContent = $('scenarios').querySelector('[aria-pressed=true]')?.textContent || 'Custom';
  render();
  if (persist) saveDraft();
}
$('drivers').oninput = () => setCase('custom');
for (const b of $('scenarios').children) b.onclick = () => {
  for (const [k,v] of Object.entries(inputs)) v.value = NvidiaCase.defaults[k];
  if (b.dataset.case === 'slow') inputs.dso.valueAsNumber += 10;
  if (b.dataset.case === 'margin') {
    inputs.q4Margin.valueAsNumber -= 3;
    inputs.margin.valueAsNumber -= 3;
  }
  setCase(b.dataset.case);
};

$('export').onclick = () => {
  const a = assumptions();
  const rows = [['NVIDIA FY27 | USD millions | A actual | E estimate'],[$('caseName').textContent],[$('status').textContent]];
  for (const [name,fields] of Object.entries(sections)) {
    rows.push([], [name]);
    for (const [key,label] of Object.entries(fields)) rows.push([label,a[key]]);
  }
  function add(title, labels, fields, data) {
    rows.push([], [title,...labels]);
    for (const [k,label] of Object.entries(fields)) rows.push([label,...data.map(p => p[k]?.toFixed(4) ?? '')]);
  }
  for (const [title,fields] of Object.entries(sheets))
    add(title,years,fields,title === 'Checks' ? result.checks : result.periods);
  if (result.issue) rows.push([result.issue]);
  else {
    add('DCF at FY27 end',years.slice(3),dcfRows,discounted(result,a));
    rows.push(['PV of terminal value',result.pvTerminal],['Enterprise value',result.ev]);
  }
  rows.push([], ...Array.from(document.querySelectorAll('#sources a[href^="https"]'),link => [link.textContent, link.href]));
  const csv = rows.map(row => row.map(v => '"' + String(v).replaceAll('"','""') + '"').join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  link.download = 'NVIDIA-FY27-model.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
render();

function snapshot() {
  const selectedCase = Array.from($('scenarios').children).find(b => b.getAttribute('aria-pressed') === 'true');
  return { preset:selectedCase?.dataset.case || 'custom', inputs: assumptions() };
}
function validSnapshot(data) {
  return data && ['base','slow','margin','custom'].includes(data.preset) && data.inputs &&
    Object.keys(inputs).every(key => data.inputs[key] === null || Number.isFinite(data.inputs[key]));
}
const saveDraft = LocalModel.attach('nvidia-fy27', snapshot, data => {
  for (const [key,input] of Object.entries(inputs)) input.value = data.inputs[key] ?? '';
  setCase(data.preset, false);
}, validSnapshot);
