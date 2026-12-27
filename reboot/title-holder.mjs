// Resolve existing title records without creating a new holder or account.
// Registered title, operating authority and beneficiary are separate concepts.
// An estate or trust will need a real registered account before it can enter
// these boundaries; this adapter only interprets the current schema.
export function registeredOwnerId(asset) {
 return asset?.corporateCustody?null:asset?.owner;
}
export function registeredOwner(s,asset) {
 const id=registeredOwnerId(asset);
 return id==null?undefined:s.people[id];
}
export function controllingOwnerId(s,kind,asset) {
 return kind==='firm'&&asset?.corporate?(asset.corporateCustody?null:s.orgs[asset.org]?.leader):registeredOwnerId(asset);
}
export function beneficialTitleAccount(s,kind,asset,holder) {
 if(kind==='firm'&&asset.corporate)return s.orgs[asset.org];
 if(kind==='route'&&holder==='public')return s.government;
 return s.people[holder];
}

// The existing departure rule requires business title and positions to be
// settled first. Include every registered local asset kind, not only firms.
export const heldRepresentative=(b,p)=>!b.corporateCustody&&b.owner===p.id;
export const personalFirmTitle=(s,b,p)=>!b.corporateCustody&&!(s.corporateTitleCustodyPolicy===true&&b.corporate)&&(b.owner===p.id||b.shares?.[p.id]!=null);
export function hasRegisteredBusinessInterest(s,p) {
 const assets=[...(s.firms??[]).filter(b=>!b.corporateCustody&&!(s.corporateTitleCustodyPolicy===true&&b.corporate)),...(s.industry?.facilities??[]),...(s.transport?.routes??[])];
 return assets.some(asset=>registeredOwnerId(asset)===p.id||(asset.shares?.[p.id]??0)>0);
}
