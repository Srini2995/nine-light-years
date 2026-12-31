/** Everything you hear is made here, from a few oscillators and some noise. There are no audio files. */

interface Mood { root: number; bright: number; noise: number; level: number; tick?: number }
const MOODS: Record<string, Mood> = {
  hole: { root: 32.7, bright: 160, noise: 0.34, level: 0.9 },
  worm: { root: 49, bright: 700, noise: 0.5, level: 0.7 },
  orion: { root: 65.4, bright: 900, noise: 0.2, level: 0.62 },
  geminga: { root: 55, bright: 420, noise: 0.10, level: 0.5, tick: 4.2175 },   // its real speed: heard, not seen
  betelgeuse: { root: 36.7, bright: 380, noise: 0.42, level: 0.85 },
  sirius: { root: 98, bright: 1500, noise: 0.10, level: 0.5 },
  luhman: { root: 43.7, bright: 320, noise: 0.26, level: 0.65 },
  barnard: { root: 58.3, bright: 620, noise: 0.16, level: 0.55 },
  centauri: { root: 73.4, bright: 1000, noise: 0.12, level: 0.55 },
  oort: { root: 41.2, bright: 220, noise: 0.10, level: 0.4 },
  voyager: { root: 61.7, bright: 540, noise: 0.05, level: 0.4 },
  saturn: { root: 51.9, bright: 1200, noise: 0.24, level: 0.55 },
  earth: { root: 65.4, bright: 1700, noise: 0.14, level: 0.6 },
};
const CHORD = [1, 1.5, 2, 2.996, 4.01];

export class Sound {
  private readonly ctx = new AudioContext();
  private readonly out = this.ctx.createGain();
  private readonly tone = this.ctx.createBiquadFilter();
  private readonly hiss = this.ctx.createGain();
  private readonly voices: OscillatorNode[] = [];
  private mood = "";
  private ticking = 0;

  constructor() {
    const { ctx, out, tone, hiss } = this;
    out.gain.value = 0;
    const press = ctx.createDynamicsCompressor();
    out.connect(press).connect(ctx.destination);
    tone.type = "lowpass";
    tone.Q.value = 0.7;
    // A long tail, made from fading noise.
    const room = ctx.createConvolver(), tail = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); }
    room.buffer = tail;
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    tone.connect(out);
    tone.connect(room).connect(wet).connect(out);

    CHORD.forEach((r, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), sway = ctx.createOscillator(), depth = ctx.createGain();
      o.type = i < 2 ? "sawtooth" : "sine";
      o.frequency.value = 40 * r;
      o.detune.value = (i % 2 ? 6 : -5) + i;
      g.gain.value = 0.16 / (i + 1);
      sway.frequency.value = 0.05 + i * 0.023;
      depth.gain.value = 0.07 / (i + 1);
      sway.connect(depth).connect(g.gain);
      o.connect(g).connect(tone);
      o.start();
      sway.start();
      this.voices.push(o);
    });
    const noise = ctx.createBufferSource(), buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = buf.getChannelData(0);
    let low = 0;
    for (let i = 0; i < d.length; i++) { low = low * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = low * 6; }
    noise.buffer = buf;
    noise.loop = true;
    hiss.gain.value = 0;
    noise.connect(hiss).connect(tone);
    noise.start();
  }

  set(scene: string) {
    if (scene === this.mood) return;
    this.mood = scene;
    const m = MOODS[scene] ?? MOODS.hole!, t = this.ctx.currentTime;
    this.voices.forEach((v, i) => v.frequency.setTargetAtTime(m.root * CHORD[i]!, t, 1.4));
    this.tone.frequency.setTargetAtTime(m.bright, t, 1.2);
    this.hiss.gain.setTargetAtTime(m.noise, t, 1.0);
    this.out.gain.setTargetAtTime(m.level * 0.5, t, 0.8);
    window.clearInterval(this.ticking);
    if (m.tick) this.ticking = window.setInterval(() => this.tick(), 1000 / m.tick);
  }

  private tick() {
    const { ctx } = this, t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.07);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + 0.14);
  }

  boom() {
    const { ctx } = this, t = ctx.currentTime + 1.0, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(70, t);
    o.frequency.exponentialRampToValueAtTime(17, t + 3.4);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(1.3, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 4.2);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + 4.4);
  }

  async play(on: boolean) {
    if (on) await this.ctx.resume();
    else {
      this.out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
      window.clearInterval(this.ticking);
      this.mood = "";
      window.setTimeout(() => { if (!this.mood) void this.ctx.suspend(); }, 900);
    }
  }
}
