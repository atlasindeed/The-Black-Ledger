import {developmentProjection} from "./development_projection.mjs";
import {localEmploymentView} from './local_employment_projection.mjs';
import {monthlyProvisionView} from '../../reboot/monthly-provision-view.mjs';
import {staffedEducationProjection} from './staffed_education_projection.mjs';
import {businessInputProjection} from './business_input_projection.mjs';
import {transitEmploymentView} from './transit_projection.mjs';
import {processorCapitalView} from '../../reboot/processor-capital.mjs';
import {provisionSearchView} from '../../reboot/provision-search.mjs';
import {kinProvisionView} from '../../reboot/kin-provision.mjs';
import {wageEvidence,dividendEvidence} from '../../reboot/named-income.mjs';
import {supportEvidence} from '../../reboot/livelihoods.mjs';
import {standingPayrollView} from '../../reboot/payroll-view.mjs';
import {ownerFacilityLedger} from '../../reboot/facility-activity.mjs';
import {medicalView} from "../../reboot/medical.mjs";
// Player-visible fields only. No developer exporter or raw business/person state.
import {marketView} from '../../reboot/local-market.mjs';
import {savingsView} from "../../reboot/savings.mjs";
import {possessionView} from "../../reboot/possessions.mjs";
import {outletPortfolioView,footwearOffer,wardrobeOffers} from "../../reboot/industry.mjs";
import {outfitView} from "../../reboot/wardrobe.mjs";
import {carryingView} from "../../reboot/carrying.mjs";
import {toolAccessView} from "../../reboot/ordinary-tool.mjs";
export function projectPlayer(s,calendar){
 const p=s.people[s.playerId],ward=i=>({id:i,name:s.wards[i]?.name??'Unknown district'});
 const monthlyProvision=monthlyProvisionView(p),t=calendar(s),familyProvisions=kinProvisionView(s,p),businessInputs=businessInputProjection(s,p),staffedEducation=staffedEducationProjection(s,p);
 const development=developmentProjection(s,p),tools=toolAccessView(s,p);
 const facilityLedgers=(s.industry?.facilities||[]).filter(f=>f.shares?.[p.id]>0).map(f=>ownerFacilityLedger(s,f,p)).filter(Boolean).sort((a,b)=>a.facility-b.facility);
 const support=supportEvidence(p),dividends=dividendEvidence(p),kinEvidence=support.kinReceived||support.kinGiven?{...(support.kinReceived?{received:support.kinReceived}:{}),...(support.kinGiven?{given:support.kinGiven}:{})}:null;
 const signs=Object.values(p.knownSigns??{}).filter(x=>['bakery','textile mill','railway','school'].includes(x.type)).map(x=>({
  id:x.site,name:x.name,type:x.type,ward:ward(x.ward),open:!!x.open,seen_unit:x.observedUnit,seen_week:x.observedWeek,
  nearby:x.ward===p.locationWard
 })).sort((a,b)=>a.id-b.id);
 return {schema:'blackwater.player-view.v1',person:{name:p.name,age:p.age},cash:p.cash,...(s.government?.clinic?{medical:medicalView(s,p)}:{}),local_market:marketView(s,p),food_portions:p.foodStock||0,savings:savingsView(s,p),possessions:possessionView(s,p),footwear:footwearOffer(s,p),wardrobe:wardrobeOffers(s,p),outfit:outfitView(s,p),carrying:carryingView(p),
  hungry:!!p.hungry,home:{...ward(p.homeWard),kind:p.residence?.kind??'unknown'},location:ward(p.locationWard),
  clock:{unit:s.clock.units,week:t.week,day:t.day,hour:t.hour,minute:t.minute},
  ended:!!p.dead||!!s.gameOver,
  ...(facilityLedgers.length?{facility_ledgers:facilityLedgers}:{}),...(development.length?{development}:{}),...(tools?{tools}:{}),...(businessInputs?{business_inputs:businessInputs}:{}),...(staffedEducation?{staffed_education:staffedEducation}:{}),...(monthlyProvision?{monthly_provision:monthlyProvision}:{}),provision_search:provisionSearchView(s,p),...(familyProvisions?{family_provisions:familyProvisions}:{}),own_outlets:outletPortfolioView(s,p),processor_capital:processorCapitalView(s,p),transit_employment:transitEmploymentView(s,p),local_employment:localEmploymentView(s,p),own_wage_evidence:wageEvidence(p),...(dividends.length?{own_dividend_evidence:dividends}:{}),...(kinEvidence?{own_kin_provision_evidence:kinEvidence}:{}),...(support.ownProvision?{own_provision_evidence:support.ownProvision}:{}),districts:s.wards.map((_,i)=>ward(i)),signs,payroll:s.firms.map(b=>{const v=standingPayrollView(s,p,b);return v?{...v,firmName:b.name}:null;}).filter(Boolean)};
}
