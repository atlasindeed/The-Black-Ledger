// Separate documentary projection. Nothing here enters the player's HUD or save.
import {startCampaign} from '../../reboot/campaign-start.mjs';
import {advanceWorld,census} from '../../reboot/game.mjs';
import {policies} from './ledger.mjs';
import {save} from '../../reboot/save.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir=process.argv[2];mkdirSync(dir);
const s=startCampaign(1851,policies),money=census(s).money,frames=[];
for(let elapsed=0;elapsed<=208;elapsed+=13){
 if(elapsed)advanceWorld(s,13);
 const c=census(s);assert.equal(c.money,money);
 const plots=s.propertySites.sites.map(site=>{
  const lot=s.spatialLayout.plots[site.id],f=s.firms[site.occupant];
  return {id:site.id,template:lot.template,center:lot.center,level:site.level,works:!!site.project,occupant:site.occupant,purpose:f?.market??null,open:!!f&&!f.closed,firm:f?.name??null};
 });
 const row={elapsed,population:c.population,money,plots,occupied:plots.filter(x=>x.open).length};
 frames.push(row);console.log(elapsed,row.population,row.occupied,money);
 if(elapsed%52===0)save(s,dir+'/year-'+elapsed/52+'.json');
 writeFileSync(dir+'/years.json',JSON.stringify(frames));
}
