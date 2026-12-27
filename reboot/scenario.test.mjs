import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,census,advanceWorld} from './game.mjs';import {streetCourtship} from './scenario-courtship.mjs';import {socialView,socialClass,known,visiblePeople,shortProfile} from './social.mjs';import {load,save} from './save.mjs';import {calendar} from './clock.mjs';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
function seekPublic(s,predicate){
 const p=s.people[s.playerId],places=['market','garden','reading-room'];
 for(let i=0;i<300;i++){if(predicate())return;
 const t=calendar(s);if(t.dayUnit<24||t.dayUnit>=88||p.schedule.awake>=5)act(s,'sleep 4h');
 else if(i%2===0)act(s,'idle 1h');else act(s,'go '+places[Math.floor(i/2)%3]);}
 throw Error('No actual public encounter in search window');
}
test('fresh boot starts as an unknown eighteen-year-old man with six pennies; no teleporting to a stranger',()=>{const s=start(1851),p=s.people[0];assert.equal(p.age,18);assert.equal(p.gender,'man');assert.equal(p.cash,6);assert.equal(socialClass(s,p),'destitute');assert.deepEqual(p.trust,{});assert.ok(!known(p,s.people[18]));assert.doesNotMatch(socialView(s,p),/Ruth Hart/);const before=structuredClone(s);assert.throws(()=>act(s,'visit 18'),/Meet/);assert.deepEqual(s,before);act(s,'go garden');assert.doesNotMatch(socialView(s,p),/unintroduced young adult woman, well dressed/);seekPublic(s,()=>/unintroduced young adult woman, well dressed/.test(socialView(s,p)));assert.match(socialView(s,p),/unintroduced young adult woman, well dressed/);});
test('boot-to-marriage route finds mutual interest, family refusal, and real disinheritance without grants',()=>{const x=streetCourtship(1851,'remain'),s=x.s,p=s.people[0],q=s.people[p.partner];assert.equal(x.outcome,'married in Blackwater');assert.equal(x.moneyConserved,true);assert.equal(q.id,18);assert.ok(x.findings.some(r=>r.includes('intriguing')&&r.includes('seems interested')));assert.ok(s.events.some(e=>e[2].kind==='family opinion'&&!e[2].approved));assert.ok(s.events.some(e=>e[2].kind==='disinheritance'));assert.equal(p.residence.kind,'street');assert.equal(q.residence.kind,'street');assert.notEqual(socialClass(s,q),'wealthy');assert.ok(q.parents.every(id=>s.people[id].excludedChildren.includes(q.id)));assert.ok(s.events.some(e=>e[2].kind==='gift'&&e[2].amount===1));});
test('same starting world can choose a rented room or rebuild family relationships after marriage',()=>{const x=streetCourtship(1851,'rent'),p=x.s.people[0],q=x.s.people[p.partner];assert.equal(p.residence.kind,'rented');assert.equal(q.residence.kind,'rented');assert.ok(x.s.social.rooms[p.id]);assert.equal(x.moneyConserved,true);const y=streetCourtship(1851,'reconcile'),h=y.s.people[y.s.people[0].partner];assert.equal(y.moneyConserved,true);assert.ok(y.s.events.some(e=>e[2].kind==='reconciliation'));assert.equal(h.residence.kind,'family');assert.ok(h.parents.every(id=>!y.s.people[id].excludedChildren.includes(h.id)));});
test('city departure respects spouse choice, archives living emigrants and stops the playable campaign',()=>{const declined=streetCourtship(1851,'depart');assert.equal(declined.s.gameOver,undefined);assert.ok(declined.s.events.some(e=>e[2].kind==='departure declined'));const x=streetCourtship(1900,'depart'),s=x.s;assert.equal(x.outcome,'left city');assert.equal(x.moneyConserved,true);assert.equal(s.gameOver.type,'departure');const departed=s.people.filter(p=>p.departureBlock!=null);assert.equal(departed.length,2);assert.ok(departed.every(p=>!p.dead));assert.throws(()=>act(s,'sleep 1'));const ages=departed.map(p=>p.age);advanceWorld(s,52);assert.deepEqual(departed.map(p=>p.age),ages);assert.equal(census(s).money,6033006);});
test('ordinary terminal fresh launch independently replays each major ending and persists the exact world',()=>{const dir=mkdtempSync(tmpdir()+'/courtship-');try{for(const [seed,ending] of [[1851,'remain'],[1851,'rent'],[1900,'depart'],[1851,'reconcile']]){const x=streetCourtship(seed,ending),file=dir+'/'+ending+'.json';const cli=fileURLToPath(new URL('play.mjs',import.meta.url));const out=execFileSync(process.execPath,[cli,file,'--seed',String(seed)],{input:['social',...x.commands,'timeline','quit',''].join('\n'),encoding:'utf8',maxBuffer:8*1024*1024});assert.doesNotMatch(out,/Rejected:/);assert.match(out,/age 18 · 6d/);assert.deepEqual(load(file),x.s);const again=execFileSync(process.execPath,[cli,file],{input:'timeline\nquit\n',encoding:'utf8'});assert.match(again,/Life in Blackwater/);assert.deepEqual(load(file),x.s);}}finally{rmSync(dir,{recursive:true,force:true});}});

