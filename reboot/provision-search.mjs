import {clockUnits,actionUnits,forced,isOccupied} from './action-time.mjs';
import {homeWard} from './mobility.mjs';
import {provisionBakery,nearbyStaples} from './provisions.mjs';
import {ownedProvisionOffers} from './industry.mjs';
import {recordProvisionSearch} from './provision-demand.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
function localNeed(s,p){
 if(!alive(p)||s.people[p.id]!==p||!p.rep||p.age<18||p.sick||p.restrictedUntil>clockUnits(s)||!p.hungry||p.cash<4||p.foodStock>0||p.lastProvisionSearch?.week===s.week||p.wardProvision?.week===s.week&&p.wardProvision.fulfilled)return false;
 const b=provisionBakery(s,p);return !(b&&!b.closed&&b.loaves>0)&&!nearbyStaples(s,p).length&&!ownedProvisionOffers(s,p).length;
}
export function prepareProvisionSearch(s,p,line='searchprovision'){
 if(line.trim()!=='searchprovision'||!localNeed(s,p)||forced(p)||isOccupied(p,clockUnits(s)))throw Error('Need an available adult with a funded unmet local provision search');
 return {action:'searchprovision',ward:p.locationWard??homeWard(s,p),units:actionUnits('searchprovision')};
}
export function chooseProvisionSearch(s,p){
 if(!localNeed(s,p)||forced(p)||isOccupied(p,clockUnits(s)))return null;
 return prepareProvisionSearch(s,p);
}
export function finishProvisionSearch(s,p,activity){
 if(p.schedule?.current!==activity||activity.action!=='searchprovision'||activity.until!==clockUnits(s)||activity.until-activity.start!==actionUnits('searchprovision')||p.locationWard!==activity.ward||!localNeed(s,p))return null;
 return recordProvisionSearch(s,p,activity.ward,clockUnits(s));
}

export function provisionSearchView(s,p){
 const ward=p.locationWard??homeWard(s,p),r=s.wards[ward]?.provisionSearchPublished;
 const actor={...p,schedule:p.schedule?{...p.schedule}:undefined};
 return {available:localNeed(s,p)&&!forced(actor)&&!isOccupied(p,clockUnits(s)),last:p.lastProvisionSearch?{...p.lastProvisionSearch}:null,local_bulletin:r?.week===s.week-1?{ward,week:r.week,count:r.count}:null};
}
