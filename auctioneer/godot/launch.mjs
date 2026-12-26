import {makeAuctioneer} from '../server.mjs';import {appraisalArchive} from '../appraisal.mjs';import {fileURLToPath} from 'node:url';import {launchNativeDemo,requireGodot} from '../../tools/native-demo.mjs';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
assert.deepEqual(readFileSync(new URL('./trend_chart.gd',import.meta.url)),readFileSync(new URL('../../oracle/godot/trend_chart.gd',import.meta.url)),'Regenerate the shared chart from Oracle source');
const seed=Number(process.argv[2]||1851),weeks=Number(process.argv[3]||65);if(!Number.isInteger(seed)||!Number.isInteger(weeks)||weeks<17||weeks>260)throw Error('Usage: node auctioneer/godot/launch.mjs [seed] [17–260 weeks]');
requireGodot();
console.log('Preparing actual appraisal dossiers…');process.exitCode=await launchNativeDemo(makeAuctioneer(appraisalArchive(seed,weeks)),fileURLToPath(new URL('.',import.meta.url)),seed);
