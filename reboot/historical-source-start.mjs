// Historical opening ownership and working capital use the existing generic
// opening industry catalog owner/worker pool and finite seeded capital.
// Future source founders still require actual acquired shortage and personal funds.
import {readFileSync} from 'node:fs';
import {startCampaign} from './campaign-start.mjs';
import {enableOrdinarySources,sourceLandCapacity,sourceDefinition,ordinarySourceCatalog} from './source-land.mjs';
import {pay} from './market.mjs';
import {seedHistoricalSourcePartnerships} from './historical-source-partnerships.mjs';
const historic=JSON.parse(readFileSync(new URL('./industry-flax-history-example.json',import.meta.url),'utf8'));
export function startHistoricalSources(seed=1851,options={}){
 if(options.fullWorld===false)throw Error('Historical sources require a new full-world campaign');
 const {sourceCatalog,historicalSourcePartnerships=false,...campaign}=options,extra=campaign.extraIndustries??[],opening=campaign.sourceOpeningItems??[];
 const authored=sourceCatalog??ordinarySourceCatalog();
 const s=startCampaign(seed,{...campaign,openingLandReservations:authored.land,extraIndustries:[historic,...extra],sourceOpeningItems:[...new Set([historic.main,...opening])]}),rights=enableOrdinarySources(s,authored),c=s.industry.chains.find(c=>c.id===historic.id),source=s.industry.facilities[c.facilities[0]],p=rights.land.find(q=>q.ward===source.ward&&sourceDefinition(s,q.definition)?.main===historic.main&&q.status==='offered');
 if(!p||source.cash<p.price||sourceLandCapacity(sourceDefinition(s,p.definition),p)!==c.transportPolicy.landOutputLimit)throw Error('Opening named farm lacks approved compatible paid land right');
 pay(source,s.government,p.price,'historical productive land right');
 p.status='held';p.facility=source.id;p.right={facility:source.id,holderAtPurchase:source.owner,week:s.week,unit:s.clock.units,price:p.price,historical:true};source.sourceLand=p.id;c.historicalLand=p.id;
 if(historicalSourcePartnerships===true)seedHistoricalSourcePartnerships(s,rights);
 delete s.sourceOpeningItems;
 return s;
}
