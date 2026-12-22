'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const {events,topics,terms}=Lessons;
  const termMap=new Map(terms.map(t=>[t.id,t]));
  const storageKey='finance-toolkit.learning.v1';
  const valid=new Set([...events.map(e=>e.year),...termMap.keys()]);
  const known=new Set();
  let lastYear=events[0].year;
  function element(tag,text,cls) {
    const node=document.createElement(tag);
    if (text!=null) node.textContent=text;
    if (cls) node.className=cls;
    return node;
  }
  function link(title,url) {
    const a=element('a',title);
    a.href=url;
    if (url.startsWith('https://')) {
      a.target='_blank';
      a.rel='noopener noreferrer';
    }
    return a;
  }
  const termLink=t=>link(t.name,'#term-'+t.id);
  function current(a,active) {
    if (active) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  function updateProgress(write=true) {
    const solved=events.filter(e=>known.has(e.year)).length;
    $('score').textContent=solved+' / '+events.length+' history checks · '+(known.size-solved)+' / '+terms.length+' terms correct';
    $('meter').max=valid.size;
    $('meter').value=known.size;
    events.forEach(({year,title},i)=>{
      const done=known.has(year);
      const a=$('years').children[i];
      a.classList.toggle('done',done);
      const name=year+' · '+title+(done?' ✓':'');
      a.setAttribute('aria-label',name);
      a.lastChild.textContent=title+(done?' ✓':'');
      $('yearPicker').options[i].text=name;
    });
    if (write) {
      try {localStorage.setItem(storageKey,JSON.stringify({lastYear,correct:[...known]}));}
      catch { $('storage').textContent='Browser storage unavailable. Progress lasts until you close or reload the page.'; }
    }
  }
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey));
    if (events.some(e=>e.year===saved?.lastYear)) lastYear=saved.lastYear;
    if (Array.isArray(saved?.correct)) for (const id of saved.correct) if (valid.has(id)) known.add(id);
  } catch { $('storage').textContent='No readable progress found. You can still practise here.'; }

  // Both types of question use the same answer controls and feedback.
  function question(root,prompt,choices,answer,why,key,after) {
    const title=element('h3',prompt);
    title.tabIndex=-1;
    const buttons=element('div',null,'answers');
    const output=element('div',null,'feedback');
    output.setAttribute('role','status');
    choices.forEach((text,i)=>{
      const button=element('button',text);
      buttons.append(button);
      button.onclick=()=>{
        const ok=i===answer;
        for (const b of buttons.children) b.disabled=true;
        buttons.children[answer].className='right';
        if (!ok) button.className='wrong';
        if (ok) { known.add(key); updateProgress(); }
        output.classList.add(ok?'pass':'warn');
        output.append(element('strong',ok?'Correct. ':'Answer — '+choices[answer]+'. '),why);
        after(ok,output,title);
      };
    });
    root.append(title,buttons,output);
    return title;
  }
  function historyLesson(event) {
    const {year,title,place,heading,story,takeaway,source,extra}=event;
    lastYear=year;
    const i=events.indexOf(event);
    $('yearPicker').value=year;
    [...$('years').children].forEach((a,n)=>current(a,n===i));
    $('dateline').textContent=year+'  /  '+place+'  /  '+title;
    $('headline').textContent=heading;
    $('story').textContent=story;
    $('takeaway').textContent=takeaway;
    $('links').replaceChildren(...event.terms.map(k=>termLink(termMap.get(k))));
    $('citations').replaceChildren('Source · ',link(...source));
    if (extra) $('citations').append(' · ',link(...extra));
    $('check').replaceChildren();
    question($('check'),event.question,event.options,event.answer,event.why,year,(ok,output)=>{
      if (!ok) {
        const retry=element('button','Try again');
        retry.style.marginTop='12px';
        retry.onclick=()=>{historyLesson(event);$('check').querySelector('h3').focus();};
        output.after(retry);
      }
    });
    $('previous').hidden=i===0;
    $('previous').href=i?'#year-'+events[i-1].year:'#history';
    $('previous').textContent=i?'← '+events[i-1].year:'';
    const next=events[i+1];
    $('next').textContent=next?'Next · '+next.year+' →':'Practise vocabulary →';
    $('next').href=next?'#year-'+next.year:'#practice';
    updateProgress();
  }
  function dictionary() {
    const topic=$('subject').value;
    const matches=Lessons.search($('query').value.trim(),topic);
    $('found').textContent=matches.length?matches.length+' of '+terms.length+' terms':'No matches. Try a shorter phrase or clear the filters.';
    $('quizLink').textContent=topic?'Practise this topic →':'Practise all topics →';
    $('quizLink').href=topic?'#practice-'+topic:'#practice-all';
    $('entries').replaceChildren();
    for (const t of matches) {
      const [topicName,,,source,url]=topics[t.topic];
      const box=element('details');
      box.id='entry-'+t.id;
      const summary=element('summary',t.name);
      summary.append(element('span',topicName));
      const body=element('div',null,'entry');
      const worked=element('div',null,'reading');
      worked.append(element('b','Example'),element('p',t.example));
      const related=element('div',null,'tools');
      related.append(link(t.label+' →',t.tool));
      for (const e of events.filter(e=>e.terms.includes(t.id))) related.append(link(e.year+' · '+e.title,'#year-'+e.year));
      const further=element('div',null,'tools');
      further.append(link(source+' ↗',url));
      body.append(element('p',t.definition),worked,related,further);
      box.append(summary,body);
      $('entries').append(box);
    }
  }
  function clearFilters() {
    $('query').value='';
    $('subject').value='';
    dictionary();
  }
  function startPractice() {
    const root=$('round');
    const questions=Lessons.practice($('quizTopic').value,known);
    const results=[];
    $('start').textContent='Restart round';
    function ask() {
      const n=results.length;
      const {term,answer,options}=questions[n];
      root.replaceChildren(element('small','Question '+(n+1)+' of '+questions.length+'  /  '+topics[term.topic][0]));
      const heading=question(root,term.definition,options.map(t=>t.name),answer,term.example,term.id,ok=>{
        results.push(ok);
        const last=results.length===questions.length;
        const next=element('button',last?'See results':'Next question','solid');
        next.onclick=last?finish:ask;
        root.append(next);
        next.focus({preventScroll:true});
      });
      heading.focus({preventScroll:true});
      root.scrollIntoView({block:'nearest'});
    }
    function finish() {
      const score=results.filter(Boolean).length;
      const title=element('h3',score+' out of '+questions.length+' correct');
      title.tabIndex=-1;
      const list=element('ol');
      questions.forEach(({term},i)=>{
        const row=element('li');
        row.append(results[i]?'Correct · ':'Review · ',termLink(term));
        list.append(row);
      });
      root.replaceChildren(title,list);
      $('start').textContent='New round';
      title.focus();
    }
    ask();
  }
  function resetPractice() {
    $('round').replaceChildren();
    $('start').textContent='Start round';
  }
  function route() {
    const hash=location.hash.slice(1);
    const term=hash.startsWith('term-')&&termMap.get(hash.slice(5));
    const topic=hash.startsWith('practice-')?hash.slice(9):'';
    const tab=term||hash==='glossary'?'glossary':hash==='practice'||hash==='practice-all'||Object.hasOwn(topics,topic)?'practice':'history';
    $('timeline').hidden=tab!=='history';
    $('dictionary').hidden=tab!=='glossary';
    $('practiceArea').hidden=tab!=='practice';
    for (const a of document.querySelectorAll('.menu a')) current(a,a.hash==='#'+tab);
    if (tab==='history') {
      const event=events.find(e=>'year-'+e.year===hash)||events.find(e=>e.year===lastYear);
      historyLesson(event);
    } else if (term) {
      $('subject').value='';
      $('query').value=term.name;
      dictionary();
      const entry=$('entry-'+term.id);
      entry.open=true;
      entry.querySelector('summary').focus({preventScroll:true});
      window.scrollTo(0,0);
      return;
    } else if (tab==='glossary') clearFilters();
    else if ((Object.hasOwn(topics,topic)||hash==='practice-all') && $('quizTopic').value!==topic) {
      $('quizTopic').value=topic==='all'?'':topic;
      resetPractice();
    }
    window.scrollTo(0,0);
  }
  for (const {year,title} of events) {
    const a=link('','#year-'+year);
    a.append(element('b',year),element('span',title));
    $('years').append(a);
    $('yearPicker').add(new Option(year+' · '+title,year));
  }
  for (const id of ['subject','quizTopic']) {
    $(id).add(new Option('All topics',''));
    for (const [key,[name]] of Object.entries(topics)) $(id).add(new Option(name,key));
  }
  $('yearPicker').onchange=()=>{location.hash='year-'+$('yearPicker').value;};
  $('query').oninput=dictionary;
  $('subject').onchange=dictionary;
  $('clear').onclick=()=>{clearFilters();$('query').focus();};
  $('start').onclick=startPractice;
  $('quizTopic').onchange=resetPractice;
  $('resetProgress').onclick=()=>{
    if (!confirm('Clear your learning progress in this browser? Your financial models will stay unchanged.')) return;
    known.clear();
    lastYear=events[0].year;
    resetPractice();
    updateProgress();
    if (!$('timeline').hidden) {
      if (location.hash==='#history') route();
      else location.hash='history';
    }
  };
  window.addEventListener('hashchange',route);
  updateProgress(false);
  route();
})();
