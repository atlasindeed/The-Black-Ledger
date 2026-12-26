// Optional prospective ordinary tax basis, not an assertion of prior law.
// Keep existing four-week review dates/rate, existing taxable parties and
// cash limits. Earlier untaxed observations are not reconstructed. This is
// bounded fiscal evidence, not an account, new money or automatic repayment.
import {receiptsWithoutCapital} from './market.mjs';
import {industryPolicy} from './industry-definitions.mjs';
const ordinaryMarkets=new Set(['bread','tuition','cloth','freight']);
const enabled=s=>s.ordinaryPeriodTaxBasis===true||s.civicPolicyCharter===true&&!!s.government?.civicPolicyDocket?.proclamations.some(p=>p.kind==='ordinary-period-tax'&&p.effectiveWeek<=s.week&&s.week<=p.until);
export function ordinaryPeriodAccount(s,b){
 if(!b||b.construction)return null;
 if(s.firms?.[b.id]===b)return !b.illicit&&ordinaryMarkets.has(b.market)?'firm:'+b.id:null;
 if(s.industry?.facilities?.[b.id]===b&&!b.outside&&industryPolicy(b).local)return 'facility:'+b.id;
 return null;
}
const calendarStart=w=>w-(w-1)%4;
const previousOperatingCosts=b=>Object.entries(b.pending?.spent||{}).filter(([k])=>k!=='dividend'&&k!=='municipal tax').reduce((n,[,v])=>n+v,0);
export function observeOrdinaryTaxWeek(s){
 if(!enabled(s))return null;
 const g=s.government,start=calendarStart(s.week),prior=g.ordinaryPeriodTax;
 const period=prior?.start===start?prior:{start,end:start+3,weeks:[],accounts:{},assessments:{},lastReview:prior?.lastReview??null};
 if(period.weeks.includes(s.week))return period;
 period.weeks.push(s.week);
 for(const b of [...s.firms,...s.industry?.facilities||[]]){
  const key=ordinaryPeriodAccount(s,b);if(!key)continue;
  const received=receiptsWithoutCapital(b),spent=previousOperatingCosts(b),net=received-spent;
  const a=period.accounts[key]??={received:0,spent:0,net:0,rows:[]};
  a.received+=received;a.spent+=spent;a.net+=net;a.rows.push({week:s.week,received,spent,net});
 }
 g.ordinaryPeriodTax=period;return period;
}
export function prepareOrdinaryPeriodTax(s,b,legacyNet){
 if(!enabled(s)||s.week%4!==0)return null;
 const key=ordinaryPeriodAccount(s,b);if(!key)return null;
 const p=s.government.ordinaryPeriodTax;
 if(!p||p.end!==s.week||!p.weeks.includes(s.week))throw Error('Ordinary tax period requires current actual settlement observation');
 if(p.assessments[key])return {already:true,key};
 const complete=p.weeks.length===4&&p.weeks.every((w,i)=>w===p.start+i),net=complete?(p.accounts[key]?.net??0):legacyNet;
 return {key,week:s.week,start:p.start,end:p.end,weeks:[...p.weeks],basis:complete?'complete four-week recorded net':'legacy current week (partial initial window)',net,assessed:Math.floor(Math.max(0,net)*.04),cashBefore:b.cash};
}
export function recordOrdinaryPeriodTax(s,a,paid){
 if(!a||a.already)return;
 const p=s.government.ordinaryPeriodTax;if(!p||p.end!==a.week||p.assessments[a.key])throw Error('Duplicate or stale ordinary tax record');
 if(!Number.isSafeInteger(paid)||paid!==Math.min(a.cashBefore,a.assessed))throw Error('Ordinary tax payment must match real capped authority');
 p.assessments[a.key]={...a,paid};
}
export function finishOrdinaryTaxReview(s){
 if(!enabled(s)||s.week%4!==0)return;
 const p=s.government.ordinaryPeriodTax;if(!p||p.end!==s.week)return;
 const rows=Object.values(p.assessments),paid=rows.reduce((n,x)=>n+x.paid,0),assessed=rows.reduce((n,x)=>n+x.assessed,0);
 p.lastReview={week:s.week,start:p.start,weeks:[...p.weeks],complete:p.weeks.length===4&&p.weeks.every((w,i)=>w===p.start+i),assessed,paid,accounts:structuredClone(p.accounts),assessments:structuredClone(p.assessments)};
}
