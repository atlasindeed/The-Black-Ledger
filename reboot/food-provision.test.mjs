import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {wardFood,initWardFood,resetWardFood,settledProvision} from './ward-production.mjs';
import {start,advanceWorld,census} from './game.mjs';
import {detail,lives} from './lives.mjs';
import {save,load} from './save.mjs';
const data=JSON.parse(readFileSync(new URL('./food-provision-fixtures.json',import.meta.url)));
function assertFlow(f){assert.equal(f.demand,f.portions+f.unmetNamed+f.unmetAggregate);assert.equal(f.namedConsumed,f.localNamed+f.regionalNamed);assert.equal(f.aggregateConsumed,f.localAggregate+f.regionalAggregate);assert.equal(f.paid,3*f.localNamed+4*f.regionalNamed);assert.equal(f.paid,f.customers.reduce((n,c)=>n+c.paid,0));assert.equal(new Set(f.customers.map(c=>c.person)).size,f.customers.length);}
for(const o of data.cases)test(o.name,()=>{
 const people=o.cash.map((cash,id)=>({id,age:o.sponsor?8:30,cash,homeWard:0,parents:[]}));
 if(o.sponsor){people[0].parents=[people.length];people.push({id:people.length,cash:o.sponsor,homeWard:0,age:40,rep:{}});}
 const bakery={market:'bread',ward:o.otherWard?'Other':'Home',loaves:o.loaves,cash:0,shares:{0:100}};
 const s={playerId:-1,week:8,people,wards:[{name:'Home'},{name:'Other'}],firms:[bakery],imports:0,region:{cash:0,stock:{food:Math.ceil(o.region/50),...o.raw},foodPortions:o.region},town:{cash:o.town}};
 const cash=()=>s.town.cash+s.region.cash+bakery.cash+people.reduce((n,p)=>n+p.cash,0),before=cash(),f=wardFood(s,0,o.demand);assertFlow(f);
 assert.deepEqual(['localNamed','regionalNamed','localAggregate','regionalAggregate','unmetNamed','unmetAggregate'].map(k=>f[k]),o.flow);
 assert.equal(cash(),before);assert.deepEqual([bakery.cash,s.town.cash,s.region.cash,bakery.loaves,s.region.foodPortions],o.final);
 assert.equal(s.region.cash,4*(f.regionalNamed+f.regionalAggregate));assert.equal(o.loaves-bakery.loaves,f.localNamed+f.localAggregate);assert.equal(bakery.pending?.received?.['household bread']||0,3*(f.localNamed+f.localAggregate));
 for(const p of people.filter(q=>!q.rep)){assert.equal(p.hungry,!p.wardProvision.fulfilled);assert.equal(p.wardProvision.paid,p.wardProvision.source==='local'?3:p.wardProvision.source==='region'?4:0);}
 if(o.sponsor)assert.equal(people.at(-1).cash,o.sponsor-3);
 else for(const p of people)assert.equal(o.cash[p.id]-p.cash,p.wardProvision.paid);
 if(o.raw)for(const k of Object.keys(o.raw))assert.equal(s.region.stock[k],o.raw[k]);
});
test('ward provision is retained on promotion and save; monthly automatic path cannot charge it again',()=>{
 const s=start(),p=s.people.find(p=>!p.rep&&p.age<18&&p.parents?.length),bakery=s.firms[12];s.week=4;
 p.homeWard=s.wards.findIndex(w=>w.name===bakery.ward);p.cash=3;bakery.loaves=1;const old=s.people.filter(q=>q!==p&&!q.rep&&q.homeWard===p.homeWard);for(const q of old)q.homeWard=(p.homeWard+1)%s.wards.length;
 wardFood(s,p.homeWard,1);assert.ok(settledProvision(s,p));assert.equal(p.wardProvision.source,'local');const record={...p.wardProvision};detail(p);assert.deepEqual(p.wardProvision,record);
 const dir=mkdtempSync(tmpdir()+'/food-provision-');try{save(s,dir+'/save');const t=load(dir+'/save');assert.deepEqual(t.people[p.id].wardProvision,record);assert.ok(settledProvision(t,t.people[p.id]));assert.deepEqual(t,s);const before=p.cash;const sponsor=s.people[record.payer];const sponsorBefore=sponsor.cash;bakery.closed=1;
 lives(s);assert.deepEqual(p.wardProvision,record);assert.equal(p.hungry,false);assert.equal(p.cash,before);assert.equal(sponsor.cash,sponsorBefore);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('legacy 17 lots migrate exactly once and three new portions preserve exact history',()=>{
 const s=start();delete s.importedFoodPortions;delete s.region.foodPortions;s.imports=17;s.region.stock.food=400;initWardFood(s);assert.equal(s.importedFoodPortions,850);resetWardFood(s);s.town.cash=12;s.people=[];for(const b of s.firms)b.loaves=0;wardFood(s,0,3);assert.equal(s.importedFoodPortions,853);assert.equal(s.region.foodPortions,19997);assert.equal(s.region.stock.food,400);assert.equal(s.town.cash,0);initWardFood(s);assert.equal(s.importedFoodPortions,853);assert.equal(s.region.foodPortions,19997);
});

test('a settled weekly food need does not skip annual sponsored education or vocational skill',()=>{
 const s=start(),money=census(s).money;advanceWorld(s,50);assert.equal(s.week,51);
 const p=s.people[336];assert.equal(p.age,13);assert.ok(!p.rep&&!p.dead&&p.parents.length&&p.parents.some(i=>s.people[i].cash>=16));
 const oldYears=p.schoolYears||0,oldSkill=p.skill||0;advanceWorld(s,1);
 assert.equal(s.week,52);assert.equal(p.age,14);assert.ok(settledProvision(s,p));assert.equal(p.wardProvision.fulfilled,true);
 assert.equal(p.school,1);assert.equal(p.schoolYears,oldYears+1);assert.equal(p.lastSchoolYear,1);assert.equal(p.skill,oldSkill+1);
 const tuition=s.events.filter(e=>e[0]===52&&e[2].kind==='school'&&e[2].actors[0]===p.id);assert.equal(tuition.length,1);assert.equal(tuition[0][2].tuition,16);assert.ok(p.parents.includes(tuition[0][2].actors[1]));assert.equal(census(s).money,money);
});
