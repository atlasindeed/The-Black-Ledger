const test=require('node:test'),assert=require('node:assert/strict'),a=require('../src/world/city.js'),{fresh}=require('../src/simulation/simulation.js');
const legacyMetrics=(c,s)=>c.districts.map((d,i)=>{
 const residents=s.people.filter(p=>(p.home??p.place)===i),present=s.people.filter(p=>p.place===i);
 return {id:d.id,residents:residents.length,present:present.length,cash:residents.reduce((n,p)=>n+p.cash,0),incidents:(s.incidents??[]).filter(e=>e.district===i&&e.day>=s.day-29&&e.day<=s.day).length};
});
test('district metrics match the previous implementation including boundary days',()=>{
 const c=a.createCity(),s=fresh();s.day=30;
 s.incidents=[{district:0,day:0},{district:0,day:1},{district:0,day:30},{district:0,day:31},{district:'0',day:30},{district:7,day:20}];
 s.people.push({home:'0',place:1,cash:12},{place:7,cash:5},{home:8,place:7,cash:3});
 assert.deepEqual(a.districtMetrics(c,s),legacyMetrics(c,s));
 delete s.incidents;assert.deepEqual(a.districtMetrics(c,s),legacyMetrics(c,s));
});
test('address assignment remains deterministic, unique homes, no repeated changes',()=>{
 const c=a.createCity(),s=fresh(),t=fresh();
 a.assignAddresses(c,s);a.assignAddresses(c,t);
 assert.deepEqual(s,t);
 const ids=s.people.map(p=>p.homeParcelId).filter(Boolean);
 assert.equal(new Set(ids).size,ids.length);
 const before=JSON.stringify(s);
 a.assignAddresses(c,s);assert.equal(JSON.stringify(s),before);
});
