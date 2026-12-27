import test from 'node:test';
import assert from 'node:assert/strict';
import {act,census} from '../../reboot/game.mjs';
import {startPrototype} from '../../reboot/prototype-profile.mjs';
import {calendar} from '../../reboot/clock.mjs';
import {projectPlayer} from '../player-slice/player_projection.mjs';
import {street,streetOrder} from './ledger.mjs';
import {step} from './bridge.mjs';

const opening=startPrototype(1851);
const hud=s=>projectPlayer(s,calendar);
const journal=s=>street(s,hud(s)).streetBook;
const commit=(s,cmd)=>streetOrder(s,hud(s),cmd,step);
const market=structuredClone(opening);
for(const cmd of ['go market','sleep 8h','inspectcounter 12'])act(market,cmd);

test('Local signs permit only contextual, knowledge-safe choices and stale cards fail without advancing',()=>{
 const s=structuredClone(market);
 assert.deepEqual(journal(opening).actions,[]);
 const copy=structuredClone(s);
 const v=journal(s);
 assert.deepEqual(s,copy);
 const card=v.actions.find(x=>x.order==='shoplifting 12');
 assert.equal(card.title,'Cobb Bakery · bakery in Market Ward');
 assert.equal(card.minutes,45);
 assert(!v.actions.some(x=>x.person!=null));
 assert.doesNotMatch(JSON.stringify(v),/Flora|grain|North|Nell|draw|heat|chance|cash|owner|stock/i);
 const shop=s.firms[12];
 shop.cash=0;
 shop.stock.grain=0;
 assert.deepEqual(journal(s),v,'no private balance or goods oracle');
 const previous=hud(s);
 act(s,'walk 2');
 const before=structuredClone(s);
 for(const line of ['shoplifting 12','damage 0','shoplifting 12 4','mugging 21','shoplifting 12\\nstep']){
  assert.throws(()=>streetOrder(s,previous,line,step),/no longer/);
 }
 assert.deepEqual(s,before);
});

test('The scene transfers the actual lost grain, keeps one title and matches terminal state',()=>{
 const s=structuredClone(market),ref=structuredClone(s),total=census(s).money;
 const shop=s.firms[12],n=shop.stock.grain,p=s.people[s.playerId];
 const text=commit(s,'shoplifting 12');
 act(ref,'shoplifting 12');
 assert.deepEqual(s,ref);
 assert.equal(census(s).money,total);
 assert.equal(s.clock.units,40);
 assert.equal(shop.stock.grain,n-1);
 assert.equal(p.stock.grain,1);
 assert.equal(shop.incidentImpacts.at(-1).id,s.stolenLots.at(-1).id);
 assert.equal(shop.incidentImpacts.at(-1).subject,shop.owner);
 assert.equal(shop.incidentImpacts.at(-1).stockLoss.quantity,1);
 assert.match(text,/Cobb Bakery.*1 sack of grain/);
 assert.match(journal(s).records[0].text,/1 sack of grain from Cobb Bakery/);
 assert.doesNotMatch(JSON.stringify(journal(s)),/draw|chance|stockLoss|impact-|Flora North|blackmail/i);
});

test('Only a present identified contact is selectable and the incident belongs to its participants',()=>{
 const s=structuredClone(market),p=s.people[s.playerId],q=s.people[21];
 assert.throws(()=>commit(s,'mugging 21'),/no longer/);
 commit(s,'meet 21');
 assert(!journal(s).actions.some(a=>a.person===21));
 commit(s,'step');
 const card=journal(s).actions.find(x=>x.order==='mugging 21');
 assert.equal(card.title,'Nell Morgan');
 const stale=structuredClone(s);
 act(stale,'walk 2');
 assert.throws(()=>commit(stale,card.order),/no longer/);
 const ref=structuredClone(s),cash=p.cash,balance=q.cash,trust=p.trust[q.id];
 assert.match(commit(s,card.order),/Nell Morgan.*16d/);
 act(ref,card.order);
 assert.deepEqual(s,ref);
 assert.equal(p.cash-cash,16);
 assert(q.cash<=balance-16);
 assert(p.trust[q.id]<trust);
 assert.equal(s.clock.units,45);
 const record=s.publicIncidents.at(-1);
 assert.equal(record.impact,q.incidentImpacts.at(-1).id);
 assert.equal(record.status,'unresolved');
 const j=journal(s);
 assert.match(j.records[0].text,/Nell Morgan.*unresolved/);
 assert.doesNotMatch(JSON.stringify(j),/witnesses|impact-|draw|cashAfter/);
 s.playerId=26;
 assert(!journal(s).records.some(x=>x.text.includes('Nell Morgan')));
});

test('A legacy trust bit discloses neither a name nor an encounter by itself',()=>{
 const s=structuredClone(market),p=s.people[s.playerId],q=s.people[21];
 p.trust[q.id]=1;
 const frame=street(s,hud(s));
 assert.equal(frame.people.find(x=>x.id===q.id).name,'Familiar face');
 assert(!frame.streetBook.actions.some(x=>x.person===q.id));
 assert(!JSON.stringify(frame).includes(q.name));
});
