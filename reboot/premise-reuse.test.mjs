import {spawnSync} from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,actPremise,census,advanceWorld} from './game.mjs';
import {found} from './commerce.mjs';
import {pay} from './market.mjs';
import {syncPropertySites,retainedCommercialSite,availableCommercialSite,occupiesCommercialSite} from './property-sites.mjs';
import {syncPremises,preparePremise} from './premise-world.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';

function closedTitle(){
  const s=startCampaign(),p=s.people[s.playerId],money=census(s).money;
  // A bounded authority fixture: move actual existing funds, settle a loss,
  // and close an empty commercial account. Never invent cash or a building.
  pay(s.town,p,300);const b=found(s,p,'cloth',p.locationWard);
  syncPremises(s);
  const id=b.id,site=retainedCommercialSite(s,b);
  pay(b,s.town,95,'rent');b.closed=4;b.closureReason='no receipts';
  syncPropertySites(s);syncPremises(s);
  assert.equal(b.cash,5);assert.equal(site.occupant,null);
  return {s,p,b,id,site,money};
}
test('paid local reuse retains shell and identity, closes old enterprise title without destroying cash or history',()=>{
 const {s,p,b,id,site,money}=closedTitle(),cash=p.cash,clock=s.clock.units,old=structuredClone(b);
 const same=structuredClone(s),npc=same.people[p.id];same.playerId=1;
 const out=act(s,'reusepremise '+b.id+' freight');
 const other=actPremise(same,npc,'reusepremise '+id+' freight');
 assert.equal(out.outcome,'completed');assert.deepEqual(out,other);
 const n=s.firms[out.successorFirm];assert.equal(n.market,'freight');assert.equal(n.cash,100);
 assert.equal(n.owner,p.id);assert.equal(site.occupant,n.id);assert.ok(occupiesCommercialSite(s,n));
 assert.equal(s.clock.units,clock+16);assert.equal(p.cash,cash-100+old.cash);
 assert.equal(out.distributed,5);assert.equal(b.cash,0);assert.ok(b.closed);
 assert.equal(b.premise.retirement.siteId,site.id);assert.equal(b.premise.retirement.successorFirm,n.id);
 assert.deepEqual(b.premise.history,old.premise.history);
 assert.equal(b.premise.siteId,null);assert.equal(n.premise.siteId,site.id);
 assert.equal(site.transitions.at(-2).kind,'title-released');
 assert.equal(retainedCommercialSite(s,b),undefined);assert.throws(()=>actPremise(s,p,'reopenpremise '+id),/Visit an existing/);
 assert.equal(census(s).money,money);assert.equal(census(same).money,money);
 assert.deepEqual(same.firms[n.id],n);
 const d=mkdtempSync(tmpdir()+'/title-reuse-');try{save(s,d+'/save');assert.deepEqual(load(d+'/save'),s);}finally{rmSync(d,{recursive:true,force:true});}
});
test('voluntary retirement makes the physical site available; new founder pays normal capital and old account remains',()=>{
 const {s,p,b,site,money}=closedTitle(),before=p.cash;
 const out=actPremise(s,p,'retirepremise '+b.id);
 assert.equal(out.outcome,'completed');assert.equal(out.distributed,5);assert.equal(p.cash,before+5);
 assert.equal(site.occupant,null);assert.equal(site.priorFirm,null);
 assert.equal(availableCommercialSite(s,b.ward,s.firms.length),site);
 const n=found(s,p,'freight',p.locationWard);
 assert.equal(n.cash,100);assert.equal(site.occupant,n.id);assert.equal(b.premise.retirement.successorFirm,null);
 assert.ok(b.closed);assert.equal(census(s).money,money);
});
test('no physical release from joint title, stocked site, unresolved work, or remote actor',()=>{
 for(const cause of ['share','stock','debt','contract','remote','capital']){
  const {s,p,b}=closedTitle();
  if(cause==='share')b.shares={[p.id]:75,1:25};
  if(cause==='stock')b.stock.flax=1;
  if(cause==='debt')b.repairDebt=7;
  if(cause==='contract')b.contract={left:1};
  if(cause==='remote')p.locationWard=(p.locationWard+1)%8;
  if(cause==='capital')pay(p,s.town,p.cash-20);
  const before=structuredClone(s);
  assert.throws(()=>preparePremise(s,p,'reusepremise '+b.id+' freight'));
  assert.deepEqual(s,before);
 }
});
test('private owner statements remain records of real paid work; no behavior or money fabricated by observation',()=>{
 const s=startCampaign(),money=census(s).money;
 for(let i=0;i<12;i++)advanceWorld(s,1);
 const books=s.people.flatMap(p=>Object.entries(p.tradeBooks||{}).map(([id,b])=>({owner:p.id,id:Number(id),...b})));
 assert.ok(books.length>0);assert.ok(books.some(b=>b.receipts>0&&b.costs>0));
 assert.ok(s.people.some(p=>Object.values(p.workplaces||{}).some(w=>w.week>0)));
 assert.equal(census(s).money,money);
});

test('actual sixpenny fresh player earns wages, opens, voluntarily closes, and funds a different tenant on the same site through the normal terminal',()=>{
 const s=startCampaign(),p=s.people[0],money=census(s).money;
 const actions=['work 10','work 10','work 10','sleep 8h','work 10','work 10','work 10','work 10','found cloth 4','closepremise 14','reusepremise 14 freight'];
 for(const cmd of actions)act(s,cmd);
 const b=s.firms[14],n=s.firms[15];
 assert.ok(b.closed);assert.equal(b.premise.retirement.successorFirm,n.id);
 assert.equal(n.market,'freight');assert.equal(n.premise.siteId,b.premise.retirement.siteId);
 assert.equal(n.cash,100);assert.equal(b.cash,0);assert.equal(p.cash,11);
 assert.equal(census(s).money,money);
 const dir=mkdtempSync(tmpdir()+'/normal-reuse-cli-');
 try{
  const cli=spawnSync(process.execPath,['play.mjs',dir+'/save','--full-world'],{input:actions.join('\n')+'\nquit\n',encoding:'utf8',maxBuffer:8*1024*1024});
  assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);
  const t=load(dir+'/save');assert.deepEqual(t,s);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
