// Candidate shared funded physical production from completed real work,
// reusing existing inventory and weekly payroll. No special player allocation.
import {readFileSync} from 'node:fs';
import {employmentIdentity} from './employment.mjs';
import {clockUnits} from './action-time.mjs';
const definitions=JSON.parse(readFileSync(new URL('./timed-production-catalog.json',import.meta.url),'utf8'));
const positive=x=>Number.isSafeInteger(x)&&x>0;
for(const t of definitions)if(!t.id||!t.market||!t.input||!t.output?.item||!['stock','provisions'].includes(t.output.store)||t.output.store==='provisions'&&t.output.item!=='bread'||t.output.store==='stock'&&t.output.item===t.input||![t.inputUnits,t.outputUnits,t.minimumWorkUnits,t.replenishBelow].every(positive))throw Error('Invalid timed production template');
const outputCount=(b,o)=>o.store==='provisions'?(b.loaves||0):(b.stock[o.item]||0);
function addOutput(b,o,units){
 if(o.store==='provisions')b.loaves=(b.loaves||0)+units;
 else b.stock[o.item]=(b.stock[o.item]||0)+units;
}
export function settleTimedProduction(s,p,activity){
 if(p.dead||p.departed||p.schedule?.current!==activity||activity.action!=='work'||!Number.isSafeInteger(activity.firm)||!Number.isSafeInteger(activity.start)||!Number.isSafeInteger(activity.until)||activity.until!==clockUnits(s)||activity.until-activity.start<=0)return null;
 const b=s.firms[activity.firm],t=b&&definitions.find(d=>d.market===b.market);
 if(!b||b.closed||!t||activity.until-activity.start<t.minimumWorkUnits||p.locationWard!==s.wards.findIndex(w=>w.name===b.ward))return null;
 const employment=employmentIdentity(s,p);
 if(!activity.executed&&b.owner!==p.id&&(!employment?.active||employment.scheduleKey!==b.id))return null;
 if(b.timedProduction?.completionUnit===activity.until&&b.timedProduction.actors.includes(p.id))return null;
 if(outputCount(b,t.output)>=t.replenishBelow||(b.stock[t.input]||0)<t.inputUnits)return null;
 if(t.output.store==='stock'&&Object.values(b.stock).reduce((a,v)=>a+v,0)-t.inputUnits+t.outputUnits>b.capacity)return null;
 // This is extra funded household batch from previously purchased raw stock;
 // no sale or wage is created. The ordinary pay and purchase paths settle them.
 b.stock[t.input]-=t.inputUnits;addOutput(b,t.output,t.outputUnits);
 const record={week:s.week,unit:clockUnits(s),actor:p.id,firm:b.id,template:t.id,input:t.input,inputUnits:t.inputUnits,output:t.output.item,outputUnits:t.outputUnits};
 b.timedProduction??={total:0,input:0,last:null,completionUnit:-1,actors:[]};
 if(b.timedProduction.completionUnit!==activity.until){b.timedProduction.completionUnit=activity.until;b.timedProduction.actors=[];}
 b.timedProduction.actors.push(p.id);b.timedProduction.total+=t.outputUnits;b.timedProduction.input+=t.inputUnits;b.timedProduction.last=record;
 return record;
}
