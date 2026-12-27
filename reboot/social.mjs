import {currentOpeningOccupancy} from './opening-occupancy.mjs';
import { recordMunicipalPayment, releaseMunicipalRoom } from './municipal-tenure.mjs';
import { related, genderOf } from './genealogy.mjs';
import {outfitView,wardrobeAppearance} from './wardrobe.mjs';
// General social encounters and household decisions. Fictional game values, not real-world advice.
import { Rng } from './vendor/rng.mjs';
import { calendar, forced, isOccupied, clockUnits } from './action-time.mjs';
import {venueAt,PUBLIC_VENUES} from './action-time.mjs';
import { pay } from './market.mjs';
import {marry} from "./lives.mjs";
import {bond, event} from "./actor-records.mjs";
import { resign } from './careers.mjs';
export const venues=['market','garden','reading-room'];
const hobbies=['books','gardening','drawing','music','conversation','walking','work and trade','community affairs'];
const alive=p=>p&&!p.dead&&!p.departed;
const relationKey=(a,b)=>[a.id,b.id].sort((x,y)=>x-y).join(':');
function rngFor(s,id,salt=0){return new Rng((s.healthSeed??s.seed)^Math.imul(id+1,0x9e3779b1)^salt);}
export function initSocial(s){s.social??={location:'street',relations:{},invitations:[]};s.social.rooms??={};const p=s.people[s.playerId];if(p&&!p.dead&&!p.departed)p.residence??={kind:'unrecorded'};return s;}
export function foundFamilies(s){
  // Existing legal firms already have owners; their real family connections give rise to wealth.
  for(const [a,b,k,an,bn,kn] of [[11,12,18,50,48,21],[13,14,16,52,49,22]]){
    const p=s.people[a],q=s.people[b],child=s.people[k];
    p.age=an;q.age=bn;child.age=kn;
    p.partner=b;q.partner=a;p.children=[k];q.children=[k];child.parents=[a,b];child.biologicalParents=[a,b];
    child.gender='woman';child.residence={kind:"family",host:a};
    // The child has personal savings but no inherited title while parents live.
  }
  s.people[0].age=18;s.people[0].gender='man';s.people[0].residence={kind:"street"};
}
export function gender(p){return genderOf(p);}
export function ownWorth(s,p){return p.cash+savingsBalance(s,p)+s.firms.reduce((n,b)=>n+(b.corporate?0:Math.floor((b.shares[p.id]||0)*(b.cash+2*b.land+100*(b.asset?.level||1))/100)),0);}
const parentIds=p=>(p.parents||[]);
export function socialClass(s,p){
  const relatives=[...new Set([...parentIds(p),p.partner,p.residence?.kind==="family"?p.residence.host:null])].filter(id=>id!=null&&!p.estrangedFrom?.includes(id));
  const wealth=ownWorth(s,p)+relatives.reduce((n,id)=>{const q=s.people[id];return n+(alive(q)&&!q.excludedChildren?.includes(p.id)?ownWorth(s,q):0);},0);
  if(wealth>=950)return 'wealthy';if(wealth>=150)return 'middle';if(p.job!=null||wealth>=20)return 'working';return 'destitute';
}
const ranks={destitute:0,working:1,middle:2,wealthy:3};
export function known(p,q){return !!q&&(q.id===p.id||Object.hasOwn(p.trust||{},q.id)||p.partner===q.id||(p.parents||[]).includes(q.id)||(p.children||[]).includes(q.id));}
export function personality(s,p){const r=rngFor(s,p.id,0x85e0a);return {gender:gender(p),hobby:hobbies[r.int(0,hobbies.length-1)],charm:r.next(), independence:r.next(), preference:r.next()<.94?'opposite':'any'};}
export function venueFor(s,p){
  if(!alive(p)||!p.rep||p.age<18||p.sick||(p.schedule&&forced(p)))return null;
  const {dayUnit}=calendar(s);if(dayUnit<24||dayUnit>=88||isOccupied(p,clockUnits(s)))return null;
  // Presence comes from the actual completed movement, not the venue preference.
  const a=p.schedule,now=clockUnits(s),publicVenue=venueAt(p.locationWard);
  const present=(a?.current?.action==='leisure'&&a.current.venue===publicVenue)||(a?.last?.action==='leisure'&&a.last.unit===now&&a.last.venue===publicVenue);
  return present?publicVenue:null;
}
function check(ok,msg){if(!ok)throw Error(msg);}
export function available(s,p){const player=s.people[s.playerId];return !!venueFor(s,p)&&p.locationWard===player.locationWard;}
function affinity(s,a,b){
  const pa=personality(s,a),pb=personality(s,b);
  if(pa.preference==='opposite'&&pa.gender===pb.gender)return 0;
  const r=rngFor(s,Math.imul(a.id+17,7919)^Math.imul(b.id+23,104729),0x7d76);
  return Math.min(1,.18+.48*r.next()+.18*pb.charm+(pa.hobby === pb.hobby ? .13 : .03)+.13*pa.independence);
}
function relation(s,a,b){return s.social.relations[relationKey(a,b)];}
function ensureRelation(s,a,b){return (s.social.relations[relationKey(a,b)]??={a:a.id,b:b.id,status:'acquainted',attachment:0,lastDay:0,opinions:{}});}
export function visiblePeople(s,p){return s.people.filter(q=>q.rep&&alive(q)&&q.age>=18&&(known(p,q)||venueFor(s,q)===s.social.location&&q.locationWard===p.locationWard));}
// Profiles are actor-acquired records, not a live view of an absent person's
// wealth, work, family or availability. Existing public dress cues are
// rendered as impressions, never assertions of actual private finances.
function profilePresent(s,p,q){
  return s.people[p?.id]===p&&s.people[q?.id]===q&&alive(p)&&p.id!==q.id&&q.locationWard===p.locationWard&&!!venueFor(s,q);
}
function publicAppearance(s,q){
  const cls=socialClass(s,q); // existing public anonymous dress depiction
  const visible=wardrobeAppearance(s,q).map(x=>x.label);
  return {ageBand:q.age<30?'young adult':q.age<55?'adult':'older adult',gender:gender(q),
    dress:cls==='wealthy'?'well dressed':cls==='destitute'?'threadbare clothes':'ordinary clothes',
    ...(visible.length?{visibleAttire:visible}:{})};
}
function appearanceText(a){return a.ageBand+' '+a.gender+', '+a.dress+(a.dress==='well dressed'?' (appears wealthy)':'')+(a.visibleAttire?.length?' · wearing '+a.visibleAttire.join(', '):'');}
function profileRelation(s,p,q){
  const r=relation(s,p,q);if(!r)return '';
  return ' · '+r.status+(['courting','married'].includes(r.status)?(r.attachment>=85?' · deeply attached':r.attachment>=65?' · strongly attached':r.attachment>=35?' · growing affection':' · early courtship'):'');
}
function contactImpression(s,p,q){
  // Existing encounter feedback, recorded only after a real meeting. It
  // expresses an impression, not consent, a private trait score or a promise.
  const fit=affinity(s,q,p),yours=affinity(s,p,q);
  const outfit=outfitView(s,q),venue=venueFor(s,q),attire=outfit.slots.length?(venue==='reading-room'&&outfit.formality>=65?'formal-looking attire':venue==='market'&&outfit.comfort>=65?'practical-looking attire':'distinctive recorded clothing'):null;
  return {interest:p.partner===q.id?'spouse':(p.parents||[]).includes(q.id)||(p.children||[]).includes(q.id)?'family contact':fit>=.48?'seems interested':fit>=.39?'friendly but uncertain':'no apparent romantic interest',
    impression:yours>=.48?'intriguing':'ordinary acquaintance',...(attire?{attire}:{})};
}
const contactKinds=new Set(['meet','visit','court','gift','meal','familyvisit','askfamily','reconcile','marry','elope']);
export function prepareProfileEncounter(s,p,participants,kind){
  const pending=[];if(!contactKinds.has(kind)||s.people[p?.id]!==p||!alive(p)||p.age<18)return pending;
  for(const id of participants){
    const q=s.people[id];
    if(!q||q.age<18||!profilePresent(s,p,q))continue;
    // Called only after the game has accepted an actual ordinary encounter.
    // The other participant has the same permission to remember it.
    for(const [observer,subject] of [[p,q],[q,p]]){
      const prior=observer.knownProfiles?.[subject.id];
      const record={id:subject.id,name:subject.name,observedWeek:s.week,observedUnit:clockUnits(s),source:kind,
        appearance:publicAppearance(s,subject),...contactImpression(s,observer,subject)};
      // The former introductory family card disclosed immediate family names.
      // Capture those as historical conversational names, never current
      // wealth, residence, vital status, or further family-member details.
      if(kind==='meet'||observer===p&&['familyvisit','askfamily','reconcile'].includes(kind)&&id===participants[0]){
        record.parents=parentIds(subject).map(id=>({id,name:s.people[id]?.name??'Unknown relative'}));
        record.familyObservedWeek=s.week;record.familyObservedUnit=clockUnits(s);
      }else if(prior?.parents){record.parents=prior.parents.map(x=>({...x}));record.familyObservedWeek=prior.familyObservedWeek;record.familyObservedUnit=prior.familyObservedUnit;}
      pending.push({observer:observer.id,subject:subject.id,record});
    }
  }
  return pending;
}
export function completeProfileEncounter(s,pending,expectedUnit){
  // The normal action must actually finish; no extra clock action or passive
  // weekly acquisition. At a death boundary a surviving observer may retain
  // the interaction that completed just before the settlement.
  if(clockUnits(s)!==expectedUnit)return;
  for(const {observer,subject,record} of pending){
    const p=s.people[observer];if(alive(p))(p.knownProfiles??={})[subject]=record;
  }
}
function knownIdentity(p,q){
  const rec=p.knownProfiles?.[q.id];if(rec)return {name:rec.name,rec};
  // Explicitly offered work records retain a name already acquired in a
  // real conversation. A legacy trust bit alone cannot restore that name.
  const offered=(p.dutyRecords??[]).filter(r=>r.employer===q.id&&(r.disclosed===true||r.offeredUnit!=null)&&r.employerName).at(-1);
  return {name:offered?.employerName??'Known contact #'+q.id,rec:null};
}
function recordedWork(p,q){
  const offered=(p.dutyRecords??[]).filter(r=>r.employer===q.id&&(r.disclosed===true||r.offeredUnit!=null)&&typeof r.firmName==='string').at(-1);
  return offered?'work discussed at '+offered.firmName+' (recorded offer, earlier encounter)':'occupation not recorded';
}
export function profileContacts(s,p){
  if(s.people[p?.id]!==p||!alive(p))return [];
  return s.people.filter(q=>q&&q.id!==p.id&&(p.knownProfiles?.[q.id]||known(p,q)||profilePresent(s,p,q)));
}
export function profileProjection(s,p,q){
  if(s.people[p?.id]!==p||s.people[q?.id]!==q||!alive(p))return null;
  const present=profilePresent(s,p,q),identified=!!p.knownProfiles?.[q.id]||known(p,q);
  if(!identified)return present?{id:q.id,present:true,identified:false,appearance:publicAppearance(s,q)}:null;
  const {name,rec}=knownIdentity(p,q);
  return {id:q.id,identified:true,present,name,
    ...(rec?{lastKnown:{source:rec.source,week:rec.observedWeek,unit:rec.observedUnit,appearance:{...rec.appearance},interest:rec.interest,impression:rec.impression}}:{}),
    ...(present?{appearance:publicAppearance(s,q)}:{}),work:recordedWork(p,q),
    relationship:profileRelation(s,p,q)};
}
export function shortProfile(s,p,q){
  const v=profileProjection(s,p,q);if(!v)return 'Person not known or present';
  if(!v.identified)return 'unintroduced '+appearanceText(v.appearance);
  const old=v.lastKnown;
  return v.name+' · '+(v.appearance?appearanceText(v.appearance):old?appearanceText(old.appearance):'appearance not recorded')+
    ' · '+v.work+(old?' · last known from '+old.source+' in week '+old.week+', unit '+old.unit+' · '+old.interest+' · your impression: '+old.impression:' · no acquired profile details')+
    v.relationship+' · '+(v.present?'available now':'not currently in sight');
}
export function socialView(s,p){return ['SOCIAL PLACES · '+(venueAt(p.locationWard)??'street')+' · '+calendar(s).label,'Go to: '+venues.join(', '),'Present now / known adults:',...profileContacts(s,p).map(q=>'['+q.id+'] '+shortProfile(s,p,q)),...s.social.invitations.filter(x=>x.to===p.id&&!x.closed).map(x=>'Invitation from contact ['+x.from+']'+(p.knownProfiles?.[x.from]?' '+p.knownProfiles[x.from].name:''))].join('\n');}
export function familyView(s,p,q){
  check(s.people[p?.id]===p&&s.people[q?.id]===q&&alive(p)&&(known(p,q)||p.knownProfiles?.[q.id]),'Meet that adult first');
  const {name,rec}=knownIdentity(p,q),r=relation(s,p,q),parents=rec?.parents??[];
  const ids=new Set([...parents.map(x=>x.id),...Object.keys(r?.opinions??{}).map(Number)]);
  const lines=[name+' · '+(rec?.parents?'last known family conversation (week '+rec.familyObservedWeek+', unit '+rec.familyObservedUnit+')':'family details not recorded')];
  for(const id of ids){
    const who=parents.find(x=>x.id===id)?.name??p.knownProfiles?.[id]?.name??'Relative #'+id;
    const opinion=r?.opinions?.[id];
    lines.push('['+id+'] '+who+' · '+(opinion?.approved===false?'opposes the match':opinion?.approved===true?'supports the match':'opinion unknown'));
  }
  if(!ids.size)lines.push('Family opinion unknown (no acquired relative records)');
  if(p.familyKnowledge?.includes(q.id))lines.push('Family research recorded; use familytree for the existing family record.');
  return lines.join('\n');
}
export function reached(s,p,q){const r=relation(s,p,q);return !!r&&r.status==='courting';}
export function onVisit(s,p,q){const r=relation(s,p,q);if(!r||!['courting','married'].includes(r.status)||r.lastDay===calendar(s).day)return;r.lastDay=calendar(s).day;r.attachment=Math.min(100,r.attachment+Math.round(7+10*Math.min(affinity(s,p,q),affinity(s,q,p))));event(s,p.name+' and '+q.name+' grew closer during their visit','courtship',[p.id,q.id],{stage:'shared time'});}
function couple(s,p,q){check(alive(q)&&p!==q&&p.age>=18&&q.age>=18&&known(p,q)&&q.rep,'Meet an adult first');}
const kin=(s,p,q)=>related(s,p,q);
function askPartner(s,p,q){couple(s,p,q);check(!kin(s,p,q),"Close family relationships cannot be courtship");check(p.partner==null&&q.partner==null,'Both adults must be free to court');}
function familyMembers(s,q){return parentIds(q).map(id=>s.people[id]).filter(alive);}
export function socialParticipants(s,cmd,p,arg){const q=s.people[Number(arg)];
  if(['meet','visit','court','gift','meal','marry','elope'].includes(cmd)&&q)return [q.id];
  if(['familyvisit','askfamily','reconcile'].includes(cmd)&&q)return [q.id,...familyMembers(s,q).map(x=>x.id)];
  return [];
}
function askOpinions(s,p,q){const r=ensureRelation(s,p,q);for(const k of familyMembers(s,q)){
  const gap=Math.max(ranks[socialClass(s,q)],ranks[socialClass(s,k)])-ranks[socialClass(s,p)];
  const score=5*(k.trust?.[p.id]||0)-Math.max(0,gap)*18+(p.school?8:0)+(p.job!=null?8:0)-(p.record||0)*3+Math.round((k.traits?.pride??.4)*-10);
  const approved=score>=0;r.opinions[k.id]={approved,score,week:s.week};event(s,k.name+(approved?' supported ':' opposed ')+p.name+' and '+q.name+' as a match','family opinion',[p.id,q.id,k.id],{approved,reason:approved?'personal and household standing':gap>0?'class and security concerns':'family reservations'});
}return r;}
export function socialAction(s,p,cmd,arg,extra){
  const q=s.people[Number(arg)];
  if(cmd==='researchfamily'){check(q&&(known(p,q)||s.firms.some(b=>b.owner===q.id||b.shares?.[q.id]>0))&&s.social.location==='reading-room','Identify a contact or registered proprietor and consult records at the reading room');p.familyKnowledge??=[];if(!p.familyKnowledge.includes(q.id))p.familyKnowledge.push(q.id);event(s,p.name+' researched '+q.name+'\'s family records','family research',[p.id,q.id]);return true;}
  if(cmd==='rentroom'){
    check(!arg&&p.residence?.kind!=="rented"&&Object.keys(s.social.rooms).length<12,"No new lodging available");
    check(!s.municipalTenure,'Registered room admission requires the shared timed actor action');
    const q=s.people[p.partner], own=Math.min(p.cash,8), contribution=8-own;
    if(contribution)check(alive(q)&&q.cash>=contribution&&(relation(s,p,q)?.attachment||0)>=65,"Need 8d or a willing spouse to share the cost");
    pay(p,s.town,own);if(contribution)pay(q,s.town,contribution);const members=[p,...(alive(q)?[q]:[])];
    s.social.rooms[p.id]={members:members.map(x=>x.id),paidUntil:s.week+1,ward:p.locationWard};for(const x of members){x.residence={kind:"rented",tenant:p.id};x.homeWard=p.locationWard;}event(s,p.name+" secured a modest municipal room for 8d","lodging",members.map(x=>x.id),{cost:8,contribution});return true;
  }
  if(cmd==='familyhome'){
    const q=s.people[p.partner],r=q&&relation(s,p,q);check(!arg&&alive(q)&&r,"No eligible family household");const host=familyMembers(s,q).find(k=>r.opinions[k.id]?.approved&&!q.estrangedFrom?.includes(k.id));check(host,"No family offer of accommodation");check(!currentOpeningOccupancy(s,host),"An authored household requires explicit new admission");if(p.residence?.kind==="rented")releaseMunicipalRoom(s,p.residence.tenant,'family accommodation');if(q.residence?.kind==="rented"&&s.social.rooms[q.residence.tenant]?.roomId)releaseMunicipalRoom(s,q.residence.tenant,'family accommodation');for(const x of [p,q]){x.residence={kind:"family",host:host.id};x.homeWard=host.homeWard;}event(s,p.name+" and "+q.name+" accepted accommodation in "+host.name+"'s household","lodging",[p.id,q.id,host.id]);return true;
  }
  if(cmd==='go'){check(venues.includes(arg)&&!extra,'Choose market, garden or reading-room');s.social.location=arg;event(s,p.name+' walked to the '+arg,'travel',[p.id],{venue:arg});return true;}
  if(cmd==='meet'){check(!extra&&alive(q)&&q.id!==p.id&&q.age>=18&&q.rep&&!known(p,q)&&venueFor(s,q)===s.social.location&&q.locationWard===p.locationWard,'Choose an unintroduced adult present here');bond(p,q,1);event(s,p.name+' met '+q.name+' at the '+s.social.location,'introduction',[p.id,q.id],{venue:s.social.location});return true;}
  if(cmd==='court'){
    askPartner(s,p,q);check(!extra&&available(s,q),'That person is not available for a meeting');const existing=relation(s,p,q);check(!existing||existing.status==='acquainted'||existing.status==='invited','They have already responded to your courtship');const r=ensureRelation(s,p,q);
    if(affinity(s,p,q)<.39){r.status='declined';event(s,p.name+' decided the romantic interest was not mutual','courtship',[p.id,q.id],{stage:'declined'});return true;}
    if(affinity(s,q,p)<.39){r.status='declined';event(s,q.name+' declined romantic courtship','courtship',[p.id,q.id],{stage:'declined'});return true;}
    r.status='courting';r.attachment=15;r.lastDay=calendar(s).day;bond(p,q,1);event(s,p.name+' and '+q.name+' agreed to court one another','courtship',[p.id,q.id],{stage:'accepted'});for(const invite of s.social.invitations)if(invite.from===q.id&&invite.to===p.id)invite.closed=true;return true;
  }
  if(cmd==='decline'){const invite=s.social.invitations.find(i=>i.from===q?.id&&i.to===p.id&&!i.closed);check(invite,'No open invitation');invite.closed=true;ensureRelation(s,p,q).status='declined';event(s,p.name+' declined '+q.name+"'s invitation",'courtship',[p.id,q.id],{stage:'declined'});return true;}
  if(cmd==='gift'){couple(s,p,q);const amount=Number(extra);check(Number.isSafeInteger(amount)&&amount>0&&p.cash>=amount,'Choose an affordable positive gift');check(available(s,q),'Contact unavailable');if((q.trust[p.id]||0)<0||amount>Math.max(10,ownWorth(s,q)*.2)){event(s,q.name+' declined a gift from '+p.name,'gift',[p.id,q.id],{amount:0,declined:true,category:'gift',payer:p.id,payee:q.id,offered:amount});return true;}pay(p,q,amount,'gift');bond(p,q,1);event(s,p.name+' gave '+q.name+' a gift of '+amount+'d','gift',[p.id,q.id],{amount,category:'gift',payer:p.id,payee:q.id,offered:amount});return true;}
  if(cmd==='meal'){couple(s,p,q);const bakery=s.firms[12];check(!extra&&available(s,q)&&!bakery.closed&&bakery.loaves>=2&&p.cash>=6,'Need an available companion, two bakery portions and 6d');pay(p,bakery,6,'meal');bakery.loaves-=2;bond(p,q,1);onVisit(s,p,q);event(s,p.name+' bought a meal for them and '+q.name,'outing',[p.id,q.id],{amount:6,firm:12});return true;}
  if(['familyvisit','askfamily','reconcile'].includes(cmd)){
    couple(s,p,q);check(reached(s,p,q)||p.partner===q.id,'Establish a mutually accepted courtship first');const family=familyMembers(s,q);check(family.length&&family.every(x=>available(s,x))&&available(s,q),'Arrange the family visit in a free social block');
    if(cmd==='familyvisit'){for(const k of family)bond(p,k,1);event(s,p.name+' met with '+q.name+"'s family",'family visit',[p.id,q.id,...family.map(k=>k.id)]);return true;}
    const r=askOpinions(s,p,q);if(cmd==='reconcile')for(const k of family)if(r.opinions[k.id].approved&&(q.estrangedFrom?.includes(k.id)||k.excludedChildren?.includes(q.id))){q.estrangedFrom=(q.estrangedFrom||[]).filter(id=>id!==k.id);k.excludedChildren=(k.excludedChildren||[]).filter(id=>id!==q.id);event(s,k.name+' reconciled with '+q.name,'reconciliation',[k.id,q.id,p.id]);}return true;
  }
  return false;
}
export function socialMarriage(s,p,q,elope=false,choice){
  check(!choice||['keep','take'].includes(choice),'Choose keep or take for your surname');
  couple(s,p,q);const parents=familyMembers(s,q), r=relation(s,p,q), wealthy=socialClass(s,q)==='wealthy'&&parents.length>0;
  if(!wealthy&&!r&&!elope){check(available(s,q),'Both adults must be available and present');marry(s,p,q,choice);return;}
  askPartner(s,p,q);check(r?.status==='courting'&&available(s,q),'Both adults must be courting and available');
  const undecided=parents.some(k=>r.opinions[k.id]==null);if(wealthy&&!elope&&undecided)throw Error('Seek the family opinion or choose to marry independently');
  const opposed=parents.filter(k=>r.opinions[k.id]?.approved===false||(elope&&!r.opinions[k.id]));
  const threshold=opposed.length?70:40;
  if(r.attachment<threshold||r.attachment+20*affinity(s,q,p)<threshold+8){event(s,q.name+' is not ready to marry under these circumstances','proposal',[p.id,q.id],{accepted:false});return;}
  marry(s,p,q,choice);r.status='married';
  if(opposed.length||elope){p.residence??={kind:"street"};if(!currentOpeningOccupancy(s,p)&&!currentOpeningOccupancy(s,q)&&!s.social.rooms[p.residence.tenant]?.roomId&&!s.social.rooms[q.residence?.tenant]?.roomId){q.residence={...p.residence};q.homeWard=p.homeWard??p.locationWard;}}

  if(opposed.length){q.estrangedFrom??=[];for(const k of opposed){if(!q.estrangedFrom.includes(k.id))q.estrangedFrom.push(k.id);bond(q,k,-3);if((k.traits?.pride??0)>.4||(r.opinions[k.id]?.score??-50)<-35){k.excludedChildren??=[];if(!k.excludedChildren.includes(q.id))k.excludedChildren.push(q.id);event(s,k.name+' excluded '+q.name+' from their estate after the marriage','disinheritance',[k.id,q.id,p.id]);}}event(s,p.name+' and '+q.name+' married despite family opposition','independent marriage',[p.id,q.id],{opposed:opposed.map(k=>k.id)});}
  else event(s,p.name+' and '+q.name+' married with no recorded family opposition','supported marriage',[p.id,q.id]);
  if(elope){s.social.location='street';event(s,p.name+' and '+q.name+' left the family household to make their own way','elopement',[p.id,q.id]);}
}
export function socialWeek(s){
  for(const [id,room] of Object.entries(s.social.rooms)){
    if(room.paidUntil>s.week)continue;const tenant=s.people[id];
    const spouse=!room.roomId&&alive(tenant)?s.people[tenant.partner]:null, contribution=alive(tenant)?Math.max(0,4-tenant.cash):4;
    if(alive(tenant)&&(contribution===0||(alive(spouse)&&spouse.cash>=contribution&&(relation(s,tenant,spouse)?.attachment||0)>=65))){const before={cash:tenant.cash,town:s.town.cash};pay(tenant,s.town,4-contribution);if(contribution)pay(spouse,s.town,contribution);if(room.roomId)recordMunicipalPayment(s,room,tenant,4,'renewal',before);room.paidUntil=s.week+1;event(s,tenant.name+"’s household paid 4d room rent","lodging rent",room.members,{cost:4,contribution});}else {for(const member of room.members.map(id=>s.people[id]).filter(alive))member.residence={kind:"street"};releaseMunicipalRoom(s,id,alive(tenant)?'rent unpaid':'tenant deceased or departed');event(s,"A household lost its municipal room when the rent came due","lodging lost",room.members);}
  }
  if(s.gameOver||s.week%4!==0)return;
  const p=s.people[s.playerId];if(!alive(p)||p.partner!=null)return;
  for(const q of s.people.filter(q=>q.rep&&alive(q)&&q.id!==p.id&&q.age>=18&&q.partner==null&&known(p,q)&&!kin(s,p,q))){
    if(affinity(s,q,p)<.62||relation(s,p,q)||s.social.invitations.some(i=>i.from===q.id&&i.to===p.id))continue;
    s.social.invitations.push({from:q.id,to:p.id,week:s.week,closed:false});event(s,q.name+' invited '+p.name+' to spend time together','invitation',[q.id,p.id]);break;
  }
}
import {savingsBalance} from './savings.mjs';
import {hasRegisteredBusinessInterest} from './title-holder.mjs';
import {departPossessions} from './possessions.mjs';
export function leaveCity(s,p){
  const q=s.people[p.partner];check(alive(q)&&q.age>=18&&q.locationWard===p.locationWard,'Both spouses must meet and choose to depart together');
  const r=relation(s,p,q);check(r?.status==='married','Choose a mutually established household first');
  check(!hasRegisteredBusinessInterest(s,p)&&!hasRegisteredBusinessInterest(s,q)&&!s.orgs.some(g=>g?.active&&[p.id,q.id].includes(g.leader))&&!p.debt&&!q.debt,'Settle debts, business ownership and positions before departure');
  check(!savingsBalance(s,p)&&!savingsBalance(s,q),'Withdraw personal savings before leaving the city');
  if(r.attachment+20*personality(s,q).independence<90){event(s,q.name+' did not agree to leave Blackwater','departure declined',[p.id,q.id]);return;}
  if(p.residence?.kind==="rented")releaseMunicipalRoom(s,p.residence.tenant,'departure');if(q.residence?.kind==="rented"&&s.social.rooms[q.residence.tenant]?.roomId)releaseMunicipalRoom(s,q.residence.tenant,'departure');
  for(const person of [p,q]){if(person.job!=null)resign(s,person,'left Blackwater');const funds=person.cash,durables=departPossessions(s,person);pay(person,s.region,funds);s.people[person.id]={id:person.id,name:person.name,age:person.age,cash:0,departed:s.week,departureBlock:s.clock.elapsed,parents:person.parents,children:person.children,health:person.health,trust:person.trust,gender:gender(person),givenName:person.givenName,surname:person.surname,birthSurname:person.birthSurname,marriages:person.marriages||[],partner:person.partner,biologicalParents:person.biologicalParents||[],adopted:person.adopted||false,departureFunds:funds,debt:person.debt,...(durables?{durables}:{})};}
  event(s,p.name+' and '+q.name+' left Blackwater together; their future lies beyond the tracked city','departure from city',[p.id,q.id],{funds:s.people[p.id].departureFunds+s.people[q.id].departureFunds});s.gameOver={week:s.week,player:p.id,type:'departure'};
}
