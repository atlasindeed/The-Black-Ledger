import {appraisalArchive,lots,gradeAppraisal} from './appraisal.mjs';
for(const seed of [1851,1853]){
 const records=appraisalArchive(seed,65),r=lots(records);const actual=r.map(x=>gradeAppraisal(x,0));console.log(JSON.stringify({seed,weeks:records.length,lots:r.length,zero:actual.filter(x=>x.realized===0).length,closed:actual.filter(x=>x.closedWeeks>0).length,min:Math.min(...actual.map(x=>x.realized)),max:Math.max(...actual.map(x=>x.realized)),firmCount:new Set(r.map(x=>x.firm.id)).size}));}
