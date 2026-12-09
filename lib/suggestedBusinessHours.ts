const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const SUGGESTED_OPEN = '09:00';
export const SUGGESTED_CLOSE = '17:00';

type DayTiming = {
  open?: string;
  close?: string;
  isClosed?: boolean;
  is24Hours?: boolean;
};

export type SuggestedTimings = Record<string, DayTiming>;

/** True only after the owner has saved hours. An empty schedule stays off the public page. */
export function hasSavedBusinessHours(timings: unknown): boolean {
  if (!timings || typeof timings !== 'object') return false;
  return Object.values(timings as Record<string, unknown>).some((day) => {
    if (typeof day === 'string') return day.trim().length > 0;
    if (!day || typeof day !== 'object') return false;
    const slot = day as DayTiming;
    return Boolean(slot.isClosed || slot.is24Hours || (slot.open && slot.close));
  });
}

/** Owner-side placeholder. Not written until the owner saves the hours screen. */
export function suggestedBusinessHours(): SuggestedTimings {
  const day: DayTiming = {
    open: SUGGESTED_OPEN,
    close: SUGGESTED_CLOSE,
    isClosed: false,
    is24Hours: false,
  };
  return Object.fromEntries(WEEKDAYS.map((name) => [name, { ...day }]));
}
