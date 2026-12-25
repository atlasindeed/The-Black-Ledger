const test=require('node:test'),assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js'),city=require('../src/world/city.js');
const p='person:player',q='person:citizen-1',r='person:citizen-2';
const same=(s,fn)=>{const old=JSON.stringify(s);assert.equal(fn(),false);assert.equal(JSON.stringify(s),old)};
test('5-1.1/2/3/4/5 and 5-4.1: canonical geography, stable identities and east coast',()=>{
 const c=city.createCity();assert.deepEqual(c,city.createCity());assert.equal(c.districts.length,8);assert.equal(c.streets.length,64);assert.equal(c.parcels.length,1152);assert.equal(c.landmarks.length,82);
 assert.equal(new Set(c.parcels.map(x=>x.id)).size,1152);const buildings=c.parcels.filter(x=>x.buildingId).map(x=>x.buildingId);assert.equal(new Set(buildings).size,buildings.length);assert.ok(c.parcels.filter(x=>x.occupied).every(x=>x.buildingId));
 for(const l of c.landmarks){const parcel=c.parcels.find(x=>x.id===l.parcelId);assert.ok(parcel.occupied);assert.equal(parcel.buildingId,l.buildingId);}
 assert.equal(c.waterways[0].id,'river-blackwater');assert.equal(c.coast.id,'east-coast');assert.ok(c.coast.points.every(([x])=>x>=960));assert.equal(c.bridges.length,3);assert.equal(c.railways.length,1);
 assert.ok(city.validateCity(c));
 for(const change of [x=>x.parcels[0].id=x.parcels[1].id,x=>x.streets[0].district='missing',x=>x.parcels[0].street='missing',x=>x.landmarks[0].parcelId='missing']){const bad=structuredClone(c);change(bad);assert.equal(city.validateCity(bad),false);}
});
test('5-1.7 and 5-4.2: assigned home/work references resolve to occupied parcels in home district',()=>{
 const c=city.createCity(),s=a.fresh();city.assignAddresses(c,s);const used=new Set();
 for(const p of s.people){
  if(p.homeParcelId){const x=c.parcels.find(v=>v.id===p.homeParcelId);assert.ok(x?.occupied);assert.equal(x.landUse,'residential');assert.equal(x.district,c.districts[p.home].id);assert.ok(!used.has(x.id));used.add(x.id);}
  if(p.workParcelId){const x=c.parcels.find(v=>v.id===p.workParcelId);assert.ok(x?.occupied);assert.equal(x.district,c.districts[p.home].id);}
 }
 assert.ok(used.size>0);const serialized=JSON.stringify(s);city.assignAddresses(c,s);assert.equal(JSON.stringify(s),serialized);
});
test('5-3.1.1/2/3 and 5-3.2.1/2: named counterparts, policy validation and scheduled announcements',()=>{
 const s=a.fresh();a.initializeWorld(s);assert.equal(s.world.regions.length,4);assert.equal(s.world.foreign.length,3);
 const key=s.world.foreign[0].id,before=s.world.news.length;
 for(const policy of [{relations:-1},{tariff:101},{access:1.5},{bogus:1}])same(s,()=>a.setForeignPolicy(s,key,policy));
 assert.ok(a.setForeignPolicy(s,key,{relations:50,tariff:20,access:70}));assert.equal(s.world.news.length,before+1);assert.deepEqual(s.world.news.at(-1),s.events.at(-1));
 const c={region:'uplands',start:1,end:2,reason:'QA condition',activity:70,transport:80};for(const change of [{region:'missing'},{end:1},{start:1.5},{activity:201},{transport:-1}])same(s,()=>a.addWorldCondition(s,{...c,...change}));
 assert.ok(a.addWorldCondition(s,c));for(let i=0;i<2;i++)assert.ok(a.act(s,0,'shelter'));
 assert.equal(s.world.news.filter(e=>e.text.includes('QA condition')).length,2);assert.ok(s.world.news.some(e=>e.day===1&&e.text.includes('begins')));assert.ok(s.world.news.some(e=>e.day===2&&e.text.includes('ends')));
});
test('5-5.1.1/3, 5-5.2.1 and 5-15.3: age boundary, underage rejection and persisted campaign day bound',()=>{
 const s=a.fresh();s.people[0].birthDay=-30*365;s.people[1].birthDay=-17*365;s.people[2].birthDay=-10*365;
 assert.equal(a.personAge(s,p),30);assert.equal(a.personAge(s,q),17);assert.equal(a.personAge(s,'person:missing'),null);
 same(s,()=>a.marry(s,p,q,true,true));same(s,()=>a.linkParent(s,q,r,'biological'));same(s,()=>a.linkParent(s,p,q,'adoptive'));
 s.day=365;assert.equal(a.personAge(s,q),18);assert.ok(a.marry(s,p,q,true,true));assert.ok(a.validFamily(s));
 const bad=structuredClone(s);bad.day=73001;assert.equal(a.validFamily(bad),false);assert.throws(()=>a.migrateSave(bad));
});
test('5-7.1.2/4: facility condition capacity, provider validity, once-per-period payment, deterioration and restoration',()=>{
 const s=a.fresh(),total=a.total(s);assert.ok(a.registerAsset(s,{id:'asset',kind:'property',owner:p}));assert.ok(a.registerFacility(s,{id:'f',asset:'asset',kind:'bridge',capacity:10,upkeep:5}));
 same(s,()=>a.setFacilityMaintenance(s,'f',p));same(s,()=>a.setFacilityMaintenance(s,'f','person:missing'));assert.ok(a.setFacilityMaintenance(s,'f',q));
 const f=a.facilityById(s,'f');s.day=30;const cash=s.people[0].cash,other=s.people[1].cash;a.settleFacilityMaintenance(s);assert.equal(s.people[0].cash,cash-5);assert.equal(s.people[1].cash,other+5);assert.equal(f.lastMaintenancePeriod,1);
 const after=JSON.stringify(s);a.settleFacilityMaintenance(s);assert.equal(JSON.stringify(s),after);
 s.funds.market+=s.people[0].cash;s.people[0].cash=0;s.day=60;a.settleFacilityMaintenance(s);assert.equal(f.condition,90);assert.equal(f.unpaid,1);assert.equal(a.facilityAvailable(s,'f'),9);
 assert.ok(a.moveMoney(s,q,p,5));s.day=90;a.settleFacilityMaintenance(s);assert.equal(f.condition,95);assert.equal(f.unpaid,0);assert.equal(a.facilityAvailable(s,'f'),9);assert.equal(a.total(s),total);
});
test('5-7.2.1/2/3/4: project preflight, activation retry and persisted invalid lifecycle rejection',()=>{
 const s=a.fresh(),initial=a.total(s);assert.ok(a.registerAsset(s,{id:'site',kind:'property',owner:p}));const base={id:'proj',asset:'site',sponsor:p,contractor:q,name:'QA project',stages:[{name:'build',cost:5,days:2}],facility:{id:'built',kind:'bridge',capacity:4}};
 for(const o of [{sponsor:q},{contractor:p},{asset:'missing'},{stages:[]},{stages:[{name:'bad',cost:0,days:1}]},{facility:{id:'built',kind:'bridge',capacity:0}}])same(s,()=>a.startProject(s,{...base,...o}));
 assert.ok(a.startProject(s,base));a.advanceProjects(s);assert.equal(s.projects[0].status,'building');assert.equal(s.projects[0].dueDay,2);
 assert.ok(a.registerFacility(s,{id:'blocker',asset:'site',kind:'bridge',capacity:1}));s.day=2;a.advanceProjects(s);assert.equal(s.projects[0].status,'activation');assert.equal(a.facilityById(s,'built'),null);
 s.facilities=[];a.advanceProjects(s);assert.equal(s.projects[0].status,'complete');assert.ok(a.facilityById(s,'built'));assert.equal(s.events.filter(e=>e.text==='QA project completed.').length,1);assert.equal(a.total(s),initial);
 assert.deepEqual(a.migrateSave(s).projects,s.projects);const bad=structuredClone(s);bad.projects[0].spent=999;assert.throws(()=>a.migrateSave(bad));
});
test('5-8.1.1/2 and 5-12.2: filtered tiers, unique generated identity and validated input',()=>{
 const s=a.fresh(),initial=a.activeCast(s).length;const seed={name:'Resident',birthDay:-20*365,place:0};
 for(const o of [{name:''},{name:'X'.repeat(61)},{birthDay:1},{birthDay:1.5},{place:8},{place:-1}]){const before=JSON.stringify(s);assert.equal(a.addBackgroundPerson(s,{...seed,...o}),null);assert.equal(JSON.stringify(s),before);}
 const x=a.addBackgroundPerson(s,seed),y=a.addBackgroundPerson(s,seed);assert.notEqual(x,y);assert.equal(a.backgroundCast(s).length,2);assert.equal(a.activeCast(s).length,initial);assert.ok(a.promotePerson(s,x));assert.equal(a.activeCast(s).length,initial+1);assert.equal(a.backgroundCast(s).length,1);
 const loaded=a.migrateSave(s);assert.equal(a.resolveEntity(loaded,y).tier,'background');assert.notEqual(a.addBackgroundPerson(loaded,seed),x);
});
test('5-5.2.2: shared ancestor, ancestor/descendant and existing marriage exclude new marriage',()=>{
 const s=a.fresh();s.people[0].birthDay=-60*365;s.people[1].birthDay=-30*365;s.people[2].birthDay=-28*365;
 assert.ok(a.linkParent(s,p,q,'biological'));assert.ok(a.linkParent(s,p,r,'adoptive'));same(s,()=>a.marry(s,q,r,true,true));same(s,()=>a.marry(s,p,q,true,true));
 const x='person:citizen-3',y='person:citizen-4';assert.ok(a.marry(s,q,x,true,true));same(s,()=>a.marry(s,q,y,true,true));
});
test('5-7.1.1 and 5-7.2.1.2: invalid facility and construction constraints reject unchanged',()=>{
 const s=a.fresh();assert.ok(a.registerAsset(s,{id:'prop',kind:'property',owner:p}));assert.ok(a.registerAsset(s,{id:'tool',kind:'equipment',owner:p}));
 const f={id:'f',asset:'prop',kind:'bridge',capacity:2,upkeep:1};
 for(const opts of [{asset:'tool'},{asset:'missing'},{capacity:0},{capacity:1.5},{upkeep:-1},{id:''}])same(s,()=>a.registerFacility(s,{...f,...opts}));
 const base={id:'proj',asset:'prop',sponsor:p,contractor:q,name:'Works',stages:[{name:'phase',cost:5,days:2}]};
 for(const stage of [{name:'bad',cost:5,days:0},{name:'bad',cost:5,days:2,materials:{missing:1}},{name:'bad',cost:5,days:2,workers:-1}])same(s,()=>a.startProject(s,{...base,stages:[stage]}));
 assert.ok(a.startProject(s,base));same(s,()=>a.startProject(s,base));
});
test('5-8.1.1: archived person excluded from both active and background cast views',()=>{
 const s=a.fresh(),before=a.activeCast(s).length;s.people[1].tier='archive';assert.equal(a.activeCast(s).length,before-1);assert.ok(!a.backgroundCast(s).includes(s.people[1]));
});
