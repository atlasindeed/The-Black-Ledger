import {evidenceDocument,readerEvidence} from '../reboot/evidence-view.mjs';
import {estateRegistry, probateRelationship, eligibleRelation} from '../reboot/estate-evidence.mjs';
const money=n=>Number(n).toLocaleString('en-GB')+'d';
const sort=(a,b)=>a.name.localeCompare(b.name)||a.id-b.id;
export const policyText={
 detailed:'For a detailed estate, the listed adult children are considered oldest first (equal ages: lower register number first), then the current spouse, then legal siblings oldest first (equal ages: lower register number first). Disinherited claimants, deceased people and those outside Blackwater are excluded. Any living eligible minor is considered only after all eligible adults. Player control passes to the oldest living adult legal child. A recorded exclusion bars that child from inheriting the estate, not from continuing the family story. If no relative qualifies, an outside custodian may receive the assets. This is Blackwater’s fictional code, not historical or current legal advice.',
 background:'The annual background registry considers legal children oldest first (equal ages: lower register number first), then the current spouse, then legal siblings oldest first (equal ages: lower register number first). Deceased people and those outside Blackwater are excluded. In this older annual route, adult preference and explicit disinheritance checks are not applied; if nobody qualifies, the municipal estate account receives the cash. This is the simulation’s recorded rule, not historical or current legal advice.'
};
const role=(e,q)=>probateRelationship(e,q);
export function playableCases(s){
  return estateRegistry(s).filter(e=>{
    const heir=e.candidates.find(q=>q.id===e.settlement.recipient);
    return heir&&eligibleRelation(e,heir)&&e.candidates.length>=2&&e.settlement.transferredCash>0&&e.settlement.playerSuccessor==null&&e.candidates.some(q=>q.id!==heir.id&&rivalReason(e,heir,q)!=null);
  }).sort((a,b)=>a.week-b.week||a.subject.id-b.subject.id);
}
export function caseSummary(e){
  const assetInterests=e.estate.firmHoldings.length+(e.estate.industryHoldings?.length??0), complicationCount=e.candidates.filter(q=>q.adopted||q.dead!=null||q.departed!=null||e.excluded.includes(q.id)||e.married.includes(q.id)&&q.id!==e.spouse).length;
  const complexityScore=e.candidates.length+complicationCount*2+Math.min(assetInterests,2);
  return {id:e.id,name:e.subject.name,week:e.week,ward:'Blackwater',candidates:e.candidates.length,mode:e.mode,amount:e.estate.cash,assetInterests,notable:e.estate.cash>=100||assetInterests>0,complexityScore,complexity:complexityScore>=8?'Complex':complexityScore>=5?'Intermediate':'Introductory'};
}
const ident=q=>({id:q.id,name:q.name,birthSurname:q.birthSurname});
function document(id,title,source,rows){return {id,title,source,rows};}
const status=q=>q.dead!=null?'Deceased by settlement (week '+q.dead+')':q.departed!=null?'Outside Blackwater (departure week '+q.departed+')':'Living and resident at settlement';
export function caseDocuments(e){
 const candidates=[...e.candidates].sort(sort),names=new Map(candidates.map(q=>[q.id,q.name]));
 const list=a=>a.length?a.map(id=>names.get(id)||'Registry no. '+id).join('; '):'None recorded';
 const docs=[
   document('docket','Probate docket','Probate clerk, week '+e.week,[['Estate',e.subject.name],['Registry number',e.subject.id],['Deceased age',e.subject.age],['Date','Week '+e.week],['Register route',e.mode==='detailed'?'Detailed estate':'Annual estate'],['Death as recorded',e.cause??'Not recorded']]),
   document('civil','Civil & family register','Family ledger at estate opening',[['Registered children',list(e.legalChildren)],['Current spouse',e.spouse==null?'None recorded':list([e.spouse])],['Prior marriage records',list(e.married)],['Deceased legal parent references',list(e.legalParents)]]),
   document('restrictions','Notice of estate exclusions','Estate file at death',[['Recorded exclusions',list(e.excluded)],['Effect',e.mode==='detailed'?'Apply under the detailed estate rule.':'Recorded for reference. Not part of this annual route’s eligibility rule.']]),
   document('accounts','Account inventory','Cash and obligations at death',[['Cash held',money(e.estate.cash)],['Recorded personal debt',money(e.estate.debt)],['Bank debt included in personal ledger',money(e.estate.bankDebt)],['Venue account obligations',e.estate.tableDebt.length?e.estate.tableDebt.map(x=>'Account '+x.firm+': '+money(x.amount)).join('; '):'None recorded'],['Physical firm ownership/share interests',e.estate.firmHoldings.length?e.estate.firmHoldings.map(x=>x.name+' ('+(x.owner?'named title; ':'')+x.shares+' recorded shares)').join('; '):'None recorded'],['Industrial ownership/share interests',e.estate.industryHoldings?e.estate.industryHoldings.length?e.estate.industryHoldings.map(x=>x.name+' ('+(x.owner?'controlling title; ':'')+x.shares+'% recorded interest)').join('; '):'None recorded at opening':'Older estate record: industrial interests not captured'],['Transfer rule',e.mode==='detailed'?'Cash and recorded personal debt transfer separately. No valuation of property is invented.':'Cash transfer recorded; this annual route does not record a transferred debt amount.']])
 ];
 for(const q of candidates){
   docs.push(document('identity:'+q.id,q.name+' — residence return','Resident record at estate opening', [['Register number',String(q.id)],['Age at opening',String(q.age)],['Status at opening',status(q)],['Birth surname',q.birthSurname??'Not recorded']]));
   docs.push(document('kin:'+q.id,q.name+' — relationship extract','Legal and birth register at estate opening',[['Legal parent references',list(q.parents)],['Birth parent references',list(q.biologicalParents)],['Adoption on file',q.adopted?'Yes':'No']]));
 }
 return docs.map(d=>readerEvidence(evidenceDocument({...d,week:e.week,unit:e.unit,scope:'dossier'}),{audience:'dossier',opened:true}));
}
export function caseProjection(e){
 const documents=caseDocuments(e);
 return {summary:caseSummary(e),fullAuditAvailable:fullAuditAvailable(e),candidates:[...e.candidates].sort(sort).map(ident),policy:policyText[e.mode],documents:documents.map(({id,title,source,asOf})=>({id,title,source,asOf}))};
}
export function openedDocument(e,id){
 const d=caseDocuments(e).find(x=>x.id===id);if(!d)throw Error('No document with that reference');return d;
}
export const rivalReasons=[
 ['deceased','Deceased when the estate opened'],['departed','Outside Blackwater when the estate opened'],['excluded','Named in an applicable exclusion'],
 ['unrelated','No eligible legal relationship'],['adult','Detailed rule prefers an eligible adult'],['priority','Lower class in the recorded order'],
 ['age','Younger within the same legal class'],['registry','Equal age; later registry number']
];
const rank=r=>r==='legal child'||r==='adopted child'?0:r==='current spouse'?1:r==='legal sibling'?2:3;
export function rivalReason(e,winner,rival){
 if(rival.dead!=null)return 'deceased';if(rival.departed!=null)return 'departed';
 if(e.mode==='detailed'&&e.excluded.includes(rival.id))return 'excluded';
 if(!eligibleRelation(e,rival))return 'unrelated';
 if(e.mode==='detailed'&&winner.age>=18&&rival.age<18)return 'adult';
 if(rank(role(e,winner))<rank(role(e,rival)))return 'priority';
 if(rank(role(e,winner))===rank(role(e,rival))&&winner.age>rival.age)return 'age';
 if(rank(role(e,winner))===rank(role(e,rival))&&winner.age===rival.age&&winner.id<rival.id)return 'registry';
 return null; // Do not invent comparative reasons for unmodelled special routes.
}
export function verifyClaim(e,opened,claim){
 const selected=e.candidates.find(q=>q.id===claim.personId);
 if(!selected)throw Error('Select a claimant from the docket.');
 const rival=e.candidates.find(q=>q.id===claim.rivalId&&q.id!==selected.id);
 if(!rival)return {accepted:false,reason:'Identify one competing claimant and why their claim does not prevail.'};
 const mandatory=['docket','civil','accounts','restrictions','identity:'+selected.id,'kin:'+selected.id,'identity:'+rival.id,'kin:'+rival.id];
 const missing=mandatory.filter(x=>!opened.includes(x));
 if(missing.length)return {accepted:false,reason:'Consult the docket, civil register, exclusions, accounts and claimant’s two vital records before filing.',missingDocuments:missing};
 const expected=e.candidates.find(q=>q.id===e.settlement.recipient);
 const ok=selected.id===expected?.id&&claim.basis===role(e,expected)&&claim.cash===e.settlement.transferredCash&&rivalReason(e,expected,rival)!=null&&claim.rivalReason===rivalReason(e,expected,rival);
 if(!ok)return {accepted:false,reason:'The clerk returned this proposed settlement. Recheck the governing order, living status, legal relationship and cash figure and your stated reason for the competing claim.'};
 return {accepted:true,...(e.settlement.industryTransfers?{industryTransfers:e.settlement.industryTransfers.map(x=>({...x}))}:{}),name:expected.name,basis:role(e,expected),cash:e.settlement.transferredCash,debt:e.settlement.transferredDebt,week:e.week,competingClaimant:rival.name,competingReason:rivalReasons.find(x=>x[0]===claim.rivalReason)?.[1],otherClaimants:e.candidates.length-1,filesOpened:new Set(opened).size,totalFiles:caseDocuments(e).length};
}

