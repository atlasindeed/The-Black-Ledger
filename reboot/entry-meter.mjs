// Optional observers never become campaign data.
const meters = new WeakMap();
export function measureEntry(s, observe) {
  meters.set(s, observe);
}
export function entryMeter(s) {
  return meters.get(s);
}
