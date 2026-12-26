// Common fictional carried-space accounting; a worn item occupies its
// equipment slot rather than loose bag space. Household/estate custody is
// not on the actor. Legacy commodity inventory remains the actual stock.
export const carryingLimit=p=>16;
export const durableVolume=x=>x.volume??1;
export const looseDurableSpace=p=>(p.durables??[]).filter(x=>x.type==='person'&&x.holder===p.id&&!x.equipped).reduce((n,x)=>n+durableVolume(x),0);
export const commoditySpace=p=>Object.values(p.stock??{}).reduce((n,x)=>n+x,0);
export const carryingUsed=p=>commoditySpace(p)+looseDurableSpace(p);
export const stockCapacity=p=>Math.max(0,carryingLimit(p)-looseDurableSpace(p));
export const carryingRemaining=p=>Math.max(0,carryingLimit(p)-carryingUsed(p));
export const carryingView=p=>({limit:carryingLimit(p),used:carryingUsed(p),remaining:carryingRemaining(p)});
