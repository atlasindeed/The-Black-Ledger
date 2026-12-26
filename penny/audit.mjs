import assert from 'node:assert/strict';import {deductionArchive,deductionView,solveDeduction} from './deduction.mjs';
const evidence=['clue:0','clue:1','clue:2'];
for(const seed of [1851,1853]){
 const rs=deductionArchive(seed,104);let wrong=0,close=0;const domains={};for(const r of rs){const v=deductionView(r);assert.equal(v.target,undefined);for(const c of v.clues)domains[c.domain]=(domains[c.domain]??0)+1;let correct=0;for(const c of r.candidates){const out=solveDeduction(r,c.id,evidence);if(out.correct)correct++;else{wrong++;assert.equal(out.resident,undefined);if(out.links.filter(x=>x.matched).length===2)close++;}}assert.equal(correct,1);}
 console.log(JSON.stringify({seed,cases:rs.length,wrongRejected:wrong,decoysWithTwoOfThree:close,domains}));
}
