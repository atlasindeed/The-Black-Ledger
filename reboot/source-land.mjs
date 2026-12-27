// Authored, approved open-land working rights, not free existing farm buildings.
// Geometry is the same checked dry-land / road-frontage test as shell permits.
import {readFileSync} from 'node:fs';
import {validateIndustryDefinitions} from './industry-definitions.mjs';
import {validDevelopmentGeometry} from './development-parcels.mjs';
const catalog=JSON.parse(readFileSync(new URL('./industry-source-catalog.json',import.meta.url),'utf8'));
export const ordinarySourceCatalog=()=>structuredClone(catalog);
const overlaps=(a,b,pad=.5)=>Math.min(a.maxX+pad,b.maxX)>Math.max(a.minX-pad,b.minX)&&Math.min(a.maxY+pad,b.maxY)>Math.max(a.minY-pad,b.minY);
export const sourceParcel=(s,id)=>s.ordinarySources?.land.find(p=>p.id===id)??null;
export const sourceDefinition=(s,id)=>s.ordinarySources?.definitions.find(p=>p.id===id)??null;
export const sourceLandCapacity=(d,p)=>Math.floor((p.bounds.maxX-p.bounds.minX)*(p.bounds.maxY-p.bounds.minY)/d.directSource.mappedAreaPerLot+1e-9);
export function validSourceLand(s,p){
 return p.owner==='municipality'&&validDevelopmentGeometry(s,p)&&!(s.developmentParcels?.parcels||[]).some(q=>overlaps(p.bounds,q.bounds))&&!(s.ordinarySources?.land||[]).some(q=>q.id!==p.id&&overlaps(p.bounds,q.bounds));
}
export function enableOrdinarySources(s,authored=catalog){
 if(s.week!==1||!s.premiseWorld?.enabled||!s.openingHousing||!s.openingInfrastructure||s.ordinarySources)throw Error('Ordinary source rights can only be authored at a new campaign');
 const definitions=validateIndustryDefinitions(structuredClone(authored.definitions)),land=structuredClone(authored.land).map(p=>({...p,status:'offered',facility:null,right:null}));
 if(!definitions.every(d=>d.directSource)||!land.length||new Set(land.map(p=>p.id)).size!==land.length||land.some((p,i)=>!Number.isSafeInteger(p.price)||p.price<=0||!validSourceLand(s,p)||!definitions.some(d=>d.id===p.definition&&sourceLandCapacity(d,p)>0)||land.slice(i+1).some(q=>overlaps(p.bounds,q.bounds))))throw Error('Invalid approved ordinary source rights');
 s.ordinarySources={schema:1,definitions,land};s.ordinaryCommodityPricing=true;return s.ordinarySources;
}
export function legacySourceRefill(s,item){return !(s.sourceOpeningItems||[]).includes(item)&&!s.ordinarySources?.definitions.some(d=>d.main===item&&d.directSource.replacesLegacyRefill===true)&&!s.ordinaryExternal?.products.some(d=>d.id===item&&d.replacesLegacyRefill===true);}
