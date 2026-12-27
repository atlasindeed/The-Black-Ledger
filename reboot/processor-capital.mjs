import {stageFacilities} from './establishment-priors.mjs';
import {planProcessorPrimary} from './processor-output-plan.mjs';
import {PROCESSOR_RAW_PER_WORKER,PROCESSOR_PRIMARY_LIMIT,PROCESSOR_SECONDARY_LIMIT,STAPLE_RETAIL_PRICE,STAPLE_WHOLESALE_PRICE,industryTransferPrice} from './industry-production-terms.mjs';
// Experimental voluntary existing shareholder capital. All units are ordinary game lots.
import {pay} from './market.mjs';import {facilityWard} from './information.mjs';import {industryPolicy,industryStage} from './industry-definitions.mjs';import {event} from './actor-records.mjs';import {actionUnits,clockUnits,forced,isOccupied} from './action-time.mjs';
const alive=p=>p&&!p.dead&&!p.departed&&!p.sick&&p.age>=18;
export const processorCapitalCommands=new Set(['offercapital','fundwork','declinecapital']);
export function processorCapitalQuote(s,p,f,command='fundwork'){
 const fail=reason=>({eligible:false,reason}),c=s.industry?.chains.find(c=>stageFacilities(s,c,'processor').some(p=>p?.id===f?.id)),carrier=c&&(c.network?stageFacilities(s,c,'carrier').filter(q=>!q.closed&&facilityWard(q)===facilityWard(f)).sort((a,b)=>(b.stock[c.raw]||0)-(a.stock[c.raw]||0)||a.id-b.id)[0]:s.industry.facilities[c.facilities.at(-2)]),ward=f&&facilityWard(f);
 if(!s.clock||!f||!carrier||!c?.localRetail||f.closed||carrier.closed||f.outside||industryStage(f)!=='processor'||!industryPolicy(f).local)return fail('Need an open ordinary local processor and its real supplier.');
 if(!alive(p)||s.people[p.id]!==p||p.locationWard!==ward||facilityWard(carrier)!==ward)return fail('Need an available local actor at both establishments.');
 if(!(f.shares?.[p.id]>0))return fail('Need an existing shareholder title.');
 const observed=s.wards[ward].production?.last,localPaid=(observed?.regionalNamed||0)+Math.floor((observed?.paidStaple||0)/STAPLE_RETAIL_PRICE),localMarketSellers=new Set(s.industry.facilities.filter(v=>industryStage(v)==='processor'&&facilityWard(v)===ward&&!v.outside).map(v=>v.name)),paidWholesale=s.industry.journal.filter(r=>r.week===observed?.week&&r.kind==='outlet dispatch'&&r.amount>0&&localMarketSellers.has(r.from)).reduce((n,r)=>n+r.qty,0),paid=localPaid+paidWholesale;
 if(![s.week-1,s.week].includes(observed?.week)||!paid)return fail('No current previous paid provisions at this district.');
 const primaryLimit=f.networkPrimaryLimit??planProcessorPrimary(s,observed?.week).get(f.id)?.primaryLimit??PROCESSOR_PRIMARY_LIMIT;
 const rate=industryPolicy(f).rate,maxWorkers=f.capacityWorkers,room=f.capacity-Object.values(f.stock).reduce((a,b)=>a+b,0),raw=Math.min(maxWorkers*PROCESSOR_RAW_PER_WORKER,room,carrier.stock[c.raw]||0),expected=Math.min(raw,Math.max(0,Math.min(primaryLimit,(f.networkOutputLimit??c.limit)-(f.stock[c.main]||0)))+Math.max(0,(f.networkSecondaryLimit??PROCESSOR_SECONDARY_LIMIT)-(f.stock[c.goods[1]]||0)),paid);
 // Existing industryWeek can staff up to capacity and buy up to eight raw lots per worker.
 // Fund all payable potential payroll plus all feasible raw transfer, not only the first worker.
 const wages=maxWorkers*rate,inputPrice=industryTransferPrice(industryStage(carrier)),inputs=raw*inputPrice,required=wages+inputs,cost=Math.max(0,required-f.cash);
 if(!raw||raw<PROCESSOR_RAW_PER_WORKER||expected*STAPLE_WHOLESALE_PRICE<wages+expected*inputPrice||!cost)return fail('Need profitable prospect from actual stock and a genuine working-capital shortfall.');
 if(f.processorCapital?.last?.week>=s.week-13)return fail('Capital review cooldown.');
 if(command==='offercapital'&&f.processorCapital?.offer?.week===s.week)return fail('Current owner capital proposal already exists.');
 if(command==='offercapital'&&f.owner!==p.id)return fail('Controlling owner must authorize this voluntary capital offer.');
 const a=f.processorCapital?.offer;
 if(command==='fundwork'&&f.owner!==p.id&&(!a||a.owner!==f.owner||a.week!==s.week||a.cost!==cost))return fail('Need current controlling owner consent.');
 if(command==='fundwork'&&p.id!==carrier.owner&&!(carrier.shares?.[p.id]>0)&&p.id!==f.owner)return fail('Need acquired supplier title visibility for this initial experiment.');
 if(command==='fundwork'&&p.cash<cost+8)return fail('Actual personal funds after household reserve are insufficient.');
 return {eligible:true,facility:f.id,carrier:carrier.id,ward,cost,raw,wages,inputs,expected,paid,localPaid,paidWholesale,week:s.week,owner:f.owner};
}
export function prepareProcessorCapital(s,p,line){const [cmd,id,extra]=line.trim().split(/\s+/),f=s.industry?.facilities[Number(id)],now=clockUnits(s);if(!processorCapitalCommands.has(cmd)||!/^\d+$/.test(id||'')||extra||forced(p)||isOccupied(p,now)||p.restrictedUntil>now)throw Error('Need an available local shareholder and one hour.');const q=processorCapitalQuote(s,p,f,cmd==='declinecapital'?'fundwork':cmd);if(!q.eligible)throw Error(q.reason);return {action:cmd,...q,units:actionUnits(cmd)};}
export function finishProcessorCapital(s,p,a){const f=s.industry?.facilities[a.facility],now=clockUnits(s),q=processorCapitalQuote(s,p,f,a.action==='declinecapital'?'fundwork':a.action);if(p.schedule?.current!==a||now!==a.until||a.until-a.start!==actionUnits(a)||!q.eligible||q.cost!==a.cost||q.owner!==a.owner||q.raw!==a.raw)return null;const state=f.processorCapital??={};if(a.action==='offercapital'){const r={week:s.week,owner:p.id,cost:q.cost,raw:q.raw,paidLocal:q.localPaid,paidWholesale:q.paidWholesale,estimatedUnits:q.expected,unit:now};state.offer=r;event(s,p.name+' voluntarily authorized a working capital contribution','processor capital consent',[p.id],{facility:f.id,...r});return r;}
 if(a.action==='declinecapital'){const r={week:s.week,facility:f.id,contributor:p.id,owner:f.owner,decision:'declined',unit:now,capital:0};p.lastProcessorCapital=r;event(s,p.name+' declined a voluntary processor capital offer','processor capital declined',[p.id,f.owner],r);return r;}
 const opening=f.cash,personal=p.cash;pay(p,f,q.cost,'processor working capital');const r={week:s.week,facility:f.id,contributor:p.id,owner:f.owner,opening,closing:f.cash,personalBefore:personal,personalAfter:p.cash,capital:q.cost,wagesBudget:q.wages,inputsBudget:q.inputs,rawCap:q.raw,unit:now};state.last=r;state.total=(state.total||0)+q.cost;delete state.offer;p.lastProcessorCapital=r;event(s,p.name+' voluntarily contributed actual processor working capital','processor working capital',[p.id,f.owner],r);return r;}


