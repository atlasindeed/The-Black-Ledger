// Optional fresh authored municipal room inventory. A logical room is not a
// building address or land title. The live occupancy remains social.rooms.
const alive=p=>p&&!p.dead&&!p.departed;
export function enableMunicipalTenure(s,units){
 if(s.week!==1||s.clock?.units!==0||s.municipalTenure||Object.keys(s.social.rooms).length||s.events.some(e=>e[2]?.kind==='lodging'))throw Error('Municipal room inventory requires a fresh campaign');
 if(!Array.isArray(units)||!units.length||units.length>12)throw Error('Declare one to twelve municipal rooms');
 const ids=new Set(),records=[];
 for(const u of units){
  if(!u||typeof u.id!=='string'||!/^municipal-room:[a-z0-9-]+$/.test(u.id)||ids.has(u.id)||!Number.isSafeInteger(u.ward)||!s.wards[u.ward]||u.capacity!==1)throw Error('Declare unique, single-occupancy municipal room IDs in existing wards');
  ids.add(u.id);records.push({id:u.id,ward:u.ward,capacity:1,provider:'town',physicalSiteId:null});
 }
 s.municipalTenure={version:1,units:records.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),closed:[]};
 return s;
}
export function availableMunicipalRoom(s,p){
 if(!s.municipalTenure)return null;
 if(alive(s.people[p.partner]))throw Error('This room inventory admits individual tenants; a shared tenancy requires separate consent');
 const occupied=new Set(Object.values(s.social.rooms).map(r=>r.roomId));
 const unit=s.municipalTenure.units.find(u=>u.ward===p.locationWard&&!occupied.has(u.id));
 if(!unit)throw Error('No vacant municipal room in this ward');
 return unit;
}
export function recordMunicipalPayment(s,room,p,amount,kind,before){
 if(!room.roomId)return;
 const {cash,town}=before;
 if(p.cash!==cash-amount||s.town.cash!==town+amount)throw Error('Municipal rent does not match settled ledger');
 (room.payments??=[]).push({week:s.week,unit:s.clock?.units??null,payer:p.id,recipient:'town',amount,kind,cashBefore:cash,cashAfter:p.cash,townBefore:town,townAfter:s.town.cash});
}
export function releaseMunicipalRoom(s,tenant,reason){
 const room=s.social.rooms[tenant];if(room?.roomId){
  s.municipalTenure.closed.push({tenant:Number(tenant),...structuredClone(room),released:{week:s.week,unit:s.clock?.units??null,reason}});
 }
 delete s.social.rooms[tenant];
}

