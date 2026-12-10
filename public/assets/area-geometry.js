'use strict';
function normalizeCity(value){return String(value||'').replace(/\s*\(.*$/,'').trim().toLowerCase();}
const CITY_SQL="lower(trim(regexp_replace(l.city, '\\s*\\(.*$', '')))";
function parseCities(value){
 const items=value?String(value).split(',').map(v=>v.trim()).filter(Boolean):[];
 if(items.length>25||items.some(v=>v.length>100))throw Error('Choose up to 25 cities.');
 return [...new Set(items.map(normalizeCity).filter(Boolean))];
}
function point(p){return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=-180&&p[0]<=180&&p[1]>=-85&&p[1]<=85;}
function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function on(a,b,p){return Math.abs(cross(a,b,p))<1e-10&&p[0]>=Math.min(a[0],b[0])-1e-10&&p[0]<=Math.max(a[0],b[0])+1e-10&&p[1]>=Math.min(a[1],b[1])-1e-10&&p[1]<=Math.max(a[1],b[1])+1e-10;}
function intersects(a,b,c,d){const x=cross(a,b,c),y=cross(a,b,d),z=cross(c,d,a),w=cross(c,d,b);return (x*y<0&&z*w<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);}
function parseArea(raw){
 if(!raw)return null;
 if(typeof raw!=='string'||raw.length>6000)throw Error('Invalid search area.');
 let a;try{a=JSON.parse(raw)}catch{throw Error('Invalid search area.');}
 if(a?.type==='circle'){
  if(!point(a.center)||!Number.isFinite(a.radius)||a.radius<25||a.radius>200000)throw Error('Circle radius must be between 25 metres and 200 kilometres.');
  return {type:'circle',center:a.center,radius:a.radius};
 }
 if(a?.type!=='polygon'||!Array.isArray(a.points)||a.points.length<3||a.points.length>60||!a.points.every(point))throw Error('Draw a boundary with 3–60 points.');
 const pts=a.points.map(p=>[...p]);if(pts.length>3&&pts[0][0]===pts.at(-1)[0]&&pts[0][1]===pts.at(-1)[1])pts.pop();
 if(new Set(pts.map(p=>p.join(','))).size!==pts.length)throw Error('Boundary points must be distinct.');
 let area=0;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];if(Math.abs(p[0]-q[0])>180)throw Error('Boundaries cannot cross the date line.');area+=p[0]*q[1]-q[0]*p[1];}
 if(Math.abs(area)<1e-9)throw Error('Draw a boundary with a visible area.');
 for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
  if(j===i+1||(i===0&&j===pts.length-1))continue;
  if(intersects(pts[i],pts[(i+1)%pts.length],pts[j],pts[(j+1)%pts.length]))throw Error('Boundary lines must not cross.');
 }
 return {type:'polygon',points:pts};
}
function areaClause(area,P){
 if(!area)return null;
 if(area.type==='circle')return `l.geom is not null AND ST_DWithin(l.geom::geography,ST_SetSRID(ST_MakePoint(${P(area.center[0])},${P(area.center[1])}),4326)::geography,${P(area.radius)})`;
 const ring=[...area.points,area.points[0]];
 return `l.geom is not null AND ST_Covers(ST_SetSRID(ST_GeomFromGeoJSON(${P(JSON.stringify({type:'Polygon',coordinates:[ring]}))}),4326),l.geom)`;
}
window.SearchAreaGeometry={normalizeCity,parseCities,parseArea,areaClause,CITY_SQL};
