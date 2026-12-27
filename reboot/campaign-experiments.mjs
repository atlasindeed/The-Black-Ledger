// Explicit fresh-campaign add-ons; policy IDs are stable CLI/observer labels.
export const campaignExperiments=Object.freeze({
 'standing-firm-wages':Object.freeze({flag:'ordinaryFirmWageClaims',included:true,description:'Record actual unpaid standing wages against the enterprise'}),
 'corporate-custody':Object.freeze({flag:'corporateTitleCustodyPolicy',included:true,description:'Separate corporate title and personal estate custody'}),
 'venture-expansion':Object.freeze({flag:'ordinaryVentureExpansion',included:true,description:'Enable the shared voluntary local funded expansion action'}),
 'stock-aware-procurement':Object.freeze({flag:'ordinaryStockAwareProcurement',description:'Buy against actual paid production and existing raw stock'}),
 'inventory-reserve':Object.freeze({flag:'ordinaryInventoryReserve',requires:'stock-aware-procurement',description:'Allow a funded bounded reserve after recorded shortage'}),
 'maker-workmanship':Object.freeze({flag:'ordinaryMakerQuality',description:'Offer a real cost and service-life variant in participating workshops'}),
 'late-family-support':Object.freeze({flag:'lateEstablishedKinSupport',description:'Retry a missed senior meal with an established newly paid supporter'}),
 'early-shift-planning':Object.freeze({flag:'ordinaryShiftPlanning',description:'Plan earlier feasible departures after completed home sleep'}),
 'daytime-provision':Object.freeze({flag:'daytimeProvisionAutonomy',description:'Allow an affordable actual daytime meal journey during free time'}),
 'joint-family-provision':Object.freeze({flag:'jointFamilyProvision',description:'Two willing actual guardians may contribute to one missed child provision'}),
 'posted-work-offers':Object.freeze({flag:'ordinaryPostedWorkOffers',description:'Actual locally posted and acquired written ordinary work offers'}),
 'central-approach-works':Object.freeze({flag:'centralApproachWorks',description:'Verified private funded council-approved Central crossing approaches'})
});
export function selectCampaignExperiments(names=[]){
 if(!Array.isArray(names)||names.some(n=>typeof n!=='string'||!Object.hasOwn(campaignExperiments,n)))throw Error('Unknown experiment; choose '+Object.keys(campaignExperiments).join(', '));
 if(new Set(names).size!==names.length)throw Error('Duplicate experiment selection');
 for(const name of names){const required=campaignExperiments[name].requires;if(required&&!names.includes(required))throw Error('Experiment '+name+' requires '+required);}
 return Object.keys(campaignExperiments).filter(n=>names.includes(n));
}
