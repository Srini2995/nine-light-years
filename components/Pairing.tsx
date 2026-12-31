"use client";
import { useSyncExternalStore } from "react";
import { longDate, lookBackText, pairing } from "@/lib/time";

const never = () => () => {};
let loadedAt = 0;
/** The visitor's own clock, read once. The server renders with the build time, then the browser corrects it. */
export const useNow = (built: number) => useSyncExternalStore(never, () => (loadedAt ||= Date.now()), () => built);

export function When({ lightYears, built }: { lightYears: number; built: number }) {
  return <>{lookBackText(lightYears, useNow(built))}</>;
}

/** Light keeps moving, so each pairing of a job and a star runs out one day. This says when. */
export function Pairing({ lightYears, from, to, star, employer, built }: { lightYears: number; from: string; to: string; star: string; employer: string; built: number }) {
  const { holds, until } = pairing(lightYears, { from, to }, useNow(built));
  return holds
    ? <>True until {longDate(until)}. After that, the light arriving from {star} will have left after my time at {employer}.</>
    : <>This was true until {longDate(until)}. The light arriving from {star} now left after my time at {employer}.</>;
}
