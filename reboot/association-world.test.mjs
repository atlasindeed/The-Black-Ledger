import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {start,act,actAssociation,census} from './game.mjs';
import {clockUnits} from './clock.mjs';
import {enableAssociationWorld,prepareIncident,prepareAssociation,associationView} from './association-world.mjs';
import {save,load} from './save.mjs';
import {spawnSync} from 'node:child_process';

function appointment(){
 const s=enableAssociationWorld(start());
 for(let i=0;i<140;i++){
  const p=s.people.find(p=>p.job!=null&&!s.firms[p.job].illicit&&(()=>{try{prepareIncident(s,p,'incidentchoice '+p.job+' attempt');return true;}catch{return false;}})());
  if(p)return {s,id:p.id,site:p.job};
  act(s,'idle 4h');
 }
 throw Error('No actual established workplace appointment');
}
test('same established actor can accept or decline an abstract property incident, whether NPC or player; real stock and time',()=>{
 const {s,id,site}=appointment(),a=structuredClone(s),b=structuredClone(s),c=structuredClone(s);
 const before=clockUnits(s),money=census(s).money;
 const original=a.playerId;
 const ra=actAssociation(a,a.people[id],'incidentchoice '+site+' attempt');
 b.playerId=id;
 const rb=act(b,'incidentchoice '+site+' attempt');
 assert.deepEqual(ra,rb);assert.equal(a.playerId,original);
 assert.equal(clockUnits(a),before+16);assert.equal(clockUnits(b),before+16);
 assert.equal(ra.outcome,'property loss');
 const stock=s.firms[site].stock,item=ra.item;
 assert.equal(a.firms[site].stock[item],stock[item]-1);
 assert.equal(a.people[id].stock[item],(s.people[id].stock?.[item]||0)+1);
 assert.equal(census(a).money,money);assert.equal(census(b).money,money);
 assert.equal(actAssociation(c,c.people[id],'incidentchoice '+site+' decline').outcome,'declined');
 assert.equal(clockUnits(c),before+4);
 assert.deepEqual(c.firms[site].stock,stock);
 assert.throws(()=>prepareIncident(c,c.people[id],'incidentchoice '+site+' attempt'),/Already made/);
});
test('unfamiliar or remote venue cannot be selected; rejected command costs no time, creates no choice',()=>{
 const {s,id,site}=appointment(),p=s.people[id],before=structuredClone(s);
 assert.throws(()=>actAssociation(s,p,'incidentchoice '+(site+1)+' attempt'),/established/);
 assert.deepEqual(s,before);
 p.locationWard=(p.locationWard+1)%8;
 assert.throws(()=>actAssociation(s,p,'incidentchoice '+site+' attempt'),/Visit/);
 assert.equal(clockUnits(s),clockUnits(before));
 assert.equal(p.incidentChoices,undefined);
});
test('autonomous named residents independently attempt or decline under their regular schedules; reproducible save/reload',()=>{
 const a=enableAssociationWorld(start()),b=enableAssociationWorld(start()),money=census(a).money;
 for(let i=0;i<4;i++)act(a,'next');
 for(let i=0;i<2;i++)act(b,'next');
 const folder=mkdtempSync(tmpdir()+'/assoc-');try{
 save(b,folder+'/save');const c=load(folder+'/save');
 for(let i=0;i<2;i++)act(c,'next');
 assert.deepEqual(a,c);
 }finally{rmSync(folder,{recursive:true,force:true});}
 const actors=a.people.filter(p=>p.incidentChoices?.length);
 assert.ok(actors.length>1&&actors.every(p=>p.id!==a.playerId));
 const outcomes=actors.flatMap(p=>p.incidentChoices);
 assert.ok(outcomes.some(o=>o.outcome==='property loss'));
 assert.ok(outcomes.some(o=>o.outcome==='declined'));
 assert.ok(outcomes.some(o=>o.outcome==='failed draw'));
 assert.equal(census(a).money,money);
 assert.ok(a.events.some(e=>e[2].kind==='theft'&&e[2].success&&e[2].actors[0]!==a.playerId));
 assert.ok(a.people.some(p=>p.associationHistory?.some(x=>x.response==='decline')));
 assert.ok(!associationView(a,a.people[a.playerId]).includes('property loss'));
});
test('actual affiliated workplace review permits a funded voluntary response or withdrawal with employment consequence',()=>{
 const s=enableAssociationWorld(start());let p;
 for(let i=0;i<140&&!p;i++){
  p=s.people.find(q=>q.house&&q.job!=null&&(()=>{try{prepareAssociation(s,q,'readassociation '+q.job);return true;}catch{return false;}})());
  if(!p)act(s,'idle 4h');
 }
 assert.ok(p);
 const id=p.id,site=p.job,money=census(s).money,n=clockUnits(s);
 actAssociation(s,p,'readassociation '+site);
 assert.equal(p.associationNotice.observedUnit,n+2);
 const a=structuredClone(s),b=structuredClone(s),g=a.orgs[p.house],cash=a.people[id].cash,treasury=g.cash;
 actAssociation(a,a.people[id],'associationreply '+site+' renew');
 assert.equal(a.people[id].cash,cash-2);assert.equal(g.cash,treasury+2);
 assert.equal(a.people[id].associationHistory.at(-1).amount,2);
 actAssociation(b,b.people[id],'associationreply '+site+' withdraw');
 assert.equal(b.people[id].house,0);assert.equal(b.people[id].job,null);
 assert.equal(b.people[id].associationHistory.at(-1).beforeJob,site);
 assert.equal(census(a).money,money);assert.equal(census(b).money,money);
});
test('terminal replay of already established actor matches direct action and persists acquired outcome',()=>{
 const {s,id,site}=appointment();s.playerId=id;
 const folder=mkdtempSync(tmpdir()+'/assoc-terminal-');try{
  save(s,folder+'/save');const expected=load(folder+'/save');
  const response=act(expected,'incidentchoice '+site+' attempt');assert.equal(response.outcome,'property loss');
  const cli=spawnSync(process.execPath,['play.mjs',folder+'/save'],{input:'incidentchoice '+site+' attempt\nassociations\nquit\n',encoding:'utf8',maxBuffer:8*1024*1024});
  assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.match(cli.stdout,/property loss/);
  assert.deepEqual(load(folder+'/save'),expected);
 }finally{rmSync(folder,{recursive:true,force:true});}
});
