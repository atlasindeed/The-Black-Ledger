import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {startCampaign} from './campaign-start.mjs';
import {act,actSourceRetention,advanceWorld,census} from './game.mjs';
import {detail} from './lives.mjs';
import {ownedProvisionOffers,sourceRetentionOffers} from './industry.mjs';
import {sourceProvisionDefinition,compileIndustryCatalog} from './industry-definitions.mjs';
import {save,load} from './save.mjs';
const total=6033006;
function chain(s,id='dairy'){const c=s.industry.chains.find(c=>c.id===id),f=s.industry.facilities[c.facilities[0]],p=s.people[f.owner];return {c,f,p};}
function mass(s,c){const fs=c.facilities.map(i=>s.industry.facilities[i]);assert.equal(c.opening+c.created,c.converted+fs.reduce((n,f)=>n+(f.stock[c.raw]||0),0));assert.equal(c.converted,c.delivered+(c.spoiled||0)+fs.reduce((n,f)=>n+c.goods.reduce((a,g)=>a+(f.stock[g]||0),0),0));const f=fs[0],v=c.sourceProvisionFlow;if(v){assert.equal(v.prepared,v.drawn+v.spoiled+(f.sourceHouseholdLot?.qty||0));if(f.sourceHouseholdLot)assert.equal(f.stock[f.sourceHouseholdLot.item],f.sourceHouseholdLot.qty);}assert.equal(census(s).money,total);}
function ordinaryActor(s,p){s.playerId=p.id;detail(p);p.residence??={kind:'unrecorded'};}
function sequence(s){const commands=[],run=cmd=>{for(let i=0;i<40;i++){commands.push(cmd);const r=act(s,cmd);if(!r?.forcedRest&&!r?.travelOnly)return;}throw Error('Blocked '+cmd);};return {commands,run};}
function travel(run,p,ward){for(let i=0;i<12&&p.locationWard!==ward;i++)run('walk '+ward);assert.equal(p.locationWard,ward);}
function remainThrough(run,s,target){for(let i=0;i<10&&s.week<target;i++){run('sleep 8h');if(s.week>=target)break;run('idle 8h');if(s.week>=target)break;run('idle 8h');}assert.equal(s.week,target);}
test('real local sole dairy household gets a prepared serving from actual newly funded source production, not another processor or raw cattle',()=>{
 const s=startCampaign(1853),{c,f,p}=chain(s);assert.equal(p.id,84);assert.equal(p.name,'Lester Mccauley');assert.equal(p.homeWard,6);assert.equal(p.locationWard,6);assert.equal(f.shares[p.id],100);assert.equal(sourceProvisionDefinition(c).product,'milk');
 const beforeRaw=f.stock[c.raw]||0;advanceWorld(s,1);
 const rows=s.industry.journal.filter(r=>r.week===s.week&&r.chain===c.id),output=rows.find(r=>r.kind==='farm output'&&r.from===f.name),retained=rows.find(r=>r.kind==='source household output'&&r.from===f.name),sent=rows.filter(r=>r.kind==='transport departure'&&r.from===f.name).reduce((n,r)=>n+r.qty,0);
 assert.ok(output.qty>0);assert.equal(retained.qty,1);assert.equal(retained.rawLots,1);assert.ok(retained.paidWorkers.length>0);assert.ok(retained.paidWorkers.every(id=>f.weekly.includes(id)&&s.people[id].lastLawfulPay?.week===s.week&&s.people[id].lastLawfulPay.amount>0));
 assert.equal(f.stock[c.raw],beforeRaw+output.qty-sent-1);assert.equal(f.stock.milk,0);assert.deepEqual(c.sourceProvisionFlow,{prepared:1,drawn:1,spoiled:0});
 assert.equal(p.wardProvision.source,'own provision');assert.equal(p.wardProvision.facility,f.id);assert.equal(p.wardProvision.item,'milk');assert.equal(p.wardProvision.paid,0);assert.ok(!s.wards[6].production.last.customers.some(r=>r.person===p.id));assert.equal(f.statement.received['household staple core']??0,0);
 const livestock=chain(s,'livestock');assert.equal(sourceProvisionDefinition(livestock.c),null);assert.equal(livestock.f.sourceHouseholdLot,undefined);mass(s,c);mass(s,livestock.c);
});
test('ordinary offsite dairy proprietor receives no remote source provision; actual visit, retained inventory, travel home and consumption work with real shared time',()=>{
 const s=startCampaign(1851),{c,f,p}=chain(s);assert.equal(p.name,'Juan Griffin');assert.equal(p.homeWard,3);assert.equal(p.locationWard,3);ordinaryActor(s,p);
 const d=mkdtempSync(tmpdir()+'/source-provision-');try{
  const initial=d+'/s';save(s,initial);const {run,commands}=sequence(s);
  run('next');assert.equal(p.locationWard,3);assert.equal(c.sourceProvisionFlow,undefined);assert.equal(f.sourceHouseholdLot,undefined);
  const remote=structuredClone(s);assert.throws(()=>act(s,'takeprovision '+f.id+' milk'),/Need sole title/);assert.deepEqual(s,remote);
  const preRequest=structuredClone(s);assert.throws(()=>act(s,'retainprovision '+f.id),/Need a local sole source/);assert.deepEqual(s,preRequest);
  travel(run,p,6);const started=s.clock.units,availableCash=p.cash;assert.equal(sourceRetentionOffers(s,p)[0].facility,f.id);
  run('retainprovision '+f.id);assert.equal(s.clock.units,started+2);assert.equal(p.cash,availableCash);assert.equal(p.sourceProvisionRequest.status,'pending');assert.equal(p.sourceProvisionRequest.dueWeek,3);
  const pending=structuredClone(s);assert.throws(()=>act(s,'retainprovision '+f.id),/Need a local sole source/);assert.deepEqual(s,pending);
  remainThrough(run,s,3);assert.equal(p.locationWard,6);assert.equal(p.homeWard,3);
  assert.deepEqual(c.sourceProvisionFlow,{prepared:1,drawn:0,spoiled:0});assert.equal(f.sourceHouseholdLot.item,'milk');assert.equal(f.sourceHouseholdLot.intent,'explicit requested portion');assert.equal(p.sourceProvisionRequest.status,'allocated');assert.equal(f.stock.milk,1);
  const cash=p.cash,fc=f.cash,unit=s.clock.units,held=p.foodStock||0;
  run('takeprovision '+f.id+' milk');assert.equal(s.clock.units,unit+2);assert.equal(p.cash,cash);assert.equal(f.cash,fc);assert.equal(f.stock.milk,0);assert.equal(p.foodStock,held+1);assert.equal(c.sourceProvisionFlow.drawn,1);assert.equal(p.sourceProvisionRequest.status,'collected');
  travel(run,p,3);assert.equal(p.foodStock,held+1);run('eat');assert.equal(p.foodStock,held);assert.equal(p.hungry,false);mass(s,c);
  const cli=spawnSync(process.execPath,['play.mjs',initial],{input:commands.join('\n')+'\nquit\n',encoding:'utf8',maxBuffer:32e6});
  assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.deepEqual(load(initial),s);
 }finally{rmSync(d,{recursive:true,force:true});}
});
test('uncollected actual household-ready perishable source lot expires once at next settlement, no remote replacement',()=>{
 const s=startCampaign(1853),{c,f,p}=chain(s);ordinaryActor(s,p);const {run}=sequence(s);run('retainprovision '+f.id);run('next');
 assert.equal(f.sourceHouseholdLot.item,'milk');assert.equal(f.sourceHouseholdLot.expiresWeek,3);assert.equal(f.stock.milk,1);assert.equal(c.sourceProvisionFlow.prepared,1);assert.equal(c.sourceProvisionFlow.drawn,0);mass(s,c);
 travel(run,p,3);assert.equal(p.locationWard,3);remainThrough(run,s,3);assert.equal(f.stock.milk,0);assert.equal(f.sourceHouseholdLot,undefined);assert.deepEqual(c.sourceProvisionFlow,{prepared:1,drawn:0,spoiled:1});assert.equal(p.sourceProvisionRequest.status,'expired');
 assert.equal(s.industry.journal.filter(r=>r.kind==='source household spoilage'&&r.facility===f.id).length,1);mass(s,c);
 const d=mkdtempSync(tmpdir()+'/source-expiry-');try{save(s,d+'/s');const q=load(d+'/s');assert.deepEqual(q,s);advanceWorld(q,1);advanceWorld(s,1);assert.deepEqual(q,s);mass(s,c);}finally{rmSync(d,{recursive:true,force:true});}
});
function orchard(){
 const d=JSON.parse(readFileSync(new URL('./industry-pottery-example.json',import.meta.url),'utf8'));d.id='orchard';d.raw='orchard harvest lots';d.goods=['apples','pears'];d.main='apples';d.localRetail=true;delete d.householdDemand;d.sourceProvision={kind:'household-ready food',product:'apples',rawLots:1};d.nodes[0].ward=4;d.nodes[0].name='Apple Orchard';d.nodes[0].role='orchard worker';d.nodes[2].name='Fruit Packing Works';return d;
}
test('a second representative source food is definition-only and retains one conserved owner serving through the same node template',()=>{
 const d=orchard(),s=startCampaign(1853,{extraIndustries:[d]}),{c,f,p}=chain(s,'orchard');assert.deepEqual(c.sourceProvision,d.sourceProvision);assert.equal(p.id,101);assert.equal(p.homeWard,4);assert.equal(p.locationWard,4);advanceWorld(s,1);
 assert.equal(p.wardProvision.source,'own provision');assert.equal(p.wardProvision.item,'apples');assert.equal(p.wardProvision.facility,f.id);assert.deepEqual(c.sourceProvisionFlow,{prepared:1,drawn:1,spoiled:0});mass(s,c);
 for(const change of [{...d,sourceProvision:{...d.sourceProvision,product:'untracked'}},{...d,sourceProvision:{...d.sourceProvision,rawLots:2}},{...d,localRetail:false},{...d,sourceProvision:{...d.sourceProvision,kind:'raw livestock'}}])assert.throws(()=>compileIndustryCatalog([change]),/Invalid source household provision output/);
});

