import {buildDispatchArchive,makeDispatch} from '../server.mjs';import {fileURLToPath} from 'node:url';import {launchNativeDemo,requireGodot} from '../../tools/native-demo.mjs';
const seed=Number(process.argv[2]||1851),days=Number(process.argv[3]||28);if(!Number.isInteger(seed)||!Number.isInteger(days)||days<7||days>364)throw Error('Usage: node last-train/godot/launch.mjs [seed] [7–364 days]');
requireGodot();
console.log('Preparing actual dispatch windows…');process.exitCode=await launchNativeDemo(makeDispatch(buildDispatchArchive(seed,days)),fileURLToPath(new URL('.',import.meta.url)),seed);
