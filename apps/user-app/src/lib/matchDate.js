// Short calendar parts for the match card's date block (Sat / 15 / Nov).
// Kept apart from format.js, which must stay identical to the admin app's copy.

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function dateParts(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return { dow: '', day: '', mon: '' };
  return { dow: DOW[d.getDay()], day: String(d.getDate()), mon: MON[d.getMonth()] };
}

/** "Sat 15 Nov" */
export function shortDate(value) {
  const { dow, day, mon } = dateParts(value);
  return dow ? `${dow} ${day} ${mon}` : '';
}

/** open | limited | full, from the spots still free */
export function capacityState(spotsLeft) {
  if (spotsLeft <= 0) return 'full';
  if (spotsLeft <= 3) return 'limited';
  return 'open';
}
