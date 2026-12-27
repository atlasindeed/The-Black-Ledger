import {centralApproachPhysicalSpurs} from './central-approach.mjs';
import {WORK_DAYS_PER_WEEK} from './action-time.mjs';
// Approved empty municipal land, not an inferred title on opening housing or
// infrastructure. The municipal freehold is retained; paid exclusive building
// right is explicit and becomes the completed premise's title at first use.
export const COMMERCIAL_SHELL={cost:160,materials:8,weeks:4,crew:2,dayRate:2};
const definitions=[{id:'development:4:01',siteId:'site:4:development-01',buildingId:'building:4:development-01',ward:4,slot:8,owner:'municipality',price:40,template:'commercial_row',center:{x:82,y:-62},bounds:{minX:78.5,maxX:85.5,minY:-68,maxY:-56},frontage:{x:82,y:-56},frontageId:'ward:4:development-frontage:01',streetNodeId:'ward:4:junction',rotation:180}];
const overlap=(a,b,pad=0)=>Math.min(a.maxX+pad,b.maxX)>Math.max(a.minX-pad,b.minX)&&Math.min(a.maxY+pad,b.maxY)>Math.max(a.minY-pad,b.minY);
const intersects=(a,b,q,pad=0)=>{let t0=0,t1=1;const dx=b.x-a.x,dy=b.y-a.y;for(const [p,d]of [[-dx,a.x-q.minX+pad],[dx,q.maxX+pad-a.x],[-dy,a.y-q.minY+pad],[dy,q.maxY+pad-a.y]]){if(Math.abs(p)<1e-10){if(d<0)return false;}else{const t=d/p;if(p<0)t0=Math.max(t0,t);else t1=Math.min(t1,t);if(t0>t1)return false;}}return true;};
export function validDevelopmentGeometry(s,p){
 const g=s.spatialLayout,n=g?.nodes[p.streetNodeId],b=p.bounds;
 if(!g||!n||n.ward!==p.ward||!['intersection','street','gateway'].includes(n.kind)||g.plots[p.siteId]||g.nodes[p.frontageId]||s.propertySites.sites.some(x=>x.id===p.siteId||x.buildingId===p.buildingId)||!Object.values(b).every(Number.isFinite)||b.minX>=b.maxX||b.minY>=b.maxY)return false;
 if(b.minX<-151||b.maxX>140||b.minY<-89||b.maxY>149||!(b.minY>10||b.maxY<-10)||(g.wards[p.ward].center.y>0)!==(p.center.y>0))return false;
 const onFrontage=(p.frontage.x===b.minX||p.frontage.x===b.maxX)&&p.frontage.y>=b.minY&&p.frontage.y<=b.maxY||(p.frontage.y===b.minY||p.frontage.y===b.maxY)&&p.frontage.x>=b.minX&&p.frontage.x<=b.maxX;
 if(p.center.x!==(b.minX+b.maxX)/2||p.center.y!==(b.minY+b.maxY)/2||!onFrontage)return false;
 const distance=Math.hypot(p.frontage.x-n.x,p.frontage.y-n.y);if(distance<=0||distance>12)return false;
 const boxes=[...Object.values(g.plots),...(s.openingHousing?.buildings??[]),...(s.openingInfrastructure?.sites??[])].map(q=>q.bounds);
 const roads=[...Object.values(g.edges).map(e=>e.polyline),...centralApproachPhysicalSpurs(s)];
 const edges=roads.flatMap(p=>p.slice(1).map((c,i)=>[p[i],c]));
 return !boxes.some(q=>overlap(b,q,.5)||intersects(p.frontage,n,q,.3))&&!edges.some(([a,c])=>intersects(a,c,b,3.6));
}
export function enableDevelopmentParcels(s){
 if(s.week!==1||!s.premiseWorld?.enabled||!s.openingHousing||!s.openingInfrastructure||s.developmentParcels)throw Error('Development parcel approval is new campaign only');
 const parcels=definitions.map(p=>({...structuredClone(p),status:'offered',project:null,grant:null}));
 if(!parcels.every((p,i)=>validDevelopmentGeometry(s,p)&&parcels.slice(i+1).every(q=>q.id!==p.id&&q.siteId!==p.siteId&&q.buildingId!==p.buildingId&&q.frontageId!==p.frontageId&&!overlap(p.bounds,q.bounds,.5))))throw Error('Approved development geometry does not fit this opening');
 s.developmentParcels={schema:1,parcels};return s.developmentParcels;
}
export const developmentParcel=(s,id)=>s.developmentParcels?.parcels.find(p=>p.id===id)??null;
export function developmentHolder(s,site){
 const d=site?.development;if(!d||d.released||d.assignedFirm!=null)return null;
 const f=s.industry.facilities[d.contract];return f?.construction?.completed!=null?f.owner:null;
}
export function completeDevelopmentShell(s,parcel,f){
 const evidence=f.construction,plan=COMMERCIAL_SHELL,days=plan.weeks*plan.crew*WORK_DAYS_PER_WEEK,escrow=days*plan.dayRate,payments=evidence.payments??[];
 const verified=evidence.parcel===parcel.id&&evidence.kind==='commercial-shell'&&evidence.materials===plan.materials&&evidence.materialsPaid===plan.materials*10&&evidence.escrow===escrow&&evidence.paid===escrow&&evidence.refunded===0&&evidence.workerDays===days&&evidence.remainingDays===0&&f.cash===0&&payments.reduce((n,x)=>n+x.days,0)===days&&payments.reduce((n,x)=>n+x.wage,0)===escrow&&payments.every(x=>s.people[x.person]?.name&&Number.isInteger(x.days)&&x.days>0&&x.days<=WORK_DAYS_PER_WEEK&&x.units===x.days*32&&x.wage===x.days*plan.dayRate)&&new Set(payments.map(x=>x.week+':'+x.person)).size===payments.length;
 if(!verified||!validDevelopmentGeometry(s,parcel)||parcel.project?.contract!==f.id||parcel.status!=='building')return false;
 const g=s.spatialLayout,n=g.nodes[parcel.streetNodeId],a={...parcel.frontage,id:parcel.frontageId,ward:parcel.ward,kind:'frontage'};
 const edgeId=[n.id,a.id].sort().join('|');
 if(g.edges[edgeId])return false;
 g.nodes[a.id]=a;g.edges[edgeId]={id:edgeId,from:a.id,to:n.id,kind:'frontage-access',polyline:[{x:a.x,y:a.y},{x:n.x,y:n.y}],length:Math.hypot(a.x-n.x,a.y-n.y),crossing:null};
 g.plots[parcel.siteId]={siteId:parcel.siteId,buildingId:parcel.buildingId,ward:parcel.ward,slot:parcel.slot,template:parcel.template,center:{...parcel.center},bounds:{...parcel.bounds},frontageId:a.id,streetNodeId:n.id,rotation:parcel.rotation};
 s.propertySites.sites.push({id:parcel.siteId,buildingId:parcel.buildingId,ward:s.wards[parcel.ward].name,slot:parcel.slot,level:1,occupant:null,project:null,revision:1,transitions:[{week:s.week,kind:'shell-completed',firm:null,contract:f.id}],development:{parcel:parcel.id,contract:f.id,assignedFirm:null}});
 parcel.status='completed';parcel.completed=s.week;parcel.project=null;return true;
}
