import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomUUID,createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {startCampaign} from '../reboot/campaign-start.mjs';
import {advanceWorld} from '../reboot/game.mjs';
import {playableCases, caseSummary, caseProjection, openedDocument, verifyClaim, verifyFullClaim} from './cases.mjs';
const here=new URL('./',import.meta.url);
export function makeCourt(state){
 const cases=new Map(playableCases(state).map(e=>[e.id,e])),sessions=new Map(),archiveKey=createHash("sha256").update(JSON.stringify([...cases.values()].map(caseSummary))).digest("hex");
 return createServer(async(req,res)=>{
  const json=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
  try{
   const url=new URL(req.url,'http://localhost');
   if(req.method==='GET'&&url.pathname==='/api/cases'){res.setHeader('X-Blackwater-Archive',archiveKey);return json(200,[...cases.values()].map(caseSummary));}
   if(req.method==='POST'){
    let body='';for await(const c of req){body+=c;if(body.length>8192)return json(413,{error:'Request too large'});}
    const p=JSON.parse(body||'{}');
    if(url.pathname==='/api/begin'){
     const e=cases.get(p.caseId);if(!e)return json(404,{error:'No such estate'});
     const id=randomUUID();sessions.set(id,{caseId:e.id,opened:[],complete:false});
     return json(200,{session:id,...caseProjection(e)});
    }
    const session=sessions.get(p.session);if(!session)return json(400,{error:'Open an estate first.'});
    const e=cases.get(session.caseId);
    if(url.pathname==='/api/document'){
     const d=openedDocument(e,p.documentId);
     if(!session.opened.includes(d.id))session.opened.push(d.id);
     return json(200,d);
    }
    if(url.pathname==='/api/claim'||url.pathname==='/api/audit'){
     const verdict=url.pathname==='/api/audit'?verifyFullClaim(e,session.opened,p.claim??{}):verifyClaim(e,session.opened,p.claim??{});
     if(verdict.accepted)session.complete=true;
     return json(200,verdict);
    }
   }
   const files={'/':['index.html','text/html; charset=utf-8'],'/app.js':['app.js','application/javascript'],'/shared/slice-flow.js':['../tools/slice-web-flow.js','application/javascript'],'/shared/slice-flow.css':['../tools/slice-web-flow.css','text/css'],'/style.css':['style.css','text/css']};
   if(req.method==='GET'&&files[url.pathname]){const [file,type]=files[url.pathname];res.writeHead(200,{'Content-Type':type});return res.end(await readFile(new URL(file,here)));}
   return json(404,{error:'Page not found'});
  }catch(e){return json(400,{error:e?.message??'Invalid request'});}
 });
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 const seed=Number(process.argv[2]||1851),weeks=Number(process.argv[3]||260),port=Number(process.argv[4]||8765);
 if(!Number.isInteger(seed)||!Number.isInteger(weeks)||weeks<52||weeks>1040||!Number.isInteger(port))throw Error('Usage: node missing-heir/server.mjs [seed] [52-1040 weeks] [port]');
 console.log('Opening the Blackwater archives from a real seeded campaign. Please wait…');
 const s=startCampaign(seed);advanceWorld(s,weeks);
 const cases=playableCases(s);console.log(cases.length+' cases from '+(s.estateRegistry?.length??0)+' settled estates.');
 makeCourt(s).listen(port,'127.0.0.1',()=>console.log('The Missing Heir: http://127.0.0.1:'+port));
}
