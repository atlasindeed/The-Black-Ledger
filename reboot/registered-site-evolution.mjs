// Developer-only raw archive projection. Not observer-scoped, never expose via player UI.
// No initialization, engine actions, interpolation, or claiming that authored coordinates
// are built geometry. Every frame describes solely the supplied saved state.
const clone=value=>structuredClone(value);
const uniqueMap=(rows,label)=>{
 const out=new Map();
 for(const row of rows){if(out.has(row.id))throw Error('Duplicate '+label+' '+row.id);out.set(row.id,row);}
 return out;
};
export function registeredSiteEvolutionFrame(s){
 if(!Array.isArray(s.propertySites?.sites))throw Error('No saved registered commercial sites');
 const firms=uniqueMap(s.firms??[],'firm'),wards=s.wards??[];
 const sites=[...uniqueMap(s.propertySites.sites,'site').values()].sort((a,b)=>a.id.localeCompare(b.id));
 const rows=sites.map(site=>{
  const occupant=site.occupant==null?null:firms.get(site.occupant);
  const facility=s.ordinaryRetailPremises===true&&site.workshop!=null?s.industry.facilities[site.workshop]:null;
  if(facility&&(facility.closed||s.wards[facility.ward]?.name!==site.ward||(!(facility.outlet?.site===site.id)&&!(facility.workshop?.site===site.id))||occupant))throw Error('Inconsistent occupied industry premise '+site.id);
  if(site.occupant!=null&&(!occupant||occupant.closed||occupant.ward!==site.ward))
   throw Error('Inconsistent occupied site '+site.id);
  const prior=site.priorFirm==null?null:firms.get(site.priorFirm);
  if(site.priorFirm!=null&&!prior)throw Error('Unknown recorded prior firm '+site.id);
  const wardIndex=wards.findIndex(w=>w.name===site.ward);
  const plot=s.spatialLayout?.plots?.[site.id];
  const linked=plot&&plot.siteId===site.id&&plot.buildingId===site.buildingId&&
   wardIndex>=0&&plot.ward===wardIndex&&plot.slot===site.slot;
  const retained=!occupant&&prior?.premise&&!prior.premise.retirement&&
   prior.premise.siteId===site.id;
  const records=site.transitions??[];
  const start=site.revision-records.length+1;
  if(!Number.isInteger(site.revision)||site.revision<0||start<1)throw Error('Invalid site history '+site.id);
  return {siteId:site.id,buildingId:site.buildingId,ward:site.ward,slot:site.slot,
   level:site.level,revision:site.revision,
   status:occupant||facility?'operating-registered':retained?'vacant-retained-title':
      prior?'vacant-prior-firm-no-current-title':'vacant-no-prior-firm',
   occupant:occupant?{id:occupant.id,name:occupant.name,market:occupant.market}:null,
   ...(facility?{facilityOccupant:{id:facility.id,name:facility.name,market:facility.outlet?'provisions':facility.workshop.item}}:{}),
   priorFirmId:site.priorFirm??null,retainedFirmId:retained?prior.id:null,
   project:site.project?clone(site.project):null,
   geometry:linked?{status:'authored-candidate-linked',template:plot.template,center:clone(plot.center),
     bounds:clone(plot.bounds),rotation:plot.rotation}:{
     status:plot?'unverified-plot-link':'no-recorded-plot'},
   retainedRevisions:records.map((r,i)=>({...clone(r),revision:start+i}))};
 });
 const occupiedIds=rows.flatMap(r=>r.occupant?[r.occupant.id]:[]);
 if(new Set(occupiedIds).size!==occupiedIds.length)throw Error('Firm occupies duplicate registered sites');
 const statusCounts=Object.fromEntries(['operating-registered','vacant-retained-title',
  'vacant-prior-firm-no-current-title','vacant-no-prior-firm'].map(k=>[k,rows.filter(r=>r.status===k).length]));
 return {scope:'developer-only registered commercial shell observations',
  geometryScope:'Authored candidate plot linkage only; no verified renderer mesh or canonical new construction.',
  week:s.week,unit:s.clock?.units??null,sites:rows,statusCounts,
  candidateRiverBanks:clone(s.spatialLayout?.geography?.riverBanks??null),
  unplacedFirmIds:[...(s.propertySites.unplaced??[])],retainedTransitionCount:rows.reduce((n,r)=>n+r.retainedRevisions.length,0)};
}
export function registeredSiteEvolutionSequence(observations){
 if(!Array.isArray(observations)||!observations.length)throw Error('Need actual observations');
 const ids=new Map(),histories=new Map(),frames=[],changes=[];
 for(const {label,state,stateSha256=null} of observations){
  const f={label,stateSha256,...registeredSiteEvolutionFrame(state)};
  const prev=frames.at(-1);
  if(prev&&(f.week<prev.week||(f.week===prev.week&&f.unit<=prev.unit)))throw Error('Observations not strictly chronological');
  const prior=new Map((prev?.sites??[]).map(r=>[r.siteId,r]));
  const comparison={from:prev?.label,to:label,observedChanges:[],newlyObservedSiteIds:[],notObservedSiteIds:[]};
  for(const r of f.sites){
   if(ids.has(r.siteId)&&ids.get(r.siteId)!==r.buildingId)throw Error('Building identity changed within site '+r.siteId);
   ids.set(r.siteId,r.buildingId);
   const h=histories.get(r.siteId)??{lastRevision:0,records:new Map()};
   if(r.revision<h.lastRevision)throw Error('Site revision regressed '+r.siteId);
   h.lastRevision=r.revision;
   for(const rec of r.retainedRevisions){
    const previous=h.records.get(rec.revision);
    if(previous&&JSON.stringify(previous)!==JSON.stringify(rec))throw Error('Conflicting recorded revision '+r.siteId);
    h.records.set(rec.revision,rec);
   }
   histories.set(r.siteId,h);
   if(prev&&!prior.has(r.siteId))comparison.newlyObservedSiteIds.push(r.siteId);
   const p=prior.get(r.siteId);
   if(p&&(p.status!==r.status||p.occupant?.id!==r.occupant?.id||p.facilityOccupant?.id!==r.facilityOccupant?.id||p.retainedFirmId!==r.retainedFirmId||
      p.level!==r.level||JSON.stringify(p.project)!==JSON.stringify(r.project)))
    comparison.observedChanges.push({siteId:r.siteId,from:{status:p.status,firmId:p.occupant?.id??null,...(p.facilityOccupant?{facilityId:p.facilityOccupant.id}:{}),
      retainedFirmId:p.retainedFirmId,level:p.level,project:p.project},to:{status:r.status,firmId:r.occupant?.id??null,...(r.facilityOccupant?{facilityId:r.facilityOccupant.id}:{}),
      retainedFirmId:r.retainedFirmId,level:r.level,project:r.project}});
   prior.delete(r.siteId);
  }
  if(prev){comparison.notObservedSiteIds=[...prior.keys()];changes.push(comparison);}
  frames.push(f);
 }
 const recordedRevisions=[...histories].map(([siteId,h])=>{
  const records=[...h.records.values()].sort((a,b)=>a.revision-b.revision),missingRanges=[];
  let next=1;
  for(const r of records){if(r.revision>next)missingRanges.push([next,r.revision-1]);next=r.revision+1;}
  if(next<=h.lastRevision)missingRanges.push([next,h.lastRevision]);
  return {siteId,lastObservedRevision:h.lastRevision,records,missingRanges};
 });
 return {scope:'Developer archive observed snapshots only; differences are not dated interim transitions or proof of demolition.',
  frames,changes,recordedRevisions};
}
