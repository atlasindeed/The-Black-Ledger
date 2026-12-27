import {pay} from './market.mjs';
import {readFileSync} from 'node:fs';
import {facilityWard} from './information.mjs';
import {industryStage} from './industry-definitions.mjs';
import {workWard,wardRoundTripUnits} from './mobility.mjs';
// Retail businesses occupy the same commercial shell as existing industrial
// workshops. No new plot or title is granted by the choice of merchandise.
const definitions=JSON.parse(readFileSync(new URL('./commercial-location-profiles.json',import.meta.url),'utf8'));
const frontageRent={commercial_corner:2,commercial_row:1,chamfer_corner:2,grocery_small:1,grocery_large:2,bakery_brick:2,exchange_parapet:2,warehouse:4,sawtooth_works:4};
const live=p=>p&&!p.dead&&!p.departed;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function commercialLocationEvidence(s,ward){
 const w=s.wards[ward],local=s.people.filter(p=>live(p)&&p.homeWard===ward);
 const workplaces=s.industry.facilities.filter(f=>!f.outside&&!f.closed&&facilityWard(f)===ward),graph=s.spatialLayout;
 const namedWorking=s.people.filter(p=>live(p)&&workWard(s,p)===ward&&p.lastCommute?.week===s.week&&p.lastCommute.days>0);
 const producers=workplaces.filter(f=>['source','processor'].includes(industryStage(f))&&!f.outlet&&!f.workshop);
 const carriers=workplaces.filter(f=>industryStage(f)==='carrier');
 const locations=workplaces.flatMap(f=>{
  const site=s.propertySites.sites.find(x=>x.workshop===f.id);
  if(site&&graph?.plots[site.id])return [{facility:f.id,point:graph.plots[site.id].center,registered:true,stage:industryStage(f),paidWorkers:f.weekly.length}];
  const anchor=s.openingInfrastructure?.sites?.find(x=>x.source?.type==='industryFacility'&&x.source.id===f.id);
  return anchor?[{facility:f.id,point:anchor.center,registered:false,stage:industryStage(f),paidWorkers:f.weekly.length}]:[];
 });
 return {ward,population:w.residents,namedResidents:local.length,paidHouseholdProvision:w.production?.last?.regionalNamed??0,paidLocalProvision:w.production?.last?.localNamed??0,paidNamedWorkers:namedWorking.length,producers:producers.length,carriers:carriers.length,carrierPaidWorkers:carriers.reduce((n,f)=>n+f.weekly.length,0),carrierStock:carriers.reduce((n,f)=>n+Object.values(f.stock).reduce((v,x)=>v+x,0),0),marketRoundTripUnits:wardRoundTripUnits(3,ward),locations};
}
export function retailPremiseOffers(s,ward,profile='neighborhood-provisions'){
 const name=s.wards[ward]?.name,graph=s.spatialLayout,rule=definitions[profile];if(!name||!graph||!rule)return [];
 const evidence=commercialLocationEvidence(s,ward);
 // Residential geometry is a planned dwelling cluster, not an assertion that
 // named actors live in specific houses. Actual household demand stays ward-based.
 const housing=(s.openingHousing?.buildings||[]).filter(x=>x.ward===ward);
 const workplace=evidence.locations.filter(x=>x.paidWorkers>0&&['source','processor','carrier'].includes(x.stage));
 const freight=evidence.locations.filter(x=>x.stage==='carrier'||x.stage==='processor');
 return s.propertySites.sites.flatMap(site=>{
  const plot=graph.plots[site.id];if(site.ward!==name||site.occupant!=null||site.workshop!=null||site.priorFirm!=null||site.project||site.development||!plot||!rule.templates.includes(plot.template))return [];
  const c=graph.wards[ward].center;
  const anchors=rule.clientele==='households'?housing.map(x=>x.center):rule.clientele==='workplaces'?workplace.map(x=>x.point):freight.map(x=>x.point);
  const distances=anchors.map(x=>distance(plot.center,x)).sort((a,b)=>a-b).slice(0,5);
  const accessDistance=distances.length?distances.reduce((n,x)=>n+x,0)/distances.length:distance(plot.center,c);
  return [{site,plot,rent:frontageRent[plot.template],profile,clientele:rule.clientele,accessDistance,anchorCount:anchors.length,score:accessDistance/10+frontageRent[plot.template]*2}];
 }).sort((a,b)=>a.score-b.score||a.site.slot-b.site.slot);
}
export function claimRetailPremise(s,f,offer){
 const a=f.outlet,current=retailPremiseOffers(s,f.ward,offer.profile).find(x=>x.site===offer.site&&x.rent===offer.rent);
 if(!a||!current||a.site)throw Error('Retail premises no longer available');
 current.site.workshop=f.id;current.site.revision++;
 current.site.transitions.push({week:s.week,kind:'retail-lease',facility:f.id,rent:current.rent});
 if(current.site.transitions.length>24)current.site.transitions.shift();
 a.cartCapacity??=f.capacity;f.capacity=a.cartCapacity+(current.plot.template==='grocery_large'?24:12);
 a.site=current.site.id;a.rent=current.rent;a.rentPaid??=0;a.leasedWeek=s.week;a.locationProfile=current.profile;a.locationBasis={clientele:current.clientele,accessDistance:current.accessDistance,anchors:current.anchorCount};return current.site;
}
export function releaseRetailPremise(s,f){
 const a=f.outlet,site=s.propertySites.sites.find(x=>x.id===a?.site&&x.workshop===f.id);
 if(!site)return false;
 if(Object.values(f.stock).some(q=>q>0)||a.inTransit.length||a.forwardOrderId!=null)throw Error('Committed shop stock prevents release');
 delete site.workshop;site.revision++;site.transitions.push({week:s.week,kind:'retail-lease-ended',facility:f.id});
 if(site.transitions.length>24)site.transitions.shift();
 a.previousSite=a.site;if(a.cartCapacity!=null){f.capacity=a.cartCapacity;delete a.cartCapacity;}delete a.site;delete a.rent;delete a.rentWeek;return true;
}
export function payRetailRent(s,f){
 const a=f.outlet,site=s.propertySites.sites.find(x=>x.id===a?.site&&x.workshop===f.id);
 if(!site||f.closed)return false;
 if(a.rentWeek===s.week)return true;
 if(f.cash<a.rent)return false;
 pay(f,s.town,a.rent,'ordinary retail premises rent');a.rentPaid+=a.rent;a.rentWeek=s.week;return true;
}

