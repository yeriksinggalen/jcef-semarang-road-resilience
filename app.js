'use strict';
const D=window.JCEF_DATA, $=s=>document.querySelector(s), S='http://www.w3.org/2000/svg';
const destinations=new Map(D.destinations.map(x=>[x.id,x])), gateways=new Map(D.gateways.map(x=>[x.id,x])), pair=new Map(D.routes.map(r=>[r.gateway+'|'+r.destination,r]));
const allPoints=[...D.destinations.map(x=>({...x,type:'Destination'})),...D.gateways.map(x=>({...x,type:'Gateway'}))];
const fmt=(x,n=1)=>Number(x).toFixed(n); let chosenGateway='G01',chosenDestination=D.destinations[0].id;
function el(tag,text,attrs={}){const x=document.createElement(tag);if(text!==null)x.textContent=text;for(const[k,v]of Object.entries(attrs))x.setAttribute(k,v);return x}
function svgEl(tag,attrs={},text=null){const x=document.createElementNS(S,tag);for(const[k,v]of Object.entries(attrs))x.setAttribute(k,v);if(text!==null)x.textContent=text;return x}
function option(select,value,text){select.append(el('option',text,{value}))}
D.gateways.forEach(x=>option($('#gateway'),x.id,x.name));D.destinations.forEach(x=>option($('#destination'),x.id,x.name+' · '+x.id));
const routeCoords=Object.values(D.geometry).flatMap(g=>g.type==='LineString'?g.coordinates:g.coordinates.flat());
const lonMin=Math.min(...allPoints.map(x=>x.lon),...routeCoords.map(x=>x[0])),lonMax=Math.max(...allPoints.map(x=>x.lon),...routeCoords.map(x=>x[0])),latMin=Math.min(...allPoints.map(x=>x.lat),...routeCoords.map(x=>x[1])),latMax=Math.max(...allPoints.map(x=>x.lat),...routeCoords.map(x=>x[1]));
function mapPlot(svg,compact=false){
 svg.replaceChildren();const W=compact?640:800,H=compact?420:570, p=compact?44:55;
 const lon0=lonMin-.018,lon1=lonMax+.018,lat0=latMin-.016,lat1=latMax+.016;
 const f=Math.cos((lat0+lat1)/2*Math.PI/180),scale=Math.min((W-2*p)/((lon1-lon0)*f),(H-2*p)/(lat1-lat0));
 const x0=(W-(lon1-lon0)*f*scale)/2,y0=(H-(lat1-lat0)*scale)/2;
 const XY=(lo,la)=>[x0+(lo-lon0)*f*scale,y0+(lat1-la)*scale];
 svg.append(svgEl('rect',{x:0,y:0,width:W,height:H,fill:'#edf4ef'}));
 for(let lo=Math.ceil(lon0/.05)*.05;lo<lon1;lo+=.05){
  const [x]=XY(lo,lat0);svg.append(svgEl('line',{x1:x,x2:x,y1:y0,y2:H-y0,stroke:'#d2e1d8','stroke-width':'1'})); if(!compact)svg.append(svgEl('text',{x,y:H-y0+19,'text-anchor':'middle','font-size':12,fill:'#637d77'},lo.toFixed(2)+'°E'));
 }
 for(let la=Math.ceil(lat0/.05)*.05;la<lat1;la+=.05){
  const [,y]=XY(lon0,la);svg.append(svgEl('line',{x1:x0,x2:W-x0,y1:y,y2:y,stroke:'#d2e1d8','stroke-width':'1'}));if(!compact)svg.append(svgEl('text',{x:x0-7,y:y+4,'text-anchor':'end','font-size':12,fill:'#637d77'},(-la).toFixed(2)+'°S'));
 }
 if(!compact){
  const geom=D.geometry[chosenGateway+'|'+chosenDestination];
  if(geom){const lines=geom.type==='LineString'?[geom.coordinates]:geom.coordinates;for(const line of lines){const path=line.map((c,i)=>{const[x,y]=XY(c[0],c[1]);return (i?'L':'M')+x.toFixed(2)+','+y.toFixed(2)}).join(' ');svg.append(svgEl('path',{d:path,fill:'none',stroke:'#20587c','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'}));}}
 }
 const category=$('#category').value;for(const pt of allPoints){
  if(!compact&&pt.type==='Destination'&&category!=='all'&&pt.category!==category&&pt.id!==chosenDestination)continue;
  const [x,y]=XY(pt.lon,pt.lat);const isGate=pt.type==='Gateway';const selected=!compact&&(isGate?pt.id===chosenGateway:pt.id===chosenDestination);
  let mark;
  if(isGate){const r=selected?7:5;mark=svgEl('rect',{x:x-r,y:y-r,width:r*2,height:r*2,rx:1,fill:'#d28b34',stroke:selected?'#7b4212':'#6f532a','stroke-width':selected?3:1.5});}
  else{mark=svgEl('circle',{cx:x,cy:y,r:selected?7:compact?3.8:4.8,fill:selected?'#fff':'#288075',stroke:selected?'#c36913':'#fff','stroke-width':selected?3:1.4});}
  mark.append(svgEl('title',{},pt.name));if(!compact){mark.setAttribute('class','point');mark.setAttribute('tabindex','0');mark.setAttribute('role','button');mark.setAttribute('aria-label','Select '+pt.name);const choose=()=>isGate?selectGateway(pt.id):selectDestination(pt.id);mark.addEventListener('click',choose);mark.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();choose()}})}svg.append(mark);
 }
 svg.append(svgEl('text',{x:W-26,y:26,'text-anchor':'middle',fill:'#2b625b','font-size':14,'font-weight':'bold'},'N'));svg.append(svgEl('path',{d:'M'+(W-26)+',34 l-6,16 h12 Z',fill:'#2b625b'}));
 svg.append(svgEl('text',{x:p,y:compact?H-14:H-10,fill:'#506e66','font-size':compact?13:12},compact?'53 screened destinations · 4 gateways':'Coordinate plot · research geometry only'));
}
function selectGateway(id){chosenGateway=id;$('#gateway').value=id;updateSelection()}
function selectDestination(id){chosenDestination=id;$('#destination').value=id;updateSelection()}
function updateSelection(){
 const site=destinations.get(chosenDestination),gw=gateways.get(chosenGateway),r=pair.get(chosenGateway+'|'+chosenDestination);
 $('#site-name').textContent=site.name;$('#site-coords').textContent=fmt(site.lat,6)+', '+fmt(site.lon,6);$('#site-snap').textContent='Original coordinate · snap '+fmt(site.snapM,1)+' m · '+site.sourceId;
 $('#source-link').href=site.sourceUrl;$('#satellite').href='https://www.google.com/maps/@'+site.lat+','+site.lon+',17z/data=!3m1!1e3';
 $('#map-title').textContent=gw.name+' → '+site.name;$('#route-detail').replaceChildren();
 function metric(v,t){const box=el('div',null);box.append(el('strong',v),el('span',t));$('#route-detail').append(box)}
 if(r){metric(fmt(r.timeS/60)+' min','Nominal time');metric(fmt(r.distanceM/1000,2)+' km','Route length');metric('Reachable','Turn-aware baseline');metric(r.strictTimeS===null?'Unreachable':'Reachable','Strict access');$('#route-note').textContent='Gateway point: '+fmt(gw.lat,6)+', '+fmt(gw.lon,6)+'. Modeled time is not actual traffic.';}
 else{metric('Excluded','Gateway self-pair');$('#route-note').textContent='This pair is the gateway’s own reference destination and was excluded by design.'}
 mapPlot($('#map'));window.dispatchEvent(new Event('jcef-map-update'))
}
function td(row,content){const c=el('td',null);if(content instanceof Node)c.append(content);else c.textContent=content;row.append(c)}
function rowButton(text,fn){const b=el('button',text,{type:'button',class:'row-btn'});b.addEventListener('click',fn);return b}
function external(text,url){return el('a',text,{href:url,target:'_blank',rel:'noopener'})}
function places(){const q=$('#location-search').value.toLowerCase().trim(),c=$('#category').value;const rows=allPoints.filter(p=>(p.type==='Gateway'||c==='all'||p.category===c)&&[p.type,p.name,p.id,p.category,p.source,p.lat,p.lon].some(v=>String(v).toLowerCase().includes(q)));$('#places').replaceChildren();for(const p of rows){const row=el('tr',null);td(row,p.type);td(row,rowButton(p.name+' · '+p.id,()=>{p.type==='Gateway'?selectGateway(p.id):selectDestination(p.id);$('#explorer').scrollIntoView()}));td(row,fmt(p.lat,6));td(row,fmt(p.lon,6));td(row,fmt(p.snapM));td(row,external(p.source,p.sourceUrl));$('#places').append(row)}$('#location-count').textContent=rows.length+' of '+allPoints.length+' locations'}
function routeTable(){const q=$('#route-search').value.toLowerCase().trim(),strict=$('#strict-filter').checked;const rows=D.routes.filter(r=>(!strict||r.strictTimeS===null)&&[r.gateway,r.destination,gateways.get(r.gateway).name,destinations.get(r.destination).name].some(v=>String(v).toLowerCase().includes(q)));$('#routes').replaceChildren();for(const r of rows){let row=el('tr',null);td(row,gateways.get(r.gateway).name);td(row,rowButton(destinations.get(r.destination).name,()=>{chosenGateway=r.gateway;$('#gateway').value=r.gateway;selectDestination(r.destination);$('#explorer').scrollIntoView()}));td(row,fmt(r.timeS/60));td(row,fmt(r.distanceM/1000,2));td(row,r.strictTimeS===null?'Unreachable':'Reachable');$('#routes').append(row)}$('#routes-count').textContent=rows.length+' of '+D.routes.length+' modeled pairs'}
function literature(){const q=$('#ref-search').value.toLowerCase().trim(),rows=D.references.filter(r=>[r.title,r.year,r.doi,r.journal].some(v=>String(v).toLowerCase().includes(q)));$('#references').replaceChildren();for(const r of rows){const row=el('tr',null);td(row,r.year);td(row,r.title);td(row,r.fullTextObtained?'Full text obtained':'Metadata / abstract only');td(row,external(r.doi,'https://doi.org/'+r.doi));$('#references').append(row)}$('#ref-count').textContent=rows.length+' of '+D.references.length+' references'}
$('#gateway').addEventListener('change',e=>selectGateway(e.target.value));$('#destination').addEventListener('change',e=>selectDestination(e.target.value));$('#category').addEventListener('change',()=>{places();mapPlot($('#map'));window.dispatchEvent(new Event('jcef-map-update'))});$('#location-search').addEventListener('input',places);$('#route-search').addEventListener('input',routeTable);$('#strict-filter').addEventListener('change',routeTable);$('#ref-search').addEventListener('input',literature);
$('#reset').addEventListener('click',()=>{chosenGateway='G01';chosenDestination=D.destinations[0].id;$('#gateway').value=chosenGateway;$('#destination').value=chosenDestination;$('#category').value='all';$('#location-search').value='';$('#route-search').value='';$('#strict-filter').checked=false;places();routeTable();updateSelection()});
$('#median-time').textContent=fmt(D.summary.medianTimeMin)+' min';$('#median-distance').textContent=fmt(D.summary.medianDistanceKm,2)+' km';$('#time-range').textContent='Median across 211 pairs. Range '+D.summary.timeRangeMin.map(x=>fmt(x)).join('–')+' min.';$('#distance-range').textContent='Median across 211 pairs. Range '+D.summary.distanceRangeKm.map(x=>fmt(x,2)).join('–')+' km.';
if ($('#hero-map')) mapPlot($('#hero-map'),true);updateSelection();places();routeTable();literature();

// Hooks dispatch after the existing research tables update; preserve SVG fallback.
