// New opening housing assignment proposal, never retroactively guessed for old saves.
// No economy, rents, property ownership, social residence table or actual movement is changed.
import {openingOccupancyView} from './opening-occupancy.mjs';
import {livelihood} from './livelihoods.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
const cmp=(a,b)=>a-b;
const overlap=(a,b,pad=0)=>Math.min(a.maxX+pad,b.maxX)-Math.max(a.minX-pad,b.minX)>0&&Math.min(a.maxY+pad,b.maxY)-Math.max(a.minY-pad,b.minY)>0;
function intersects(a,b,q,pad=0){
 let t0=0,t1=1;const dx=b.x-a.x,dy=b.y-a.y;
 for(const [p,d]of [[-dx,a.x-q.minX+pad],[dx,q.maxX+pad-a.x],[-dy,a.y-q.minY+pad],[dy,q.maxY+pad-a.y]]){
  if(Math.abs(p)<1e-10){if(d<0)return false;}else{const t=d/p;if(p<0)t0=Math.max(t0,t);else t1=Math.min(t1,t);if(t0>t1)return false;}
 }return true;
}
// This registry contains only explicitly known lodging records on old saves; unknown is not inferred.
export function recordedLodgingAudit(s){
 const people=s.people.filter(alive),groups=new Map(),unknown=[],street=[],conflicts=[];
 for(const p of people){
  const r=p.residence,authored=openingOccupancyView(s,p);
  if(authored){const k=authored.unitId;groups.set(k,{id:k,kind:'authored opening occupancy',ward:authored.ward,members:authored.members});continue;}
  if(r?.kind==='street'){street.push(p.id);continue;}
  if(r?.kind==='family'){
   const h=s.people[r.host];
   if(!alive(h)||h.homeWard!==p.homeWard||h.residence?.kind==='street'||h.residence?.kind==='rented'){conflicts.push(p.id);continue;}
   const k='host:'+h.id,rec=groups.get(k)??{id:k,kind:'explicit family lodging',ward:p.homeWard,members:[h.id]};if(!rec.members.includes(p.id))rec.members.push(p.id);groups.set(k,rec);continue;
  }
  if(r?.kind==='rented'){
   const room=s.social?.rooms?.[r.tenant];
   if(!room||!room.members.includes(p.id)||room.ward!==p.homeWard||room.paidUntil<s.week){conflicts.push(p.id);continue;}
   const k='room:'+r.tenant,rec=groups.get(k)??{id:k,kind:'explicit rented lodging',ward:p.homeWard,members:[]};rec.members.push(p.id);groups.set(k,rec);continue;
  }
  unknown.push(p.id);
 }
 const covered=new Set([...groups.values()].flatMap(g=>g.members));
 return {week:s.week,groups:[...groups.values()].map(x=>({...x,members:x.members.sort(cmp)})),street,unknown:unknown.filter(id=>!covered.has(id)),conflicts};
}
// Deterministic explicit *new* baseline living groups. Assign married pairs and real minors to shared units,
// preserve explicit recorded groups, unrelated boarders get separate rooms; poverty does not create fake support.
function livingGroups(s){
 const people=s.people.filter(alive).sort((a,b)=>a.id-b.id),known=recordedLodgingAudit(s),street=new Set(known.street);
 const assigned=new Map(),groups=[],unresolved=[];
 const create=(members,ward,kind,evidence)=>{
  const ids=[...new Set(members)].sort(cmp),r={id:'unit:'+ids[0],ward,kind,evidence,members:ids};
  groups.push(r);for(const id of ids)assigned.set(id,r);return r;
 };
 const add=(r,id)=>{if(!assigned.has(id)){r.members.push(id);r.members.sort(cmp);assigned.set(id,r);}};
 for(const k of known.groups)create(k.members,k.ward,'family-unit',k.kind);
 for(const p of people){
  if(street.has(p.id)||assigned.has(p.id)||p.age<18)continue;
  const q=s.people[p.partner];
  if(alive(q)&&q.partner===p.id&&q.age>=18&&q.homeWard===p.homeWard&&!street.has(q.id)){
   if(assigned.has(q.id))add(assigned.get(q.id),p.id);else create([p.id,q.id],p.homeWard,'family-unit','new opening reciprocal partner grouping');
  }else{
   const l=livelihood(s,p);
   if(l?.type==='hardship'){unresolved.push({person:p.id,ward:p.homeWard,reason:'hardship; no established housing'});continue;}
   // Independent single-person room; modest shared building doesn't imply financial support among tenants.
   create([p.id],p.homeWard,'single-room','new opening independent lodging assignment; livelihood '+(l?.type??'unknown'));
  }
 }
 for(const p of people.filter(p=>p.age<18&&!street.has(p.id)&&!assigned.has(p.id))){
  const parents=(p.parents??[]).map(id=>s.people[id]).filter(q=>alive(q)&&q.homeWard===p.homeWard&&assigned.has(q.id)).sort((a,b)=>a.id-b.id);
  if(parents.length){const r=assigned.get(parents[0].id);r.kind='family-unit';add(r,p.id);r.evidence+='; actual dependent child co-residence newly assigned';}
  else { // vulnerable children have no fabricated guardian or funded institutional service
   create([p.id],p.homeWard,'minor-room','new opening ward lodging for unaccompanied minor; no assigned guardian or payment');
  }
 }
 return {groups,street:[...street],unresolved};
}
function geometry(s,groups,reserved=[]){
 const g=s.spatialLayout,plots=Object.values(g.plots),edges=Object.values(g.edges).flatMap(e=>e.polyline.slice(1).map((b,i)=>[e.polyline[i],b]));
 const used=[],buildings=[],anchors={};
 const wardRows=[
  [-98,43], [96,45], [96,112], [-10,48], [82,-50], [-100,113],[-14,122],[-80,-48]
 ];
 // Reusable narrow terrace parcels; stand-alone boarding houses use larger measured footprints.
 // Author housing slots around existing wards, validate against actual common geography.
 for(let ward=0;ward<8;ward++){
  const [cx,cy]=wardRows[ward],units=groups.filter(q=>q.ward===ward),families=units.filter(q=>q.kind==='family-unit'),singles=units.filter(q=>q.kind!=='family-unit');
  const batches=[];
  // Family units get individual addresses, never share with unrelated people.
  for(const q of families){
   const established=q.members.some(id=>{const l=livelihood(s,s.people[id]);return l?.type==='ownership'||(l?.assets?.length??0)>0;});
   // Actual title holdings shape proposed residence class, never imply house ownership.
   if(established&&q.members[0]%2===0)batches.push({template:'homestead_cottage',type:'proposed detached family lodging',units:[q],width:6.6,depth:9.8});
   else if(established)batches.push({template:'terrace_rich',type:'proposed larger family terrace',units:[q],width:5.8,depth:9.85});
   else batches.push({template:'terrace_mid',type:'family terrace',units:[q],width:4.5,depth:8.85});
  }
  // Boarding buildings host separate individual rooms; sharing roof is a new baseline choice, not inferred support.
  for(let i=0;i<singles.length;i+=5)batches.push({template:'terrace_rich',type:'boarding lodging house',units:singles.slice(i,i+5),width:5.8,depth:9.85});
  // Authored row search. Larger gaps are left for actual road corridor and plot envelopes.
  // No candidate residential roadway is inserted into the existing travel graph.
  const slots=[];
  for(const offset of [23,-23,25,-25,27,-27,31,-31,33,-33,10,-10,0,40,-40,43,-43,48,-48,50,-50,54,-54]){
   for(let x=-44;x<=44;x+=.5)slots.push({x:cx+x,y:cy+offset,row:offset});
  }
  batches.sort((a,b)=>b.width*b.depth-a.width*a.depth||a.units[0].members[0]-b.units[0].members[0]);
  for(const B of batches){
   let chosen=null;
   for(const p of slots){
    const b={minX:p.x-B.width/2,maxX:p.x+B.width/2,minY:p.y-B.depth/2,maxY:p.y+B.depth/2};
    if(b.minX<g.geography.landBounds[0]+1||b.maxX>140||b.minY<g.geography.landBounds[1]+1||b.maxY>g.geography.landBounds[3]-1)continue;
    if(!(b.minY>10||b.maxY< -10))continue;
    if(plots.some(q=>overlap(b,q.bounds,.4))||used.some(q=>overlap(b,q,.38)))continue;
    if(reserved.some(q=>overlap(b,q.bounds,.5)||intersects(q.frontage,g.nodes[q.streetNodeId],b,.3)))continue;
    if(edges.some(([a,z])=>intersects(a,z,b,3.55)))continue;
    chosen={...p,bounds:b};break;
   }
   if(!chosen)throw Error('Opening residential candidate cannot fit ward '+ward+' unit '+B.units[0].id);
   used.push(chosen.bounds);
   const id='opening-dwelling:'+ward+':'+String(buildings.filter(b=>b.ward===ward).length).padStart(2,'0');
   const rec={id,ward,template:B.template,type:B.type,center:{x:chosen.x,y:chosen.y},bounds:chosen.bounds,rotation:chosen.row>0?0:180,units:B.units.map(u=>u.id),owner:null,rent:null,accessStatus:'unconnected residential frontage candidate'};
   // Nearest existing graph segment is evidence only; no path or housing commute introduced.
   const frontage={x:chosen.x,y:chosen.y+(rec.rotation===0?-B.depth/2:B.depth/2)};
   rec.frontage=frontage;
   const projections=[];
   for(const e of Object.values(g.edges)){
    if(e.kind==='frontage-access'||!(g.nodes[e.from].ward===ward||g.nodes[e.to].ward===ward))continue;
    for(let k=1;k<e.polyline.length;k++){
     const a=e.polyline[k-1],z=e.polyline[k],dx=z.x-a.x,dy=z.y-a.y,c=dx*dx+dy*dy;
     if(!c||a.y*z.y<0)continue;
     const t=Math.max(0,Math.min(1,((frontage.x-a.x)*dx+(frontage.y-a.y)*dy)/c)),point={x:a.x+t*dx,y:a.y+t*dy};
     projections.push({edgeId:e.id,segment:k-1,point,distance:Math.hypot(point.x-frontage.x,point.y-frontage.y)});
    }
   }
   projections.sort((a,b)=>a.distance-b.distance||(a.edgeId<b.edgeId?-1:a.edgeId>b.edgeId?1:0)||a.segment-b.segment);
   rec.nearestExistingRoad=projections[0]??null;
   buildings.push(rec);
   for(const [j,u]of B.units.entries()){
    u.anchor={buildingId:id,unit:j+1,frontage};for(const p of u.members)anchors[p]={kind:'proposed opening residence',groupId:u.id,buildingId:id,unit:j+1,ward};
   }
  }
 }
 return {buildings,anchors};
}
export function initializeOpeningHousing(s,reserved=[]){
 if(s.openingHousing)return s.openingHousing;
 if(!s.spatialLayout||s.week!==1)throw Error('Opening housing initialization may only be called at new campaign start');
 const r=livingGroups(s),{buildings,anchors}=geometry(s,r.groups,reserved);
 for(const id of r.street)anchors[id]={kind:'recorded street hardship',ward:s.people[id].homeWard,buildingId:null};
 for(const x of r.unresolved)anchors[x.person]={kind:'unresolved hardship',ward:x.ward,buildingId:null};
 const all=s.people.filter(alive);
 for(const p of all)if(!anchors[p.id])throw Error('Unassigned opening person '+p.id);
 const result={schema:1,assignedWeek:s.week,scope:'new opening proposal; not current household history; no title, rent, support, commute or cash added',groups:r.groups,buildings,anchors,recordedStreet:r.street,unresolved:r.unresolved};
 s.openingHousing=result;return result;
}
// Do not claim a frozen opening record is a present-day address after family/ward records change.
// Current authoritative residence remains the simulation's actual explicit records, not this snapshot.
