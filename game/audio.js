// audio.js — synthesized cockpit sound, no audio files: engine hum tied to
// throttle, wind rush tied to airspeed, a singing variometer in thermals,
// ring chimes, camera shutter and a soft touchdown thump.

export class CockpitAudio {
  constructor() {
    this.ctx = null;
    this.engine = null;
    this.wind = null;
    this.vario = null;
  }

  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const master = this.ctx.createGain();
    master.gain.value = 0.5;
    master.connect(this.ctx.destination);
    this.master = master;

    this.engine = this.ctx.createOscillator();
    this.engine.type = 'sawtooth';
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const engineFilter = this.ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    this.engine.connect(engineFilter).connect(this.engineGain).connect(master);
    this.engine.start();

    const noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.wind = this.ctx.createBufferSource();
    this.wind.buffer = noise;
    this.wind.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 900;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    this.wind.connect(windFilter).connect(this.windGain).connect(master);
    this.wind.start();

    this.vario = this.ctx.createOscillator();
    this.vario.type = 'sine';
    this.varioGain = this.ctx.createGain();
    this.varioGain.gain.value = 0;
    this.vario.connect(this.varioGain).connect(master);
    this.vario.start();
  }

  update(plane, time) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(52 + plane.throttle * 88, t, 0.08);
    this.engineGain.gain.setTargetAtTime(plane.fuel > 0 ? 0.015 + plane.throttle * 0.05 : 0, t, 0.1);
    this.windGain.gain.setTargetAtTime(Math.min(0.11, plane.speed / 2400), t, 0.15);
    const lift = plane.inThermal;
    const beeping = lift > 0.6 && (time * (1.6 + lift * 0.55)) % 1 < 0.55;
    this.vario.frequency.setTargetAtTime(620 + lift * 130, t, 0.03);
    this.varioGain.gain.setTargetAtTime(beeping ? 0.028 : 0, t, 0.02);
  }

  chime(combo) {
    this.tone(660 + combo * 90, 0.22, 'sine', 0.09);
    this.tone(990 + combo * 90, 0.3, 'sine', 0.06, 0.07);
  }

  shutter() {
    this.tone(1900, 0.05, 'square', 0.05);
    this.tone(1200, 0.07, 'square', 0.045, 0.06);
  }

  thump(hard) {
    this.tone(hard ? 58 : 84, 0.34, 'sine', hard ? 0.22 : 0.13);
  }

  alarm() {
    this.tone(880, 0.14, 'triangle', 0.06);
    this.tone(880, 0.14, 'triangle', 0.06, 0.18);
  }

  tone(freq, seconds, type, gain, delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }
}