// Read-only owner/shareholder desk. Only actual prepared local opportunities
// and the actor's own consent and receipt are disclosed. Carrier identifiers,
// underlying stock/demand observations and other private actors stay sealed.
export function processorCapitalView(s,p){
 const ended=!!s.gameOver||!alive(p),rows=[];
 if(!ended&&s.people[p.id]===p){
  const viewer={...p,schedule:p.schedule?{...p.schedule}:undefined},shadow={...s,people:s.people.slice()};shadow.people[p.id]=viewer;
  for(const f of s.industry?.facilities||[]){
   // The visibility boundary precedes any preparation. A current titled
   // actor in the same district may request the existing command quote.
   if(!(f.shares?.[p.id]>0)||facilityWard(f)!==p.locationWard)continue;
   const actions={};
   for(const command of processorCapitalCommands)try{
    const a=prepareProcessorCapital(shadow,viewer,command+' '+f.id);
    actions[command]={cost:a.cost,wages:a.wages,inputs:a.inputs,durationUnits:a.units};
   }catch{}
   const proposal=f.owner===p.id&&f.processorCapital?.offer?.owner===p.id&&f.processorCapital.offer.week===s.week?{week:s.week,cost:f.processorCapital.offer.cost}:null;
   if(Object.keys(actions).length||proposal)rows.push({id:f.id,name:f.name,share:f.shares[p.id],controller:f.owner===p.id,cash:f.cash,actions,ownConsent:proposal});
  }
 }
 const r=p.lastProcessorCapital;
 const receipt=r?.contributor===p.id?{facility:r.facility,week:r.week,decision:r.decision==='declined'?'declined':'funded',capital:r.capital,
  ...(r.decision==='declined'?{}:{opening:r.opening,closing:r.closing,personalBefore:r.personalBefore,personalAfter:r.personalAfter,wagesBudget:r.wagesBudget,inputsBudget:r.inputsBudget})}:null;
 return {opportunities:rows,receipt};
}
