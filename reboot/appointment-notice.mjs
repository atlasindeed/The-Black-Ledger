// Shared current public quote identity. This is read-only; actual sector
// eligibility, funds, qualifications, and commitment remain in their adapters.
export const currentAppointmentNotice=(s,notice,{ward,rate,rateField='rate'})=>!!notice&&notice.week===s.week&&notice.ward===ward&&notice[rateField]===rate;
