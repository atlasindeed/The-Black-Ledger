import {makeOracle} from '../server.mjs';import {archive} from '../forecast.mjs';import {fileURLToPath} from 'node:url';import {launchNativeDemo,requireGodot} from '../../tools/native-demo.mjs';
const seed=Number(process.argv[2]||1851),quarters=Number(process.argv[3]||12);if(!Number.isInteger(seed)||!Number.isInteger(quarters)||quarters<5||quarters>80)throw Error('Usage: node oracle/godot/launch.mjs [seed] [5–80 quarters]');
requireGodot();
console.log('Preparing recorded quarterly observations…');process.exitCode=await launchNativeDemo(makeOracle(archive(seed,quarters)),fileURLToPath(new URL('.',import.meta.url)),seed);
