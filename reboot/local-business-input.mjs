// Ordinary local public commercial procurement: shared observations and
// explicit owner/appointed manager purchase through existing actor time.
import {inputs} from './commerce.mjs';
import {lawfulStandaloneFirm} from './market.mjs';
import {localBusinessInputOffers,fundedBusinessBuyer,tradeObservedBusinessInput} from './industry.mjs';
import {actionUnits,clockUnits,isOccupied} from './action-time.mjs';
import {retainedCommercialSite} from './property-sites.mjs';
import {event} from './actor-records.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
const ready=(s,p)=>s.clock&&s.people[p?.id]===p&&alive(p)&&p.age>=18&&!p.sick&&!(p.restrictedUntil>clockUnits(s))&&!(p.schedule?.fatigue>=8||p.schedule?.awake>=6);
function authority(s,p,b,observe=false){return !!b&&lawfulStandaloneFirm(b)&&!!inputs[b.market]&&s.wards.findIndex(w=>w.name===b.ward)===p.locationWard&&(!b.closed?(b.owner===p.id||b.plan?.manager===p.id&&p.job===b.id&&!p.sick):observe&&s.ordinaryReopeningEvidence===true&&!!retainedCommercialSite(s,b)&&b.owner===p.id&&b.shares?.[p.id]>50);}
export const businessInputCommands=new Set(['inspectbusinessinput','buybusinessinput']);
const int=x=>/^\d+$/.test(x??'')&&Number.isSafeInteger(Number(x));
const room=b=>Math.max(0,b.capacity-Object.values(b.stock).reduce((n,v)=>n+v,0)-(b.freight||[]).reduce((n,x)=>n+x.qty,0));
export function prepareBusinessInput(s,p,line){
 const [action,arg,supplier,qty,...extra]=line.trim().split(/\s+/),b=s.firms[Number(arg)];
 if(!(s.industry?.chains||[]).some(c=>c.businessInput)||!ready(s,p)||isOccupied(p,clockUnits(s))||!businessInputCommands.has(action)||!int(arg)||extra.length||!authority(s,p,b,action==='inspectbusinessinput'))throw Error('Need an available local controlling owner or appointed manager');
 if(action==='inspectbusinessinput'){
  if(supplier!=null||qty!=null)throw Error('inspectbusinessinput FIRM');
  return {action,buyer:b.id,ward:p.locationWard,units:actionUnits(action)};
 }
 if(!int(supplier)||!int(qty)||Number(qty)<1)throw Error('buybusinessinput FIRM SUPPLIER QUANTITY');
 const known=p.knownBusinessInputs?.[b.id],offer=known?.offers?.find(x=>x.supplier===Number(supplier));
 if(known?.week!==s.week||known.ward!==p.locationWard||!offer||offer.item!==inputs[b.market]||Number(qty)>offer.quantity||!fundedBusinessBuyer(s,b)||room(b)<Number(qty)||b.cash<offer.price*Number(qty))throw Error('Need your acquired current local offer, actual recorded workplace attendance, cash and capacity');
 const live=localBusinessInputOffers(s,b,offer.item).find(x=>x.supplier===offer.supplier&&x.price===offer.price&&x.quantity>=Number(qty));
 if(!live)throw Error('The acquired counter offer is no longer available');
 return {action,buyer:b.id,ward:p.locationWard,offer:{...offer},quantity:Number(qty),units:actionUnits(action)};
}
export function finishBusinessInput(s,p,a){
 if(!ready(s,p)||p.schedule?.current!==a||a.until!==clockUnits(s)||a.until-a.start!==actionUnits(a.action)||p.locationWard!==a.ward)return null;
 const b=s.firms[a.buyer];if(!authority(s,p,b,a.action==='inspectbusinessinput'))return null;
 if(a.action==='inspectbusinessinput'){
  const offers=localBusinessInputOffers(s,b,inputs[b.market],undefined,{closedObservation:!!b.closed}),r={week:s.week,ward:p.locationWard,buyer:b.id,offers,unit:clockUnits(s),...(b.closed?{closedOwner:p.id}:{})};(p.knownBusinessInputs??={})[b.id]=r;
  event(s,p.name+' inspected an ordinary local business supply counter','business input observation',[p.id],{buyer:b.id,ward:r.ward,week:r.week});return r;
 }
 if(a.action==='buybusinessinput'){
  const known=p.knownBusinessInputs?.[b.id],offer=known?.offers?.find(x=>x.supplier===a.offer.supplier);
  if(known?.week!==s.week||known.ward!==a.ward||!offer||offer.price!==a.offer.price||a.quantity>offer.quantity||offer.item!==inputs[b.market])return null;
  const receipt=tradeObservedBusinessInput(s,b,offer,a.quantity,{exact:true,observer:p.id,mode:'explicit acquired offer'});if(!receipt)return null;
  // The observed quantity is only a dated recollection. Reduce our own
  // remaining observed units by the actual purchase; other stock changes
  // remain unknown until a further actual inspection.
  offer.quantity-=receipt.quantity;p.lastBusinessInput={...receipt,unit:clockUnits(s),units:actionUnits(a.action)};return p.lastBusinessInput;
 }
 return null;
}
export function businessInputView(s,p){
 if(!ready(s,p)||!(s.industry?.chains||[]).some(c=>c.businessInput))return [];
 return s.firms.filter(b=>authority(s,p,b,true)).map(b=>{const known=p.knownBusinessInputs?.[b.id];
  return {buyer:b.id,name:b.name,canInspect:!isOccupied(p,clockUnits(s)),current:known?.week===s.week&&known.ward===p.locationWard,observed:known?.ward===p.locationWard?{week:known.week,unit:known.unit,offers:known.offers.map(x=>({...x}))}:null};
 });
}
