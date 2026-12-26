// Contemporaneous appraisal exercise. Choice of firms uses only information
// known on appraisal day; their actual subsequent distributions stay sealed.
import {lotView,gradeAppraisal} from './appraisal.mjs';
const COUNT=3;
export function comparisons(list){
 const byWeek=new Map();
 for(const lot of list){const group=byWeek.get(lot.week)??[];group.push(lot);byWeek.set(lot.week,group);}
 return [...byWeek.entries()].filter(([,group])=>group.length>=COUNT).map(([week,group])=>{
  // Prefer distinct recorded trades, breaking remaining ties by stable ID.
  // Never select by future return or any later state.
  const sorted=[...group].sort((a,b)=>a.firm.id-b.firm.id),chosen=[],trades=new Set();
  for(const lot of sorted){if(trades.has(lot.firm.market))continue;chosen.push(lot);trades.add(lot.firm.market);if(chosen.length===COUNT)break;}
  for(const lot of sorted){if(chosen.length===COUNT)break;if(!chosen.includes(lot))chosen.push(lot);}
  return {id:'comparison:'+week,week,lots:chosen};
 });
}
function summary(lot){
 const v=lotView(lot),sum=o=>Object.values(o??{}).reduce((n,x)=>n+x,0);
 return {id:v.id,name:v.name,trade:lot.firm.market,cash:lot.firm.cash,staff:v.staff.length,repairDebt:lot.firm.repairDebt,rent:lot.firm.rent,
  receipts:v.past.reduce((n,x)=>n+sum(x.received),0),expenses:v.past.reduce((n,x)=>n+sum(x.spent),0),distributions:v.past.reduce((n,x)=>n+(x.spent.dividend??0),0)};
}
export function comparisonView(group){
 return {id:group.id,week:group.week,horizon:13,lots:group.lots.map(lotView),comparison:group.lots.map(summary),method:'Estimate actual whole-firm distributions for each firm over the same next thirteen recorded weeks. Estimates imply an ordering, including ties. This is not purchase price, wagering or investment advice.'};
}
export function gradeComparison(group,estimates){
 if(!Array.isArray(estimates)||estimates.length!==group.lots.length||new Set(estimates.map(x=>x?.id)).size!==group.lots.length||!estimates.every(x=>group.lots.some(l=>l.id===x?.id)&&Number.isSafeInteger(x.bid)&&x.bid>=0&&x.bid<=10000000))throw Error('Record one whole-pence estimate for each different dossier');
 const grades=group.lots.map(lot=>({name:lot.firm.name,...gradeAppraisal(lot,estimates.find(e=>e.id===lot.id).bid)}));
 const pairs=[];
 for(let i=0;i<grades.length;i++)for(let j=i+1;j<grades.length;j++){
  const a=grades[i],b=grades[j],estimated=Math.sign(a.bid-b.bid),actual=Math.sign(a.realized-b.realized);
  pairs.push({first:a.id,second:b.id,firstName:a.name,secondName:b.name,estimated,actual,correct:estimated===actual});
 }
 return {id:group.id,week:group.week,throughWeek:group.week+13,grades,pairs,correctPairs:pairs.filter(p=>p.correct).length,totalPairs:pairs.length,
  meanScore:Math.round(grades.reduce((n,g)=>n+g.score,0)/grades.length),totalAbsoluteError:grades.reduce((n,g)=>n+g.absoluteError,0),
  estimatedOrder:[...grades].sort((a,b)=>b.bid-a.bid).map(g=>({id:g.id,name:g.name,bid:g.bid})),
  actualOrder:[...grades].sort((a,b)=>b.realized-a.realized).map(g=>({id:g.id,name:g.name,realized:g.realized})),
  method:'Pairwise rank credit requires correct ordering or correct equality. The mean appraisal score uses the original single-lot rubric.'};
}
