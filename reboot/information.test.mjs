import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,census,advanceWorld} from './game.mjs';
import {pay} from './market.mjs';
import {facilityWard,observeOffers,knowsOffer,offerView,shareHouseholdOffers,observeSiteSigns,signView} from './information.mjs';
import {industryView} from './industry.mjs';
import {civicWeek} from './civic.mjs';
test('physical observation reveals only advertised local share information',()=>{
 const s=start(),p=s.people[s.playerId],money=census(s).money;
 const f=s.industry.facilities.find(f=>!f.outside&&facilityWard(f)===3&&f.owner!==p.id);
 assert.ok(f);pay(s.town,p,500);
 const before=structuredClone(s);assert.throws(()=>act(s,'industryinvest '+f.id),/public notice/);assert.deepEqual(s,before);
 assert.doesNotMatch(industryView(s,String(f.id),p),/inventory|proprietor/);
 act(s,'walk 3');assert.equal(p.locationWard,3);assert.ok(knowsOffer(p,f.id));
 const last=offerView(s,p);pay(s.town,f,100);assert.equal(offerView(s,p),last,'private economic changes do not magically refresh a known quote');
 const stale=structuredClone(s);assert.throws(()=>act(s,'industryinvest '+f.id),/notice changed/);assert.deepEqual(s,stale);observeOffers(s,p);assert.notEqual(offerView(s,p),last);act(s,'industryinvest '+f.id);assert.equal(f.shares[p.id],25);assert.equal(census(s).money,money);
});
test('same-household relatives share acquired public notices, not private facts or unrelated knowledge',()=>{
 const s=start(),p=s.people.find(p=>!p.dead&&!p.departed&&p.partner!=null&&!s.people[p.partner]?.dead&&p.id!==0&&s.people[p.partner].id!==0);
 const q=s.people[p.partner],other=s.people.find(a=>!a.dead&&!a.departed&&a.id!==p.id&&a.id!==q.id&&a.id!==p.partner&&!p.parents.includes(a.id)&&!p.children.includes(a.id));
 p.knownOffers={};q.knownOffers={};other.knownOffers={};
 observeOffers(s,q,0);assert.ok(Object.keys(q.knownOffers).length>0);
 assert.equal(shareHouseholdOffers(s,other,q),0);
 p.locationWard=q.locationWard=p.homeWard; q.homeWard=p.homeWard;
 assert.ok(shareHouseholdOffers(s,p,q)>0);assert.ok(Object.values(p.knownOffers).every(x=>x.from===q.id&&x.source==='household conversation'));
});
test('NPC subscriptions require the same acquired notice before committing funds',()=>{
 const s=start(),money=census(s).money,f=s.industry.facilities.find(f=>!f.outside&&f.offered>=25);
 const buyer=s.people.find(p=>!p.dead&&!p.departed&&p.age>=18&&p.id!==s.playerId&&p.id!==f.owner&&!p.civicJob);
 for(const p of s.people)p.knownOffers={};
 pay(s.town,buyer,1000);s.week=13;civicWeek(s);assert.equal(f.shares[buyer.id]||0,0);
 s.week=26;observeOffers(s,buyer,0);civicWeek(s);assert.equal(f.shares[buyer.id],25);assert.equal(census(s).money,money);
});
test('a manual shift in another ward consumes visible travel time before paid work',()=>{
 const s=start(),p=s.people[s.playerId];const b=s.firms[10],startWard=p.locationWard,before=s.clock.units;
 act(s,'work '+b.id);const dest=s.wards.findIndex(w=>w.name===b.ward);
 assert.notEqual(startWard,dest);assert.equal(p.locationWard,dest);assert.ok(s.clock.units>before+16);
 assert.ok(s.events.some(e=>e[2].kind==='journey'&&e[2].to===dest&&e[2].blocks>0));
});
test('coarse workers cannot receive an ordinary wage for an impossible commute',()=>{
 const s=start(),money=census(s).money,c=s.industry.chains.find(c=>c.id==='grain'),f=s.industry.facilities[c.facilities[0]],p=s.people[f.workers[0]];
 p.homeWard=2;p.locationWard=2; // four walking hops; no shared route
 advanceWorld(s,1);
 assert.equal(p.lastCommute.home,2);assert.equal(p.lastCommute.work,6);assert.equal(p.lastCommute.days,0);
 assert.equal(p.lastCommute.missedDays,5);assert.ok(!f.weekly.includes(p.id));
 p.homeWard=5;p.locationWard=5;advanceWorld(s,1);
 assert.ok(p.lastCommute.days>0);assert.ok(f.weekly.includes(p.id));
 assert.equal(census(s).money,money);
});

test('a public bakery sign is learned locally without spending time or leaking private data',()=>{
 const s=start(),p=s.people[s.playerId],b=s.firms[12];
 assert.match(signView(s,p,b.id),/No recorded sign/);
 while(p.locationWard!==3)act(s,'walk 3');const before=s.clock.units;
 const view=signView(s,p,b.id);assert.match(view,/Cobb Bakery.*bakery/);assert.doesNotMatch(view,/cash|stock|payroll|owner/);
 observeSiteSigns(s,p);assert.equal(s.clock.units,before);
 assert.match(signView(s,p,11),/No recorded sign/);
});
