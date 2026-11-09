// Shared display formatting. Keep this file identical in user-app and admin-app.

const pad = (n) => String(n).padStart(2, '0');

function toDate(value) {
  return value instanceof Date ? value : new Date(value);
}

/** DD/MM/YY, e.g. 07/11/26. Returns '' for a missing or invalid date. */
export function formatDate(value) {
  if (!value) return '';
  const d = toDate(value);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${pad(d.getFullYear() % 100)}`;
}

/** 24-hour HH:MM, e.g. 08:00. */
export function formatTime(value) {
  if (!value) return '';
  const d = toDate(value);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** DD/MM/YY • HH:MM */
export function formatDateTime(value) {
  const date = formatDate(value);
  return date ? `${date} • ${formatTime(value)}` : '';
}

/** Whole rupees with Indian digit grouping, e.g. ₹380 or ₹10,590. Takes paise (cost_cents). */
export function formatRupees(cents) {
  return `₹${Math.round((Number(cents) || 0) / 100).toLocaleString('en-IN')}`;
}

/** Like formatRupees, but a zero price reads FREE. */
export function formatPrice(cents) {
  return Number(cents) > 0 ? formatRupees(cents) : 'FREE';
}
