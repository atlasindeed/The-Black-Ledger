import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,actImpact,census} from './game.mjs';
import {replay} from './replay-timing.mjs';import {impactView} from './incident-impacts.mjs';
import {encounter} from './encounters.mjs';import {clockUnits,calendar} from './clock.mjs';
import {available,visiblePeople} from './social.mjs';import {save,load} from './save.mjs';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
const replayAll=(s,commands)=>commands.forEach(c=>replay(s,c));
test('existing ordinary fresh card replay records named actual personal and stock losses, never duplicated or shown to unrelated actor',()=>{
 const s=start(),money=census(s).money;replayAll(s,['pickpocket 1','theft 0']);const q=s.people[1],p=s.people[0],f=s.firms[0];
 const a=q.incidentImpacts[0],b=f.incidentImpacts[0];assert.equal(a.cashLoss,12);assert.equal(a.subjectName,q.name);assert.equal(b.stockLoss.item,'bootleg liquor');assert.equal(b.stockLoss.quantity,1);assert.ok(Number.isSafeInteger(b.stockLoss.remaining));assert.equal(b.subject,q.id);assert.equal(b.cashLoss,0);
 assert.match(impactView(s,q),new RegExp(a.id));assert.doesNotMatch(impactView(s,p),new RegExp(a.id));assert.doesNotMatch(impactView(s,s.people[15]),new RegExp(b.id));
 assert.equal(census(s).money,money);const copy=structuredClone(s);assert.throws(()=>actImpact(s,p,'impactreport '+b.id),/No accessible/);assert.deepEqual(s,copy);
});
test('real prior contract settlements record actual booked loss; initial future claim does not invent loss',()=>{
 const s=start(),money=census(s).money;replayAll(s,['work 0','work 0','join 1','protect 10','wait 6']);
 const b=s.firms[10],actual=s.events.filter(r=>r[2]?.kind==='collection'&&r[2]?.firm===10).reduce((n,r)=>n+r[2].fee,0);
 const impacts=b.incidentImpacts.filter(c=>c.kind==='contract payment');assert.equal(actual,36);assert.equal(impacts.reduce((n,c)=>n+c.cashLoss,0),actual);assert.ok(impacts.every(c=>c.subjectName));assert.equal(census(s).money,money);
});
test('optional autonomous affected owner independently defers with actual reserved time, no invented recovery; default no added decision',()=>{
 const s=start(),prior=start(),money=census(s).money;s.incidentResponsePolicy=true;
 replay(s,'extort 10');replay(prior,'extort 10');
 const i=s.firms[10].incidentImpacts.find(c=>c.kind==='extort'),q=s.people[i.subject],old=prior.firms[10].incidentImpacts.find(c=>c.kind==='extort');
 assert.equal(i.cashLoss,36);assert.equal(q.name,'Mary Lane');assert.equal(i.responses.length,1);assert.equal(i.responses[0].kind,'defer');assert.equal(i.responses[0].status,'no further response chosen');assert.ok(i.responses[0].unit>=2);assert.equal(old.responses.length,0);assert.equal(census(s).money,money);assert.equal(s.playerId,0);
});
test('controlled existing NPC event establishes actual player loss, then ordinary player reports only at real staffed desk, atomic rejected requests and exact save',()=>{
 const s=start(),p=s.people[0],money=census(s).money;
 // Existing encounter API used as a controlled setup, not an autonomous timed offense replay.
 encounter(s,s.people[1],'pickpocket',0);assert.equal(p.cash,0);
 const i=p.incidentImpacts[0];assert.equal(i.cashLoss,6);const before=structuredClone(s);
 assert.throws(()=>act(s,'impactreport '+i.id),/No actual available/);assert.deepEqual(s,before);
 act(s,'sleep 8h');act(s,'go reading-room');const n=clockUnits(s),cash=s.court.cash;
 const r=act(s,'impactreport '+i.id);assert.equal(r.clerkName,'Forest Dye');assert.equal(clockUnits(s),n+4);assert.equal(r.status,'received; no automatic prosecution or recovery');assert.equal(s.court.cash,cash);assert.equal(p.cash,0);
 assert.equal(census(s).money,money);const after=structuredClone(s);assert.throws(()=>act(s,'impactreport '+i.id));assert.deepEqual(s,after);assert.doesNotMatch(impactView(s,s.people[1]),new RegExp(i.id));
 const d=mkdtempSync(tmpdir()+'/impact-');try{save(s,d+'/s.json');assert.deepEqual(load(d+'/s.json'),s)}finally{rmSync(d,{recursive:true,force:true})}
});
test('actual marriage and existing voluntary aid consent after a controlled settled loss; no forced donor transfer',()=>{
 const s=start(),p=s.people[0],q=s.people[1],money=census(s).money;
 function find(pred){for(let i=0;i<300;i++){if(pred())return;const d=calendar(s);if(d.dayUnit<24||d.dayUnit>=88||p.schedule.awake>=5)act(s,'sleep 4h');else if(i%2===0)act(s,'idle 1h');else act(s,'go '+['market','garden','reading-room'][Math.floor(i/2)%3]);}throw Error('No meeting');}
 find(()=>visiblePeople(s,p).some(x=>x.id===q.id));act(s,'meet 1');find(()=>available(s,q));act(s,'visit 1');find(()=>available(s,q));act(s,'marry 1');find(()=>available(s,q));
 encounter(s,s.people[2],'pickpocket',0);const i=p.incidentImpacts[0];assert.equal(i.cashLoss,6);
 const payer=q.cash,recipient=p.cash,n=clockUnits(s),r=act(s,'impactaid '+i.id+' '+q.id);
 assert.equal(clockUnits(s),n+4);assert.ok(['given','declined'].includes(r.status));assert.equal(q.cash,payer-r.paid);assert.equal(p.cash,recipient+r.paid);assert.equal(r.paid,r.status==='given'?4:0);assert.equal(i.responses[0].status,r.status);assert.equal(census(s).money,money);
});
test('independent affected adult voluntarily travels to staffed desk and reports each settled impact using real occupied clock, without automatic recovery',()=>{
 const s=start(),money=census(s).money;s.incidentResponsePolicy=true;
 replayAll(s,['pickpocket 1','theft 0']);
 const q=s.people[1],a=q.incidentImpacts[0],b=s.firms[0].incidentImpacts[0];
 assert.equal(a.responses[0].kind,'public loss report');assert.equal(a.responses[0].clerkName,'Forest Dye');assert.equal(a.responses[0].unit,40);
 assert.equal(b.responses[0].kind,'public loss report');assert.equal(b.responses[0].clerkName,'Forest Dye');assert.equal(b.responses[0].unit,712);
 assert.equal(a.responses[0].status,'received; no automatic prosecution or recovery');assert.equal(census(s).money,money);assert.equal(s.playerId,0);
});
test('unattended city produces existing enterprise account losses with actual named holders even without any player offence',()=>{
 const s=start(),money=census(s).money;for(let i=0;i<4;i++)act(s,'next');
 const a=s.firms[10].incidentImpacts,b=s.firms[11].incidentImpacts;
 assert.ok(a.some(i=>i.kind==='enterprise account loss'&&i.subjectName&&i.cashLoss>0));assert.ok(b.some(i=>i.kind==='enterprise account loss'&&i.subjectName&&i.cashLoss>0));
 assert.ok(a.every(i=>i.firm===10));assert.ok(a.every(i=>i.responses.length===0));assert.equal(census(s).money,money);
});

test('normal terminal responds to own actual settled loss and reloaded state equals direct response',()=>{
 const s=start(),p=s.people[0];encounter(s,s.people[1],'pickpocket',0);
 act(s,'sleep 8h');act(s,'go reading-room');
 const d=mkdtempSync(tmpdir()+'/impact-cli-');try{
  const file=d+'/s.json',cmd='impactreport '+p.incidentImpacts[0].id;save(s,file);act(s,cmd);
  const cli=spawnSync(process.execPath,['play.mjs',file],{cwd:process.cwd(),input:'impacts\n'+cmd+'\nimpacts\nquit\n',encoding:'utf8',maxBuffer:15*1024*1024});
  assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.match(cli.stdout,/public loss report · received; no automatic prosecution or recovery/);assert.deepEqual(load(file),s);
 }finally{rmSync(d,{recursive:true,force:true})}
});
