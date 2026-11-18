/**
 * Study Spark — Native Web Audio 40Hz Binaural Beats & Brainwave Synth
 * 
 * 100% Client-Side Pure Web Audio API synthesis.
 * Zero external MP3 downloads, 0 latency, 0 bandwidth, zero buffering.
 * 
 * Calibrated Presets:
 * 1. 40Hz Gamma: Enhanced focus, high-frequency cognitive binding, and mathematical intensity.
 * 2. 10Hz Alpha: Calm alertness, reduced test anxiety, memory consolidation.
 * 3. 6Hz Theta: Creative intuition, deep visualization, post-study recovery.
 * 4. Acoustic Masking: Procedural Brown & Pink noise to eliminate environmental distraction.
 */

export type BinauralPresetId = "gamma_40" | "alpha_10" | "theta_6" | "brown_pure" | "rain_pink";

export interface BinauralPreset {
  id: BinauralPresetId;
  name: string;
  subtitle: string;
  carrierFreq: number; // Hz (e.g. 216)
  beatFreq: number; // Hz (e.g. 40 for Gamma)
  noiseType: "brown" | "pink" | "none";
  noiseLevel: number; // 0 to 1
  toneLevel: number; // 0 to 1
  badge: string;
  icon: string;
  recommendedFor: string;
}

export const BINAURAL_PRESETS: Record<BinauralPresetId, BinauralPreset> = {
  gamma_40: {
    id: "gamma_40",
    name: "40Hz Gamma Hyper-Focus",
    subtitle: "Peak cognitive processing & physics problem crunching",
    carrierFreq: 216,
    beatFreq: 40,
    noiseType: "brown",
    noiseLevel: 0.35,
    toneLevel: 0.25,
    badge: "HYPER-FOCUS",
    icon: "⚡",
    recommendedFor: "Solving tricky numericals, timed mocks & advanced math",
  },
  alpha_10: {
    id: "alpha_10",
    name: "10Hz Alpha Calm Flow",
    subtitle: "Relaxed alertness & deep conceptual reading",
    carrierFreq: 200,
    beatFreq: 10,
    noiseType: "pink",
    noiseLevel: 0.3,
    toneLevel: 0.22,
    badge: "DEEP FLOW",
    icon: "🌊",
    recommendedFor: "NCERT reading, formula memorization, test calmness",
  },
  theta_6: {
    id: "theta_6",
    name: "6Hz Theta Visualization",
    subtitle: "Memory consolidation & reflective review",
    carrierFreq: 180,
    beatFreq: 6,
    noiseType: "brown",
    noiseLevel: 0.4,
    toneLevel: 0.18,
    badge: "INSIGHT",
    icon: "🧘",
    recommendedFor: "Mistake notebook review & post-session debrief",
  },
  brown_pure: {
    id: "brown_pure",
    name: "Deep Brown Acoustic Mask",
    subtitle: "Low-frequency rumble masking room chatter & traffic",
    carrierFreq: 0,
    beatFreq: 0,
    noiseType: "brown",
    noiseLevel: 0.6,
    toneLevel: 0,
    badge: "ACOUSTIC SHIELD",
    icon: "🛡️",
    recommendedFor: "Noisy home environment or library distractions",
  },
  rain_pink: {
    id: "rain_pink",
    name: "Gentle Pink Noise Waterfall",
    subtitle: "Balanced 1/f soothing frequency spectrum",
    carrierFreq: 0,
    beatFreq: 0,
    noiseType: "pink",
    noiseLevel: 0.55,
    toneLevel: 0,
    badge: "CALM STREAM",
    icon: "🌧️",
    recommendedFor: "Sustained reading blocks & endurance study",
  },
};

class BinauralSynthEngine {
  private ctx: AudioContext | null = null;
  private leftOsc: OscillatorNode | null = null;
  private rightOsc: OscillatorNode | null = null;
  private toneGain: GainNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private currentPresetId: BinauralPresetId | null = null;
  private isRunning = false;
  private volume = 0.5; // Master volume 0 to 1

