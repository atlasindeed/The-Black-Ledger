import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,act,census} from './game.mjs';
import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';
const sum=o=>Object.values(o).reduce((a,v)=>a+v,0);
function check(s){for(const a of [s.town,s.region,s.court,s.bank,s.government,s.federal]){const l=a.poolLedger,st=l.last;assert.equal(st.opening+sum(st.received)-sum(st.spent),st.closing);assert.equal(l.firstCash+sum(l.received)-sum(l.spent),st.closing);assert.equal(st.week,s.week);}}
test('real aggregate payroll, textile trade, food imports and user receipt settle through shared accounts',()=>{
 const s=startCampaign(),money=census(s).money;check(s);
 act(s,'work 10');act(s,'next');check(s);
 const reg=s.region.poolLedger.last,town=s.town.poolLedger.last;
 assert.equal(reg.received['cooperative fibre inputs'],s.wards.reduce((n,w)=>n+w.finance.last.inputCosts,0));
 assert.equal(reg.spent['cooperative textile exports'],s.wards.reduce((n,w)=>n+w.finance.last.exportReceipts,0));
 assert.equal(town.received['aggregate cooperative payroll'],s.wards.reduce((n,w)=>n+w.finance.last.aggregatePayroll,0));
 assert.equal(town.spent['aggregate food imports'],4*s.wards.reduce((n,w)=>n+w.production.last.regionalAggregate,0));
 assert.equal(town.spent['named food imports'],4*s.wards.reduce((n,w)=>n+w.production.last.regionalNamed,0));
 assert.equal(census(s).money,money);
});
test('shared account witnesses remain exact across real saves and annual close',()=>{
 const s=startCampaign(),money=census(s).money;advanceWorld(s,8);check(s);
 const d=mkdtempSync(join(tmpdir(),'pool-ledger-'));try{save(s,join(d,'save'));const q=load(join(d,'save'));assert.deepEqual(q,s);advanceWorld(s,2);advanceWorld(q,2);assert.deepEqual(q,s);check(q);assert.equal(census(q).money,money);}finally{rmSync(d,{recursive:true,force:true});}
});
test('load of a legacy account begins with actual present funds, no invented past transfers',()=>{
 const s=startCampaign();advanceWorld(s,2);for(const a of [s.town,s.region,s.court,s.bank,s.government,s.federal])delete a.poolLedger;const initial=s.town.cash,week=s.week;
 advanceWorld(s,1);check(s);assert.equal(s.town.poolLedger.firstCash,initial);assert.equal(s.town.poolLedger.firstWeek,week+1);assert.equal(s.town.poolLedger.periods,1);
});
