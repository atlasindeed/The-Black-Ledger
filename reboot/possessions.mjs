import {matchingDurableFamily} from './maker-quality.mjs';
import {verifyMakerProvenance} from './maker-provenance.mjs';
import {verifyRepairHistory} from './durable-repair.mjs';
import {durableUseDue,validateWearProfile,durableWearProfile,verifyDurableWear} from './durable-use.mjs';
import {durableExpiry,durableReplacementDue} from './durable-lifecycle.mjs';
// Durable personal property uses the same title/custody transfer records as
// other goods. A purchase removes actual stock; an object is not a second
// copy of the seller's inventory. Item metadata is fictional game data.
import {pay} from './market.mjs';
import {transfer} from './custody.mjs';
import {clockUnits,forced,isOccupied} from './action-time.mjs';
import {carryingRemaining,durableVolume} from './carrying.mjs';
import {wardrobeDesign,garmentSnapshot,fitMatches,itemDesign,conflicts,occupiedSlots,garmentCondition} from './wardrobe.mjs';
export const FOOTWEAR=wardrobeDesign('footwear');
const alive=p=>p&&!p.dead&&!p.departed;
const items=p=>p.durables??[];
export const ownedPossessions=p=>items(p);
export const fittedFootwear=p=>items(p).filter(x=>(x.category==='footwear'||x.item==='footwear')&&x.fittedFor===p.id).at(-1);
export function footwearState(p){
 const x=fittedFootwear(p);
 return x?{boughtWeek:x.boughtWeek,replaceWeek:x.replaceWeek,source:x.origin.facility}:p.footwear;
}
const home=p=>p.homeWard??p.locationWard;
const freshId=s=>'item-'+(s.nextPossessionId=(s.nextPossessionId??0)+1);
export function validatePossessionDefinition(d){
 if(!d||typeof d.product!=='string'||!d.product||typeof d.label!=='string'||!d.label||!(d.slot===null||typeof d.slot==='string'&&d.slot.length>0)||d.volume!=null&&(!Number.isSafeInteger(d.volume)||d.volume<1)||d.serviceWeeks!=null&&(!Number.isSafeInteger(d.serviceWeeks)||d.serviceWeeks<1))throw Error('Invalid durable possession definition');
 if(d.wearProfile!=null)validateWearProfile(d.wearProfile);return d;
}
// Repair only a legacy unclaimed record whose complete estate chain confirms
// that the saved holder was left behind by a second (or later) inheritance.
// The last entry already records the correct custody; no event is reconstructed.
function reconcileLegacyEstateCustody(s){
 const estates=s.estateRegistry??[];
 for(const estate of estates)for(const x of estate.settlement?.unclaimedPossessions??[]){
  const id=estate.subject.id,former=x.holder,last=x.history?.at(-1);
  if(x.type!=='estate'||former===id||x.owner!==id||x.equipped||!s.wards[x.ward]||!s.people[id]?.dead||!s.people[former]?.dead||estate.settlement.recipient!=null||!estate.estate.possessions?.some(y=>y.id===x.id&&y.item===x.item&&y.type==='estate'&&y.holder===former)||last?.reason!=='unclaimed estate custody'||last.type!=='estate'||last.id!==id||last.previousOwner!==id||last.owner!==id||last.price!==0||last.unit!==(estate.unit??0))continue;
  // Trace backwards through the uninterrupted estate-custody inheritance
  // entries, corroborating each transfer in the independent archived probate.
  let owner=id,index=x.history.length-2;
  for(;index>=0&&owner!==former;index--){
   const h=x.history[index];
   if(h.reason!=='inheritance'||h.type!=='estate'||h.id!==former||h.owner!==owner||h.price!==0||!s.people[h.previousOwner]?.dead||!estates.some(e=>e.subject.id===h.previousOwner&&e.settlement.recipient===owner&&h.unit===(e.unit??0)&&e.estate.possessions?.some(y=>y.id===x.id&&y.item===x.item)))break;
   owner=h.previousOwner;
  }
  if(owner!==former||index<0)continue;
  const prior=x.history[index];
  if(prior.type!=='estate'||prior.id!==former||prior.reason!=null)continue;
  // Strict verifier still checks that the asset is unique and well-formed.
  x.holder=id;
 }
}
export function migrateLegacyPossessions(s){
 for(const p of s.people??[]){
  const old=p.footwear;if(!old)continue;
  if(!alive(p)){delete p.footwear;continue;}
  if(fittedFootwear(p))throw Error('Duplicate legacy footwear ownership');
  const x={id:'legacy-footwear-'+p.id+'-'+old.boughtWeek,item:'footwear',label:FOOTWEAR.label,slot:'feet',owner:p.id,fittedFor:p.id,origin:{type:'facility',facility:old.source},boughtWeek:old.boughtWeek,replaceWeek:old.replaceWeek,paid:null,equipped:true,history:[]};
  transfer(s,x,'person',p.id);(p.durables??=[]).push(x);delete p.footwear;
 }
 reconcileLegacyEstateCustody(s);
 return s;
}
const displaced=(p,x)=>items(p).filter(y=>y!==x&&y.equipped&&conflicts(y,x));
function wear(p,x){
 if(!x.slot)throw Error('This possession is not wearable');
 if(!fitMatches(p,x))throw Error('The item does not fit this owner');
 for(const previous of displaced(p,x))previous.equipped=false;
 x.equipped=true;
}
function retire(s,p,x){
 transfer(s,x,'retired',null);p.durables=p.durables.filter(t=>t!==x);
 const a=s.retiredPossessions??={count:0,byKind:{}};a.count++;a.byKind[x.item]=(a.byKind[x.item]||0)+1;a.last={id:x.id,item:x.item,week:s.week,reason:'worn replacement'};
}
export function durablePurchaseSpace(s,recipient,d,{wearNow=false,fittedFor=null,household=false}={}){
 const old=fittedFor!=null?items(recipient).find(x=>(d.category!=null&&x.category===d.category||x.item===d.product||(d.category==='footwear'&&x.item==='footwear'))&&x.fittedFor===fittedFor&&x.type==='person'&&x.holder===recipient.id&&(x.replaceWeek<=s.week||durableUseDue(s,x))):null;
 const previous=wearNow?displaced(recipient,d):[];
 const freed=old&&!old.equipped?durableVolume(old):0;
 const needed=household?0:wearNow?previous.filter(x=>x!==old).reduce((n,x)=>n+durableVolume(x),0):durableVolume(d);
 return {old,needed,affordable:needed<=carryingRemaining(recipient)+freed};
}
// Domain seller/recipient eligibility (working local retail or the existing
// household provision settlement) must be checked before this boundary.
export function purchaseDurable(s,{payer,recipient=payer,seller,definition,price,wearNow=false,fittedFor=null,replaceWeek=null,household=false,replaceExpiredHousehold=false}){
 const d=validatePossessionDefinition(definition);replaceWeek=durableExpiry(s,d,replaceWeek);
 if(s.people[payer?.id]!==payer||s.people[recipient?.id]!==recipient||!alive(payer)||!alive(recipient)||!(seller===s.region||s.industry?.facilities?.includes(seller)||s.firms?.includes(seller))||seller.closed||!Number.isSafeInteger(price)||price<=0||payer.cash<price||!(seller.stock?.[d.product]>0)||wearNow&&!d.slot)throw Error('Need real durable stock, funds and valid owner');
 if(fittedFor!=null&&fittedFor!==recipient.id)throw Error('Invalid fitted owner');
 const {old:equippedOld,affordable}=durablePurchaseSpace(s,recipient,d,{wearNow,fittedFor,household});
 const householdOld=replaceExpiredHousehold&&s.ordinaryDurableLifecycle===true&&household&&payer===recipient&&fittedFor==null&&durableReplacementDue(s,recipient,d)?items(recipient).find(x=>x.owner===recipient.id&&matchingDurableFamily(s,x.item,d.product)&&x.type==='household'&&x.holder===recipient.id&&x.ward===home(recipient)):null;
 const old=equippedOld??householdOld;
 if(!affordable)throw Error('Insufficient carrying space for durable purchase');
 pay(payer,seller,price,d.category==='footwear'||d.product==='footwear'?'footwear sale':'durable household goods');
 seller.stock[d.product]--;
 const origin=seller===s.region?{type:'regional exchange'}:{type:s.industry?.facilities?.includes(seller)?'facility':'firm',facility:seller.id};
 const x={id:freshId(s),item:d.product,label:d.label,slot:d.slot,volume:durableVolume(d),owner:recipient.id,origin,sellerName:seller.name??"Regional exchange",boughtWeek:s.week,paid:price,equipped:false,history:[],...garmentSnapshot(d,recipient),...(fittedFor==null?{}:{fittedFor}),...(replaceWeek==null?{}:{replaceWeek}),...(s.ordinaryDurableUse===true&&durableWearProfile(d)?{wearProfile:{...durableWearProfile(d)}}:{})};
 transfer(s,x,household?'household':'person',recipient.id,price);
 x.history.at(-1).owner=recipient.id;
 if(household)x.ward=home(recipient);
 if(old){x.replaced=old.id;retire(s,recipient,old);if(householdOld||old.makerOrigin){const records=householdOld?(s.retiredPossessions.household??={}):(s.retiredPossessions.maker??={});records[old.id]={id:old.id,item:old.item,owner:old.owner,origin:old.origin,boughtWeek:old.boughtWeek,replaceWeek:old.replaceWeek??null,ward:old.ward??recipient.locationWard??home(recipient),paid:old.paid,...(old.makerOrigin?{makerOrigin:structuredClone(old.makerOrigin)}:{}),replacedBy:x.id,history:structuredClone(old.history)};}}
 (recipient.durables??=[]).push(x);
 if(wearNow)wear(recipient,x);
 return x;
}
export function inheritPossessions(s,p,heir){
 const unclaimed=[];
 for(const x of items(p)){
  if(x.type==='person'){x.ward=p.locationWard??home(p);transfer(s,x,'estate',p.id);}
  else if(x.type==='household'){x.ward??=home(p);transfer(s,x,'estate',p.id);}
  else if(!heir&&(x.type!=='estate'||x.holder!==p.id)){x.ward??=home(p);transfer(s,x,'estate',p.id);}
  x.equipped=false;
  if(heir){
   x.owner=heir.id;x.history.push({unit:s.clock?.units??0,type:x.type,id:x.holder,price:0,previousOwner:p.id,owner:heir.id,reason:'inheritance'});(heir.durables??=[]).push(x);
  }else{
   x.history.push({unit:s.clock?.units??0,type:'estate',id:p.id,price:0,previousOwner:p.id,owner:p.id,reason:'unclaimed estate custody'});
   unclaimed.push(x);
  }
 }
 delete p.durables;
 return unclaimed;
}
export function departPossessions(s,p){
 for(const x of items(p)){if(x.type==="person"){transfer(s,x,"outside",p.id);x.equipped=false;}}
 return p.durables;
}
export function possessionView(s,p){
 const available=alive(p)&&!s.gameOver&&p.age>=18&&(!!p.rep||s.ordinaryDurableRepair===true)&&!p.sick&&(!p.schedule||!forced(p))&&!isOccupied(p,clockUnits(s))&&!(p.restrictedUntil>clockUnits(s));
 return items(p).map(x=>({id:x.id,label:x.label,kind:x.item,slot:x.slot,equipped:x.equipped,
  custody:x.type==='person'?'carried':x.type==='estate'?'estate custody':x.type==='repair'?'repair workshop custody':'household custody',
  ...(x.type==='person'?{}:{ward:x.ward,wardName:s.wards[x.ward]?.name??'Unknown'}),
  ...(x.makerOrigin?{maker:x.makerOrigin.maker,madeWeek:x.makerOrigin.week}:{}),
  condition:x.replaceWeek!=null&&s.week>=x.replaceWeek||durableUseDue(s,x)?"worn":"serviceable",conditionPercent:garmentCondition(s,x),source:x.sellerName??"Earlier possession",variant:itemDesign(x).variant??x.item,material:itemDesign(x).material??null,fit:x.fit??null,comfort:itemDesign(x).comfort??null,warmth:itemDesign(x).warmth??null,formality:itemDesign(x).formality??null,
  canCollect:available&&x.type!=='person'&&!(x.type==='repair'&&p.repairRequest?.item===x.id)&&x.ward===p.locationWard&&carryingRemaining(p)>=durableVolume(x),
  canEquip:available&&x.type==='person'&&x.holder===p.id&&!!x.slot&&!x.equipped&&fitMatches(p,x)&&carryingRemaining(p)+durableVolume(x)>=displaced(p,x).reduce((n,y)=>n+durableVolume(y),0),
  canPutAway:available&&x.type==='person'&&x.holder===p.id&&x.equipped&&carryingRemaining(p)>=durableVolume(x)}));
}
function possessionIntent(s,p,line){
 const [command,id,...rest]=line.trim().split(/\s+/);
 if(!['equipitem','putawayitem','collectitem'].includes(command)||!id||rest.length)throw Error('Choose an owned possession');
 if(s.people[p?.id]!==p||!alive(p)||p.age<18||(!p.rep&&s.ordinaryDurableRepair!==true)||p.sick||p.schedule&&forced(p)||isOccupied(p,clockUnits(s))||p.restrictedUntil>clockUnits(s))throw Error('The owner is unavailable');
 const x=items(p).find(q=>q.id===id&&q.owner===p.id),v=possessionView(s,p).find(q=>q.id===id);
 const permitted=command==='equipitem'?'canEquip':command==='putawayitem'?'canPutAway':'canCollect';
 if(!x||!v?.[permitted])throw Error('Possession unavailable for that action');
 return {command,id,x};
}
function completePossession(s,p,{command,id,x}){
 if(command==='equipitem')wear(p,x);
 else if(command==='putawayitem')x.equipped=false;
 else{transfer(s,x,'person',p.id);delete x.ward;}
 return {item:id,action:command,unit:clockUnits(s)};
}
export function possessionAction(s,p,line,advance){
 const intent=possessionIntent(s,p,line),x=intent.x,now=clockUnits(s),temporary=!p.rep&&!p.schedule;
 advance(p,{action:'prepare'},1);if(temporary&&!p.schedule?.current)delete p.schedule;
 if(clockUnits(s)!==now+1||s.people[p.id]!==p||!alive(p)||!items(p).includes(x))throw Error('Possession action interrupted');
 return completePossession(s,p,intent);
}
export function coarsePossessionAction(s,p,line,spend){
 if(p?.rep||p?.id===s.playerId)throw Error('Detailed actor uses the timed possession action');
 const intent=possessionIntent(s,p,line);spend(s,p,1);return completePossession(s,p,intent);
}
export function verifyPossessions(s){
 const ids=new Set();
 for(const p of s.people??[]){
  const slots=new Set();
  for(const x of items(p)){
   if(p.dead||x.owner!==p.id||ids.has(x.id)||!['person','household','estate','outside','repair'].includes(x.type)||x.type==='person'&&(x.holder!==p.id||p.departed)||x.type==='outside'&&!p.departed||x.type==='repair'&&(!s.industry?.facilities[x.holder]||!Number.isSafeInteger(x.ward)||x.equipped))throw Error('Invalid or duplicate physical possession');
   ids.add(x.id);verifyDurableWear(x);verifyRepairHistory(s,x);
   if(x.equipped){if(x.type!=='person'||!x.slot||occupiedSlots(x).some(k=>slots.has(k)))throw Error('Invalid equipped slot');for(const k of occupiedSlots(x))slots.add(k);}
  }
 }
 for(const estate of s.estateRegistry??[]){
  for(const x of estate.settlement?.unclaimedPossessions??[]){
   if(estate.settlement.recipient!=null||!s.people[estate.subject.id]?.dead||x.owner!==estate.subject.id||x.type!=='estate'||x.holder!==estate.subject.id||x.equipped||ids.has(x.id)||!s.wards[x.ward]||!estate.estate.possessions?.some(p=>p.id===x.id))throw Error('Invalid or duplicate unclaimed estate possession');
   ids.add(x.id);verifyDurableWear(x);verifyRepairHistory(s,x);
  }
 }
 for(const archive of [s.retiredPossessions?.household??{},s.retiredPossessions?.maker??{}])for(const [id,r] of Object.entries(archive)){if(id!==r.id||ids.has(id)||r.history?.at(-1)?.type!=='retired'||r.history.at(-1).id!==null||r.replacedBy===id||typeof r.replacedBy!=='string')throw Error('Invalid retired possession');ids.add(id);}
 return verifyMakerProvenance(s);
}
