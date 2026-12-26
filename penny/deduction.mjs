// Event roles are explicit; no generic first-actor assumption for arbitrary
// incidents. The challenge recovers a documented biography, not hidden motives.
import {startCampaign} from '../reboot/campaign-start.mjs';
import {advanceWorld,census} from '../reboot/game.mjs';
import {employmentIdentity} from '../reboot/employment.mjs';
import {evidenceDocument,readerEvidence} from '../reboot/evidence-view.mjs';
const semantics={
 post:['work','Accepted an appointment'],promotion:['work','Promoted in a workplace'],departure:['work','Left a workplace'],shift:['work','Received a casual wage'],salary:['work','Received a salary'],applicant:['work','Answered vacancy notices'],
 school:['education','Enrolled at Union Hall'],'public training support':['education','Attended a funded professional term'],
 marriage:['family','Married'],lodging:['family','Accepted family accommodation'],'lodging rent':['family','Household paid room rent'],
 'household relief request':['support','Submitted an aid request'],'household relief':['support','Received household relief']
};
function actorRecords(s,events){
 const out=new Map();
 for(const [week,,f] of events){const def=semantics[f.kind];if(!def)continue;
  // Mutual marriage/lodging is recorded for both participants; all other
  // whitelisted events identify their actual subject at the first position.
  const ids=['marriage','lodging','lodging rent'].includes(f.kind)?f.actors.slice(0,2):f.actors.slice(0,1);
  for(const id of ids){const p=s.people[id];if(!p||p.age<18)continue;const [domain,title]=def;const amount=f.wage??f.tuition??f.fee??f.amount??f.cost??null;
   const row={week,domain,kind:f.kind,title,amount:Number.isSafeInteger(amount)?amount:null};if(!out.has(id))out.set(id,[]);out.get(id).push(row);}
 }
 return out;
}
const key=e=>e.week+'|'+e.domain;
function profile(s,id,records){const p=s.people[id];return {id,name:p.name,age:p.age,ward:s.wards[p.homeWard]?.name??'Unrecorded',recordedRole:employmentIdentity(s,p)?.role??'No appointment',married:p.partner!=null,children:p.children?.length??0,entries:[...new Map(records.map(x=>[key(x),{week:x.week,domain:x.domain}])).values()].sort((a,b)=>a.week-b.week||a.domain.localeCompare(b.domain))};}
function roundsFor(s,records,window,seed){
 const people=[...records].filter(([id,x])=>x.length>=3&&!s.people[id].dead&&!s.people[id].departed).map(([id,x])=>({id,records:x,profile:profile(s,id,x)}));const rounds=[];
 for(const target of people){
  const distinct=[...new Map(target.records.map(e=>[key(e),e])).values()];
  if(distinct.length<3||new Set(distinct.map(e=>e.domain)).size<2)continue;
  // Three corroborating records, not identifying names; a decoy must share
  // at least one, and only the target can match every recorded date/category.
  const clues=distinct.slice(0,2);const third=distinct.find(x=>!clues.some(y=>key(y)===key(x))&&x.domain!==clues[0].domain)??distinct[2];clues.push(third);
  if(new Set(clues.map(key)).size<3)continue;
  const match=p=>clues.filter(c=>p.profile.entries.some(e=>key(e)===key(c))).length;
  const decoys=people.filter(p=>p.id!==target.id&&match(p)>0&&match(p)<3).sort((a,b)=>match(b)-match(a)||a.id-b.id).slice(0,3);
  if(decoys.length<2)continue;
  const candidates=[target,...decoys].sort((a,b)=>a.profile.name.localeCompare(b.profile.name)).map(x=>x.profile);
  rounds.push({id:'penny:'+seed+':'+window+':'+(rounds.length+1),week:s.week,clues,candidates,target:target.id});
 }
 return rounds;
}
export function deductionArchive(seed=1851,weeks=104){
 const s=startCampaign(seed,{fullWorld:true}),money=census(s).money,out=[];let records=new Map();
 for(let i=1;i<=weeks;i++){const n=s.events.length;advanceWorld(s,1);if(census(s).money!==money)throw Error('Broken ledger');for(const [id,rows] of actorRecords(s,s.events.slice(n))){if(!records.has(id))records.set(id,[]);records.get(id).push(...rows);}if(i%13===0){out.push(...roundsFor(s,records,i,seed));records=new Map();}}
 return out;
}
const entryRef=(id,e)=>"entry:"+id+":"+e.week+":"+e.domain;
export function deductionView(r){return {id:r.id,week:r.week,crossExaminationAvailable:crossExaminationAvailable(r),clues:r.clues.map((x,i)=>({id:'clue:'+i,week:x.week,domain:x.domain,title:x.title,amount:x.amount})),candidates:r.candidates.map(p=>({id:p.id,document:readerEvidence(evidenceDocument({id:'person:'+p.id,title:p.name,source:'Archived civil and employment index',week:r.week,scope:'dossier',rows:[['Age',p.age],['District',p.ward],['Recorded occupation',p.recordedRole],['Current spouse recorded',p.married],['Recorded children',p.children]]}),{audience:'dossier',opened:true,throughWeek:r.week}),entries:p.entries.map(x=>({...x,ref:entryRef(p.id,x)}))}))};}
export function solveDeduction(r,id,evidence){
 if(!Number.isSafeInteger(id)||!r.candidates.some(x=>x.id===id)||!Array.isArray(evidence)||new Set(evidence).size!==3||evidence.length!==3||evidence.some(x=>!['clue:0','clue:1','clue:2'].includes(x)))throw Error('Select a resident and corroborate all three records');
 const p=r.candidates.find(x=>x.id===id),links=r.clues.map((c,i)=>({clue:'clue:'+i,matched:p.entries.some(e=>key(c)===key(e))})),correct=id===r.target&&links.every(x=>x.matched);
 return {correct,links,...(correct?{resident:p.name,explanation:'All three distinct recorded dates and activity domains agree with this resident’s index. The surviving alternatives each contradict at least one record.'}:{explanation:'The selected resident’s index does not corroborate every record. Reconsider the dates and activity domains.'})};
}


