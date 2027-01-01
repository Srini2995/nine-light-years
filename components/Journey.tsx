"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Frame, Voyage } from "@/engine/voyage";
import type { Sound } from "@/engine/sound";
import { distanceText, lookBackText } from "@/lib/time";
import { Top } from "./Top";

const STOPS = ["hole", "worm", "orion", "geminga", "betelgeuse", "sirius", "luhman", "barnard", "centauri", "oort", "voyager", "saturn", "earth"] as const;
const NAMES: Record<string, string> = { hole: "Cygnus X-1", worm: "The wormhole", orion: "Orion Nebula", geminga: "Geminga", betelgeuse: "Betelgeuse", sirius: "Sirius", luhman: "Luhman 16", barnard: "Barnard's Star", centauri: "Alpha Centauri", oort: "Oort Cloud", voyager: "Voyager 1", saturn: "Saturn", earth: "Home" };

/** Bends the headline the way gravity would: pulled long towards the hole, squeezed thin across it. */
function stretch(letters: HTMLElement[], homes: { x: number; y: number }[], p: number, narrow: boolean) {
  const w = innerWidth, h = innerHeight;
  const cx = narrow ? w / 2 : w / 2 + 0.62 * h * 0.5 * Math.max(0, 1 - p * 2.2), cy = narrow ? h * 0.29 : h * (0.5 - 0.07 * Math.max(0, 1 - p * 2.2));
  letters.forEach((el, i) => {
    const at = homes[i];
    if (!at) return;
    const dx = cx - at.x, dy = cy - at.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    // The nearest letters go first, which is what a tide is.
    const pull = Math.max(0, Math.min(1, (p - 0.035 - (d / Math.max(w, h)) * 0.10) / 0.17)), t = pull * pull * (3 - 2 * pull);
    const long = 1 + t * 3.2, thin = 1 / Math.sqrt(long);
    const a = thin + (long - thin) * ux * ux, b = (long - thin) * ux * uy, e = thin + (long - thin) * uy * uy;
    el.style.transform = `matrix(${a.toFixed(4)},${b.toFixed(4)},${b.toFixed(4)},${e.toFixed(4)},${(dx * t * 0.93).toFixed(1)},${(dy * t * 0.93).toFixed(1)})`;
    el.style.opacity = String(1 - Math.max(0, (pull - 0.72) / 0.28));
  });
}

