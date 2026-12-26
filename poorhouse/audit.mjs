import {reliefRounds,resolveRelief} from './relief.mjs';
for(const seed of [1851,1853]){
 const rounds=reliefRounds(seed,36);let paid=0,improved=0,worsened=0,same=0,max=0;
 for(const r of rounds){let budget=r.budget;const allocations=[];for(const c of r.claims){const amount=Math.min(c.max,budget);if(amount>0)allocations.push({recipient:c.recipient,amount});budget-=amount;}const x=resolveRelief(r,allocations);paid+=x.spent;max=Math.max(max,r.claims.length);const h=x.history.at(-1),delta=h.with.filter(p=>p.hungry).length-h.without.filter(p=>p.hungry).length;if(delta<0)improved++;else if(delta>0)worsened++;else same++;console.log(JSON.stringify({seed,week:r.week,households:r.claims.length,spent:x.spent,unused:x.unused,hungryWithout:h.without.filter(p=>p.hungry).length,hungryWith:h.with.filter(p=>p.hungry).length,money:x.money}));}
 console.log(JSON.stringify({seed,rounds:rounds.length,paid,improved,worsened,same,max}));
}
