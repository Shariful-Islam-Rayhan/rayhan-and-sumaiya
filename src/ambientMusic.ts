/**
 * Gentle Web Audio API ambient romantic chord/arpeggio loop.
 * Self-contained so audio never breaks due to missing external MP3 files.
 */
export class RomanticAudioPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private playing = false;

  // Warm Fmaj7 -> Dm7 -> Bbmaj7 -> Csus4 progression (Hz)
  private readonly chords: number[][] = [
    [174.61, 220.0, 261.63, 329.63, 440.0],
    [146.83, 220.0, 261.63, 349.23, 440.0],
    [116.54, 174.61, 220.0, 293.66, 349.23],
    [130.81, 196.0, 261.63, 349.23, 392.0],
  ];

  start() {
    if (this.playing) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.08;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.playing = true;
    this.playTick();
    this.timer = window.setInterval(() => this.playTick(), 950);
  }

  private playTick() {
    if (!this.ctx || !this.masterGain || !this.playing) return;
    const now = this.ctx.currentTime;
    const chord = this.chords[Math.floor(this.step / 4) % this.chords.length];
    const noteIndex = this.step % 4;
    const freq = chord[noteIndex === 0 ? 0 : noteIndex + 1] ?? chord[0];

    // Soft music-box / felt-piano tone
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = noteIndex === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(noteIndex === 0 ? 0.55 : 0.25, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 2.8);

    // Subtle warm pad root at the start of each bar
    if (noteIndex === 0) {
      const pad = this.ctx.createOscillator();
      const padGain = this.ctx.createGain();
      pad.type = 'sine';
      pad.frequency.setValueAtTime(chord[0] / 2, now);
      padGain.gain.setValueAtTime(0.0001, now);
      padGain.gain.exponentialRampToValueAtTime(0.32, now + 0.9);
      padGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.9);
      pad.connect(padGain);
      padGain.connect(this.masterGain);
      pad.start(now);
      pad.stop(now + 4.0);
    }

    this.step += 1;
  }

  setMuted(muted: boolean) {
    if (!this.masterGain || !this.ctx) return;
    this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.08, this.ctx.currentTime, 0.12);
  }

  stop() {
    this.playing = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}
