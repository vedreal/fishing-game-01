// audio.js — every sound is synthesised: water, wood, line and lantern.
// No audio files, no network; the lake hums from oscillators alone.
export class LakeAudio {
  constructor() { this.ctx = null; this.muted = false; this.ambientOn = false; }
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }
  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  noise(dur, vol = 0.15, freq = 900, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
    const gain = this.ctx.createGain(); gain.gain.value = vol;
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start(t);
  }
  cast() { this.noise(0.35, 0.12, 1600); this.tone(320, 0.3, 'sine', 0.05, 90); }
  plop(big = false) { this.tone(big ? 180 : 260, 0.22, 'sine', 0.25, 60); this.noise(0.18, 0.1, 700); }
  nibble() { this.tone(880, 0.07, 'triangle', 0.08); }
  bite() { this.tone(1320, 0.12, 'triangle', 0.22); this.tone(1760, 0.16, 'triangle', 0.18, null, 0.09); this.plop(true); }
  reelClick() { this.noise(0.03, 0.05, 2600); }
  surge() { this.noise(0.3, 0.14, 500); this.tone(140, 0.3, 'sawtooth', 0.05, 70); }
  snap() { this.noise(0.12, 0.3, 3200); this.tone(900, 0.25, 'square', 0.08, 120); }
  splash() { this.noise(0.4, 0.2, 800); this.noise(0.25, 0.12, 1400, 0.08); }
  coin() { this.tone(1568, 0.1, 'triangle', 0.16); this.tone(2093, 0.18, 'triangle', 0.14, null, 0.08); }
  catchFanfare(rare = 0) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.16, null, i * 0.11));
    if (rare >= 2) [1319, 1568].forEach((f, i) => this.tone(f, 0.4, 'sine', 0.14, null, 0.45 + i * 0.13));
    this.coin();
  }
  questDone() { [784, 988, 1175].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.14, null, i * 0.1)); }
  buy() { this.coin(); this.tone(659, 0.15, 'triangle', 0.12, null, 0.05); }
  denied() { this.tone(220, 0.18, 'square', 0.07, 180); }
  bird() {
    const f = 2200 + Math.random() * 900;
    this.tone(f, 0.12, 'sine', 0.045, f * 1.3);
    this.tone(f * 1.15, 0.1, 'sine', 0.04, f * 0.9, 0.16);
  }
  startAmbient() {
    if (!this.ctx || this.ambientOn) return;
    this.ambientOn = true;
    // A slow two-note pad under everything, like water against the dock.
    const pad = (freq, vol) => {
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      const lfo = this.ctx.createOscillator(), lfoGain = this.ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = freq;
      gain.gain.value = vol;
      lfo.frequency.value = 0.07 + freq / 4000; lfoGain.gain.value = vol * 0.6;
      lfo.connect(lfoGain); lfoGain.connect(gain.gain);
      osc.connect(gain); gain.connect(this.master);
      osc.start(); lfo.start();
    };
    pad(196, 0.028); pad(294, 0.02); pad(392, 0.012);
  }
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.5; return this.muted; }
}
