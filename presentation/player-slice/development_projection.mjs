// Observer-entitled authored parcel diagram and own recorded works only.
// No developer art-frame export, private foreign owner/account/worker facts,
// remote offer discovery, or inferred location of the actor within a plot.
import {validDevelopmentGeometry,COMMERCIAL_SHELL} from '../../reboot/development-parcels.mjs';
const geometry=q=>({ward:q.ward,center:{x:q.center.x,y:q.center.y},bounds:{minX:q.bounds.minX,maxX:q.bounds.maxX,minY:q.bounds.minY,maxY:q.bounds.maxY},template:q.template,rotation:q.rotation});
const int=n=>Number.isSafeInteger(n)&&n>=0;
const recorded=(s,p,kind,q,f)=>s.events?.some(e=>e[2]?.kind===kind&&e[2]?.actors?.includes(p.id)&&e[2]?.parcel===q.id&&e[2]?.contract===f.id);
export function developmentProjection(s,p){
 if(s.people[p?.id]!==p||p.dead||p.departed||!s.developmentParcels?.parcels)return [];
 const view=[];
 for(const q of s.developmentParcels.parcels){
  const n=p.knownDevelopment?.[q.id];
  // Quote permits the authored plot footprint only when the acquired local
  // offer is still current and valid in this ward. Absence never explains
  // what happened to a stale, distant or other person's offer.
  if(q.status==='offered'&&q.owner==='municipality'&&q.ward===p.locationWard&&n?.week===s.week&&n.ward===q.ward&&n.id===q.id&&n.owner===q.owner&&n.price===q.price&&n.constructionCost===COMMERCIAL_SHELL.cost&&n.materials===COMMERCIAL_SHELL.materials&&validDevelopmentGeometry(s,q)){
   view.push({parcelId:q.id,...geometry(q),stage:'quoted-empty',source:'Current acquired local municipal quote',registered:false,quote:{week:n.week,price:n.price,constructionCost:n.constructionCost,materials:n.materials}});
   continue;
  }
  const f=s.industry?.facilities?.[q.grant?.contract],c=f?.construction;
  // Only the actor whose actual owned commission has its own recorded event.
  // We do not infer rights from being a worker, neighbor or remembered quote.
  if(!f||f.owner!==p.id||q.grant.holderAtPurchase!==p.id||f.chain!=='construction'||f.ward!==q.ward||c?.kind!=='commercial-shell'||c.parcel!==q.id||!recorded(s,p,'project',q,f))continue;
  if(q.status==='building'&&q.project?.contract===f.id&&!f.closed&&c.completed==null&&int(c.workerDays)&&int(c.remainingDays)&&c.remainingDays>0&&validDevelopmentGeometry(s,q)){
   view.push({parcelId:q.id,...geometry(q),stage:'own-funded-works',source:'Own funded commission record',registered:false,progress:{commissionedWeek:c.commissioned,workerDays:c.workerDays,remainingDays:c.remainingDays}});
  }else if(q.status==='completed'&&f.closed&&int(c.completed)&&c.completed===q.completed&&c.remainingDays===0&&recorded(s,p,'construction',q,f)){
   const site=s.propertySites?.sites.find(x=>x.id===q.siteId&&x.buildingId===q.buildingId&&x.development?.parcel===q.id&&x.development?.contract===f.id&&x.transitions?.some(t=>t.kind==='shell-completed'&&t.week===c.completed&&t.contract===f.id));
   const plot=s.spatialLayout?.plots?.[q.siteId];
   if(site&&plot?.buildingId===site.buildingId){
    // This is historical completion evidence, not a claim of current title,
    // vacancy, tenancy or that the base shell artwork still matches its level.
    view.push({parcelId:q.id,siteId:site.id,...geometry(plot),stage:'own-recorded-completion',source:'Own recorded shell completion',registered:true,completedWeek:c.completed});
   }
  }
 }
 return view;
}
