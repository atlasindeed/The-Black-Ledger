import {makePenny} from '../server.mjs';import {deductionArchive} from '../deduction.mjs';import {fileURLToPath} from 'node:url';import {launchNativeDemo,requireGodot} from '../../tools/native-demo.mjs';
const seed=Number(process.argv[2]||1851),weeks=Number(process.argv[3]||104);if(!Number.isInteger(seed)||!Number.isInteger(weeks)||weeks<13||weeks>260)throw Error('Usage: node penny/godot/launch.mjs [seed] [13–260 weeks]');
requireGodot();
console.log('Preparing actual archived biographies…');process.exitCode=await launchNativeDemo(makePenny(deductionArchive(seed,weeks)),fileURLToPath(new URL('.',import.meta.url)),seed);
