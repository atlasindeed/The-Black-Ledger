// One small data source, two generated views. Pinned D3 hierarchy is vendored
// for dependency-free, offline generation; see vendor/d3-hierarchy.LICENSE.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const d3 = require('./vendor/d3-hierarchy.cjs');
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const docsDir = resolve(rootDir, 'docs');
export const states = {
  verified: {label:'Verified slice', badge:'VERIFIED', color:'#346b54'},
  partial: {label:'Partial', badge:'PARTIAL', color:'#9a692e'},
  active: {label:'In progress', badge:'IN PROGRESS', color:'#325f87'},
  planned: {label:'Planned', badge:'PLANNED', color:'#414b56'}
};
const keys = ['verified','partial','active','planned'];
export function counts(units) {
  const result = {total:units.length,verified:0,partial:0,active:0,planned:0};
  for(const unit of units) {
    if(!Object.hasOwn(states,unit.status)) throw Error('Unknown status '+unit.status);
    result[unit.status]++;
  }
  return result;
}
export function validate(data, checkSources=false) {
  if(typeof data.title!=='string'||!data.title.trim()||!Array.isArray(data.groups)||!data.groups.length) throw Error('A titled nonempty map is required');
  if(data.review!==undefined){
    const r=data.review;
    if(!/^[a-f0-9]{40}$/.test(r.base)||!Array.isArray(r.checkpoints)||!r.checkpoints.length||
      !r.checkpoints.every(n=>Number.isInteger(n)&&n>0)||new Set(r.checkpoints).size!==r.checkpoints.length||
      typeof r.note!=='string'||!r.note.trim())throw Error('A review view needs its exact main base, unique PRs and explicit note');
  }
  const ids=new Set(), names=new Set(), priorities=new Set();
  for(const group of data.groups){
    if(typeof group.name!=='string'||!group.name.trim()||names.has(group.name)||!Array.isArray(group.units)||!group.units.length) throw Error('Every group needs a unique name and real units');
    names.add(group.name);
    for(const unit of group.units){
      for(const key of ['id','name','status','scope','evidence','source'])
        if(typeof unit[key]!=='string'||!unit[key].trim()) throw Error('Missing '+key+' on '+(unit.id||group.name));
      if(!/^[a-z][a-z0-9-]*$/.test(unit.id)||ids.has(unit.id)) throw Error('Duplicate/invalid ID '+unit.id);
      ids.add(unit.id);
      if(!Object.hasOwn(states,unit.status)) throw Error('Unknown status '+unit.status);
      if('weight' in unit||'weight' in group) throw Error('Size is derived from actual scoped units, not guessed weights');
      if(unit.priority!==undefined){
        if(!Number.isInteger(unit.priority)||unit.priority<1||priorities.has(unit.priority)) throw Error('Invalid or duplicate priority');
        priorities.add(unit.priority);
      }
      const pr=unit.source.match(/^https:\/\/github\.com\/atlasindeed\/VCS\/pull\/([1-9][0-9]*)$/);
      if(pr){
        if(!data.review?.checkpoints.includes(Number(pr[1])))throw Error('Review evidence must be declared in review.checkpoints');
      }else{
        if(!/^\.\.\/[a-zA-Z0-9_/-]+\.(md|mjs)$/.test(unit.source)) throw Error('Evidence must link to a local source or a declared private review PR');
        if(checkSources&&!existsSync(resolve(docsDir,unit.source))) throw Error('Missing evidence source '+unit.source);
      }
    }
  }
}
export function hierarchy(data) {
  validate(data);
  return d3.hierarchy({name:data.title,children:data.groups.map(group=>({name:group.name,children:group.units}))}).sum(d=>d.children?0:1);
}
export function layout(data,width,height) {
  const tree=hierarchy(data);
  d3.treemap().tile(d3.treemapSquarify.ratio(1)).size([width,height]).round(false)
    .paddingOuter(n=>n.depth===0?0:5).paddingTop(n=>n.depth===1?64:0)
    .paddingInner(n=>n.depth===0?8:4)(tree);
  return tree;
}
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const number = n => Number(n.toFixed(3));
const box = (x,y,w,h,attrs='')=>`<rect x="${number(x)}" y="${number(y)}" width="${number(Math.max(0,w))}" height="${number(Math.max(0,h))}" ${attrs}/>`;
const line = (x,y,size,value,attrs='')=>`<text x="${number(x)}" y="${number(y)}" font-size="${size}" ${attrs}>${esc(value)}</text>`;
function wrap(value,width,maxLines,startSize,minSize=12) {
  for(let size=startSize;size>=minSize;size--){
    const cap=Math.floor(width/(size*.60));
    if(cap<1)continue;
    const lines=[];
    for(const word of value.split(' ')){
      if(word.length>cap){lines.length=0;break;}
      if(lines.length && (lines.at(-1).length+word.length+1)<=cap) lines[lines.length-1]+=' '+word;
      else lines.push(word);
    }
    if(lines.length&&lines.length<=maxLines)return {size,lines};
  }
  throw Error('Label cannot fit: '+value+'; reduce chart scope or shorten label');
}
export function renderSvg(data) {
  validate(data);
  const width=1600,height=1012,margin=20,top=104;
  const mapHeight=height-top-42,mapWidth=width-margin*2;
  const tree=layout(data,mapWidth,mapHeight);
  const rootCounts=counts(tree.leaves().map(n=>n.data));
  const parts=[`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description">`,
    `<title id="title">${esc(data.title)} development map</title><desc id="description">Each rectangle is an assessed work unit. Its color and badge represent scoped evidence status; parent area and counts derive from its children. This is not an overall release completion estimate. A detailed index accompanies the map.</desc>`,
    '<g font-family="Arial, Helvetica, sans-serif" fill="#f4f4ee">',
    box(0,0,width,height,'fill="#172029" rx="8"'),
    line(margin,34,30,data.title.toUpperCase()+(data.review?'  /  REVIEW STACK MAP':'  /  DEVELOPMENT MAP'),'font-weight="700" letter-spacing=".65"'),
    line(margin,57,16,data.review?'Main '+data.review.base.slice(0,7)+' + open review PRs '+data.review.checkpoints.map(n=>'#'+n).join(', ')+' — not merged.':'One rectangle = one scoped acceptance unit. Not a release completion estimate.','fill="#bfc9d0"'),
    line(width-margin,57,16,rootCounts.verified+' verified · '+rootCounts.total+' scoped units','text-anchor="end" font-weight="700"')];
  let legendX=margin;
  for(const key of keys){
    const state=states[key];
    parts.push(box(legendX,74,17,17,`rx="3" fill="${state.color}"`));
    parts.push(line(legendX+24,88,16,state.label,'fill="#dbe2e7"'));
    legendX+=state.label.length*9+42;
  }
  for(const group of tree.children){
    const x=margin+group.x0,y=top+group.y0,w=group.x1-group.x0,h=group.y1-group.y0;
    const c=counts(group.children.map(n=>n.data));
    parts.push(`<g><title>${esc(group.data.name)} — ${c.verified} of ${c.total} scoped units verified</title>`);
    parts.push(box(x,y,w,h,'fill="#222d37" stroke="#60707c" stroke-width="1.2" rx="4"'));
    const header=wrap(group.data.name,w-24,1,23,14);
    parts.push(line(x+12,y+25,header.size,header.lines[0],'font-weight="700"'));
    parts.push(line(x+12,y+45,15,`${c.verified} / ${c.total} verified`,'fill="#c5cfd5"'));
    let barX=x+12;
    for(const key of keys){
      const barWidth=(w-24)*c[key]/c.total;
      if(barWidth>0)parts.push(box(barX,y+52,barWidth,5,`fill="${states[key].color}"`));
      barX+=barWidth;
    }
    for(const leaf of group.children){
      const u=leaf.data,s=states[u.status];
      const lx=margin+leaf.x0,ly=top+leaf.y0,lw=leaf.x1-leaf.x0,lh=leaf.y1-leaf.y0;
      parts.push(`<g id="unit-${esc(u.id)}"><title>${esc(u.name)} — ${esc(s.label)}. ${esc(u.scope)} Evidence: ${esc(u.evidence)}</title>`);
      parts.push(box(lx,ly,lw,lh,`fill="${s.color}" stroke="#101820" stroke-width="1" rx="2"`));
      const maxLines=Math.max(1,Math.floor((lh-38)/22));
      const label=wrap(u.name,lw-18,Math.min(maxLines,4),22,13);
      const textHeight=label.lines.length*(label.size+3);
      const base=ly+Math.max(label.size+10,(lh-textHeight-18)/2+label.size);
      const pr=u.source.match(/\/pull\/([0-9]+)$/);
      const marker=[u.priority!==undefined?'P'+u.priority:'',pr?'PR '+pr[1]:u.developerPrototype?'DEV ONLY':u.status==='active'?'NEXT':''].filter(Boolean).join(' · ');
      if(marker)parts.push(line(lx+9,ly+17,11,marker,'font-weight="700" fill="#e5ded0"'));
      label.lines.forEach((t,i)=>parts.push(line(lx+9,base+i*(label.size+3),label.size,t,'font-weight="700"')));
      if(lw<80||lh<55)throw Error('Unusable tile '+u.id);
      const badge=wrap(s.badge,lw-18,1,12,9);
      parts.push(line(lx+9,ly+lh-10,badge.size,badge.lines[0],'font-weight="700" opacity=".95" letter-spacing=".5"'));
      parts.push('</g>');
    }
    parts.push('</g>');
  }
  parts.push(line(margin,height-15,14,'Area = scoped acceptance units, not release completion. DEV ONLY identifies a separate prototype.','fill="#bfc9d0"'),'</g></svg>','');
  return parts.join('\n');
}
const md = s => String(s).replace(/\|/g,'\\|').replace(/\n/g,' ');
export function renderIndex(data){
  validate(data);
  const lines=[`# ${data.title} — Development map evidence`,'','[Home](../README.md) · [Roadmap](../ROADMAP.md) · [Development status](development-status.md)','','![Development map](development-map.svg)','','**How to read it.** Each rectangle represents one defined, equally sized acceptance unit, not a share of total effort or a release-completion estimate. Larger groups have more defined units. Verified means that the narrowly described scope has relevant evidence; it does not mean the whole underlying system is finished. Partial means implemented in part; in progress means active work; planned means not yet evidenced in the integrated build.','','Edit only [development-map.json](development-map.json), recording the evidence and scope of each changed unit. Run `npm run map` to refresh this index and the SVG; `npm run map:check` checks whether both are current. No install, hosting, or other tracker is needed. Keep roadmap priorities 1–5 aligned with [the roadmap](../ROADMAP.md).',''];
  if(data.review)lines.splice(7,0,'**Review-stack view, not merged:** Main baseline `'+data.review.base+'`. Review evidence '+data.review.checkpoints.map(n=>'[#'+n+'](https://github.com/atlasindeed/VCS/pull/'+n+')').join(', ')+'. '+data.review.note+' Verified review slices are shown separately from the broader incomplete milestones; the game on main has not advanced just because a review PR passed.','');
  for(const g of data.groups){
    const c=counts(g.units);
    lines.push(`## ${g.name} — ${c.verified}/${c.total} verified units`,'','| Scoped unit | Evidence state | Scope and acceptance evidence |','|---|---|---|');
    for(const u of g.units) lines.push(`| ${u.priority!==undefined?'**'+u.priority+'.** ':''}${md(u.name)} | ${states[u.status].label} | ${md(u.scope)} ${md(u.evidence)} [Evidence](${u.source}) |`);
    lines.push('');
  }
  lines.push('','*Generated from development-map.json; do not edit this page directly.*','');
  return lines.join('\n');
}
function main(){
  const args=process.argv.slice(2);
  if(args.length&&!(args.length===1&&args[0]==='--check'))throw Error('Usage: node tools/render-development-map.mjs [--check]');
  const check=args.includes('--check');
  const data=JSON.parse(readFileSync(resolve(docsDir,'development-map.json'),'utf8'));
  validate(data,true);
  for(const [name,render] of [['development-map.svg',renderSvg],['development-map.md',renderIndex]]){
    const path=resolve(docsDir,name), generated=render(data);
    if(check){
      if(!existsSync(path)||readFileSync(path,'utf8')!==generated)throw Error(name+' is stale; run npm run map');
    }else writeFileSync(path,generated);
  }
  console.log(check?'Development map is current.':'Generated development map and evidence index.');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main();

