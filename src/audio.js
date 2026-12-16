export class SoundFX {
  constructor() {
    this.ctx = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  playTone({ freqStart, freqEnd, duration, type = "sine", gainPeak = 0.12 }) {
    if (!this.ctx || this.ctx.state !== "running") return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  shoot() {
    this.playTone({ freqStart: 520, freqEnd: 240, duration: 0.08, type: "triangle", gainPeak: 0.08 });
  }

  upgrade() {
    this.playTone({ freqStart: 392, freqEnd: 784, duration: 0.18, type: "sine", gainPeak: 0.14 });
  }

  riftHit() {
    this.playTone({ freqStart: 160, freqEnd: 55, duration: 0.28, type: "sawtooth", gainPeak: 0.16 });
  }
}