// A rigorous proof must cite an actual independent index entry for each
// anonymous fragment and identify one actual missing record for every
// alternative. This is still the same dated/domain identity puzzle: no
// personality, motives or invented events appear.
export function crossExaminationAvailable(r){
 const target=r.candidates.find(x=>x.id===r.target);
 return !!target&&r.clues.length===3&&r.candidates.length>=3&&
  r.clues.every(c=>target.entries.some(e=>key(e)===key(c)))&&
  r.candidates.filter(x=>x.id!==target.id).every(p=>r.clues.some(c=>!p.entries.some(e=>key(e)===key(c))));
}
export function solveCrossExamination(r,id,support,contradictions){
 const fail=()=>({correct:false,explanation:'The submitted proof does not establish this identity and exclude every alternative. Recheck the actual dated index entries.'});
 if(!crossExaminationAvailable(r))throw Error('A complete cross-examination is unavailable for this record');
 const chosen=r.candidates.find(x=>x.id===id);
 if(!Number.isSafeInteger(id)||!chosen)throw Error('Choose one actual resident');
 const clues=r.clues.map((_,i)=>'clue:'+i),others=r.candidates.filter(x=>x.id!==id),refs=new Map(chosen.entries.map(e=>[entryRef(id,e),e]));
 if(!Array.isArray(support)||support.length!==clues.length||new Set(support.map(x=>x?.clue)).size!==clues.length||
    new Set(support.map(x=>x?.entry)).size!==clues.length||!support.every(x=>x&&clues.includes(x.clue)&&refs.has(x.entry)))
  throw Error('Cite one distinct actual index entry for each of the three fragments');
 if(!Array.isArray(contradictions)||contradictions.length!==others.length||new Set(contradictions.map(x=>x?.candidate)).size!==others.length||
    !contradictions.every(x=>x&&others.some(p=>p.id===x.candidate)&&clues.includes(x.clue)))
  throw Error('Name one contradicting fragment for each other actual resident');
 const basic=solveDeduction(r,id,support.map(x=>x.clue));
 const supporting=support.every(x=>key(refs.get(x.entry))===key(r.clues[clues.indexOf(x.clue)]));
 const excluding=contradictions.every(x=>!others.find(p=>p.id===x.candidate).entries.some(e=>key(e)===key(r.clues[clues.indexOf(x.clue)])));
 if(!basic.correct||!supporting||!excluding)return fail();
 return {correct:true,mode:'cross-examination',resident:basic.resident,explanation:'Every cited dated entry corroborates its fragment and every alternative lacks the cited record.',
  support:support.map(x=>({clue:x.clue,entry:x.entry,week:refs.get(x.entry).week,domain:refs.get(x.entry).domain})),
  contradictions:contradictions.map(x=>({candidate:x.candidate,name:others.find(p=>p.id===x.candidate).name,clue:x.clue,week:r.clues[clues.indexOf(x.clue)].week,domain:r.clues[clues.indexOf(x.clue)].domain}))};
}
