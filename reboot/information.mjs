const alive=p=>p&&!p.dead&&!p.departed;
export const facilityWard=f=>f?.outside?null:['livestock','grain','dairy','poultry','roots'].includes(f?.chain)?(f.stage===0?6:3):1;
export const postedQuote=f=>Math.max(40,Math.ceil((f.cash+120)/4));
export const isPosted=f=>!!f&&!f.closed&&!f.outside&&f.offered>=25&&(f.shares?.[f.owner]||0)>=25;
export function observeOffers(s,p,ward=p.locationWard??p.homeWard,source='observed public notice'){
 if(!alive(p)&&p.departed!==-1)return [];
 const seen=p.knownOffers??={};const recorded=[];
 for(const f of s.industry?.facilities||[]){
   if(!isPosted(f)||ward!==0&&ward!==facilityWard(f)&&source!=='regional newspaper')continue;
   seen[f.id]={facility:f.id,name:f.name,ward:facilityWard(f),quote:postedQuote(f),owner:f.owner,observedWeek:s.week,learnedWeek:s.week,source};recorded.push(f.id);
 }
 return recorded;
}
export const knowsOffer=(p,id)=>!!p.knownOffers?.[id];
export function observedOffer(p,id){return p.knownOffers?.[id]||null;}
export function chooseKnownSubscription(s,p){
 const entries=Object.values(p.knownOffers||{}).filter(e=>e.observedWeek===s.week&&e.owner!==p.id&&p.cash>=Math.ceil(e.quote*1.15)+40);
 return entries.sort((a,b)=>a.facility-b.facility)[0]||null;
}
export function validateKnownSubscription(s,p,f){
 const notice=observedOffer(p,f?.id);
 if(!notice||notice.observedWeek!==s.week)throw Error('Need a current public notice; consult the facility district or city hall');
 if(!isPosted(f)||notice.quote!==postedQuote(f)||notice.owner!==f.owner)throw Error('Public share notice changed; refresh before subscribing');
 return notice;
}
export function shareHouseholdOffers(s,p,q){
 if(!alive(p)||!alive(q)||p.id===q.id||!([p.partner,...p.parents||[],...p.children||[]].includes(q.id)))return 0;
 if(p.homeWard!==q.homeWard||p.locationWard!==q.locationWard)return 0;
 const seen=p.knownOffers??={};let added=0;
 for(const entry of Object.values(q.knownOffers||{})){
   if(seen[entry.facility]?.observedWeek>=entry.observedWeek)continue;
   seen[entry.facility]={...entry,learnedWeek:s.week,source:'household conversation',from:q.id};added++;
 }
 return added;
}
export function informationWeek(s){
 for(const p of s.people.filter(alive)){
   observeOffers(s,p);
   if(!p.rep&&p.lastCommute?.days>0&&p.lastCommute.week>=s.week-1)observeOffers(s,p,p.lastCommute.work,'workplace public notice');
 }
 for(const p of s.people.filter(alive))for(const id of new Set([p.partner,...p.parents||[],...p.children||[]].filter(x=>x!=null))){const q=s.people[id];if(q)shareHouseholdOffers(s,p,q);}
 if(s.week%13===0)for(const p of s.people.filter(p=>p.departed===-1&&!p.dead&&p.age>=18))observeOffers(s,p,null,'regional newspaper');
}
export function offerView(s,p){
 const entries=Object.values(p.knownOffers||{});
 return ['PUBLIC SHARE NOTICES · information actually acquired',...entries.map(e=>'['+e.facility+'] '+e.name+' · '+e.quote+'d quoted in week '+e.observedWeek+' · '+e.source+(e.from!=null?' from '+s.people[e.from]?.name:'')),...(entries.length?[]:['No notices recorded. Visit a facility district or city hall.'])].join('\n');
}

// Public signs expose a site's advertised type and last seen open state, never
// accounts, private stock, owners, staff or concealed activities.
const publicSigns={bread:'bakery',cloth:'textile mill',freight:'railway',tuition:'school'};
export function observeSiteSigns(s,p,ward=p.locationWard??p.homeWard){
 if(!alive(p)||ward==null)return [];
 const seen=p.knownSigns??={},recorded=[];
 for(const b of s.firms){
  if(!Object.hasOwn(publicSigns,b.market)||s.wards.findIndex(w=>w.name===b.ward)!==ward)continue;
  seen[b.id]={site:b.id,name:b.name,type:publicSigns[b.market],ward,open:!b.closed,observedWeek:s.week,observedUnit:s.clock?.units??(s.clock?.elapsed??0)*16};recorded.push(b.id);
 }
 return recorded;
}
export function signView(s,p,id=null){
 const signs=id==null?Object.values(p.knownSigns||{}):[p.knownSigns?.[id]].filter(Boolean);
 return ['PUBLIC SIGNS · last actually observed',...signs.map(x=>'['+x.site+'] '+x.name+' · '+x.type+' · '+(x.open?'open':'closed')+' · '+s.wards[x.ward]?.name+' · seen week '+x.observedWeek),...(!signs.length?['No recorded sign. Visit the district and observe its public frontage.']:[])].join('\n');
}
