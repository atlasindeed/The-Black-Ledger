// Public campaign startup policy shared by the terminal, source client and
// unattended audits. Existing saved policy is never silently changed.
import {start} from "./game.mjs";
import {enableAssociationWorld} from "./association-world.mjs";
import {enablePremiseWorld} from "./premise-world.mjs";
export function startCampaign(seed=1851,{fullWorld=true,extraIndustries=[]}={}){
 const s=start(seed,{extraIndustries});
 if(fullWorld){
  s.criminalMarkets=true;
  enableAssociationWorld(s);
  enablePremiseWorld(s);
  s.incidentResponsePolicy=true;
 }
 return s;
}
