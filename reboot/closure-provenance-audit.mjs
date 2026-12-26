// Read-only ordinary whole-world closure provenance. The final weekly statement
// may record transactions after the operating-phase closure; do not retroactively
// claim causation from a later balance. Separate voluntary choices from forced state.
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';
import {crew} from './careers.mjs';import {lawfulStandaloneFirm} from './market.mjs';
import assert from 'node:assert/strict';
const seed=Number(process.argv[2]??1851),weeks=Number(process.argv[3]??260),s=startCampaign(seed,{fullWorld:true}),money=census(s).money;
const count={},records=[];let prior=new Map();const sum=o=>Object.values(o??{}).reduce((n,x)=>n+x,0);
for(let i=0;i<weeks;i++){
 prior=new Map(s.firms.map(b=>[b.id,{cash:b.cash,open:!b.closed,stock:sum(b.stock),crew:crew(s,b).length,site:b.premise?.siteId??null}]));
 const before=s.events.length;advanceWorld(s,1);assert.equal(census(s).money,money);
 for(const [,,e] of s.events.slice(before)){if(e.kind!=='closure')continue;const b=s.firms[e.firm];if(!b)continue;const q=b.statement??{},p=prior.get(b.id)??null,domain=lawfulStandaloneFirm(b)?'ordinary':'other',reason=e.reason??'unrecorded';const key=domain+' / '+reason;
 const stat=count[key]??={events:0,noRecordedOpeningStock:0,noRecordedFinalStock:0,noWages:0,zeroFinalReceipts:0,withReceipts:0,voluntary:0};
 stat.events++;if(reason==='voluntary owner closure')stat.voluntary++;
 if(p?.stock===0)stat.noRecordedOpeningStock++;if(sum(b.stock)===0)stat.noRecordedFinalStock++;
 if(!(q.spent?.payroll||q.spent?.shift))stat.noWages++;
 const sales=(q.received?.sales||0)+(q.received?.goods||0)+(q.received?.freight||0)+(q.received?.['household bread']||0)+(q.received?.tuition||0)+(q.received?.['professional tuition']||0)+(q.received?.meal||0);
 if(sales===0)stat.zeroFinalReceipts++;else stat.withReceipts++;
 if(domain==='ordinary')records.push({week:s.week,firm:b.id,trade:b.market,reason,opening:p,closing:{cash:b.cash,stock:sum(b.stock),crew:crew(s,b).length,site:b.premise?.siteId??null},closureCash:e.cash??null,closureReceipts:e.receipts??null,recordedEndPeriodReceipts:sales,recordedWages:(q.spent?.payroll||0)+(q.spent?.shift||0),recordedExpenses:sum(q.spent)});
 }
}
console.log(JSON.stringify({seed,weeks,money,count,ordinaryClosures:records},null,2));
