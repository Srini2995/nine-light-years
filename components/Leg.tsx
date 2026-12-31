import type { ReactNode } from "react";

/** One stretch of the trip. With motion off it is a full-screen picture with words on it. */
export function Leg({ id, alt, length = 190, hero, children }: { id: string; alt: string; length?: number; hero?: boolean; children: ReactNode }) {
  return (
    <section className={`leg${hero ? " hero" : ""}`} data-leg={id} style={{ ["--len" as string]: length }}>
      <span className={`anchor${hero ? " anchor-top" : ""}`} id={id} />
      <div className="leg-frame">
        <picture>
          <source media="(max-aspect-ratio: 85/100)" srcSet={`/stills/${id}-tall.webp`} />
          <img className="leg-still" src={`/stills/${id}.webp`} alt={alt} width={1600} height={900} loading={hero ? "eager" : "lazy"} fetchPriority={hero ? "high" : "auto"} />
        </picture>
        <div className="leg-view">{children}</div>
      </div>
    </section>
  );
}

export function Beat({ from, to, at, first, children }: { from: number; to: number; at?: "low" | "mid"; first?: boolean; children: ReactNode }) {
  return <div className={`beat${at ? ` ${at}` : ""}`} data-from={from} data-to={to} data-on={first ? "" : undefined}>{children}</div>;
}
