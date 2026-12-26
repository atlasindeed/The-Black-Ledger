// A real local family member may pay for a known dependent's ordinary
// serving after the existing direct household support options are exhausted.
// This is a coarse weekly shopping decision, not a remote transfer or grant.
import {disposition} from './disposition.mjs';
import {clockUnits,actionUnits,isOccupied,forced} from './action-time.mjs';
import {event} from './actor-records.mjs';
const alive=p=>!!p&&!p.dead&&!p.departed;
const local=(p,ward)=>p?.homeWard===ward&&p?.locationWard===ward;
function familyContacts(s,child){
 const parents=(child.parents||[]).map(id=>s.people[id]).filter(Boolean);
 const grand=new Set(parents.flatMap(p=>p.parents||[])),siblings=new Set(parents.flatMap(p=>p.children||[]));
 const result=new Map(parents.map(p=>[p.id,'parent']));
 for(const id of grand)if(!result.has(id))result.set(id,'grandparent');
 for(const id of siblings)if(id!==child.id&&!result.has(id))result.set(id,'adult sibling');
 return result;
}
export function extendedProvisionSponsor(s,child,ward,price){
 if(child.age>=18||child.cash>=price||!local(child,ward)||child.wardProvision?.week!==s.week-1||child.wardProvision.ward!==ward||child.wardProvision.fulfilled!==false||child.lastKinProvision?.week===s.week-1)return null;
 // Recognized legal family links, not every coincident surname or a hidden
 // biological connection. An estranged participant is not a willing contact.
 for(const [id,relation] of familyContacts(s,child)){
  if(relation==='parent')continue;
  const q=s.people[id];if(!alive(q)||q.id===s.playerId||q.rep||q.age<18||!local(q,ward)||q.sick||q.estrangedFrom?.includes(child.id)||child.estrangedFrom?.includes(q.id)||q.wardProvision?.week!==s.week||!q.wardProvision.fulfilled)continue;
  // Preserve one actual future serving and existing immediate dependents.
  const own=(q.children||[]).map(n=>s.people[n]).filter(p=>alive(p)&&p.age<18&&p.id!==child.id&&local(p,ward)&&!(p.wardProvision?.week===s.week&&p.wardProvision.fulfilled)).length;
  if(q.cash<price*(2+own))continue;
  const d=disposition(q);
  if(d.virtue!=='charity'&&d.virtue!=='mercy'&&!(d.traits.greed<.55&&d.tastes.savings<.6))continue;
  return {payer:q,relation};
 }
 return null;
}

// The same actual relative can hand over a held serving in ordinary timed
// play. No purchase, new inventory or retroactive editing of prior receipts.
function shareTarget(s,p,child){
 if(!alive(p)||!alive(child)||s.people[p.id]!==p||p.age<18||child.age>=18||p.sick||p.restrictedUntil>clockUnits(s)||!(p.foodStock>0)||!child.hungry||child.locationWard!==p.locationWard||p.locationWard==null||p.estrangedFrom?.includes(child.id)||child.estrangedFrom?.includes(p.id))return null;
 return familyContacts(s,child).get(p.id)||null;
}
export function prepareKinProvision(s,p,line){
 const [cmd,id,extra]=line.trim().split(/\s+/),child=s.people[Number(id)],relation=shareTarget(s,p,child),now=clockUnits(s);
 if(cmd!=='shareprovision'||!/^\d+$/.test(id??'')||extra!=null||!relation||forced(p)||isOccupied(p,now)||isOccupied(child,now))throw Error('Need a present available hungry dependent relative and a held serving');
 return {action:cmd,recipient:child.id,relation,ward:p.locationWard,units:actionUnits(cmd)};
}
export function chooseKinProvision(s,p){
 if(p.hungry||!(p.foodStock>1)||!alive(p)||p.age<18||p.sick||forced(p)||isOccupied(p,clockUnits(s)))return null;
 const d=disposition(p);if(d.virtue!=='charity'&&d.virtue!=='mercy'&&!(d.traits.greed<.55&&d.tastes.savings<.6))return null;
 for(const child of s.people){if(shareTarget(s,p,child)&&!isOccupied(child,clockUnits(s)))return prepareKinProvision(s,p,'shareprovision '+child.id);}
 return null;
}
export function finishKinProvision(s,p,activity){
 const child=s.people[activity.recipient],relation=shareTarget(s,p,child),now=clockUnits(s);
 if(p.schedule?.current!==activity||activity.action!=='shareprovision'||activity.until!==now||activity.until-activity.start!==actionUnits(activity)||p.locationWard!==activity.ward||relation!==activity.relation||isOccupied(child,now))return null;
 const item=Object.keys(p.foodStockKinds||{}).find(k=>p.foodStockKinds[k]>0)??'provision';p.foodStock--;if(p.foodStockKinds?.[item]>0&&!--p.foodStockKinds[item])delete p.foodStockKinds[item];
 child.hungry=false;const record={week:s.week,unit:now,ward:activity.ward,donor:p.id,recipient:child.id,item,relation,quantity:1,paid:0};
 child.lastKinProvision=record;p.lastKinProvisionGiven=record;
 event(s,p.name+' shared a held provision with '+child.name,'household in-kind meal',[p.id,child.id],record);return record;
}
export function kinProvisionView(s,p){
 const now=clockUnits(s),a=p.schedule,available=alive(p)&&!p.sick&&!(p.restrictedUntil>now)&&!(a?.fatigue>=8||a?.awake>=6)&&!isOccupied(p,now);
 const contacts=available?s.people.map(child=>({child,relation:shareTarget(s,p,child)})).filter(x=>x.relation&&!isOccupied(x.child,now)).map(({child,relation})=>({person:child.id,name:child.name,relationship:relation})):[];
 const r=p.lastKinProvisionGiven,receipt=r?{week:r.week,unit:r.unit,recipient:r.recipient,name:s.people[r.recipient]?.name,item:r.item,quantity:r.quantity}:null;
 return contacts.length||receipt?{contacts,receipt}:null;
}
