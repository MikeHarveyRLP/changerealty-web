(() => {
 'use strict';
 const G=window.SearchAreaGeometry;
 let area=null,shape=null,map=null,onChange=()=>{},drawing=null,points=[],draftLine=null,startMarker=null,editTimer;
 let cities=[],cityDraft=[],cityOptions=[],fitPending=false;
 const el=id=>document.getElementById(id),round=n=>Math.round(n*1e6)/1e6;
 const coordinate=p=>[round(p.lng()),round(p.lat())];
 const toMap=p=>({lng:p[0],lat:p[1]});
 const message=text=>{el('areaHint').textContent=text};
 function controls(){el('finishArea').disabled=drawing!=='polygon'||points.length<3;el('undoArea').disabled=!drawing||!points.length;el('cancelArea').hidden=!drawing;el('finishArea').hidden=drawing!=='polygon';el('undoArea').hidden=drawing!=='polygon';el('clearArea').disabled=!area&&!drawing;for(const type of ['polygon','circle'])el('draw'+type).setAttribute('aria-pressed',String(drawing===type));}
 function disposeDraft(){draftLine?.setMap(null);draftLine=null;startMarker&&(startMarker.map=null);startMarker=null;}
 function stopDrawing(){drawing=null;points=[];disposeDraft();map?.setOptions({draggableCursor:null,disableDoubleClickZoom:false,clickableIcons:true});controls();}
 function drawSaved(){
  shape?.setMap(null);shape=null;if(!area||!map)return;
  const style={map,editable:true,draggable:true,strokeColor:'#b60025',strokeWeight:2,fillColor:'#b60025',fillOpacity:.13};
  if(area.type==='polygon'){
   shape=new google.maps.Polygon({...style,paths:area.points.map(toMap)});
   const path=shape.getPath();for(const event of ['set_at','insert_at','remove_at'])path.addListener(event,queueEdit);
  }else{shape=new google.maps.Circle({...style,center:toMap(area.center),radius:area.radius});shape.addListener('center_changed',queueEdit);shape.addListener('radius_changed',queueEdit);}
  shape.addListener('dragend',queueEdit);controls();
 }
 function queueEdit(){clearTimeout(editTimer);editTimer=setTimeout(()=>{if(drawing||!shape)return;const next=area.type==='polygon'?{type:'polygon',points:shape.getPath().getArray().map(coordinate)}:{type:'circle',center:coordinate(shape.getCenter()),radius:Math.round(shape.getRadius())};try{area=G.parseArea(JSON.stringify(next));message('Area applied. Drag its corners or handles to adjust it.');onChange();}catch(error){message(error.message+' Adjust the shape or clear the area.');}},350);}
 function commit(next){try{area=G.parseArea(JSON.stringify(next));}catch(error){message(error.message);return false;}stopDrawing();drawSaved();message('Area applied. Drag its corners or handles to adjust it.');onChange();return true;}
 function updateDraft(){
  disposeDraft();if(!points.length){controls();return;}
  draftLine=new google.maps.Polyline({map,path:points.map(toMap),strokeColor:'#b60025',strokeWeight:3,clickable:false});
  const button=document.createElement('button');button.type='button';button.className='area-start-point';button.textContent='1';button.title='Click to close your boundary';button.setAttribute('aria-label','Close boundary at first point');button.addEventListener('click',()=>{if(points.length>=3)finish();else message('Add at least three points before closing the boundary.')});
  startMarker=new google.maps.marker.AdvancedMarkerElement({map,position:toMap(points[0]),content:button,title:'Close boundary'});controls();
 }
 function finish(){if(drawing==='polygon'&&points.length>=3)commit({type:'polygon',points});}
 function distance(a,b){const rad=n=>n*Math.PI/180;const dlat=rad(b[1]-a[1]),dlng=rad(b[0]-a[0]);return 6371008.8*2*Math.asin(Math.min(1,Math.sqrt(Math.sin(dlat/2)**2+Math.cos(rad(a[1]))*Math.cos(rad(b[1]))*Math.sin(dlng/2)**2)));}
 function start(type){clearTimeout(editTimer);stopDrawing();drawing=type;shape?.setMap(null);map.setOptions({draggableCursor:'crosshair',disableDoubleClickZoom:true,clickableIcons:false});window.clearMarkers?.(); // Inline map also supplies its drawing callback.
  window.MapSearchTools.onDrawing?.();message(type==='polygon'?'Click points around your area, then click point 1 or Finish area.':'Click the circle centre, then click its outer edge.');controls();}
 function clearArea(reload=true){clearTimeout(editTimer);stopDrawing();shape?.setMap(null);shape=null;area=null;message('Draw an area to search a custom boundary or circle.');controls();if(reload)onChange();}
 function setupCities(apiBase){
  const params=new URLSearchParams(location.search);try{cities=G.parseCities(params.get('city'))}catch{cities=[];el('cityOptionsStatus').textContent='Too many cities in this link. Please choose up to 25.'}el('cityFilter').value=cities.join(',');refreshCitySummary();
  el('citySummary').addEventListener('click',()=>{el('advancedFiltersBtn').click();el('citySearch').focus()});
  el('advancedFiltersBtn').addEventListener('click',()=>{cityDraft=[...cities];el('citySearch').value='';renderCities()});
  el('citySearch').addEventListener('input',renderCities);el('clearCities').addEventListener('click',()=>{cityDraft=[];renderCities()});
  el('clearAdvancedBtn').addEventListener('click',()=>{cityDraft=[];renderCities()});
  el('advancedForm').addEventListener('submit',()=>{cities=[...cityDraft];el('cityFilter').value=cities.join(',');fitPending=cities.length>0&&!area;refreshCitySummary()});
  fetch(apiBase+'/api/listing-cities',{signal:AbortSignal.timeout(30000)}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(list=>{if(!Array.isArray(list))throw Error();cityOptions=[...new Set(list.filter(v=>typeof v==='string'&&v.length<=100))];refreshCitySummary();renderCities()}).catch(()=>{el('cityOptionsStatus').textContent='City options could not load. Reopen this page to try again. Existing selected cities are retained.';renderCities()});
 }
 function refreshCitySummary(){el('citySummary').textContent=cities.length?cities.length+' selected':'Choose cities';el('selectedCities').textContent=cities.length?cities.map(key=>cityOptions.find(name=>G.normalizeCity(name)===key)||key).join(', '):'All cities';}
 function renderCities(){
  const filter=el('citySearch').value.trim().toLowerCase(),list=el('cityOptions');list.replaceChildren();
  const names=[...new Map([...cities,...cityOptions].map(name=>[G.normalizeCity(name),name])).values()].filter(name=>name.toLowerCase().includes(filter)).sort((a,b)=>a.localeCompare(b));
  for(const name of names){const key=G.normalizeCity(name),label=document.createElement('label'),box=document.createElement('input');box.type='checkbox';box.value=key;box.checked=cityDraft.includes(key);box.addEventListener('change',()=>{if(box.checked&&cityDraft.length>=25){box.checked=false;el('cityOptionsStatus').textContent='Choose up to 25 cities.';return;}cityDraft=box.checked?[...new Set([...cityDraft,key])]:cityDraft.filter(x=>x!==key);el('citySelectionCount').textContent=cityDraft.length+' selected';});label.append(box,document.createTextNode(name));list.append(label);}
  if(!names.length){const p=document.createElement('p');p.textContent='No matching cities.';list.append(p);}el('citySelectionCount').textContent=cityDraft.length+' selected';
 }
 window.MapSearchTools={
  setup:setupCities,
  init(nextMap,change){map=nextMap;onChange=change;
   try{area=G.parseArea(new URLSearchParams(location.search).get('area'))}catch(error){message(error.message)}
   for(const type of ['polygon','circle'])el('draw'+type).addEventListener('click',()=>start(type));
   el('finishArea').addEventListener('click',finish);el('undoArea').addEventListener('click',()=>{points.pop();updateDraft()});
   el('cancelArea').addEventListener('click',()=>{stopDrawing();drawSaved();message(area?'Previous area restored.':'Drawing cancelled.');onChange()});el('clearArea').addEventListener('click',()=>clearArea());
   document.addEventListener('keydown',event=>{if(event.key==='Escape'&&drawing){stopDrawing();drawSaved();message('Drawing cancelled.');onChange()}});
   map.addListener('click',event=>{if(!drawing||!event.latLng)return;const p=coordinate(event.latLng);if(drawing==='polygon'){if(points.length>=60){message('Maximum 60 points. Finish your area or undo a point.');return;}points.push(p);updateDraft()}else if(!points.length){points=[p];message('Now click the outer edge of your circle.')}else commit({type:'circle',center:points[0],radius:Math.round(distance(points[0],p))});});
   drawSaved();if(area){message('Saved area applied. Drag its corners or handles to adjust it.');this.fitArea()}else controls();fitPending=cities.length>0&&!area;
  },
  query(params){if(area)params.set('area',JSON.stringify(area));if(area||cities.length)for(const key of ['west','south','east','north'])params.delete(key);return params;},
  serialize(params){if(area)params.set('area',JSON.stringify(area));return params;},
  reset(){cities=[];cityDraft=[];el('cityFilter').value='';refreshCitySummary();clearArea(false);fitPending=false;},
  count(){return cities.length+(area?1:0);},
  isDrawing(){return Boolean(drawing);},
  hasFixedArea(){return Boolean(area)||cities.length>0;},
  fitArea(){if(!area||!map)return;if(area.type==='circle'){map.fitBounds(shape.getBounds());return;}const bounds=new google.maps.LatLngBounds();area.points.forEach(p=>bounds.extend(toMap(p)));map.fitBounds(bounds);},
  afterResults(rows,total){if(fitPending&&rows.length&&map){fitPending=false;const bounds=new google.maps.LatLngBounds();rows.forEach(row=>{const lat=Number(row.lat),lng=Number(row.lng);if(Number.isFinite(lat)&&Number.isFinite(lng))bounds.extend({lat,lng})});if(!bounds.isEmpty())map.fitBounds(bounds);}if(total>rows.length)el('resultsSummary').textContent='Showing '+rows.length+' of '+total.toLocaleString()+' matching listings. Narrow your filters to see fewer.';},
  cityMatches(name){return !cities.length||cities.includes(G.normalizeCity(name));}
 };
})();
