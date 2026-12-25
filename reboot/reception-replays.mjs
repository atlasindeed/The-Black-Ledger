// Actual ordinary fictional non-transactional reception/desk shifts only.
// No service operations, sexual activity, substance processing/sales or
// collection. Templates use existing abstract time, payroll and consequences.
export const receptionReplays=[
 {name:'reception-fresh',role:'venue-reception',employer:2,assignment:1,
  prerequisites:['sleep 8h','idle 10h','go market','meet 2','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 13h','go market','askduty 2 venue-reception','walk 2','sleep 3h','sleep 6h'],
  day:['idle 2h','dutyshift 1','walk 3','buybread','eat','walk 2','rentroom','idle 5h','sleep 9h']},
 {name:'desk-fresh',role:'venue-desk-clerk',employer:5,assignment:2,
  prerequisites:['sleep 8h','idle 16h','sleep 8h','idle 9h','go reading-room','meet 5','walk 1','walk 2','sleep 8h','idle 16h','sleep 8h','idle 16h','sleep 8h','idle 11h','go reading-room','askduty 5 venue-desk-clerk','walk 1','walk 2','sleep 8h','idle 3h','walk 3','askduty 5 venue-desk-clerk','walk 2','idle 10h','sleep 8h'],
  day:['idle 1h','walk 1','walk 0','dutyshift 2','walk 1','walk 2','walk 3','buybread','eat','walk 2','rentroom','idle 2h','sleep 9h']}
];
