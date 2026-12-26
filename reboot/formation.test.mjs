import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,actFormation,advanceWorld,census} from './game.mjs';
import {prepareFormation,knownFormationTrade} from './formation.mjs';
import {found} from './commerce.mjs';
import {pay} from './market.mjs';
import {availableCommercialSite,occupiesCommercialSite} from './property-sites.mjs';
import {reserveActor} from './action-time.mjs';
import {advanceUnits} from './clock.mjs';
import {save,load} from './save.mjs';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
const wages=['work 10','work 10','work 10','sleep 8h','work 10','work 10','work 10','work 10'];
test('fresh actor earns capital, wrong ward rejected, physical formation reserves 16 units through normal terminal',()=>{
 const s=startCampaign(),p=s.people[0],money=census(s).money;
 for(const c of wages)act(s,c);assert.equal(p.cash,111);assert.equal(p.locationWard,4);
 const before=structuredClone(s);assert.throws(()=>act(s,'found cloth 5'),/Visit/);assert.deepEqual(before,s);
 act(s,'walk 5');const start=s.clock.units;
 const result=act(s,'found cloth 5');assert.equal(result.outcome,'completed');assert.equal(result.amount,100);assert.equal(result.start,start);assert.equal(result.unit,start+16);
 assert.equal(p.cash,11);assert.equal(s.firms[result.firm].premise.siteId,result.siteId);assert.equal(census(s).money,money);
 const dir=mkdtempSync(tmpdir()+'/formation-cli-');try{
 const cli=spawnSync(process.execPath,['play.mjs',dir+'/save','--full-world'],{input:[...wages,'found cloth 5','walk 5','found cloth 5','quit'].join('\n')+'\n',encoding:'utf8',maxBuffer:8*1024*1024});
 assert.equal(cli.status,0);assert.match(cli.stdout,/Rejected: Visit the selected ward/);assert.match(cli.stdout,/Formation completed · 100d at/);assert.deepEqual(load(dir+'/save'),s);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('same genuine actor uses same reserved formation and exact funds when played directly or acting independently',()=>{
 const s=startCampaign();for(const c of wages)act(s,c);
 const t=structuredClone(s);t.playerId=1;
 const a=act(s,'found cloth 4'),b=actFormation(t,t.people[0],'found cloth 4');
 assert.deepEqual(a,b);assert.equal(s.people[0].cash,t.people[0].cash);
 assert.deepEqual(s.firms[a.firm],t.firms[b.firm]);assert.equal(census(s).money,census(t).money);
});
test('two overlapping paid applications for one actual shell: one completes and one lapses without capital transfer',()=>{
 const s=startCampaign(),p=s.people[0],q=s.people[1],money=census(s).money,ward=p.locationWard;
 q.locationWard=ward;pay(s.town,p,1200);pay(s.town,q,200);
 const count=s.propertySites.sites.filter(x=>x.ward===s.wards[ward].name&&x.priorFirm==null).length;
 for(let i=0;i<count-1;i++)found(s,p,'cloth',ward);
 assert.ok(availableCommercialSite(s,s.wards[ward].name,s.firms.length));
 const a=prepareFormation(s,p,'found cloth '+ward),b=prepareFormation(s,q,'found freight '+ward),start=s.clock.units,pc=p.cash,qc=q.cash,n=s.firms.length;
 reserveActor(p,a,start,a.units);reserveActor(q,b,start,b.units);
 advanceUnits(s,()=>{},16,null,true);
 assert.equal(s.firms.length,n+1);assert.equal(p.formationDecisions.at(-1).outcome,'completed');assert.equal(q.formationDecisions.at(-1).outcome,'lapsed');
 assert.equal(q.formationDecisions.at(-1).amount,0);assert.equal(p.cash,pc-100);assert.equal(q.cash,qc);
 assert.equal(s.clock.units,start+16);assert.equal(census(s).money,money);
});
test('trade choice uses acquired own workplace or sign; hidden rival account changes cannot alter it',()=>{
 const s=startCampaign(),p=s.people[0];act(s,'work 10');const a=knownFormationTrade(s,p);assert.equal(a,'freight');
 const t=structuredClone(s);for(const b of t.firms.filter(b=>b.lastShift?.worker!==p.id)){b.cash+=123456;b.stock={unseen:500};}
 assert.equal(knownFormationTrade(t,t.people[0]),a);
});
test('unattended campaign completes actual autonomous 16-unit formation records, no phantom site and exact annual reload',()=>{
 let s=startCampaign(),money=census(s).money;
 const dir=mkdtempSync(tmpdir()+'/formation-audit-');try{
 for(let i=1;i<=104;i++){advanceWorld(s,1);assert.equal(census(s).money,money);assert.ok(s.firms.filter(b=>!b.closed).every(b=>occupiesCommercialSite(s,b)));if(i%52===0){save(s,dir+'/save');const t=load(dir+'/save');assert.deepEqual(t,s);s=t;}}
 const foundings=s.events.filter(([, ,e])=>e.kind==='founding');
 assert.ok(foundings.length);
 for(const [, ,e] of foundings){const p=s.people[e.actors[0]],a=p.formationDecisions?.find(d=>d.firm===e.firm);assert.equal(a?.outcome,'completed');assert.equal(a.unit-a.start,16);assert.equal(a.amount,100);assert.ok(a.siteId);}
 }finally{rmSync(dir,{recursive:true,force:true});}
});
