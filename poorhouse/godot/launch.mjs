import {makePoorhouse} from '../server.mjs';import {reliefRounds} from '../relief.mjs';import {fileURLToPath} from 'node:url';import {launchNativeDemo,requireGodot} from '../../tools/native-demo.mjs';
const seed=Number(process.argv[2]||1851),weeks=Number(process.argv[3]||40);if(!Number.isInteger(seed)||!Number.isInteger(weeks)||weeks<18||weeks>104)throw Error('Usage: node poorhouse/godot/launch.mjs [seed] [18–104 weeks]');
requireGodot();
console.log('Preparing actual relief dockets…');process.exitCode=await launchNativeDemo(makePoorhouse(reliefRounds(seed,weeks)),fileURLToPath(new URL('.',import.meta.url)),seed);
