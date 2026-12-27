import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {load} from './save.mjs';
import {census} from './game.mjs';

const modulePath=name=>fileURLToPath(new URL(name,import.meta.url));
const execute=(cwd,file,args=[],input)=>{const r=spawnSync(process.execPath,[modulePath(file),...args],{cwd,input,encoding:'utf8',timeout:90000,maxBuffer:4*1024*1024});assert.equal(r.status,0,r.stderr||r.stdout);return r.stdout;};
const jsonRows=text=>text.split('\n').filter(l=>l.startsWith('{')&&l.endsWith('}')).flatMap(l=>{try{return [JSON.parse(l)];}catch{return [];}});

test('a normal player can accept a one-off exterior bid without repricing local goods, including exact terminal reservation', {timeout:180000},()=>{
 const cwd=mkdtempSync(join(tmpdir(),'external-bid-proof-'));
 try{for(const seed of ['1851','1853']){
  const rows=jsonRows(execute(cwd,'external-export-proof.mjs',[seed,'bid'])),q=rows.find(x=>x.phase==='observed bid command'),done=rows.find(x=>x.result);assert.ok(q&&done);
  const file=join(cwd,'bid-cli-'+seed+'.save');copyFileSync(join(cwd,'bid-observed-'+seed+'.save'),file);
  const stdout=execute(cwd,'play.mjs',[file],q.cmd+'\nquit\n');assert.doesNotMatch(stdout,/Rejected:/);
  const s=load(file),expected=load(join(cwd,'bid-reserved-'+seed+'.save'));
  assert.deepEqual(s,expected);assert.equal(census(s).money,done.money);
  assert.equal(done.order.acceptedBid,true);assert.ok(done.order.price<q.standingAsk);assert.equal(done.order.standingAsk,q.standingAsk);
  assert.ok(done.order.workers.length>0&&done.consumerConsumed>=done.order.quantity);
 }}finally{rmSync(cwd,{recursive:true,force:true});}
});

test('a naturally founded NPC farm clears actual surplus on an observed exterior bid; no change to ordinary local ask or sale in the matched opening campaign', {timeout:180000},()=>{
 const cwd=mkdtempSync(join(tmpdir(),'external-bid-autonomy-'));
 try{
  const rows=mode=>jsonRows(execute(cwd,'regional-bid-campaign.mjs',['1851',mode,'10']));
  const a=rows('off'),b=rows('on'),last=r=>r.filter(x=>x.phase==='settle').at(-1),old=last(a),next=last(b);
  assert.equal(old.orders.length,0);assert.equal(next.orders.length,1);
  const q=next.orders[0];assert.equal(q.direction,'export');assert.equal(q.status,'arrived');assert.equal(q.acceptedBid,true);assert.ok(q.price<q.standingAsk);assert.ok(q.workers.length&&q.used>0);
  const f=next.farms.find(x=>x.id===q.facility),of=old.farms.find(x=>x.id===f.id);
  assert.ok(f.owner!==0);assert.equal(q.owner,f.owner);assert.equal(f.ask,q.standingAsk);assert.equal(f.ask,of.ask);assert.equal(f.local,of.local);assert.equal(f.localCash,of.localCash);
  assert.equal(next.money,old.money);assert.ok(next.external.some(x=>x.consumed>=q.quantity&&old.external.find(y=>y.id===x.id).consumed===0));
  assert.ok(a.at(-1).phase==='exact replay'&&b.at(-1).phase==='exact replay');
 }finally{rmSync(cwd,{recursive:true,force:true});}
});
