const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const path=slug=>'/thinkers/'+slug+'/';
const unique=a=>[...new Set(a)];
const year=y=>Math.abs(y||1)+(y<0?' BCE':' CE');
const dot=c=>'<i class="dot" style="--t:'+c+'"></i>';
const button=(a,t,cls='item')=>'<button class="'+cls+'" data-act="'+esc(a)+'">'+t+'</button>';
const option=(k,v)=>'<option value="'+esc(k)+'">'+esc(v)+'</option>';
const norm=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const read=(key,d)=>{try{return localStorage.getItem(key)||d}catch{return d}};
const save=(key,v)=>{try{localStorage.setItem(key,v);return true}catch{return false}};
fetch('/data/map.json').then(r=>r.json()).then(start).catch(err=>{
 console.error(err);$('stats').innerHTML='Atlas unavailable. <a href="/search/">Search the library →</a>'
});
function start({records,people,edges,prompts,regions}){
 const panel=$('panel'),article=panel.querySelector('article'),topic=$('topic'),region=$('region'),span=$('span'),time=$('time');
 const colors={europe:'#9ecaff',wana:'#fa9a78',sasia:'#caafff',easia:'#ffcf76',africa:'#87e3ac',namerica:'#68deea',lamerica:'#ff97cb',oceania:'#e5ef86',low:'#8ecbff',mid:'#ffce75',high:'#7aebbd',none:'#b5b5bb'};
 const order=['confucius','the-buddha','heraclitus','sophocles','mozi','plato','aristotle','mencius','laozi','ibn-rushd-averroes','martin-luther-king-jr','thich-nhat-hanh'];
 const byId=new Map(records.map(c=>[c.id,c])),byPerson=d3.group(records,c=>c.slug);
 let network=null,crop=null,layer=false,match=false;
 let q,rows,base,groups,history=[],near=[],timer,answers={},edge=null,keyword='',strict=false;
 try{answers=JSON.parse(read('svapna_answers','{}'))||{}}catch{}
 const map=globe(list=>{near=list;open('place')});
 const searchIndex=records.map(c=>norm([people[c.slug].name,c.place,c.work,c.text,c.translation].join(' ')));
 topic.innerHTML=option('','All questions')+prompts.map(p=>option(p.id,p.plain)).join('');
 region.innerHTML=option('','All regions')+regions.map(r=>option(...r)).join('');
 const params=new URLSearchParams(location.search);
 if(prompts.some(p=>p.id===params.get('q')))topic.value=params.get('q');
 if(params.has('year'))time.value=params.get('year');
 const tone=c=>q?q.steps.find(s=>s.id===c.scores[q.id])?.tone||'none':c.region;
 const bands=[['little','Under 5%','#88d5ff'],['some','5–20%','#ffcd78'],['much','Over 20%','#f18f91'],['missing','No estimate','#919da7']];
 function land(c){
  if(!crop)return null;
  const country=crop.data[crop.points[c.lng+','+c.lat]];
  if(!country)return null;
  const pair=d3.least(country.values, v=>Math.abs(v[0]-c.year));
  if(!pair||Math.abs(pair[0]-c.year)>500)return null;
  const share=100*pair[1]/country.area;
  return {name:country.name,year:pair[0],area:pair[1],share,band:share<5?'little':share<=20?'some':'much'}
 }
 const bucket=c=>land(c)?.band||'missing';
 const color=c=>layer?bands.find(b=>b[0]===bucket(c))[2]:colors[tone(c)];
 const aboutLand='<p>Estimated cropland as a share of the modern country’s area. Each pin uses the closest HYDE estimate to its passage date, up to 500 years away. The estimate describes a whole territory. It cannot tell us which resources a person had or what shaped their beliefs.</p><a href="https://ourworldindata.org/grapher/cropland-use-over-the-long-term" target="_blank" rel="noopener">HYDE 3.5 via Our World in Data ↗</a><a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a><small>Rounded hectares · Natural Earth modern boundaries · research use</small>';
 function landNote(c){
  if(!crop)return '';
  const l=land(c);
  return l?'<p class="land">'+esc(l.name)+' · '+l.share.toFixed(1)+'% cropland<small>'+l.area.toLocaleString('en')+' ha · HYDE '+(l.year===0?'1 BCE / CE boundary':year(l.year))+' · modern territory</small></p>':'<small>No matching cropland estimate</small>'
 }
 async function getCrop(){
  if(!crop)crop=await fetch('/atlas/crop.json').then(r=>r.json());
 }
 const step=c=>q?.steps.find(s=>s.id===c.scores[q.id])?.plain||'Unscored';
 function ranked(list){
  const counts=d3.rollup(list,a=>a.length,c=>c.slug);
  const score=c=>{let i=order.indexOf(c.slug);return i<0?counts.get(c.slug):10000-i};
  return list.slice().sort((a,b)=>score(b)-score(a))
 }
 function face(s){const p=people[s];return p.portrait?'<img title="'+esc(p.standin||p.name)+'"  loading="lazy" alt="" src="/art/v/'+s+'-'+p.portrait+'.webp">':'<i class="initial">'+esc(p.name[0])+'</i>'}
 function row(c,label){
  return button('read:'+c.id,face(c.slug)+'<span><strong>'+esc(people[c.slug].name)+'</strong><small>'+esc(label||c.place.split(' (')[0])+'</small></span>'+dot(color(c)),'row')
 }
 const bounds=()=>span.value==='all'?[-2500,2025]:[Math.max(-2500,+time.value-span.value/2),Math.min(2025,+time.value+span.value/2)];
 function update(){
  q=prompts.find(p=>p.id===topic.value);
  let [lo,hi]=bounds();
  base=records.filter((c,i)=>(!q||c.scores[q.id]&&(!match||c.scores[q.id]===answers[q.id]))&&(!region.value||c.region===region.value)&&(!keyword||searchIndex[i].includes(norm(keyword)))&&(!strict||c.kind==='Documented writing location'));
  rows=ranked(base.filter(c=>c.year>=lo&&c.year<=hi));
  groups=[...d3.group(rows,c=>c.slug).values()];
  $('date').style.fontSize='';const all=span.value==='all';
  $('date').innerHTML=all?'All time':Math.abs(+time.value||1)+' <em>'+(time.value<0?'BCE':'CE')+'</em>';
  $('stats').textContent=groups.length+' voices · '+rows.length.toLocaleString('en')+' passages';
  $('stats').title=year(lo)+' – '+year(hi);
  $('voices').innerHTML=groups.length?groups.slice(0,16).map(g=>row(g[0])).join(''):button('next','Find nearest passage →','action');
  $('voices').scrollTop=$('voices').scrollLeft=0;
  $('selection').innerHTML=(q?button('questions',esc(q.plain)+' →','action'):'')+(keyword||strict?button('clear',' × Clear '+esc(keyword)+(strict?' · documented only':''),'action'):'');
  if(layer)$('selection').innerHTML+=button('off','× Cropland · HYDE','action');
  if(match)$('selection').innerHTML+=button('unmatch','× My answer only','action');
  const legend=layer?bands:q?[...q.steps.map(s=>[s.tone,s.plain]),['none','Unscored']]:regions;
  $('legend').innerHTML=legend.filter(([k])=>rows.some(c=>(layer?bucket(c):tone(c))===k)).map(([k,n])=>'<span>'+dot(layer?bands.find(b=>b[0]===k)[2]:colors[k])+esc(n.replace('West Asia and North Africa','W. Asia & N. Africa').replace('East and South-East Asia','East & SE Asia').replace('South and Central Asia','South & Central Asia'))+'</span>').join('');
  const coords=[...d3.group(rows,c=>c.lat.toFixed(1)+'/'+c.lng.toFixed(1)).values()];
  const named=new Set();
  const marks=coords.map(group=>{const card=group[0],title=named.has(card.slug)?'':people[card.slug].name;named.add(card.slug);return {card,group,title,color:color(card)}});
  if(network){
   const related=edges.filter(l=>[l.a,l.b].includes(network));
   const names=unique([network,...related.flatMap(l=>[l.a,l.b])]);
   const nodes=names.map(s=>byPerson.get(s)[0]);
   map.update(nodes.map(card=>({card,group:byPerson.get(card.slug),title:people[card.slug].name,color:colors[card.region]})),nodes);
   $('date').innerHTML='Network';$('date').style.fontSize='clamp(42px,6vw,80px)';
   $('stats').textContent=related.length+' recorded ties · all periods';
   $('selection').innerHTML=button('exit','× Exit network','action');
   $('voices').innerHTML=nodes.map(c=>row(c)).join('');
   $('legend').innerHTML=button('ties:'+network,esc(people[network].name)+' · Review links →','action');
  }else if(edge){
   $('cursor').hidden=true;
   const pair=[edge.a,edge.b].map(s=>byPerson.get(s)[0]);
   map.update(pair.map(card=>({card,group:byPerson.get(card.slug),title:people[card.slug].name,color:colors[card.region]})),pair);
   $('selection').innerHTML=button('exit','× Exit connection · '+esc(edge.year||'Undated'),'action');
   $('legend').innerHTML=button('edge:'+edge.id,'Recorded relationship · View details →','action');
   $('date').innerHTML=edge.year?edge.year+' <em>CE</em>':'Undated';
   $('stats').textContent='Representative locations · across periods';
   $('voices').innerHTML=pair.map(c=>row(c)).join('');
  }else map.update(marks);
  timeline();
 }
 function timeline(){
  const canvas=$('bars'),width=canvas.clientWidth,height=canvas.clientHeight,n=Math.max(35,Math.floor(width/4)),bins=Array(n).fill(0),pos=y=>(y+2500)/4525;
  canvas.width=width*2;canvas.height=height*2;const g=canvas.getContext('2d');g.scale(2,2);
  base.forEach(c=>bins[Math.min(n-1,Math.floor(pos(c.year)*n))]++);
  const [lo,hi]=bounds(),style=getComputedStyle(document.documentElement),accent=style.getPropertyValue('--accent');
  g.fillStyle=accent;g.globalAlpha=.14;g.fillRect(width*pos(lo),0,width*(pos(hi)-pos(lo)),height);
  bins.forEach((v,i)=>{const on=i/n>=pos(lo)-1/n&&i/n<=pos(hi);g.globalAlpha=on?1:.5;g.fillStyle=on?accent:style.getPropertyValue('--quiet');g.fillRect(i*width/n,height,width/n-1.4,-(3+Math.log1p(v)*6.8))});
  $('cursor').hidden=span.value==='all';$('cursor').style.left=pos(+time.value)*100+'%';$('cursor').firstChild.textContent=year(+time.value);
  if(network||edge)$('cursor').hidden=true;
  time.setAttribute('aria-valuetext',year(+time.value));
  $('ticks').innerHTML=(width<540?[-2500,-1000,1,1000,2025]:[-2500,-2000,-1500,-1000,-500,1,500,1000,1500,2025]).map(t=>'<span style="left:'+pos(t)*100+'%">'+(t<0?Math.abs(t)+' BCE':t===1?'1 CE':t)+'</span>').join('')
 }
 function stop(){clearInterval(timer);timer=null;$('play').innerHTML='<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 3L21 12 6 21Z"/></svg>';$('play').ariaLabel='Play timeline'}
 function change(){stop();network=edge=null;update()}
 for(const el of [topic,region,span])el.onchange=change;
 topic.onchange=()=>{match=false;layer=false;change()};
 region.onchange=()=>{change();if(rows.length)map.focus(rows[0])};
 time.oninput=()=>{if(span.value==='all')span.value='100';if(+time.value===0)time.value=$('date').textContent.includes('BCE')?1:-1;change()};
 $('play').onclick=()=>{
  if(timer)return stop();network=edge=null;if(span.value==='all')span.value='100';if(+time.value===2025)time.value=-2500;
  $('play').textContent='Ⅱ';$('play').ariaLabel='Pause timeline';
  timer=setInterval(()=>{let next=+time.value+Math.min(40,+span.value/3);const future=base.find(c=>c.year>=next-span.value/2);if(future)next=Math.max(next,future.year-span.value/2);time.value=Math.round(next)||1;update();if(+time.value>=2025)stop()},350)
 };
 $('mode').onclick=()=>{const root=document.documentElement;root.dataset.mode=root.dataset.mode==='light'?'night':'light';save('svapna_mode',root.dataset.mode);map.schedule();timeline()};
 function open(id,back=false){
  stop();if(!panel.open){history=[];panel.showModal()}
  if(!back)history.push(id);else history[history.length-1]=id;$('back').style.visibility=history.length>1?'visible':'hidden';
  article.innerHTML='';panel.scrollTop=0;
  const [kind,...rest]=id.split(':'),arg=rest.join(':');
  const title=(a,b)=>'<div class="eyebrow">'+esc(a)+'</div><h2>'+esc(b)+'</h2>';
  const note='<p>Answer categories are machine interpretations. Read the passage and its context before drawing conclusions.</p>';
  switch(kind){
   case 'read':{
    const c=byId.get(arg),p=people[c.slug],related=edges.filter(l=>[l.a,l.b].includes(c.slug));
    const local=rows.filter(x=>x.slug===c.slug),list=local.includes(c)?local:byPerson.get(c.slug);
    article.innerHTML=title(c.date,p.name)+'<p>'+esc(p.about)+'</p>'+(related.length?button('network:'+c.slug,'Map connections ('+related.length+') →','action'):'')+button('focus:'+c.id,'Locate on globe ↗','action')+'<a href="'+path(c.slug)+'">Full profile →</a>'+
    [c,...list.filter(x=>x!==c)].map((x,i)=>'<section><blockquote>“'+esc(x.text)+'”</blockquote>'+(x.translation?'<p>'+esc(x.translation)+'</p>':'')+'<b>'+esc(x.work)+' · '+esc(x.date)+'</b><p>'+esc(x.place)+'<small>'+esc(x.kind)+'</small></p>'+landNote(x)+(q&&x.scores[q.id]?'<p>'+dot(colors[tone(x)])+esc(step(x))+' · machine reading</p>':'')+'<a href="'+esc(x.url)+'" target="_blank" rel="noopener">Source ↗</a>'+button('copy:'+x.id,'Copy citation','action')+'<small>'+(x.checked?'Text matched · '+esc(x.checked):'Source unreachable at last check')+'</small></section>'+(i===0&&related.length?'<h3>Connections</h3>'+related.map(edgeButton).join(''):'')).join('');
    break
   }
   case 'place':case 'voices':{
    const list=kind==='place'?near:edge?[byPerson.get(edge.a)[0],byPerson.get(edge.b)[0]]:rows;
    article.innerHTML=title(kind==='place'?'Nearby pins':bounds().map(year).join(' – '),kind==='place'?'At this location':'Voices in view')+
    [...d3.group(list,c=>c.slug).values()].map(g=>row(g[0],g.length+' passages · '+g[0].place)).join('')+(!list.length?'<p>No passages in this period.</p>':'');break
   }
   case 'search':{
    article.innerHTML=title('Across all periods','Search the archive')+'<input id="query" placeholder="Name, quotation, work or place" aria-label="Search"><div id="results"></div>';
    const input=$('query');input.focus();
    input.oninput=()=>{const v=norm(input.value.trim());const found=records.filter((c,i)=>v&&searchIndex[i].includes(v));$('results').innerHTML=v?'<p>'+found.length+' passages</p>'+button('filter','Filter the globe by these words →','action')+found.slice(0,80).map(c=>row(c,c.date+' · '+c.text.slice(0,90))).join('')+(found.length>80?'<p>Showing the first 80. Narrow the search or filter the globe.</p>':''):'<p>Try Confucius, freedom, water or Alexandria.</p>'};input.oninput();break
   }
   case 'questions':{
    const focus=arg?prompts.find(p=>p.id===arg):q||prompts[0];
    article.innerHTML=title('Your answers · saved on this device',focus.plain)+focus.steps.map(s=>button('answer:'+focus.id+':'+s.id,dot(colors[s.tone])+esc(s.plain)+(answers[focus.id]===s.id?' ✓':''),'item '+(answers[focus.id]===s.id?'chosen':''))).join('')+
    (answers[focus.id]?button('agree:'+focus.id,'Map my answer →','action'):'')+button('show:'+focus.id,'Map every answer →','action')+'<a href="/you/">My alignment ↗</a>'+button('matches','Compare my answers','action')+note+'<h3>All questions</h3>'+prompts.map(p=>button('questions:'+p.id,esc(p.plain)+(answers[p.id]?' ✓':''))).join('');break
   }
   case 'matches':{
    const scores=[];
    for(const [slug,list] of byPerson){
     const stats=prompts.filter(p=>answers[p.id]).map(p=>{const values=unique(list.map(c=>c.scores[p.id]).filter(s=>p.steps.some(x=>x.id===s)));return !values.length?null:{p,match:values.includes(answers[p.id])}}).filter(Boolean);
     if(stats.length>=2)scores.push({slug,n:stats.length,m:stats.filter(s=>s.match).length})
    }
    article.innerHTML=title('Across all periods','Shared answers')+'<p>Each question counts once. A match means at least one scored passage agrees with you. A voice may also express other views. Two shared questions are required.</p>'+(scores.length?scores.sort((a,b)=>b.m-a.m||a.n-b.n).slice(0,50).map(s=>row(byPerson.get(s.slug)[0],s.m+' matches across '+s.n+' shared questions')).join(''):'<p>Answer more questions to see matches.</p>');break
   }
   case 'ties':article.innerHTML=title('Recorded ties',people[arg].name)+'<p>Representative locations across periods. Rotate the globe to see distant pins. A line can indicate disagreement, teaching or contact.</p>'+edges.filter(l=>[l.a,l.b].includes(arg)).map(edgeButton).join('');break;
   case 'links':article.innerHTML=title(edges.length+' recorded relationships','Connections')+'<p>Letters, citations and disagreements across all periods. Arcs join representative pins. They do not trace a journey.</p>'+edges.slice().sort((a,b)=>b.year-a.year).map(edgeButton).join('');break;
   case 'edge':{
    const l=edges.find(l=>l.id===arg);
    article.innerHTML=title(l.year||'Undated',l.from[0]+' '+l.verb+' '+l.to[0])+'<p>'+esc(l.summary)+'</p><p>'+esc(l.caveat)+'</p>'+(l.source?'<a href="'+esc(l.source)+'" target="_blank" rel="noopener">Stanford Encyclopedia of Philosophy ↗</a>':'<a href="'+path(l.a)+'">Archive profile →</a>')+button('trace:'+l.id,'Trace connection on globe →','action')+[l.a,l.b].map(s=>row(byPerson.get(s)[0])).join('');break
   }
   case 'compare':{
    const p=prompts.find(p=>p.id===arg)||q||prompts[0];
    article.innerHTML=title(bounds().map(year).join(' – '),'Compare regions')+button('land','Compare by cropland →','action')+'<select id="compareQ"  aria-label="Comparison question" style="max-width:100%">'+prompts.map(k=>option(k.id,k.plain)).join('')+'</select><p>'+esc(p.plain)+'</p><p>Passage counts across all regions. Repeated authors can skew the distribution. Resource terms measure mentions in the text only.</p><input id="terms" placeholder="Try water, land, grain or wealth" aria-label="Filter passage text"><div id="counts"></div>'+note;
    $('compareQ').value=p.id;$('compareQ').onchange=e=>open('compare:'+e.target.value);
    $('terms').oninput=()=>{
     const [a,b]=bounds(),v=norm($('terms').value.trim());
     const sample=records.filter(c=>c.year>=a&&c.year<=b&&c.scores[p.id]&&norm(c.text+' '+(c.translation||'')).includes(v)&&(!strict||c.kind==='Documented writing location'));
     $('counts').innerHTML=regions.map(([key,name])=>{
      const list=sample.filter(c=>c.region===key);if(!list.length)return '';
      const parts=[...p.steps,{id:'unscored',plain:'Unscored',tone:'none'}].map(s=>({...s,n:list.filter(c=>c.scores[p.id]===s.id).length}));
      return '<details><summary>'+name+' · '+list.length+' passages · '+unique(list.map(c=>c.slug)).length+' voices<div class="band">'+parts.map(s=>'<i style="flex:'+s.n+';background:'+colors[s.tone]+'"></i>').join('')+'</div>'+parts.map(s=>'<small>'+dot(colors[s.tone])+esc(s.plain)+' · '+s.n+'</small>').join('')+'</summary>'+list.map(c=>row(c,c.date+' · '+c.text)).join('')+'</details>'
     }).join('')||'<p>No passages. Widen the period or clear the term.</p>'
    };$('terms').oninput();break
   }
   case 'land':{
    const p=prompts.find(p=>p.id===arg)||q||prompts[0];
    article.innerHTML=title(bounds().map(year).join(' – '),'Cropland & thought')+button('mapcrop','Color the globe by cropland →','action')+'<select id="landQ" style="max-width:100%" aria-label="Cropland question">'+prompts.map(k=>option(k.id,k.plain)).join('')+'</select><p>'+esc(p.plain)+' · all regions</p><div id="landlist"></div>'+aboutLand+note;
    $('landQ').value=p.id;$('landQ').onchange=e=>open('land:'+e.target.value);
    const [a,b]=bounds(),sample=records.filter(c=>c.year>=a&&c.year<=b&&c.scores[p.id]&&(!strict||c.kind==='Documented writing location'));
    $('landlist').innerHTML=bands.map(([key,name,hue])=>{
     const set=sample.filter(c=>bucket(c)===key);
     if(!set.length)return '';
     const parts=[...p.steps,{id:'unscored',plain:'Unscored',tone:'none'}].map(s=>({...s,n:set.filter(c=>c.scores[p.id]===s.id).length}));
     return '<details><summary>'+dot(hue)+name+' · '+set.length+' passages · '+unique(set.map(c=>c.slug)).length+' voices<div class="band">'+parts.map(s=>'<i style="flex:'+s.n+';background:'+colors[s.tone]+'"></i>').join('')+'</div>'+parts.map(s=>'<small>'+dot(colors[s.tone])+esc(s.plain)+' · '+s.n+'</small>').join('')+'</summary>'+set.map(c=>row(c,c.date+' · '+c.place)+landNote(c)).join('')+'</details>'
    }).join('')||'<p>No passages in this period.</p>';
    break
   }
   case 'guide':article.innerHTML=title('Svapna Project','Reading the atlas')+'<p>Drag to rotate. Slide through time or press play. The year is the center of the selected interval. A pin represents a place associated with a passage, sometimes a traditional location or a setting in the text.</p><p>The bars show archive volume on a logarithmic scale. The glow shows how many passages share a pin. Color shows region until you select a question. Nearby pins may overlap. Select one to inspect the group.</p><p>Featured voices lead the list, followed by voices with more passages. Neither volume nor proximity establishes historical influence. Connections have their own evidence and caveats.</p>'+button('strict',strict?'Include approximate locations':'Use documented writing locations only','action')+'<p>Modern coastlines and shaded relief from Natural Earth. Dates can be approximate. Empty areas reflect gaps in this collection.</p><a href="/how-it-works/">Methodology →</a><a href="/data/">Open data →</a><a href="/world/">Original question globe →</a>';break
  }
 }
 function edgeButton(l){return button('edge:'+l.id,esc(l.from[0]+' '+l.verb+' '+l.to[0])+'<small>'+esc(l.year||'Undated')+' · '+esc(l.topic)+'</small>')}
 $('back').onclick=()=>{history.pop();open(history.at(-1),true)};
 $('close').onclick=()=>panel.close();panel.onclick=e=>{if(e.clientX<panel.getBoundingClientRect().left)panel.close()};
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const a=b.dataset.act,[kind,id,value]=a.split(':');
  if($('menu').matches(':popover-open'))$('menu').hidePopover();
  if(kind==='land'){
   try{await getCrop();open('land:'+($('compareQ')?.value||''))}catch{b.textContent='Could not load estimates. Retry →'}return
  }
  if(kind==='copy'){
   const c=byId.get(id),text='“'+c.text+'” — '+people[c.slug].name+', '+c.work+' ('+c.date+'). '+c.url;
   try{await navigator.clipboard.writeText(text);b.textContent='Copied'}catch{const t=document.createElement('textarea');t.value=text;b.after(t);t.select()}return
  }
  if(kind==='answer'){
   answers[id]=value;
   const saved=save('svapna_answers',JSON.stringify(answers));
   open('questions:'+id,true);
   const n=records.filter(c=>c.scores[id]===value).length;
   article.querySelector('h2').insertAdjacentHTML('afterend','<p>'+n+' passages share this answer across all periods.'+(saved?'':' Saved for this session only.')+'</p>');return
  }
  if(kind==='network'){
   network=id;edge=null;topic.value=region.value=keyword='';strict=match=layer=false;span.value='all';
   map.focus(byPerson.get(id)[0]);panel.close();update();return
  }
  if(kind==='trace'){
   network=null;topic.value=region.value=keyword='';strict=false;
   edge=edges.find(l=>l.id===id);layer=match=false;if(edge.year){time.value=edge.year;if(span.value==='all')span.value='100'}const pair=[edge.a,edge.b].map(s=>byPerson.get(s)[0]);const [lng,lat]=d3.geoInterpolate(...pair.map(c=>[c.lng,c.lat]))(.5);
   map.focus({lng,lat});panel.close();update();return
  }
  switch(kind){
   case 'focus':{match=false;const c=byId.get(id);region.value=topic.value=keyword='';strict=false;time.value=c.year;span.value='100';map.focus(c);break}
   case 'filter':match=false;keyword=$('query').value.trim();region.value=topic.value='';strict=false;span.value='all';break;
   case 'strict':strict=!strict;break;
   case 'agree':case 'show':topic.value=id;match=kind==='agree';layer=false;break;
   case 'unmatch':match=false;break;
   case 'off':layer=false;break;
   case 'mapcrop':layer=true;topic.value=$('landQ').value;match=false;region.value=keyword='';break;
   case 'exit':break;
   case 'clear':keyword='';strict=false;break;
   case 'next':if(base.length){const c=base.reduce((a,b)=>Math.abs(a.year-time.value)<Math.abs(b.year-time.value)?a:b);time.value=c.year;map.focus(c)}else{match=false;keyword=topic.value=region.value='';strict=false;span.value='all'}break;
   default:open(a);return
  }
  panel.close();change();if(['filter','agree','mapcrop'].includes(kind)&&rows.length)map.focus(rows[0]);
 });
 document.addEventListener('keydown',e=>{if(e.key==='/'&&!panel.open){e.preventDefault();open('search')}});
 window.addEventListener('resize',timeline);
 const initial=byId.get(params.get('pin'));
 if(initial){time.value=initial.year;map.focus(initial)}
 if(params.has('q')&&!params.has('year'))span.value='all';
 update();if(initial)open('read:'+initial.id)
}
