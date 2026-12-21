'use strict';
const E = Earnings;
const $ = id => document.getElementById(id);
let rows, forecasts, selected, pdfUrl, generation = 0;
const nameOf = key => key === 'eps' ? $('basis').value : E.metrics[key];
const fmt = x => x.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:Math.abs(x)<0.1 && x!==0 ? 5 : 2});
const signed = x => (x>0?'+':'') + fmt(x);
function change(x,y) {
  return y>0 && x>=0 ? signed((x/y-1)*100)+'%' : signed(x-y)+' in absolute units';
}
function invalidate(message = '') {
  generation++;
  forecasts = null;
  rows = null;
  $('results').hidden = true;
  $('report').disabled = true;
  $('notice').textContent = message;
}
function calculate() {
  invalidate();
  try {
    rows = E.combine([E.parse($('history').value)]);
    forecasts = E.analyze(rows);
    selected = Object.keys(forecasts)[0];
    $('notice').textContent = rows.length+' quarters · '+E.label(rows[0].t)+' through '+E.label(rows.at(-1).t);
    $('results').hidden = false;
    $('report').disabled = false;
    render();
    $('results').scrollIntoView?.({block:'start'});
  } catch (error) { invalidate(error.message); }
}
function loadExample() {
  $('history').value = E.sample;
  $('company').value = 'NVIDIA';
  $('units').value = 'USD millions';
  $('basis').value = 'Diluted EPS';
  $('editor').open = false;
  calculate();
}
function isExample() {
  return $('history').value.trim() === E.sample && $('company').value === 'NVIDIA' &&
    $('units').value === 'USD millions' && $('basis').value === 'Diluted EPS';
}
function clearExample() {
  if (!isExample()) return;
  $('history').value = '';
  $('company').value = '';
  $('units').value = '';
  $('basis').value = 'EPS as supplied';
}
async function upload(list) {
  const files = Array.from(list);
  if (!files.length) return;
  invalidate('Reading files…');
  const ticket = generation;
  try {
    if (files.length>200 || files.reduce((sum,f)=>sum+f.size,0)>1000000)
      throw Error('Select up to 200 files totalling at most 1 MB.');
    if (files.some(f=>!/[.](csv|tsv|txt)$/i.test(f.name)))
      throw Error('Choose CSV or TSV. For Excel, paste the table. For PDFs, use the report viewer.');
    const batches = await Promise.all(files.map(async file=>{
      try { return E.parse(await file.text()); }
      catch (error) { throw Error(file.name+' · '+error.message); }
    }));
    if (ticket !== generation) return;
    const combined = E.combine(batches);
    clearExample();
    $('history').value = E.csv(combined);
    $('editor').open = combined.length < 4;
    calculate();
  } catch (error) {
    if (ticket === generation) invalidate(error.message + ' The previous input table is unchanged.');
  }
}
$('choose').onclick = () => $('files').click();
$('files').onchange = () => { upload($('files').files); $('files').value = ''; };
$('drop').ondragover = e => { e.preventDefault(); $('drop').classList.add('over'); };
$('drop').ondragleave = () => $('drop').classList.remove('over');
$('drop').ondrop = e => {
  e.preventDefault();
  $('drop').classList.remove('over');
  upload(e.dataTransfer.files);
};
$('demo').onclick = loadExample;
$('paste').onclick = () => {
  if (isExample()) {
    clearExample();
    invalidate();
  }
  $('editor').open = true;
  $('history').focus();
  $('history').select();
};
$('history').oninput = () => invalidate('Table changed. Calculate again to update the estimate.');
$('calculate').onclick = calculate;
$('run').onclick = calculate;
for (const id of ['company','units','basis']) $(id).oninput = () => { if (forecasts) render(); };
$('template').onclick = () => LocalModel.download('quarterly-template.csv','text/csv',
  'Quarter,Revenue,Net Income,EPS\r\n'+Array.from({length:8},(_,i)=>E.label(2025*4+i)+',,,').join('\r\n'));

