// Actual source-client wardrobe acceptance: one ordinary save, real market
// availability, five purchases through Godot's buttons, visible material swap.
import {startCampaign} from '../../reboot/campaign-start.mjs';
import {act,census} from '../../reboot/game.mjs';
import {save,load} from '../../reboot/save.mjs';
import {wardrobeOffers} from '../../reboot/industry.mjs';
import {outfitView} from '../../reboot/wardrobe.mjs';
import {ownedPossessions} from '../../reboot/possessions.mjs';
import {calendar} from '../../reboot/clock.mjs';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {view,step} from './bridge.mjs';
import assert from 'node:assert/strict';
const dir=mkdtempSync(join(tmpdir(),'blackwater-wardrobe-'));
const file=join(dir,'life.json'),path=fileURLToPath(new URL('.',import.meta.url));
for(const sub of ['data','cache','config'])mkdirSync(join(dir,sub));
const env={...process.env,XDG_DATA_HOME:join(dir,'data'),XDG_CACHE_HOME:join(dir,'cache'),XDG_CONFIG_HOME:join(dir,'config')};
let s=startCampaign();const money=census(s).money;
const godot=(args)=>{const r=spawnSync(process.env.GODOT_BIN??'godot',['--headless','--path',path,'--','verify',...args,'--life-save',file],{env,encoding:'utf8',timeout:120000,maxBuffer:10e6});console.log(r.stdout,r.stderr);assert.equal(r.status,0,r.error?.message);assert.match(r.stdout,/PASS actual/);};
try{
 const needed=new Set(['work-boots','dress-boots','leather-belt','work-apron','leather-waistcoat']);
 for(let i=0;i<90&&needed.size&&!s.gameOver;i++){
  try{act(s,'work 10')}catch{}
  if(s.people[0].cash<20)try{act(s,'work 10')}catch{}
  act(s,'go market');
  for(const offer of wardrobeOffers(s,s.people[0]).offers.filter(x=>x.available&&needed.has(x.product))){
   const cash=s.people[0].cash,unit=s.clock.units;
   console.log('ordinary pre-purchase',offer.product,'week',s.week,'cash',cash,'stock',offer.stock,'price',offer.price);
   save(s,file);godot(['wardrobe-purchase','--product',offer.product]);s=load(file);
   assert.equal(s.people[0].cash,cash-offer.price);assert.equal(s.clock.units,unit+2);assert.equal(census(s).money,money);needed.delete(offer.product);
  }
  if(needed.size)act(s,'next');
 }
 assert.equal(needed.size,0);console.log('five real purchases',ownedPossessions(s.people[0]).map(x=>[x.id,x.item,x.equipped]),outfitView(s,s.people[0]));
 // Real housing enables ordinary Sunday leisure. No invented actor or pose.
 act(s,'rentroom');
 for(let i=0;i<60&&s.clock.units%672<576;i++){const c=calendar(s);if(c.hour>=20||c.hour<5)act(s,'sleep 8h');else act(s,'idle 4h');}
 act(s,'idle 4h');act(s,'go market');
 for(let i=0;i<120;i++){const f=view(s,'life');if(!f.away&&f.plate==='market'&&f.actors.some(a=>a.actorId===0)){save(s,file);godot(['wardrobe-visual','--variant','polished-dress-boots','--actor','0','--swap']);s=load(file);assert.equal(census(s).money,money);console.log('actual public scene and swap verified',f.title,s.clock.units);break;}if(i===119)throw Error('No genuine market reservation');step(s)}
}finally{if(process.argv.includes('--keep'))console.log('Saved actual test life:',file);else rmSync(dir,{recursive:true,force:true});}
