// One anthology entry point. Each game retains its own actual archive and
// validator; this registry only launches the existing native/web clients.
import {spawn} from 'node:child_process';import {createInterface} from 'node:readline/promises';import {fileURLToPath} from 'node:url';import {resolve} from 'node:path';
export const games=Object.freeze([
 {id:'heir',title:'The Missing Heir',dir:'missing-heir',length:104,min:52,max:1040,unit:'weeks',port:8765},
 {id:'gazette',title:'The Gazette',dir:'gazette',length:104,min:26,max:1040,unit:'weeks',port:8766},
 {id:'dispatch',title:'The Last Train',dir:'last-train',length:28,min:7,max:364,unit:'days',port:8767},
 {id:'oracle',title:'The Oracle of Blackwater',dir:'oracle',length:12,min:5,max:80,unit:'quarters',port:8768},
 {id:'poorhouse',title:'The Poorhouse',dir:'poorhouse',length:40,min:18,max:104,unit:'weeks',port:8769},
 {id:'auctioneer',title:'The Auctioneer',dir:'auctioneer',length:65,min:17,max:260,unit:'weeks',port:8770},
 {id:'penny',title:'A Penny for Your Thoughts',dir:'penny',length:104,min:13,max:260,unit:'weeks',port:8771}
]);
export function launchPlan(id,mode='godot',seed=1851,length){
 const g=games.find(x=>x.id===id||String(games.indexOf(x)+1)===String(id));
 if(!g||!['godot','web'].includes(mode))throw Error('Choose a listed game and godot or web');
 const n=length==null?g.length:Number(length),s=Number(seed);if(!Number.isSafeInteger(s)||!Number.isSafeInteger(n)||n<g.min||n>g.max)throw Error('Archive length must be '+g.min+'–'+g.max+' '+g.unit+' and seed must be a whole number');
 return {game:g,mode,args:[g.dir+(mode==='godot'?'/godot/launch.mjs':'/server.mjs'),String(s),String(n),...(mode==='web'?[String(g.port)]:[])]};
}
function menu(){console.log('\nTHE BLACK LEDGER · Seven games, one recorded city\n');for(const [i,g] of games.entries())console.log(`${i+1}. ${g.title} · ${g.length} ${g.unit} archive`);}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 let [id,mode,seed,length]=process.argv.slice(2);if(id==='--list'){menu();process.exit(0);}
 if(!id){if(!process.stdin.isTTY){menu();console.log('\nUsage: npm run play:games -- [1–7|id] [godot|web] [seed] [archive length]');process.exit(0);}
  menu();const rl=createInterface({input:process.stdin,output:process.stdout});try{id=(await rl.question('\nChoose a game: ')).trim();if(!id)process.exit(0);mode=(await rl.question('Native Godot or browser? [godot/web] (godot): ')).trim()||'godot';}finally{rl.close();}
 }
 const plan=launchPlan(id,mode||'godot',seed??1851,length);console.log('Opening '+plan.game.title+' ('+plan.mode+')…');
 const root=resolve(fileURLToPath(new URL('..',import.meta.url)));await new Promise((ok,fail)=>{const c=spawn(process.execPath,plan.args,{cwd:root,stdio:'inherit'});c.once('error',fail);c.once('exit',code=>{process.exitCode=code??1;ok();});});
}
