import test from 'node:test';import assert from 'node:assert/strict';import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census,act,actShareProvision} from './game.mjs';import {payNamedDividend,dividendEvidence} from './named-income.mjs';import {supportEvidence,livelihoodView} from './livelihoods.mjs';import {calendar,clockUnits} from './action-time.mjs';import {save,load} from './save.mjs';import {projectPlayer} from '../presentation/player-slice/player_projection.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('named dividends are one actual transfer to true title holder, no receipt on zero, unfunded or unrelated',()=>{
 const s=startCampaign(1851),b=s.firms[12],p=s.people[b.owner],other=s.people[0],money=census(s).money,opening=p.cash,firmOpening=b.cash,prior=dividendEvidence(p).find(r=>r.week===s.week)?.paid||0;
 assert.equal(payNamedDividend(s,b,p,3,'firm'),3);assert.equal(p.cash,opening+3);assert.equal(b.cash,firmOpening-3);
 assert.equal(dividendEvidence(p).find(r=>r.week===s.week).paid,prior+3);
 let before=structuredClone(s);assert.equal(payNamedDividend(s,b,p,0,'firm'),0);assert.deepEqual(s,before);
 assert.throws(()=>payNamedDividend(s,b,p,b.cash+1,'firm'),/Insufficient funds/);assert.deepEqual(s,before);
 assert.throws(()=>payNamedDividend(s,b,other,1,'firm'),/Invalid actual dividend/);assert.deepEqual(s,before);
 assert.throws(()=>payNamedDividend(s,b,{...p},1,'firm'),/Invalid actual dividend/);assert.deepEqual(s,before);
 assert.throws(()=>payNamedDividend(s,b,p,1,'industrial'),/Invalid actual dividend/);assert.deepEqual(s,before);
 const r=s.transport.routes.find(r=>r.shares.public>0),g=s.government,old=g.cash;assert.equal(payNamedDividend(s,r,g,1,'omnibus'),1);assert.equal(g.cash,old+1);assert.equal(g.namedDividendEvidence,undefined);
 for(let n=0;n<5;n++){s.week++;payNamedDividend(s,b,p,1,'firm');}assert.equal(dividendEvidence(p).length,4);assert.equal(census(s).money,money);
});
test('ordinary actual named distributions remain distinct from wages, only own receipt projected; saves preserve',()=>{
 const s=startCampaign(1853),money=census(s).money,d=mkdtempSync(join(tmpdir(),'actual-dividend-'));try{
 const channels=new Set();for(let n=0;n<13;n++){advanceWorld(s,1);assert.equal(census(s).money,money);for(const p of s.people){for(const r of dividendEvidence(p)){assert.equal(r.paid,r.sources.reduce((sum,x)=>sum+x.paid,0));for(const x of r.sources)channels.add(x.channel);}}
 for(const route of s.transport.routes)for(const a of route.lastDistributions.filter(a=>a.amount>0&&a.holder!=='public')){const p=s.people[a.holder];if(!p.dead)assert.equal(dividendEvidence(p).find(r=>r.week===s.week)?.sources.find(x=>x.channel==='omnibus'&&x.employer===route.id)?.paid,a.amount);}
 }
 assert.ok(channels.has('firm')&&channels.has('industrial')&&channels.has('omnibus'));const owner=s.people.find(p=>!p.dead&&dividendEvidence(p).length>0);const no=s.people.find(p=>!p.dead&&!p.departed&&p.rep&&!dividendEvidence(p).length);assert.ok(owner&&no);s.playerId=owner.id;let before=structuredClone(s);assert.deepEqual(projectPlayer(s,calendar).own_dividend_evidence,dividendEvidence(owner));assert.deepEqual(s,before);assert.match(livelihoodView(s,owner),/Recorded dividends/);s.playerId=no.id;before=structuredClone(s);assert.equal(projectPlayer(s,calendar).own_dividend_evidence,undefined);assert.deepEqual(s,before);save(s,join(d,'s'));assert.deepEqual(load(join(d,'s')),s);}finally{rmSync(d,{recursive:true,force:true});}
});
test('existing actual in-kind serving giver and recipient gain own read-only provenance, no child needs altered by projection',()=>{
 const s=startCampaign(1851),money=census(s).money,p=s.people[74],child=s.people[335];s.playerId=p.id;p.rep={};p.residence??={kind:'unrecorded'};while(p.locationWard!==3)act(s,'walk 3');act(s,'buybread');while(p.locationWard!==child.homeWard)act(s,'walk '+child.homeWard);child.hungry=true;s.playerId=0;const now=clockUnits(s),stock=p.foodStock,cash=p.cash,r=actShareProvision(s,p,'shareprovision '+child.id);
 assert.equal(r.recipient,child.id);assert.equal(clockUnits(s),now+2);assert.equal(p.cash,cash);assert.equal(p.foodStock,stock-1);assert.equal(census(s).money,money);
 assert.deepEqual(supportEvidence(child).kinReceived,r);assert.deepEqual(supportEvidence(p).kinGiven,r);assert.match(livelihoodView(s,child),/family provision received/);assert.match(livelihoodView(s,p),/family provision given/);
 assert.equal(projectPlayer(s,calendar).own_kin_provision_evidence,undefined);s.playerId=p.id;assert.deepEqual(projectPlayer(s,calendar).own_kin_provision_evidence,{given:r});
});