test('satisfied detailed local proprietor does not automatically reserve unnecessary food; requested source lot lapses if owner absent at the paid settlement',()=>{
 const a=startCampaign(1853),{c,f,p}=chain(a);ordinaryActor(a,p);const {run}=sequence(a);assert.ok(!p.hungry);run('next');
 assert.equal(p.locationWard,p.homeWard);assert.equal(c.sourceProvisionFlow,undefined);assert.equal(f.sourceHouseholdLot,undefined);mass(a,c);
 const b=startCampaign(1851),r=chain(b);ordinaryActor(b,r.p);const q=sequence(b);travel(q.run,r.p,6);q.run('retainprovision '+r.f.id);
 assert.equal(r.p.sourceProvisionRequest.status,'pending');travel(q.run,r.p,3);remainThrough(q.run,b,2);assert.equal(r.p.locationWard,3);assert.equal(r.p.sourceProvisionRequest.status,'lapsed');
 assert.equal(r.c.sourceProvisionFlow,undefined);assert.equal(r.f.sourceHouseholdLot,undefined);mass(b,r.c);
});
test('detailed local proprietor with an actual meal need and feasible timed local opportunity can retain and autonomously draw without a proactive request',()=>{
 const s=startCampaign(1853),{c,f,p}=chain(s);ordinaryActor(s,p);const {run}=sequence(s);
 // Controlled appetite in an actual resident at home during the next
 // production boundary; no money, title, job, input or finished stock added.
 p.hungry=true;p.foodStock=0;
 // Keep the actor physically at their own farm with ordinary sleep periods
 // (not a free simulated relocation or a synthetic completed collection).
 remainThrough(run,s,2);
 assert.equal(p.locationWard,6);assert.equal(f.sourceHouseholdLot.intent,'local hunger');assert.equal(c.sourceProvisionFlow.prepared,1);assert.equal(p.sourceProvisionRequest,undefined);
 // Ordinary NPC disposition now has a genuine 2-unit local option.
 s.playerId=0;run('idle 8h');assert.equal(c.sourceProvisionFlow.drawn,1);assert.equal(p.foodStock,0);assert.equal(p.hungry,false);mass(s,c);
});

test('same actual source proprietor can explicitly reserve next funded provision as player or NPC through one timed eligibility rule',()=>{
 const a=startCampaign(1853),{f,p}=chain(a);ordinaryActor(a,p);
 const b=structuredClone(a);b.playerId=0;const q=b.people[p.id],cmd='retainprovision '+f.id;
 const before=a.clock.units,pc=p.cash,qc=q.cash;
 const r=act(a,cmd),t=actSourceRetention(b,q,cmd);
 assert.deepEqual(t,r);assert.deepEqual(q.sourceProvisionRequest,p.sourceProvisionRequest);
 assert.equal(a.clock.units,before+2);assert.equal(b.clock.units,before+2);
 assert.equal(p.cash,pc);assert.equal(q.cash,qc);
 assert.equal(p.locationWard,q.locationWard);assert.deepEqual(q.schedule.last,p.schedule.last);
 const snapshot=structuredClone(b);assert.throws(()=>actSourceRetention(b,q,cmd),/Need a local sole source/);assert.deepEqual(b,snapshot);
});
