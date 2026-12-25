// Player-visible fields only. No developer exporter or raw business/person state.
export function projectPlayer(s,calendar){
 const p=s.people[s.playerId],ward=i=>({id:i,name:s.wards[i]?.name??'Unknown district'});
 const t=calendar(s);
 const signs=Object.values(p.knownSigns??{}).filter(x=>['bakery','textile mill','railway','school'].includes(x.type)).map(x=>({
  id:x.site,name:x.name,type:x.type,ward:ward(x.ward),open:!!x.open,seen_unit:x.observedUnit,seen_week:x.observedWeek,
  nearby:x.ward===p.locationWard
 })).sort((a,b)=>a.id-b.id);
 return {schema:'blackwater.player-view.v1',person:{name:p.name,age:p.age},cash:p.cash,food_portions:p.foodStock||0,
  hungry:!!p.hungry,home:{...ward(p.homeWard),kind:p.residence?.kind??'unknown'},location:ward(p.locationWard),
  clock:{unit:s.clock.units,week:t.week,day:t.day,hour:t.hour,minute:t.minute},
  ended:!!p.dead||!!s.gameOver,
  districts:s.wards.map((_,i)=>ward(i)),signs};
}
