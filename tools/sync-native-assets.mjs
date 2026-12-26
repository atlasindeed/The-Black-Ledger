import {copyFileSync,existsSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {join} from 'node:path';
const root=fileURLToPath(new URL('..',import.meta.url));
for(const game of ['missing-heir','gazette','last-train','oracle','poorhouse','auctioneer','penny']){
 const project=join(root,game,'godot');
 for(const name of ['ledger_theme.gd','layout_check.gd'])copyFileSync(join(root,'tools',name),join(project,name));
 if(['poorhouse','auctioneer','penny'].includes(game))copyFileSync(join(root,'missing-heir/godot/evidence_paper.gd'),join(project,'evidence_paper.gd'));
 if(['missing-heir','penny','gazette','auctioneer','poorhouse'].includes(game))copyFileSync(join(root,'tools','case_browser.gd'),join(project,'case_browser.gd'));
 if(game==='auctioneer')copyFileSync(join(root,'oracle/godot/trend_chart.gd'),join(project,'trend_chart.gd'));
}
console.log('Shared native presentation assets synchronized.');
