// Developer-only read-only review of actual non-illicit dormant commercial holdings.
// This is observational, not a recommendation to dispossess owners.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {releasableCommercialSite} from '../reboot/property-sites.mjs';
for(const path of process.argv.slice(2)){
 const bytes=readFileSync(path),s=JSON.parse(bytes);
 const held=s.propertySites.sites.filter(x=>x.occupant===null&&x.priorFirm!=null&&s.firms[x.priorFirm]?.premise?.siteId===x.id&&!s.firms[x.priorFirm].premise.retirement);
 const items=held.filter(site=>s.firms[site.priorFirm].illicit===false).map(site=>{
  const b=s.firms[site.priorFirm],p=s.people[b.owner],reasons=[];
  if(!p||p.dead||p.departed)reasons.push('no living owner');
  if(!p?.rep)reasons.push('not detailed');
  if(p?.age<18)reasons.push('minor');
  if(p?.sick)reasons.push('ill');
  if(b.corporate)reasons.push('corporate');
  if(b.shares?.[p?.id]!==100)reasons.push('not sole title');
  if(p&&s.wards[p.locationWard]?.name!==b.ward)reasons.push('owner not local');
  if(Object.values(b.stock||{}).some(q=>q>0)||(b.loaves||0)>0||(b.freight||[]).some(d=>d.qty>0))reasons.push('stock or freight');
  if(b.asset?.project||b.contract||b.repairDebt>0||s.crossings.some(c=>c.firm===b.id))reasons.push('obligations');
  return {site:site.id,firm:b.id,market:b.market,ownerId:p?.id,shares:b.shares,listed:!!b.premise.listing,lastReview:b.premise.ownerReview??null,
   eligibleAtRecordedMoment:!!releasableCommercialSite(s,p,b),reasons};
 });
 const counts={};for(const r of items)for(const k of r.reasons)counts[k]=(counts[k]||0)+1;
 console.log(JSON.stringify({sha256:createHash('sha256').update(bytes).digest('hex'),week:s.week,allRetainedVacant:held.length,ordinary:items.length,eligibleNow:items.filter(r=>r.eligibleAtRecordedMoment).length,listed:items.filter(r=>r.listed).length,reviewed:items.filter(r=>r.lastReview).length,counts,items}));
}
