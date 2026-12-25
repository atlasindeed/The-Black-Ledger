// Opening and ongoing livelihood explanations are derived from actual named
// people, title records, jobs and households; no new money or fictional employer.
const alive=p=>p&&!p.dead&&!p.departed;
function job(s,p){
 if(p.job!=null){const b=s.firms[p.job];if(b&&!b.closed)return {type:'employment',employer:b.name,role:'business employee',employerId:b.id};}
 if(p.industryJob!=null){const f=s.industry?.facilities[p.industryJob];if(f&&f.workers.includes(p.id))return {type:'employment',employer:f.name,role:f.role,employerId:f.id};}
 if(p.civicJob)return {type:'employment',employer:'Municipality',role:p.civicJob};
 if(p.transitJob!=null){const r=s.transport?.routes[p.transitJob];if(r&&r.workers.includes(p.id))return {type:'employment',employer:r.name,role:'omnibus worker',employerId:r.id};}
 if(p.wardJob){const w=s.wards[p.wardJob.ward];if(w)return {type:'employment',employer:w.name+' textile cooperative',role:p.wardJob.role,employerId:p.wardJob.ward};}
 return null;
}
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
export function livelihoodAudit(s){
 const people=s.people.filter(alive).map(p=>({id:p.id,name:p.name,age:p.age,...livelihood(s,p)}));
 const counts={};for(const p of people)counts[p.type]=(counts[p.type]||0)+1;
 return {week:s.week,counts,people};
}
export function livelihoodView(s,p){
 const record=livelihood(s,p);if(!record)return 'No current livelihood.';
 const lines=['Your livelihood: '+record.type];
 if(record.employer)lines.push(record.role+' at '+record.employer);
 if(record.assets?.length)lines.push('Titles: '+record.assets.map(a=>a.name+' ('+a.share+'%)').join(', '));
 if(record.supporter!=null)lines.push('Household support: '+s.people[record.supporter].name+' ('+record.relationship+')');
 if(record.cash!=null)lines.push('Savings: '+record.cash+'d');
 return lines.join('\n');
}
