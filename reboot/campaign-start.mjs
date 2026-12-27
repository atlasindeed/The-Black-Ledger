import {readFileSync} from 'node:fs';
// Public campaign startup policy shared by the terminal, source client and
// unattended audits. Existing saved policy is never silently changed.
import {enableWorkshops} from './workshops.mjs';
import {start} from "./game.mjs";
import {enableAssociationWorld} from "./association-world.mjs";
import {enablePremiseWorld} from "./premise-world.mjs";
export function startCampaign(seed=1851,{fullWorld=true,extraIndustries=[],competitiveWorkshops=false,medicalServices=fullWorld,transitWageAutonomy=fullWorld,monthlyProvisionPolicy=false,appointmentExitAutonomy=false,teacherDevelopment=false,ordinaryProprietorChoice=false,ordinaryDurableLifecycle=false,ordinaryDurableUse=false,ordinaryDurableRepair=false,ordinaryTools=false,ordinaryOpportunityPolicy=false,sourceOpeningItems=[],openingLandReservations=[],wardHouseholdWallets=false,competitiveStapleNetwork=false,competitiveExchangeNetwork=false}={}){
 const toolIndustry=ordinaryTools===true&&fullWorld?JSON.parse(readFileSync(new URL('./industry-farm-tool-example.json',import.meta.url),'utf8')):null;
 const s=start(seed,{extraIndustries:toolIndustry?[...extraIndustries,toolIndustry]:extraIndustries,medicalServices,sourceOpeningItems,openingLandReservations,wardHouseholdWallets,competitiveStapleNetwork,competitiveExchangeNetwork});
 if(transitWageAutonomy)s.transitWageAutonomy=true;
 if(fullWorld){
  s.criminalMarkets=true;
  enableAssociationWorld(s);
  enablePremiseWorld(s);
  s.incidentResponsePolicy=true;
  if(monthlyProvisionPolicy===true)s.monthlyProvisionPolicy=true;
  if(appointmentExitAutonomy===true)s.appointmentExitAutonomy=true;
  if(teacherDevelopment===true){s.teacherTrainingPolicy=true;s.teacherJobApplicationPolicy=true;}
  if(ordinaryOpportunityPolicy===true)s.ordinaryOpportunityPolicy=true;
  if(ordinaryDurableLifecycle===true||ordinaryDurableUse===true||ordinaryDurableRepair===true||ordinaryTools===true)s.ordinaryDurableLifecycle=true;
  if(ordinaryDurableUse===true||ordinaryDurableRepair===true||ordinaryTools===true)s.ordinaryDurableUse=true;
  if(ordinaryDurableRepair===true)s.ordinaryDurableRepair=true;
  if(toolIndustry)s.ordinaryTools=true;
  if(ordinaryProprietorChoice===true)s.ordinaryProprietorChoice=true;
 }
 if(competitiveWorkshops)enableWorkshops(s);
 return s;
}
