import {randomUUID,createHash} from 'node:crypto';
import {runStarts,beginRun,runView,publishRun,reviewRun} from './editorial-run.mjs';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {startCampaign} from '../reboot/campaign-start.mjs';
import {advanceWorld} from '../reboot/game.mjs';
import {editions,editionView,gradeEdition} from './news.mjs';
const here=new URL('./',import.meta.url);
export function makeGazette(state){
 const issues=new Map(editions(state).map(e=>[e.week,e]));
 const runs=new Map(),archiveKey=createHash("sha256").update(JSON.stringify([...issues.values()].map(editionView))).digest("hex");
 return createServer(async(req,res)=>{
  const json=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify(body));};
  try{
   const url=new URL(req.url,'http://localhost');
   if(req.method==='GET'&&url.pathname==='/api/issues'){res.setHeader('X-Blackwater-Archive',archiveKey);return json(200,[...issues.values()].map(e=>({week:e.week,stories:e.items.length})));}
   if(req.method==='GET'&&url.pathname==='/api/issue'){const e=issues.get(Number(url.searchParams.get('week')));return e?json(200,editionView(e)):json(404,{error:'Choose an available edition'});}
   if(req.method==='POST'&&url.pathname==='/api/publish'){let body='';for await(const chunk of req){body+=chunk;if(body.length>8192)return json(413,{error:'Request too large'});}const {week,selected}=JSON.parse(body||'{}'),e=issues.get(week);if(!e)return json(404,{error:'Unknown edition'});return json(200,gradeEdition(state,e,selected));}
   if(req.method==='GET'&&url.pathname==='/api/run/starts')return json(200,runStarts(issues));
   if(req.method==='POST'&&['/api/run/start','/api/run/publish','/api/run/review'].includes(url.pathname)){
    let body='';for await(const chunk of req){body+=chunk;if(body.length>8192)return json(413,{error:'Request too large'});}
    const data=JSON.parse(body||'{}');
    if(url.pathname==='/api/run/start'){const run=beginRun(issues,data.week),id=randomUUID();runs.set(id,run);return json(200,{id,...runView(state,issues,run)});}
    const run=runs.get(data.id);if(!run)return json(404,{error:'Unknown editorial run'});
    return json(200,{id:data.id,...(url.pathname==='/api/run/publish'?publishRun(state,issues,run,data):reviewRun(state,issues,run))});
   }
   const files={'/':['index.html','text/html; charset=utf-8'],'/style.css':['style.css','text/css'],'/app.js':['app.js','application/javascript'],'/shared/slice-flow.js':['../tools/slice-web-flow.js','application/javascript'],'/shared/slice-flow.css':['../tools/slice-web-flow.css','text/css']};
   if(req.method==='GET'&&files[url.pathname]){const [f,type]=files[url.pathname];res.writeHead(200,{'Content-Type':type});return res.end(await readFile(new URL(f,here)));}
   return json(404,{error:'No such page'});
  }catch(e){return json(400,{error:e.message});}
 });
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const seed=Number(process.argv[2]||1851),weeks=Number(process.argv[3]||104),port=Number(process.argv[4]||8766);
 if(!Number.isInteger(seed)||!Number.isInteger(weeks)||weeks<26||weeks>1040)throw Error('Usage: node gazette/server.mjs [seed] [26–1040 weeks] [port]');
 const s=startCampaign(seed);advanceWorld(s,weeks);
 console.log(editions(s).length+' weekly editions');
 makeGazette(s).listen(port,'127.0.0.1',()=>console.log('The Gazette: http://127.0.0.1:'+port));
}
