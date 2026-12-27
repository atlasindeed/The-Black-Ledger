// Definition-only authoring entry point. The resulting save is a normal
// campaign save, not a second runtime. No overwrite of a saved campaign.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {census} from './game.mjs';
import {startCampaign} from './campaign-start.mjs';
import {employmentRecords,employmentConflicts} from './employment.mjs';
import {facilityWard} from './information.mjs';
export function buildAuthoredWorld(seed,extraIndustries=[]){
 if(!Number.isSafeInteger(seed))throw Error('Seed must be an integer');
 const s=startCampaign(seed,{fullWorld:true,extraIndustries});
 const facilities=s.industry.facilities.filter(f=>extraIndustries.some(d=>d.id===f.chain));
 const audit={seed,catalogRevision:s.industry.catalogRevision??'default',money:census(s).money,
  employmentConflicts:employmentConflicts(s),
  ...(s.industry.chains.some(c=>c.openingFamilyAssignment)?{openingFamilyAssignments:s.industry.chains.filter(c=>c.openingFamilyAssignment).map(c=>({chain:c.id,...structuredClone(c.openingFamilyAssignment)}))}:{}),
  facilities:facilities.map(f=>({id:f.id,name:f.name,ward:facilityWard(f),owner:{id:f.owner,name:s.people[f.owner]?.name},capacity:f.capacityWorkers,
   staff:f.workers.map(id=>({id,name:s.people[id]?.name,employment:employmentRecords(s,s.people[id])})),
   unfilled:Math.max(0,f.capacityWorkers-f.workers.length),cash:f.cash,stock:f.stock,
   visualId:s.openingInfrastructure?.sites.find(x=>x.sourceKey==='facility:'+f.id)?.visualId??null}))};
 return {s,audit};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [definitionsFile,output,seed='1851',...extra]=process.argv.slice(2);
 if(!definitionsFile||!output||extra.length)throw Error('Usage: node reboot/author-world.mjs DEFINITIONS.json NEW-SAVE.json [SEED]');
 const data=JSON.parse(readFileSync(definitionsFile,'utf8'));
 const {s,audit}=buildAuthoredWorld(Number(seed),Array.isArray(data)?data:[data]);
 writeFileSync(output,JSON.stringify(s),{flag:'wx'});
 console.log(JSON.stringify(audit,null,2));
}
