import test from 'node:test';import assert from 'node:assert/strict';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {enableOrdinaryMakerProvenance,verifyMakerProvenance} from './maker-provenance.mjs';
import {enableMakerQuality,qualityDefinition} from './maker-quality.mjs';
import {advanceWorld,census} from './game.mjs';
import {durableReplacementDue} from './durable-lifecycle.mjs';
import {purchaseDurable,verifyPossessions} from './possessions.mjs';
const basic={product:'earthenware',label:'Ordinary household vessel',slot:null};
for(const seed of [1851,1853])test('real funded workmanship and household functional substitution '+seed,()=>{
 const s=startIntegratedExperimental(seed);enableOrdinaryMakerProvenance(s);enableMakerQuality(s);const money=census(s).money;advanceWorld(s,13);
 assert.equal(census(s).money,money);assert.ok(verifyMakerProvenance(s));assert.ok(verifyPossessions(s));
 const goods=s.people.flatMap(p=>p.durables??[]),careful=goods.filter(x=>x.item==='careful-earthenware');
 assert.ok(careful.length>0);assert.ok(goods.some(x=>x.item==='earthenware'&&x.workmanshipChoice));
 assert.ok(careful.some(x=>x.workmanshipChoice.ordinaryLocallyVisible||x.workmanshipChoice.ordinaryRegionAvailable));
 for(const x of careful){assert.equal(x.paid,4);assert.equal(x.replaceWeek-x.boughtWeek,260);assert.equal(x.makerOrigin.work.workmanship.workUnits,2);assert.ok(x.workmanshipChoice.beforeCash-x.paid>=x.workmanshipChoice.reserve);assert.equal(x.makerOrigin.material.paidPerLot,2);}
 for(const f of s.industry.facilities.filter(f=>f.workshop?.qualityWork)){const q=f.workshop.qualityWork;assert.equal(q.workUnits,q.ordinary+2*q.careful);assert.equal(q.materialLots,q.ordinary+q.careful);assert.ok(q.workUnits<=q.availableUnits);assert.equal(q.careful,q.sold+(f.stock['careful-earthenware']||0));}
 for(let i=0;i<13&&!(s.region.stock.earthenware>0);i++)advanceWorld(s,1);
 const old=s.people.find(p=>!p.dead&&!p.departed&&p.cash>=3&&p.durables?.filter(x=>['earthenware','careful-earthenware'].includes(x.item)).length===1&&p.durables.some(x=>x.item==='careful-earthenware'&&x.type==='household'&&x.ward===p.homeWard));
 assert.ok(old);const item=old.durables.find(x=>x.item==='careful-earthenware');assert.ok(s.region.stock.earthenware>0);
 s.week=item.boughtWeek+156;assert.equal(durableReplacementDue(s,old,basic),false);assert.equal(durableReplacementDue(s,old,qualityDefinition(s,item.item)),false);
 s.week=item.replaceWeek;s.clock.units=(s.week-1)*672;assert.equal(durableReplacementDue(s,old,basic),true);
 const after=purchaseDurable(s,{payer:old,seller:s.region,definition:basic,price:3,household:true,replaceExpiredHousehold:true});
 assert.equal(after.replaced,item.id);assert.equal(s.retiredPossessions.household[item.id].item,'careful-earthenware');assert.equal(s.retiredPossessions.household[item.id].makerOrigin.product,'careful-earthenware');assert.equal(old.durables.filter(x=>['earthenware','careful-earthenware'].includes(x.item)).length,1);assert.equal(census(s).money,money);
});
