import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,act,actBusinessInput,actPremise,census} from './game.mjs';import {businessInputView} from './local-business-input.mjs';import {clockUnits} from './action-time.mjs';import {save,load} from './save.mjs';
const d=JSON.parse(readFileSync(new URL('./industry-local-coal-example.json',import.meta.url),'utf8'));
test('closed controlling owner can acquire current actual paid supplier quote with actor time, but no purchase before reopening; same player action',()=>{
 const s=startCampaign(1851,{fullWorld:true,extraIndustries:[d]});advanceWorld(s,4);act(s,'idle 6h');
 const b=s.firms[10],p=s.people[b.owner],f=s.industry.facilities.find(x=>x.chain===d.id&&x.stage===2);
 const money=census(s).money;
 assert.ok(f.stock.coal>0);assert.ok(f.weekly.length);assert.equal(p.locationWard,4);
 const closed=actPremise(s,p,'closepremise '+b.id);assert.equal(closed.outcome,'completed');assert.ok(b.closed);
 assert.throws(()=>actBusinessInput(s,p,'inspectbusinessinput '+b.id));
 s.ordinaryReopeningEvidence=true;
 const t=structuredClone(s),q=t.people[p.id];t.playerId=q.id;q.residence??={kind:'unrecorded'};
 for(const [world,actor,invoke] of [[s,p,line=>actBusinessInput(s,p,line)],[t,q,line=>act(t,line)]]){
  const tb=world.firms[b.id],tf=world.industry.facilities[f.id],pre=clockUnits(world),cash=tb.cash,stock=tf.stock.coal;
  const known=invoke('inspectbusinessinput '+b.id);assert.equal(known.closedOwner,actor.id);assert.equal(clockUnits(world),pre+2);assert.ok(known.offers.some(o=>o.supplier===f.id&&o.quantity===stock&&o.price===6));
  assert.equal(tb.cash,cash);assert.equal(tf.stock.coal,stock);assert.ok(tb.closed);assert.ok(businessInputView(world,actor).find(x=>x.buyer===b.id));
  assert.throws(()=>invoke('buybusinessinput '+b.id+' '+f.id+' 1'));assert.ok(tb.closed);assert.equal(clockUnits(world),pre+2);assert.equal(census(world).money,money);
  const cold=mkdtempSync(join(tmpdir(),'reopen-evidence-'));try{save(world,join(cold,'save'));assert.deepEqual(load(join(cold,'save')),world);}finally{rmSync(cold,{recursive:true,force:true});}
 }
});
