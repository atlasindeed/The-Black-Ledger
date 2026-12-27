import { readFileSync } from 'node:fs';
import { Rng } from './vendor/rng.mjs';
const pool = path => JSON.parse(readFileSync(new URL('./names/'+path+'.json', import.meta.url),'utf8'));
export const givenNames={man:pool('men'),woman:pool('women')};
export const surnames=pool('surnames');
const women=new Set('Nell Ada Rose Esther Jane Mary Flora May Olive Ruth Iris Alba Agnes Edith Mabel Alice'.split(' '));
export const genderOf=p=>p.gender??(women.has(p.name.split(' ')[0])?'woman':'man');
export const surnameOf=p=>p.surname??p.name.split(' ').at(-1);
export function identity(p){
  p.gender??=genderOf(p);p.surname??=surnameOf(p);p.givenName??=p.name.slice(0,-p.surname.length).trim();p.birthSurname??=p.surname;
  p.parents??=[];p.children??=[];p.biologicalParents??=[...p.parents];p.marriages??=p.partner==null?[]:[p.partner];return p;
}
const nameRng=(s,id,salt=0)=>new Rng((s.seed^Math.imul(id+1,0x9e3779b1)^salt)>>>0);
function draw(r,pool,common=350){return r.pick(r.next()<.82?pool.slice(0,Math.min(common,pool.length)):pool);}
export function given(r,g){return draw(r,givenNames[g]);}
export function familyName(r){return draw(r,surnames,2000);}
export function setSurname(p,name){identity(p);p.surname=name;p.name=p.givenName+' '+name;}
function named(s,id,sex,surname,age,cash=0,salt=0){
  const r=nameRng(s,id,salt);return identity({id,name:given(r,sex)+' '+surname,gender:sex,age,cash});
}
function setPerson(s,p,sex,family,age){
  const draft=named(s,p.id,sex,family,age,p.cash,0x4ca57);
  const occupied=new Set(s.people.filter(x=>x.id!==p.id).map(x=>x.name));
  const r=nameRng(s,p.id,0xaa512);
  while(occupied.has(draft.name)){draft.givenName=given(r,sex);draft.name=draft.givenName+' '+family;}
  Object.assign(p,draft);
}
function spouse(p,q){identity(p);identity(q);p.partner=q.id;q.partner=p.id;if(!p.marriages.includes(q.id))p.marriages.push(q.id);if(!q.marriages.includes(p.id))q.marriages.push(p.id);}
export function linkChild(p,q,parents=[]) {
  identity(p);for(const parent of parents.filter(Boolean)){identity(parent);if(!p.parents.includes(parent.id))p.parents.push(parent.id);if(!parent.children.includes(p.id))parent.children.push(p.id);if(q&&!p.biologicalParents.includes(parent.id))p.biologicalParents.push(parent.id);}
}
function archiveParents(s,p,offset=0){
  const base=s.people.length,r=nameRng(s,p.id,0x1a3ce+offset),a=named(s,base,'man',p.birthSurname,p.age+23,0,0x991),b=named(s,base+1,'woman',p.birthSurname,p.age+21,0,0x992);
  b.birthSurname=familyName(r);a.dead=-1;b.dead=-1;
  a.cause=b.cause='before the opening of the ledger';s.people.push(a,b);spouse(a,b);linkChild(p,true,[a,b]);
}
// Retain the authored opening social/enterprise cast; generated households are actual three-generation families.
export function seedGenealogy(s){
  for(const p of s.people)identity(p);
  const used=new Set(s.people.slice(0,42).map(surnameOf));
  for(let k=66;k+7<330;k+=8){
    const r=nameRng(s,k,0xa9f3);let f=familyName(r);while(used.has(f))f=familyName(r);used.add(f);
    const [a,b,c,d,e,h,i,j]=s.people.slice(k,k+8);
    const ages=[67+r.int(0,5),65+r.int(0,4),43+r.int(0,3),40+r.int(0,3),40+r.int(0,3),37+r.int(0,3),18+r.int(0,3),18+r.int(0,2)];
    [a,b,c,d,e,h,i,j].forEach((p,n)=>setPerson(s,p,['man','woman','man','woman','man','woman',nSex(k),'woman'][n],f,ages[n]));
    for(const p of [b,d,h])p.birthSurname=familyName(r);
    spouse(a,b);spouse(c,d);spouse(e,h);linkChild(c,true,[a,b]);linkChild(e,true,[a,b]);linkChild(i,true,[c,d]);linkChild(j,true,[e,h]);
  }
  // Preserve the opening recruitment cohort's ages and traits; name them independently.
  for(const p of [...s.people.slice(42,66),...s.people.slice(330,340)]){
    const r=nameRng(s,p.id,0x1c555);let f=familyName(r);while(used.has(f))f=familyName(r);used.add(f);setPerson(s,p,p.gender,f,p.age);
  }
  // Some opening children are genuine wards; the rest have living parents
  // in existing households. Keep the first three ward records adoptable.
  const parentPairs=s.people.slice(66,330).filter(p=>p.age>=35&&p.age<55&&p.partner!=null&&p.id<p.partner&&s.people[p.partner]?.age>=35);
  for(const [index,kid] of s.people.slice(333,340).entries()){
    const parent=parentPairs[index],mate=s.people[parent.partner],father=[parent,mate].find(q=>genderOf(q)==='man')||parent;
    setPerson(s,kid,kid.gender,surnameOf(father),kid.age);linkChild(kid,true,[parent,mate]);
  }
  // Existing wards remain adoptable; their deceased biological parents are recorded.
  for(const p of s.people.slice(0,340))if(!p.parents.length)archiveParents(s,p);
  // The finite regional reserve is named in advance. Siblings share stable overseas parent IDs.
  s.migrationPool=[];
  for(let i=0;i<40;i++){
    const r=nameRng(s,i,0xe2a99),f=familyName(r),base=s.people.length;
    const a=named(s,base,'man',f,50+r.int(0,12),0,0x7b001),b=named(s,base+1,'woman',f,a.age-3,0,0x7b002);
    b.birthSurname=familyName(r);a.departed=b.departed=-1;spouse(a,b);s.people.push(a,b);
    for(let j=0;j<2;j++){
      const sex=j===0?'man':'woman';
      const candidate=named(s,340+i*2+j,sex,f,18+r.int(0,13),0,0xf15f);
      delete candidate.id;candidate.parents=[a.id,b.id];candidate.biologicalParents=[a.id,b.id];candidate.origin='regional reserve';s.migrationPool.push(candidate);
    }
  }
  s.genealogyVersion=1;
}
function nSex(k){return k%16===2?'woman':'man';}
export function ensureGenealogy(s){if(!s.genealogyVersion){for(const p of s.people)identity(p);s.migrationPool??=[];s.genealogyVersion=1;}return s;}
export function immigration(s){
  const ward=s.wards.find(w=>w.residents>w.workers),candidate=s.migrationPool?.[0];
  if(!ward||!candidate)return null;
  s.migrationPool.shift();ward.residents--;const p={...candidate,id:s.people.length,parents:[],biologicalParents:[]};s.people.push(p);
  linkChild(p,true,candidate.parents.map(id=>s.people[id]));
  return p;
}
export function newbornName(s,p,q,id){
  const r=nameRng(s,id,0x219ce),gender=r.next()<.5?'man':'woman';
  const father=[p,q].find(x=>x&&genderOf(x)==='man'),surname=surnameOf(father||p);
  const used=new Set([...p.children||[],...q?.children||[]].map(i=>s.people[i]?.name));
  let givenName=given(r,gender);while(used.has(givenName+' '+surname))givenName=given(r,gender);
  return {name:givenName+' '+surname,gender,givenName,surname,birthSurname:surname};
}
export function marriageNames(s,p,q,choice){
  if(choice&&!['keep','take'].includes(choice))throw Error('Choose keep or take for your surname');
  identity(p);identity(q);
  if(choice==='take')setSurname(p,surnameOf(q));
  else {
    const man=[p,q].find(x=>genderOf(x)==='man'),woman=[p,q].find(x=>genderOf(x)==='woman');
    const r=nameRng(s,Math.min(p.id,q.id),Math.imul(Math.max(p.id,q.id)+1,7919)^(p.marriages.length+q.marriages.length));
    if(man&&woman&&!(choice==='keep'&&woman===p)&&r.next()<.95)setSurname(woman,surnameOf(man));
  }
  spouse(p,q);
}
export function adoptName(s,kid,p,q){
  identity(kid);for(const id of kid.parents){const parent=s.people[id];if(parent)parent.children=(parent.children||[]).filter(i=>i!==kid.id);}
  kid.parents=[];setSurname(kid,surnameOf([p,q].find(x=>x&&genderOf(x)==='man')||p));
}
function ancestors(s,p,limit=2){
  const out=new Map(),walk=(x,depth)=>{if(depth>limit)return;for(const id of new Set([...(x?.parents||[]),...(x?.biologicalParents||[])])){if(!out.has(id)||out.get(id)>depth){out.set(id,depth);walk(s.people[id],depth+1);}}};walk(p,1);return out;
}
export function kinship(s,p,q){
  if(!p||!q)return null;if(p.id===q.id)return 'self';
  if(p.partner===q.id)return genderOf(q)==='woman'?'wife':'husband';
  const a=ancestors(s,p),b=ancestors(s,q),d=a.get(q.id),e=b.get(p.id);
  if(d)return d===1?((p.parents||[]).includes(q.id)?'parent':'birth parent'):'grandparent';if(e)return e===1?((q.parents||[]).includes(p.id)?'child':'birth child'):'grandchild';
  for(const [id,x] of a)if(b.has(id)){const y=b.get(id);if(x===1&&y===1)return 'sibling';if(x===2&&y===1)return genderOf(q)==='woman'?'aunt':'uncle';if(x===1&&y===2)return genderOf(q)==='woman'?'niece':'nephew';if(x===2&&y===2)return 'cousin';}
  if(p.marriages?.includes(q.id))return 'former spouse';
  return null;
}
// Recorded direct legal lineage can extend past the close-kin horizon used by
// social rules. Traverse each direction separately; keep shortest distances
// and never revisit an identity, even with repeated branches or a corrupt cycle.
export function legalLineage(s,subject){
  const walk=field=>{
    const distances=new Map(),seen=new Set([subject.id]),queue=[{id:subject.id,depth:0}];
    for(let i=0;i<queue.length;i++){
      const {id,depth}=queue[i],p=s.people[id];
      for(const next of p?.[field]||[]){
        if(seen.has(next)||!s.people[next])continue;
        // Only reciprocal legal parentage belongs in a descendant projection.
        if(field==='children'&&!s.people[next].parents?.includes(id))continue;
        seen.add(next);distances.set(next,depth+1);queue.push({id:next,depth:depth+1});
      }
    }
    return distances;
  };
  return {ancestors:walk('parents'),descendants:walk('children')};
}
function directLineageLabel(lineage,id){
  const up=lineage.ancestors.get(id),down=lineage.descendants.get(id);
  // The nearest direct legal relationship is the least ambiguous label.
  if(up!=null&&(down==null||up<=down))return 'great-'.repeat(Math.max(0,up-2))+(up===1?'parent':'grandparent');
  if(down!=null)return 'great-'.repeat(Math.max(0,down-2))+(down===1?'child':'grandchild');
  return null;
}
export const related=(s,p,q)=>{const rel=kinship(s,p,q);return !!rel&&!['former spouse','wife','husband'].includes(rel);};
export function canViewTree(s,viewer,subject){return !!subject&&(viewer.id===subject.id||!!kinship(s,viewer,subject)||(viewer.trust?.[subject.id]??0)>=3||viewer.familyKnowledge?.includes(subject.id));}
export function treeView(s,viewer,subject=viewer){
  if(!canViewTree(s,viewer,subject))throw Error('Learn more about this person or research their family at the reading room');
  const lines=['FAMILY TREE · '+subject.name],lineage=legalLineage(s,subject);
  for(const q of s.people){const relation=kinship(s,subject,q)||directLineageLabel(lineage,q.id);if(!relation)continue;
    lines.push('['+q.id+'] '+relation+' · '+q.name+(q.birthSurname&&q.birthSurname!==surnameOf(q)?' (born '+q.birthSurname+')':'')+(q.dead?' · deceased':q.departed?' · outside Blackwater':'')+(q.adopted?' · adopted':'')+' · parents '+(q.parents||[]).map(i=>s.people[i]?.name).filter(Boolean).join(' & ')+(q.adopted?' · birth parents '+(q.biologicalParents||[]).map(i=>s.people[i]?.name).filter(Boolean).join(' & '):''));}
  return lines.join('\n');
}
