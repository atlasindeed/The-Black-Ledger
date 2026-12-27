import {emergencyProvisionWilling} from './provision-sponsorship.mjs';
import {pay} from './market.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
// Two independent, actual local parents may jointly fund one known unmet
// child's purchase. This is an earmarked single transaction, no pooled wallet.
export function proposeJointFamilyProvision(s,child,ward,price){
 const prior=child.wardProvision;
 if(s.jointFamilyProvision!==true||!alive(child)||s.people[child.id]!==child||child.rep||child.age>=18||child.id===s.playerId||child.homeWard!==ward||child.locationWard!==ward||prior?.week!==s.week-1||prior.ward!==ward||prior.fulfilled||!Number.isSafeInteger(price)||price<1||child.cash>=price)return null;
 const remaining=price-child.cash;if(remaining<2)return null;
 const parents=[...new Set(child.parents||[])].map(id=>s.people[id]).filter(q=>alive(q)&&q.age>=18&&!q.rep&&q.id!==s.playerId&&!q.sick&&q.children?.includes(child.id)&&q.homeWard===ward&&q.locationWard===ward&&q.wardProvision?.week===s.week&&q.wardProvision.fulfilled&&!q.hungry&&!q.estrangedFrom?.includes(child.id)&&!child.estrangedFrom?.includes(q.id)&&q.lastJointProvisionGiven?.week!==s.week&&q.cash>0&&q.cash<price);
 // Each parent independently chooses under the previously established
 // voluntary emergency-support disposition, before the allocation exists.
 if(parents.length!==2||!parents.every(q=>emergencyProvisionWilling(q,true)&&!(q.children||[]).map(id=>s.people[id]).some(c=>alive(c)&&c.age<18&&c.id!==child.id&&(c.wardProvision?.week!==s.week||!c.wardProvision.fulfilled||c.hungry)))||parents[0].cash+parents[1].cash<remaining)return null;
 const [a,b]=parents,first=Math.max(1,remaining-b.cash,Math.min(a.cash,Math.ceil(remaining/2))),second=remaining-first;
 if(first> a.cash||second<1||second>b.cash)return null;
 return {week:s.week,ward,recipient:child.id,needWeek:prior.week,price,ownFunds:child.cash,contributions:[{person:a.id,amount:first,cashBefore:a.cash,consent:{week:s.week,kind:'voluntary parent provision'}},{person:b.id,amount:second,cashBefore:b.cash,consent:{week:s.week,kind:'voluntary parent provision'}}]};
}
// Revalidate the participants immediately before transferring exactly the
// earmarked amount. The existing ward purchase consumes the funded balance.
export function fundJointFamilyProvision(s,child,proposal){
 const current=proposeJointFamilyProvision(s,child,proposal.ward,proposal.price);
 if(!current||JSON.stringify(current)!==JSON.stringify(proposal))throw Error('Joint family provision consent or funds changed');
 for(const c of proposal.contributions){
  const q=s.people[c.person];pay(q,child,c.amount,'joint family provision contribution');c.cashAfter=q.cash;
 }
 if(child.cash!==proposal.price)throw Error('Joint provision funding does not match actual price');
 return proposal;
}
export function recordJointFamilyProvision(s,child,proposal,paid,source){
 if(proposal.recipient!==child.id||proposal.week!==s.week||paid!==proposal.price||child.cash!==0||!['local','region'].includes(source))throw Error('Joint contribution requires one actual funded meal');
 const result={...proposal,paid,source};
 for(const c of proposal.contributions){s.people[c.person].lastJointProvisionGiven={week:s.week,ward:proposal.ward,recipient:child.id,amount:c.amount,consent:c.consent};}
 return result;
}
