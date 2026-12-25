// Authored fixed-geography candidate, separate from the unchanged actual movement economy.
// Logical ward edges may share the original physical Crown span. Future crossings are reservations, not traversable.
import {wardAdjacency} from './mobility.mjs';
const CENTERS=[[-98,43],[96,45],[96,112],[-10,48],[82,-50],[-100,113],[-14,122],[-80,-48]];
const SCHEMA=2;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const id=(i,k)=>'ward:'+i+':'+k;
const xy=(x,y)=>({x,y});
const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pathLength=p=>p.slice(1).reduce((n,q,i)=>n+len(p[i],q),0);
const edgeId=(a,b)=>[a,b].sort(cmp).join('|');
export const WATERFRONT={
 coastlineX:145,coastline:[xy(148,-91),xy(143,-64),xy(145,-30),xy(145,0),xy(142,25),xy(147,55),xy(143,92),xy(149,151)],landBounds:[-153,-91,149,151],
 riverBanks:[[-153,-3,5],[-118,2,5],[-80,0,7],[-30,-4,3.5],[22,3,4],[70,-3,4.5],[110,0,7],[145,0,8]],
 crossingSites:[
 {kind:'crown',x:-80,span:[xy(-80,9),xy(-80,-9)],physical:'existing-government-crossing',traversable:true},
 {kind:'central',x:0,span:[xy(0,9),xy(0,-9)],physical:'reserved-site',traversable:false},
 {kind:'harbour',x:110,span:[xy(110,9),xy(110,-9)],physical:'reserved-site',traversable:false}
 ]
};
const simplify=p=>p.filter((v,i)=>!i||len(v,p[i-1])>.00001).map(v=>xy(v.x,v.y));
const side=i=>CENTERS[i][1]>0?1:-1;
const northUpper=i=>[2,5,6].includes(i);
const gateArm=(i,n)=>n===wardAdjacency[i][0]?-1:1;
// Measured architectural envelope widths, including overhangs. Permanent site template
// is part of the authored projection; not changed by enterprise occupancy.
const architecture=[
 ['commercial_corner','exchange_parapet','commercial_row','chamfer_corner','grocery_small','commercial_row','commercial_corner','grocery_large'],
 ['commercial_corner','warehouse','warehouse','commercial_row','chamfer_corner','sawtooth_works','commercial_row','warehouse'],
 ['commercial_row','commercial_corner','grocery_small','commercial_row','chamfer_corner','commercial_row','grocery_large','commercial_corner'],
 ['exchange_parapet','bakery_brick','grocery_small','commercial_row','chamfer_corner','commercial_row','grocery_large','commercial_corner'],
 ['commercial_corner','warehouse','commercial_row','exchange_parapet','warehouse','sawtooth_works','grocery_small','warehouse'],
 ['commercial_corner','civic_clockhall','commercial_row','chamfer_corner','exchange_parapet','commercial_row','grocery_large','commercial_corner'],
 ['sawtooth_works','warehouse','grocery_small','commercial_row','commercial_corner','grocery_large','commercial_row','warehouse'],
 ['commercial_corner','commercial_row','warehouse','chamfer_corner','exchange_parapet','commercial_row','grocery_large','commercial_corner']
];
const widths={commercial_corner:11.2,exchange_parapet:9.0,commercial_row:6.6,chamfer_corner:6.9,grocery_small:6.8,grocery_large:9.2,warehouse:14.3,sawtooth_works:15.2,bakery_brick:7.0,civic_clockhall:13.6};
function streetSlots(i){
 const q=architecture[i],f=q.slice(0,4).map((t,j)=>Math.max(widths[t],widths[q[j+4]])),gap=[.65+((i%3)*.4),1.1+((i%2)*.4)];
 const L=-(4.7+f[1]/2),R=4.7+f[2]/2;
 return [L-f[1]/2-f[0]/2-gap[0],L,R,R+f[2]/2+f[3]/2+gap[1]];
}
// Explicit arterial corridors: two northern bankside roads and three parallel north-south approaches,
// one southern bank road. These path polylines are artist-authored, not independent simulation routes.
function toBank(i,gate){
 const sx=side(i),y=sx>0?17:-17;
 if(sx<0||!northUpper(i))return simplify([gate,xy(gate.x,y)]);
 // upper wards leave through the open inter-row promenade, then one of the dry approach corridors
 const lane=i===5?-55:i===6?42:140;
 return simplify([gate,xy(gate.x,80),xy(lane,80),xy(lane,17)]);
}
function districtLink(i,j,a,b){
 const sa=side(i),sb=side(j);
 // Upper row consecutive wards can connect on shared inter-row corridor instead of descending to river.
 if(sa===sb&&sa>0&&northUpper(i)&&northUpper(j))return {polyline:simplify([a,xy(a.x,80),xy(b.x,80),b]),crossing:null};
 const A=toBank(i,a),B=toBank(j,b);
 if(sa===sb)return {polyline:simplify([...A,...B.reverse()]),crossing:null};
 // ONE exact physical crown span for all cross-bank logical links; no distinct duplicated bridge geometry.
 const crown=WATERFRONT.crossingSites[0],bridge=sa>0?crown.span:[...crown.span].reverse();
 return {polyline:simplify([...A,xy(-80,sa*17),...bridge,xy(-80,sb*17),...B.reverse()]),crossing:'crown'};
}
function addEdge(edges,nodes,a,b,kind,polyline=null,crossing=null){
 const k=edgeId(a,b);if(edges[k])throw Error('Duplicate spatial edge '+k);
 const A=nodes[a],B=nodes[b];if(!A||!B)throw Error('Missing spatial nodes');
 const pts=simplify(polyline??[A,B]);const length=pathLength(pts);
 if(length<=0)throw Error('Degenerate edge');
 edges[k]={id:k,from:a,to:b,kind,polyline:pts,length,crossing};
}
export function initSpatialLayout(s){
 if(s.spatialLayout?.schema===SCHEMA)return s.spatialLayout;
 if(s.spatialLayout&&s.spatialLayout.schema!==1)throw Error('Unsupported spatial schema');
 if(!s.propertySites||s.wards.length!==CENTERS.length||s.propertySites.sites.length!==64)throw Error('Requires prior finite property candidate');
 const nodes={},edges={},plots={},wards=[];
 const addNode=(i,k,x,y,kind)=>{
  const n=id(i,k);if(nodes[n])throw Error('Duplicate node');
  nodes[n]={id:n,ward:i,x,y,kind};return n;
 };
 for(let i=0;i<CENTERS.length;i++){
  const [cx,cy]=CENTERS[i],name=s.wards[i].name;
  wards.push({id:i,name,bank:side(i)>0?'north':'south',center:xy(cx,cy)});
  const center=addNode(i,'junction',cx,cy,'intersection');
  const jitter=[-1.8,1.0,.5,-.9].map((v,k)=>v*((i+k)%2?1:-1));
  const roadX=streetSlots(i);const road=roadX.map((x,k)=>addNode(i,'street:'+k,cx+x,cy+jitter[k],'street'));
  const chain=[road[0],road[1],center,road[2],road[3]];
  for(let j=1;j<chain.length;j++)addEdge(edges,nodes,chain[j-1],chain[j],'ward-road');
  for(const site of s.propertySites.sites.filter(p=>p.ward===name)){
   const slot=site.slot,row=slot<4?1:-1,j=slot%4,x=cx+roadX[j],y=cy+jitter[j]+row*(13.0+((i+slot)%3)*.35);
   const frontage=addNode(i,'frontage:'+slot,x,cy+jitter[j]+5.5*row,'frontage');
   addEdge(edges,nodes,frontage,road[j],'frontage-access');
   const template=architecture[i][slot],half=widths[template]/2;
   plots[site.id]={siteId:site.id,buildingId:site.buildingId,ward:i,slot,template,center:xy(x,y),bounds:{minX:x-half,maxX:x+half,minY:y-7,maxY:y+7},frontageId:frontage,streetNodeId:road[j],rotation:row===1?0:180};
  }
  for(const next of wardAdjacency[i]){
   // Two adjacent logical approaches, distinct nodes, same central access corridor.
   const sign=gateArm(i,next),x=cx+sign*1.6,y=cy-side(i)*24;
   const gate=addNode(i,'gateway:'+next,x,y,'gateway');
   addEdge(edges,nodes,center,gate,'ward-road',[nodes[center],xy(x,cy),nodes[gate]]);
  }
 }
 for(let i=0;i<CENTERS.length;i++)for(const j of wardAdjacency[i])if(i<j){
  const a=id(i,'gateway:'+j),b=id(j,'gateway:'+i),r=districtLink(i,j,nodes[a],nodes[b]);
  addEdge(edges,nodes,a,b,'ward-connector',r.polyline,r.crossing);
 }
 // Version-1 migration replaces authored geometry, never site IDs, tenancy, levels, or simulation fields.
 const graph={schema:SCHEMA,units:'authored metres',note:'Fixed geography candidate; actual ward adjacency preserved; shared Crown geometry; no gameplay travel clock/cost changes.',geography:structuredClone(WATERFRONT),wards,plots,nodes,edges};
 s.spatialLayout=graph;return graph;
}
export function nearestRoadAttachment(g,ward,x,y){
 if(!Number.isInteger(ward)||!g.wards[ward]||!Number.isFinite(x)||!Number.isFinite(y))throw Error('Invalid spatial query');
 const choices=[];
 for(const e of Object.values(g.edges)){
  if(e.kind!=='ward-road'||g.nodes[e.from].ward!==ward||g.nodes[e.to].ward!==ward)continue;
  let offset=0;
  for(let i=1;i<e.polyline.length;i++){
   const a=e.polyline[i-1],b=e.polyline[i],dx=b.x-a.x,dy=b.y-a.y,l=len(a,b),k=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(l*l)));
   const p=xy(a.x+k*dx,a.y+k*dy);choices.push({edgeId:e.id,segment:i-1,point:p,distance:len(xy(x,y),p),offset:offset+k*l});offset+=l;
  }
 }
 choices.sort((a,b)=>a.distance-b.distance||cmp(a.edgeId,b.edgeId)||a.segment-b.segment);return choices[0]??null;
}
export function sitePath(g,fromSite,toSite){
 const from=g.plots[fromSite],to=g.plots[toSite];if(!from||!to)throw Error('Unknown property site');
 const adj=new Map(Object.keys(g.nodes).map(n=>[n,[]]));
 for(const e of Object.values(g.edges)){adj.get(e.from).push({id:e.to,length:e.length,edgeId:e.id});adj.get(e.to).push({id:e.from,length:e.length,edgeId:e.id});}
 const start=from.frontageId,finish=to.frontageId,queue=[{node:start,length:0,nodes:[start],edges:[]}],seen=new Set();
 while(queue.length){
  queue.sort((a,b)=>a.length-b.length||cmp(a.nodes.join('>'),b.nodes.join('>')));
  const q=queue.shift();if(seen.has(q.node))continue;seen.add(q.node);
  if(q.node===finish){
   const wards=[],polyline=[];
   for(const n of q.nodes){const w=g.nodes[n].ward;if(wards.at(-1)!==w)wards.push(w);}
   for(let i=0;i<q.edges.length;i++){const e=g.edges[q.edges[i]],p=e.from===q.nodes[i]?e.polyline:[...e.polyline].reverse();polyline.push(...p);}
   return {fromSite,toSite,length:q.length,nodeIds:q.nodes,edgeIds:q.edges,wardIds:wards,polyline:simplify(polyline.length?polyline:[g.nodes[start]]),units:g.units,simulationTravelTime:null};
  }
  for(const a of adj.get(q.node))if(!seen.has(a.id))queue.push({node:a.id,length:q.length+a.length,nodes:[...q.nodes,a.id],edges:[...q.edges,a.edgeId]});
 }
 return null;
}
