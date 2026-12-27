import {wageEvidence,dividendEvidence} from './named-income.mjs';
import {livelihoodEmployment} from './employment.mjs';
// Opening and ongoing livelihood explanations are derived from actual named
// people, title records, jobs and households; no new money or fictional employer.
const alive=p=>p&&!p.dead&&!p.departed;
function job(s,p){const j=livelihoodEmployment(s,p);if(!j)return null;return {type:'employment',employer:j.employer,role:j.role,...(j.kind==='civic'?{}:{employerId:j.id})};}
function holdings(s,p){return [...s.firms,...(s.industry?.facilities||[]),...(s.transport?.routes||[])].filter(f=>!f.closed&&(f.shares?.[p.id]||0)>0).map(f=>({name:f.name,share:f.shares[p.id]}));}
export function livelihood(s,p){
 if(!alive(p))return null;
 const work=job(s,p),assets=holdings(s,p);if(work)return {...work,assets};
 if(assets.length)return {type:'ownership',assets};
 const ids=p.age<18?p.parents||[]:[p.partner,...(p.age>=65?p.children||[]:p.parents||[])].filter(id=>id!=null);
 const supporter=ids.map(id=>s.people[id]).find(q=>alive(q)&&(job(s,q)||holdings(s,q).length||q.cash>=16));
 if(p.age<18&&supporter)return{type:'dependent',supporter:supporter.id,relationship:'guardian',cash:p.cash};
 if(p.age<18)return{type:p.cash>=4?'ward savings':'hardship',cash:p.cash,minor:true};
 if(p.age>=65&&p.cash>=16)return{type:'retired savings',cash:p.cash};
 if(supporter)return{type:'family support available',supporter:supporter.id,relationship:p.partner===supporter.id?'spouse':'relative',cash:p.cash};
 if(p.cash>=16)return{type:'savings',cash:p.cash};
 return{type:'hardship',cash:p.cash,minor:p.age<18};
}
// A potential supporter is not a recorded payment. Audit actual latest
// allocated provision separately and retain actual voluntary aid receipts.
export function supportEvidence(p){
 const v=p.wardProvision;
 const provision=v?.fulfilled&&v.payer!==p.id&&v.paid>0?{week:v.week,payer:v.payer,paid:v.paid,source:v.source}:null;
 const aid=(p.familyAid??[]).map(r=>({direction:r.direction,person:r.person,name:r.name,requestWeek:r.requestWeek,week:r.week,unit:r.unit,ward:r.ward,status:r.status,paid:r.paid}));
 const jointReceived=v?.fulfilled&&v.jointFamilySupport?.recipient===p.id?{...v.jointFamilySupport}:null;
 const jointGiven=p.lastJointProvisionGiven?.amount>0?{...p.lastJointProvisionGiven}:null;
 const kinReceived=p.lastKinProvision?.recipient===p.id&&p.lastKinProvision.quantity>0?{...p.lastKinProvision}:null;
 const kinGiven=p.lastKinProvisionGiven?.donor===p.id&&p.lastKinProvisionGiven.quantity>0?{...p.lastKinProvisionGiven}:null;
 return {provision,aid,wages:wageEvidence(p),dividends:dividendEvidence(p),...(jointReceived?{jointReceived}:{}),...(jointGiven?{jointGiven}:{}),...(kinReceived?{kinReceived}:{}),...(kinGiven?{kinGiven}:{}),...(p.lastOwnProvision?{ownProvision:{...p.lastOwnProvision}}:{})};
}
export function livelihoodAudit(s){
 const people=s.people.filter(alive).map(p=>({id:p.id,name:p.name,age:p.age,...livelihood(s,p),supportEvidence:supportEvidence(p)}));
 const counts={};for(const p of people)counts[p.type]=(counts[p.type]||0)+1;
 return {week:s.week,counts,people};
}
export function livelihoodView(s,p){
 const record=livelihood(s,p);if(!record)return 'No current livelihood.';
 const lines=['Your livelihood: '+(record.type==='family support available'?'potential family support (not guaranteed)':record.type)];
 if(record.employer)lines.push(record.role+' at '+record.employer);
 if(record.assets?.length)lines.push('Titles: '+record.assets.map(a=>a.name+' ('+a.share+'%)').join(', '));
 if(record.supporter!=null)lines.push('Potential family support; this is not a recorded payment.');
 const evidence=supportEvidence(p);
 if(evidence.ownProvision)lines.push('Recorded own provision: '+evidence.ownProvision.item+' from facility #'+evidence.ownProvision.facility+' · 0d cash sale · week '+evidence.ownProvision.week);
 if(evidence.provision)lines.push('Recorded third-party provision: '+evidence.provision.paid+'d, week '+evidence.provision.week+' (payer #'+evidence.provision.payer+')');
 for(const x of evidence.aid)lines.push('Family assistance '+(x.direction==='received'?'from ':'to ')+x.name+' · '+(x.status==='given'?x.paid+'d actually transferred':'declined, no payment')+' · unit '+x.unit);
 for(const w of evidence.wages)lines.push('Recorded payroll week '+w.week+': '+w.paid+'d ('+w.sources.map(q=>q.channel+' '+q.paid+'d').join(', ')+')');
 for(const d of evidence.dividends)lines.push('Recorded dividends week '+d.week+': '+d.paid+'d ('+d.sources.map(q=>q.name+' '+q.paid+'d').join(', ')+')');
 if(evidence.jointReceived)lines.push('Recorded jointly funded meal: '+evidence.jointReceived.paid+'d · from '+evidence.jointReceived.contributions.map(c=>'#'+c.person+' '+c.amount+'d').join(', ')+' · week '+evidence.jointReceived.week);
 if(evidence.jointGiven)lines.push('Recorded meal contribution: '+evidence.jointGiven.amount+'d · recipient #'+evidence.jointGiven.recipient+' · week '+evidence.jointGiven.week);
 if(evidence.kinReceived)lines.push('Recorded family provision received: '+evidence.kinReceived.quantity+' '+evidence.kinReceived.item+' · from #'+evidence.kinReceived.donor+' · week '+evidence.kinReceived.week+' · in-kind, no cash sale');
 if(evidence.kinGiven)lines.push('Recorded family provision given: '+evidence.kinGiven.quantity+' '+evidence.kinGiven.item+' · to #'+evidence.kinGiven.recipient+' · week '+evidence.kinGiven.week+' · in-kind, no cash sale');
 if(record.cash!=null)lines.push('Savings: '+record.cash+'d');
 return lines.join('\n');
}
