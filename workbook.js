// A small offline OOXML writer. Only fixed templates create formulas. User text is always inlineStr.
const Workbook=((F,R)=>{
  'use strict';
  const enc=new TextEncoder();
  const xml=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;')
    .replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  // Uncompressed ZIP records with a central directory, for small generated workbooks.
  function zip(files) {
    const u16=n=>[n&255,(n>>>8)&255],u32=n=>[...u16(n),...u16(n>>>16)];
    const chunks=[],directory=[];
    let size=0;
    for (const [path,source] of Object.entries(files)) {
      const name=enc.encode(path), data=enc.encode(source);
      let crc=-1;
      for (const x of data) {
        crc^=x;
        for (let i=0;i<8;i++) crc=(crc>>>1)^((crc&1)?0xedb88320:0);
      }
      const fields=[...u16(20),...u16(0),...u16(0),...u16(0),...u16(33),...u32(~crc),
        ...u32(data.length),...u32(data.length),...u16(name.length),...u16(0)];
      const header=Uint8Array.from([...u32(0x04034b50),...fields,...name]);
      chunks.push(header,data);
      directory.push(...u32(0x02014b50),...u16(20),...fields,...Array(10).fill(0),...u32(size),...name);
      size+=header.length+data.length;
    }
    const count=Object.keys(files).length;
    chunks.push(Uint8Array.from(directory),Uint8Array.from([...u32(0x06054b50),...u32(0),...u16(count),
      ...u16(count),...u32(directory.length),...u32(size),...u16(0)]));
    const out=new Uint8Array(size+directory.length+22);
    let offset=0;
    for (const part of chunks) {out.set(part,offset);offset+=part.length;}
    return out;
  }
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const style='<styleSheet xmlns="'+ns+'">'+
    '<fonts count="3">'+['143B38','155BB0','FFFFFF'].map((color,i)=>'<font><name val="Calibri"/><sz val="11"/><color rgb="FF'+color+'"/>'+(i===2?'<b/>':'')+'</font>').join('')+'</fonts>'+
    '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+
    ['0B4C44','EBF4FF'].map(c=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor indexed="64"/></patternFill></fill>').join('')+'</fills>'+
    '<borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
    '<cellXfs count="6">'+[[0,0,0],[0,2,2],[4,1,3],[10,1,3],[4,0,0],[10,0,0]].map(([n,f,b])=>
      '<xf numFmtId="'+n+'" fontId="'+f+'" fillId="'+b+'" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1" applyFont="1"/>').join('')+
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const col=i=>String.fromCharCode(65+i);
  const heading=(...args)=>args.map(value=>({value,style:1}));
  const input=(value,pct=false)=>({value:pct&&Number.isFinite(value)?value/100:value,style:pct?3:2});
  const formula=(f,value,pct=false)=>({f,value,style:pct?5:4});
  function sheet(rows) {
    const body=rows.map((row,index)=>'<row r="'+(index+1)+'" ht="19" customHeight="1">'+row.map((raw,i)=>{
      const {value,f,style}=raw!=null&&typeof raw==='object'?raw:{value:raw,style:0};
      const at='<c r="'+col(i)+(index+1)+'" s="'+style+'"';
      if (typeof value==='string') return at+' t="inlineStr"><is><t xml:space="preserve">'+xml(value)+'</t></is></c>';
      if (value!=null&&!Number.isFinite(value)) throw Error('Review non-finite values before exporting.');
      return at+'>'+(f?'<f>'+xml(f)+'</f>':'')+(value==null?'':'<v>'+value+'</v>')+'</c>';
    }).join('')+'</row>').join('');
    return '<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0" showGridLines="0">'+
      '<pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>'+
      '<cols><col min="1" max="1" width="36" customWidth="1"/><col min="2" max="6" width="19" customWidth="1"/></cols>'+
      '<sheetData>'+body+'</sheetData></worksheet>';
  }
  function pack(tabs) {
    const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.';
    const relations=items=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
      items.map(([kind,path],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+kind+'" Target="'+path+'"/>').join('')+'</Relationships>';
    const names=Object.keys(tabs);
    const sheets=names.map((name,i)=>['worksheet','worksheets/sheet'+(i+1)+'.xml']);
    const parts=[...sheets,['styles','styles.xml']];
    const files={
      '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+
        [...parts,['sheet.main','workbook.xml']].map(([type,path])=>'<Override PartName="/xl/'+path+'" ContentType="'+mime+type+'+xml"/>').join('')+'</Types>',
      '_rels/.rels':relations([['officeDocument','xl/workbook.xml']]),
      'xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets>'+
        names.map((name,i)=>'<sheet name="'+name+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+
        '</sheets><calcPr calcId="191029" calcMode="auto" fullCalcOnLoad="1"/></workbook>',
      'xl/_rels/workbook.xml.rels':relations(parts),'xl/styles.xml':style
    };
    names.forEach((name,i)=>files['xl/'+sheets[i][1]]=sheet(tabs[name]));
    return zip(files);
  }

  function target(s) {
    const a=s.common;
    return [heading('Shared assumptions','Amount'),
      ...[['Starting revenue',a.revenue],['Cash',a.cash],['Investments',a.investments],['Debt',a.debt],
        ['Preferred',a.preferred],['Minority interests',a.minority],['Leases',a.leases],['Other claims',a.claims],
        ['Diluted shares',a.shares],['Target EBITDA',s.target.ebitda],['Target net income',s.target.netIncome],
        ['Market price per share',s.research.market.price]].map(([k,v])=>[k,input(v)])];
  }
  const years=heading('Operating forecast','Year 1','Year 2','Year 3','Year 4','Year 5');
  const across=(name,rows,fn)=>[name,...rows.map((o,i)=>fn(o,col(i+1),col(i),i+1))];
  function dcf(name,a,r) {
    const f=formula;
    return [heading(name+' case','Assumptions'),
      ...[['Sales growth','growth'],['EBIT margin','margin'],['Tax rate','tax'],['D&A / sales','da'],['Capex / sales','capex'],
        ['Change in NWC / sales','nwc'],['Perpetual growth','terminalGrowth'],['Risk-free rate','riskFree'],['Beta','beta'],
        ['Equity risk premium','premium'],['Debt rate','debtCost'],['Debt weight','debtWeight']].map(([label,k])=>[label,input(a[k],k!=='beta')]),
      ['Manual WACC (1 on, 0 off)',input(+a.manual)],['Manual rate',input(a.wacc,true)],
      ['WACC',f('IF(B14=1,B15,(B9+B10*B11)*(1-B13)+B12*(1-B4)*B13)',r.rate/100,true)],years,
      across('Revenue',r.rows,(o,c,p,n)=>f((n===1?'Target!B2':p+'18')+'*(1+$B$2)',o.revenue)),
      across('EBIT',r.rows,(o,c)=>f(c+'18*$B$3',o.ebit)),
      across('Tax',r.rows,(o,c)=>f('MAX(0,'+c+'19)*$B$4',o.tax)),
      across('D&A',r.rows,(o,c)=>f(c+'18*$B$5',o.da)),
      across('Capex',r.rows,(o,c)=>f(c+'18*$B$6',o.capex)),
      across('Change in NWC',r.rows,(o,c)=>f(c+'18*$B$7',o.nwc)),
      across('Unlevered cash flow',r.rows,(o,c)=>f(c+'19-'+c+'20+'+c+'21-'+c+'22-'+c+'23',o.fcf)),
      across('Discounted cash flow',r.rows,(o,c,p,n)=>f(c+'24/(1+$B$16)^'+n,o.discounted)),
      ['PV of cash flows',f('SUM(B25:F25)',r.pv)],['Year 6 cash flow',f('F24*(1+B8)',r.terminalFcf)],
      ['Terminal value',f('IF(OR(B16<=B8,B16<=0,B27<=0,B8<=-1,B2<=-1),NA(),B27/(B16-B8))',r.terminal)],
      ['PV of terminal value',f('B28/(1+B16)^5',r.pvTerminal)],['Enterprise value',f('B26+B29',r.ev)],
      ['Common equity',f('B30+Target!B3+Target!B4-SUM(Target!B5:B9)',r.equity)],
      ['Equity per share',f('IF(Target!B10>0,B31/Target!B10,NA())',r.perShare)],
      ['Terminal share of EV',f('B29/B30',r.pvTerminal/r.ev,true)]];
  }
  function lbo(p,r,active) {
    const f=formula, a=active+'!';
    return [heading('LBO · '+active,'Value'),['Entry multiple',input(p.entry)],['Exit multiple',input(p.exit)],
      ['Debt multiple',input(p.leverage)],['Loan rate',input(p.coupon,true)],['Sweep',input(p.sweep,true)],['Fees',input(p.fees)],
      ['Entry EV',f('B2*Target!B11',r.ev)],['Financing',f('B4*Target!B11',r.financing)],
      ['Sponsor equity',f('B8+B7-B9',r.sponsor)],heading('Debt schedule','Year 1','Year 2','Year 3','Year 4','Year 5'),
      across('EBITDA',r.rows,(o,c)=>f(a+c+'19+'+a+c+'21',o.ebitda)),
      across('Opening loan',r.rows,(o,c,prev,n)=>f(n===1?'B9':prev+'18',o.open)),
      across('Interest',r.rows,(o,c)=>f(c+'13*$B$5',o.interest)),
      across('Tax',r.rows,(o,c)=>f('MAX(0,'+a+c+'19-'+c+'14)*'+a+'$B$4',o.tax)),
      across('Available cash',r.rows,(o,c)=>f(c+'12-'+c+'14-'+c+'15-'+a+c+'22-'+a+c+'23',o.available)),
      across('Repayment',r.rows,(o,c)=>f('MIN('+c+'13,MAX(0,'+c+'16)*$B$6)',o.payment)),
      across('Closing loan',r.rows,(o,c)=>f(c+'13-'+c+'17',o.debt)),
      across('Retained cash',r.rows,(o,c,prev,n)=>f((n===1?'':prev+'19+')+c+'16-'+c+'17',o.cash)),
      ['Exit EV',f('F12*B3',r.exitEV)],['Exit proceeds',f('IF(OR(MIN(B19:F19)<-0.00000001,B10<=0,B20<=0,B6>1,B6<0),NA(),MAX(0,B20-F18+F19))',r.proceeds)],
      ['MOIC',f('B21/B10',r.moic)],['Gross IRR',f('B22^(1/5)-1',r.irr/100,true)]];
  }
  function merger(p,r,active) {
    const f=formula;
    return [heading('M&A · '+active,'Value'),['Buyer net income',input(p.buyerIncome)],['Buyer shares',input(p.buyerShares)],
      ['Buyer price',input(p.buyerPrice)],['Offer premium',input(p.premium,true)],['Stock fraction',input(p.stock,true)],
      ['Debt fraction',input(p.borrow,true)],['Debt rate',input(p.interest,true)],['Cash yield',input(p.cashYield,true)],
      ['Synergies',input(p.synergy)],['Amortization',input(p.amortization)],
      ['Offer / share',f('Target!B13*(1+B5)',r.offer)],['Equity purchase',f('B12*Target!B10',r.purchase)],
      ['Stock',f('B13*B6',r.stock)],['Debt',f('B13*B7',r.borrowing)],['Cash',f('IF(OR(B6+B7>1,B6<0,B7<0),NA(),B13*(1-B6-B7))',r.cash)],
      ['Issued shares',f('B14/B4',r.issued)],['Loan interest',f('B15*B8',r.interest)],['Lost interest',f('B16*B9',r.lost)],
      ['Net adjustments',f('(B10-B11-B18-B19)*(1-'+active+'!B4)',r.adjustments)],
      ['Combined income',f('B2+Target!B12+B20',r.combined)],['Buyer EPS',f('B2/B3',r.before)],
      ['Pro forma EPS',f('B21/(B3+B17)',r.after)],['EPS change',f('B23-B22',r.delta)],
      ['Accretion / dilution',f('IF(B22>0,B24/B22,"N/M")',r.change==null?null:r.change/100,true)]];
  }
  function allocation(p,r,active) {
    const f=formula;
    return [heading('Cash plan · '+active,'Value'),['Available cash',input(p.budget)],['Dividends',input(p.dividend)],
      ['Repurchases',input(p.buyback)],['Reinvestment',input(p.reinvest)],['Debt repayment',input(p.paydown)],
      ['After-tax ROIC',input(p.roic,true)],['Coupon',input(p.cost,true)],['Unallocated',f('B2-SUM(B3:B6)',r.remaining)],
      ['Dividend per share',f('B3/Target!B10',r.dps)],['Dividend yield',f('B10/Target!B13',r.yield/100,true)],
      ['Shares remaining',f('Target!B10-B4/Target!B13',r.shares)],['New income',f('B5*B7',r.profit)],
      ['Interest saved',f('B6*B8*(1-'+active+'!B4)',r.savings)],['Profit after capital charge',f('B5*(B7-'+active+'!B16)',r.economic)],
      ['Closing debt',f('Target!B5-B6',r.debt)],['Starting EPS',f('Target!B12/Target!B10',r.before)],
      ['Pro forma EPS',f('IF(OR(B9<-0.00000001,B12<=0,B16<0),NA(),(Target!B12+B13+B14)/B12)',r.after)]];
  }
  function build(state) {
    const names=['Bear','Base','Bull'];
    const {common,meta,active,research:q}=state;
    if (!names.includes(active)) throw Error('Choose a supported case.');
    const summary=[heading('Finance Valuation Toolkit','Selected case',active),
      ['Company',meta.name],['Units',meta.units],['Period',meta.period],
      ['How to edit','Blue cells are inputs. Edit shared values on Target. Rates use Excel percentages.'],
      heading('Scenario','WACC','Enterprise','Equity','Per share','Terminal / EV')];
    const tabs={Summary:summary,Target:target(state)}, omitted=[];
    for (const [i,name] of names.entries()) {
      const a={...common,...state.cases[i]};
      let r;
      try {r=F.value(a);}
      catch (e) {
        if (active===name) throw Error('Complete the selected DCF before export. '+e.message);
        omitted.push(name+' omitted. '+e.message);
        summary.push([name,'Review inputs']);
        continue;
      }
      tabs[name]=dcf(name,a,r);
      summary.push([name,formula(name+'!B16',r.rate/100,true),formula(name+'!B30',r.ev),formula(name+'!B31',r.equity),
        formula(name+'!B32',r.perShare),formula(name+'!B33',r.pvTerminal/r.ev,true)]);
    }
    const a={...common,...state.cases[names.indexOf(active)]};
    const price=q.market.price;
    const optional=(name,fn)=>{
      try { tabs[name]=fn(); }
      catch(e) {omitted.push(name+' omitted. '+e.message);}
    };
    optional('Buyout',()=>{
      const d=R.lbo(a,state.target.ebitda,q.buyout);
      if (d.shortfall) throw Error('Cash shortfall in year '+d.shortfall+'.');
      return lbo(q.buyout,d,active);
    });
    optional('Acquisition',()=>merger(q.merger,R.merger(a,state.target.netIncome,price,q.merger),active));
    optional('Allocation',()=>allocation(q.plan,R.allocation(a,state.target.netIncome,price,q.plan),active));
    summary.push(['Transaction and plan sheets','Linked to '+active+' scenario assumptions.'],
      ['Source notes',meta.notes],['Checks','Review any #N/A cells after edits. Validate inputs in the toolkit before use.'],
      ...omitted.map(x=>['Review',x]));
    return {bytes:pack(tabs),omitted};
  }
  return {build};
})(typeof module==='undefined'?FinanceModel:require('./model.js'),typeof module==='undefined'?Research:require('./analysis.js'));
if (typeof module!=='undefined') module.exports=Workbook;
