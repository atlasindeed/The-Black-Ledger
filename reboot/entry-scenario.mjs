// One common stress profile for the terminal, tests and paired controls.
import { readFileSync } from 'node:fs';
export function potteryScenario(workers = 1) {
  const pottery = JSON.parse(readFileSync(new URL('./industry-pottery-example.json', import.meta.url)));
  pottery.nodes.at(-1).workers = workers;
  return [pottery];
}
