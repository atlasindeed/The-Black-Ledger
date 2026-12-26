import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {startHistoricalSources} from './historical-source-start.mjs';
import {enableOrdinaryExternal,verifyOrdinaryExternal,externalTradeAllowed} from './ordinary-external.mjs';
import {advanceWorld,census} from './game.mjs';
import {capitalBalances} from './ledger-accounts.mjs';
test('real tagged exterior institutions purchase, use, replace only finite funded need; competing unaccepted bid and paid cargo remain actual',()=>{
 const s=startHistoricalSources(1851),money=census(s).money,capital=capitalBalances(s),e=enableOrdinaryExternal(s),before=structuredClone(s);assert.equal(enableOrdinaryExternal(s),e);assert.deepEqual(s,before);assert.deepEqual(capitalBalances(s),capital);assert.equal(externalTradeAllowed(s,'flax','export'),true);assert.equal(externalTradeAllowed(s,'milk','export'),false);assert.equal(externalTradeAllowed(s,'legal consultation','import'),false);
 for(let n=0;n<8;n++){advanceWorld(s,1);assert.equal(census(s).money,money);assert.ok(verifyOrdinaryExternal(s));}
 const hh=e.accounts.find(a=>a.id==='fen-workforce'),mill=e.accounts.find(a=>a.id==='fen-mill'),coast=e.accounts.find(a=>a.id==='coast-mill'),farm=e.accounts.find(a=>a.id==='hill-farm');assert.equal(hh.consumed,8);assert.equal(mill.sales,144);assert.equal(coast.produced,0);assert.ok(e.offers.some(q=>q.external===coast.id&&q.price<farm.ask));assert.ok(farm.stock.flax>0&&farm.paidWages>0);
});
test('actual ordinary fresh player import and export across two seeds, funded named local cart plus external paid cargo; denied and refunded contracts preserve funds', {timeout:120000},()=>{
 const cwd=mkdtempSync(join(tmpdir(),'ordinary-exterior-proof-'));
 try{for(const name of ['external-import-proof.mjs','external-export-proof.mjs'])for(const seed of ['1851','1853']){const f=fileURLToPath(new URL(name,import.meta.url)),r=spawnSync(process.execPath,[f,seed],{cwd,encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024});assert.equal(r.status,0,r.stderr||r.stdout);assert.match(r.stdout,/"result":true/);}
 const r=spawnSync(process.execPath,[fileURLToPath(new URL('external-refund-proof.mjs',import.meta.url))],{cwd,encoding:'utf8',timeout:30000,maxBuffer:1024*1024});assert.equal(r.status,0,r.stderr||r.stdout);assert.equal(r.stdout.trim().split('\n').length,4);
 }finally{rmSync(cwd,{recursive:true,force:true});}
});
