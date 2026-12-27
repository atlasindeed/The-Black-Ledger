// Shared funded wage offer: local controlling owner posts ordinary terms;
// only a real applicant accepting a still-funded notice receives a contract.
import {industryPolicy} from './industry-definitions.mjs';
import {industryPayrollRate} from './industrial-wage-claims.mjs';
import {facilityWard} from './information.mjs';
import {contractedWage,wageOfferBudget,recordAgreedWage} from './wage-contract.mjs';
import {actionUnits,clockUnits,forced,isOccupied,timeOf} from './action-time.mjs';
import {disposition} from './disposition.mjs';
import {event} from './actor-records.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const trading=k=>k==='goods'||k==='staple wholesale dispatch'||k.startsWith('household staple ')||k==='ordinary external goods'||k==='ordinary paid local cartage';
function chain(s,f){const c=s.industry?.chains.find(c=>c.id===f?.chain&&c.facilities.includes(f?.id));return c&&!c.directSource&&f&&!f.outside&&!f.closed&&!f.construction&&!f.outlet&&!f.workshop&&!f.corporate&&!f.corporateCustody&&industryPolicy(f).local&&industryPayrollRate(c)===industryPolicy(f).rate?c:null;}
export function industrialOfferBudget(s,f,rate){
 const c=chain(s,f);if(!c||!f.statement||![s.week,s.week-1].includes(f.statement.week)||!valid(rate)||rate<=industryPolicy(f).rate||f.workers.length>=f.capacityWorkers||s.industry.forwardOrders?.some(o=>o.status==='reserved'&&(o.worker!=null&&o.processor===f.id||o.carrier===f.id)))return null;
 const st=f.statement,receipts=Object.entries(st.received).filter(([k])=>trading(k)).reduce((n,[,x])=>n+x,0);
 const costs=Object.entries(st.spent).filter(([k])=>k!=='industrial payroll'&&!k.includes('dividend')).reduce((n,[,x])=>n+x,0);
 if(st.opening+Object.values(st.received).reduce((a,b)=>a+b,0)-Object.values(st.spent).reduce((a,b)=>a+b,0)!==st.closing)return null;
 const base=industryPolicy(f).rate,existing=f.workers.reduce((n,id)=>n+contractedWage(f,id,s.week+2,base),0),planned=existing+rate,claims=(f.formerWageClaims||[]).reduce((n,x)=>n+Math.max(0,x.amount-x.paid),0);
 return wageOfferBudget({receipts,reserve:planned,cash:f.cash,unpaidClaims:claims,otherCosts:costs,plannedPayroll:planned});
}
function authority(s,p,f){return alive(p)&&s.people[p.id]===p&&p.age>=18&&!p.sick&&!(p.restrictedUntil>clockUnits(s))&&f?.owner===p.id&&f.shares?.[p.id]>0&&p.locationWard===facilityWard(f);}
export function currentIndustrialHiringOffer(s,f){
 const a=f?.industrialHiringOffer;
 if(s.ordinaryIndustrialWageOffers!==true||!a||a.status!=='posted'||a.postedWeek>s.week||a.expiresWeek<s.week||a.owner!==f.owner||!alive(s.people[a.owner])||!(f.shares?.[a.owner]>0)||!industrialOfferBudget(s,f,a.rate)?.affordable)return null;
 return a;
}
export function industrialNoticeRate(s,f){return currentIndustrialHiringOffer(s,f)?.rate??industryPolicy(f).rate;}
export function industrialPlannedPayroll(s,f,rate=industrialNoticeRate(s,f)){return f.workers.reduce((n,id)=>n+contractedWage(f,id,s.week+2,industryPolicy(f).rate),rate);}
export function prepareIndustrialHiringOffer(s,p,line){
 const [action,id,rate,extra]=line.trim().split(/\s+/),f=s.industry?.facilities[Number(id)],n=Number(rate);
 if(s.ordinaryIndustrialWageOffers!==true||action!=='postindustrialwage'||!/^\d+$/.test(id??'')||!/^\d+$/.test(rate??'')||extra||!authority(s,p,f)||forced({...p,schedule:p.schedule?{...p.schedule}:undefined})||isOccupied(p,clockUnits(s))||currentIndustrialHiringOffer(s,f)||!industrialOfferBudget(s,f,n)?.affordable)throw Error('Need actual local controlling owner, a funded vacancy and genuine trading receipts supporting the offered wage.');
 return {action,facility:f.id,rate:n,owner:p.id,ward:facilityWard(f),week:s.week,units:actionUnits(action)};
}
export function finishIndustrialHiringOffer(s,p,a){
 const now=clockUnits(s),f=s.industry?.facilities[a.facility],b=industrialOfferBudget(s,f,a.rate);
 if(!authority(s,p,f)||p.schedule?.current!==a||a.action!=='postindustrialwage'||a.until!==now||a.until-a.start!==actionUnits(a)||a.week!==s.week||a.owner!==p.id||a.ward!==p.locationWard||currentIndustrialHiringOffer(s,f)||!b?.affordable)return null;
 const offer={id:f.id+':'+now,owner:p.id,facility:f.id,ward:a.ward,rate:a.rate,postedWeek:s.week,postedUnit:now,expiresWeek:s.week+1,budget:b,status:'posted'};
 f.industrialHiringOffer=offer;p.lastIndustrialHiringOffer={...offer};event(s,p.name+' posted funded industrial wage terms','industrial wage offer',[p.id],offer);return offer;
}
export function acceptIndustrialHiringOffer(s,p,f,notice){
 const a=currentIndustrialHiringOffer(s,f);
 if(!a||notice.offerId!==a.id||notice.rate!==a.rate||f.wageContracts?.[p.id]?.terms.some(t=>t.approvedWeek===s.week))return null;
 const budget=industrialOfferBudget(s,f,a.rate);if(!budget?.affordable)return null;
 const proposal={worker:p.id,rate:a.rate,offerId:a.id,owner:a.owner,postedWeek:a.postedWeek,acceptedWeek:s.week,ward:a.ward};
 const terms=recordAgreedWage(f,p.id,{fullWeek:a.rate,approvedWeek:s.week,unit:clockUnits(s),owner:a.owner,effectiveSettlementWeek:s.week+2,budget,proposal});
 a.status='accepted';a.worker=p.id;a.acceptedWeek=s.week;a.acceptedUnit=clockUnits(s);a.terms=structuredClone(terms);
 event(s,p.name+' accepted posted industrial wage terms','industrial wage agreement',[p.id,a.owner],{facility:f.id,offerId:a.id,rate:a.rate,effectiveSettlementWeek:terms.effectiveSettlementWeek,budget});return terms;
}
export function chooseIndustrialHiringOffer(s,p){
 if(s.ordinaryIndustrialWageOffers!==true||!alive(p)||p.id===s.playerId||p.sick||forced({...p,schedule:p.schedule?{...p.schedule}:undefined})||isOccupied(p,clockUnits(s)))return null;
 const t=timeOf(clockUnits(s));if(t.weekday!==6||t.dayUnit<32||t.dayUnit>48)return null;
 const d=disposition(p);if(!(d.virtue==='diligence'||d.traits.greed>.35))return null;
 for(const f of s.industry.facilities){if(!authority(s,p,f)||currentIndustrialHiringOffer(s,f))continue;const rate=industryPolicy(f).rate+1;if(industrialOfferBudget(s,f,rate)?.affordable)return prepareIndustrialHiringOffer(s,p,'postindustrialwage '+f.id+' '+rate);}
 return null;
}
