// Deterministic ordinary fictional game replay fixtures; no hidden state grants.
// The stories use generic workplace attendance and review only.
import {readFileSync} from 'node:fs';
const base=JSON.parse(readFileSync(new URL('assignment-established-day.json',import.meta.url),'utf8'));
export const roleReplays=[
 {name:'tavern-attendant-established',role:'tavern-staff',employer:1,expectedScene:'public-house',assignment:3,
  prerequisites:base.prerequisites.map(c=>c==='askduty 1 watch'?'askduty 1 tavern-staff':c),day:base.day},
 {name:'hall-clerk-fresh',role:'hall-clerk',employer:4,expectedScene:'entertainment-hall',assignment:1,
  prerequisites:['sleep 8h','idle 10h','go market','meet 4','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 13h','go market','askduty 4 hall-clerk','walk 2','sleep 3h','sleep 6h'],
  day:['walk 3','walk 4','walk 5','dutyshift 1','walk 4','walk 3','buybread','walk 2','rentroom','eat','idle 3h','sleep 9h']},
 {name:'warehouse-porter-fresh',role:'goods-porter',employer:3,expectedScene:'warehouse',assignment:1,
  prerequisites:['sleep 8h','idle 9h','go reading-room','meet 3','walk 1','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 11h','go reading-room','askduty 3 goods-porter','walk 1','walk 2','sleep 2h','sleep 6h'],
  day:['idle 2h','walk 1','dutyshift 1','walk 2','rentroom','walk 3','buybread','eat','idle 2h','reviewduty 1','walk 2','sleep 9h']},
 {name:'office-bookkeeper-fresh',role:'office-bookkeeper',employer:6,expectedScene:'office',assignment:1,school:true,
  prerequisites:['sleep 8h','walk 3','work 12','walk 4','walk 5','study','meet 6','walk 4','walk 3','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 9h','go garden','askduty 6 office-bookkeeper','walk 4','walk 3','walk 2','sleep 1h','sleep 6h'],
  day:['idle 2h','walk 3','dutyshift 1','buybread','eat','walk 2','rentroom','idle 5h','sleep 9h']},
 {name:'school-bookkeeper-established',role:'office-bookkeeper',employer:14,expectedScene:'school',assignment:3,school:true,
  prerequisites:['sleep 8h','walk 3','work 12','walk 4','walk 5','study','meet 14','walk 4','walk 3','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 9h','go garden','askduty 14 office-bookkeeper','walk 4','walk 3','walk 2','sleep 8h','walk 3','work 12','walk 2','idle 4h','go reading-room','walk 1','walk 2','sleep 8h','idle 4h','walk 3','askduty 14 office-bookkeeper','walk 2','rentroom','idle 9h','sleep 8h'],
  day:['idle 3h','walk 3','askduty 14 office-bookkeeper','walk 4','walk 5','dutyshift 3','walk 4','walk 3','buybread','reviewduty 3','walk 2','eat','sleep 8h']}
];
