// Denominate an existing physical producer bundle into documented consumer
// subunits. This planner does not create a new buyer, price, demand or cash.
export function planPhysicalDenomination({openedStock,retained,unitsPerLot,lotPrice,wanted,cash}){
 if(![openedStock,retained,unitsPerLot,lotPrice,wanted,cash].every(Number.isSafeInteger)||openedStock<0||retained<0||unitsPerLot<=0||lotPrice<=0||lotPrice%unitsPerLot||retained>=unitsPerLot||wanted<0||cash<0)throw Error('Invalid physical denomination units or budget');
 const unitPrice=lotPrice/unitsPerLot,sold=Math.min(wanted,openedStock*unitsPerLot+retained,Math.floor(cash/unitPrice)),opened=Math.max(0,Math.ceil((sold-retained)/unitsPerLot)),closing=retained+opened*unitsPerLot-sold;
 if(opened>openedStock||closing<0||closing>=unitsPerLot)throw Error('Physical denomination does not reconcile');
 return {unitsPerLot,unitPrice,opening:retained,opened,ordered:wanted,sold,closing,paid:sold*unitPrice};
}