// Verify the authored inventory and every actual settlement record. The
// archived tenancy is historical evidence; it never grants current access.
export function verifyMunicipalTenure(s){
 const registry=s.municipalTenure;if(!registry)return true;
 if(registry.version!==1||!Array.isArray(registry.units)||!registry.units.length||registry.units.length>12||!Array.isArray(registry.closed))throw Error('Invalid municipal tenure registry');
 const units=new Map();
 for(const u of registry.units){
  if(!u||typeof u.id!=='string'||!/^municipal-room:[a-z0-9-]+$/.test(u.id)||units.has(u.id)||!Number.isSafeInteger(u.ward)||!s.wards[u.ward]||u.capacity!==1||u.provider!=='town'||u.physicalSiteId!==null)throw Error('Invalid municipal room authority');
  units.set(u.id,u);
 }
 const occupied=new Set(),histories=new Map(),integer=n=>Number.isSafeInteger(n)&&n>=0;
 function verify(room,tenant,closed){
  const site=units.get(room.roomId),a=room.admitted;
  if(!site||room.ward!==site.ward||!integer(tenant)||!s.people[tenant]||!a||a.tenant!==tenant||!integer(a.week)||a.week<1||!integer(a.unit)||!Array.isArray(room.members)||room.members.length!==1||room.members[0]!==tenant||!Array.isArray(room.payments)||!room.payments.length)throw Error('Invalid municipal tenancy');
  let prev=null;
  for(const row of room.payments){
   if(row.payer!==tenant||row.recipient!=='town'||!integer(row.week)||!integer(row.unit)||![row.cashBefore,row.cashAfter,row.townBefore,row.townAfter].every(integer)||row.cashBefore-row.cashAfter!==row.amount||row.townAfter-row.townBefore!==row.amount||
    (!prev?(row.kind!=='admission'||row.amount!==8||row.week!==a.week||row.unit!==a.unit):(row.kind!=='renewal'||row.amount!==4||row.week!==prev.week+1||row.unit<prev.unit)))throw Error('Invalid municipal rent history');
   prev=row;
  }
  if(room.paidUntil!==prev.week+1)throw Error('Invalid municipal tenancy term');
  if(closed){
   if(!room.released||!integer(room.released.week)||!integer(room.released.unit)||room.released.week<prev.week||room.released.unit<prev.unit||typeof room.released.reason!=='string')throw Error('Invalid municipal tenancy release');
  }else{
   if(occupied.has(room.roomId))throw Error('Duplicate municipal room occupancy');occupied.add(room.roomId);
   const person=s.people[tenant];if(alive(person)&&(person.residence?.kind!=='rented'||person.residence.tenant!==tenant||person.homeWard!==room.ward))throw Error('Municipal occupancy disagrees with residence');
  }
  const periods=histories.get(room.roomId)??[];periods.push({start:a.unit,end:closed?room.released.unit:Infinity});histories.set(room.roomId,periods);
 }
 for(const [id,room] of Object.entries(s.social.rooms))verify(room,Number(id),false);
 for(const room of registry.closed)verify(room,room.tenant,true);
 for(const periods of histories.values()){
  periods.sort((a,b)=>a.start-b.start||a.end-b.end);
  for(let i=1;i<periods.length;i++)if(periods[i].start<periods[i-1].end)throw Error('Overlapping municipal tenancy history');
 }
 return true;
}

// These two phases are the only optional paid admission boundary. Both
// player commands and explicit NPC decisions use the same actor reservation.
import {pay} from './market.mjs';
import {event} from './actor-records.mjs';
import {clockUnits,actionUnits,forced,isOccupied} from './action-time.mjs';
function eligibleTenant(s,p){
 return !!s.municipalTenure&&s.people[p?.id]===p&&alive(p)&&!!p.rep&&p.age>=18&&!s.gameOver&&!p.sick&&!(p.restrictedUntil>clockUnits(s))&&p.residence?.kind!=='rented'&&p.cash>=8;
}
export function prepareMunicipalTenancy(s,p,line){
 if(line.trim()!=='rentroom')throw Error('Choose rentroom without arguments');
 if(!eligibleTenant(s,p)||forced(p)||isOccupied(p,clockUnits(s)))throw Error('Need an available adult individual tenant with 8d');
 const u=availableMunicipalRoom(s,p);
 return {action:'rentroom',municipalTenancy:true,roomId:u.id,ward:u.ward,units:actionUnits('rentroom')};
}
export function finishMunicipalTenancy(s,p,a){
 if(!a.municipalTenancy||a.action!=='rentroom'||a.until!==clockUnits(s)||p.schedule?.current!==a||a.until-a.start!==actionUnits(a.action)||!eligibleTenant(s,p)||p.locationWard!==a.ward)return null;
 let u;try{u=availableMunicipalRoom(s,p)}catch{return null}
 if(u.id!==a.roomId)return null;
 const before={cash:p.cash,town:s.town.cash};
 pay(p,s.town,8);
 const room=s.social.rooms[p.id]={members:[p.id],paidUntil:s.week+1,ward:a.ward,roomId:u.id,admitted:{week:s.week,unit:clockUnits(s),tenant:p.id},payments:[]};
 recordMunicipalPayment(s,room,p,8,'admission',before);
 p.residence={kind:'rented',tenant:p.id};p.homeWard=a.ward;
 event(s,p.name+' secured a modest municipal room for 8d','lodging',[p.id],{cost:8,contribution:0,roomId:u.id});
 return room;
}
