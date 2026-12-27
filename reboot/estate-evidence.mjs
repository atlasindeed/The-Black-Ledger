import {personalFirmTitle} from './title-holder.mjs';
// Immutable, factual probate evidence. No inheritance policy or transfer is performed here.
const uniq=a=>[...new Set(a)];
const ids=a=>[...(a||[])];
const personFacts=p=>({id:p.id,name:p.name,birthSurname:p.birthSurname??p.surname??null,age:p.age,dead:p.dead??null,departed:p.departed??null,parents:ids(p.parents),biologicalParents:ids(p.biologicalParents),adopted:!!p.adopted});
export function captureEstate(s,p,{mode,heir,successor=null}){
  if(!['detailed','background'].includes(mode))throw Error('Unknown probate route');
  const candidates=s.people.filter(q=>q&&q.id!==p.id&&(
    p.children?.includes(q.id)||q.parents?.includes(p.id)||q.biologicalParents?.includes(p.id)||
    q.id===p.partner||p.marriages?.includes(q.id)||q.parents?.some(id=>p.parents?.includes(id))||q.id===heir?.id));
  const legalChildren=ids(p.children),legalParents=ids(p.parents),married=ids(p.marriages),spouse=p.partner??null;
  const estate={cash:p.cash??0,debt:p.debt??0,bankDebt:p.bankDebt??0,tableDebt:Object.entries(p.tableDebt??{}).map(([firm,amount])=>({firm,amount})),firmHoldings:(s.firms??[]).filter(b=>personalFirmTitle(s,b,p)).map(b=>({firm:b.id,name:b.name,owner:b.owner===p.id,shares:b.shares?.[p.id]??0,corporate:!!b.corporate}))};
  estate.industryHoldings=(s.industry?.facilities??[]).filter(f=>f.owner===p.id||f.shares?.[p.id]!=null).map(f=>({facility:f.id,name:f.name,chain:f.chain,owner:f.owner===p.id,controller:f.owner,shares:f.shares?.[p.id]??0}));
  if(s.bank?.savings?.accounts[p.id]?.balance)estate.savings=s.bank.savings.accounts[p.id].balance;
  const transit=(s.transport?.routes??[]).filter(r=>r.shares?.[p.id]!=null).map(r=>({route:r.id,shares:r.shares[p.id]}));if(transit.length)estate.transitHoldings=transit;
  if(p.durables?.length)estate.possessions=p.durables.map(x=>({id:x.id,item:x.item,type:x.type,holder:x.holder}));
  const snapshot={id:'estate:'+p.id+':'+s.week,week:s.week,unit:s.clock?.units??null,mode,subject:personFacts(p),legalChildren,legalParents,married,spouse,excluded:ids(p.excludedChildren),candidates:candidates.map(personFacts),estate,settlement:{recipient:heir?.id??null,playerSuccessor:successor?.id??null}};
  if(s.corporateTitleCustodyPolicy===true){const offices=(s.firms??[]).filter(b=>b.corporate&&(b.owner===p.id||b.shares?.[p.id]!=null)).map(b=>({firm:b.id,organization:b.org,representative:p.id,beneficialAccount:'organization'}));if(offices.length)snapshot.corporateRepresentations=offices;}
  return snapshot;
}
export function archiveEstate(s,snapshot,{cause,transferredCash,transferredDebt=null,unclaimedPossessions=[],custody=null,unclaimedSavings=0,industryTransfers}={}){
  s.estateRegistry??=[];
  if(s.estateRegistry.some(x=>x.id===snapshot.id))throw Error('Probate record already settled');
  // Capture only after successful underlying transfers; no balancing money is introduced.
  snapshot.cause=cause;snapshot.settlement.transferredCash=transferredCash;
  snapshot.settlement.transferredDebt=transferredDebt;
  if(unclaimedPossessions.length)snapshot.settlement.unclaimedPossessions=unclaimedPossessions;
  if(custody){snapshot.settlement.custody=custody;snapshot.settlement.unclaimedSavings=unclaimedSavings;}
  if(industryTransfers!==undefined)snapshot.settlement.industryTransfers=industryTransfers.map(r=>({...r}));
  s.estateRegistry.push(snapshot);
  return snapshot;
}
export const estateRegistry=s=>s.estateRegistry??[];
export function probateRelationship(e,q){
  if(e.legalChildren.includes(q.id))return q.adopted?'adopted child':'legal child';
  if(q.id===e.spouse)return 'current spouse';
  if(q.parents.some(id=>e.legalParents.includes(id)))return 'legal sibling';
  if(q.biologicalParents.includes(e.subject.id))return 'biological child, not legal child';
  if(e.married.includes(q.id))return 'former spouse';
  return 'other relation';
}
export const eligibleRelation=(e,q)=>['legal child','adopted child','current spouse','legal sibling'].includes(probateRelationship(e,q))&&!q.dead&&!q.departed&&(e.mode==='background'||!e.excluded.includes(q.id));

// Control succession and the actual estate recipient can be different people.
// Keep historic participant names from the settlement's own recorded facts.
export function playerSuccessionText(successorName,recipientName,sameRecipient,custody){
  if(sameRecipient)return successorName+" inherited the family estate and is now the player character";
  const outcome=recipientName?"The estate settlement named "+recipientName+" as recipient":custody==='town'?"The unclaimed estate entered town custody":"No separate estate recipient was recorded";
  return successorName+" is now the player character. "+outcome;
}