function closePDF() {
  $('viewer').hidden = true;
  $('viewer').removeAttribute('src');
  if (pdfUrl) URL.revokeObjectURL(pdfUrl);
  pdfUrl = null;
}
$('document').onchange = () => {
  const file = $('document').files[0];
  if (!file) return;
  closePDF();
  if (!/\.pdf$/i.test(file.name)) {
    $('entryStatus').textContent = 'Select a PDF earnings report.';
    return;
  }
  pdfUrl = URL.createObjectURL(new Blob([file],{type:'application/pdf'}));
  $('viewer').src = pdfUrl;
  $('viewer').hidden = false;
  $('entryStatus').textContent = 'Enter quarterly figures from this report. If preview is unavailable, open the original in a PDF reader.';
};
$('entry').onsubmit = event => {
  event.preventDefault();
  try {
    const keys = ['quarter','revenue','income','eps'].filter(k=>$(k).value.trim());
    const batch = [keys.map(k=>E.metrics[k] || 'Quarter').join('\t'),keys.map(k=>$(k).value).join('\t')];
    const input = E.parse(batch.join('\n'));
    const existing = isExample() || !$('history').value.trim() ? [] : E.parse($('history').value);
    const combined = E.combine([existing,input]);
    clearExample();
    $('history').value = E.csv(combined);
    $('entry').reset();
    $('entryStatus').textContent = E.label(input[0].t)+' added · '+combined.length+' quarters in the table.';
    invalidate('Table updated. Calculate when ready.');
  } catch (e) { $('entryStatus').textContent = e.message; }
};
$('clear').onclick = () => {
  invalidate();
  closePDF();
  $('entry').reset();
  for (const id of ['records','cards','chart','summary','heading','context','drivers','accuracy','chartTitle','switch']) $(id).replaceChildren();
  for (const id of ['company','units','history','document']) $(id).value = '';
  $('basis').value = 'EPS as supplied';
  $('entryStatus').textContent = '';
};

