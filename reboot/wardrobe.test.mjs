import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,actWardrobe,census} from './game.mjs';
import {wardrobeOffers} from './industry.mjs';
import {ownedPossessions,verifyPossessions} from './possessions.mjs';
import {outfitView,wardrobeDesign,wardrobeStock,wardrobeAppearance} from './wardrobe.mjs';
import {carryingUsed} from './carrying.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {isOccupied,forced} from './action-time.mjs';
const shop=s=>s.industry.facilities.find(f=>f.chain==='footwear');
const ordinaryWeek=s=>{try{act(s,'work 10')}catch{}if(s.people[0].cash<20)try{act(s,'work 10')}catch{}act(s,'go market');};
const seek=(s,key,limit=55)=>{for(let i=0;i<limit&&!s.gameOver;i++){ordinaryWeek(s);const o=wardrobeOffers(s,s.people[0]).offers.find(x=>x.product===key);if(o?.available)return o;act(s,'next');}throw Error('No genuine advertised stock found for '+key);};
test('one ordinary sixpenny life buys both boot variants and a separate layered accessory from finite staffed local stock',()=>{
 const s=startCampaign(),p=s.people[0],money=census(s).money,items=new Map(),needed=new Set(['work-boots','dress-boots','leather-belt','work-apron','leather-waistcoat']);
 for(let i=0;i<85&&needed.size&&!s.gameOver;i++){
  ordinaryWeek(s);
  for(const offer of wardrobeOffers(s,p).offers.filter(x=>needed.has(x.product)&&x.available)){
   const cash=p.cash,units=s.clock.units,stock=shop(s).stock[offer.product];
   const receipt=act(s,'buygear '+offer.product);assert.equal(receipt.paid,offer.price);assert.equal(p.cash,cash-offer.price);assert.equal(s.clock.units,units+2);assert.equal(shop(s).stock[offer.product],stock-1);
   const item=ownedPossessions(p).find(x=>x.id===receipt.item);assert.ok(item&&item.equipped&&item.variant===offer.variant);items.set(offer.product,item);needed.delete(offer.product);
  }
  if(needed.size)act(s,'next');
 }
 assert.equal(needed.size,0);const work=items.get('work-boots'),dress=items.get('dress-boots'),belt=items.get('leather-belt'),apron=items.get('work-apron'),waistcoat=items.get('leather-waistcoat');
 assert.equal(work.equipped,false);assert.equal(dress.equipped,true);assert.equal(belt.equipped,true);assert.equal(apron.equipped,true);assert.equal(waistcoat.equipped,true);assert.equal(carryingUsed(p),1);
 assert.ok(outfitView(s,p).slots.some(x=>x.slot==='torso'&&x.layer==='outer'));assert.ok(outfitView(s,p).slots.some(x=>x.slot==='torso'&&x.layer==='middle'));
 assert.ok(wardrobeDesign('work-boots').warmth>wardrobeDesign('dress-boots').warmth);assert.ok(wardrobeDesign('dress-boots').formality>wardrobeDesign('work-boots').formality);
 const time=s.clock.units;act(s,'equipitem '+work.id);assert.equal(s.clock.units,time+1);assert.equal(work.equipped,true);assert.equal(dress.equipped,false);assert.equal(belt.equipped,true);assert.equal(waistcoat.equipped,true);assert.equal(apron.equipped,true);
 assert.equal(wardrobeAppearance(s,p).find(x=>x.slot==='feet').variant,'stout-work-boots');assert.equal(verifyPossessions(s),true);
 const f=shop(s),a=f.footwear;assert.equal(a.made,a.sold+wardrobeStock(f));for(const [k,x] of Object.entries(a.byProduct)){assert.equal(x.made,x.sold+(f.stock[k]||0));assert.equal(x.receipts,x.sold*wardrobeDesign(k).price);}
 assert.equal(census(s).money,money);const d=mkdtempSync(tmpdir()+'/wardrobe-');try{save(s,d+'/s');assert.deepEqual(load(d+'/s'),s)}finally{rmSync(d,{recursive:true,force:true})}
});
test('same actual local availability for detailed NPC; remote or unstocked item is rejected without new time or property',()=>{
 const s=startCampaign(),p=s.people[0],money=census(s).money;const before=structuredClone(s);assert.throws(()=>act(s,'buygear work-boots'));assert.deepEqual(s,before);
 seek(s,'work-boots');
 const present=()=>s.people.find(q=>q!==p&&q.rep&&q.age>=18&&!q.dead&&!q.departed&&!q.sick&&!forced(q)&&!isOccupied(q,s.clock.units)&&wardrobeOffers(s,q).offers.some(x=>x.product==='work-boots'&&x.available));
 for(let i=0;i<96&&!present();i++)act(s,'idle 15m');const q=present();assert.ok(q,'a genuinely present adult buyer');
 const cash=q.cash,time=s.clock.units,stock=shop(s).stock['work-boots'];const r=actWardrobe(s,q,'buygear work-boots');
 assert.ok(ownedPossessions(q).some(x=>x.id===r.item&&x.equipped));assert.equal(q.cash,cash-r.paid);assert.equal(s.clock.units,time+2);assert.equal(shop(s).stock['work-boots'],stock-1);assert.equal(census(s).money,money);
});
