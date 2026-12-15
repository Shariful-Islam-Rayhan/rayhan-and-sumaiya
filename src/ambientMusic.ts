/**
 * Lush, warm romantic piano + string pad + expressive melody engine (Web Audio API).
 * Completely self-contained with zero broken external audio links.
 */
export class RomanticAudioPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private playing = false;
  private muted = false;

  // Classic emotional romantic progression (C -> G/B -> Am7 -> Em -> Fmaj7 -> C/E -> Dm7 -> Gsus4)
  private readonly bars: { bass: number; pad: number[]; arp: number[]; melody: (number | null)[] }[] = [
    { bass: 130.81, pad: [261.63, 329.63, 392.0], arp: [261.63, 329.63, 392.0, 523.25], melody: [659.25, null, 587.33, 523.25] },
    { bass: 123.47, pad: [246.94, 293.66, 392.0], arp: [246.94, 293.66, 392.0, 493.88], melody: [587.33, null, 493.88, 392.0] },
    { bass: 110.0,  pad: [220.0,  261.63, 329.63], arp: [220.0, 261.63, 329.63, 440.0], melody: [523.25, null, 493.88, 440.0] },
    { bass: 82.41,  pad: [196.0,  246.94, 329.63], arp: [196.0, 246.94, 329.63, 392.0], melody: [493.88, null, 392.0, null] },
    { bass: 87.31,  pad: [220.0,  261.63, 349.23], arp: [174.61, 220.0, 261.63, 349.23], melody: [440.0, null, 523.25, 587.33] },
    { bass: 82.41,  pad: [196.0,  261.63, 329.63], arp: [196.0, 261.63, 329.63, 392.0], melody: [523.25, null, 440.0, 392.0] },
    { bass: 146.83, pad: [220.0,  261.63, 349.23], arp: [220.0, 293.66, 349.23, 440.0], melody: [440.0, null, 392.0, 349.23] },
    { bass: 98.0,   pad: [196.0,  261.63, 293.66], arp: [196.0, 246.94, 293.66, 392.0], melody: [392.0, null, 440.0, 493.88] },
  ];

  start() {
    if (this.playing) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 24;
      this.compressor.ratio.value = 4;
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.34;
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.playing = true;
    this.playTick();
    this.timer = window.setInterval(() => this.playTick(), 620);
  }

  private playPianoNote(freq: number, now: number, peak: number, dur: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = 0.22;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1950, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);
  }

  private playStringPad(freqs: number[], bass: number, now: number, dur: number) {
    if (!this.ctx || !this.masterGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 950;
    const padGain = this.ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    padGain.gain.linearRampToValueAtTime(0.2, now + 0.65);
    padGain.gain.linearRampToValueAtTime(0.14, now + dur - 0.6);
    padGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    filter.connect(padGain);
    padGain.connect(this.masterGain);

    [bass, ...freqs].forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.detune.value = idx % 2 === 0 ? -4 : 4;
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    });
  }

  private playTick() {
    if (!this.ctx || !this.masterGain || !this.playing) return;
    const now = this.ctx.currentTime;
    const barIdx = Math.floor(this.step / 4) % this.bars.length;
    const beat = this.step % 4;
    const bar = this.bars[barIdx];

    if (beat === 0) {
      this.playStringPad(bar.pad, bar.bass, now, 2.75);
    }

    const arpFreq = bar.arp[beat];
    this.playPianoNote(arpFreq, now, beat === 0 ? 0.36 : 0.26, 2.1);

    const melFreq = bar.melody[beat];
    if (melFreq) {
      this.playPianoNote(melFreq, now + 0.01, 0.45, 2.5);
    }

    this.step += 1;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (!this.masterGain || !this.ctx) return;
    this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.34, this.ctx.currentTime, 0.1);
  }

  stop() {
    this.playing = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}
