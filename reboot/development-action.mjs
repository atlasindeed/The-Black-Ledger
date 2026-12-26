// Local public approved development offer; same actor reservation for humans
// and NPCs. No shell or firm at payment time. No automatic recruitment policy.
import {actionUnits,clockUnits,forced,isOccupied} from './action-time.mjs';
import {developmentParcel,validDevelopmentGeometry,COMMERCIAL_SHELL} from './development-parcels.mjs';
import {commissionDevelopment} from './property.mjs';
import {event} from './actor-records.mjs';
export const DEVELOPMENT_COMMANDS=new Set(['readdevelopment','builddevelopment']);
const available=(s,p)=>s.people[p?.id]===p&&p.rep&&!p.dead&&!p.departed&&p.age>=18&&!p.sick&&!(p.restrictedUntil>clockUnits(s));
const offers=(s,p)=>s.developmentParcels?.parcels.filter(q=>q.ward===p.locationWard&&q.status==='offered'&&q.owner==='municipality'&&validDevelopmentGeometry(s,q))??[];
const quote=(s,p)=>({id:p.id,ward:p.ward,week:s.week,owner:p.owner,price:p.price,constructionCost:COMMERCIAL_SHELL.cost,materials:COMMERCIAL_SHELL.materials});
function entitled(s,p,q){const n=p.knownDevelopment?.[q?.id];return q&&offers(s,p).includes(q)&&n?.week===s.week&&n.ward===p.locationWard&&n.price===q.price&&n.owner===q.owner&&n.constructionCost===COMMERCIAL_SHELL.cost&&p.cash>=q.price+COMMERCIAL_SHELL.cost&&(s.region.stock.timber||0)>=COMMERCIAL_SHELL.materials;}
export function prepareDevelopment(s,p,line){const [action,id,extra]=line.trim().split(/\s+/),q=developmentParcel(s,id);
 if(!s.developmentParcels||!DEVELOPMENT_COMMANDS.has(action)||extra||!available(s,p)||forced(p)||isOccupied(p,clockUnits(s))||!q||q.ward!==p.locationWard||!offers(s,p).includes(q))throw Error('Visit an approved local municipal development offer');
 if(action==='builddevelopment'&&!entitled(s,p,q))throw Error('Need current acquired local quote, actual cash and materials');
 return {action,parcel:q.id,ward:q.ward,units:actionUnits(action)};
}
export function finishDevelopment(s,p,a){
 if(!DEVELOPMENT_COMMANDS.has(a.action)||!available(s,p)||p.locationWard!==a.ward||p.schedule?.current!==a||a.until!==clockUnits(s)||a.until-a.start!==actionUnits(a.action))return null;
 const q=developmentParcel(s,a.parcel);if(!offers(s,p).includes(q))return null;
 if(a.action==='readdevelopment'){const n=quote(s,q);(p.knownDevelopment??={})[q.id]=n;event(s,p.name+' observed a local development offer','development observation',[p.id],n);return n;}
 if(!entitled(s,p,q))return null;
 const f=commissionDevelopment(s,p,q);p.lastDevelopment={parcel:q.id,contract:f.id,unit:clockUnits(s),week:s.week,price:q.price,cost:COMMERCIAL_SHELL.cost};return p.lastDevelopment;
}