function chart(f) {
  const points = f.series.slice(-12);
  const values = [...points,f.point,...(f.band || [])];
  const high = Math.max(...values), low = Math.min(...values);
  const padding = (high-low || Math.max(1,Math.abs(high))) * 0.15;
  const x = i => 110 + 620 * i / points.length;
  const y = v => 20 + 205 * ((high+padding-v)/(high-low+2*padding));
  const last = points.length-1;
  const next = x(last+1);
  const actual = points.map((v,i)=>x(i)+','+y(v)).join(' ');
  const axis = [0,0.25,0.5,0.75,1].map(t=>{
    const v = low-padding+t*(high-low+2*padding);
    return '<path d="M105 '+y(v)+' H762" stroke="#d8e4df"/><text x="96" y="'+(y(v)+5)+'" text-anchor="end">'+
      (Math.abs(v)>999999 ? v.toExponential(2) : fmt(v))+'</text>';
  }).join('');
  const labels = [...points,f.point].map((v,i)=>{
    const t = rows.at(-1).t-last+i;
    return '<circle cx="'+x(i)+'" cy="'+y(v)+'" r="5" fill="'+(i>last?'#aa5412':'#137561')+'"><title>'+
      E.label(t)+' · '+fmt(v)+'</title></circle><text text-anchor="middle" x="'+x(i)+'" y="250">Q'+(t%4+1)+
      (i>last?'E':'')+'</text><text text-anchor="middle" x="'+x(i)+'" y="267">'+Math.floor(t/4)+'</text>';
  }).join('');
  const range = f.band ? '<path stroke="#e2ac69" stroke-width="15" d="M'+next+' '+y(f.band[0])+' V'+y(f.band[1])+'"/>' : '';
  return '<svg viewBox="0 0 790 280" role="img" aria-label="Quarterly trend with next estimate. Values in history table.">'+
    axis+range+'<polyline fill="none" stroke="#137561" stroke-width="3" points="'+actual+'"/>'+
    '<path stroke="#aa5412" stroke-width="3" stroke-dasharray="6 4" d="M'+x(last)+' '+y(points[last])+' L'+next+' '+y(f.point)+'"/>'+labels+'</svg>';
}
function render() {
  const next = E.label(rows.at(-1).t + 1);
  const keys = Object.keys(forecasts);
  $('context').textContent = [$('company').value || 'Uploaded history', $('units').value || 'Input units',
    forecasts.eps ? 'EPS per share' : ''].filter(Boolean).join(' · ');
  $('heading').textContent = next+' estimate';
  $('sampleNote').hidden = !isExample();
  $('switch').replaceChildren();
  $('cards').replaceChildren();
  for (const k of keys) {
    const f = forecasts[k];
    const card = document.createElement('article');
    const heading = document.createElement('b');
    heading.textContent = nameOf(k);
    card.append(heading);
    const v = document.createElement('strong');
    v.textContent = fmt(f.point);
    card.append(v);
    const span = document.createElement('span');
    span.textContent = f.band ? 'Error range '+f.band.map(fmt).join(' to ') : 'Range needs 8 quarters';
    card.append(span);
    $('cards').append(card);
    const button = document.createElement('button');
    button.textContent = nameOf(k);
    button.setAttribute('aria-pressed',k===selected);
    button.onclick = () => { selected=k; render(); };
    $('switch').append(button);
  }
  const f = forecasts[selected];
  const x = f.series;
  const latest = x.at(-1);
  const recent = x.slice(-4);
  const lastYear = x.at(-4);
  const direction = f.point > latest ? 'higher than' : f.point < latest ? 'lower than' : 'level with';
  const trend = recent.every((v,i)=>!i || v>recent[i-1]) ? 'rose in each of the last three quarters' :
    recent.every((v,i)=>!i || v<recent[i-1]) ? 'fell in each of the last three quarters' : 'had a mixed or flat recent trend';
  const summary = [nameOf(selected)+' '+trend+'.',
    'The estimate is '+direction+' the latest result of '+fmt(latest)+' ('+change(f.point,latest)+') and '+
    change(f.point,lastYear)+' versus '+E.label(rows.at(-4).t)+'.'];
  if (forecasts.income && forecasts.revenue && rows.at(-1).revenue>0 && rows.at(-2).revenue>0) {
    const margin = p=>100*p.income/p.revenue;
    summary.push('Reported net margin moved from '+fmt(margin(rows.at(-2)))+'% to '+fmt(margin(rows.at(-1)))+'%.');
  }
  $('summary').textContent = summary.join(' ');
  $('chartTitle').textContent = nameOf(selected)+' · last '+Math.min(12,x.length)+' quarters and next estimate';
  $('chart').innerHTML = chart(f);
  $('rangeLabel').hidden = !f.band;
  $('drivers').textContent = 'Recent trend suggests '+fmt(f.recent)+'. The same-quarter comparison suggests '+fmt(f.seasonal)+
    '. Each gets 50% weight.'+(x.length===4?' Only one year is available, so the seasonal estimate repeats the corresponding quarter.':'')+
    (selected==='revenue' && f.recent+f.seasonal<0?' The average is floored at zero.':'');
  const n = f.tests.length;
  $('accuracy').textContent = n ? 'Across '+n+' prior '+(n===1?'forecast':'forecasts')+', the average absolute error was '+
    fmt(f.mae)+', versus '+fmt(f.benchmark)+' for repeating the previous quarter. '+
    (f.mae < f.benchmark?'The model had lower error.':f.mae > f.benchmark?'Repeating the last quarter was more accurate.':'Both had the same error.')+
    (n<4?' Too few tests to show a range.':' This is a small sample.') :
    'The first four quarters establish the model. Add a fifth to test a past forecast.';
  const row = (cells,tag) => '<tr>'+cells.map(c=>'<'+tag+'>'+c+'</'+tag+'>').join('')+'</tr>';
  const head = ['Quarter',...keys.map(nameOf),'Prior estimate · '+nameOf(selected),'Absolute error'];
  const body = rows.map(p=>{
    const test = f.tests.find(t=>t.t===p.t);
    return row([E.label(p.t),...keys.map(k=>fmt(p[k])),test?fmt(test.prediction):'—',test?fmt(test.error):'—'],'td');
  }).join('');
  $('records').innerHTML = '<div class="scroll"><table><thead>'+row(head,'th')+'</thead><tbody>'+body+'</tbody></table></div>';
}
$('report').onclick = () => {
  if (!forecasts) return;
  const next = E.label(rows.at(-1).t+1);
  const output = [
    ['Company',$('company').value],['Currency and scale',$('units').value],['Next fiscal period',next],
    ['Method','50% recent drift plus 50% same-quarter trend. Error range is +/- one historical MAE.'],
    ['Metric','Latest','Year ago','Recent trend','Seasonal','Estimate','Low','High','Tests','MAE','Previous-quarter MAE']
  ];
  for (const [key,f] of Object.entries(forecasts)) {
    output.push([nameOf(key),f.series.at(-1),f.series.at(-4),f.recent,f.seasonal,f.point,
      f.band?.[0],f.band?.[1],f.tests.length,f.mae,f.benchmark]);
  }
  output.push([],['Quarter','Metric','Reported','Historical prediction','Absolute error','Previous-quarter error']);
  for (const [key,f] of Object.entries(forecasts)) {
    rows.forEach(p=>{
      const test = f.tests.find(t=>t.t===p.t);
      output.push([E.label(p.t),nameOf(key),p[key],test?.prediction,test?.error,test?.baseline]);
    });
  }
  const quote = v => {
    let s = String(v ?? '');
    if (typeof v==='string' && /^\s*[=+@-]/.test(s)) s = "'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  };
  LocalModel.download('quarterly-forecast.csv','text/csv',output.map(r=>r.map(quote).join(',')).join('\r\n'));
};
