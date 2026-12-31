"use client";
import { useEffect, useRef, useState } from "react";
import type { Lab, Settings } from "@/engine/lab";

const START: Settings = { object: "hole", distance: 14, tilt: 9, disc: true, doppler: 0.6, length: 0.3, gentle: 0.9 };
/** Cygnus X-1: 21.2 Suns, and 2.953 km of horizon radius for each. */
const KM = 21.2 * 2.953;

function hours(h: number) {
  if (h < 1.05) return `${Math.round(h * 60)} minutes`;
  if (h < 48) return `${h.toFixed(1)} hours`;
  return `${Math.round(h / 24)} days`;
}

interface SliderProps { label: string; value: number; min: number; max: number; step: number; show: string; on: (v: number) => void }
function Slider(p: SliderProps) {
  return (
    <label className="slider">
      <span>{p.label}<i aria-hidden="true">{p.show}</i></span>
      <input type="range" min={p.min} max={p.max} step={p.step} value={p.value} aria-valuetext={p.show} onChange={(e) => p.on(Number(e.target.value))} />
    </label>
  );
}

export function LabView() {
  const canvas = useRef<HTMLCanvasElement>(null), lab = useRef<Lab | null>(null), settings = useRef(START);
  const [s, setS] = useState(START);
  const [failed, setFailed] = useState(false);
  const set = (patch: Partial<Settings>) => { settings.current = { ...settings.current, ...patch }; setS(settings.current); };

  useEffect(() => {
    let gone = false;
    const el = canvas.current!;
    void import("@/engine/lab").then(({ Lab: L }) => {
      if (gone) return;
      try { lab.current = new L(el, () => settings.current); } catch { setFailed(true); }
    });
    let drag: { x: number; y: number; around: number; tilt: number } | null = null;
    const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, around: lab.current?.around ?? 0, tilt: settings.current.tilt }; el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (!drag || !lab.current) return;
      lab.current.around = drag.around - (e.clientX - drag.x) * 0.006;
      if (e.pointerType === "mouse") set({ tilt: Math.max(-89, Math.min(89, Math.round(drag.tilt + (e.clientY - drag.y) * 0.2))) });
    };
    const up = () => { drag = null; };
    const resize = () => lab.current?.resize();
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); addEventListener("resize", resize);
    return () => { gone = true; removeEventListener("resize", resize); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); lab.current?.dispose(); lab.current = null; };
  }, []);

  const slow = 1 / Math.sqrt(1 - 1 / Math.max(1.0015, s.distance));
  const save = () => { const a = document.createElement("a"); a.href = lab.current!.photo(); a.download = s.object === "hole" ? "black-hole.png" : "wormhole.png"; a.click(); };
  return (
    <>
      <canvas ref={canvas} role="img" aria-label={s.object === "hole" ? "A black hole, drawn live. Drag to move around it." : "A wormhole, drawn live. Drag to move around it."} />
      <div className="lab-panel">
        <h1>Bend some light</h1>
        <div className="tabs" role="group" aria-label="What to look at">
          <button type="button" aria-pressed={s.object === "hole"} onClick={() => set({ object: "hole", distance: 14, tilt: 9 })}>Black hole</button>
          <button type="button" aria-pressed={s.object === "worm"} onClick={() => set({ object: "worm", distance: 5, tilt: 4 })}>Wormhole</button>
        </div>
        {failed && <p role="alert">This browser can&apos;t draw it. It needs WebGL 2, which may be switched off.</p>}
        {s.object === "hole" ? (
          <>
            <p className="lab-out" aria-live="polite">An hour here is {hours(slow)} at home.</p>
            <Slider label="How close" value={Math.round(Math.log(s.distance - 1 + 0.0012) * 100) / 100} min={-6.7} max={3.3} step={0.02} show={s.distance < 1.1 ? `${((s.distance - 1) * KM).toFixed(2)} km above the edge` : `${Math.round((s.distance - 1) * KM).toLocaleString("en-IN")} km from the edge`} on={(v) => set({ distance: 1 + Math.exp(v) })} />
            <Slider label="Angle above the disc" value={s.tilt} min={-89} max={89} step={1} show={`${s.tilt}°`} on={(v) => set({ tilt: v })} />
            <Slider label="Doppler shift" value={s.doppler} min={0} max={1} step={0.01} show={s.doppler > 0.95 ? "As in nature" : s.doppler < 0.05 ? "As in the film" : `${Math.round(s.doppler * 100)}%`} on={(v) => set({ doppler: v })} />
            <p>Gas coming towards you looks brighter and bluer. The makers of <i>Interstellar</i> left that out of the film. Turn it all the way up to see what they would have got.</p>
            <p className="row"><button type="button" className="btn" aria-pressed={!s.disc} onClick={() => set({ disc: !s.disc })}>{s.disc ? "Take the disc away" : "Put the disc back"}</button><button type="button" className="btn" onClick={save}>Save a picture</button></p>
          </>
        ) : (
          <>
            <p className="lab-out" aria-live="polite">{s.distance > 0.4 ? "You're on our side." : s.distance > -0.4 ? "You're inside it." : "You're through, in Orion."}</p>
            <Slider label="Where you are" value={-s.distance} min={-9} max={9} step={0.05} show={s.distance > 0.4 ? "Before it" : s.distance > -0.4 ? "In the throat" : "Beyond it"} on={(v) => set({ distance: -v })} />
            <Slider label="Length of the tunnel" value={s.length} min={0} max={3} step={0.05} show={s.length.toFixed(2)} on={(v) => set({ length: v })} />
            <Slider label="How gently it opens" value={s.gentle} min={0.05} max={2.5} step={0.05} show={s.gentle.toFixed(2)} on={(v) => set({ gentle: v })} />
            <p>A long tunnel shows the far sky over and over, in rings: light can spiral several times round the walls before it gets out.</p>
            <p className="row"><button type="button" className="btn" onClick={save}>Save a picture</button></p>
          </>
        )}
        <p className="small">Drag the picture to move around it. <a href="/notes">See how it&apos;s made.</a></p>
      </div>
    </>
  );
}
