// Existing ordinary game production accounting terms, shared by execution and
// quotes. These are fictional commodity lots rather than manufacturing recipes.
export const PROCESSOR_RAW_PER_WORKER=8,PROCESSOR_PRIMARY_LIMIT=25,PROCESSOR_SECONDARY_LIMIT=5,STAPLE_RETAIL_PRICE=4,STAPLE_WHOLESALE_PRICE=3;
export const industryTransferPrice=stage=>stage==='source'?1:stage==='carrier'?2:4;
