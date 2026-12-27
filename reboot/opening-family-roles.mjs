// Opening-only industry authoring. Components use recorded legal/birth parent
// links and reciprocal current partners, never a surname or invented kinship.
const alive=p=>p&&!p.dead&&!p.departed;
export function openingFamilyComponents(s){
 const parent=new Map(s.people.map(p=>[p.id,p.id]));
 const root=id=>{let x=id;while(parent.get(x)!==x)x=parent.get(x);return x;};
 const join=(a,b)=>{if(!parent.has(a)||!parent.has(b))return;const x=root(a),y=root(b);if(x!==y)parent.set(Math.max(x,y),Math.min(x,y));};
 for(const p of s.people){
  for(const id of new Set([...(p.parents??[]),...(p.biologicalParents??[])]))join(p.id,id);
  if(s.people[p.partner]?.partner===p.id)join(p.id,p.partner);
 }
 const byActor=new Map(),members=new Map();
 for(const p of s.people){const id=root(p.id);byActor.set(p.id,id);if(alive(p)){const group=members.get(id)??[];group.push(p.id);members.set(id,group);}}
 return {byActor,members};
}
export function chooseOpeningFamilyOwners(s,definition,ownerPool,used,components){
 const owners=new Map(),groups=[],reserved=new Set();
 const specs=definition.openingFamilies.ownerGroups;
 for(const spec of [...specs].sort((a,b)=>b.nodes.length-a.nodes.length)){
  const available=new Map();
  for(const p of ownerPool){const family=components.byActor.get(p.id);if(!used.has(p.id)&&!reserved.has(family)){const group=available.get(family)??[];group.push(p);available.set(family,group);}}
  const chosen=[...available.entries()].find(([,pool])=>pool.length>=spec.nodes.length);
  if(!chosen)throw Error('Cannot resolve '+spec.key+' to a distinct existing family with enough eligible proprietors for '+definition.id);
  const [family,pool]=chosen,assignment=spec.nodes.map((node,i)=>({node,person:pool[i].id}));
  reserved.add(family);for(const [i,node] of spec.nodes.entries()){owners.set(node,pool[i]);used.add(pool[i].id);}
  groups.push({key:spec.key,family,members:[...components.members.get(family)??[]],owners:assignment});
 }
 return {owners,groups:specs.map(g=>groups.find(x=>x.key===g.key)),reserved};
}
export function chooseOpeningWorkerFamily(definition,pool,ownerGroups,components,allOpeningOwnerFamilies){
 const required=Object.values(definition.openingFamilies.workforceSlots).reduce((a,b)=>a+b,0),available=new Map();
 for(const p of pool){const family=components.byActor.get(p.id);if(ownerGroups.reserved.has(family)||allOpeningOwnerFamilies.has(family))continue;available.set(family,(available.get(family)??0)+1);}
 const selected=[...available.entries()].sort((a,b)=>Math.min(required,b[1])-Math.min(required,a[1])||a[0]-b[0])[0];
 const family=selected?.[0]??null;
 return {family,members:family==null?[]:[...components.members.get(family)??[]],requested:required,available:selected?.[1]??0};
}
export function familyOpeningCandidates(pool,preference,rng){
 const {components,ownerFamilies,workerFamily,preferredSlots,openingOwners}=preference;
 const eligible=pool.filter(p=>!openingOwners.has(p.id));
 const relatives=workerFamily==null?[]:eligible.filter(p=>components.byActor.get(p.id)===workerFamily).slice(0,preferredSlots);
 const independent=eligible.filter(p=>{const f=components.byActor.get(p.id);return f!==workerFamily&&!ownerFamilies.has(f);});
 return [...relatives,...rng.shuffle(independent)];
}
