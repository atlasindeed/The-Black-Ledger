import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,census} from './game.mjs';
import {death,heirs,cleanPersonalEstate} from './lives.mjs';
import {verifyPossessions,ownedPossessions} from './possessions.mjs';
import {verifySavings} from './savings.mjs';
import {describe} from './story.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';

for(const seed of [1851,1853])test('actual worker purchases a physical item; heirless personal estate goes to recorded custody, seed '+seed,()=>{
 const s=startCampaign(seed),p=s.people[0],money=census(s).money;
 act(s,'work 10');
 for(let i=0;i<30&&!s.industry.facilities.find(f=>f.chain==='footwear')?.stock.footwear;i++)act(s,'next');
 act(s,'go market');act(s,'buyshoes');
 const item=ownedPossessions(p)[0],cash=p.cash,town=s.town.cash,ward=p.locationWard,others=structuredClone(s.people.slice(1));
 assert.equal(item.owner,p.id);assert.deepEqual(heirs(s,p),[]);assert.ok(cleanPersonalEstate(s,p));
 const dir=mkdtempSync(tmpdir()+'/personal-probate-');
 try{
  save(s,dir+'/pre');const copy=load(dir+'/pre');assert.deepEqual(copy,s);
  death(s,p,'controlled mortality boundary');death(copy,copy.people[0],'controlled mortality boundary');
  assert.deepEqual(s,copy);assert.deepEqual(s.people.slice(1),others);assert.equal(s.town.cash,town+cash);
  const e=s.estateRegistry.at(-1),holding=e.settlement.unclaimedPossessions[0];
  assert.equal(e.settlement.recipient,null);assert.equal(e.settlement.playerSuccessor,null);assert.equal(e.settlement.custody,'town');assert.equal(e.settlement.transferredCash,cash);
  assert.equal(holding.id,item.id);assert.equal(holding.owner,p.id);assert.equal(holding.holder,p.id);assert.equal(holding.type,'estate');assert.equal(holding.equipped,false);assert.equal(holding.ward,ward);
  assert.equal(s.people[0].cash,0);assert.ok(s.gameOver);assert.equal(s.playerId,0);
  assert.match(describe(s,s.events.find(x=>x[2].kind==='estate'&&x[2].actors[0]===p.id)),/town custody/);
  assert.equal(census(s).money,money);assert.ok(verifyPossessions(s));assert.ok(verifySavings(s));
  const settled=structuredClone(s);death(s,p,'repeated notification');death(s,s.people[0],'repeated notification');assert.deepEqual(s,settled);
  save(s,dir+'/post');assert.deepEqual(load(dir+'/post'),s);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

for(const seed of [1851,1853])test('a paid transit share returns to the existing public title holder when the actual purchaser has no kin, seed '+seed,()=>{
 const s=startCampaign(seed),p=s.people[15],money=census(s).money;s.playerId=p.id;s.dynasty=[p.id];p.residence??={kind:'unrecorded'};
 act(s,'work 12');act(s,'sleep 8h');act(s,'transitbuy 0');
 const r=s.transport.routes[0],town=s.town.cash,cash=p.cash;
 assert.equal(r.shares[p.id],25);assert.equal(r.shares.public,75);assert.deepEqual(heirs(s,p),[]);assert.ok(cleanPersonalEstate(s,p));
 death(s,p,'controlled mortality boundary');const e=s.estateRegistry.at(-1);
 assert.deepEqual(r.shares,{public:100});assert.equal(r.owner,null);
 assert.deepEqual(e.estate.transitHoldings,[{route:0,shares:25}]);assert.equal(e.settlement.recipient,null);
 assert.equal(s.town.cash,town+cash);assert.equal(census(s).money,money);assert.ok(s.gameOver);
 assert.equal(s.events.filter(x=>x[2].kind==='transit succession'&&x[2].actors[0]===p.id).length,1);
});

test('a genuine ordinary firm title cannot enter the personal-only custody path',()=>{
 const s=startCampaign(),p=s.people[15];s.playerId=p.id;s.dynasty=[p.id];p.residence??={kind:'unrecorded'};
 act(s,'work 12');act(s,'sleep 8h');act(s,'found freight 3');
 const b=s.firms.at(-1);assert.equal(b.owner,p.id);assert.equal(b.shares[p.id],100);assert.equal(b.illicit,false);
 assert.deepEqual(heirs(s,p),[]);assert.equal(cleanPersonalEstate(s,p),false);
});
