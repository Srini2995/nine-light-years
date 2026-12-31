import { describe, expect, it } from "vitest";
import { jobs } from "@/content/profile";
import { saturnLightMinutes } from "@/lib/planets";
import { distanceText, longDate, lookBackText, pairing } from "@/lib/time";

const NEW_YEAR = Date.UTC(2027, 0, 1);

describe("looking back", () => {
  it("turns light years into the right date", () => {
    expect(lookBackText(8.7094, NEW_YEAR)).toBe("17 April 2018");
    expect(lookBackText(4.3441, NEW_YEAR)).toBe("28 August 2022");
  });
  it("counts years before the common era without a year zero", () => {
    expect(lookBackText(2026.5, NEW_YEAR)).toBe("1 BCE");
    expect(lookBackText(7240, NEW_YEAR)).toBe("5215 BCE");
    expect(lookBackText(1344, NEW_YEAR)).toBe("682 CE");
  });
  it("switches to everyday words close to home", () => {
    expect(lookBackText(0.00274, NEW_YEAR)).toBe("Yesterday");
    expect(lookBackText(1.282 / 31557600, NEW_YEAR)).toBe("1.3 seconds ago");
    expect(lookBackText(0, NEW_YEAR)).toBe("Right now");
    expect(distanceText(0.00274)).toBe("One light day");
    expect(distanceText(7240)).toBe("7,240 light years");
  });
});

describe("jobs and their stars", () => {
  it("every pairing is true on 1 January 2027, when the site was made", () => {
    for (const j of jobs) expect(pairing(j.lightYears, j, NEW_YEAR), j.employer).toMatchObject({ holds: true });
  });
  it("knows when each one runs out", () => {
    const luhman = jobs.find((j) => j.star === "luhman")!;
    const { until } = pairing(luhman.lightYears, luhman, NEW_YEAR);
    expect(longDate(until)).toBe("5 June 2027");
    expect(pairing(luhman.lightYears, luhman, until.getTime() - 86_400_000).holds).toBe(true);
    expect(pairing(luhman.lightYears, luhman, until.getTime() + 86_400_000).holds).toBe(false);
  });
});

describe("Saturn", () => {
  it("stays within its real range, and is nearest around its October 2026 opposition", () => {
    const days = Array.from({ length: 4000 }, (_, i) => saturnLightMinutes(NEW_YEAR + i * 5 * 86_400_000));
    expect(Math.min(...days)).toBeGreaterThan(66);
    expect(Math.max(...days)).toBeLessThan(93);
    let best = 0;
    for (let i = 0; i < 365; i++) if (saturnLightMinutes(Date.UTC(2026, 3, 1 + i)) < saturnLightMinutes(Date.UTC(2026, 3, 1 + best))) best = i;
    const nearest = new Date(Date.UTC(2026, 3, 1 + best));
    expect(nearest.getUTCMonth()).toBe(9);
  });
});
