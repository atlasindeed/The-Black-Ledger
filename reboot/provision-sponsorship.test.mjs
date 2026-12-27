import test from 'node:test';import assert from 'node:assert/strict';
import {start,advanceWorld,census} from './game.mjs';
import {pay} from './market.mjs';
import {stapleAvailability,settleStapleServing} from './industry.mjs';
import {startCampaign} from './campaign-start.mjs';
import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';

function fixture(){
 const s=start(),money=census(s).money;advanceWorld(s,1);
 const resident=s.people[154],relative=s.people[156];
 assert.ok(resident.age>=65&&!resident.rep&&resident.children.includes(relative.id)&&relative.cash>=8);
 assert.equal(resident.homeWard,3);
 relative.homeWard=relative.locationWard=4;
 pay(resident,s.town,resident.cash,'fixture spent resident reserves');
 const partner=s.people[resident.partner];if(partner?.cash)pay(partner,s.town,partner.cash,'fixture spent spouse reserves');
 delete resident.wardProvision;
 assert.ok(stapleAvailability(s,resident).length);
 return {s,resident,relative,money};
}
test('an existing cross-ward family-sponsored household core meal clears local industry stock',()=>{
 const {s,resident,relative,money}=fixture();
 const cash=relative.cash,region=s.region.foodPortions,sale=settleStapleServing(s,3,relative,resident,'core');
 assert.ok(sale);const f=s.industry.facilities[sale.facility];
 assert.equal(sale.paid,4);assert.equal(relative.cash,cash-4);assert.equal(resident.cash,0);
 assert.equal(s.region.foodPortions,region);assert.equal(f.pending.received['household staple core'],4);
 assert.equal(resident.wardProvision.payer,relative.id);assert.equal(resident.wardProvision.facility,f.id);
 assert.equal(resident.wardProvision.source,'local');assert.equal(resident.hungry,false);
 const stock=f.stock[sale.item];assert.equal(settleStapleServing(s,3,relative,resident,'core'),null);
 assert.equal(relative.cash,cash-4);assert.equal(f.stock[sale.item],stock);assert.equal(census(s).money,money);
 const d=mkdtempSync(join(tmpdir(),'household-sponsor-'));try{save(s,join(d,'save'));assert.deepEqual(load(join(d,'save')),s);}finally{rmSync(d,{recursive:true,force:true});}
});
test('remote unrelated, player-controlled or elective purchase cannot use cross-ward household sponsorship',()=>{
 const {s,resident,relative,money}=fixture();const stranger=s.people.find(p=>!p.dead&&!p.departed&&p.homeWard===4&&p.cash>=8&&!resident.children.includes(p.id)&&p.id!==resident.partner);
 const cash=relative.cash,other=stranger.cash;
 assert.equal(settleStapleServing(s,3,stranger,resident,'core'),null);
 assert.equal(settleStapleServing(s,3,relative,resident,'extra'),null);
 assert.equal(settleStapleServing(s,3,relative,resident,'stocked'),null);
 s.playerId=relative.id;assert.equal(settleStapleServing(s,3,relative,resident,'core'),null);
 assert.equal(relative.cash,cash);assert.equal(stranger.cash,other);assert.equal(census(s).money,money);
});

test('an unattended opening city pays the real local stall rather than importing the same sponsored meal',()=>{
 const s=startCampaign(1851),money=census(s).money;
 advanceWorld(s,10);assert.equal(s.week,11);
 const resident=s.people[67],payer=s.people[68],r=resident.wardProvision;
 assert.equal(resident.homeWard,2);assert.equal(payer.homeWard,0);
 assert.deepEqual(r,{week:11,ward:2,fulfilled:true,source:'local',payer:payer.id,paid:4,item:'chickens',facility:19});
 const sales=s.industry.journal.filter(x=>x.week===s.week&&x.consumer===resident.id&&x.purpose==='core');
 assert.equal(sales.length,1);assert.equal(sales[0].payer,payer.id);assert.equal(sales[0].qty,1);assert.equal(sales[0].amount,4);
 const customers=s.wards[2].production.last.customers.filter(x=>x.person===resident.id);
 assert.equal(customers.length,1);assert.equal(customers[0].facility,r.facility);
 assert.ok(s.industry.facilities[r.facility].statement.received['household staple core']>=4);
 assert.equal(census(s).money,money);
});
