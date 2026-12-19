/** Dates in the UK school's time zone, so "today" and "this week" match the classroom. */
export const SCHOOL_TIME_ZONE = "Europe/London";

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: SCHOOL_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "2026-12-19" for the given instant, in London time. */
export function londonDay(d: Date | string): string {
  return dayFormat.format(typeof d === "string" ? new Date(d) : d);
}

function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

function weekday(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // Monday = 0
}

/**
 * Days in a row with at least one finished session, ending today.
 * A streak is still alive if the last session was yesterday (the pupil has today to keep it).
 */
export function computeStreak(completedAt: readonly (string | Date)[], now: Date = new Date()): number {
  const days = new Set(completedAt.map(londonDay));
  const today = londonDay(now);
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

/** Monday of the current London week, e.g. "2026-12-14". */
export function startOfWeek(now: Date = new Date()): string {
  const today = londonDay(now);
  return addDays(today, -weekday(today));
}

/** How many of these instants fall in the current London week (Monday to Sunday). */
export function countThisWeek(completedAt: readonly (string | Date)[], now: Date = new Date()): number {
  const monday = startOfWeek(now);
  return completedAt.filter((c) => londonDay(c) >= monday && londonDay(c) <= addDays(monday, 6)).length;
}