// Fixed retail space is a voluntary investment after two profitable periods
// with observed pressure on the existing cart's physical handling capacity.
export function retailLeaseQuote(s,p,f){
 const a=f?.outlet;const fail=reason=>({eligible:false,reason});
 if(s.ordinaryRetailPremises!==true||!a||a.site||f.closed||f.owner!==p?.id||f.shares[p.id]!==100||!live(p)||p.age<18||p.sick||p.locationWard!==f.ward)return fail('Need a local sole proprietor with a working cart');
 const offer=retailPremiseOffers(s,f.ward)[0],prior=a.previousExpansionPeriod;
 if(!offer)return fail('No compatible vacant commercial shell');
 const current=a.soldThisWeek-(a.mobileVisit?.week===s.week?a.mobileVisit.sold:0);
 const forecast=Math.min(current,prior?.sold||0);
 const wage=a.lastWork?.wage||0;
 if(!prior?.paidWork||!wage||forecast<=wage+offer.rent||f.cash<3*(wage+offer.rent))return fail('Two paid profitable periods and a three-period rent/payroll reserve are required');
 const stock=Object.values(f.stock).reduce((n,x)=>n+x,0),incoming=a.inTransit.reduce((n,x)=>n+x.quantity,0);
 const unmet=s.wards[f.ward].production?.last?.regionalNamed||0;
 const constrained=prior.stock+prior.shipments>=f.capacity||stock+incoming>=f.capacity||prior.remainingUnits<2||a.remainingUnits<2;
 if(!unmet||!constrained)return fail('No observed current physical capacity pressure');
 return {eligible:true,offer,forecast,wage,reserve:3*(wage+offer.rent),unmet,reason:''};
}
