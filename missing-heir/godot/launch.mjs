import {startCampaign} from '../../reboot/campaign-start.mjs';import {advanceWorld} from '../../reboot/game.mjs';import {makeCourt} from '../server.mjs';import {fileURLToPath} from 'node:url';import {launchNativeDemo,requireGodot} from '../../tools/native-demo.mjs';
const seed=Number(process.argv[2]||1851),weeks=Number(process.argv[3]||104);if(!Number.isInteger(seed)||!Number.isInteger(weeks)||weeks<52||weeks>1040)throw Error('Usage: node missing-heir/godot/launch.mjs [seed] [52–1040 weeks]');
requireGodot();
console.log('Preparing the actual Blackwater probate archive…');const s=startCampaign(seed);advanceWorld(s,weeks);process.exitCode=await launchNativeDemo(makeCourt(s),fileURLToPath(new URL('.',import.meta.url)),seed);
