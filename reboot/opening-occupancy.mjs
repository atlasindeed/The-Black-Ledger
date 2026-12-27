// Explicit fresh-world occupancy, not a property title, paid lease or mesh.
const alive=p=>p&&!p.dead&&!p.departed;
const local=(s,p,w)=>alive(p)&&s.people[p.id]===p&&p.homeWard===w;
const unknown=p=>p.residence==null||p.residence.kind==='unrecorded';
function legalChild(p,q){return p?.children?.includes(q.id)&&q?.parents?.includes(p.id);}
// Rank the actual eligible households deterministically by the campaign seed,
// authored unit identity and candidate identity, not by a hardcoded resident.
function anchorRank(s,d,p){
 let h=(s.seed^Math.imul(p.id+1,0x85ebca6b))>>>0;
 for(const c of d.id)h=Math.imul(h^c.charCodeAt(0),0x01000193)>>>0;
 return h;
}
function householdRows(s,d,anchor){
 if(!local(s,anchor,d.ward)||anchor.age<18||!unknown(anchor))throw Error('Need an actual adult local anchor without assigned lodging');
 const rows=[{person:anchor.id,relation:'anchor',residence:'authored-unit'}];
 const append=(q,relation)=>{
  if(rows.some(r=>r.person===q.id))return;
  if(!local(s,q,d.ward))throw Error('A household member is not in the authored home ward');
  if(!unknown(q)&&!(q.residence?.kind==='family'&&q.residence.host===anchor.id))throw Error('Do not replace recorded lodging');
  rows.push({person:q.id,relation,residence:unknown(q)?'authored-unit':'existing-family',...(unknown(q)?{}:{host:anchor.id})});
 };
 if(d.include.includes('partner')){
  const q=s.people[anchor.partner];if(!local(s,q,d.ward)||q.age<18||q.partner!==anchor.id)throw Error('Need reciprocal adult spouse in this authored ward');append(q,'reciprocal spouse');
 }
 if(d.include.includes('minor-children'))for(const q of s.people.filter(q=>alive(q)&&q.age<18&&legalChild(anchor,q)))append(q,'legal minor child');
 for(const q of s.people.filter(q=>alive(q)&&q.residence?.kind==='family'&&q.residence.host===anchor.id)){
  if(!d.include.includes('recorded-family-lodgers'))throw Error('Existing family lodgers must be included rather than displaced');
  if(!legalChild(anchor,q)&&!(anchor.partner===q.id&&q.partner===anchor.id))throw Error('Existing family lodging lacks this declared relationship');
  append(q,'recorded family lodging');
 }
 // If the other spouse is the recorded host, choose that host as anchor
 // rather than silently omitting their already authorized lodgers.
 if(s.people.some(q=>alive(q)&&q.residence?.kind==='family'&&q.residence.host!==anchor.id&&rows.some(r=>r.person===q.residence.host)))throw Error('Choose the recorded family lodging host as household anchor');
 if(rows.length>d.capacity)throw Error('Authored household exceeds unit capacity');
 if(d.anchorRule&&rows.length<d.anchorRule.minimumMembers)throw Error('No eligible household meets the minimum family size');
 return rows;
}
export function enableOpeningOccupancy(s,definitions){
 if(s.week!==1||s.clock?.units!==0||s.openingOccupancy||Object.keys(s.social?.rooms??{}).length)throw Error('Author occupancy only in a fresh campaign');
 if(!Array.isArray(definitions)||!definitions.length)throw Error('Declare opening occupancy units');
 const ids=new Set(),members=new Set(),resolved=new Map();
 for(const d of definitions){
  const explicit=Number.isSafeInteger(d?.anchor),rule=d?.anchorRule;
  if(!d||Object.keys(d).some(k=>!['id','ward','capacity','anchor','anchorRule','include'].includes(k))||typeof d.id!=='string'||!/^opening-unit:[a-z0-9-]+$/.test(d.id)||ids.has(d.id)||!Number.isSafeInteger(d.ward)||!s.wards[d.ward]||!Number.isSafeInteger(d.capacity)||d.capacity<1||explicit===!!rule||Object.hasOwn(d,'anchor')&&!explicit||rule&&(!rule||Object.keys(rule).some(k=>k!=='minimumMembers')||!Number.isSafeInteger(rule.minimumMembers)||rule.minimumMembers<2||rule.minimumMembers>d.capacity)||!Array.isArray(d.include)||new Set(d.include).size!==d.include.length||d.include.some(x=>!['partner','minor-children','recorded-family-lodgers'].includes(x)))throw Error('Invalid authored opening unit');
  ids.add(d.id);
 }
 const reserve=(d,anchor,rows)=>{
  for(const r of rows){if(members.has(r.person))throw Error('Duplicate opening household member');members.add(r.person)}
  resolved.set(d.id,{id:d.id,ward:d.ward,capacity:d.capacity,anchor:anchor.id,openingMembers:rows,provider:null,physicalSiteId:null,title:null,rent:null,...(d.anchorRule?{selection:{kind:'seeded eligible household',minimumMembers:d.anchorRule.minimumMembers}}:{})});
 };
 // Explicit fixtures reserve their real families first. Rule-only definitions
 // then choose from remaining eligible households in declared unit order.
 for(const d of definitions.filter(d=>Number.isSafeInteger(d.anchor))){const anchor=s.people[d.anchor];reserve(d,anchor,householdRows(s,d,anchor));}
 for(const d of definitions.filter(d=>d.anchorRule)){
  const ranked=s.people.filter(p=>local(s,p,d.ward)&&p.age>=18&&unknown(p)&&!members.has(p.id)).sort((a,b)=>anchorRank(s,d,a)-anchorRank(s,d,b)||a.id-b.id);
  let accepted=false;
  for(const anchor of ranked){
   let rows;try{rows=householdRows(s,d,anchor)}catch{continue}
   if(rows.some(r=>members.has(r.person)))continue;
   reserve(d,anchor,rows);accepted=true;break;
  }
  if(!accepted)throw Error('No eligible distinct household for '+d.id);
 }
 const units=definitions.map(d=>resolved.get(d.id));
 // Validate every unit before any resident is changed.
 for(const u of units)for(const r of u.openingMembers)if(r.residence==='authored-unit')s.people[r.person].residence={kind:'authored-unit',unitId:u.id};
 s.openingOccupancy={version:1,week:1,units};
 return s;
}
// Adoption records a real change of legal household, not admission to a
// new physical room. End only the old authored right, preserving its roster.
export function releaseOpeningOccupancyForAdoption(s,p){
 const u=s.openingOccupancy?.units.find(u=>u.openingMembers.some(r=>r.person===p.id));
 const member=u?.openingMembers.find(r=>r.person===p.id);
 if(!member||s.people[p.id]!==p)return null;
 const matching=member.residence==='authored-unit'&&p.residence?.kind==='authored-unit'&&p.residence.unitId===u.id
  ||member.residence==='existing-family'&&p.residence?.kind==='family'&&p.residence.host===member.host;
 if(!matching)return null;
 p.residence={kind:'unrecorded'};
 return u.id;
}
export function currentOpeningOccupancy(s,p){
 if(!alive(p)||s.people[p.id]!==p)return null;
 for(const u of s.openingOccupancy?.units??[]){
  const r=u.openingMembers.find(x=>x.person===p.id);if(!r||p.homeWard!==u.ward)continue;
  const direct=p.residence?.kind==='authored-unit'&&p.residence.unitId===u.id&&r.residence==='authored-unit';
  const host=s.people[r.host],family=r.residence==='existing-family'&&p.residence?.kind==='family'&&p.residence.host===r.host&&alive(host)&&host.homeWard===u.ward&&host.residence?.kind==='authored-unit'&&host.residence.unitId===u.id;
  if(direct||family)return u;
 }
 return null;
}
export function openingOccupancyView(s,p){
 const u=currentOpeningOccupancy(s,p);if(!u)return null;
 return {unitId:u.id,ward:u.ward,capacity:u.capacity,members:u.openingMembers.filter(r=>currentOpeningOccupancy(s,s.people[r.person])===u).map(r=>r.person),title:null,rent:null,physicalSiteId:null};
}
export function verifyOpeningOccupancy(s){
 if(!s.openingOccupancy){if(s.people.some(p=>alive(p)&&p.residence?.kind==='authored-unit'))throw Error('Missing authored occupancy register');return true;}
 const a=s.openingOccupancy;if(a.version!==1||a.week!==1||!Array.isArray(a.units)||!a.units.length)throw Error('Invalid opening occupancy register');
 const ids=new Set(),people=new Set();
 for(const u of a.units){
  if(!/^opening-unit:[a-z0-9-]+$/.test(u.id)||ids.has(u.id)||!Number.isSafeInteger(u.ward)||!s.wards[u.ward]||!Number.isSafeInteger(u.capacity)||u.capacity<1||!Array.isArray(u.openingMembers)||u.openingMembers.length>u.capacity||!u.openingMembers.length||u.provider!==null||u.title!==null||u.rent!==null||u.physicalSiteId!==null||u.openingMembers[0].person!==u.anchor)throw Error('Invalid opening occupancy unit');
  if(u.selection&&(u.selection.kind!=='seeded eligible household'||!Number.isSafeInteger(u.selection.minimumMembers)||u.selection.minimumMembers<2||u.selection.minimumMembers>u.openingMembers.length))throw Error('Invalid authored household selection');
  ids.add(u.id);const anchor=s.people[u.anchor];if(!anchor)throw Error('Unknown opening household anchor');
  for(const r of u.openingMembers){
   const p=s.people[r.person];if(!p||people.has(r.person)||!['anchor','reciprocal spouse','legal minor child','recorded family lodging'].includes(r.relation)||((r.relation==='anchor')!==(r.person===u.anchor))||!['authored-unit','existing-family'].includes(r.residence)||r.residence==='existing-family'&&r.host!==u.anchor)throw Error('Invalid or duplicate opening occupant');
   const kin=r.relation==='anchor'?r.person===u.anchor:r.relation==='reciprocal spouse'?anchor?.marriages?.includes(p.id)&&p.marriages?.includes(anchor.id):['legal minor child','recorded family lodging'].includes(r.relation)&&legalChild(anchor,p);
   // Legal parentage can be superseded by a later adoption. Only active
   // direct initial evidence is validated against immutable opening linkage
   // when the registry is created; a changed legal relation must not erase history.
   if(!kin&&s.week===1&&s.clock?.units===0)throw Error('Invalid recorded opening relationship');
   people.add(r.person);
  }
 }
 for(const p of s.people.filter(alive))if(p.residence?.kind==='authored-unit'&&!currentOpeningOccupancy(s,p))throw Error('Unregistered authored residence');
 return true;
}
