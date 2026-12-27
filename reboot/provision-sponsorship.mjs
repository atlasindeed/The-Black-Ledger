import {disposition} from './disposition.mjs';
// Direct family support used by the weekly household shopping settlement.
export function directProvisionKin(s,consumer){
 const ids=consumer.age<18?(consumer.parents||[]):[consumer.partner,...(consumer.age>=65?consumer.children||[]:[])].filter(id=>id!=null);
 return ids.map(id=>s.people[id]);
}
export function eligibleDirectProvisionSponsor(s,payer){
 return !!payer&&!payer.dead&&!payer.departed&&payer.id!==s.playerId&&payer.cash>=8;
}
export function directProvisionSponsor(s,consumer){
 return directProvisionKin(s,consumer).find(payer=>eligibleDirectProvisionSponsor(s,payer));
}
export function remoteCoreSponsor(s,payer,consumer){
 return !consumer.rep&&s.people[consumer.id]===consumer&&s.people[payer.id]===payer&&payer!==consumer&&(consumer.age<18||consumer.cash<4)&&directProvisionSponsor(s,consumer)===payer;
}

// The existing voluntary low-reserve family decision is shared by single
// and independently consenting joint contributions.
export function emergencyProvisionWilling(p,repeated){
 const d=disposition(p),greedLimit=repeated ? .72 : .6,savingsLimit=repeated ? .82 : .7;
 return d.virtue==='charity'||d.virtue==='mercy'||(d.traits.greed<greedLimit&&d.tastes.savings<savingsLimit);
}
