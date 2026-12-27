// Ordinary property owners commission the existing funded venture works via
// one real, local actor reservation. This does not decide whether to invest.
import {actionUnits,clockUnits,forced,isOccupied} from './action-time.mjs';
import {lawfulStandaloneFirm} from './market.mjs';
import {constructionQuote,commission} from './property.mjs';
import {occupiesCommercialSite,syncPropertySites} from './property-sites.mjs';
const live=(s,p)=>!!p&&s.people[p?.id]===p&&p.rep&&!p.dead&&!p.departed&&p.age>=18&&!p.sick&&!(p.restrictedUntil>clockUnits(s));
function ownedLocalSite(s,p,b){
 if(!s.ordinaryVentureExpansion||!live(s,p)||!b||s.firms[b.id]!==b||!lawfulStandaloneFirm(b)||b.owner!==p.id||!(b.shares?.[p.id]>50)||b.closed||p.locationWard!==s.wards.findIndex(w=>w.name===b.ward)||!occupiesCommercialSite(s,b))throw Error('Need a locally present controlling owner of an operating premise');
 const site=s.propertySites.sites.find(x=>x.ward===b.ward&&x.occupant===b.id);
 if(site.project||site.level!==b.asset.level)throw Error('Premise has existing works or unmatched level');
 return site;
}
export function prepareVentureExpansion(s,p,line){
 const [cmd,arg,extra]=line.trim().split(/\s+/),b=s.firms[Number(arg)];
 if(cmd!=='expand'||!/^\d+$/.test(arg??'')||extra||!live(s,p)||forced(p)||isOccupied(p,clockUnits(s)))throw Error('Choose an available local venture expansion');
 const site=ownedLocalSite(s,p,b);
 constructionQuote(s,b,'expand',p);
 return {action:'ventureexpand',firm:b.id,siteId:site.id,owner:p.id,level:b.asset.level,ward:p.locationWard,units:actionUnits('expand')};
}
export function finishVentureExpansion(s,p,a){
 if(a.action!=='ventureexpand'||!live(s,p)||p.schedule?.current!==a||a.until!==clockUnits(s)||a.until-a.start!==actionUnits('expand')||p.id!==a.owner||p.locationWard!==a.ward)return null;
 const b=s.firms[a.firm];
 // A valid reservation does not guarantee completion: revalidate title,
 // premises, current level, cash and physical materials at actual completion.
 try{
  const site=ownedLocalSite(s,p,b);
  if(site.id!==a.siteId||b.asset.level!==a.level)return null;
  constructionQuote(s,b,'expand',p);
 }catch{return null;}
 const firmCashBefore=b.cash,ownerCashBefore=p.cash;
 const f=commission(s,b,'expand',p);
 syncPropertySites(s);
 return p.lastVentureExpansion={firm:b.id,siteId:a.siteId,contract:f.id,week:s.week,unit:clockUnits(s),cost:f.construction.materialsPaid+f.construction.escrow,materials:f.construction.materials,crew:f.capacityWorkers,workerDays:f.construction.remainingDays,firmCashBefore,firmCashAfter:b.cash,ownerCashBefore,ownerCashAfter:p.cash};
}
