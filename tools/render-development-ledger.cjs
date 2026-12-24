// Deterministic, dependency-free tracker generator. Run from any directory.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function render(d){
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const valid=["planned","partial","implemented"];const ids=new Set(d.items.map(x=>x.id));if(ids.size!==d.items.length||d.items.some(x=>!valid.includes(x.implementation)||!d.gates.some(g=>g.id===x.gate)||!x.next||x.scope<=0||(x.verification==="accepted"&&(!x.evidence||x.implementation!=="implemented")) )||d.queue.some(q=>!ids.has(q.item)))throw Error("Invalid registry");
 const n=d.items.length, counts=valid.map(k=>d.items.filter(x=>x.implementation===k).length), accepted=d.items.filter(x=>x.verification==="accepted").length, blocked=d.items.filter(x=>x.blocker).length;
 const svg=(title,subtitle,rows,footer)=>{let h=145+rows.length*48;let out=`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${h}" viewBox="0 0 1000 ${h}"><rect width="1000" height="${h}" rx="12" fill="#14211d"/><g font-family="Arial,sans-serif" fill="#e9e5d9"><text x="28" y="42" font-size="29" font-family="Georgia,serif" fill="#e5c98d">${esc(title)}</text><text x="28" y="69" font-size="15" fill="#b5c2b8">${esc(subtitle)}</text>`;rows.forEach((r,i)=>{let y=90+i*48;out+=`<text x="28" y="${y+17}" font-size="15">${esc(r.label)}</text><rect x="390" y="${y}" width="380" height="22" rx="3" fill="#34443c"/>`;let x=390;for(let j=0;j<r.parts.length;j++){let w=380*r.parts[j]/Math.max(1,r.total);if(w)out+=`<rect x="${x}" y="${y}" width="${w}" height="22" fill="${["#b58a4e","#63a69a","#82c79b"][j]}"/>`;x+=w;}out+=`<text x="790" y="${y+17}" font-size="14">${esc(r.detail)}</text>`});return out+`<text x="28" y="${h-19}" font-size="13" fill="#b5c2b8">${esc(footer)}</text></g></svg>\n`};
 const ledger=svg("The Development Ledger",`${n} capabilities | ${counts[1]} partial | ${counts[2]} implemented | ${accepted} accepted | ${blocked} blocked`,d.gates.map(g=>{let a=d.items.filter(x=>x.gate===g.id);return {label:g.id+"  "+g.name,parts:[a.filter(x=>x.implementation==="partial").length,a.filter(x=>x.implementation==="implemented").length,0],total:a.length,detail:`${a.filter(x=>x.implementation!=="planned").length}/${a.length} started`}}),"Gold: partial | Teal: implemented | Dark: planned. Counts are not effort or release percentages.");
 const release=svg("Release acceptance",`${d.gates.filter(g=>g.accepted).length}/${d.gates.length} gates accepted | baseline ${d.baseline.slice(0,8)}`,d.gates.map(g=>{let a=d.items.filter(x=>x.gate===g.id);return {label:g.id+"  "+g.name,parts:[0,0,a.filter(x=>x.verification==="accepted").length],total:a.length,detail:`${a.filter(x=>x.verification==="accepted").length}/${a.length} accepted`}}),"Acceptance requires evidence; prior tests do not certify current integrated HEAD.");
 const md=["# Development status","",`Baseline: \`${d.baseline}\` (${d.asOf}). Derived from architecture-inventory.json; release metadata from development-registry.json.`, "",`**${n} capabilities: ${counts[0]} planned, ${counts[1]} partial, ${counts[2]} implemented; ${accepted} accepted; ${blocked} blocked.**`,"","## Current queue","","| Task | Capability | Next action |","|---|---|---|",...d.queue.map(q=>{let x=d.items.find(i=>i.id===q.item);return `| ${q.issue?`[#${q.issue}](../../../issues/${q.issue})`:q.task} | ${x.name} | ${q.next||x.next} |`}),"","## Capability matrix","","| ID | Gate | Capability | Implementation | Verification | Blocker | Evidence | Next |","|---|---|---|---|---|---|---|---|",...d.items.map(x=>`| ${x.id} | ${x.gate} | ${x.name} | ${x.implementation} | ${x.verification} | ${x.blocker||"—"} | ${x.evidence?`[record](../${x.evidence})`:"—"} | ${x.next} |`),"","## Measured evidence","","| Metric | Actual | Target | Evidence |","|---|---:|---:|---|",...d.metrics.map(m=>`| ${m.name} | ${m.actual} | ${m.target??"—"} | [record](../${m.evidence}) |`),""].join("\n");
 return {"docs/development-ledger.svg":ledger,"docs/development-atlas.svg":ledger,"docs/release-deck.svg":release,"docs/development-status.md":md};
}
function renderRecursiveAudit(inv){
 const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const names=['Foundation','Social simulation','Economy','Crime and institutions','World and population','Product and delivery'];
 const weight=n=>n.children?n.children.reduce((s,c)=>s+weight(c),0):n.weight;
 const roots=names.map((name,i)=>({name,children:inv.capabilities.filter(c=>c.id.startsWith((i+1)+'-')).map(c=>({name:c.name,children:c.workTree}))}));
 const rgb=t=>{const a=t<.5?[186,48,42]:[229,185,49],b=t<.5?[229,185,49]:[43,159,89],v=t<.5?t*2:(t-.5)*2;return a.map((x,i)=>Math.round(x+(b[i]-x)*v));};
 // Evidence-stage index, not estimated percent of engineering effort.
 const score=n=>{if(n.verification?.result==='fail')return 0;if(Array.isArray(n.criteria)&&n.criteria.length){let known=n.criteria.filter(c=>c.result==='pass'||c.result==='fail');return known.length===n.criteria.length?known.filter(c=>c.result==='pass').length/known.length:null;}return n.status==='planned'?0:n.status==='implemented'?1/3:n.status==='integrated'?2/3:n.status==='verified'?1:null;};
 const aggregate=n=>{if(!n.children){const t=score(n);return {known:t===null?0:weight(n),earned:t===null?0:t*weight(n)};}return n.children.map(aggregate).reduce((a,b)=>({known:a.known+b.known,earned:a.earned+b.earned}),{known:0,earned:0});};
 const verifiedArea=n=>n.children?n.children.reduce((sum,c)=>sum+verifiedArea(c),0):n.status==='verified'?weight(n):0;
 const verifiedPercent=n=>Math.round(100*verifiedArea(n)/weight(n));
 const summary=n=>{const a=aggregate(n);return 'verified scope weight '+verifiedPercent(n)+'% of full provisional area; evidence index '+(a.known?Math.round(100*a.earned/a.known)+'% of assessed scope':'unknown')+'; assessed '+Math.round(100*a.known/weight(n))+'% of provisional area';};
 let defs='',body='',labels='',id=0; const W=2400,H=1600;
 function layout(nodes,x,y,w,h,visit){
  let total=nodes.reduce((s,n)=>s+weight(n),0),scale=w*h/total;
  let items=nodes.map(n=>({n,a:weight(n)*scale})).sort((a,b)=>b.a-a.a);
  const worst=(r,s)=>{let sum=r.reduce((a,b)=>a+b.a,0),max=r[0].a,min=r[r.length-1].a;return Math.max(s*s*max/(sum*sum),sum*sum/(s*s*min));};
  while(items.length){let row=[items.shift()],s=Math.min(w,h);while(items.length&&worst([...row,items[0]],s)<=worst(row,s))row.push(items.shift());let sum=row.reduce((a,b)=>a+b.a,0);
   if(w>=h){let dx=sum/h,yy=y;for(let r of row){let dy=r.a/dx;visit(r.n,x,yy,dx,dy);yy+=dy;}x+=dx;w-=dx;}
   else{let dy=sum/w,xx=x;for(let r of row){let dx=r.a/dy;visit(r.n,xx,y,dx,dy);xx+=dx;}y+=dy;h-=dy;}
  }
 }
 function overlaps(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
 function draw(n,x,y,w,h,depth,anc){
  const ridge={x,y,w,h,k:Math.pow(.65,depth)},font=depth===0?23:17;
  let heading=null;
  if(n.children&&depth<2&&w>125&&h>38){
   const suffix=' · V '+verifiedPercent(n)+'%',limit=Math.floor((w-12)/(font*.58))-suffix.length;
   if(limit>=6){const name=n.name.length>limit?n.name.slice(0,limit-1)+'…':n.name, label=name+suffix;
    const box={x:x+4,y:y+2,w:Math.min(w-8,label.length*font*.58+8),h:font+5};
    if(!anc.some(r=>r.heading&&overlaps(box,r.heading.box)))heading={label,box,font};
   }
  }
  ridge.heading=heading;
  if(n.children){layout(n.children,x,y,w,h,(c,a,b,d,e)=>draw(c,a,b,d,e,depth+1,[...anc,ridge]));
   body+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="none" stroke="#101820" stroke-opacity="'+(depth===0?.85:.3)+'" stroke-width="'+(depth===0?2:.65)+'" pointer-events="none"/>'; 
   body+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="none" pointer-events="none"><title>'+esc(n.name+' | '+summary(n))+'</title></rect>';
   if(heading){const {box,label,font}=heading;labels+='<rect x="'+box.x+'" y="'+box.y+'" width="'+box.w+'" height="'+box.h+'" rx="2" fill="#142027" fill-opacity=".86"/><text x="'+(box.x+4)+'" y="'+(box.y+font)+'" font-size="'+font+'" font-weight="bold">'+esc(label)+'</text>';}return;}
  const t=score(n),base=t===null?(n.status==='unassessed'?[94,102,116]:[124,137,151]):rgb(t);
  // Sample the sum of parabolic cushion surface normals from every ancestor.
  const shade=(px,py)=>{let dx=0,dy=0;for(const r of [...anc,ridge]){dx+=r.k*(1-2*(px-r.x)/r.w);dy+=r.k*(1-2*(py-r.y)/r.h);}let light=(1+.55*dx-.65*dy)/Math.sqrt(1+dx*dx+dy*dy)/Math.sqrt(1+.55*.55+.65*.65);return .48+.72*Math.max(0,light);};
  let gid='c'+id++,steps=5;let clip=gid+'clip';defs+='<clipPath id="'+clip+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/></clipPath>';
  body+='<g clip-path="url(#'+clip+')"><title>'+esc(n.name+' | '+weight(n)+' units | '+n.status+(n.verification?.result==='fail'?' / failed acceptance':'')+' | '+(t===null?'maturity unmeasured':Math.round(t*100)+'%')+' | '+n.evidence)+'</title>';
  for(let j=0;j<steps;j++){let grad=gid+'r'+j;defs+='<linearGradient id="'+grad+'">';for(let k=0;k<=steps;k++){let v=shade(x+w*k/steps,y+h*(j+.5)/steps);defs+='<stop offset="'+k/steps+'" stop-color="rgb('+base.map(c=>Math.min(255,Math.round(c*v))).join(',')+')"/>';}defs+='</linearGradient>';body+='<rect x="'+x+'" y="'+(y+h*j/steps)+'" width="'+w+'" height="'+(h/steps+.15)+'" fill="url(#'+grad+')"/>';}
  body+='</g>'; if(w>55&&h>28&&!anc.some(r=>r.heading&&overlaps({x:x+4,y:y+4,w:w-8,h:18},r.heading.box))){let size=Math.min(14,Math.max(9,w/12));let words=(n.id+' '+n.name).split(' '),lines=[''];for(let word of words){let k=lines.length-1;if((lines[k]+' '+word).length>w/(size*.55)&&lines[k])lines.push(word);else lines[k]+=(lines[k]?' ':'')+word;}let max=Math.max(1,Math.floor((h-8)/(size+2)));labels+='<g font-size="'+size+'" paint-order="stroke" stroke="#172127" stroke-width="2">'+lines.slice(0,max).map((line,j)=>'<text x="'+(x+4)+'" y="'+(y+size+4+j*(size+2))+'">'+esc(line)+'</text>').join('')+'</g>'; }
 }
 layout(roots,8,70,2384,1480,(n,x,y,w,h)=>draw(n,x,y,w,h,0,[]));
 return '<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1600" viewBox="0 0 2400 1600"><defs>'+defs+'</defs><rect width="2400" height="1600" fill="#172127"/><g font-family="Arial" fill="white"><text x="12" y="22" font-size="28">The Black Ledger — hierarchical development map</text><text x="12" y="49" font-size="17">All requirements reconciled. V = verified share of full provisional scope, not effort.</text>'+body+labels+'<text x="12" y="1580" font-size="12">Evidence stage: red planned/failed · orange source · yellow-green integrated · green verified · gray unknown. V includes unknown scope in denominator.</text></g></svg>\n';
}

function renderWorkIndex(inv){
 const ids=new Set();
 let md="# Development work index\n\nGenerated from the treemap hierarchy. IDs identify individual requirements. Scope weights are provisional; evidence stages are not completion percentages.\n";
 const allLeaves=n=>n.children?n.children.flatMap(allLeaves):[n];
 const domains=['Foundation','Social simulation','Economy','Crime and institutions','World and population','Product and delivery'];
 md+="\n## Acceptance evidence by domain\n\n| Domain | Contracts | Native or recorded passes | Known failed contracts | Open / not run | Provisional scope units |\n|---|---:|---:|---:|---:|---:|\n";
 for(const [i,name] of domains.entries()){
  const rows=inv.capabilities.filter(c=>c.id.startsWith((i+1)+'-')).flatMap(c=>c.workTree.flatMap(allLeaves));
  const passed=rows.filter(n=>n.verification?.result==='pass').length,failed=rows.filter(n=>n.verification?.result==='fail').length;
  md+="| "+name+" | "+rows.length+" | "+passed+" | "+failed+" | "+(rows.length-passed-failed)+" | "+rows.reduce((a,n)=>a+n.weight,0)+" |\n";
 }
 md+="\nCounts are product requirements, not effort or defect counts. Shared acceptance evidence can apply to multiple leaves; review overlapping provisional units rather than double-counting work. A native adapter/VM pass is not a real browser or release certification.\n";
 const failed=inv.capabilities.flatMap(c=>c.workTree.flatMap(allLeaves)).filter(n=>n.verification?.result==='fail');
 md+="\n## Known failed acceptance contracts\n"+failed.map(n=>"\n- "+n.id+" — "+n.name+": "+n.verification.scope).join("")+"\n";
 function walk(n,depth){
  if(!n.id||ids.has(n.id))throw Error("Missing or duplicate requirement ID: "+n.id);
  ids.add(n.id);
  if(n.children){if(!n.children.length||n.weight!==undefined)throw Error("Invalid parent: "+n.id);md+="\n"+"#".repeat(Math.min(6,3+depth))+" "+n.name+"\n\n";n.children.forEach(x=>walk(x,depth+1));}
  else {
   if(!Number.isFinite(n.weight)||n.weight<=0||!["planned","implemented","integrated","verified","unassessed"].includes(n.status)||!n.evidence)throw Error("Invalid requirement: "+n.id);
   if(n.acceptance){
    const v=n.verification;
    if(!n.acceptance.trim()||!n.weightRationale?.trim()||!Array.isArray(n.sources)||!n.sources.length||!v||!/^[0-9a-f]{40}$/.test(v.sourceRevision)||!["pass","fail","not-run"].includes(v.result)||(n.status==="verified")!==(v.result==="pass")||(v.result==="pass"&&(!Array.isArray(v.tests)||!v.tests.length||!v.command)))throw Error("Incomplete acceptance evidence: "+n.id);
    for(const source of n.sources){const f=source.split(":")[0];if(!fs.existsSync(path.join(root,f)))throw Error("Missing requirement source: "+n.id+" "+f);}
    for(const file of v.tests??[])if(!fs.existsSync(path.join(root,file)))throw Error("Missing requirement test: "+n.id+" "+file);
   }else throw Error("Requirement lacks acceptance contract: "+n.id);
   md+="\n- **"+n.id+" — "+n.name+"** ("+n.status+", "+n.weight+" units"+(n.provisional?", provisional":"")+") — "+n.evidence+(n.acceptance?" Acceptance: "+n.acceptance:"")+"\n";
   if(n.acceptance){const v=n.verification;md+="  - Verification: "+v.result+" ("+v.scope+", source "+v.sourceRevision.slice(0,8)+")"+(v.command?"; `"+v.command+"`":"")+". Weight rationale: "+n.weightRationale+"\n";md+="  - Source: "+n.sources.map(x=>{const f=x.split(":")[0];return "["+x+"](../"+f+")";}).join(", ")+"\n";if(v.tests?.length)md+="  - Tests: "+v.tests.map(f=>"["+f+"](../"+f+")").join(", ")+"\n";}
  }
 }
 for(const c of inv.capabilities){md+="\n## "+c.id+" "+c.name+"\n\n";if(!c.workTree?.length)throw Error("Missing scope: "+c.id);c.workTree.forEach(n=>walk(n,0));}
 return md;
}

function deriveRegistry(meta,inv){
 const caps=new Map(inv.capabilities.map(c=>[c.id,c]));
 if(caps.size!==meta.items.length||meta.items.some(i=>!caps.has(i.id)))throw Error('Capability coverage mismatch');
 const leaves=n=>n.children?n.children.flatMap(leaves):[n];
 return {...meta,items:meta.items.map(i=>{
  const c=caps.get(i.id),rows=c.workTree.flatMap(leaves);
  const started=rows.some(n=>['implemented','integrated','verified'].includes(n.status));
  const complete=rows.every(n=>['implemented','integrated','verified'].includes(n.status)&&n.verification?.result!=='fail');
  const verified=rows.every(n=>n.status==='verified');
  return {...i,scope:rows.reduce((s,n)=>s+n.weight,0),implementation:complete?'implemented':started?'partial':'planned',verification:verified?'accepted':rows.some(n=>n.status==='unassessed')?'unassessed':'not accepted',evidence:'docs/development-work-index.md'};
 })};
}
function generate(meta,inventory){
 const data=deriveRegistry(meta,inventory);
 const outputs=render(data);
 outputs['docs/development-work-index.md']=renderWorkIndex(inventory);
 outputs['docs/recursive-development-audit.svg']=renderRecursiveAudit(inventory);
 outputs['docs/development-work-atlas.svg']=outputs['docs/recursive-development-audit.svg'];
 return outputs;
}
const meta=JSON.parse(fs.readFileSync(path.join(root,'docs/development-registry.json'),'utf8'));
const inventory=JSON.parse(fs.readFileSync(path.join(root,'docs/architecture-inventory.json'),'utf8'));
const outputs=generate(meta,inventory);
for(const [name,content] of Object.entries(outputs)){const p=path.join(root,name);if(process.argv.includes('--check')){if(!fs.existsSync(p)||fs.readFileSync(p,'utf8')!==content){console.error('Stale: '+name);process.exitCode=1;}}else fs.writeFileSync(p,content);}
