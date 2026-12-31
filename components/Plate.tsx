/* eslint-disable @next/next/no-img-element -- these are small, already the right size, and decorative */
/** A negative of the real sky around a star, circled in pencil. `down` moves the circle, as a share of the plate's height. */
export function Field({ name, label, circle = true, tall, down = 0 }: { name: string; label?: string; circle?: boolean; tall?: boolean; down?: number }) {
  return (
    <figure className={`field${tall ? " field-tall" : ""}`} style={{ ["--down" as string]: down }}>
      <img src={`/plates/${name}.webp`} alt="" width={1600} height={1000} loading={tall ? "eager" : "lazy"} />
      {circle && <span className="circle" aria-hidden="true" />}
      {label && <figcaption>{label}</figcaption>}
    </figure>
  );
}
