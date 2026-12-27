import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from '../../reboot/campaign-start.mjs';
import {act,census} from '../../reboot/game.mjs';
import {calendar} from '../../reboot/clock.mjs';
import {projectPlayer} from '../player-slice/player_projection.mjs';
import {dayOrder} from './bridge.mjs';
import {save,load} from '../../reboot/save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {fundedToolOpening} from './tool-opening-proof.mjs';
test('actual local tool purchase, selection and clearing through the Daybook are exact terminal actions', {timeout:180000},()=>{
 const s=fundedToolOpening(),p=s.people[0],money=census(s).money;
 const before=projectPlayer(s,calendar),q=before.tools.offers.find(x=>x.available),id=q.facility+' '+q.product;
 assert.ok(q);assert.deepEqual(Object.keys(q).sort(),['available','facility','label','price','product','seller','staffed','stock']);
 const ref=structuredClone(s),cash=p.cash,initial=s.clock.units;
 assert.throws(()=>dayOrder(s,'buytool','99999 farm-hoe'));assert.deepEqual(s,ref);
 assert.match(dayOrder(s,'buytool',id),/Tool purchased for 8d/);const r=act(ref,'buytool '+id);assert.deepEqual(s,ref);
 assert.equal(p.cash,cash-8);assert.equal(s.clock.units,initial+2);assert.equal(p.durables.find(x=>x.id===r.item).owner,p.id);
 assert.equal(projectPlayer(s,calendar).tools.owned.find(t=>t.id===r.item).canSelect,true);
 assert.match(dayOrder(s,'selecttool',r.item),/Selected/);act(ref,'selecttool '+r.item);assert.deepEqual(s,ref);assert.equal(p.selectedTool,r.item);
 assert.match(dayOrder(s,'cleartool',''),/Cleared/);act(ref,'cleartool');assert.deepEqual(s,ref);assert.equal(p.selectedTool,undefined);
 assert.equal(census(s).money,money);
 const d=mkdtempSync(join(tmpdir(),'tool-client-'));try{const file=join(d,'save');save(s,file);assert.deepEqual(load(file),s);}finally{rmSync(d,{recursive:true,force:true});}
});
test('no tool-authoring or remote quote projection in campaigns without ordinary tools',()=>{
 const s=startCampaign(1851);assert.equal(projectPlayer(s,calendar).tools,undefined);
 const p=s.people[0],before=structuredClone(s);assert.throws(()=>dayOrder(s,'buytool','26 farm-hoe'));assert.deepEqual(s,before);
});
