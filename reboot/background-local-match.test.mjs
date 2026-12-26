import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {backgroundLocalMatch} from './lives.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('coarse local marriage search uses actual home and present districts not ID remainder',()=>{
 const s=startCampaign(1851,{fullWorld:true}),adults=s.people.filter(p=>!p.dead&&!p.departed&&!p.rep&&p.age>=18&&p.age<55&&p.partner==null);
 let good=null,wrong=null;
 for(const p of adults)for(const q of adults){if(p.id%s.wards.length!==q.id%s.wards.length&&backgroundLocalMatch(s,p,q))good??=[p,q];if(p!==q&&q.id%s.wards.length===p.id%s.wards.length&&p.homeWard!==q.homeWard&&Math.abs(p.age-q.age)<=15)wrong??=[p,q];}
 assert.ok(good&&wrong);assert.equal(backgroundLocalMatch(s,...good),true);assert.equal(backgroundLocalMatch(s,...wrong),false);
 const [p,q]=good,copied={...q,locationWard:(q.homeWard+1)%s.wards.length};assert.equal(backgroundLocalMatch(s,p,copied),false);
});
test('ordinary newly formed background marriages remain physically local across a natural two-year campaign',()=>{
 const s=startCampaign(1851,{fullWorld:true}),money=census(s).money,existing=new Set(s.people.filter(p=>p.partner!=null).map(p=>p.id)),d=mkdtempSync(join(tmpdir(),'local-marriage-'));let witnessed=0;
 try{for(let i=0;i<104;i++){const e=s.events.length;advanceWorld(s,1);assert.equal(census(s).money,money);for(const [,,x] of s.events.slice(e)){if(x.kind!=='marriage')continue;const [p,q]=x.actors.map(id=>s.people[id]);if(!p||!q||p.rep||q.rep||p.dead||q.dead)continue;assert.equal(p.homeWard,q.homeWard);witnessed++;}
 if(i%52===51){save(s,d+'/save');assert.deepEqual(load(d+'/save'),s);}}
 assert.ok(witnessed>0,'actual new local marriages');console.log('actual background marriages',witnessed);
 }finally{rmSync(d,{recursive:true,force:true});}
});
