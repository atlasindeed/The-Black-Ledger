// Developer inspection only. The gameplay client must use explicit player
// scope via sceneFrame; a developer snapshot is never a player knowledge view.
import {load} from './save.mjs';
import {sceneFrame} from './scene-presence.mjs';
const [path,wardText,venue,site,focusText]=process.argv.slice(2);
if(!path||wardText==null||!venue){console.error('Usage: node inspect-scene.mjs SAVE WARD VENUE [SITE|-] [FOCUS_ACTOR_ID]');process.exit(1);}
try{
 const frame=sceneFrame(load(path),{mode:'developer',ward:Number(wardText),venue,siteId:site&&site!=='-'?site:null,focusActorId:focusText==null?null:Number(focusText)});
 process.stdout.write(JSON.stringify(frame,null,2)+'\n');
}catch(e){console.error('Scene unavailable: '+e.message);process.exitCode=1;}
