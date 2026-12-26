// Public, dated count of actual local funded shopping searches. These are
// expressions of interest, not orders, payments, private cash or guarantees.
export function recordProvisionSearch(s,p,ward,unit){
 const w=s.wards[ward];if(!w||p.lastProvisionSearch?.week===s.week)return null;
 const r={week:s.week,ward,unit,kind:'funded local search',status:'no available local serving'};
 const list=w.provisionSearchCurrent?.week===s.week?w.provisionSearchCurrent:{week:s.week,actors:[]};
 if(list.actors.includes(p.id))throw Error('Duplicate local food search');
 list.actors.push(p.id);w.provisionSearchCurrent=list;p.lastProvisionSearch=r;return r;
}
export function resolveProvisionSearch(s,p,ward,owned=false){
 const r=p.lastProvisionSearch;if(r?.week!==s.week||r.status!=='no available local serving')return;
 r.status=owned?'resolved by own provision':ward===r.ward?'purchased locally later':'purchased elsewhere';
}
export function publishProvisionSearches(s){
 for(const w of s.wards){const r=w.provisionSearchCurrent;if(r?.week===s.week-1){
  const matching=[...new Set(r.actors)].map(id=>s.people[id]).filter(p=>p&&!p.dead&&!p.departed&&p.lastProvisionSearch?.week===r.week);
  // A later local sale is already visible through actual receipts, and an
  // own-provision resolution is not a paid market opportunity.
  w.provisionSearchPublished={week:r.week,count:matching.filter(p=>['no available local serving','purchased elsewhere'].includes(p.lastProvisionSearch.status)).length};
  delete w.provisionSearchCurrent;
 }}
}
export function publishedProvisionSearchCount(s,ward){
 const r=s.wards[ward]?.provisionSearchPublished;return r?.week===s.week-1?r.count:0;
}