  private getContext(): AudioContext {
    if (!this.ctx || this.ctx.state === "closed") {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createBrownNoiseBuffer(ctx: AudioContext, seconds = 5): AudioBuffer {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 3.5; // Gain compensation
    }
    return buffer;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 5): AudioBuffer {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  public start(presetId: BinauralPresetId = "gamma_40", initialVolume = 0.5): void {
    if (typeof window === "undefined") return;
    this.stop();

    const preset = BINAURAL_PRESETS[presetId] || BINAURAL_PRESETS.gamma_40;
    this.currentPresetId = presetId;
    this.volume = initialVolume;

    const ctx = this.getContext();
    const now = ctx.currentTime;

    // Master Gain
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0, now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.6);
    this.masterGain.connect(ctx.destination);

    // 1. Stereo Binaural Beats (Left: carrierFreq, Right: carrierFreq + beatFreq)
    if (preset.carrierFreq > 0 && preset.beatFreq > 0) {
      this.toneGain = ctx.createGain();
      this.toneGain.gain.setValueAtTime(preset.toneLevel, now);

      this.leftOsc = ctx.createOscillator();
      this.leftOsc.type = "sine";
      this.leftOsc.frequency.setValueAtTime(preset.carrierFreq, now);

      this.rightOsc = ctx.createOscillator();
      this.rightOsc.type = "sine";
      this.rightOsc.frequency.setValueAtTime(preset.carrierFreq + preset.beatFreq, now);

      const merger = ctx.createChannelMerger(2);
      this.leftOsc.connect(merger, 0, 0); // left ear
      this.rightOsc.connect(merger, 0, 1); // right ear

      merger.connect(this.toneGain);
      this.toneGain.connect(this.masterGain);

      this.leftOsc.start(now);
      this.rightOsc.start(now);
    }

    // 2. Acoustic Noise Masking
    if (preset.noiseType !== "none") {
      this.noiseGain = ctx.createGain();
      this.noiseGain.gain.setValueAtTime(preset.noiseLevel, now);

      const noiseBuffer =
        preset.noiseType === "brown"
          ? this.createBrownNoiseBuffer(ctx)
          : this.createPinkNoiseBuffer(ctx);

      this.noiseSource = ctx.createBufferSource();
      this.noiseSource.buffer = noiseBuffer;
      this.noiseSource.loop = true;

      // Gentle lowpass filter to ensure noise is warm and non-fatiguing
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(preset.noiseType === "brown" ? 600 : 1800, now);

      this.noiseSource.connect(filter);
      filter.connect(this.noiseGain);
      this.noiseGain.connect(this.masterGain);

      this.noiseSource.start(now);
    }

    this.isRunning = true;
    this.notifyChange();
  }

  public stop(): void {
    if (!this.isRunning || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.linearRampToValueAtTime(0.001, now + 0.3);
      }
      setTimeout(() => {
        try {
          this.leftOsc?.stop();
          this.rightOsc?.stop();
          this.noiseSource?.stop();
          this.leftOsc?.disconnect();
          this.rightOsc?.disconnect();
          this.noiseSource?.disconnect();
        } catch {}
        this.leftOsc = null;
        this.rightOsc = null;
        this.noiseSource = null;
        this.toneGain = null;
        this.noiseGain = null;
        this.masterGain = null;
        this.isRunning = false;
        this.currentPresetId = null;
        this.notifyChange();
      }, 350);
    } catch {
      this.isRunning = false;
      this.currentPresetId = null;
      this.notifyChange();
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public getActivePreset(): BinauralPreset | null {
    if (!this.isRunning || !this.currentPresetId) return null;
    return BINAURAL_PRESETS[this.currentPresetId] || null;
  }

  public getIsRunning(): boolean {
    return this.isRunning;
  }

  private notifyChange(): void {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("study-spark-binaural-state-change", {
          detail: {
            isRunning: this.isRunning,
            preset: this.getActivePreset(),
            volume: this.volume,
          },
        })
      );
    }
  }
}

export const binauralEngine = new BinauralSynthEngine();
