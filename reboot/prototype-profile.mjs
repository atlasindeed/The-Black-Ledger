import {campaignSeed} from './campaign-arguments.mjs';
import {readFileSync} from 'node:fs';
// Deliberate fresh prototype profile. No existing save or campaign default
// changes; one actual engine, one clock, one ledger, same actor boundaries.
import {startHistoricalSources} from './historical-source-start.mjs';
import {potteryScenario} from './entry-scenario.mjs';
import {enableOrdinaryExternal} from './ordinary-external.mjs';
import {enableOrdinarySharedCounters} from './ordinary-counter.mjs';
import {enableAutonomousDurableRepair} from './autonomous-repair.mjs';
import {enableOrdinaryMakerProvenance} from './maker-provenance.mjs';
import {enableMakerQuality} from './maker-quality.mjs';
import {enableCorporateTitleCustody} from './corporate-custody.mjs';
import {enableMunicipalTenure} from './municipal-tenure.mjs';
import {campaignExperiments,selectCampaignExperiments} from './campaign-experiments.mjs';
const authored=JSON.parse(readFileSync(new URL('./industry-source-catalog.json',import.meta.url),'utf8'));
const prototypeField=JSON.parse(readFileSync(new URL('./prototype-source-field.json',import.meta.url),'utf8'));
export const prototypeProfileName='blackwater-unified-prototype-1';
export function prototypeProfile(){return {fullWorld:true,competitiveWorkshops:true,medicalServices:true,transitWageAutonomy:true,monthlyProvisionPolicy:true,appointmentExitAutonomy:true,teacherDevelopment:true,ordinaryProprietorChoice:true,ordinaryOpportunityPolicy:true,ordinaryDurableLifecycle:true,ordinaryDurableUse:true,ordinaryDurableRepair:true,ordinaryTools:true,extraIndustries:potteryScenario()};}
export function startPrototype(seed=1851,{wardHouseholdWallets=false,competitiveStapleNetwork=false,competitiveExchangeNetwork=false,historicalSourcePartnerships=false}={}){
 seed=campaignSeed(seed);
 const sourceCatalog=structuredClone(authored);
 sourceCatalog.land=sourceCatalog.land.map(p=>p.ward===prototypeField.ward?structuredClone(prototypeField):p);
 const s=startHistoricalSources(seed,{...prototypeProfile(),sourceCatalog,wardHouseholdWallets,competitiveStapleNetwork,competitiveExchangeNetwork,historicalSourcePartnerships});
 enableOrdinaryExternal(s);
 // Charter is an opt-in authority, not a passed law or automatic tax change.
 s.civicPolicyCharter=true;
 return s;
}

export const integratedExperimentalProfileName='blackwater-integrated-experimental-3';
export function startIntegratedExperimental(seed=1851,experiments=[],{wardHouseholdWallets=false,competitiveStapleNetwork=false,competitiveExchangeNetwork=false,historicalSourcePartnerships=false}={}){
 const selected=selectCampaignExperiments(experiments);
 const s=startPrototype(seed,{wardHouseholdWallets:wardHouseholdWallets||selected.includes('ward-household-wallets'),competitiveStapleNetwork:selected.includes('competitive-staple-network')||competitiveStapleNetwork,competitiveExchangeNetwork:selected.includes('competitive-exchange-network')||competitiveExchangeNetwork,historicalSourcePartnerships:selected.includes('historical-source-partnerships')||historicalSourcePartnerships});
 // Keep policy activation and interdependent switches in one constructor.
 s.chronologicalCommutes=true;
 s.transitExpansion=true;
 s.aggregateRegionalTextiles=true;
 enableOrdinaryExternal(s,{autonomousBids:true});
 enableOrdinarySharedCounters(s);
 s.transitServicePolicy='windows';
 s.aggregateRegionalFood=true;
 s.affordableCommutes=true;
 s.aggregateRegionalFoodProcurement=true;
 s.aggregateTextilePartialProvision=true;
 enableAutonomousDurableRepair(s);
 s.ordinaryNetAppointmentChoice=true;
 s.transitReplacementAutonomy=true;
 s.aggregateEmploymentReporting=true;
 s.ordinaryStandingDurableListings=true;
 s.cooperativeEarnedDutyClaims=true;
 s.industrialEarnedExit=true;
 enableOrdinaryMakerProvenance(s);
 s.ordinaryFirmWageClaims=true;
 enableCorporateTitleCustody(s);
 s.ordinaryVentureExpansion=true;
 for(const name of selected){
  if(name==='maker-workmanship')enableMakerQuality(s);
  else if(name==='corporate-custody')enableCorporateTitleCustody(s);
  else if(name==='ward-household-wallets')continue;
  else if(name==='municipal-tenure')enableMunicipalTenure(s,JSON.parse(readFileSync(new URL('./municipal-tenure-example.json',import.meta.url),'utf8')));
  else s[campaignExperiments[name].flag]=true;
 }
 if(selected.length)s.experimentalAddons=selected;
 if(!s.clock||!s.appointmentExitAutonomy||!s.ordinaryTools||!s.ordinaryDurableRepair||!s.workshops||!s.ordinaryExternal)throw Error('Experimental profile dependencies are missing');
 return s;
}
