const test=require('node:test'),assert=require('node:assert/strict'),a=require('../src/simulation/simulation.js');
const same=(s,fn)=>{const old=JSON.stringify(s);assert.equal(fn(),false);assert.equal(JSON.stringify(s),old)};
test('4-1.1/2/3/4/7 and 4-4.2/4-8.2: fictional organization records and funded journal conserve money',()=>{
 const s=a.fresh(),total=a.total(s);const crews=a.initializeUnderworld(s);assert.ok(crews.length>0);
 assert.ok(a.validIdentities(s));assert.equal(new Set(crews.map(c=>c.account)).size,crews.length);
 assert.ok(crews.every(c=>Number.isSafeInteger(s.funds[c.account])&&c.members.includes(c.leader)));
 assert.equal(a.total(s),total);const freshState=JSON.stringify(s);a.initializeUnderworld(s);assert.equal(JSON.stringify(s),freshState);
 for(let i=0;i<30;i++){assert.ok(a.act(s,0,'shelter'));assert.equal(a.total(s),total);assert.ok(s.crews.every(c=>Number.isSafeInteger(s.funds[c.account])&&s.funds[c.account]>=0));}
 assert.ok(s.crews.some(c=>c.expenses>0));assert.ok(s.disputes.length>0);
 assert.equal(new Set(s.disputes.map(d=>d.id)).size,s.disputes.length);
 assert.ok(s.disputes.every(d=>s.crews.some(c=>c.id===d.crew)&&s.enterprises.some(b=>b.id===d.enterprise)));
 assert.ok(s.crews.some(c=>c.receipts>0));for(const c of s.crews){const received=s.ledger.filter(e=>e.account===c.account&&e.person===c.name&&e.amount>0).reduce((n,e)=>n+e.amount,0);assert.equal(received,c.receipts);for(let i=0;i<s.ledger.length;i++){const e=s.ledger[i];if(e.account!==c.account||e.person!==c.name||e.amount<=0)continue;const previous=s.ledger[i-1];assert.equal(previous.day,e.day);assert.equal(previous.amount,-e.amount);assert.notEqual(previous.account,e.account);}}
 assert.deepEqual(a.migrateSave(s).disputes,s.disputes);
});
test('4-2.1: seeded fictional incident records retain exact actor, district, day and action',()=>{
 const s=a.fresh(),p=s.people[0];const key='errand';p.place=a.actions[key].place[0];
 const initial=a.total(s);assert.ok(a.available(s,0,key));const before=s.seed;
 assert.ok(a.act(s,0,key));assert.notEqual(s.seed,before);assert.equal(s.incidents.length,1);
 assert.deepEqual(s.incidents[0],{day:s.day,district:p.place,actor:p.id,action:key});assert.equal(a.total(s),initial);
});
test('4-3.1/2 and 4-4.1: institutional records, referenced funds and bounded directional rivalry',()=>{
 const s=a.fresh(),b='enterprise:borough-services',p='person:player';const e=a.resolveEntity(s,b);assert.ok(e);assert.ok(Number.isSafeInteger(s.funds[e.account]));
 assert.ok(a.registerAsset(s,{id:'institution-test',kind:'property',owner:b}));assert.equal(a.assetById(s,'institution-test').owner,b);
 assert.ok(a.changeAttitude(s,b,p,{rivalry:80}));assert.ok(a.changeAttitude(s,b,p,{rivalry:80}));assert.equal(a.attitude(s,b,p).rivalry,100);assert.equal(a.attitude(s,p,b).rivalry,0);
 assert.ok(a.changeAttitude(s,b,p,{rivalry:-100}));assert.ok(a.changeAttitude(s,b,p,{rivalry:-100}));assert.equal(a.attitude(s,b,p).rivalry,-100);
});
test('4-7.1.1/2/3: fictional law input and duplicate date-slot validation',()=>{
 const s=a.fresh(),rule={id:'r',jurisdiction:'blackwater',commodity:'grain',activity:'sale',status:'licensed',effectiveDay:10,duty:2};
 for(const opts of [{id:''},{jurisdiction:''},{commodity:'unknown'},{activity:'unknown'},{status:'unknown'},{effectiveDay:-1},{effectiveDay:1.5},{duty:-1},{duty:1.5}])same(s,()=>a.enactLaw(s,{...rule,...opts}));
 assert.ok(a.enactLaw(s,rule));same(s,()=>a.enactLaw(s,rule));same(s,()=>a.enactLaw(s,{...rule,id:'dup'}));
});
test('4-7.2.1/2/3 and 4-10.1/2: dated fictional law lookup, scope, defaults and copied records',()=>{
 const s=a.fresh(),rule={id:'r',jurisdiction:'blackwater',commodity:'grain',activity:'sale',status:'licensed',effectiveDay:10,duty:2};
 assert.ok(a.enactLaw(s,rule));assert.ok(a.enactLaw(s,{...rule,id:'r2',status:'restricted',effectiveDay:20,duty:3}));
 assert.equal(a.commodityLaw(s,'blackwater','grain','sale',9).status,'legal');assert.equal(a.commodityLaw(s,'blackwater','grain','sale',10).status,'licensed');assert.equal(a.commodityLaw(s,'blackwater','grain','sale',20).duty,3);
 assert.equal(a.commodityLaw(s,'uplands','grain','sale',20).status,'legal');assert.equal(a.commodityLaw(s,'blackwater','grain','import',20).duty,0);
 assert.equal(a.commodityLaw(s,'blackwater','bad','sale'),null);assert.equal(a.commodityLaw(s,'blackwater','grain','bad'),null);
 const copied=a.commodityLaw(s,'blackwater','grain','sale',20);copied.duty=999;assert.equal(a.commodityLaw(s,'blackwater','grain','sale',20).duty,3);assert.ok(a.enactLaw(s,{...rule,id:'r3',status:'prohibited',effectiveDay:30,duty:0}));assert.equal(a.commodityLaw(s,'blackwater','grain','sale',30).status,'prohibited');
});
test('4-7.3: laws round-trip and malformed persisted duplicate or duty rejects',()=>{
 const s=a.fresh(),rule={id:'r',jurisdiction:'blackwater',commodity:'grain',activity:'sale',status:'licensed',effectiveDay:10,duty:2};
 assert.ok(a.enactLaw(s,rule));assert.deepEqual(a.migrateSave(s).laws,s.laws);
 for(const mutate of [v=>v.laws[0].duty=-1,v=>v.laws.push({...v.laws[0],id:'duplicate'}),v=>v.laws.push({...v.laws[0]})]){const v=structuredClone(s);mutate(v);assert.equal(a.validLaws(v),false);assert.throws(()=>a.migrateSave(v));}
});
