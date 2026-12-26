import assert from'node:assert/strict';import{startCampaign}from'./campaign-start.mjs';import{advanceWorld,census}from'./game.mjs';import{durableUseDue,durableUseLimit}from'./durable-use.mjs';import{save,load}from'./save.mjs';
for(const seed of [1851,1853]){const s=startCampaign(seed,{ordinaryDurableUse:true}),money=census(s).money;let witness=null,early=0,replaced=new Set();
 for(let i=0;i<104;i++){const old=new Map(s.people.flatMap(p=>(p.durables||[]).map(x=>[x.id,{person:p.id,name:p.name,item:x.item,paid:x.paid,bought:x.boughtWeek,due:x.replaceWeek,weighted:x.wearUse?.weightedUnits,limit:durableUseLimit(x),isDue:durableUseDue(s,x)}])));
 advanceWorld(s,1);assert.equal(census(s).money,money);
 for(const p of s.people)for(const x of p.durables||[]){if(durableUseDue(s,x)&&x.replaceWeek>s.week)early++;if(x.replaced&&!replaced.has(x.replaced)){replaced.add(x.replaced);const prev=old.get(x.replaced);if(prev?.isDue&&prev.due>s.week&&!witness){assert.equal(prev.person,p.id);witness={seed,week:s.week,old:prev,oldId:x.replaced,new:{id:x.id,paid:x.paid,item:x.item,bought:x.boughtWeek,due:x.replaceWeek},money};console.log(JSON.stringify(witness));save(s,'actual-use-due-'+seed+'.save');assert.deepEqual(load('actual-use-due-'+seed+'.save'),s);}}}
 }
 console.log(JSON.stringify({seed,weeks:104,earlyUseDueItemWeeks:early,witness:!!witness,money}));
}
