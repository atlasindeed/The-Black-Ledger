const test=require('node:test'),assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');
const entities=require('../src/simulation/entities.js'),finance=require('../src/simulation/finance.js').createFinance(entities.resolveEntity);
const p='person:player',q='person:citizen-1',b='enterprise:dock-company';
const same=(s,operation)=>{const before=JSON.stringify(s);assert.equal(operation(),false);assert.equal(JSON.stringify(s),before)};
test('1-1.1.1, 1-1.1.2: typed references and all three entity kinds',()=>{
 const s=a.fresh();a.initializeUnderworld(s);const c=s.crews[0];
 assert.equal(a.entityRef('person','player'),p);for(const [kind,id] of [['bogus','x'],['person',''],['person','a:b'],['person',null]])assert.throws(()=>a.entityRef(kind,id));
 assert.equal(a.resolveEntity(s,p),s.people[0]);assert.equal(a.resolveEntity(s,b),s.enterprises.find(x=>x.id==='dock-company'));
 assert.equal(a.resolveEntity(s,'crew:'+c.id),c);
 for(const ref of ['person:missing','person:player:extra','unknown:player',null])assert.equal(a.resolveEntity(s,ref),null);
});
test('1-1.2.1, 1-1.2.2, 1-1.2.3: persisted identities reject duplicate IDs, invalid crew leadership and player index',()=>{
 const original=a.fresh();a.initializeUnderworld(original);assert.ok(a.validIdentities(original));
 for(const change of [
  s=>s.people[1].id=s.people[0].id,s=>s.enterprises[1].id=s.enterprises[0].id,
  s=>s.crews.push({...s.crews[0]}),s=>s.crews[0].leader='missing',
  s=>s.crews[0].members.push('missing'),s=>s.crews[0].members.push(s.crews[0].members[0]),
  s=>s.people[0].id='other'
 ]){const s=structuredClone(original);change(s);assert.equal(a.validIdentities(s),false);assert.throws(()=>a.migrateSave(s));}
});
test('1-2.1.1, 1-2.1.2: person cash and institutional wallet mapping',()=>{
 const s=a.fresh();a.initializeUnderworld(s);const enterprise=a.resolveEntity(s,b),crew=s.crews[0];
 assert.deepEqual(finance.wallet(s,p),{object:s.people[0],key:'cash'});
 for(const [ref,account] of [[b,enterprise.account],['crew:'+crew.id,crew.account]])assert.deepEqual(finance.wallet(s,ref),{object:s.funds,key:account});
 delete s.funds[enterprise.account];assert.equal(finance.wallet(s,b),null);assert.equal(finance.wallet(s,'person:missing'),null);
});
test('1-2.2.1.1, 1-2.2.1.2, 1-2.2.1.3: reject aliases, invalid integer balances and malformed journals without mutation',()=>{
 const s=a.fresh();for(const [from,to,amount] of [[p,p,1],[p,'person:missing',1],[p,q,0],[p,q,-1],[p,q,1.5],[p,q,999999]])same(s,()=>a.moveMoney(s,from,to,amount));
 const alias=a.fresh();alias.enterprises[1].account=alias.enterprises[0].account;same(alias,()=>a.moveMoney(alias,'enterprise:'+alias.enterprises[0].id,'enterprise:'+alias.enterprises[1].id,1));
 const overflow=a.fresh();overflow.people[1].cash=Number.MAX_SAFE_INTEGER;same(overflow,()=>a.moveMoney(overflow,p,q,1));
 const bad=a.fresh();bad.settlements={};same(bad,()=>a.moveMoney(bad,p,q,1));
});
test('1-2.2.2.1, 1-2.2.2.2, 1-2.2.3: public simulation transfer debits and credits exactly once and records journal',()=>{
 const s=a.fresh(),initial=a.total(s),pc=s.people[0].cash,qc=s.people[1].cash;assert.ok(a.moveMoney(s,p,q,5));
 assert.equal(s.people[0].cash,pc-5);assert.equal(s.people[1].cash,qc+5);assert.equal(a.total(s),initial);
 assert.deepEqual(s.settlements,[{day:s.day,from:p,to:q,amount:5}]);
});
test('1-3.1.1, 1-3.1.2, 1-3.1.3: asset identity and title/custodian validity',()=>{
 const s=a.fresh(),base={id:'item',kind:'equipment',owner:p};
 for(const terms of [{...base,owner:'person:missing'},{...base,custodian:'crew:missing'},{...base,id:''},{...base,id:'x:y'},{...base,kind:'bad'},{...base,quantity:0},{...base,quantity:1.5}])same(s,()=>a.registerAsset(s,terms));
 assert.ok(a.registerAsset(s,{...base,custodian:q,quantity:2}));same(s,()=>a.registerAsset(s,base));
 assert.equal(a.assetById(s,'item').quantity,2);assert.equal(a.assetById(s,'item').custodian,q);assert.equal(a.assetById(s,'missing'),null);
});
test('1-3.2.1.1, 1-3.2.1.2, 1-3.2.2, 1-3.2.3, 1-3.3.1: permissions, separate custody/title, persisted constraints',()=>{
 const s=a.fresh();assert.ok(a.registerAsset(s,{id:'machine',kind:'equipment',owner:p}));
 same(s,()=>a.grantAssetAccess(s,'machine',q,b));same(s,()=>a.transferCustody(s,'machine',p,q));
 assert.ok(a.grantAssetAccess(s,'machine',p,q));same(s,()=>a.grantAssetAccess(s,'machine',p,q));
 assert.ok(a.transferCustody(s,'machine',p,q));same(s,()=>a.revokeAssetAccess(s,'machine',q,q));
 assert.ok(a.revokeAssetAccess(s,'machine',p,q));assert.ok(a.transferTitle(s,'machine',p,b));
 assert.equal(a.assetById(s,'machine').owner,b);assert.equal(a.assetById(s,'machine').custodian,q);
 assert.deepEqual(a.migrateSave(s).assets,s.assets);assert.ok(a.validAssets(s));
 for(const change of [v=>v.owner='person:missing',v=>v.custodian='person:missing',v=>v.permissions=['person:missing'],v=>v.quantity=0]){const bad=structuredClone(s);change(bad.assets[0]);assert.equal(a.validAssets(bad),false);assert.throws(()=>a.migrateSave(bad));}
});
test('1-4.1.1, 1-4.1.2: obligation identifier, parties, integer amount, maturity and type checks',()=>{
 const s=a.fresh(),terms={id:'invoice',debtor:p,creditor:q,amount:5,dueDay:1,kind:'invoice'};
 for(const override of [{id:''},{debtor:q},{creditor:'person:missing'},{amount:0},{amount:1.5},{dueDay:-1},{kind:'bogus'}])same(s,()=>a.createObligation(s,{...terms,...override}));
 assert.ok(a.createObligation(s,terms));same(s,()=>a.createObligation(s,terms));assert.deepEqual(s.obligations[0],{...terms,outstanding:5,status:'open'});
 const bad=structuredClone(s);bad.obligations={};assert.equal(a.validObligations(bad),false);assert.throws(()=>a.migrateSave(bad));
});
test('1-4.2.2, 1-4.2.3: default event once and exact financial position',()=>{
 const s=a.fresh(),initial=a.total(s),cash=s.people[0].cash;assert.ok(a.createObligation(s,{id:'rent',debtor:p,creditor:q,amount:5,dueDay:1,kind:'rent'}));
 assert.equal(a.financialPosition(s,p).netFinancialPosition,cash-5);assert.equal(a.financialPosition(s,q).receivables,5);
 s.day=1;a.assessObligations(s);assert.equal(s.obligations[0].status,'open');
 s.day=2;a.assessObligations(s);assert.equal(s.obligations[0].status,'defaulted');assert.equal(a.financialPosition(s,p).overdue,5);
 const n=s.events.length;a.assessObligations(s);assert.equal(s.events.length,n);assert.match(s.events.at(-1).text,/rent entered default/);assert.equal(a.total(s),initial);
});
test('1-6.1.1, 1-6.1.2: game entrypoint advances one day; cohort settlement runs at day 30',()=>{
 const s=a.freshCampaign(),initial=a.total(s),initialHousehold=s.funds['households:0'];
 assert.ok(a.registerAsset(s,{id:'qa-property',kind:'property',owner:p}));
 assert.ok(a.registerFacility(s,{id:'qa-facility',asset:'qa-property',kind:'bridge',capacity:2,upkeep:5}));
 assert.ok(a.setFacilityMaintenance(s,'qa-facility',q));
 for(let i=0;i<29;i++)assert.ok(a.act(s,0,'shelter'));
 assert.equal(s.day,29);assert.equal(s.funds['households:0'],initialHousehold);assert.equal(a.facilityById(s,'qa-facility').lastMaintenancePeriod,undefined);
 assert.ok(a.act(s,0,'shelter'));assert.equal(s.day,30);assert.equal(s.funds['households:0'],initialHousehold+20);assert.equal(a.facilityById(s,'qa-facility').lastMaintenancePeriod,1);assert.equal(a.total(s),initial);
 assert.ok(a.act(s,0,'shelter'));assert.equal(s.day,31);assert.equal(s.funds['households:0'],initialHousehold+20);assert.equal(a.facilityById(s,'qa-facility').lastMaintenancePeriod,1);
});
test('1-6.2.1, 1-6.2.2, 1-6.2.3: event predicates, cooldown, unique IDs and journal',()=>{
 const s=a.fresh();s.people[1].cash=1;s.people[2].cash=250;s.relationships['0:1']={trust:5,lastDay:0,debts:{0:12}};s.relationships['0:2']={trust:4,lastDay:0};s.day=7;
 a.evaluateEvents(s);for(const type of ['hardship','confidence','debt','prosperity'])assert.ok(s.personalEvents.some(e=>e.type===type));
 const n=s.personalEvents.length,j=s.events.length;a.evaluateEvents(s);assert.equal(s.personalEvents.length,n);assert.equal(s.events.length,j);
 s.day=20;a.evaluateEvents(s);assert.equal(s.personalEvents.length,n);s.day=21;a.evaluateEvents(s);assert.equal(s.personalEvents.length,2*n);
 assert.equal(new Set(s.personalEvents.map(e=>e.id)).size,2*n);
 for(const e of s.personalEvents)assert.ok(s.events.some(x=>x.day===e.day&&x.text===e.text));
});
