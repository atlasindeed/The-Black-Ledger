import {campaignSeed} from './campaign-arguments.mjs';
import {readFileSync} from 'node:fs';
// Deliberate fresh prototype profile. No existing save or campaign default
// changes; one actual engine, one clock, one ledger, same actor boundaries.
import {startHistoricalSources} from './historical-source-start.mjs';
import {potteryScenario} from './entry-scenario.mjs';
import {enableOrdinaryExternal} from './ordinary-external.mjs';
const authored=JSON.parse(readFileSync(new URL('./industry-source-catalog.json',import.meta.url),'utf8'));
const prototypeField=JSON.parse(readFileSync(new URL('./prototype-source-field.json',import.meta.url),'utf8'));
export const prototypeProfileName='blackwater-unified-prototype-1';
export function prototypeProfile(){return {fullWorld:true,competitiveWorkshops:true,medicalServices:true,transitWageAutonomy:true,monthlyProvisionPolicy:true,appointmentExitAutonomy:true,teacherDevelopment:true,ordinaryProprietorChoice:true,ordinaryOpportunityPolicy:true,ordinaryDurableLifecycle:true,ordinaryDurableUse:true,ordinaryDurableRepair:true,ordinaryTools:true,extraIndustries:potteryScenario()};}
export function startPrototype(seed=1851){
 seed=campaignSeed(seed);
 const sourceCatalog=structuredClone(authored);
 sourceCatalog.land=sourceCatalog.land.map(p=>p.ward===prototypeField.ward?structuredClone(prototypeField):p);
 const s=startHistoricalSources(seed,{...prototypeProfile(),sourceCatalog});
 enableOrdinaryExternal(s);
 // Charter is an opt-in authority, not a passed law or automatic tax change.
 s.civicPolicyCharter=true;
 return s;
}
