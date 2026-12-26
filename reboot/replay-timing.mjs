// Existing campaign fixtures assumed immediate weekly settlement after a number of
// actions. Express those historical scenarios with actual player calendar commands.
// No special simulator or alternate action path: CLI and direct tests use act().
import { act } from './game.mjs';
const settled = new Set(['work','ship','host','study','purchase','sell','bet','pickpocket','theft','robbery','heist','fraud','extort','racket','protect']);
const inspect = new Set(['record','market','groups','people','map','portfolio','books','payroll','inspect','news','timeline','family','contacts','jobs']);
export function scheduledCommands(lines) {
  return lines.flatMap(line=>{
    const verb=line.trim().split(/\s+/)[0];
    if (!verb || inspect.has(verb) || ['wait','next','sleep','idle'].includes(verb)) return [line];
    return [line, settled.has(verb) ? 'next' : 'sleep 1'];
  });
}
export function replay(s, line) {
  for(const cmd of scheduledCommands([line])) act(s,cmd);
}
