import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,actPremise,census} from './game.mjs';
import {enablePremiseWorld,preparePremise,premiseView} from './premise-world.mjs';
import {clockUnits} from './clock.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
const run=(s,n)=>{for(let i=0;i<n;i++)act(s,'next');return s;};
function firstClosure(){
 const s=run(enablePremiseWorld(start()),22),b=s.firms.find(b=>b.illicit&&b.closed);
 assert.ok(b&&b.premise.history.at(-1).open===false);return {s,b};
}
function realOffer(){
 const {s,b}=firstClosure();
 for(let i=0;i<700&&!b.premise.listing;i++)act(s,'idle 1u');
 assert.ok(b.premise.listing);
 let p;
 for(let i=0;i<200&&!p;i++){
  p=s.people.find(q=>q.cash>=b.premise.listing?.price&&(()=>{try{preparePremise(s,q,'readpremise '+b.id);return true;}catch{return false;}})());
  if(!p)act(s,'idle 1u');
 }
 assert.ok(p);
 return {s,b,p};
}
test('actual named fictional venue closes after a funded court penalty; stable premise and title remain without a forced transfer',()=>{
 const {s,b}=firstClosure(),base=run(start(),22),owner=b.owner;
 assert.equal(b.id,base.firms.find(b=>b.illicit&&b.closed).id);
 assert.equal(b.closureReason,'penalty loss');assert.equal(b.premise.id,'premise:'+b.id);
 assert.equal(b.premise.state.owner,owner);assert.equal(b.premise.state.open,false);
 assert.ok(!s.people.some(p=>p.job===b.id));
 assert.ok(b.premise.history.at(-1).previous.open);
 // Legacy baseline did automatically replace title after its closure delay.
 run(base,4);assert.ok(base.events.some(e=>e[2].kind==='reopening'&&e[2].firm===b.id));
 run(s,4);assert.ok(!s.events.some(e=>e[2].kind==='reopening'&&e[2].firm===b.id&&!e[2].voluntary));
 assert.equal(census(base).money,census(s).money);
});
test('actor must observe a local posted title offer; remote and unlearned capital cannot acquire ownership',()=>{
 const {s,b,p}=realOffer(),before=structuredClone(s);
 assert.throws(()=>actPremise(s,p,'buypremise '+b.id),/acquired/);assert.deepEqual(s,before);
 p.locationWard=(p.locationWard+1)%8;
 assert.throws(()=>actPremise(s,p,'readpremise '+b.id),/Visit/);
 assert.equal(clockUnits(s),clockUnits(before));
});
test('same actual buyer as NPC and player purchases only consenting seller’s controlling share; minority remains, funds go to seller not firm',()=>{
 const {s,b,p}=realOffer(),id=p.id,site=b.id,n=clockUnits(s),money=census(s).money;
 const l=structuredClone(b.premise.listing),minor=Object.entries(b.shares).find(([k,v])=>Number(k)!==l.owner&&Number(k)!==id&&v>0);
 assert.ok(minor);
 actPremise(s,p,'readpremise '+site);assert.equal(clockUnits(s),n+2);
 const a=structuredClone(s),c=structuredClone(s),capital=b.cash,buyer=p.cash,seller=s.people[l.owner].cash;
 const r1=actPremise(a,a.people[id],'buypremise '+site);
 c.playerId=id;const r2=act(c,'buypremise '+site);
 assert.deepEqual(r1,r2);assert.equal(r1.amount,l.price);assert.equal(r1.share,l.share);
 assert.equal(a.people[id].cash,buyer-l.price);assert.equal(a.people[l.owner].cash,seller+l.price);
 assert.equal(a.firms[site].cash,capital);assert.equal(a.firms[site].owner,id);assert.equal(a.firms[site].shares[minor[0]],minor[1]);
 assert.equal(a.firms[site].shares[l.owner],undefined);assert.equal(a.firms[site].closed,b.closed);
 assert.equal(a.firms[site].org,null);assert.equal(a.people[id].house,p.house);
 assert.equal(a.firms[site].premise.id,b.premise.id);assert.equal(clockUnits(a),n+6);
 assert.equal(census(a).money,money);assert.equal(census(c).money,money);
});
test('natural autonomous listings, acquisitions and proprietor-funded reactivation survive terminal persistence; same ledger',()=>{
 // The paid-labor repair changes the autonomous cash trajectory. Allow the
 // actual funded reopening to occur within 36 weeks, without injecting funds.
 const a=run(enablePremiseWorld(start()),36),b=run(enablePremiseWorld(start()),24),money=census(a).money;
 const folder=mkdtempSync(tmpdir()+'/premise-');try{
  save(b,folder+'/save');const c=run(load(folder+'/save'),12);assert.deepEqual(a,c);
 }finally{rmSync(folder,{recursive:true,force:true});}
 const ds=a.people.flatMap(p=>(p.premiseDecisions||[]).map(d=>({...d,actor:p.id})));
 assert.ok(ds.some(d=>d.kind==='buypremise'&&d.outcome==='completed'&&a.firms[d.firm].illicit&&d.actor!==a.playerId));
 assert.ok(ds.some(d=>d.kind==='reopenpremise'&&d.outcome==='completed'&&a.firms[d.firm].illicit&&d.actor!==a.playerId&&d.amount===240));
 assert.ok(a.firms.some(f=>f.illicit&&f.premise.history.some((h,i)=>i>0&&h.open&&!h.previous.open)));
 assert.equal(money,6033006);
 assert.ok(a.events.filter(e=>e[2].kind==='reopening').every(e=>e[2].voluntary));
});
test('terminal local acquisition exact after save; rendering-ready stable premise ID survives title change',()=>{
 const {s,b,p}=realOffer(),folder=mkdtempSync(tmpdir()+'/premise-cli-');try{
  s.playerId=p.id;save(s,folder+'/save');const expected=load(folder+'/save');
  act(expected,'readpremise '+b.id);act(expected,'buypremise '+b.id);
  const cli=spawnSync(process.execPath,['play.mjs',folder+'/save'],{input:'readpremise '+b.id+'\nbuypremise '+b.id+'\npremises\nquit\n',encoding:'utf8',maxBuffer:8*1024*1024});
  assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.match(cli.stdout,/buypremise completed/);
  assert.deepEqual(load(folder+'/save'),expected);
  assert.equal(expected.firms[b.id].premise.id,b.premise.id);
 }finally{rmSync(folder,{recursive:true,force:true});}
});