test('a known adult NPC can initiate an invitation; the player can decline without pressure',()=>{const s=start(1851);act(s,'go garden');seekPublic(s,()=>visiblePeople(s,s.people[0]).some(q=>q.id===16));act(s,'meet 16');while(s.week<4)act(s,'next');assert.ok(s.social.invitations.some(i=>i.from===16&&i.to===0&&!i.closed));act(s,'decline 16');assert.ok(s.social.invitations.find(i=>i.from===16).closed);act(s,'wait 4');assert.equal(s.social.invitations.filter(i=>i.from===16).length,1);assert.ok(!s.people[0].partner);});

test('a rented household pays subsequent rent from willing spouses without fictitious cash',()=>{const x=streetCourtship(1851,'rent'),s=x.s,p=s.people[0],q=s.people[p.partner];const money=census(s).money;act(s,'next');assert.equal(p.residence.kind,'rented');assert.ok(s.events.some(e=>e[2].kind==='lodging rent'&&e[2].cost===4));assert.equal(census(s).money,money);assert.ok(q.cash>=0);});

// Reuse the pre-existing fictional merchant regression, not a new simulation or a new route.
import { replay } from "./replay-timing.mjs";
test("meeting an NPC does not lock the player into a romance or isolate another career",()=>{const s=start(1851),p=s.people[0],money=census(s).money,path=streetCourtship(1851).commands;for(const command of path.slice(0,path.indexOf("meet 18")+1))act(s,command);assert.equal(p.cash,6);assert.ok(known(p,s.people[18]));act(s,"sleep 2");for(const command of "loan,purchase hashish 6,sell hashish 6,purchase opium 8,sell opium 8,found hashish 2,hire 14,order 14 8,price 14 19,supply 14 on,found opium 3,hire 15,order 15 5,price 15 24,supply 15 on,wait 2".split(","))replay(s,command);assert.equal(s.playerId,0);assert.ok(known(p,s.people[18]));assert.equal(p.partner,undefined);assert.ok(s.firms.some(f=>f.market==="opium"&&f.owner===p.id));assert.equal(census(s).money,money);});

test('cash gifts record payer, payee and category exactly once; refused offers move no money',()=>{
 const path=streetCourtship(1851).commands,index=path.findIndex(c=>c.startsWith('gift '));
 assert.ok(index>=0);
 const cmd=path[index],[,target,value]=cmd.split(' '),qId=Number(target),amount=Number(value);
 const opening=start(1851);
 for(const c of path.slice(0,index))act(opening,c);
 const dir=mkdtempSync(tmpdir()+'/gift-ledger-');
 try{
  for(const declined of [false,true]){
   const s=structuredClone(opening),p=s.people[s.playerId],q=s.people[qId];
   // Controlled second case: same real encounter, a recipient who dislikes the donor.
   if(declined)q.trust[p.id]=-1;
   const balances=[p.cash,q.cash],money=census(s).money,count=s.events.length;
   act(s,cmd);
   const gifts=s.events.slice(count).filter(e=>e[2].kind==='gift');
   assert.equal(gifts.length,1);
   const facts=gifts[0][2],paid=declined?0:amount;
   assert.deepEqual(facts.actors,[p.id,q.id]);
   assert.equal(facts.category,'gift');assert.equal(facts.payer,p.id);assert.equal(facts.payee,q.id);
   assert.equal(facts.offered,amount);assert.equal(facts.amount,paid);assert.equal(!!facts.declined,declined);
   assert.deepEqual([p.cash,q.cash],[balances[0]-paid,balances[1]+paid]);
   assert.equal(census(s).money,money);
   const file=dir+'/'+declined+'.json';save(s,file);assert.deepEqual(load(file),s);
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
