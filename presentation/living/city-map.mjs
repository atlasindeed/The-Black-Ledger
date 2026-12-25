// Read-only public map schematic over authored geometry and actual acquired
// records. Distances are illustrative; the simulator remains the authority for
// movement, time, seat availability and current location.
import {wardAdjacency} from "../../reboot/mobility.mjs";
import {projectPlayer} from "../player-slice/player_projection.mjs";
import {calendar} from "../../reboot/clock.mjs";
export function cityMapProjection(s, currentFrame=null){
 const graph=s.spatialLayout,player=s.people[s.playerId],hud=projectPlayer(s,calendar);
 if(!graph)return null;
 const known=hud.signs;
 const fresh=new Map(known.filter(x=>x.nearby&&x.seen_unit===hud.clock.unit).map(x=>[x.id,x]));
 const reservation=player.schedule?.current;
 const occupied=s.propertySites.sites.find(x=>x.id===currentFrame?.site);
 const current=currentFrame?.schema==="blackwater.scene-frame.v1" && currentFrame.mode==="player" && !currentFrame.away &&
   currentFrame.clock?.unit===hud.clock.unit && reservation?.action==="work" &&
   reservation.start<=hud.clock.unit && reservation.until>hud.clock.unit && occupied?.occupant===reservation.firm &&
   currentFrame.actors?.some(a=>a.actorId===player.id) ? currentFrame:null;
 const plots=Object.values(graph.plots).map(plot=>{
  const registered=s.propertySites.sites.find(x=>x.id===plot.siteId);
  const seen=fresh.get(registered?.occupant);
  const actualFirm=s.firms[registered?.occupant];
  const knownCurrent=hud.signs.find(x=>x.id===actualFirm?.id&&x.nearby);
  const ownCurrent=actualFirm && (player.job===actualFirm.id || actualFirm.owner===player.id);
  const ownLabel=knownCurrent?.name??(ownCurrent?actualFirm.name:null);
  const atPresentWork=current?.site===plot.siteId&&!!ownLabel;
  return {siteId:plot.siteId,ward:plot.ward,template:plot.template,center:plot.center,bounds:plot.bounds,
   ...(atPresentWork?{observed:{name:ownLabel,source:"present at workplace"}}:
     seen?{observed:{name:seen.name,type:seen.type,open:seen.open,source:"just observed public sign"}}:{})};
 }).sort((a,b)=>a.siteId.localeCompare(b.siteId));
 const crossings=graph.geography.crossingSites.filter(c=>s.crossings.some(a=>a.kind===c.kind)).map(c=>({kind:c.kind,span:c.span}));
 const built=new Set(crossings.map(c=>c.kind));
 const roads=Object.values(graph.edges).filter(e=>!e.crossing||built.has(e.crossing)).map(e=>({kind:e.kind,polyline:e.polyline}));
 const location=player.locationWard;
 return {schema:"blackwater.city-diagram.v1",unit:hud.clock.unit,ward:location,
  bounds:graph.geography.landBounds,coastline:graph.geography.coastline,riverBanks:graph.geography.riverBanks,
  wards:graph.wards.map(w=>({id:w.id,name:w.name,center:w.center})),
  roads,plots,crossings,adjacent:wardAdjacency[location]??[],
  remembered:known.map(k=>({id:k.id,name:k.name,ward:k.ward.id,type:k.type,open:k.open,seen_unit:k.seen_unit})),
  note:"Authored city diagram; plot coordinates are not individual travel time or exact player location."};
}
