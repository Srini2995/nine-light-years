/** Light travels one light year a year, so distance is time. That is the whole idea of this site. */

const YEAR_MS = 365.25 * 86_400_000;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** The date you would see on Earth from this far away. Negative years are BCE. */
export function lookBack(lightYears: number, now: number): { year: number; month: number; day: number; ms: number } {
  const ms = now - lightYears * YEAR_MS;
  if (lightYears > 8000) return { year: new Date(now).getUTCFullYear() - Math.round(lightYears), month: 0, day: 1, ms };
  const d = new Date(ms + 5.5 * 3_600_000); // Bengaluru is five and a half hours ahead of UTC, all year
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate(), ms };
}

/** The same, in words for the big headline. */
export function lookBackText(lightYears: number, now: number): string {
  const { year, month, day } = lookBack(lightYears, now);
  // There was no year 0, so the year before 1 CE is 1 BCE.
  if (lightYears > 1900 && year <= 0) return `${(1 - year).toLocaleString("en-IN", { useGrouping: 1 - year > 9999 })} BCE`;
  if (lightYears > 100) return `${year} CE`;
  if (lightYears > 0.02) return `${day} ${MONTHS[month]} ${year}`;
  const minutes = lightYears * 525_960;
  if (minutes > 1080) return "Yesterday";
  if (minutes > 90) return `${Math.round(minutes / 60)} hours ago`;
  if (minutes >= 1.5) return `${Math.round(minutes)} minutes ago`;
  const seconds = minutes * 60;
  if (seconds > 0.05) return `${seconds.toFixed(seconds < 10 ? 1 : 0)} seconds ago`;
  return "Right now";
}

export function distanceText(lightYears: number): string {
  if (lightYears >= 1000) return `${Math.round(lightYears).toLocaleString("en-IN")} light years`;
  if (lightYears >= 20) return `${Math.round(lightYears)} light years`;
  if (lightYears >= 0.1) return `${lightYears.toFixed(2)} light years`;
  const days = lightYears * 365.25;
  if (days >= 2) return `${Math.round(days)} light days`;
  if (days >= 0.75) return "One light day";
  const minutes = days * 1440;
  if (minutes >= 90) return `${(minutes / 60).toFixed(1)} light hours`;
  if (minutes >= 1.5) return `${Math.round(minutes)} light minutes`;
  const seconds = minutes * 60;
  return seconds > 0.05 ? `${seconds.toFixed(1)} light seconds` : "Home";
}

export interface Span {
  from: string;
  to: string;
}

/**
 * Each job is paired with a star whose light left while I was in it. Light keeps moving, so no pairing lasts.
 * Returns the day this one ends, and whether it is true right now.
 */
export function pairing(lightYears: number, span: Span, now: number): { holds: boolean; until: Date } {
  const seen = now - lightYears * YEAR_MS;
  const from = Date.parse(`${span.from}-01T00:00:00Z`), end = new Date(`${span.to}-01T00:00:00Z`);
  end.setUTCMonth(end.getUTCMonth() + 1);
  return { holds: seen >= from && seen < end.getTime(), until: new Date(end.getTime() + lightYears * YEAR_MS) };
}

export const longDate = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
export const monthYear = (iso: string) => {
  const [y, m] = iso.split("-").map(Number);
  return `${MONTHS[m! - 1]!.slice(0, 3)} ${y}`;
};
