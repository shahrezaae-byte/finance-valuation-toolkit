'use strict';
(()=>{
  const {id,icon,esc,popup,modal,date}=Terminal;
  const {regions,topics,dot,feed}=Wire;
  const params=new URL(location.href).searchParams;
  const fromLink=params.get('city');
  const initial=feed.items.some(i=>i.city===fromLink)?fromLink:'';
  const all={region:'',topic:'',city:'',source:'',bookmarks:false,search:''};
  let filter={...all,city:initial,region:regions.find(r=>r===params.get('region'))||'',topic:topics.find(t=>t===params.get('topic'))||''};
  const allItems=()=>filter.bookmarks?Wire.bookmarks:Wire.feed.items;
  const pick=(items,omit=[])=>items.filter(item=>{
    for(const k of ['region','topic','city','source'])if(filter[k]&&!omit.includes(k)&&item[k]!==filter[k])return false;
    return !filter.search||[item.title,item.country,item.city,item.source,item.topic].join(' ').toLowerCase().includes(filter.search);
  });
  const zooms={Americas:[1.38,.27,.56],Europe:[2.8,.535,.25],'Asia Pacific':[1.6,.814,.54],'Middle East':[3,.639,.415],Africa:[1.9,.55,.57]};
  let zoom=1,dx=0,dy=0,pointer,dragged=false;
  const view=id('worldView'),world=id('macroMap');
  function transform(){
    const boundX=view.offsetWidth*(zoom-1)/2,boundY=view.offsetHeight*(zoom-1)/2;
    dx=Math.min(boundX,Math.max(-boundX,dx));dy=Math.min(boundY,Math.max(-boundY,dy));
    world.style.transform='translate('+dx+'px,'+dy+'px) scale('+zoom+')';
    world.style.setProperty('--inv',1/zoom);
    view.classList.toggle('can-pan',zoom>1);
    id('zoomIn').disabled=zoom>=4;id('zoomOut').disabled=zoom<=1;
  }
  function center(){
    const [z,x,y]=zooms[filter.region]||[1,.5,.5];
    zoom=z;dx=(.5-x)*view.offsetWidth*z;dy=(.5-y)*view.offsetHeight*z;transform();
  }
  id('mapZoom').innerHTML=[['zoomIn','plus','Zoom in'],['zoomOut','minus','Zoom out'],['resetMap','maximize','Fit world']].map(([key,i,title])=>
    `<button id="${key}" title="${title}" aria-label="${title}">${icon(i,16)}</button>`).join('');
  id('mapZoom').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    const z=b.id==='resetMap'?1:Math.max(1,Math.min(4,zoom*(b.id==='zoomIn'?1.35:1/1.35)));
    dx*=z/zoom;dy*=z/zoom;zoom=z;transform();
  };
  world.onpointerdown=e=>{
    dragged=false;
    if(zoom===1||e.button!==0||e.target.closest('button'))return;
    pointer=[e.clientX-dx,e.clientY-dy];world.setPointerCapture(e.pointerId);
  };
  world.onpointermove=e=>{
    if(!pointer)return;dragged=true;
    dx=e.clientX-pointer[0];dy=e.clientY-pointer[1];transform();
  };
  world.onlostpointercapture=()=>{pointer=null;};
  new ResizeObserver(center).observe(view);
  function change(key,value){
    filter[key]=value;
    if(key==='region'){filter.city='';center();}
    const url=new URL(location.href);
    for(const name of ['region','city','topic']){
      if(filter[name])url.searchParams.set(name,filter[name]);
      else url.searchParams.delete(name);
    }
    try{history.replaceState(null,'',url);}catch{}
    render();
  }
  function reset(){
    filter={...all};id('wireSearch').value='';change('city','');center();
  }
  function regionButtons(){
    id('regions').innerHTML=['',...regions].map(r=>`<button data-r="${r}" aria-pressed="${r===filter.region}">${r||'All regions'}</button>`).join('');
    id('topicKeys').innerHTML=topics.map(t=>`<button data-t="${t}" aria-pressed="${t===filter.topic}">${dot(t)}${esc(t)}</button>`).join('');
    const items=pick(allItems(),['region','city']);
    id('regionStats').innerHTML=regions.map(r=>{
      const matches=items.filter(i=>i.region===r);
      const scale=items.length?matches.length/items.length:0;
      return `<button data-r="${r}" aria-pressed="${r===filter.region}">
        <span>${r}</span>
        <span class="coverage-bar">${topics.map(t=>{
          const count=matches.filter(i=>i.topic===t).length;
          return count?`<i style="background:${Wire.colors[t]};width:${100*count/items.length}%" title="${t} · ${count}"></i>`:'';
        }).join('')}</span>
        <span>${matches.length} ${matches.length===1?'story':'stories'}</span><b>${(scale*100).toFixed(0)}%</b>
        ${icon('chevron-right',14)}</button>`;
    }).join('');
  }
  id('regions').onclick=id('regionStats').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    change('region',b.dataset.r===filter.region?'':b.dataset.r);
  };
  id('topicKeys').onclick=e=>{
    const b=e.target.closest('button');if(b)change('topic',b.dataset.t===filter.topic?'':b.dataset.t);
  };
  function newsList(keep){
    const rows=pick(allItems());
    id('storyCount').textContent=rows.length;
    id('savedOnly').innerHTML=icon('bookmark',15)+' Saved';
    id('savedOnly').setAttribute('aria-pressed',filter.bookmarks);
    id('publisher').innerHTML=icon('list-filter',16)+' Sources';
    const active=['city','region','topic','source'].filter(k=>filter[k]);
    id('filters').innerHTML=active.map(k=>`<button data-k="${k}">${esc(filter[k])} ${icon('x',12)}</button>`).join('')+
      (active.length?'<button data-k="clear">Clear</button>':'');
    const box=id('headlines');
    if(!keep)box.scrollTop=0;
    box.innerHTML=rows.length?rows.map((item,i)=>`<div class="headline" data-i="${i}">
        <button class="headline-body"><span class="mini-meta">${dot(item.topic)}<span>${esc(item.country)}</span><i>·</i>${esc(item.topic)}</span>
        <strong>${esc(item.title)}</strong><span class="source-line">${esc(item.source)} <i>·</i> <time title="${Wire.fullTime(item)}">${Wire.age(item)}</time></span></button>
        <button class="icon-button save-story" aria-label="${Wire.saved(item)?'Unsave':'Save'} ${esc(item.title)}" aria-pressed="${Wire.saved(item)}">${icon('bookmark',16)}</button>
      </div>`).join(''):`<div class="blank">${filter.bookmarks&&!Wire.bookmarks.length?'Bookmark stories to read them here.':'No headlines match your filters.'}<button class="more-link">Show all news</button></div>`;
    box.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      const row=b.closest('.headline');if(!row){reset();return;}
      const item=rows[row.dataset.i];
      if(b.classList.contains('save-story'))Wire.bookmark(item);else Wire.story(item);
    };
  }
  id('savedOnly').onclick=()=>change('bookmarks',!filter.bookmarks);
  id('glass').innerHTML=icon('search',16);
  id('wireSearch').oninput=e=>change('search',e.target.value.trim().toLowerCase());
  id('publisher').onclick=e=>{
    const sources=[...new Set(allItems().map(i=>i.source))].sort();
    popup(e.currentTarget,['',...sources].map(s=>`<button data-value="${esc(s)}">${esc(s)||'All publishers'}${s===filter.source?icon('check',15):''}</button>`).join(''),s=>change('source',s));
  };
  id('filters').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.k==='clear')reset();else change(b.dataset.k,'');
  };
  function render(keep=false){
    const items=pick(allItems(),['city']);
    Wire.map(world,items,city=>{
      if(dragged)return;
      // Keep closely spaced policy centers individually selectable at low zoom.
      const pin=items.find(row=>row.city===city);
      const bounds=world.getBoundingClientRect();
      const close=[...new Set(items.filter(row=>Math.hypot((pin.lon-row.lon)*bounds.width/360,
        (pin.lat-row.lat)*bounds.height/145.8)<16).map(row=>row.city))];
      function selectCity(c){change('city',filter.city===c?'':c);}
      if(close.length<2)selectCity(city);
      else {
        const button=[...world.querySelectorAll('button')].find(b=>b.getAttribute('aria-label').startsWith(city+','));
        popup(button,close.map(c=>`<button data-value="${esc(c)}">${esc(c)} · ${esc(items.find(i=>i.city===c).country)}</button>`).join(''),selectCity);
      }
    },filter.city);
    regionButtons();newsList(keep);
    const current=Wire.feed;
    id('newsStatus').innerHTML=`<i class="${current.mode==='network'?'fresh':''}"></i>${current.mode==='network'?'Checked':'Snapshot'} ${new Date(current.fetchedAt).toLocaleString('en-US',{timeZone:'UTC',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})} UTC`;
  }
  function sources(){
    const f=Wire.feed;
    modal('Sources & methodology',`<div class="md-form"><div class="md-note">Headlines come from public RSS feeds. This page checks for updates every ten minutes while visible. Some publishers restrict full articles to subscribers.</div>
      <div><b>${f.mode==='network'?'Feeds checked':'Saved snapshot'}</b><div class="md-note">${new Date(f.fetchedAt).toUTCString()}</div></div>
      <div class="md-note">${esc(f.sources.join(' · '))}${f.cachedSources?.length?'<br>Saved feeds · '+esc(f.cachedSources.join(', ')):''}</div>
      <div class="md-note">Headline keywords assign topics and approximate financial or policy centers. Pins use the topic of the newest story in each city. Some locations or classifications may be incorrect.</div>
      <div class="md-note">Regional shares count stories matching your topic, publisher and search filters across all locations. They measure coverage within this feed. Each source contributes up to seven stories.</div>
      <div class="md-note">Map data © Natural Earth, public domain.</div></div>`);
  }
  id('coverageHelp').innerHTML=icon('info',16);
  id('coverageHelp').onclick=id('coverageSources').onclick=id('newsStatus').onclick=sources;
  id('refreshNews').innerHTML=icon('refresh-cw',15)+' Refresh';
  id('refreshNews').onclick=async e=>{
    const b=e.currentTarget;b.disabled=true;await Wire.update(true);b.disabled=false;
  };
  if(location.protocol==='file:')id('refreshNews').hidden=true;
  document.addEventListener('newsChanged',()=>render(true));
  document.addEventListener('storiesChanged',()=>render(true));
  render();
})();
