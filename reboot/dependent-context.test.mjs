import test from 'node:test';import assert from 'node:assert/strict';
import {start,census} from './game.mjs';import {pay} from './market.mjs';import {wardFood,resetWardFood} from './ward-production.mjs';import {disposition} from './disposition.mjs';
function scenario(repeated,remote=false,greed=.65){
 const s=start(),money=census(s).money,p=s.people[68],q=s.people[69],c=s.people[333];assert.ok(c.parents.includes(p.id)&&c.parents.includes(q.id)&&c.homeWard===p.homeWard);
 const d=disposition(p);p.traits={...d.traits,greed};p.tastes={...d.tastes,savings:.75};p.virtue=null;
 pay(p,s.town,p.cash-10,'test household spent reserves');pay(q,s.town,q.cash,'test household spent reserves');if(c.cash)pay(c,s.town,c.cash,'test household spent reserves');
 if(remote)p.locationWard=1;
 if(repeated){c.wardProvision={week:s.week,ward:c.homeWard,fulfilled:false,source:null,payer:c.id,paid:0};c.hungry=true;}
 ++s.week;resetWardFood(s);const r=wardFood(s,c.homeWard,s.wards[c.homeWard].workers);
 assert.ok(p.wardProvision.fulfilled);assert.equal(census(s).money,money);return {p,c,r};
}
test('same parent with a prior local unmet need voluntarily funds the next portion from actual reserves',()=>{
 const first=scenario(false),repeated=scenario(true);
 assert.equal(first.c.wardProvision.fulfilled,false);assert.equal(first.p.cash,6);
 assert.ok(repeated.c.wardProvision.fulfilled);assert.equal(repeated.c.wardProvision.payer,repeated.p.id);assert.equal(repeated.c.wardProvision.paid,4);assert.equal(repeated.p.cash,2);
});
test('repeated hardship cannot compel an unwilling parent or move funds from a remote low-reserve parent',()=>{
 for(const x of [scenario(true,true),scenario(true,false,.9)]){assert.equal(x.c.wardProvision.fulfilled,false);assert.equal(x.p.cash,6);}
});
