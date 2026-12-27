import {outstandingFirmWages} from './standing-firm-claims.mjs';
import {developmentHolder} from './development-parcels.mjs';
import {initSpatialLayout} from './spatial-layout.mjs';
import {resign} from './careers.mjs';
import {event} from './actor-records.mjs';
// Finite authored physical shells. Occupancy is validated before a firm opens.
// No free new shells or silent eviction of retained titles.
const SITES_PER_WARD=8;
const key=(ward,n)=>'site:'+ward+':'+String(n).padStart(2,'0');
const transitions=(site,week,kind,firm,extra={})=>{
  site.revision++;
  site.transitions.push({week,kind,firm,...extra});
  if(site.transitions.length>24)site.transitions.shift();
};
export function initPropertySites(s){
  if(s.propertySites){initSpatialLayout(s);return s.propertySites;}
  // Fixed pre-existing commercial shells; their size/footprint remains an authored
  // presentation convention, not newly constructed physical property.
  const sites=s.wards.flatMap((w,ward)=>Array.from({length:SITES_PER_WARD},(_,n)=>{
    const id=key(ward,n);
    return {id,buildingId:'building:'+id.slice(5),ward:w.name,slot:n,level:1,occupant:null,project:null,revision:0,transitions:[]};
  }));
  s.propertySites={schema:1,migratedWeek:s.week,sites,unplaced:[]};
  const initial=s.firms.slice(0,14);
  for(const f of initial){
    const site=sites.find(x=>x.ward===f.ward&&x.occupant==null&&x.revision===0);
    if(!site)continue;
    // Migration retains known existing level but cannot recover historical place.
    site.level=f.asset?.level??1;
    site.priorFirm=f.id;
    site.occupant=f.closed?null:f.id;
    transitions(site,s.week,'baseline',f.id,{occupied:site.occupant!==null,level:site.level});
  }
  initSpatialLayout(s);
  return s.propertySites;
}
// One decision boundary for founders, owners, and autonomous entrants. A
// retained title reserves the shell even while its doors are closed. Legacy
// released premises can reuse a vacant shell; no occupied site is displaced.
export function retainedCommercialSite(s,b){
  return s.propertySites?.sites.find(x=>x.ward===b.ward&&
    (x.occupant===b.id||x.occupant===null&&x.priorFirm===b.id));
}
function commercialVacancies(s,ward,firmId,actorId=null,lawful=false){
  return (s.propertySites?.sites??[]).filter(x=>x.ward===ward&&x.occupant===null&&x.workshop==null&&!x.project&&
    (!x.development||x.development.released||x.development.assignedFirm===firmId||lawful&&actorId!=null&&developmentHolder(s,x)===actorId)&&
    (!s.premiseWorld?.enabled||x.priorFirm==null||x.priorFirm===firmId||!s.firms[x.priorFirm]?.premise));
}
export function availableCommercialSite(s,ward,firmId,actorId=null,lawful=false){
  const own=s.propertySites?.sites.find(x=>x.ward===ward&&x.occupant===firmId);
  if(own)return own;
  const vacancies=commercialVacancies(s,ward,firmId,actorId,lawful);
  return vacancies.find(x=>x.priorFirm===firmId)??vacancies.find(x=>x.development&&!x.development.released&&lawful&&actorId!=null&&developmentHolder(s,x)===actorId)??vacancies.find(x=>x.revision>0)??vacancies[0]??null;
}
export function occupiesCommercialSite(s,b){
  return !!s.propertySites?.sites.some(x=>x.ward===b.ward&&x.occupant===b.id);
}
export function claimCommercialSite(s,b,site=availableCommercialSite(s,b.ward,b.id)){
  if(!site||site.ward!==b.ward||!s.propertySites.sites.includes(site)||!(site.occupant===b.id||commercialVacancies(s,b.ward,b.id,b.owner,!b.illicit&&!b.house&&!b.corporate).includes(site)))throw Error('No available commercial premises in this ward');
  if(site.occupant!==b.id){
    site.occupant=b.id;site.priorFirm=b.id;
    if(site.development&&!site.development.released&&site.development.assignedFirm==null)site.development.assignedFirm=b.id;
    transitions(site,s.week,'occupied',b.id);
  }
  return site;
}
// A closure is not abandonment. Only the living sole title-holder may
// explicitly release an empty, settled site. Keep the enterprise, its money,
// ownership, and durable title history; transfer no other asset.
export function releasableCommercialSite(s,p,b){
  if(!s.premiseWorld?.enabled||s.people[p?.id]!==p||p.dead||p.departed||
     p.age<18||p.sick||b?.owner!==p.id||b.corporate||b.shares?.[p.id]!==100||
     !b.closed||!b.premise||b.premise.retirement||b.asset?.project||b.contract||b.repairDebt>0||outstandingFirmWages(b)>0||
     s.wards[p.locationWard]?.name!==b.ward||
     Object.values(b.stock||{}).some(q=>q>0)||(b.loaves||0)>0||
     (b.freight||[]).some(d=>d.qty>0)||s.crossings.some(c=>c.firm===b.id))return null;
  const site=retainedCommercialSite(s,b);
  return site&&site.occupant===null&&!site.project?site:null;
}
export function releaseCommercialSite(s,p,b,site=releasableCommercialSite(s,p,b),successorFirm=null){
  if(!site||releasableCommercialSite(s,p,b)!==site)throw Error('Need sole local title and empty settled premises');
  b.premise.retirement={week:s.week,unit:s.clock.units,siteId:site.id,owner:p.id,successorFirm};
  b.premise.siteId=null;delete b.premise.listing;
  site.priorFirm=null;
  if(site.development){if(successorFirm!=null)site.development.assignedFirm=successorFirm;else site.development.released=true;}
  transitions(site,s.week,'title-released',b.id,{owner:p.id,successorFirm});
  return site;
}
export function syncPropertySites(s){
  const state=initPropertySites(s),sites=state.sites;
  // Complete a previously recorded, real funded project before any occupancy change.
  for(const site of sites){
    const p=site.project;
    if(p){
      const b=s.firms[p.firm],contract=s.industry?.facilities?.[p.contract]?.construction;
      if(contract?.completed!=null&&contract.remainingDays===0&&b?.asset?.level>p.startLevel){
        site.level=Math.min(3,site.level+(b.asset.level-p.startLevel));
        transitions(site,s.week,'expansion-completed',p.firm,{contract:p.contract,level:site.level});
        site.project=null;
      }else if(contract?.cancelled!=null||!b?.asset?.project||b.asset.project.contract!==p.contract){
        transitions(site,s.week,'works-ended',p.firm,{contract:p.contract});
        site.project=null;
      }
    }
    if(site.occupant!==null){
      const f=s.firms[site.occupant];
      if(!f||f.closed||f.ward!==site.ward){
        transitions(site,s.week,'vacated',site.occupant);
        site.priorFirm=site.occupant;site.occupant=null;
      }
    }
  }
  const occupied=new Set(sites.filter(x=>x.occupant!==null).map(x=>x.occupant));
  state.unplaced=s.firms.filter(b=>b.closed&&b.closureReason==='no physical premises'&&!retainedCommercialSite(s,b)).map(b=>b.id);
  for(const b of s.firms){
    if(b.closed||occupied.has(b.id))continue;
    const site=availableCommercialSite(s,b.ward,b.id);
    if(!site){
      // Older saves could contain an operating firm without a mapped shell.
      // Preserve the account and its stock; relinquish the operating role.
      // Reopening requires an actual available site and the ordinary capital.
      state.unplaced.push(b.id);
      b.closed=4;b.sales=0;b.closureReason='no physical premises';
      for(const p of s.people.filter(p=>p.job===b.id))resign(s,p,'no physical premises');
      event(s,b.name+' suspended: no physical premises','closure',[b.owner],
        {firm:b.id,reason:b.closureReason,receipts:0,cash:b.cash});
      continue;
    }
    claimCommercialSite(s,b,site);occupied.add(b.id);
  }
  for(const site of sites){
    const b=s.firms[site.occupant];
    const p=b?.asset?.project;
    const c=p?.contract!=null?s.industry?.facilities?.[p.contract]?.construction:null;
    if(!site.project&&p?.kind==='expand'&&c&&c.cancelled==null&&c.completed==null){
      site.project={firm:b.id,contract:p.contract,startLevel:b.asset.level};
      transitions(site,s.week,'works-funded',b.id,{contract:p.contract});
    }
  }
  return state;
}
