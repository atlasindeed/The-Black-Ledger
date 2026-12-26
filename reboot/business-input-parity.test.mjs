import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,act,actBusinessInput,census} from './game.mjs';import {businessInputView} from './local-business-input.mjs';import {clockUnits,isOccupied} from './action-time.mjs';import {save,load} from './save.mjs';
const d=JSON.parse(readFileSync(new URL('./industry-local-coal-example.json',import.meta.url),'utf8'));
function fixture(){
 const s=startCampaign(1851,{fullWorld:true,extraIndustries:[d]});advanceWorld(s,4);act(s,'idle 6h');
 const b=s.firms[10],p=s.people[b.owner],f=s.industry.facilities.find(x=>x.chain===d.id&&x.stage===2);assert.equal(p.locationWard,4);assert.ok(!isOccupied(p,clockUnits(s)));assert.ok(f.stock.coal>0);assert.ok(b.payrollReceipt.paid>0);return{s,b,p,f,money:census(s).money};
}
function explicit(s,p,b,f,invoke){
 const prior=structuredClone(s),view=businessInputView(s,p).find(x=>x.buyer===b.id);assert.ok(view);assert.equal(view.observed,null);assert.deepEqual(s,prior);
 assert.throws(()=>invoke('buybusinessinput '+b.id+' '+f.id+' 1'),/acquired current/);assert.deepEqual(s,prior);
 const at=clockUnits(s),known=invoke('inspectbusinessinput '+b.id);assert.equal(clockUnits(s),at+2);assert.equal(known.week,s.week);assert.equal(known.ward,p.locationWard);assert.equal(known.buyer,b.id);const offer=known.offers.find(q=>q.supplier===f.id);assert.ok(offer);assert.equal(offer.quantity,f.stock.coal);assert.equal(offer.price,6);assert.deepEqual(Object.keys(offer).sort(),['buyer','item','name','price','quantity','supplier','ward','week']);assert.equal(businessInputView(s,p).find(x=>x.buyer===b.id).observed.week,s.week);
 const time=clockUnits(s),cash=b.cash,seller=f.cash,stock=f.stock.coal,buyerStock=b.stock.coal,knownQty=offer.quantity;
 const r=invoke('buybusinessinput '+b.id+' '+f.id+' 1');assert.equal(clockUnits(s),time+4);assert.equal(r.quantity,1);assert.equal(r.paid,6);assert.equal(r.observation.observer,p.id);assert.equal(r.observation.mode,'explicit acquired offer');assert.equal(b.cash,cash-6);assert.equal(f.cash,seller+6);assert.equal(f.stock.coal,stock-1);assert.equal(b.stock.coal,buyerStock+1);assert.equal(offer.quantity,knownQty-1);return r;
}
test('current local public quote acquired by actual owner, same shared timed explicit purchase for NPC and player control',()=>{
 const {s,b,p,f,money}=fixture(),t=structuredClone(s);
 // Same actual named titleholder can be played without injecting title.
 const q=t.people[p.id],tb=t.firms[b.id],tf=t.industry.facilities[f.id];t.playerId=q.id;
 const a=explicit(s,p,b,f,line=>actBusinessInput(s,p,line)),r=explicit(t,q,tb,tf,line=>act(t,line));
 assert.equal(a.paid,r.paid);assert.equal(a.quantity,r.quantity);assert.equal(a.observation.observer,r.observation.observer);assert.equal(census(s).money,money);assert.equal(census(t).money,money);
 const dir=mkdtempSync(join(tmpdir(),'coal-offers-'));try{save(s,join(dir,'save'));const x=load(join(dir,'save'));assert.deepEqual(x,s);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('unobserved, stale, remote, depleted and unauthorized offer denied without disclosing live stock or changing time',()=>{
 const {s,b,p,f,money}=fixture();actBusinessInput(s,p,'inspectbusinessinput '+b.id);
 const unknown=s.people.find(q=>q.rep&&q.id!==p.id&&q.locationWard===p.locationWard&&!q.dead&&q.id!==b.plan?.manager);assert.ok(unknown);assert.ok(!businessInputView(s,unknown).some(x=>x.buyer===b.id));
 for(const change of [
  (t,q)=>{q.knownBusinessInputs[b.id].week--;},
  (t,q)=>{q.locationWard=0;},
  (t,q)=>{t.industry.facilities[f.id].stock.coal=0;},
  (t,q)=>{t.industry.facilities[f.id].weekly=[];},
  (t,q)=>{t.firms[b.id].owner=unknown.id;}
 ]){const t=structuredClone(s),q=t.people[p.id];change(t,q);const snapshot=structuredClone(t);assert.throws(()=>actBusinessInput(t,q,'buybusinessinput '+b.id+' '+f.id+' 1'));assert.deepEqual(t,snapshot);}
 // Reading an acquired quote never reveals a later private stock change.
 const t=structuredClone(s),q=t.people[p.id],observed=q.knownBusinessInputs[b.id].offers.find(x=>x.supplier===f.id).quantity;t.industry.facilities[f.id].stock.coal=99;const snapshot=structuredClone(t);
 assert.equal(businessInputView(t,q).find(x=>x.buyer===b.id).observed.offers.find(x=>x.supplier===f.id).quantity,observed);assert.deepEqual(t,snapshot);assert.equal(census(s).money,money);
});
test('actual existing appointed manager may observe and pay for the same public input; unauthorised employee and severed appointment denied',async()=>{
 const {s,b,p,f,money}=fixture(),{manage}=await import('./operations.mjs');
 const manager=s.people[b.payrollReceipt.employees[0].person];assert.equal(manager.job,b.id);assert.ok(!businessInputView(s,manager).some(x=>x.buyer===b.id));
 const before=structuredClone(s);assert.throws(()=>actBusinessInput(s,manager,'inspectbusinessinput '+b.id));assert.deepEqual(s,before);
 // Real owner authorizes the existing standing paid worker through the
 // normal management authority. The new order uses that exact appointment.
 manage(s,p,b,'volume');assert.equal(b.plan.manager,manager.id);assert.equal(manager.locationWard,p.locationWard);
 const obs=actBusinessInput(s,manager,'inspectbusinessinput '+b.id);assert.ok(obs.offers.some(x=>x.supplier===f.id));
 const t=structuredClone(s),q=t.people[manager.id];q.job=null;const snapshot=structuredClone(t);assert.throws(()=>actBusinessInput(t,q,'buybusinessinput '+b.id+' '+f.id+' 1'));assert.deepEqual(t,snapshot);
 const at=clockUnits(s),old=b.cash,r=actBusinessInput(s,manager,'buybusinessinput '+b.id+' '+f.id+' 1');assert.equal(r.paid,6);assert.equal(r.observation.observer,manager.id);assert.equal(clockUnits(s),at+4);assert.equal(b.cash,old-6);assert.equal(census(s).money,money);
});
