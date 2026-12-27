import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,actFootwear,actWardrobe,actPossession,census} from './game.mjs';
import {startCampaign} from './campaign-start.mjs';
import {footwearOffer,wardrobeOffers} from './industry.mjs';
import {footwearState,ownedPossessions,verifyPossessions,possessionView} from './possessions.mjs';
import {death,heirs} from './lives.mjs';
import {isOccupied,forced} from './action-time.mjs';
import {carryingView} from './carrying.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
const shop=s=>s.industry.facilities.find(f=>f.chain==='footwear');
function arrive(s=startCampaign()){
 act(s,'work 10');
 for(let i=0;i<30&&!shop(s)?.stock.footwear;i++)act(s,'next');
 act(s,'go market');assert.equal(footwearOffer(s,s.people[s.playerId]).available,true);
 return s;
}
test('ordinary fresh player earns, pays actual shop stock for one physical ID, takes it off, wears it again and can resume',()=>{
 const s=arrive(),p=s.people[0],money=census(s).money,unit=s.clock.units,cash=p.cash,stock=shop(s).stock.footwear;
 act(s,'buyshoes');const item=ownedPossessions(p)[0];assert.equal(p.cash,cash-7);assert.equal(shop(s).stock.footwear,stock-1);assert.equal(s.clock.units,unit+2);assert.ok(item.id&&item.equipped&&item.holder===p.id&&item.owner===p.id);
 assert.equal(p.footwear,undefined);assert.equal(footwearState(p).source,shop(s).id);assert.equal(carryingView(p).used,0);
 act(s,'putawayitem '+item.id);assert.equal(s.clock.units,unit+3);assert.equal(item.equipped,false);assert.equal(carryingView(p).used,1);assert.throws(()=>act(s,'buyshoes'),/replacement due/);
 act(s,'equipitem '+item.id);assert.equal(s.clock.units,unit+4);assert.equal(item.equipped,true);assert.equal(carryingView(p).used,0);assert.equal(ownedPossessions(p).length,1);assert.equal(census(s).money,money);
 const d=mkdtempSync(tmpdir()+'/item-');try{save(s,d+'/s');assert.deepEqual(load(d+'/s'),s);const cli=spawnSync(process.execPath,['play.mjs',d+'/s'],{input:'possessions\nquit\n',encoding:'utf8'});assert.equal(cli.status,0);assert.match(cli.stdout,/Pair of shoes/);}finally{rmSync(d,{recursive:true,force:true})}
});
test('actual detailed NPC uses the same purchase and timed equipment boundary; remote and copied actors cannot alter title',()=>{
 const s=arrive(start()),p=s.people[0],money=census(s).money;
 const present=()=>s.people.find(x=>x!==p&&x.rep&&x.age>=18&&footwearOffer(s,x).available&&!x.sick&&!forced(x)&&!isOccupied(x,s.clock.units));
 // Wait for a genuinely present available buyer, rather than moving a fixture.
 for(let i=0;i<96&&!present();i++)act(s,'idle 15m');
 const buyer=present();assert.ok(buyer,'real present detailed buyer');const unit=s.clock.units,before=buyer.cash;
 actFootwear(s,buyer,'buyshoes');const item=ownedPossessions(buyer)[0];assert.ok(item);assert.equal(buyer.cash,before-7);assert.equal(s.clock.units,unit+2);
 actPossession(s,buyer,'putawayitem '+item.id);assert.equal(s.clock.units,unit+3);assert.equal(item.equipped,false);assert.throws(()=>actPossession(s,{...buyer},'equipitem '+item.id));assert.throws(()=>act(s,'equipitem '+item.id));assert.equal(s.clock.units,unit+3);assert.equal(s.playerId,p.id);assert.equal(census(s).money,money);
 assert.equal(verifyPossessions(s),true);
});
test('an actual detailed buyer with a living legal heir transfers the existing object; heir collects only upon arrival',()=>{
 const s=arrive(start()),p=s.people[0],money=census(s).money;
 const legalHeir=x=>heirs(s,x).find(q=>q.age>=18&&!x.excludedChildren?.includes(q.id));
 const present=()=>s.people.find(x=>x!==p&&x.rep&&legalHeir(x)&&wardrobeOffers(s,x).offers.some(d=>d.product==='footwear'&&d.available));
 for(let i=0;i<192&&!present();i++)act(s,'idle 15m');
 const buyer=present();assert.ok(buyer);const heir=legalHeir(buyer);assert.ok(heir&&heir!==buyer);
 // Use the existing ordinary local gear purchase for a genuine payable shelf
 // item even if this buy is earlier than the replacement schedule.
 const cash=buyer.cash,unit=s.clock.units;
 actWardrobe(s,buyer,'buygear footwear');const item=ownedPossessions(buyer).at(-1);
 assert.equal(buyer.cash,cash-7);assert.equal(s.clock.units,unit+2);assert.ok(item.equipped);
 const ward=buyer.locationWard;death(s,buyer,'test estate');
 assert.equal(s.estateRegistry.at(-1).settlement.recipient,heir.id);
 assert.equal(item.owner,heir.id);assert.equal(item.type,'estate');assert.equal(item.ward,ward);
 const eligible=()=>possessionView(s,heir).find(x=>x.id===item.id)?.canCollect;
 for(let i=0;i<192&&!eligible();i++)act(s,'idle 15m');
 assert.ok(eligible());assert.equal(heir.locationWard,ward);
 const collection=s.clock.units;actPossession(s,heir,'collectitem '+item.id);
 assert.equal(s.clock.units,collection+1);assert.equal(item.type,'person');assert.equal(item.holder,heir.id);
 assert.equal(census(s).money,money);assert.equal(verifyPossessions(s),true);
});
test('heirless owned items remain in recorded estate custody; legacy records migrate exactly once',()=>{
 const s=arrive(),p=s.people[0],money=census(s).money;act(s,'buyshoes');
 const item=ownedPossessions(p)[0],ward=p.locationWard,id=item.id;death(s,p,'test estate');
 const estate=s.estateRegistry.at(-1);assert.equal(estate.settlement.recipient,null);assert.equal(estate.settlement.custody,'town');assert.equal(estate.settlement.unclaimedPossessions[0].id,id);assert.equal(item.owner,p.id);assert.equal(item.type,'estate');assert.equal(item.ward,ward);assert.equal(item.equipped,false);assert.equal(census(s).money,money);assert.equal(verifyPossessions(s),true);
 const t=start();const person=t.people[0];person.footwear={boughtWeek:1,replaceWeek:27,source:70};
 const d=mkdtempSync(tmpdir()+'/legacy-item-');try{save(t,d+'/old');const migrated=load(d+'/old');assert.equal(migrated.people[0].footwear,undefined);assert.equal(ownedPossessions(migrated.people[0]).length,1);assert.deepEqual(footwearState(migrated.people[0]),{boughtWeek:1,replaceWeek:27,source:70});save(migrated,d+'/new');assert.deepEqual(load(d+'/new'),migrated);}finally{rmSync(d,{recursive:true,force:true})}
});

 test('full loose inventory blocks taking off a worn object without time or title changes',()=>{
 const s=arrive(),p=s.people[0];act(s,'buyshoes');const item=ownedPossessions(p)[0];
 // Controlled capacity-only fixture; the player journey proving acquisition is above.
 p.stock={ordinaryFixture:16};const now=s.clock.units,old=structuredClone(s);
 assert.throws(()=>act(s,'putawayitem '+item.id),/unavailable/);assert.equal(s.clock.units,now);assert.deepEqual(s,old);
 p.stock.ordinaryFixture=15;act(s,'putawayitem '+item.id);assert.equal(carryingView(p).used,16);
 act(s,'equipitem '+item.id);assert.equal(carryingView(p).used,15);assert.equal(ownedPossessions(p)[0].id,item.id);
 });
