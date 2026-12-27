import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {buildAuthoredWorld} from './author-world.mjs';
import {advanceWorld,census} from './game.mjs';
import {save,load} from './save.mjs';
import {openingFamilyComponents} from './opening-family-roles.mjs';
import {employmentConflicts} from './employment.mjs';
import {compileIndustryCatalog} from './industry-definitions.mjs';
const definition=JSON.parse(readFileSync(new URL('./industry-paper-family-example.json',import.meta.url),'utf8'));
function pathInRecordedGraph(s,from,to){
 const edges=new Map(s.people.map(p=>[p.id,new Set()]));
 const link=(a,b)=>{if(edges.has(a)&&edges.has(b)){edges.get(a).add(b);edges.get(b).add(a);}};
 for(const p of s.people){for(const n of [...(p.parents??[]),...(p.biologicalParents??[])])link(p.id,n);if(s.people[p.partner]?.partner===p.id)link(p.id,p.partner);}
 const queue=[[from]],seen=new Set([from]);while(queue.length){const path=queue.shift(),end=path.at(-1);if(end===to)return path;for(const n of edges.get(end)??[])if(!seen.has(n)){seen.add(n);queue.push([...path,n]);}}
 return null;
}
for(const seed of [1851,1853])test('definition-only four-stage chain resolves actual distinct families, unique work and funded ordinary production, seed '+seed,()=>{
 const {s,audit}=buildAuthoredWorld(seed,[definition]),copy=buildAuthoredWorld(seed,[definition]),openingAudit=structuredClone(audit);assert.deepEqual(s,copy.s);assert.deepEqual(audit,copy.audit);
 const c=s.industry.chains.find(x=>x.id===definition.id),assignment=c.openingFamilyAssignment,{ownerGroups,workforce}=assignment,components=openingFamilyComponents(s),money=census(s).money;
 assert.equal(ownerGroups.length,2);assert.equal(new Set([...ownerGroups.map(g=>g.family),workforce.family]).size,3);
 // Recorded opening families are distinct real kin components, not a city-size cluster.
 assert.ok(Math.max(...[...components.members.values()].map(m=>m.length))<20);
 for(const group of ownerGroups){assert.equal(group.owners.length,2);assert.equal(group.members.length,8);
  for(const {node,person} of group.owners){assert.ok(group.members.includes(person));assert.equal(components.byActor.get(person),group.family);
   const f=c.facilities.map(id=>s.industry.facilities[id]).find(x=>x.nodeId===node);assert.equal(f.owner,person);assert.deepEqual(f.shares,{[person]:100});
  }
  assert.ok(pathInRecordedGraph(s,group.owners[0].person,group.owners[1].person));
 }
 assert.equal(workforce.requested,4);assert.equal(workforce.members.length,8);assert.equal(workforce.nodes.reduce((n,x)=>n+x.preferred.length,0),4);
 const crew=new Set(),chosenOwners=new Set(ownerGroups.flatMap(g=>g.owners.map(x=>x.person)));
 for(const row of workforce.nodes){const f=s.industry.facilities[row.facility];assert.equal(row.unmetPreferred,0);assert.equal(row.unfilled,0);assert.equal(row.preferred.length,row.preferredSlots);
  for(const id of row.preferred){assert.equal(components.byActor.get(id),workforce.family);assert.ok(pathInRecordedGraph(s,workforce.members[0],id));}
  for(const id of row.independent)assert.ok(![...ownerGroups.map(g=>g.family),workforce.family].includes(components.byActor.get(id)));
  for(const id of [...row.preferred,...row.independent]){assert.ok(!crew.has(id)&&!chosenOwners.has(id));crew.add(id);assert.equal(s.people[id].industryJob,f.id);}
  assert.deepEqual([...row.preferred,...row.independent],f.workers);assert.equal(f.capacityWorkers,f.workers.length);
  assert.ok(audit.facilities.find(x=>x.id===f.id).visualId);assert.equal(f.statement.received['industrial capital'],240);assert.ok(f.cash>=0);
 }
 assert.equal(crew.size,10);assert.deepEqual(employmentConflicts(s),[]);assert.deepEqual(audit.openingFamilyAssignments,[{chain:c.id,...assignment}]);
 const opening={created:c.created,converted:c.converted,wages:c.wages,consumed:c.consumed['writing paper']??0},historical=structuredClone(assignment);
 const dir=mkdtempSync(tmpdir()+'/family-authoring-');
 try{
  save(s,dir+'/opening');const loaded=load(dir+'/opening');assert.deepEqual(loaded,s);
  advanceWorld(s,5);advanceWorld(loaded,5);assert.deepEqual(loaded,s);assert.deepEqual(c.openingFamilyAssignment,historical);
  assert.ok(c.created>opening.created&&c.converted>opening.converted&&c.wages>opening.wages&&c.consumed['writing paper']>opening.consumed);
  assert.ok(s.industry.journal.some(x=>x.chain===c.id&&x.kind==='household goods purchase'&&x.actors.length===1&&x.qty>0&&x.amount>0));
  assert.ok(s.industry.journal.some(x=>x.chain===c.id&&x.kind==='exchange sale'&&x.amount>0&&x.qty>0));
  for(const row of workforce.nodes){assert.ok(row.preferred.some(id=>s.people[id].namedWageEvidence?.some(e=>e.sources.some(x=>x.channel==='industrial'&&x.employer===row.facility&&x.paid>0))));}
  assert.equal(census(s).money,money);assert.deepEqual(employmentConflicts(s),[]);save(s,dir+'/five');assert.deepEqual(load(dir+'/five'),s);
  advanceWorld(s,8);advanceWorld(loaded,8);assert.deepEqual(loaded,s);assert.deepEqual(c.openingFamilyAssignment,historical);assert.equal(census(s).money,money);assert.deepEqual(employmentConflicts(s),[]);
  assert.ok(c.created>opening.created&&c.converted>opening.converted&&c.wages>opening.wages&&c.consumed['writing paper']>opening.consumed);
  save(s,dir+'/thirteen');assert.deepEqual(load(dir+'/thirteen'),s);
  if(seed===1851){
   const authored=spawnSync(process.execPath,['author-world.mjs','industry-paper-family-example.json',dir+'/cli','1851'],{encoding:'utf8',maxBuffer:5e6});assert.equal(authored.status,0,authored.stderr);
   assert.deepEqual(JSON.parse(authored.stdout),openingAudit);const cli=load(dir+'/cli');assert.deepEqual(cli,copy.s);
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('oversubscribed family preference reports unmet slots and uses independent eligible workers without stealing appointments',()=>{
 const d=structuredClone(definition);d.openingFamilies.workforceSlots={source:2,transport:2,warehouse:2,processor:3};
 const {s,audit}=buildAuthoredWorld(1851,[d]),{workforce}=audit.openingFamilyAssignments[0],preferred=workforce.nodes.flatMap(n=>n.preferred),independent=workforce.nodes.flatMap(n=>n.independent);
 assert.equal(workforce.requested,9);assert.ok(preferred.length<=workforce.available&&preferred.length<9);
 assert.equal(workforce.nodes.reduce((n,x)=>n+x.unmetPreferred,0),9-preferred.length);
 assert.equal(new Set([...preferred,...independent]).size,preferred.length+independent.length);assert.deepEqual(employmentConflicts(s),[]);
});
test('family authoring validates node partition and explicit no-ID slot bounds',()=>{
 const check=change=>{const d=structuredClone(definition);change(d);assert.throws(()=>compileIndustryCatalog([d]),/opening family/i);};
 check(d=>d.openingFamilies.ownerGroups[1].nodes.push('source'));
 check(d=>d.openingFamilies.ownerGroups[1].nodes.pop());
 check(d=>{d.openingFamilies.workforceSlots.source=3;});
 check(d=>{d.nodes[0].preferredWorkers=[100];});
 check(d=>{d.openingFamilies.workforceSlots={source:2,transport:2,warehouse:2,processor:4};});
});
