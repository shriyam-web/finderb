import type { Timings } from './merchantConsoleApi';

export const SUGGESTED_OPEN = '09:00';
export const SUGGESTED_CLOSE = '17:00';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

export function hasSavedBusinessHours(timings: Timings | null | undefined): boolean {
  return Object.values(timings || {}).some((day) =>
    Boolean(day && (day.isClosed || day.is24Hours || (day.open && day.close))),
  );
}

/** Shown in the business console until the owner saves. Customers do not see this. */
export function suggestedBusinessHours(): Timings {
  const day = {
    open: SUGGESTED_OPEN,
    close: SUGGESTED_CLOSE,
    isClosed: false,
    is24Hours: false,
  };
  return Object.fromEntries(WEEKDAYS.map((name) => [name, { ...day }]));
}
