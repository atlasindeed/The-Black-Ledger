import {PROCESSOR_PRIMARY_LIMIT,PROCESSOR_SECONDARY_LIMIT,PROCESSOR_RAW_PER_WORKER} from './industry-production-terms.mjs';
import {facilityWard} from './information.mjs';
// One conservative dated ward-level demand allocation. A real previous paid
// regional household portion is not a guaranteed sale, and no buyer is named.
// Ordinary physical stock, paid effort, actual demand and payments still clear.
export function planProcessorPrimary(s,sourceWeek=s.week-1){
 const byWard=new Map(),plans=new Map();if(!s.clock||sourceWeek<1)return plans;
 for(const c of s.industry?.chains||[]){
  if(!c.localRetail)continue;const f=s.industry.facilities[c.facilities.at(-1)],ward=facilityWard(f),w=s.wards[ward],prior=w?.production?.last;
  if(f.closed||!prior||prior.week!==sourceWeek||!(prior.regionalNamed>0)||(f.stock[c.main]||0)>0||c.limit<=PROCESSOR_PRIMARY_LIMIT)continue;
  const previousPaid=s.industry.journal.filter(r=>r.week===sourceWeek&&r.chain===c.id&&r.from===f.name&&r.item===c.main&&r.amount>0&&['household consumption','household provision stock','aggregate household consumption','outlet dispatch','local business supply'].includes(r.kind)).reduce((n,r)=>n+r.qty,0);
  // Only a genuinely sold-out previous primary shift justifies its extra
  // nominal capacity; a sparse or truncated journal safely leaves the cap.
  const priorWork=f.weeklyEffort||0,carrier=s.industry.facilities[c.facilities.at(-2)];
  const availableRaw=(f.stock[c.raw]||0)+(carrier.stock[c.raw]||0);
  const extra=Math.max(0,Math.min(c.limit-PROCESSOR_PRIMARY_LIMIT,Math.floor(priorWork*PROCESSOR_RAW_PER_WORKER)-PROCESSOR_PRIMARY_LIMIT-PROCESSOR_SECONDARY_LIMIT,availableRaw-PROCESSOR_PRIMARY_LIMIT-PROCESSOR_SECONDARY_LIMIT));
  if(previousPaid<PROCESSOR_PRIMARY_LIMIT||!extra)continue;
  const rows=byWard.get(ward)||[];rows.push({facility:f.id,chain:c.id,ward,sourceWeek,previousPaid,regionalPaid:prior.regionalNamed,maxExtra:extra,extra:0});byWard.set(ward,rows);
 }
 for(const [ward,rows]of byWard){let available=s.wards[ward].production.last.regionalNamed;rows.sort((a,b)=>a.facility-b.facility);
  while(available>0){let used=0;for(const r of rows){if(available>0&&r.extra<r.maxExtra){r.extra++;available--;used++;}}if(!used)break;}
  for(const r of rows)if(r.extra)plans.set(r.facility,{...r,primaryLimit:PROCESSOR_PRIMARY_LIMIT+r.extra});
 }
 return plans;
}
