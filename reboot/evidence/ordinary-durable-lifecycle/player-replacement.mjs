import assert from 'node:assert/strict';
import{startCampaign}from'../../campaign-start.mjs';import{act,census}from'../../game.mjs';import{wardrobeOffers}from'../../industry.mjs';import{ownedPossessions,verifyPossessions}from'../../possessions.mjs';import{wardrobeDesign}from'../../wardrobe.mjs';import{durableReplacementDue}from'../../durable-lifecycle.mjs';import{save,load}from'../../save.mjs';import{forced}from'../../action-time.mjs';
const s=startCampaign(1851,{ordinaryDurableLifecycle:true}),p=s.people[0],money=census(s).money,key='work-apron',design=wardrobeDesign(key);const shop=()=>s.industry.facilities.find(f=>f.footwear);
const run=c=>{for(let i=0;i<30;i++){if(forced(p))act(s,'sleep 8h');const r=act(s,c);if(!r?.forcedRest&&!r?.travelOnly)return r;}throw Error('Unavailable '+c);};
let item=null,replacement=null;
for(let i=0;i<180&&!s.gameOver;i++){
 for(let j=0;j<3&&p.cash<25;j++){try{run('work 10')}catch{break;}}
 if(p.locationWard!==3)while(p.locationWard!==3&&!s.gameOver)run('walk 3');
 const offer=wardrobeOffers(s,p).offers.find(x=>x.product===key&&x.available);
 if(item&&s.week<item.replaceWeek)assert.equal(durableReplacementDue(s,p,design),false);
 if(offer&&(!item||s.week>=item.replaceWeek)){
  const cash=p.cash,stock=shop().stock[key],at=s.clock.units,r=run('buygear '+key),newItem=ownedPossessions(p).find(x=>x.id===r.item);
  assert.equal(r.paid,offer.price);assert.equal(p.cash,cash-offer.price);assert.equal(shop().stock[key],stock-1);assert.equal(s.clock.units-at,2);assert.ok(newItem&&newItem.equipped);
  if(!item){item=newItem;assert.equal(durableReplacementDue(s,p,design),false);console.log(JSON.stringify({stage:'first',week:s.week,id:item.id,price:item.paid,due:item.replaceWeek,stockBefore:stock,cashBefore:cash,person:p.name}));}
  else{assert.ok(ownedPossessions(p).includes(item));assert.equal(item.equipped,false);assert.equal(durableReplacementDue(s,p,design),false);replacement=newItem;console.log(JSON.stringify({stage:'replacement',week:s.week,old:item.id,oldDue:item.replaceWeek,new:replacement.id,price:replacement.paid,due:replacement.replaceWeek,stockBefore:stock,cashBefore:cash,person:p.name}));break;}
 }
 assert.equal(census(s).money,money);run('next');
}
assert.ok(item&&replacement,'No genuine within-horizon player replacement opportunity');assert.equal(verifyPossessions(s),true);assert.equal(census(s).money,money);save(s,'player-worn-replacement.save');assert.deepEqual(load('player-worn-replacement.save'),s);
