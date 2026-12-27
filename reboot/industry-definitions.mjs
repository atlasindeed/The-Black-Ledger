// Authoring definitions compile at opening. Existing default saves retain their
// historical record shape; new catalog variants persist only their resolved data.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validateProcessorRecipe} from './multi-input-production.mjs';
import {validatePossessionDefinition} from './possessions.mjs';
import {validateOpeningMarket} from './establishment-priors.mjs';
const rows=JSON.parse(readFileSync(new URL('./industry-catalog.json',import.meta.url),'utf8'));
const visuals=JSON.parse(readFileSync(new URL('./premise-visuals.json',import.meta.url),'utf8'));
const positive=x=>Number.isSafeInteger(x)&&x>0;
const label=x=>typeof x==='string'&&x.length>0;
function normalize(d){
 if(!d||d.nodes||!Array.isArray(d.names))return d;
 // The first authoring proof accepted three parallel arrays. Read old files
 // once into the node schema rather than retaining a second runtime format.
 const {names,roles,workers,wards,preferredWorkers,...rest}=d;
 return {...rest,nodes:names.map((name,i)=>({id:['source','transport','processor'][i],kind:['source','carrier','processor'][i],name,role:roles?.[i],workers:workers?.[i],ward:wards?.[i],visual:i===0?'farmstead':i===1?'cartage-office':'industrial-works',...(preferredWorkers?.[i]?.length?{preferredWorkers:preferredWorkers[i]}:{})}))};
}
export function validateIndustryDefinitions(definitions){
 if(!Array.isArray(definitions)||!definitions.length)throw Error('Industry catalog must be a non-empty list');
 const ids=new Set(),goods=new Set(),raw=new Set();
 for(const d of definitions){
  if(!d||!label(d.id)||ids.has(d.id)||!label(d.raw)||raw.has(d.raw)||goods.has(d.raw)||!Array.isArray(d.goods)||d.goods.length!==2||!d.goods.every(label)||new Set(d.goods).size!==2||d.goods.some(g=>goods.has(g)||raw.has(g)||g===d.raw)||!d.goods.includes(d.main)||d.main!==d.goods[0]||!positive(d.limit))throw Error('Invalid or duplicate industry definition: '+d?.id);
  const nodes=d.nodes;
  if(!Array.isArray(nodes)||(!d.directSource&&(nodes.length<3||nodes.at(-1)?.kind!=='processor'||nodes.slice(1,-1).some(n=>n?.kind!=='carrier')))||(d.directSource&&nodes.length!==1)||nodes[0]?.kind!=='source'||typeof d.outside!=='boolean'||(nodes[0].ward===null)!==d.outside||nodes.slice(1).some(n=>n.ward===null)||!['ordinary-local','ordinary-external'].includes(d.employment)||!positive(d.wageRate))throw Error('Incomplete ordered industry stages: '+d.id);
  const seen=new Set();
  for(const n of nodes){
   if(!n||!label(n.id)||seen.has(n.id)||!label(n.name)||!label(n.role)||!positive(n.workers)||!(n.ward===null||Number.isSafeInteger(n.ward)&&n.ward>=0&&n.ward<=7)||!Object.hasOwn(visuals,n.visual))throw Error('Invalid or duplicate industry node: '+d.id);
   if(n.preferredWorkers&&(!Array.isArray(n.preferredWorkers)||!n.preferredWorkers.every(i=>Number.isSafeInteger(i)&&i>=0)))throw Error('Invalid initial workforce preferences: '+d.id);
   seen.add(n.id);
  }
  if(d.openingFamilies!=null){
   const q=d.openingFamilies,groups=q?.ownerGroups,slots=q?.workforceSlots;
   if(d.outside||d.directSource||d.employment!=='ordinary-local'||!q||Array.isArray(q)||Object.keys(q).some(k=>!['ownerGroups','workforceSlots'].includes(k))||!Array.isArray(groups)||groups.length<2||!slots||typeof slots!=='object'||Array.isArray(slots)||nodes.some(n=>n.preferredWorkers?.length))throw Error('Invalid opening family roles: '+d.id);
   const keys=new Set(),assigned=new Set();
   for(const g of groups){
    if(!g||Object.keys(g).some(k=>!['key','nodes'].includes(k))||!label(g.key)||keys.has(g.key)||!Array.isArray(g.nodes)||!g.nodes.length||g.nodes.some(n=>!seen.has(n)||assigned.has(n))||new Set(g.nodes).size!==g.nodes.length)throw Error('Invalid opening family proprietor groups: '+d.id);
    keys.add(g.key);for(const n of g.nodes)assigned.add(n);
   }
   if(assigned.size!==nodes.length||Object.entries(slots).some(([n,count])=>!seen.has(n)||!Number.isSafeInteger(count)||count<0||count>nodes.find(x=>x.id===n).workers))throw Error('Invalid opening family workforce slots: '+d.id);
   const requested=Object.values(slots).reduce((a,b)=>a+b,0);
   if(requested<1||requested>=nodes.reduce((a,n)=>a+n.workers,0))throw Error('Opening family workforce must leave independent positions: '+d.id);
  }
  if(d.transportPolicy){const q=d.transportPolicy;if(d.outside||d.directSource||d.employment!=='ordinary-local'||!positive(q.loadLots)||!positive(q.handlingUnitsPerLot)||!positive(q.landOutputLimit)||q.requiresPaidCarrier!==true||typeof q.openingExchange!=='boolean'||q.standingOrdinaryFreight!=null&&!positive(q.standingOrdinaryFreight.fee))throw Error('Invalid ordinary staffed transport definition '+d.id);}
  if(d.directSource){const q=d.directSource;if(d.outside||d.employment!=='ordinary-local'||!d.businessInput||d.localRetail||d.sourceProvision||d.householdDemand||d.seasonal||!positive(q.lotsPerPaidWorker)||!positive(q.mappedAreaPerLot)||!positive(q.openingCapital)||typeof q.replacesLegacyRefill!=='boolean')throw Error('Invalid ordinary direct source definition '+d.id);}
  if(d.sourceProvision){const h=d.sourceProvision;if(!d.localRetail||d.outside||h.kind!=='household-ready food'||!d.goods.includes(h.product)||h.rawLots!==1)throw Error('Invalid source household provision output: '+d.id);}
  if(d.businessInput){const q=d.businessInput;if(d.localRetail||d.householdDemand||!q||Object.keys(q).some(k=>!['item','price'].includes(k))||q.item!==d.main||['opium','laudanum','hashish','bootleg liquor','smuggled silk'].includes(q.item)||!positive(q.price)||d.employment!=='ordinary-local'||d.outside)throw Error('Invalid ordinary local business-input definition: '+d.id);}
  if(d.durableRetail){const q=d.durableRetail;if(d.localRetail||d.householdDemand||d.businessInput||d.directSource||d.outside||d.employment!=='ordinary-local'||q.product!==d.main||!positive(q.price)||Object.keys(q).some(k=>!['product','price'].includes(k)))throw Error('Invalid durable retail definition '+d.id);}
  if(d.householdDemand){const h=d.householdDemand;if(!d.goods.includes(h.product)||!positive(h.price)||!positive(h.cadence)||h.cap!=null&&!positive(h.cap)||!label(h.kind))throw Error('Invalid abstract household demand: '+d.id);if(h.possession)validatePossessionDefinition({...h.possession,product:h.product});}
  if(d.processorRecipe)validateProcessorRecipe(d);
  if(d.openingMarket!=null)validateOpeningMarket(d,d.openingMarket);
  ids.add(d.id);raw.add(d.raw);for(const g of d.goods)goods.add(g);
 }
 return definitions;
}
validateIndustryDefinitions(rows);
const defaults=new Map(rows.map(d=>[d.id,d]));
export const industryDefinition=id=>defaults.get(id)||null;
export function compileIndustryCatalog(extra=[]){
 if(!Array.isArray(extra))throw Error('Extra industries must be a definition list');
 const definitions=validateIndustryDefinitions(structuredClone([...rows,...extra.map(normalize)]));
 if(definitions.some(d=>d.directSource))throw Error('Direct sources require an acquired development right and actual founder funds');
 return {definitions,customIds:new Set(extra.map(d=>d.id)),revision:extra.length?createHash('sha256').update(JSON.stringify(definitions)).digest('hex'):null};
}
export const industryStage=f=>f?.stageKind??industryDefinition(f?.chain)?.nodes[f?.stage]?.kind??(f?.stage===0?'source':f?.stage===1?'carrier':'processor');
export function industryPolicy(f){
 const d=industryDefinition(f?.chain);
 return {local:f?.lawfulEmployment??(d?.employment==='ordinary-local'||['footwear','staple-outlet'].includes(f?.chain)),rate:f?.wageRate??d?.wageRate??6,ward:f?.outside?null:(f?.construction||f?.outlet||f?.ward!=null)?f.ward:d?.nodes[f.stage]?.ward??(f?.chain==='footwear'?(f.stage===0?6:3):1)};
}
export function industryVisual(f){
 const preset=f?.visualPreset??industryDefinition(f?.chain)?.nodes[f?.stage]?.visual??(industryStage(f)==='source'?'farmstead':industryStage(f)==='carrier'?(f?.id===1?'freight-warehouse':'cartage-office'):'industrial-works');
 return visuals[preset]??null;
}
export function demandDefinition(c){return c.householdDemand??industryDefinition(c.id)?.householdDemand??null;}

export const sourceProvisionDefinition=c=>c.sourceProvision??industryDefinition(c.id)?.sourceProvision??null;
