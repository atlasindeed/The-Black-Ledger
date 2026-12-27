import {industryVisual} from './industry-definitions.mjs';
// Read-only site coverage inventory and newly authored opening infrastructure register.
// No financial title, law, ownership, routing, staffing, construction or simulation time is changed.
import {facilityWard} from './information.mjs';
import {PUBLIC_VENUES} from './action-time.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
const overlap=(a,b,pad=0)=>Math.min(a.maxX+pad,b.maxX)>Math.max(a.minX-pad,b.minX)&&Math.min(a.maxY+pad,b.maxY)>Math.max(a.minY-pad,b.minY);
function intersects(a,b,q,pad=0){
 let t0=0,t1=1;const dx=b.x-a.x,dy=b.y-a.y;
 for(const [p,d]of [[-dx,a.x-q.minX+pad],[dx,q.maxX+pad-a.x],[-dy,a.y-q.minY+pad],[dy,q.maxY+pad-a.y]]){
  if(Math.abs(p)<1e-10){if(d<0)return false;}else{const t=d/p;if(p<0)t0=Math.max(t0,t);else t1=Math.min(t1,t);if(t0>t1)return false;}
 }return true;
}
const make=(sourceKey,ward,name,template,width,depth,kind,source)=>({sourceKey,ward,name,template,width,depth,kind,source});
function proposals(s){
 const list=[];
 for(const f of s.industry.facilities){
  if(f.outside||f.construction||f.closed)continue;
  const ward=facilityWard(f);
  // Existing local business record but no established parcel title. Generic facility architecture only.
  const visual=industryVisual(f);
  if(visual)list.push(make('facility:'+f.id,ward,f.name,visual.template,visual.width,visual.depth,visual.kind,{type:'industryFacility',id:f.id}));
 }
 // Actual public functions are present, but these are proposed addresses, not existing separately titled buildings.
 const groups=[
  ['civic:administration','Municipal public desk and council','civic_clockhall',13.8,12.2,['clerk','councilor']],
  ['civic:justice','Court and legal service','municipal_hall',14.0,11.8,['attorney','magistrate']],
  ['civic:constabulary','Constabulary service','municipal_office',9.0,9.2,['constable']]
 ];
 for(const [key,name,template,w,d,roles]of groups){
  const staff=s.people.filter(p=>alive(p)&&roles.includes(p.civicJob)).map(p=>p.id);
  if(staff.length)list.push(make(key,0,name,template,w,d,'public-function visual premise proposal',{type:'civicRoles',roles,staff,actualPublicDesk:roles.includes('clerk')?s.government.publicDesk?.clerk:null}));
 }
 if(s.government?.clinic){const c=s.government.clinic;list.push(make(c.id,c.ward,c.name,'municipal_office',9,9.2,'actual registered medical service; visual premise proposal',{type:'medicalClinic',id:c.id,provider:c.provider}));}
 for(const [name,ward]of Object.entries(PUBLIC_VENUES)){
  const [template,w,d]=name==='market'?['open_market',10,10]:name==='garden'?['public_garden',11,9]:['municipal_office',9,9.2];
  list.push(make('venue:'+name,ward,name,template,w,d,'actual ward-level public venue; proposed visual premise',{type:'publicVenue',id:name}));
 }
 return list;
}
function findPlot(s,r,used,reserved){
 const g=s.spatialLayout,old=[...Object.values(g.plots).map(p=>p.bounds),...s.openingHousing.buildings.map(p=>p.bounds)],edges=Object.values(g.edges).flatMap(e=>e.polyline.slice(1).map((b,i)=>[e.polyline[i],b]));
 const c=g.wards[r.ward].center,local=[];
 // Search actual dry land within the ward's authored neighboring area; large assets first.
 for(let dy=-62;dy<=62;dy+=1.5)for(let dx=-61;dx<=61;dx+=1.5){
  const x=c.x+dx,y=c.y+dy,b={minX:x-r.width/2,maxX:x+r.width/2,minY:y-r.depth/2,maxY:y+r.depth/2};
  if(b.minX<-151||b.maxX>140||b.minY<-89||b.maxY>149||!(b.minY>10||b.maxY< -10))continue;
  // No wrong-bank treatment, retain real ward bank. Limit cross-center drift into other wards when possible.
  if((c.y>0)!==(y>0))continue;
  const other=g.wards.filter(w=>w.id!==r.ward).some(w=>Math.hypot(x-w.center.x,y-w.center.y)+5<Math.hypot(dx,dy));
  const score=Math.hypot(dx,dy)+(other?35:0);
  local.push({x,y,bounds:b,score});
 }
 local.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
 for(const p of local){
  if(old.some(q=>overlap(p.bounds,q,.3))||used.some(q=>overlap(p.bounds,q,.5)))continue;
  // Authoring reservations protect the exact land and access corridor before
  // new facility projections are selected. They confer no title until approved.
  if(reserved.some(q=>overlap(q.bounds,p.bounds,.5)||intersects(q.frontage,g.nodes[q.streetNodeId],p.bounds,.3)))continue;
  if(edges.some(([a,b])=>intersects(a,b,p.bounds,3.6)))continue;
  return p;
 }return null;
}
export function initOpeningInfrastructure(s,reserved=[]){
 if(s.openingInfrastructure)return s.openingInfrastructure;
 if(s.week!==1||!s.openingHousing||!s.spatialLayout)throw Error('Infrastructure candidate is new opening only');
 if(!Array.isArray(reserved)||reserved.some(q=>!q?.bounds||![q.bounds.minX,q.bounds.maxX,q.bounds.minY,q.bounds.maxY,q.frontage?.x,q.frontage?.y].every(Number.isFinite)||!s.spatialLayout.nodes[q.streetNodeId]))throw Error('Invalid opening land reservation geometry');
 const used=[],sites=[],unplaced=[];
 const refs=proposals(s).sort((a,b)=>b.width*b.depth-a.width*a.depth||(a.sourceKey<b.sourceKey?-1:1));
 for(const r of refs){
  const p=findPlot(s,r,used,reserved);
  if(!p){unplaced.push({...r,status:'unplaced physical premises candidate; no adequate land'});continue;}
  used.push(p.bounds);
  const actualClinic=r.source.type==='medicalClinic';
  sites.push({...r,siteId:'opening-infra:'+r.sourceKey,visualId:'opening-infra:'+r.sourceKey,center:{x:p.x,y:p.y},bounds:p.bounds,rotation:0,parcelOwner:actualClinic?'municipality':null,constructionFunding:null,accessStatus:actualClinic?'established public clinic; ward-level travel, authored site anchor':'candidate address; not connected to actual parcel travel',status:actualClinic?'opening registered municipal clinic; building placement authored':'new authored premise projection, not evidence of existing separate title/structure'});
 }
 // Actual route-service wards, but no stop entities in runtime: proposed marker only, do not change transit.
 const stops=s.wards.map((w,ward)=>({id:'candidate-stop:'+ward,ward,name:w.name,anchorNode:'ward:'+ward+':junction',routes:s.transport.routes.filter(r=>r.wards.includes(ward)).map(r=>r.id),status:'proposed stop marker; route serves ward, actual stop not modeled'})).filter(r=>r.routes.length);
 const state={schema:1,week:s.week,sites,unplaced,stops,portArt:{id:'candidate-art:original-port-pier',sourceFacility:1,status:'optional reused original pier art; no berth/port property record or completed construction claimed'},scope:'opening candidate addresses only; real services and staffing are unchanged'};
 s.openingInfrastructure=state;return state;
}
export function coverageAudit(s){
 const mapped=new Map(s.propertySites?.sites.filter(p=>p.occupant!=null).map(p=>[p.occupant,p])??[]),reg=new Map(s.openingInfrastructure?.sites.map(p=>[p.sourceKey,p])??[]);
 const firms=s.firms.map(f=>({kind:'enterprise',id:f.id,ward:f.ward,closed:!!f.closed,siteId:mapped.get(f.id)?.id??null,visualId:mapped.get(f.id)?.id??null,status:mapped.has(f.id)?'actual property state linked':f.closed?'closed, no present tenant':'unplaced real firm'}));
 const facilities=s.industry.facilities.map(f=>({kind:'industry facility',id:f.id,ward:facilityWard(f),closed:!!f.closed,name:f.name,sourceKey:'facility:'+f.id,visualId:reg.get('facility:'+f.id)?.visualId??null,status:f.outside?'outside city; intentionally not drawn':f.construction?'funded work contract, not independent site':reg.has('facility:'+f.id)?'existing workplace; authored premises candidate':f.closed?'closed; no new premise guessed':'real local workplace unmapped'}));
 const civic=proposals(s).filter(x=>x.source.type!=='industryFacility').map(x=>({...x,visualId:reg.get(x.sourceKey)?.visualId??null,status:reg.has(x.sourceKey)?'actual service or venue; authored premises candidate':'actual service or venue; unmapped'}));
 const routes=s.transport.routes.map(r=>({id:r.id,name:r.name,wards:r.wards,actualWorkers:r.workers.length,actualServiceTitle:r.owner==null?'public':r.owner,stopIds:s.openingInfrastructure?.stops.filter(p=>p.routes.includes(r.id)).map(p=>p.id)??[],status:'actual service/ownership; physical stop/depot/fleet not modeled'}));
 const reserved=s.spatialLayout?.geography.crossingSites.map(s=>({...s,actualBuilt:false}))??[];
 for(const r of reserved)r.actualBuilt=s.crossings.some(c=>c.kind===r.kind);
 const unsupported=[
  {record:'bank',status:s.bank?'actual financial account; no established ward/building':'not recorded'},
  {record:'ward co-operatives',status:'8 actual ward aggregate production and named jobs; no independent physical textile sites/title'},
  {record:'port wages and regional import/export',status:'actual trade/account flows; no berth, vessel or loading dock title/geometry'},
  {record:'rail way',status:'Fen Railway firm has actual property site; no track graph, station, train schedule or separate railway parcel'},
  {record:'municipal room pool',status:'actual abstract room ledger; no separately modeled lodging building or paid occupancy at opening'},
  {record:'public roads',status:'existing logical ward adjacency, candidate road geometry; no actual individual public/private road titles, capacities or maintenance projects'},
  {record:'private works',status:'financed construction contracts can exist; no new physical building parcels or road contracts inferred'},
  {record:'hospital, prison, fire station, church, utility infrastructure',status:'no established independent facility record; do not draw as actual existing structure'}
 ];
 const propertyRegister=s.propertySites.sites.map(p=>({siteId:p.id,buildingId:p.buildingId,ward:p.ward,occupant:p.occupant,level:p.level,project:p.project?{firm:p.project.firm,contract:p.project.contract}:null}));
 const workContracts=s.industry.facilities.filter(f=>f.construction).map(f=>({id:f.id,kind:f.construction.kind,firm:f.construction.firm,commissioned:f.construction.commissioned,completed:f.construction.completed,cancelled:f.construction.cancelled,status:'actual construction contract; no independent site inferred'}));
 return {week:s.week,sourceCounts:{propertySites:propertyRegister.length,occupiedPropertySites:propertyRegister.filter(x=>x.occupant!=null).length,proposedHousingBuildings:s.openingHousing?.buildings.length??0,actualWorkContracts:workContracts.length,logicalSpatialNodes:Object.keys(s.spatialLayout.nodes).length,logicalSpatialEdges:Object.keys(s.spatialLayout.edges).length,firms:firms.length,localFacilities:facilities.filter(f=>f.ward!=null&&!s.industry.facilities[f.id].construction).length,externalFacilities:facilities.filter(f=>f.ward==null).length,mappedFirmSites:firms.filter(f=>f.siteId).length,mappedFacilityProposals:facilities.filter(f=>f.visualId).length,civicAndVenueProposals:civic.filter(x=>x.visualId).length},propertyRegister,workContracts,firms,facilities,civic,routes,reserved,unsupported,...(s.centralApproach?{centralApproachWorks:structuredClone(s.centralApproach)}:{})};
}
