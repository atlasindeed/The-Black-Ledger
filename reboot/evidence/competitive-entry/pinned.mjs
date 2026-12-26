import { createHash } from 'node:crypto';
import { startCampaign } from './campaign-start.mjs';
import { advanceWorld } from './game.mjs';
import { readFileSync } from 'node:fs';
const pottery = JSON.parse(readFileSync(new URL('./industry-pottery-example.json', import.meta.url)));
pottery.nodes.at(-1).workers = 1;
for (const seed of [1851, 1853]) {
  const s = startCampaign(seed, { extraIndustries: [pottery] });
  for (let i = 1; i <= 104; i++) {
    advanceWorld(s, 1);
    if (i % 52 === 0) console.log(seed, i, createHash('sha256').update(JSON.stringify(s)).digest('hex'));
  }
}
