// Public fictional job templates. Market compatibility is an internal game
// match, never an exposed directory. Work is abstract attendance, wages,
// generic independent issues and existing game consequences only: no actual
// operational criminal mechanics, intimidation, force, collection or handling
// procedures. A licensed venue template is only available if a real firm
// already exists; the catalog does not create one.
const r=(label,markets,fictionalMarkets,issue,options={})=>Object.freeze({
 label,markets:Object.freeze(markets),fictionalMarkets:Object.freeze(fictionalMarkets),
 issue,issueKind:options.issueKind??'workplace service question',requiresSchool:options.requiresSchool??false
});
export const ASSIGNMENT_ROLES=Object.freeze({
 'watch':r('Frontage watch',['bread','cloth','freight','tuition'],['bootleg liquor','gambling'],'A disputed service question was entered in the shift record for the proprietor to review.'),
 'shop-clerk':r('Shop clerk',['bread'],[],'A customer service question was recorded for the proprietor to review.'),
 'workshop-steward':r('Workshop steward',['cloth'],[],'A work order question was recorded for the proprietor to review.'),
 'depot-attendant':r('Depot attendant',['freight'],[],'A scheduling question was recorded for the proprietor to review.'),
 'school-assistant':r('School assistant',['tuition'],[],'An administrative question was recorded for the proprietor to review.'),
 'venue-attendant':r('Venue attendant',['tavern','licensed tavern'],['bootleg liquor','gambling'],'An ordinary venue service question was entered for later review.',{issueKind:'venue service question'}),
 'hall-clerk':r('Entertainment hall clerk',['entertainment hall'],['gambling'],'An ordinary hall administration question was entered for later review.',{issueKind:'hall administration question'}),
 'goods-porter':r('Goods porter',['bread','cloth','freight'],['smuggled silk'],'An abstract scheduling question was recorded for the proprietor to review.',{issueKind:'workplace scheduling question'}),
 'office-clerk':r('Office clerk',['tuition','freight','cloth'],[],'An ordinary record question was entered for review.',{issueKind:'office record question'}),
 'office-bookkeeper':r('Office bookkeeper',['tuition','freight','cloth'],['fraud'],'An abstract administrative record question was entered for review.',{issueKind:'office record question',requiresSchool:true}),
 'tavern-staff':r('Tavern staff',['tavern','licensed tavern'],['bootleg liquor'],'A general guest service question was entered for review.',{issueKind:'venue service question'}),
 'venue-reception':r('Venue receptionist',['tavern','licensed tavern','entertainment hall'],['opium'],'A general reception question was entered for ordinary proprietor review.',{issueKind:'reception service question'}),
 'venue-desk-clerk':r('Venue desk clerk',['entertainment hall','tavern','licensed tavern'],['adult vice'],'A general desk administration question was entered for ordinary proprietor review.',{issueKind:'reception administration question'})
});
const sceneByMarket=Object.freeze({
 bread:'shop',cloth:'workshop',freight:'depot',tuition:'school',
 'bootleg liquor':'public-house',gambling:'entertainment-hall','smuggled silk':'warehouse',fraud:'office',
 tavern:'public-house','licensed tavern':'public-house','entertainment hall':'entertainment-hall',
 opium:'reception-room','adult vice':'reception-room'
});
export function sceneArchetypeFor(b){return sceneByMarket[b.market]??'workplace';}
export function assignmentRoleCatalog(){
 return Object.entries(ASSIGNMENT_ROLES).map(([role,r])=>({role,label:r.label,requiresSchool:r.requiresSchool}));
}
