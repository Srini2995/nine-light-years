import type { ReactNode } from "react";
import { Still } from "./Picture";

/** One stretch of the trip. With motion off it is a full-screen picture with words on it. */
export function Leg({ id, alt, length = 190, hero, children }: { id: string; alt: string; length?: number; hero?: boolean; children: ReactNode }) {
  return (
    <section className={`leg${hero ? " hero" : ""}`} data-leg={id} style={{ ["--len" as string]: length }}>
      <span className={`anchor${hero ? " anchor-top" : ""}`} id={id} />
      <div className="leg-frame">
        <Still id={id} alt={alt} eager={hero} className="leg-still" />
        <div className="leg-view">{children}</div>
      </div>
    </section>
  );
}

export function Beat({ from, to, at, first, children }: { from: number; to: number; at?: "low" | "mid"; first?: boolean; children: ReactNode }) {
  return <div className={`beat${at ? ` ${at}` : ""}`} data-from={from} data-to={to} data-on={first ? "" : undefined}>{children}</div>;
}
