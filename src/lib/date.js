const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad(value) {
  return String(value).padStart(2, '0');
}

export function isValidISODate(value) {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return false;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day >= 1 && day <= daysInMonth;
}

export function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayISO() {
  return toISODate(new Date());
}

export function parseISODate(value) {
  const match = ISO_DATE.exec(value || '');
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(year, month - 1, day);
}

export function toDisplayDate(value) {
  if (!isValidISODate(value)) return '—';
  const [, , month, day] = ISO_DATE.exec(value);
  return `${Number(day)} ${MONTHS_SHORT[Number(month) - 1]} ${value.slice(0, 4)}`;
}

export function toLongDate(value) {
  if (!isValidISODate(value)) return '—';
  const date = parseISODate(value);
  return `${date.getDate()} ${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`;
}

export function monthKey(value) {
  return (value || '').slice(0, 7);
}

export function monthLabel(key, { long = false, withYear = true } = {}) {
  const [year, month] = String(key || '').split('-');
  const index = Number(month) - 1;
  const names = long ? MONTHS_LONG : MONTHS_SHORT;
  if (!names[index]) return String(key || '');
  return withYear ? `${names[index]} ${year}` : names[index];
}

export function addMonthsToKey(key, delta) {
  const [year, month] = String(key).split('-').map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function addDaysToISO(value, delta) {
  const date = parseISODate(value);
  if (!date) return value;
  date.setDate(date.getDate() + delta);
  return toISODate(date);
}

export function startOfWeekISO(value = todayISO()) {
  const date = parseISODate(value);
  if (!date) return value;
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return toISODate(date);
}

export function startOfMonthISO(value = todayISO()) {
  return `${value.slice(0, 7)}-01`;
}

export function daysInMonth(key) {
  const [year, month] = String(key).split('-').map(Number);
  return new Date(year, month, 0).getDate();
}

export function isWithin(value, from, to) {
  if (from && value < from) return false;
  if (to && value > to) return false;
  return true;
}

export function isToday(value) {
  return value === todayISO();
}

export function isThisWeek(value) {
  const start = startOfWeekISO();
  return value >= start && value <= todayISO();
}

export function isThisMonth(value) {
  return monthKey(value) === monthKey(todayISO());
}

export function lastMonthKeys(count, reference = todayISO()) {
  const current = monthKey(reference);
  const keys = [];
  for (let index = count - 1; index >= 0; index -= 1) {
    keys.push(addMonthsToKey(current, -index));
  }
  return keys;
}

export function lastDayISOs(count, reference = todayISO()) {
  const days = [];
  for (let index = count - 1; index >= 0; index -= 1) {
    days.push(addDaysToISO(reference, -index));
  }
  return days;
}

export { MONTHS_SHORT, MONTHS_LONG };