export function Journey({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), live = useRef<HTMLSpanElement>(null), far = useRef<HTMLSpanElement>(null), marker = useRef<HTMLDivElement>(null), route = useRef<HTMLElement>(null);
  const voyage = useRef<Voyage | null>(null), sound = useRef<Sound | null>(null), scene = useRef("hole");
  const [mode, setMode] = useState<"fly" | "still" | null>(null);
  const [canFly, setCanFly] = useState(false);
  const [loud, setLoud] = useState(false);
  const loudRef = useRef(false);
  const [ticks, setTicks] = useState<number[]>([]);

  useEffect(() => {
    const d = document.documentElement.dataset;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the head script decided this before React existed
    setMode(d.mode === "fly" ? "fly" : "still");
    setCanFly(d.gl === "yes");
    if (d.mode !== "fly" || !canvas.current || !root.current) return;
    const host = root.current;
    const legs = STOPS.map((s) => ({ scene: s, element: host.querySelector<HTMLElement>(`[data-leg="${s}"]`)! }));
    const beats = legs.map((l) => [...l.element.querySelectorAll<HTMLElement>("[data-from]")].map((el) => ({ el, from: Number(el.dataset.from), to: Number(el.dataset.to), on: el.dataset.on !== undefined })));
    const letters = [...host.querySelectorAll<HTMLElement>(".hero .l")];
    let homes: { x: number; y: number }[] = [], text = "", farText = "", shown = false, stop = false, done = -1, start0 = true, glare0 = false, sharp0 = false;
    const now = Date.now();

    const measure = () => {
      letters.forEach((l) => { l.style.transform = "none"; });
      homes = letters.map((l) => { const r = l.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      const total = document.documentElement.scrollHeight - innerHeight;
      setTicks(legs.map((l) => (l.element.offsetTop + l.element.offsetHeight * 0.44 * (l.scene === "hole" ? 0 : 1)) / total));
    };

    const onFrame = (f: Frame) => {
      const i = STOPS.indexOf(f.scene);
      beats.forEach((list, k) => list.forEach((b) => {
        const on = k === i && f.p >= b.from && f.p < b.to;
        if (on !== b.on) { b.on = on; if (on) b.el.dataset.on = ""; else delete b.el.dataset.on; }
      }));
      if (f.scene === "hole" && f.p < 0.4 && f.p !== done) { done = f.p; stretch(letters, homes, f.p, innerWidth / innerHeight < 0.85); }
      const seen = i >= 2 || (f.scene === "worm" && f.p > 0.62);
      if (seen !== shown) { shown = seen; if (seen) live.current!.dataset.on = ""; else delete live.current!.dataset.on; }
      const t = lookBackText(f.lightYears, now);
      if (t !== text) live.current!.firstElementChild!.textContent = text = t;
      const d = distanceText(f.lightYears), dt = d === "Home" ? "Home" : `${d} from home`;
      if (dt !== farText) far.current!.textContent = farText = dt;
      route.current!.style.setProperty("--trip", f.trip.toFixed(4));
      const glare = (f.scene === "hole" && f.p > 0.22) || f.scene === "orion"; // skies bright enough to swallow the menu
      if (glare !== glare0) { glare0 = glare; if (glare) host.dataset.glare = ""; else delete host.dataset.glare; }
      if (f.sharp !== sharp0) { sharp0 = f.sharp; if (sharp0) host.dataset.sharp = ""; else delete host.dataset.sharp; }
      const early = f.scene === "hole" && f.p < 0.22;
      if (early !== start0) { start0 = early; if (early) route.current!.dataset.start = ""; else delete route.current!.dataset.start; }
      const m = marker.current!;
      if (f.home.on) { m.dataset.on = ""; m.style.transform = `translate(${(f.home.x * innerWidth).toFixed(1)}px,${(f.home.y * innerHeight).toFixed(1)}px)`; } else delete m.dataset.on;
      if (scene.current !== f.scene) { scene.current = f.scene; if (loudRef.current) sound.current?.set(f.scene); }
    };

    // Tabbing (or a screen reader) can reach words that are not on screen yet. Fly there, so that focus is always visible.
    const focus = (e: FocusEvent) => {
      const beat = (e.target as HTMLElement).closest<HTMLElement>("[data-from]"), leg = beat?.closest<HTMLElement>("[data-leg]");
      if (!beat || !leg || beat.dataset.on !== undefined) return;
      const from = Number(beat.dataset.from), to = Math.min(1, Number(beat.dataset.to)), last = leg.dataset.leg === "earth";
      scrollTo({ top: leg.offsetTop + (from + (to - from) * (last ? 1 : 0.4)) * (leg.offsetHeight - (last ? innerHeight : 0)), behavior: "instant" });
    };
    host.addEventListener("focusin", focus);

    const start = async () => {
      const { Voyage: V, skyPoint } = await import("@/engine/voyage");
      if (stop || !canvas.current) return;
      try {
        voyage.current = new V(canvas.current, legs, onFrame, () => { host.dataset.ready = ""; });
      } catch (e) {
        // The graphics card said no after all. The page still works as pictures and words.
        console.warn("Flying is not possible here:", e);
        document.documentElement.dataset.mode = "still";
        setMode("still");
        return;
      }
      const label = () => {
        const w = innerWidth, h = canvas.current!.clientHeight;
        host.querySelectorAll<HTMLElement>("[data-ra]").forEach((el) => {
          const at = skyPoint(Number(el.dataset.ra), Number(el.dataset.dec), w, h);
          if (at && at.x > 0.02 && at.x < 0.9 && at.y > 0.06) { el.style.left = `${at.x * 100}%`; el.style.top = `${at.y * 100}%`; el.hidden = false; } else el.hidden = true;
        });
        host.querySelectorAll<SVGLineElement>("[data-line]").forEach((el) => {
          const [a, b, c, d2] = el.dataset.line!.split(",").map(Number) as [number, number, number, number];
          const p = skyPoint(a, b, w, h), q = skyPoint(c, d2, w, h);
          if (!p || !q) return;
          el.setAttribute("x1", `${p.x * 100}%`); el.setAttribute("y1", `${p.y * 100}%`); el.setAttribute("x2", `${q.x * 100}%`); el.setAttribute("y2", `${q.y * 100}%`);
        });
      };
      label();
      let wait = 0, last = `${innerWidth}`;
      const resize = () => {
        window.clearTimeout(wait);
        wait = window.setTimeout(() => {
          // Phones resize whenever the address bar moves. Only a new width is worth rebuilding for.
          if (`${innerWidth}` === last && matchMedia("(pointer: coarse)").matches) { voyage.current?.measure(); return; }
          last = `${innerWidth}`;
          measure(); voyage.current?.resize(); label();
        }, 120);
      };
      addEventListener("resize", resize);
      cleanup.push(() => removeEventListener("resize", resize));
    };
    const cleanup: (() => void)[] = [];
    void document.fonts.ready.then(() => { if (!stop) { measure(); voyage.current?.measure(); } });
    void start();
    const boom = (e: Event) => { const on = (e as CustomEvent<boolean>).detail; voyage.current?.explode(on); if (on && loudRef.current) sound.current?.boom(); };
    addEventListener("nly-boom", boom);
    return () => { stop = true; removeEventListener("nly-boom", boom); host.removeEventListener("focusin", focus); cleanup.forEach((c) => c()); voyage.current?.dispose(); voyage.current = null; };
  }, []);

  const toggleSound = useCallback(async () => {
    const on = !loudRef.current;
    loudRef.current = on;
    setLoud(on);
    if (on && !sound.current) { const { Sound: S } = await import("@/engine/sound"); sound.current = new S(); }
    await sound.current?.play(on);
    if (on) sound.current?.set(scene.current);
  }, []);

  const switchMode = () => {
    try { localStorage.setItem("nly-mode", mode === "fly" ? "still" : "fly"); } catch { /* private window: the choice lasts for this page only */ }
    location.reload();
  };

  return (
    <div className="fly" ref={root}>
      <canvas className="sky" ref={canvas} aria-hidden="true" />
      <div className="shade" aria-hidden="true" />
      <Top here="/">
        {mode === "fly" && <button type="button" className="top-btn" onClick={toggleSound} aria-pressed={loud}>{loud ? "Sound off" : "Sound on"}</button>}
        {canFly && mode && <button type="button" className="top-btn" onClick={switchMode}>{mode === "fly" ? "Stop motion" : "Start motion"}</button>}
      </Top>
      <span className="live" ref={live} aria-hidden="true"><span className="when" /></span>
      <div className="marker" ref={marker} aria-hidden="true"><i /><span>Home</span></div>
      <main id="main">{children}</main>
      <nav className="route" data-start="" ref={route} aria-label="Stops on the way home">
        <ol>
          {STOPS.map((s, i) => <li key={s} style={{ left: `${(ticks[i] ?? i / 12) * 100}%` }}><a href={`#${s}`}><span>{NAMES[s]}</span></a></li>)}
        </ol>
        <div className="route-here" aria-hidden="true"><span className="route-far" ref={far} /></div>
      </nav>
    </div>
  );
}
