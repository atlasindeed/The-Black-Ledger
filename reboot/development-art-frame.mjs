// Developer-only, raw evidence projection. Never expose as observer-scoped gameplay.
// A stage requires actual current registered rights/contract/site records, canonical geometry
// validation, and separately verified matching artwork. This module never mutates state,
// advances a clock, manufactures a site or chooses a player's action.
import {validDevelopmentGeometry,COMMERCIAL_SHELL} from './development-parcels.mjs';
import {WORK_DAYS_PER_WEEK,UNITS_PER_HOUR} from './action-time.mjs';
const SCOPE='developer-only actual development parcel art binding';
const int=n=>Number.isSafeInteger(n)&&n>=0;
const number=n=>Number.isFinite(n);
const sameXY=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y;
const sameBounds=(a,b)=>a&&b&&['minX','maxX','minY','maxY'].every(k=>a[k]===b[k]);
const getOwn=(o,key)=>o&&Object.hasOwn(o,key)?o[key]:undefined;
const needed=(condition,reason)=>{if(!condition)throw Error(reason);};
function selectAsset(catalog,p,stage){
 needed(catalog?.template===p.template&&catalog.localOrigin?.length===3&&catalog.localOrigin.every(x=>x===0),'art template/origin mismatch');
 const b=p.bounds,localWidth=p.rotation===90||p.rotation===270?b.maxY-b.minY:b.maxX-b.minX,localDepth=p.rotation===90||p.rotation===270?b.maxX-b.minX:b.maxY-b.minY;
 needed(catalog.candidateEnvelopeWidthDepth?.length===2&&catalog.candidateEnvelopeWidthDepth[0]===localWidth&&catalog.candidateEnvelopeWidthDepth[1]===localDepth,'art envelope mismatch');
 needed(Array.isArray(catalog.selection),'art catalog missing');
 const entries=catalog.selection.filter(x=>x.stage===stage);
 needed(entries.length===1,'art stage missing or ambiguous');
 const a=entries[0];needed(typeof a.asset==='string'&&/^models\/[a-z0-9-]+\.glb$/.test(a.asset)&&typeof a.sha256==='string'&&/^[a-f0-9]{64}$/.test(a.sha256)&&int(a.meshCount)&&a.meshCount>0,'unverified art asset descriptor');
 return {stage:a.stage,asset:a.asset,sha256:a.sha256,meshCount:a.meshCount};
}
function paidContract(s,p){
 const grant=p.grant;
 needed(grant&&int(grant.contract)&&int(grant.holderAtPurchase)&&int(grant.week)&&grant.week<=s.week&&int(grant.unit)&&grant.unit<=s.clock.units&&grant.price===p.price,'missing or inconsistent paid development right');
 const f=s.industry?.facilities?.[grant.contract],c=f?.construction,plan=COMMERCIAL_SHELL;
 needed(f?.id===grant.contract&&f.chain==='construction'&&f.ward===p.ward&&f.capacityWorkers===plan.crew&&c?.kind==='commercial-shell'&&c.parcel===p.id&&c.commissioned===grant.week,'matching construction contract missing');
 // Use actual recorded commission event (not expenditure inferred from today's balance).
 const events=(s.events??[]).filter(e=>e[0]===grant.week&&e[2]?.kind==='project'&&e[2]?.parcel===p.id&&e[2]?.contract===grant.contract&&e[2]?.unit===grant.unit&&e[2]?.actors?.includes(grant.holderAtPurchase)&&e[2]?.kindOfWork==='commercial-shell'&&e[2]?.price===grant.price&&e[2]?.constructionCost===plan.cost);
 needed(events.length===1,'recorded funded commission missing or ambiguous');
 const days=plan.weeks*plan.crew*WORK_DAYS_PER_WEEK;
 needed(c.materials===plan.materials&&int(c.materialsPaid)&&c.materialsPaid>0&&int(c.escrow)&&c.escrow===days*plan.dayRate&&c.materialsPaid+c.escrow===plan.cost&&c.dayRate===plan.dayRate,'materials and labour funding do not reconcile');
 needed([c.workerDays,c.remainingDays,c.paid,c.refunded,f.cash].every(int)&&c.workerDays+c.remainingDays===days&&c.paid===c.workerDays*c.dayRate&&c.refunded===0&&f.cash+c.paid===c.escrow&&c.cancelled==null,'contract settlement does not reconcile');
 needed(Array.isArray(c.payments),'worker payment evidence missing');
 const personWeeks=new Set(),perWeek=new Map();
 let paid=0,worked=0;
 for(const pay of c.payments){
  needed(int(pay.week)&&pay.week>=c.commissioned&&pay.week<=s.week&&int(pay.person)&&s.people?.[pay.person]?.id===pay.person&&int(pay.days)&&pay.days>0&&pay.days<=WORK_DAYS_PER_WEEK&&pay.units===pay.days*8*UNITS_PER_HOUR&&pay.wage===pay.days*c.dayRate,'invalid recorded worker payment');
  const key=pay.week+':'+pay.person;needed(!personWeeks.has(key),'duplicate worker-week payment');
  personWeeks.add(key);perWeek.set(pay.week,(perWeek.get(pay.week)??0)+pay.days);
  needed(perWeek.get(pay.week)<=plan.crew*WORK_DAYS_PER_WEEK,'crew worker days exceed capacity');
  paid+=pay.wage;worked+=pay.days;
 }
 needed(paid===c.paid&&worked===c.workerDays,'worker payment totals do not reconcile');
 return {grant,f,c,summary:{contractId:f.id,rightPaid:grant.price,commissionedWeek:c.commissioned,
  materialsLots:c.materials,materialsPaid:c.materialsPaid,escrowFunded:c.escrow,escrowRemaining:f.cash,
  wagesPaid:c.paid,workerDaysPaid:c.workerDays,totalWorkerDays:days,remainingWorkerDays:c.remainingDays,
  completedWeek:c.completed??null}};
}
function verifyCompletedGeometry(s,p,site,plot,contract){
 const g=s.spatialLayout,f=getOwn(g.nodes,p.frontageId),j=getOwn(g.nodes,p.streetNodeId);
 const edgeId=[p.frontageId,p.streetNodeId].sort().join('|'),edge=getOwn(g.edges,edgeId);
 needed(site.id===p.siteId&&site.buildingId===p.buildingId&&site.ward===s.wards[p.ward].name&&site.slot===p.slot&&site.development?.parcel===p.id&&site.development?.contract===contract.id,'matching completed registered shell missing');
 needed(plot?.siteId===p.siteId&&plot.buildingId===p.buildingId&&plot.ward===p.ward&&plot.slot===p.slot&&plot.template===p.template&&plot.rotation===p.rotation&&sameXY(plot.center,p.center)&&sameBounds(plot.bounds,p.bounds)&&plot.frontageId===p.frontageId&&plot.streetNodeId===p.streetNodeId,'completed plot geometry mismatch');
 needed(f?.id===p.frontageId&&f.ward===p.ward&&f.kind==='frontage'&&sameXY(f,p.frontage)&&j?.id===p.streetNodeId&&j.ward===p.ward&&j.kind==='intersection'&&edge?.id===edgeId&&edge.kind==='frontage-access'&&edge.from===p.frontageId&&edge.to===p.streetNodeId&&edge.crossing==null&&edge.polyline?.length===2&&sameXY(edge.polyline[0],f)&&sameXY(edge.polyline[1],j)&&edge.length===Math.hypot(f.x-j.x,f.y-j.y),'completed frontage route mismatch');
 // Canonical validator expects empty geometry. Test the approved parcel against the
 // current rest of the city, with only its own *verified* completed records omitted
 // in a local shallow read-only view. No state clone rewriting persisted data.
 const { [p.siteId]:_plot,...plots}=g.plots;
 const { [p.frontageId]:_node,...nodes}=g.nodes;
 const { [edgeId]:_edge,...edges}=g.edges;
 const view={...s,spatialLayout:{...g,plots,nodes,edges},propertySites:{...s.propertySites,sites:s.propertySites.sites.filter(q=>q!==site)}};
 needed(validDevelopmentGeometry(view,p),'completed parcel no longer matches canonical geometry');
}
export function developmentArtFrame(s,parcelId,catalog){
 try{
  needed(s?.developmentParcels?.schema===1&&Array.isArray(s.developmentParcels.parcels),'approved parcel registry absent');
  const rows=s.developmentParcels.parcels.filter(p=>p.id===parcelId);
  needed(rows.length===1,'approved parcel missing or ambiguous');
  const p=rows[0];
  needed(p.owner==='municipality'&&int(p.price)&&p.price>0&&int(p.ward)&&s.wards?.[p.ward]&&int(p.slot)&&typeof p.siteId==='string'&&typeof p.buildingId==='string'&&typeof p.frontageId==='string'&&typeof p.streetNodeId==='string'&&[0,90,180,270].includes(p.rotation)&&p.bounds&&['minX','maxX','minY','maxY'].every(k=>number(p.bounds[k]))&&p.center&&number(p.center.x)&&number(p.center.y)&&p.frontage&&number(p.frontage.x)&&number(p.frontage.y),'approved parcel metadata invalid');
  needed(int(s.week)&&int(s.clock?.units)&&Array.isArray(s.propertySites?.sites)&&s.spatialLayout?.plots&&s.spatialLayout?.nodes&&s.spatialLayout?.edges,'saved city geometry absent');
  const matching=s.propertySites.sites.filter(x=>x.id===p.siteId||x.buildingId===p.buildingId);
  const plot=getOwn(s.spatialLayout.plots,p.siteId);let stage,contract=null,registeredShell=null;
  if(p.status==='offered'){
   needed(p.grant==null&&p.project==null&&p.completed==null&&matching.length===0&&!plot&&!(s.industry?.facilities??[]).some(f=>f.construction?.parcel===p.id),'offered parcel has conflicting grant, contract or registered shell');
   needed(validDevelopmentGeometry(s,p),'approved empty geometry invalid');
   stage='approved-empty';
  }else if(p.status==='building'){
   needed(matching.length===0&&!plot&&p.completed==null&&validDevelopmentGeometry(s,p),'building parcel already registered or invalid geometry');
   const q=paidContract(s,p);needed(p.project?.contract===q.f.id&&p.project.weeks===Math.ceil(q.c.remainingDays/(q.f.capacityWorkers*WORK_DAYS_PER_WEEK))&&!q.f.closed&&q.c.completed==null&&q.c.remainingDays>0,'active funded project missing or invalid');
   stage='funded-works-active';contract=q.summary;
  }else if(p.status==='completed'){
   const q=paidContract(s,p);needed(p.project==null&&int(p.completed)&&p.completed===q.c.completed&&p.completed<=s.week&&q.c.remainingDays===0&&q.c.paid===q.c.escrow&&q.f.closed&&matching.length===1&&plot,'completed contract and shell missing or invalid');
   const site=matching[0];verifyCompletedGeometry(s,p,site,plot,q.f);
   const transition=(site.transitions??[]).find(t=>t.kind==='shell-completed'&&t.contract===q.f.id&&t.week===p.completed);
   needed(transition,'recorded shell completion transition absent');
   needed((s.events??[]).some(e=>e[0]===p.completed&&e[2]?.kind==='construction'&&e[2].parcel===p.id&&e[2].contract===q.f.id&&e[2].siteId===p.siteId),'recorded completion event absent');
   needed(site.level===1&&!site.project,'completed base-shell art cannot represent altered level or later active works');
   stage='completed-commercial-row';contract=q.summary;
   registeredShell={siteId:site.id,buildingId:site.buildingId,level:site.level,occupiedFirmId:site.occupant??null,completedWeek:p.completed};
  }else throw Error('no verified visual stage for parcel status');
  const asset=selectAsset(catalog,p,stage);
  return {scope:SCOPE,status:'bound',stage,asset,week:s.week,unit:s.clock.units,parcelId:p.id,
   placement:{template:p.template,ward:p.ward,center:structuredClone(p.center),bounds:structuredClone(p.bounds),
    rotation:p.rotation,localOrigin:[0,0,0]},offerPrice:p.price,contract,registeredShell,
   registeredShellCount:s.propertySites.sites.length,
   note:'Art staging only; actual records determine gate. No inferred physical process, worker positions, stock, or player-visible knowledge.'};
 }catch(e){return {scope:SCOPE,status:'unbound',parcelId,reason:e.message};}
}
