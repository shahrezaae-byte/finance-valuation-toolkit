// News shared by the compact dashboard and full macro explorer.
const Wire=(()=>{
  'use strict';
  const {icon,id,esc,read,save,modal,date,toast}=Terminal;
  const colors={'Monetary policy':'#5997ff','Markets':'#23d6a5','Trade':'#b088ff','Economy':'#ffb553','Energy':'#ff7763','Fiscal policy':'#4fd0f5'};
  const regions=['Americas','Europe','Asia Pacific','Middle East','Africa'];
  let feed=window.newsSnapshot;
  let bookmarks=read('stories',[]);
  const saved=item=>bookmarks.some(x=>x.id===item.id);
  const topics=Object.keys(colors);
  const dot=t=>`<i class="topic-dot" style="background:${colors[t]}"></i>`;
  const fullTime=item=>new Date(item.publishedAt).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'})+' UTC';
  function age(item) {
    const minutes=Math.floor((Date.now()-Date.parse(item.publishedAt))/60000);
    return minutes<0||minutes>=1440?date(item.publishedAt,new Date().getUTCFullYear()!==new Date(item.publishedAt).getUTCFullYear()):minutes<1?'Just now':minutes<60?minutes+'m ago':Math.floor(minutes/60)+'h ago';
  }
  function bookmark(item){
    if(saved(item))bookmarks=bookmarks.filter(x=>x.id!==item.id);
    else bookmarks=[item,...bookmarks];
    save('stories',bookmarks);
    document.dispatchEvent(new Event('storiesChanged'));
  }
  function story(item){
    const href=/^https:\/\//i.test(item.url)?esc(item.url):'';
    modal(item.source,`<div class="story">
      <div class="md-note">${dot(item.topic)}${esc(item.topic)} · ${esc(item.country)}</div>
      <h3>${esc(item.title)}</h3><div class="md-note">${fullTime(item)}</div>
      ${item.summary&&item.summary!==item.title?`<p>${esc(item.summary)}</p>`:''}
      <div class="story-actions"><a class="md-main" href="${href}" rel="noopener noreferrer" target="_blank">Read at publisher ${icon('arrow-up-right',16)}</a>
      <button id="bookmark">${icon('bookmark',16)} ${saved(item)?'Saved':'Save story'}</button></div>
      <div class="md-note">Some publishers require a subscription.</div></div>`);
    id('bookmark').onclick=e=>{
      bookmark(item);e.currentTarget.innerHTML=icon('bookmark',16)+(saved(item)?' Saved':' Save story');
    };
  }
  function map(el,items,select,active='',compact=false){
    // Coordinates match the 85°N to 60.8°S Natural Earth SVG.
    const cities=new Map();
    for(const item of items){
      if(!cities.has(item.city))cities.set(item.city,[]);
      cities.get(item.city).push(item);
    }
    const points=[];
    for(const [city,cluster] of cities){
      const item=cluster[0],x=(item.lon+180)/3.6,y=(85-item.lat)/1.458;
      if(compact&&points.some(p=>Math.hypot(x-p.x,(y-p.y)*.46)<3.6))continue;
      points.push({city,x,y,item,n:cluster.length});
    }
    el.innerHTML='<div class="world-art"></div>'+points.map(({city,x,y,item,n},i)=>
      `<button class="pin ${city===active?'pin-selected':''}" data-i="${i}" style="left:${x}%;top:${y}%;--pin:${colors[item.topic]};--halo:${Math.min(22,10+2*n)}px"
          aria-label="${esc(city)}, ${n} ${n>1?'stories':'story'}"><span></span><b>${esc(city)} · ${n}</b></button>`).join('');
    el.onclick=e=>{
      const b=e.target.closest('button');
      if(b)select(points[b.dataset.i].city);
    };
  }
  function mini(){
    map(id('miniMap'),feed.items,city=>location.href='macro.html?city='+encodeURIComponent(city),'',true);
    const headlines=feed.items.slice(0,3);
    id('miniNews').innerHTML=headlines.map((item,i)=>`<button class="mini-item" data-i="${i}">
      <span class="mini-meta">${dot(item.topic)}${esc(item.country)}<i>·</i>${esc(item.source)}<time title="${fullTime(item)}">${age(item)}</time></span>
      <span class="mini-title">${esc(item.title)}</span></button>`).join('');
    id('miniNews').onclick=e=>{const b=e.target.closest('button');if(b)story(headlines[b.dataset.i]);};
  }
  let busy=false;
  async function update(user=false){
    if(busy)return;
    busy=true;
    try {
      if(location.protocol==='file:')throw Error();
      const r=await fetch('/api/news',{signal:AbortSignal.timeout(16000)});
      if(!r.ok)throw Error();
      const next=await r.json();
      if(!next.items?.length)throw Error();
      feed=next;
    } catch { feed={...feed,mode:'snapshot'}; }
    finally {busy=false;}
    if(user)toast(feed.mode==='network'?'News feed updated.':'Showing the latest saved headlines.');
    if(id('miniMap'))mini();
    document.dispatchEvent(new Event('newsChanged'));
  }
  if(id('miniMap'))mini();
  if(location.protocol!=='file:'){
    update();setInterval(()=>{if(!document.hidden)update();},600000);
  }
  return {map,update,story,age,bookmark,saved,dot,fullTime,regions,topics,colors,get feed(){return feed;},get bookmarks(){return bookmarks;}};
})();
