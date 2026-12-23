// Research workspaces share the selected case and the valuation snapshot.
const Desk=(()=>{
  'use strict';
  let mc=null,signature='',preview=null,requestId=0;
  const labels={
    market:{price:'Market price / share'},
    ranges:{growthBand:'Growth ± pp',marginBand:'EBIT margin ± pp',rateBand:'WACC ± pp',terminalBand:'Terminal growth ± pp',seed:'Random seed'},
    buyout:{entry:'Entry EV / EBITDA ×',exit:'Exit EV / EBITDA ×',leverage:'Debt / EBITDA ×',coupon:'Loan rate %',sweep:'Cash sweep %',fees:'Closing fees'},
    merger:{buyerIncome:'Buyer net income',buyerShares:'Buyer diluted shares',buyerPrice:'Buyer share price',premium:'Offer premium %',
      stock:'Stock funding %',borrow:'New debt funding %',interest:'Debt rate %',cashYield:'Foregone cash yield %',synergy:'Pre-tax synergies',amortization:'Incremental amortization'},
    health:{priorSales:'Prior revenue',priorIncome:'Prior net income',currentFloor:'Current ratio floor ×',leverageLimit:'Net leverage ceiling ×'},
    plan:{budget:'Deployable cash',dividend:'Dividends',buyback:'Share repurchases',reinvest:'New investment',paydown:'Debt repayment',roic:'Incremental ROIC %',cost:'Debt coupon %'}
  };
  const notes={view:'Core thesis and evidence',risk:'Company-specific risks',catalyst:'Catalysts and timing',invalidate:'What would change your view?'};
  const warn=s=>'<p class="warn">'+esc(s)+'</p>';
  const pp=v=>Number.isFinite(v)?fmt(v)+' pp':'—';
  const percent=v=>Number.isFinite(v)?pct(v):'—';
  function mount() {
    for (const [key,schema] of Object.entries(labels))
      fields(({merger:'acquisition',health:'thresholds'})[key]||key,state.research[key],schema);
    $('memo').replaceChildren();
    for (const [key,title] of Object.entries(notes)) {
      const label=document.createElement('label'), area=document.createElement('textarea');
      label.textContent=title;
      area.name=key;
      area.maxLength=4000;
      area.rows=3;
      area.value=state.research.memo[key];
      area.oninput=()=>{state.research.memo[key]=area.value;update();};
      label.append(area);
      $('memo').append(label);
    }
  }
  function route(scroll) {
    const el=$(location.hash.slice(1));
    const current=el?.closest('.workspace')||$('valuation');
    document.body.dataset.workspace=current.id;
    document.querySelectorAll('.workspace').forEach(node=>node.hidden=node!==current);
    for (const a of $('workspaceMenu').querySelectorAll('a')) {
      if (a.hash==='#'+current.id) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
    if (scroll && el) {
      if (el.id==='checks') el.querySelector('details').open=true;
      (el===current?$('workspaceMenu'):el).scrollIntoView();
    }
  }
  function init() {
    window.addEventListener('hashchange',()=>route(true));
    $('workspaceMenu').onclick=e=>{
      const link=e.target.closest('a');
      if (!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey) return;
      e.preventDefault();
      if (link.hash!==location.hash) history.pushState(null,'',link.hash);
      route(true);
    };
    route(false);
    if (location.hash) requestAnimationFrame(()=>route(true));
    setupFilings();
    $('excel').onclick=()=>{
      try {
        const book=Workbook.build(state);
        LocalModel.download('valuation-'+state.active+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',book.bytes);
        $('excelStatus').textContent='Workbook created. '+book.omitted.join(' ');
      } catch(e) { $('excelStatus').textContent=e.message; }
    };
  }
  function render(a,r,results) {
    const q=state.research, price=q.market.price;
    const t=state.target;
    $('excelStatus').textContent='';
    const gap=price>0 && !r.error?100*(r.perShare/price-1):null;
    $('priceNote').textContent=gap==null?'Enter a positive price and check the active DCF.':state.active+' DCF vs. price · '+pct(gap);
    const implied=attempt(()=>Research.reverse(a,price));
    $('reverseResult').innerHTML=implied.error?warn(implied.error):cards([
      ['Implied growth',pct(implied.growth)],['Case less implied',pp(a.growth==null?null:a.growth-implied.growth)],
      ['Implied year 5 sales',fmt(implied.sales)],['Implied EV',fmt(implied.ev)],['Price check',fmt(implied.price,4)]]);
    const next=JSON.stringify([state.active,a,q.market,q.ranges]);
    if (signature!==next) {
      signature=next;
      mc=null;
      $('exportDraws').disabled=true;
      $('distribution').innerHTML='<p>Run the simulation for the current assumptions.</p>';
    }
    $('simulate').onclick=()=>{
      mc=attempt(()=>Research.simulate(a,price,q.ranges));
      $('exportDraws').disabled=!!mc.error;
      $('distribution').innerHTML=mc.error?warn(mc.error):histogram(mc,price);
      render(a,r,results);
    };
    $('exportDraws').onclick=()=>{
      if (!mc?.draws) return;
      const keys=Object.keys(mc.draws[0]);
      LocalModel.download('valuation-draws.csv','text/csv',[keys.join(','),...mc.draws.map(d=>keys.map(k=>d[k]).join(','))].join('\r\n'));
    };
    const targetValues='Target EBITDA '+fmt(t.ebitda)+' · Net income '+fmt(t.netIncome)+' · Shares '+fmt(a.shares);
    $('dealContext').textContent=targetValues;
    $('strategyContext').textContent=targetValues;
    $('activeName').textContent=state.meta.name+' · '+state.meta.units+' · '+state.meta.period;
    const deal=attempt(()=>Research.lbo(a,t.ebitda,q.buyout));
    $('lboResult').innerHTML=deal.error?warn(deal.error):buyout(deal,t.ebitda);
    const ma=attempt(()=>Research.merger(a,t.netIncome,price,q.merger));
    $('mergerResult').innerHTML=ma.error?warn(ma.error):acquisition(ma,t.netIncome);
    const h=attempt(()=>Research.health(a,state.balance,t,q.health));
    $('healthResult').innerHTML=h.error?warn(h.error):health(h);
    const plan=attempt(()=>Research.allocation(a,t.netIncome,price,q.plan));
    $('planResult').innerHTML=plan.error?warn(plan.error):allocation(a,r,plan,price);
    thesis(a,r,results,implied,h,gap);
  }
  function histogram(m,price) {
    const peak=Math.max(...m.bins.map(b=>b.count));
    return cards([['10th percentile',fmt(m.p10)],['Median',fmt(m.median)],['Mean',fmt(m.mean)],['90th percentile',fmt(m.p90)],['Above price',pct(m.above)]])+
      '<p>Frequencies reflect the assumptions you supplied. They do not measure the probability of future stock returns.</p>'+
      '<article><h3>Equity value per share · 10,000 draws</h3>'+m.bins.map(b=>
        '<div class="bar '+(b.high<price?'below':b.low>price?'above':'cross')+'"><span>'+fmt(b.low)+' – '+fmt(b.high)+
        '</span><div><i style="width:'+100*b.count/peak+'%"></i></div><strong>'+pct(b.count/100)+'</strong></div>').join('')+
      '<p>Brown intervals are below the market price. Green intervals are above it. Blue marks an interval touching the price.</p></article>';
  }
  function buyout(d,ebitda) {
    const series={ebitda:'EBITDA',open:'Opening debt',interest:'Interest',tax:'Cash taxes',available:'Cash before repayment',
      payment:'Principal repaid',debt:'Closing debt',cash:'Retained cash'};
    return cards([['Entry EV',fmt(d.ev)],['New debt',fmt(d.financing)],['Sponsor equity',fmt(d.sponsor)],
      ['5-year MOIC',multi(d.moic)],['Gross IRR',percent(d.irr)]])+
      (d.shortfall?warn('Cash runs out in year '+d.shortfall+'. Later years show the unfunded gap. Returns are unavailable until funding is resolved.'):'')+
      '<p>Entry EBITDA '+fmt(ebitda)+' · Sponsor equity includes closing fees. Retained cash earns no interest. No interim distributions.</p>'+
      table(['Debt schedule',...d.rows.map(y=>'Year '+y.year)],Object.entries(series).map(([k,title])=>[title,...d.rows.map(y=>fmt(y[k]))]))+
      table(['Debt repaid','Exit EV','Less debt','Plus cash','Sponsor proceeds'],[[d.paid,d.exitEV,d.debt,d.cash,d.proceeds].map(x=>fmt(x))]);
  }
  function acquisition(d,income) {
    const verdict=Math.abs(d.delta)<1e-10?'Neutral':d.delta>0?'Accretive':'Dilutive';
    return cards([['Buyer EPS',fmt(d.before,4)],['Combined EPS',fmt(d.after,4)],['EPS change',fmt(d.delta,4)],
      [verdict,percent(d.change)],['Break-even synergies',fmt(d.breakEven)]])+
      table(['Offer / share','Equity purchase','Stock','Debt','Cash','New shares'],[[d.offer,d.purchase,d.stock,d.borrowing,d.cash,d.issued].map(x=>fmt(x))])+
      table(['Target income','Debt interest','Lost interest','Net after-tax adjustments','Combined income'],
        [[income,d.interest,d.lost,d.adjustments,d.combined].map(x=>fmt(x))])+
      '<p>Incremental items use the selected tax rate. Synergies at break-even leave buyer EPS unchanged. A negative threshold allows some dis-synergy. Percentage change requires positive buyer EPS. Existing target debt stays in place.</p>';
  }
  function health(h) {
    return cards([['Current ratio',multi(h.current)],['Net debt / EBITDA',multi(h.leverage)],['Prior margin',percent(h.prior)],
      ['Net margin',percent(h.now)],['Change',pp(h.change)]])+
      '<p>Current assets '+fmt(h.ca)+' · Current liabilities '+fmt(h.cl)+' · Book net debt '+fmt(h.net)+'</p>'+
      h.checks.map(([label,flag,reason])=>'<div class="'+(flag===false?'pass':'warn')+'"><b>'+label+' · '+
        (flag==null?'Unavailable':flag?'Review':'Within threshold')+'</b> &nbsp; '+esc(reason)+'</div>').join('')+
      (attempt(()=>F.balance(state.balance)).balanced?'':warn('Standalone balance sheet is incomplete or out of balance. Review the book figures.'));
  }
  function allocation(a,r,d,price) {
    return cards([['Cash remaining',fmt(d.remaining)],['Dividend yield',pct(d.yield)],['Starting EPS',fmt(d.before,4)],
      ['Pro forma EPS',fmt(d.after,4)],['Post-plan debt',fmt(d.debt)]])+
      table(['Use','Cash','Full-year effect'],[
        ['Dividends',fmt(state.research.plan.dividend),fmt(d.dps,4)+' per opening share'],
        ['Buyback',fmt(state.research.plan.buyback),fmt(d.retired)+' shares retired · '+fmt(d.buybackEPS,4)+' EPS effect alone'],
        ['Reinvestment',fmt(state.research.plan.reinvest),fmt(d.profit)+' added profit · '+fmt(d.economic)+' after capital charge'],
        ['Debt reduction',fmt(state.research.plan.paydown),fmt(d.savings)+' after-tax interest saved']])+
      '<p>Capital charge uses '+pct(d.wacc)+' WACC. Repurchases use '+fmt(price)+' per share'+
      (r.error?'.':', versus '+fmt(r.perShare)+' in the selected DCF.')+' An EPS increase alone does not establish value creation. This plan leaves the DCF unchanged.</p>';
  }
  function thesis(a,r,results,implied,h,gap) {
    const m=state.meta,q=state.research,price=q.market.price;
    const title=(m.name||'Untitled')+' · Investment thesis';
    const lines=[
      ['Coverage',[m.period,m.units,state.active+' case','Price '+fmt(price)].join(' · ')],
      ['Investment view',q.memo.view||'Add the business driver and the evidence supporting it.'],
      ['Valuation',r.error?'Review the active case. '+r.error:
        'The '+state.active+' DCF gives '+fmt(r.perShare)+' per share'+(gap===null?'':' ('+pct(gap)+' versus price)')+
        '. It assumes '+pct(a.growth)+' annual sales growth, '+pct(a.margin)+' EBIT margin, '+pct(r.rate)+' WACC and '+pct(a.terminalGrowth)+' perpetual growth.'],
      ['Scenario values',results.map((x,i)=>cases[i]+' '+(x.error?'incomplete':fmt(x.perShare))).join(' · ')+' per share.'],
      ['Market expectations',implied.error?'Implied growth unavailable. '+implied.error:
        'At the entered price, holding other assumptions fixed, the model implies '+pct(implied.growth)+' annual revenue growth over five years.']
    ];
    if (mc?.draws) lines.push(['Simulation','Across 10,000 draws, the 10th to 90th percentile range is '+fmt(mc.p10)+' to '+fmt(mc.p90)+
      ' per share. '+pct(mc.above)+' exceed the entered price. These frequencies depend on the supplied ranges.']);
    const flags=h.error?[h.error]:h.checks.filter(x=>x[1]!==false).map(([name,flag])=>name+(flag?' flagged':' incomplete'));
    const downside=attempt(()=>F.forecast({...a,wacc:r.rate+1}));
    if (!h.error && Number.isFinite(h.now)) lines.push(['Operating evidence',
      'Net margin is '+pct(h.now)+(Number.isFinite(h.change)?', a change of '+pp(h.change)+' from the prior period.':'.')+
      ' Current ratio '+multi(h.current)+' · Net debt / EBITDA '+multi(h.leverage)+'.']);
    const risks=[r.error?'DCF inputs need review.':'Terminal value accounts for '+pct(100*r.pvTerminal/r.ev)+' of EV. Raising WACC by 1 pp changes value to '+fmt(downside.perShare)+' per share.',
      flags.length?'Review '+flags.join(', ')+'.':'No financial health threshold triggered.',q.memo.risk||'Document company-specific risks.'];
    const hurdle=Number.isFinite(implied.sales)?'At the next annual report, compare sales with the first-year implied path of '+
      fmt(a.revenue*(1+implied.growth/100))+' and EBIT margin with '+pct(a.margin)+'. ':'';
    lines.push(['Risks',risks.join(' ')],['Catalysts and milestones',hurdle+(q.memo.catalyst||'Add dated events and supporting sources.')],
      ['What would change the view',q.memo.invalidate||'Specify a measurable condition.'],['Sources and caveats',(m.notes||'Source notes missing.')+
        ' · Model-based draft. Confirm filing dates, market price and assumptions.']);
    $('thesisDraft').innerHTML='<h2>'+esc(title)+'</h2>'+lines.map(([k,v])=>'<h3>'+k+'</h3><p>'+esc(v)+'</p>').join('');
    $('exportThesis').onclick=()=>LocalModel.download('investment-thesis.txt','text/plain;charset=utf-8',
      [title,...lines.map(x=>x.join('\n'))].join('\n\n'));
  }
  function setupFilings() {
    let live=false;
    if(location.protocol.startsWith('http')) fetch('/api/status').then(r=>r.json()).then(data=>{
      live=!!data.sec;
      $('serverGuide').hidden=live;
      $('retrieve').disabled=!live;
    }).catch(()=>{});
    $('retrieve').disabled=!live;
    const issuer=new URL(location.href).searchParams.get('issuer');
    if(issuer&&/^[A-Z0-9.-]{1,12}$/.test(issuer))$('issuer').value=issuer;
    const code=()=>$('issuer').value.trim().toUpperCase();
    function link() {
      const cik=code()==='NVDA'?'1045810':code();
      const valid=/^\d{1,10}$/.test(cik);
      $('secLink').textContent=valid?'CIK '+cik+' on SEC.gov':'the SEC API guide';
      $('secLink').href=valid?'https://data.sec.gov/api/xbrl/companyfacts/CIK'+cik.padStart(10,'0')+'.json':
        'https://www.sec.gov/search-filings/edgar-application-programming-interfaces';
    }
    $('issuer').oninput=link;
    link();
    async function read(fn) {
      const id=++requestId;
      preview=null;
      $('applyBox').hidden=true;
      $('statements').replaceChildren();
      $('filingStatus').textContent='Reading Company Facts…';
      try {
        const json=await fn();
        if (id!==requestId) return;
        preview=Filings.parse(json);
        const {reports,company,cik}=preview;
        $('filingStatus').textContent=company+' · CIK '+cik+' · USD millions and millions of shares';
        const keys=Object.keys(Filings.lines);
        const sources=reports.flatMap(y=>Object.entries(y.sources).map(([k,v])=>[esc(y.end),Filings.lines[k][0],
          esc(v.tag),v.form+' · '+esc(v.filed),'<a target="_blank" rel="noopener noreferrer" href="https://www.sec.gov/Archives/edgar/data/'+
          Number(cik)+'/'+v.accn.replaceAll('-','')+'/'+v.accn+'-index.html">'+v.accn+'</a>']));
        $('statements').innerHTML='<h3>'+esc(company)+'</h3>'+
          table(['Reported item',...reports.map(y=>esc(y.end))],keys.map(k=>[Filings.lines[k][0],...reports.map(y=>fmt(y[k]))]))+
          '<p>Dashes indicate unmapped facts. Short-term borrowings may already be included in current debt. Check the tags before using the totals.</p>'+
          '<details><summary>Inspect XBRL tags and source filings</summary>'+table(['Period','Item','Tag','Filed','Accession'],sources)+'</details>';
        $('applyBox').hidden=false;
      } catch(e) {
        if (id===requestId) $('filingStatus').textContent=e instanceof SyntaxError?'Choose valid Company Facts JSON.':e.message;
      }
    }
    $('lookup').onsubmit=async e=>{
      e.preventDefault();
      if (!live) return;
      const symbol=code();
      await read(async()=>{
        if (!/^[A-Z0-9.-]{1,12}$/.test(symbol)) throw Error('Enter a US ticker or CIK.');
        const res=await fetch('/sec/'+symbol,{headers:{'X-Toolkit':'company-facts'}});
        if (!res.ok) throw Error((await res.text()).slice(0,350));
        return res.json();
      });
    };
    $('factsFile').onchange=()=>{
      const file=$('factsFile').files[0];
      $('factsFile').value='';
      if (!file) return;
      read(async()=>{
        if (file.size>60000000) throw Error('Choose a Company Facts JSON file under 60 MB.');
        return JSON.parse(await file.text());
      });
    };
    $('applyFacts').onclick=()=>{
      if (!preview || !confirm('Replace all current model inputs and browser draft with a new model for '+preview.company+'? Save a copy first if needed.')) return;
      const next=Filings.apply(preview,example);
      if (!valid(next)) { $('filingStatus').textContent='Unsupported model inputs. Existing draft preserved.'; return; }
      restore(next);
      save('Imported annual figures. Verify model assumptions and fill missing fields.');
      location.hash='valuation';
    };
  }
  function report() {
    const q=state.research;
    const groups=[['Market price','market','reverseResult'],['Monte Carlo simulation','ranges','distribution'],
      ['Leveraged buyout','buyout','lboResult'],['EPS accretion and dilution','merger','mergerResult'],
      ['Financial health','health','healthResult'],['Capital allocation','plan','planResult']];
    return '<h2>Investment thesis</h2>'+$('thesisDraft').innerHTML+groups.map(([name,k,id])=>{
      if (k==='ranges'&&!mc?.draws) return '';
      return '<h2>'+name+'</h2>'+table(['Assumption','Input'],Object.entries(labels[k]).map(([x,label])=>
        [label,fmt(q[k][x],x==='seed'?0:4)]))+$(id).innerHTML;
    }).join('');
  }
  return {init,mount,render,report};
})();
