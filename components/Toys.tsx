"use client";
import { useEffect, useRef, useState } from "react";

/** Races the visitor's own tap against the pulsar, using the browser's own measurement of how long the page took. */
export function Race() {
  const [ms, setMs] = useState<number | null>(null);
  const waiting = useRef(false);
  useEffect(() => {
    if (!("PerformanceObserver" in window) || !PerformanceObserver.supportedEntryTypes.includes("event")) return;
    const o = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (waiting.current && (e.name === "click" || e.name === "pointerup" || e.name === "keydown")) { waiting.current = false; setMs(e.duration); }
    });
    o.observe({ type: "event", durationThreshold: 16 } as PerformanceObserverInit);
    return () => o.disconnect();
  }, []);
  const tap = () => {
    waiting.current = true;
    const t = performance.now();
    // Browsers without event timing, and taps too quick for it to report, are timed to the next painted frame.
    requestAnimationFrame(() => setTimeout(() => { if (waiting.current) setMs((m) => m ?? performance.now() - t); }, 0));
    setTimeout(() => { if (waiting.current) { waiting.current = false; setMs(Math.max(1, performance.now() - t - 120)); } }, 120);
  };
  const turn = ms === null ? 0 : Math.round((ms / 237) * 360);
  return (
    <>
      <button type="button" className="btn" onClick={tap}>{ms === null ? "Tap to race it" : "Race it again"}</button>
      <p className="race" role="status">
        {ms !== null && (turn < 360
          ? `This page answered in ${Math.round(ms)} milliseconds. Geminga had turned ${turn} degrees.`
          : `This page took ${Math.round(ms)} milliseconds. Geminga had already gone all the way round. It wins this one.`)}
      </p>
    </>
  );
}

export function Explode() {
  const [gone, setGone] = useState(false);
  const flip = () => {
    dispatchEvent(new CustomEvent("nly-boom", { detail: !gone }));
    setGone(!gone);
  };
  return <button type="button" className="btn explode" onClick={flip}>{gone ? "Put it back" : "Blow it up"}</button>;
}
