import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {load,save} from './save.mjs';
import {advanceWorld,census} from './game.mjs';
const [path,weeks='26',mode='off']=process.argv.slice(2);
const s=load(path),money=census(s).money,start=s.week;
if(mode==='on')s.ordinaryOutletPortfolioReview=true;
const data=()=>{const all=s.industry.facilities.filter(f=>f.outlet),open=all.filter(f=>!f.closed),unproven=open.filter(f=>!f.outlet.sold);
 return {mode,week:s.week,money:census(s).money,all:all.length,open:open.length,neverSold:unproven.length,neverSoldCash:unproven.reduce((n,f)=>n+f.cash,0),sales:all.reduce((n,f)=>n+f.outlet.sold,0),wages:all.reduce((n,f)=>n+f.outlet.wages,0),foundings:all.filter(f=>f.outlet.opened>=start).length,hungry:s.people.filter(p=>!p.dead&&!p.departed&&p.hungry).length,blocked:s.people.filter(p=>p.lastOutletExpansionReview?.week===s.week&&!p.lastOutletExpansionReview.expand).length,wholesale:s.outletSupplyBulletin?.goods.reduce((n,x)=>n+x.quantity,0)};
};
console.log(JSON.stringify(data()));
for(let i=0;i<Number(weeks);i++){advanceWorld(s,1);assert.equal(census(s).money,money);console.log(JSON.stringify(data()));}
const d=mkdtempSync(join(tmpdir(),'outlet-audit-'));try{const f=join(d,'s.save');save(s,f);const q=load(f);assert.deepEqual(q,s);advanceWorld(q,1);advanceWorld(s,1);assert.deepEqual(q,s);console.log(JSON.stringify({mode,verified:true,nextWeek:s.week}));}finally{rmSync(d,{recursive:true,force:true});}
