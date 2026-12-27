// Explicit fresh-campaign add-ons; policy IDs are stable CLI/observer labels.
export const campaignExperiments=Object.freeze({
 'standing-firm-wages':Object.freeze({flag:'ordinaryFirmWageClaims',included:true,description:'Record actual unpaid standing wages against the enterprise'}),
 'corporate-custody':Object.freeze({flag:'corporateTitleCustodyPolicy',included:true,description:'Separate corporate title and personal estate custody'}),
 'venture-expansion':Object.freeze({flag:'ordinaryVentureExpansion',included:true,description:'Enable the shared voluntary local funded expansion action'}),
 'competitive-staple-network':Object.freeze({flag:'ordinaryCompetitiveStapleNetwork',description:'Seed historically weighted independent establishments within the existing finite staple capacity'}),
 'competitive-exchange-network':Object.freeze({flag:'ordinaryCompetitiveExchangeNetwork',requires:'competitive-staple-network',description:'Apply authored independent establishments to eligible ordinary regional exchange chains'}),
 'historical-source-partnerships':Object.freeze({flag:'ordinaryHistoricalSourcePartnerships',requires:'competitive-staple-network',description:'Seed real independently financed family source holdings near existing local input buyers'}),
 'stock-aware-procurement':Object.freeze({flag:'ordinaryStockAwareProcurement',description:'Buy against actual paid production and existing raw stock'}),
 'inventory-reserve':Object.freeze({flag:'ordinaryInventoryReserve',requires:'stock-aware-procurement',description:'Allow a funded bounded reserve after recorded shortage'}),
 'maker-workmanship':Object.freeze({flag:'ordinaryMakerQuality',description:'Offer a real cost and service-life variant in participating workshops'}),
 'late-family-support':Object.freeze({flag:'lateEstablishedKinSupport',description:'Retry a missed senior meal with an established newly paid supporter'}),
 'early-shift-planning':Object.freeze({flag:'ordinaryShiftPlanning',description:'Plan earlier feasible departures after completed home sleep'}),
 'daytime-provision':Object.freeze({flag:'daytimeProvisionAutonomy',description:'Allow an affordable actual daytime meal journey during free time'}),
 'joint-family-provision':Object.freeze({flag:'jointFamilyProvision',description:'Two willing actual guardians may contribute to one missed child provision'}),
 'posted-work-offers':Object.freeze({flag:'ordinaryPostedWorkOffers',description:'Actual locally posted and acquired written ordinary work offers'}),
 'central-approach-works':Object.freeze({flag:'centralApproachWorks',description:'Verified private funded council-approved Central crossing approaches'}),
 'coproduct-allocation':Object.freeze({flag:'ordinaryCoproductAllocation',description:'Allocate actual paid processor capacity to funded ordinary workshop input demand'}),
 'exterior-bid-review':Object.freeze({flag:'ordinaryExteriorBidReview',description:'Consider actual observed exterior supplier asks within profitable funded orders'}),
 'municipal-tenure':Object.freeze({flag:'municipalTenure',description:'Use the authored North and Market single-room tenancy inventory'}),
 'route-restart':Object.freeze({flag:'ordinaryRouteRestart',description:'Allow a local proprietor to authorize a finite route payroll restart trial'}),
 'ward-household-wallets':Object.freeze({flag:'wardHouseholds',description:'Use actual earned aggregate wage accounts for each ward household cohort before opening settlement'}),
 'reopening-evidence':Object.freeze({flag:'ordinaryReopeningEvidence',description:'Let ordinary proprietors inspect actual local inputs before repeating a failed reopening'}),
 'municipal-budget-review':Object.freeze({flag:'municipalBudgetCharter',description:'Require actual named council approval for a finite appropriation of collected Town rents'}),
 'storefront-assortments':Object.freeze({flag:'ordinaryStorefrontAssortments',description:'Fund diverse product assortments from observed product sales, shared stock capacity, staff and cash'}),
 'retail-premises':Object.freeze({flag:'ordinaryRetailPremises',requires:'outlet-portfolio-review',description:'Local retailers lease compatible registered commercial shells and pay actual premises rent'}),
 'outlet-portfolio-review':Object.freeze({flag:'ordinaryOutletPortfolioReview',description:'Review existing paid local outlet capacity before committing further proprietor capital'}),
 'multi-forward-orders':Object.freeze({flag:'ordinaryMultiForwardOrders',description:'Reserve actual distinct paid forward orders by available workers, inventory and buyer funds'}),
 'forward-order-templates':Object.freeze({flag:'ordinaryForwardOrderTemplates',requires:'multi-forward-orders',description:'Use the shared prepaid forward order for ordinary local staple processors'}),
 'mobile-outlet-visits':Object.freeze({flag:'ordinaryMobileOutletVisits',requires:'outlet-portfolio-review',description:'Buy extra physical stock on paid cart shifts for visiting service in underserved wards'}),
 'outlet-payroll-review':Object.freeze({flag:'ordinaryOutletPayrollReview',requires:'outlet-portfolio-review',description:'Review paid local demand and prior trade before recapitalizing a stocked outlet wage reserve'}),
 'industrial-applications':Object.freeze({flag:'ordinaryIndustrialApplications',description:'Use timed local voluntary industrial applications and reciprocal cooperative transfers'}),
 'industrial-wage-offers':Object.freeze({flag:'ordinaryIndustrialWageOffers',requires:'industrial-applications',description:'Actual local owners may post a genuinely funded competitive industrial wage offer'}),
 'industrial-startup-offers':Object.freeze({flag:'ordinaryIndustrialStartupOffers',requires:'industrial-wage-offers',description:'Allow a bounded capital-funded ordinary startup wage offer against recorded paid demand and physical stock'}),
 'industrial-input-wage-offers':Object.freeze({flag:'ordinaryIndustrialInputWageOffers',requires:'industrial-wage-offers',description:'Ordinary industrial inputs and direct production can fund competitive wages from actual local trading receipts'}),
 'recorded-enterprise-obligations':Object.freeze({flag:'strictEnterpriseObligations',description:'Require an actual current recorded counterparty and authority for fictional enterprise transfers'})
});
export function selectCampaignExperiments(names=[]){
 if(!Array.isArray(names)||names.some(n=>typeof n!=='string'||!Object.hasOwn(campaignExperiments,n)))throw Error('Unknown experiment; choose '+Object.keys(campaignExperiments).join(', '));
 if(new Set(names).size!==names.length)throw Error('Duplicate experiment selection');
 for(const name of names){const required=campaignExperiments[name].requires;if(required&&!names.includes(required))throw Error('Experiment '+name+' requires '+required);}
 return Object.keys(campaignExperiments).filter(n=>names.includes(n));
}
