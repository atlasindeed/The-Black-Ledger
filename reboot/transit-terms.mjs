// Existing omnibus baseline terms, shared by ordinary payroll and quote validation.
export const TRANSIT_BASE_WAGE=2, TRANSIT_CASH_RESERVE=100;

// A funded staffing expansion is capped to a single additional appointment.
// Seats are existing worker-backed service units; no new vehicle is implied.
export const TRANSIT_BASE_STAFF=3, TRANSIT_BOARDINGS_PER_WORKER=30;
export const transitStaffLimit=r=>TRANSIT_BASE_STAFF+(r.capacityExpansion?.status==='approved'?1:0);
export function transitOperatingCapacity(r){const ready=r.workers.filter(id=>!r.replacementAppointments?.[id]||r.replacementAppointments[id].activePaidWeek!=null);const extra=r.capacityExpansion?.activatedWeek!=null&&ready.includes(r.capacityExpansion.worker)?1:0;return Math.min(ready.length,TRANSIT_BASE_STAFF+extra)*TRANSIT_BOARDINGS_PER_WORKER;}
