// One host boundary for native standalone clients over their existing local API.
// No game state is created here and no external address is contacted.
import {spawn,spawnSync} from 'node:child_process';import {mkdtempSync,mkdirSync,rmSync,readdirSync,cpSync,readFileSync,existsSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
// Package every native project with generated, byte-identical shared assets.
// The canonical source is maintained once. Refuse silent drift.
export function assertSharedNativeAssets(project){
 const folder=fileURLToPath(new URL('.',import.meta.url));
 for(const file of ['ledger_theme.gd','layout_check.gd'])assert.deepEqual(readFileSync(join(project,file)),readFileSync(join(folder,file)),'Shared native asset drift: '+file);
 if(existsSync(join(project,'desk.gd'))||existsSync(join(project,'penny.gd'))||existsSync(join(project,'editor.gd'))||existsSync(join(project,'auction.gd'))||existsSync(join(project,'review.gd'))||existsSync(join(project,'case_browser.gd')))assert.deepEqual(readFileSync(join(project,'case_browser.gd')),readFileSync(join(folder,'case_browser.gd')),'Shared case browser drift');
 if(existsSync(join(project,'evidence_paper.gd')))assert.deepEqual(readFileSync(join(project,'evidence_paper.gd')),readFileSync(join(folder,'../missing-heir/godot/evidence_paper.gd')),'Shared paper drift');
 if(existsSync(join(project,'trend_chart.gd')))assert.deepEqual(readFileSync(join(project,'trend_chart.gd')),readFileSync(join(folder,'../oracle/godot/trend_chart.gd')),'Shared chart drift');
}
// Shared fast preflight. The seven standalone launchers call this before
// generating their source archives. A Windows console executable (or unix
// executable) with spaces in its path is spawned directly, not through a shell.
export function godotVersionSupported(version){
 const match=String(version).trim().match(/^(\d+)\.(\d+)(?:\.\d+)?(?:[.\s]|$)/);
 return !!match&&Number(match[1])===4&&Number(match[2])>=8;
}
export function requireGodot(executable=process.env.GODOT||'godot'){
 const result=spawnSync(executable,['--version'],{encoding:'utf8',timeout:10000,windowsHide:true});
 const version=String(result.stdout||'').trim().split(/\r?\n/).find(godotVersionSupported);
 if(result.error||result.status!==0||!version){
  const detail=result.error?.message||String(result.stdout||result.stderr||'No supported version reported').trim();
  throw Error('Godot 4.8+ (4.x) is required for native play. Install Godot, put its executable on PATH, or set GODOT to its full executable path (Windows: use the console executable). Browser mode does not require Godot. Detail: '+detail);
 }
 return version;
}
async function withLocalServer(server,action){
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 try{return await action(String(server.address().port));}finally{await new Promise(resolve=>server.close(resolve));}
}
export async function launchNativeDemo(server,project,seed){
 assertSharedNativeAssets(project);
 return withLocalServer(server,port=>new Promise((resolve,reject)=>{
  const child=spawn(process.env.GODOT||'godot',['--path',project,'--','--port',port,'--seed',String(seed)],{stdio:'inherit'});
  child.once('error',reject);child.once('exit',code=>resolve(code??1));
 }));
}
function runGodot(args,env){return new Promise((resolve,reject)=>{
 const child=spawn(process.env.GODOT||'godot',args,{env});let output='';child.stdout.on('data',x=>output+=x);child.stderr.on('data',x=>output+=x);
 const timeout=setTimeout(()=>{child.kill();reject(Error('Godot proof timed out'));},120000);
 child.once('error',e=>{clearTimeout(timeout);reject(e);});child.once('exit',code=>{clearTimeout(timeout);console.log(output);if(code!==0||/SCRIPT ERROR|Parse Error/.test(output))reject(Error('Godot proof failed'));else resolve(output);});
});}
export async function proveNativeDemo({server,source,extraArgs=[],expected}){
 assertSharedNativeAssets(source);
 const dir=mkdtempSync(join(tmpdir(),'native-demo-proof-')),project=join(dir,'project');mkdirSync(project);
 try{
  for(const entry of readdirSync(source,{withFileTypes:true}))if(entry.isFile()&&/\.(gd|tscn|godot)$/.test(entry.name))cpSync(join(source,entry.name),join(project,entry.name));
  for(const sub of ['cache','config','data'])mkdirSync(join(dir,sub));
  const env={...process.env,HOME:dir,XDG_CACHE_HOME:join(dir,'cache'),XDG_CONFIG_HOME:join(dir,'config'),XDG_DATA_HOME:join(dir,'data')};
  return await withLocalServer(server,async port=>{
   await runGodot(['--headless','--editor','--import','--path',project],env);
   const output=await runGodot(['--headless','--path',project,'--script','verify.gd','--','--port',port,...extraArgs],env);
   assert.match(output,expected);return output;
  });
 }finally{rmSync(dir,{recursive:true,force:true});}
}
