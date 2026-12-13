class SoundEffects {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {
      // Ignore audio errors
    }
  }

  playCardDeal() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      // Crisp paper flick burst + soft low thump
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.045);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.Q.setValueAtTime(1.2, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);

      this.playTone(210, 0.06, 'triangle', 0.05);
    } catch {
      // Ignore audio errors
    }
  }

  playLockOver21() {
    this.playTone(440, 0.11, 'triangle', 0.07, 0);
    this.playTone(660, 0.16, 'triangle', 0.07, 0.08);
  }

  playStand() {
    this.playTone(523.25, 0.09, 'sine', 0.06, 0);
    this.playTone(440, 0.11, 'sine', 0.05, 0.06);
  }

  playRoundWin() {
    this.playTone(523.25, 0.12, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.08, 0.09);
    this.playTone(783.99, 0.22, 'triangle', 0.09, 0.18);
  }

  playRoundLose() {
    this.playTone(392.0, 0.14, 'triangle', 0.06, 0);
    this.playTone(311.13, 0.22, 'triangle', 0.06, 0.12);
  }

  playRoundDraw() {
    this.playTone(440, 0.12, 'sine', 0.06, 0);
    this.playTone(440, 0.15, 'sine', 0.06, 0.13);
  }

  playMatchWin() {
    this.playTone(523.25, 0.12, 'triangle', 0.09, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.09, 0.1);
    this.playTone(783.99, 0.12, 'triangle', 0.09, 0.2);
    this.playTone(1046.5, 0.34, 'triangle', 0.1, 0.3);
  }
}

export const soundFX = new SoundEffects();