// Do not offer a full hearing where a recorded rival cannot be resolved by
// the canonical engine's existing comparative rules. Never fabricate a reason.
export function fullAuditAvailable(e){
 const winner=e.candidates.find(q=>q.id===e.settlement.recipient);
 return !!winner&&e.candidates.length>=3&&e.candidates.filter(q=>q.id!==winner.id).every(q=>rivalReason(e,winner,q)!=null);
}
export function verifyFullClaim(e,opened,claim){
 if(!fullAuditAvailable(e))return {accepted:false,reason:'A complete comparative audit is not supported for this estate. Use the ordinary finding.'};
 const selected=e.candidates.find(q=>q.id===claim.personId);
 if(!selected)return {accepted:false,reason:'Select one claimant from the docket.'};
 const rivals=e.candidates.filter(q=>q.id!==selected.id),rows=claim.rivals;
 const allowed=new Set(rivalReasons.map(x=>x[0]));
 if(!Array.isArray(rows)||rows.length!==rivals.length||new Set(rows.map(x=>x?.personId)).size!==rivals.length||!rows.every(x=>x&&rivals.some(q=>q.id===x.personId)&&allowed.has(x.reason)))
  return {accepted:false,reason:'Give one distinct recorded reason for every other claimant, excluding the proposed beneficiary.'};
 const missing=caseDocuments(e).map(d=>d.id).filter(id=>!opened.includes(id));
 if(missing.length)return {accepted:false,reason:'Open all listed estate and vital records before filing the complete audit.',missingDocuments:missing};
 // The single-rival evaluator owns the rules and compares the exact real
 // recipient, legal basis, transferred cash and each independently chosen
 // reason. Reject collectively so failures expose no partial sealed answers.
 const results=rows.map(row=>verifyClaim(e,opened,{personId:claim.personId,basis:claim.basis,cash:claim.cash,rivalId:row.personId,rivalReason:row.reason}));
 if(results.some(x=>!x.accepted))return {accepted:false,reason:'The clerk returned the complete audit. Recheck the governing order, actual transfer and every comparative finding.'};
 const accepted=results[0];
 return {accepted:true,...(accepted.industryTransfers?{industryTransfers:accepted.industryTransfers}:{}),mode:'full-audit',name:accepted.name,basis:accepted.basis,cash:accepted.cash,debt:accepted.debt,week:accepted.week,
  competingClaims:results.map(x=>({name:x.competingClaimant,reason:x.competingReason})),otherClaimants:results.length,filesOpened:accepted.filesOpened,totalFiles:accepted.totalFiles};
}
