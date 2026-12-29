'use strict';
(() => {
 const container=document.getElementById('geo-map'), status=document.getElementById('geo-status'), old=document.getElementById('map');
 if(!window.L){status.textContent='Interactive library unavailable; offline coordinate plot retained.';return;}
 const q=id=>document.getElementById(id), m=L.map(container,{scrollWheelZoom:false,minZoom:10,maxZoom:19,maxBounds:[[-7.3,110.05],[-6.75,110.8]],maxBoundsViscosity:0.8});
 const extent=L.latLngBounds(allPoints.map(p=>[p.lat,p.lon])); const fit=()=>m.fitBounds(extent,{padding:[26,26],animate:false});
 const pointLayer=L.layerGroup().addTo(m), lineLayer=L.layerGroup().addTo(m);
 L.control.scale({imperial:false,position:'bottomleft'}).addTo(m);
 m.attributionControl.setPrefix('Leaflet');m.attributionControl.addAttribution('Research-derived geometry · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>');
 let tiles=null, tileErrors=0, tileLoaded=0;
 q('geo-base').addEventListener('change',()=>{
  if(tiles){m.removeLayer(tiles);tiles=null;}
  tileErrors=0;tileLoaded=0;
  if(q('geo-base').value==='osm'){
   status.textContent='Loading OSM Standard contextual map…';
   tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{opacity:.48,maxZoom:19,keepBuffer:1,updateWhenIdle:true,attribution:'<a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">Report a map issue</a>'});
   tiles.on('tileload',()=>{tileLoaded++;status.textContent='OSM Standard context (48% opacity) · research geometry remains separate.'});
   tiles.on('tileerror',()=>{tileErrors++;if(tileLoaded===0&&tileErrors>=3&&tiles){m.removeLayer(tiles);tiles=null;q('geo-base').value='blank';status.textContent='OSM tiles unavailable; offline geographic layers retained.';}});
   tiles.addTo(m);
  } else status.textContent='Offline research geometry · zoom / pan / fit · OSM context optional.';
 });
 const safeText=(s)=>document.createTextNode(s);
 function refresh(){
  pointLayer.clearLayers();lineLayer.clearLayers();
  const mode=q('geo-mode').value, cat=q('category').value, base=mode==='baseline';
  q('geo-baseline-legend').hidden=!base;q('geo-scenario-legend').hidden=base;
  const stats=new Map(window.JCEF_SCENARIOS.destinations.filter(r=>r.hazard===mode&&r.variant==='main_high50').map(r=>[String(r.destination_id),r]));
  const geo=D.geometry[chosenGateway+'|'+chosenDestination];
  if(base&&geo)L.geoJSON(geo,{style:{color:'#1e527b',weight:4,opacity:.95}}).addTo(lineLayer);
  for(const pt of allPoints){
   const gate=pt.type==='Gateway',selected=gate?pt.id===chosenGateway:pt.id===chosenDestination;
   if(!gate&&cat!=='all'&&pt.category!==cat&&!selected)continue;
   let color=gate?'#d28b34':'#288075',label=pt.name;
   if(!base&&!gate){const x=stats.get(String(pt.id));if(x){color=x.reachable_gateways===0?'#bf3844':x.reachable_gateways===x.baseline_gateways?'#288075':'#ce951f';label+=' · '+x.reachable_gateways+'/'+x.baseline_gateways+' modeled gateways reachable';}}
   const icon=L.divIcon({className:'geo-marker'+(gate?' geo-gate':'')+(selected?' geo-selected':''),html:'<span style="--marker-color:'+color+'"></span>',iconSize:[selected?22:16,selected?22:16]});
   const marker=L.marker([pt.lat,pt.lon],{icon,title:label,alt:label,keyboard:true,zIndexOffset:gate?500:selected?400:0}).addTo(pointLayer);
   marker.bindTooltip(()=>{let node=document.createElement('span');node.append(safeText(label));return node},{direction:'top',sticky:true});
   marker.on('click',()=>{if(gate)selectGateway(pt.id);else selectDestination(pt.id);});
  }
  q('map-title').textContent=base?gateways.get(chosenGateway).name+' → '+destinations.get(chosenDestination).name:mode+' · modeled destination access';
  q('map-subtitle').textContent=base?'Baseline route · original points and snapped route': 'High ≥50% conditional scenario · destination aggregates, not route geometry';
 }
 q('geo-fit').addEventListener('click',fit);q('geo-route').addEventListener('click',()=>{if(q('geo-mode').value!=='baseline')q('geo-mode').value='baseline';refresh();const bounds=L.latLngBounds([[gateways.get(chosenGateway).lat,gateways.get(chosenGateway).lon],[destinations.get(chosenDestination).lat,destinations.get(chosenDestination).lon]]);lineLayer.eachLayer(l=>bounds.extend(l.getBounds()));m.fitBounds(bounds,{padding:[40,40],maxZoom:16,animate:false});});
 q('geo-mode').addEventListener('change',refresh);window.addEventListener('jcef-map-update',refresh);
 q('reset').addEventListener('click',()=>{q('geo-mode').value='baseline';refresh();fit();});
 old.setAttribute('hidden','');container.style.display='block';fit();refresh();
 status.textContent='Offline research geometry · zoom / pan / fit · OSM context optional.';
 new ResizeObserver(()=>m.invalidateSize({pan:false})).observe(container);
 window.jcefGeoMap=m;
 // Only request contextual tiles while the public map enters a viewer's viewport.
 if(location.protocol==='https:') {const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();q('geo-base').value='osm';q('geo-base').dispatchEvent(new Event('change'));}},{threshold:.12});observer.observe(container);}

})();
