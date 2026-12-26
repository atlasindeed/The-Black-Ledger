import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {load, save} from './save.mjs';
import {act, actExternalTrade, actOrdinaryFreight, census} from './game.mjs';
import {clockUnits, UNITS_PER_WEEK, UNITS_PER_DAY} from './action-time.mjs';

const cases = [
  {proof:'external-import-proof.mjs',file:'external-reserved-1851.save',action:actExternalTrade,key:'lastExternalOrder',kind:'ordinary external freight',owner:'owner',firm:'firm',read:id=>`readexternal import ${id}`,order:(id,q)=>`tradeexternal import ${id} ${q.external} ${q.cart} ${q.externalCarrier} 1`},
  {proof:'freight-proof.mjs',file:'freight-reserved-1851.save',action:actOrdinaryFreight,key:'lastOrdinaryFreightOrder',kind:'ordinary input freight',owner:'buyerOwner',firm:'buyer',read:id=>`readfreight ${id}`,order:(id,q)=>`orderfreight ${id} ${q.supplier} ${q.carrier} 1`},
];
for (const spec of cases) test('timed ' + spec.kind + ' cancellation cannot return a stale prior accepted order', {timeout:120000}, () => {
  const dir=mkdtempSync(join(tmpdir(),'ledger-freight-week-'));
  try {
    // Existing complete actual campaign proof supplies a genuinely reserved order.
    const first=spawnSync(process.execPath,[fileURLToPath(new URL(spec.proof,import.meta.url)),'1851'],{cwd:dir,encoding:'utf8',timeout:90000,maxBuffer:4*1024*1024});assert.equal(first.status,0,first.stderr||first.stdout);
    const s=load(join(dir,spec.file)),p=s.people[s.playerId],old=p[spec.key],money=census(s).money,firm=s.industry.forwardOrders[old][spec.firm],week=s.week;
    assert.equal(s.industry.forwardOrders[old].status,'reserved');
    const target=Math.ceil(clockUnits(s)/UNITS_PER_WEEK)*UNITS_PER_WEEK-4;
    while(clockUnits(s)<target){const left=target-clockUnits(s),day=clockUnits(s)%UNITS_PER_DAY,n=Math.min(left,day<32?32-day:UNITS_PER_DAY-day);act(s,(day<32?'sleep ':'idle ')+n+'u');}
    const offers=spec.action(s,p,spec.read(firm)),q=offers[0];assert.ok(q&&q.quantity>=1);assert.equal(clockUnits(s),target+2);
    const ids=()=>s.industry.forwardOrders.filter(o=>o[spec.owner]===p.id&&o.kind===spec.kind).map(o=>o.id),before=ids();
    assert.deepEqual(spec.action(s,p,spec.order(firm,q)),{status:'interrupted'});
    assert.equal(clockUnits(s),target+6);assert.equal(s.week,week+1);assert.deepEqual(ids(),before);assert.equal(p[spec.key],old);
    assert.equal(s.industry.forwardOrders[old].status,'dispatched');assert.equal(census(s).money,money);
    save(s,join(dir,'boundary.save'));assert.deepEqual(load(join(dir,'boundary.save')),s);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
