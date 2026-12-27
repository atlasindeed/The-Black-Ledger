import test from 'node:test';import assert from 'node:assert/strict';
import {startPrototype} from './prototype-profile.mjs';import {actVentureExpansion,act,advanceWorld,census} from './game.mjs';
import {clockUnits,isOccupied,forced,UNITS_PER_WEEK,reserveActor} from './action-time.mjs';import {prepareVentureExpansion,finishVentureExpansion} from './venture-expansion.mjs';
import {pay} from './market.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
function witness(){
 const s=startPrototype(1851),b=s.firms[12],p=s.people[b.owner];s.ordinaryVentureExpansion=true;
 for(let i=0;i<4&&s.region.stock.timber<4;i++)advanceWorld(s,1);
 for(let i=0;i<8&&isOccupied(p,clockUnits(s));i++)advanceWorld(s,(p.schedule.current.until-clockUnits(s))/UNITS_PER_WEEK);
 assert.ok(!forced(p)&&!isOccupied(p,clockUnits(s))&&s.region.stock.timber>=4&&b.cash>=120);assert.equal(p.locationWard,3);return {s,b,p,site:s.propertySites.sites.find(x=>x.occupant===b.id)};
}
function verify(s,b,p,site,r,money,start){
 const f=s.industry.facilities[r.contract];assert.equal(census(s).money,money);assert.equal(s.clock.units,start+16);assert.equal(r.firm,b.id);assert.equal(r.siteId,site.id);assert.equal(r.firmCashBefore-r.firmCashAfter,120);assert.equal(r.materials,4);assert.equal(r.ownerCashBefore,r.ownerCashAfter);assert.equal(f.owner,p.id);assert.equal(f.cash,80);assert.equal(f.construction.materialsPaid,40);assert.equal(f.construction.remainingDays,40);assert.equal(f.capacityWorkers,2);assert.equal(b.asset.project.contract,f.id);assert.equal(site.project.contract,f.id);assert.equal(site.level,b.asset.level);return f;
}
test('existing local lawful NPC proprietor uses same actual player expansion rule, time, funding, owned mapped premise and crew escrow',()=>{
 const {s,b,p,site}=witness(),mirror=structuredClone(s),money=census(s).money,start=s.clock.units,player=s.playerId;
 mirror.playerId=p.id;
 const r=actVentureExpansion(s,p,'expand '+b.id),q=act(mirror,'expand '+b.id);
 const f=verify(s,b,p,site,r,money,start),ff=verify(mirror,mirror.firms[b.id],mirror.people[p.id],mirror.propertySites.sites.find(x=>x.id===site.id),q,money,start);
 assert.equal(s.playerId,player);assert.equal(r.cost,q.cost);assert.equal(r.materials,q.materials);assert.equal(r.crew,q.crew);assert.equal(r.workerDays,q.workerDays);assert.deepEqual(f.construction,ff.construction);assert.equal(s.propertySites.sites.length,64);
});
test('wrong actor, remote or damaged title, existing project/level limit, unfunded cash/materials and missing premises reject before time or cash',()=>{
 const {s,b,p}=witness(),id=b.id,person=p.id;
 const attempt=mut=>{const a=structuredClone(s),f=a.firms[id],q=a.people[person];const actor=mut(a,f,q)??q,before=structuredClone(a);assert.throws(()=>actVentureExpansion(a,actor,'expand '+id));assert.deepEqual(a,before);};
 attempt((a,f,q)=>{q.locationWard=0;});
 attempt((a,f,q)=>{f.shares[q.id]=50;});
 attempt((a,f,q)=>{f.closed=1;});
 attempt((a,f,q)=>{f.asset.project={kind:'expand',weeks:3};});
 attempt((a,f,q)=>{f.asset.level=3;a.propertySites.sites.find(x=>x.occupant===id).level=3;});
 attempt(a=>{a.region.stock.timber=0;});
 attempt((a,f)=>{pay(f,a.town,f.cash-119,'fixture restricted existing capital');});
 attempt((a,f)=>{a.propertySites.sites.find(x=>x.occupant===f.id).occupant=null;});
 attempt((a,f,q)=>{const other=a.people.find(x=>x.rep&&x.id!==q.id&&!x.dead&&!x.sick&&x.age>=18);other.locationWard=q.locationWard;return other;});
});
test('pending valid reservation must still have actual title, site and funds at completion; no prepayment or project created',()=>{
 const {s,b,p}=witness(),money=census(s).money,n=s.industry.facilities.length,stock=s.region.stock.timber,start=clockUnits(s);
 const a=prepareVentureExpansion(s,p,'expand '+b.id),cur=reserveActor(p,a,start,a.units);
 assert.equal(s.industry.facilities.length,n);assert.equal(b.asset.project,null);
 // Controlled intervening actual cash transfer before the promised time.
 pay(b,s.town,b.cash-119,'fixture unexpected liability');s.clock.units=cur.until;
 const before=structuredClone(s);assert.equal(finishVentureExpansion(s,p,cur),null);assert.deepEqual(s,before);assert.equal(s.region.stock.timber,stock);assert.equal(census(s).money,money);
});
test('voluntary shared expansion uses existing actual paid crew contract, preserves mapped shell and exactly replays; enabling alone orders nothing',t=>{
 const {s,b,p,site}=witness(),money=census(s).money,start=clockUnits(s),oldRent=b.rent,oldLevel=b.asset.level,actualBefore=structuredClone(s.spatialLayout.plots[site.id]);
 const before=structuredClone(s);advanceWorld(before,1);assert.equal(before.industry.facilities.filter(f=>f.construction).length,0);
 const r=actVentureExpansion(s,p,'expand '+b.id),f=verify(s,b,p,site,r,money,start);
 const dir=mkdtempSync(join(tmpdir(),'venture-expand-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const file=join(dir,'s');save(s,file);const q=load(file);assert.deepEqual(q,s);
 for(let i=0;i<16&&b.asset.project;i++){advanceWorld(s,1);advanceWorld(q,1);assert.deepEqual(s,q);assert.equal(census(s).money,money);const a=f.construction;assert.equal(a.escrow,a.paid+f.cash+a.refunded);assert.equal(a.workerDays,a.payments.reduce((n,x)=>n+x.days,0));assert.equal(a.paid,a.payments.reduce((n,x)=>n+x.wage,0));assert.ok(a.payments.every(x=>x.days<=5&&x.units===x.days*32&&x.wage===x.days*2));}
 assert.ok(f.construction.completed!=null);assert.equal(f.construction.workerDays,40);assert.equal(f.construction.paid,80);assert.equal(b.asset.level,oldLevel+1);assert.equal(b.rent,oldRent+4);assert.equal(site.level,b.asset.level);assert.equal(site.occupant,b.id);assert.deepEqual(s.spatialLayout.plots[site.id],actualBefore);assert.equal(s.propertySites.sites.length,64);assert.equal(b.owner,p.id);
});
