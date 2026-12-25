import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,census} from './game.mjs';
import {clockUnits} from './clock.mjs';
import {nearbyStaples} from './provisions.mjs';
import {lawfulJobsView,releaseIndustryJob} from './industry.mjs';
const introduction=['sleep 8h','idle 8h','go garden','meet 13'];
const beforeOffer=[...introduction,'walk 4','walk 3','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 9h','go garden'];
const toShift=['walk 4','walk 3','walk 2','sleep 8h','walk 3'];
const run=(s,commands)=>commands.forEach(c=>act(s,c));
function offered(){const s=start();run(s,beforeOffer);const r=act(s,'askduty 13 shop-clerk');assert.equal(r.status,'offered');run(s,toShift);return{s,r};}
test('actual ordinary lawful assignment wage funds a real nearby newly tracked provision, each using the same clock',()=>{
 const {s,r}=offered(),p=s.people[0],b=s.firms[r.firm],money=census(s).money;assert.equal(p.locationWard,3);assert.equal(p.cash,6);
 const now=clockUnits(s),opening=b.cash;act(s,'dutyshift 1');assert.equal(clockUnits(s),now+16);assert.equal(r.wage,12);assert.equal(p.cash,18);assert.equal(b.cash,opening-12);
 // The current first-week real shelf is empty; no imaginary purchase.
 assert.equal(nearbyStaples(s,p).length,0);const emptyAt=clockUnits(s);assert.throws(()=>act(s,'buyprovision'),/nearby staple/);assert.equal(clockUnits(s),emptyAt);assert.equal(p.cash,18);
 act(s,'next');while(p.locationWard!==3)act(s,'walk 3');assert.equal(p.cash,18);const offer=nearbyStaples(s,p)[0];assert.ok(offer);const before=clockUnits(s),cash=p.cash;
 act(s,'buyprovision '+offer.item);assert.equal(clockUnits(s),before+2);assert.equal(p.cash,cash-4);assert.equal(p.foodStockKinds[offer.item],1);
 const receipt=s.industry.journal.filter(e=>e.purpose==='stocked'&&e.consumer===p.id).at(-1);assert.ok(receipt);assert.equal(receipt.amount,4);assert.equal(receipt.payer,p.id);
 act(s,'eat');assert.equal(clockUnits(s),before+4);assert.equal(p.foodStock,0);assert.equal(p.hungry,false);assert.equal(r.status,'completed');assert.equal(b.lastShift.worker,p.id);assert.equal(census(s).money,money);
});
test('a genuine standing lawful industrial post prevents an overlapping previously offered ordinary assignment, with no second wage or time',()=>{
 const {s,r}=offered(),p=s.people[0],money=census(s).money,f=s.industry.facilities.find(f=>f.name==='Guild Grain Mill');releaseIndustryJob(s,s.people[f.workers.at(-1)]);
 assert.match(lawfulJobsView(s,p),/Guild Grain Mill.*6d\/week/);act(s,'lawfulapply '+f.id);assert.equal(p.industryJob,f.id);assert.equal(r.status,'offered');
 const t=clockUnits(s),cash=p.cash,employer=s.firms[r.firm].cash;
 assert.throws(()=>act(s,'dutyshift 1'),/standing post|eligible worker/);
 assert.equal(clockUnits(s),t);assert.equal(p.cash,cash);assert.equal(s.firms[r.firm].cash,employer);assert.equal(p.industryJob,f.id);assert.equal(census(s).money,money);
});
