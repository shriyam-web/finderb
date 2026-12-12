export const FINDERB_TIMEZONE = 'Asia/Kolkata';
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

/**
 * DB timestamps arrive without timezone, e.g. `2026-06-24T18:03:51.885`.
 * They are UTC — add +5:30 for IST display.
 */
export function parseFinderbTimestamp(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(trimmed)) {
    const date = new Date(trimmed);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const match = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?/
  );
  if (match) {
    const [, year, month, day, hour, minute, second, ms = '0'] = match;
    const utcMs = Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second),
      Number(ms.padEnd(3, '0').slice(0, 3))
    );
    return new Date(utcMs);
  }

  const normalized = trimmed.includes('T') ? trimmed : trimmed.replace(' ', 'T');
  const date = new Date(`${normalized}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Normalize to ISO UTC for JSON / server actions. */
export function normalizeFinderbTimestamp(value: string | Date | null | undefined): string {
  const date = parseFinderbTimestamp(value);
  return date ? date.toISOString() : '';
}

function toDate(value: string | Date | null | undefined): Date | null {
  return parseFinderbTimestamp(value);
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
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
] as const;

/**
 * A Date whose local getters (getHours, getDay, getFullYear) return India
 * wall-clock values. Server hosts are often UTC; browsers are not. Intl
 * formatters also differ between Node and the browser, which breaks hydration.
 */
export function istNow(base = new Date()): Date {
  const shifted = new Date(base.getTime() + IST_OFFSET_MS);
  return new Date(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate(),
    shifted.getUTCHours(),
    shifted.getUTCMinutes(),
    shifted.getUTCSeconds(),
    shifted.getUTCMilliseconds()
  );
}

function istFields(date: Date) {
  const wall = istNow(date);
  const hour24 = wall.getHours();
  return {
    year: wall.getFullYear(),
    monthShort: MONTHS_SHORT[wall.getMonth()],
    monthLong: MONTHS_LONG[wall.getMonth()],
    day: wall.getDate(),
    weekday: WEEKDAYS[wall.getDay()],
    minute: String(wall.getMinutes()).padStart(2, '0'),
    hour12: hour24 % 12 || 12,
    ampm: hour24 >= 12 ? 'pm' : 'am',
  };
}

/** Full date + time in IST (India). Same string on the server and in the browser. */
export function formatDateTimeInr(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '—';

  const fields = istFields(date);
  return `${fields.day} ${fields.monthShort} ${fields.year}, ${fields.hour12}:${fields.minute} ${fields.ampm} IST`;
}

/** Activity feed date line, e.g. "Jun 24". */
export function formatActivityDate(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '—';

  const fields = istFields(date);
  return `${fields.monthShort} ${fields.day}`;
}

/** Activity feed time line in IST (+5:30). */
export function formatActivityTime(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '—';

  const fields = istFields(date);
  return `${fields.hour12}:${fields.minute} ${fields.ampm} IST`;
}

/** Header date, e.g. "Sunday, 13 Dec". */
export function formatIstDayLabel(base = new Date()): string {
  const fields = istFields(base);
  return `${fields.weekday}, ${fields.day} ${fields.monthShort}`;
}

/** Day and month, e.g. "13 Dec". */
export function formatIstDayMonth(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '';
  const fields = istFields(date);
  return `${fields.day} ${fields.monthShort}`;
}

/** Day, long month, and year, e.g. "13 December 2026". */
export function formatIstLongDate(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '';
  const fields = istFields(date);
  return `${fields.day} ${fields.monthLong} ${fields.year}`;
}

/** Day, month, and clock, e.g. "13 Dec, 2:47 pm". */
export function formatIstShortStamp(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '';
  const fields = istFields(date);
  return `${fields.day} ${fields.monthShort}, ${fields.hour12}:${fields.minute} ${fields.ampm}`;
}

/** Date only, e.g. "13 Dec 2026". */
export function formatDayMonthYearIst(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '';
  const fields = istFields(date);
  return `${fields.day} ${fields.monthShort} ${fields.year}`;
}

/** Membership line, e.g. "December 2026". */
export function formatMonthYearIst(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '';
  const fields = istFields(date);
  return `${fields.monthLong} ${fields.year}`;
}

export function istYear(base = new Date()): number {
  return istNow(base).getFullYear();
}

/** Pre-formatted activity labels (server-side). */
export function formatActivityLabels(value: string | Date | null | undefined) {
  return {
    occurredAt: normalizeFinderbTimestamp(value),
    occurredDateLabel: formatActivityDate(value),
    occurredTimeLabel: formatActivityTime(value),
  };
}

export { IST_OFFSET_MS };
