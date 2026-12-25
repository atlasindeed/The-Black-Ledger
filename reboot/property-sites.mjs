import {initSpatialLayout} from './spatial-layout.mjs';
// Experimental spatial register. Finite authored slots, not a surveyed city or legal title.
// No movement, rent, contracts, founding, closure, or money mutation.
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
  state.unplaced=[];
  for(const b of s.firms){
    if(b.closed||occupied.has(b.id))continue;
    // A closed title still reserves its own physical shell. Reuse requires
    // an unreserved site or the same firm reopening its retained title.
    const vacancies=sites.filter(x=>x.ward===b.ward&&x.occupant===null&&!x.project&&
      (!s.premiseWorld?.enabled||x.priorFirm==null||x.priorFirm===b.id||!s.firms[x.priorFirm]?.premise));
    // Reopen on same vacant former site where available; otherwise a previously
    // occupied shell can be reused. No new shell is magically created.
    const site=vacancies.find(x=>x.priorFirm===b.id)??vacancies.find(x=>x.revision>0)??vacancies[0];
    if(!site){state.unplaced.push(b.id);continue;}
    site.occupant=b.id;site.priorFirm=b.id;occupied.add(b.id);
    transitions(site,s.week,'occupied',b.id);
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
