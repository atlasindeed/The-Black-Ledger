// One ordinary campaign. Meet the actual proprietor in the Sunday crowd.
// No employee, stock, location, money, contact or reservation is injected.
import {opening,dayOrder,view,step} from './bridge.mjs';
import {act,census} from '../../reboot/game.mjs';
import {save,load} from '../../reboot/save.mjs';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const dir=mkdtempSync(join(tmpdir(),'blackwater-markets-')),file=join(dir,'life.json');
function replay(mode,args=[]){
 const r=spawnSync(process.env.GODOT_BIN??'godot',[...(process.env.CAPTURE?['--rendering-method','gl_compatibility','--audio-driver','Dummy']:['--headless']),'--path',fileURLToPath(new URL('.',import.meta.url)),'--','verify',mode,...(process.env.CAPTURE?['capture']:[]),...args],{env:{...process.env,XDG_DATA_HOME:dir},encoding:'utf8',timeout:120000});
 console.log(r.stdout,r.stderr);assert.equal(r.status,0,r.error?.message);assert.match(r.stdout,/PASS actual/);assert.doesNotMatch(r.stderr,/SCRIPT ERROR/);
}
try{
 replay('local-market');
 const s=opening('life'),money=census(s).money;
 for(const [action,arg] of [['market'],['work','12'],['work','12'],['work','12'],['rentroom'],['sleep']])dayOrder(s,action,arg);
 while(s.clock.units<613)step(s);
 const owner=s.firms[1].owner;
 assert.ok(view(s,'life').actors.some(x=>x.actorId===owner&&x.meet));
 act(s,'meet '+owner);
 for(const [action,arg] of [['walk','2'],['sleep'],['sleep'],['wait4h'],['counterwait'],['counterwait'],['counterwait'],['counterwait']])dayOrder(s,action,arg);
 const stock=s.firms[1].stock.opium;
 save(s,file);replay('private-counter',['--life-save',file]);
 const after=load(file);
 assert.equal(after.firms[1].stock.opium,stock);
 assert.equal(after.people[0].heat,s.people[0].heat+4);
 assert.equal(census(after).money,money);
}finally{rmSync(dir,{recursive:true,force:true});}
