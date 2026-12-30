const NEW_YEAR_HERO_DATES = new Set(['2026-12-31', '2027-01-01', '2027-01-02']);

/** India calendar day, so the greeting follows FinderB's local dates. */
export function indiaCalendarDay(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function isNewYearHeroActive(now = new Date()): boolean {
  return NEW_YEAR_HERO_DATES.has(indiaCalendarDay(now));
}
