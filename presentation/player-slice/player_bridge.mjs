import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {projectPlayer} from './player_projection.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
const root=await fs.realpath(path.dirname(fileURLToPath(import.meta.url)));
const eq=(a,b)=>process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b;
async function plain(p,kind){const st=await fs.lstat(p);if(st.isSymbolicLink()||!(kind==='dir'?st.isDirectory():st.isFile())||!eq(await fs.realpath(p),p))throw Error('unsafe local file');}
async function mkdir(p){await fs.mkdir(p).catch(e=>{if(e.code!=='EEXIST')throw e});await plain(p,'dir');}
async function hashTree(dir){let lines=[];for(const e of (await fs.readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){const q=path.join(dir,e.name);if(e.isSymbolicLink())throw Error('linked source');if(e.isDirectory())lines.push(e.name+':'+await hashTree(q));else if(e.isFile())lines.push(e.name+':'+digest(await fs.readFile(q)));}return digest(lines.join('\n'));}
const actions=['new','refresh','walk','work','buybread','eat','sleep','rentroom'];
async function run(){
 const [trust,repoArg,action,id='',target='',...extra]=process.argv.slice(2);
 if(trust!=='--trusted-checkout'||!repoArg||!actions.includes(action)||extra.length||Number(process.versions.node.split('.')[0])<22)throw Error('invalid arguments');
 if(action==='new'&&(id||target)||action!=='new'&&!/^player-[a-f0-9]{32}$/.test(id)||['walk','work'].includes(action)&&!/^(0|[1-9]\d{0,4})$/.test(target)||!['walk','work'].includes(action)&&target)throw Error('invalid arguments');
 const repo=await fs.realpath(path.resolve(repoArg)),rel=path.relative(repo,root);if(!rel||(!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel)))throw Error('extract outside trusted checkout');
 const engine=path.join(repo,'reboot');await plain(engine,'dir');
 const fingerprint=await hashTree(engine);
 const local=async name=>{let f=path.join(engine,name+'.mjs');await plain(f,'file');return import(pathToFileURL(f).href)};
 const {start,act}=await local('game'),{save,load}=await local('save'),{calendar}=await local('clock'),{observeSiteSigns}=await local('information');
 const campaigns=path.join(root,'player-campaigns');await mkdir(campaigns);
 const campaign=action==='new'?'player-'+randomUUID().replaceAll('-',''):id,folder=path.join(campaigns,campaign);
 if(action==='new')await fs.mkdir(folder);await plain(folder,'dir');
 const lockPath=path.join(folder,'lock');const lock=await fs.open(lockPath,'wx');
 try{
  const file=path.join(folder,'campaign.json'),meta=path.join(folder,'metadata.json');
  let s;
  if(action==='new'){s=start(1851);observeSiteSigns(s,s.people[s.playerId]);await fs.writeFile(meta,JSON.stringify({version:1,campaign,fingerprint,repo}),{flag:'wx'});}
  else{await plain(meta,'file');await plain(file,'file');const m=JSON.parse(await fs.readFile(meta));if(m.version!==1||m.campaign!==campaign||!eq(m.repo,repo)||m.fingerprint!==fingerprint)throw Error('different campaign source');s=load(file);}
  let before=projectPlayer(s,calendar),message='',ok=true;
  if(action!=='new'&&action!=='refresh'){
   const p=s.people[s.playerId];let cmd='';
   if(action==='walk'){if(!s.wards[Number(target)])throw Error('unknown district');cmd='walk '+target;}
   if(action==='work'){
    const known=before.signs.find(x=>x.id===Number(target)&&x.nearby&&x.open),b=s.firms[Number(target)];
    if(!known||!b||b.illicit!==false||b.house||!['bread','cloth','freight','tuition'].includes(b.market))throw Error('Choose a nearby observed lawful workplace.');
    cmd='work '+target;
   }
   if(action==='buybread'){
    if(!before.signs.some(x=>x.nearby&&x.open&&x.type==='bakery'))throw Error('Choose a nearby bakery.');
    cmd='buybread 1';
   }
   if(action==='eat')cmd='eat';
   if(action==='sleep')cmd='sleep 8h';
   if(action==='rentroom')cmd='rentroom';
   try{const result=act(s,cmd);message=result?.forcedRest?'Exhaustion forced rest.': 'Action resolved.';}
   catch{message='Action unavailable. Check your funds, location, condition or eligibility.';ok=false;}
   observeSiteSigns(s,s.people[s.playerId]);
  }
  const view=projectPlayer(s,calendar);
  if(action!=='refresh'){
   try{await fs.lstat(file+'.tmp');throw Error('interrupted temporary save');}catch(e){if(e.code!=='ENOENT')throw e;}
   save(s,file);await plain(file,'file');assert.deepEqual(projectPlayer(load(file),calendar),view);
  }
  return {schema:'blackwater.player-result.v1',ok,action,campaign,message,view};
 }finally{await lock.close();await fs.unlink(lockPath);}
}
try{console.log(JSON.stringify(await run()));}catch{console.log(JSON.stringify({schema:'blackwater.player-result.v1',ok:false,message:'Could not complete that request. Confirm the trusted checkout, selected local campaign and valid action.'}));process.exitCode=1;}
