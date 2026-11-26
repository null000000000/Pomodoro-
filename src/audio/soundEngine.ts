import {
  AmbientLayerId,
  AmbientMix,
  BinauralMode,
  InstrumentId,
  ScaleId,
} from '../types/game';

/**
 * Musical scales in Hz spanning two lush, warm octaves.
 * Every note harmonizes cleanly with every other note — zero dissonance.
 */
const SCALE_FREQUENCIES: Record<ScaleId, number[]> = {
  pentatonic: [
    261.63, 293.66, 329.63, 392.0, 440.0,
    523.25, 587.33, 659.25, 783.99, 880.0, 1046.5,
  ],
  lydian: [
    261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88,
    523.25, 587.33, 659.25, 783.99, 880.0,
  ],
  hirajoshi: [
    220.0, 246.94, 261.63, 329.63, 349.23,
    440.0, 493.88, 523.25, 659.25, 698.46, 880.0,
  ],
  warmdream: [
    220.0, 261.63, 293.66, 329.63, 349.23, 392.0,
    440.0, 523.25, 587.33, 659.25, 783.99,
  ],
};

const DRONE_ROOTS: Record<ScaleId, [number, number, number]> = {
  pentatonic: [130.81, 196.0, 293.66],
  lydian: [174.61, 261.63, 329.63],
  hirajoshi: [110.0, 164.81, 246.94],
  warmdream: [174.61, 220.0, 261.63],
};

const BINAURAL_BEAT_HZ: Record<BinauralMode, number> = {
  off: 0,
  alpha: 10,
  theta: 6,
  delta: 3,
};

class NaseemAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private warmthFilter: BiquadFilterNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private delaySend: GainNode | null = null;

  private isInitialized = false;
  private isMuted = false;
  private masterVolume = 0.78;
  private reverbDepth = 0.48;
  private currentScale: ScaleId = 'pentatonic';
  private currentInstrument: InstrumentId = 'kalimba';
  private currentBinaural: BinauralMode = 'off';

  private layerGains: Partial<Record<AmbientLayerId, GainNode>> = {};
  private currentMix: AmbientMix = {
    rain: 0.16,
    waves: 0.34,
    wind: 0.24,
    birds: 0.22,
    drone: 0.26,
    fire: 0,
    flute: 0.14,
    crickets: 0,
  };

  private droneOscs: OscillatorNode[] = [];
  private binauralGain: GainNode | null = null;
  private binauralRightOsc: OscillatorNode | null = null;
  private sandGain: GainNode | null = null;
  private sandFilter: BiquadFilterNode | null = null;
  private schedulerId: number | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private brownNoiseBuffer: AudioBuffer | null = null;
  private lastWindRibbonTime = 0;

  public init(): void {
    if (this.isInitialized && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Master chain: Warmth LP filter -> Soft Compressor -> Master Gain -> Destination
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 24;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.02;
    compressor.release.value = 0.25;

    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 9200;
    warmth.Q.value = 0.5;

    const master = ctx.createGain();
    master.gain.value = this.isMuted ? 0.0001 : this.masterVolume;

    warmth.connect(compressor);
    compressor.connect(master);
    master.connect(ctx.destination);

    this.warmthFilter = warmth;
    this.masterGain = master;

    // Lush synthetic algorithmic garden reverb (2.9 seconds velvet tail)
    const reverb = ctx.createConvolver();
    reverb.buffer = this.createReverbImpulse(ctx, 2.9, 2.3);
    const reverbSend = ctx.createGain();
    reverbSend.gain.value = this.reverbDepth * 0.85;
    reverbSend.connect(reverb);
    reverb.connect(warmth);
    this.reverbNode = reverb;
    this.reverbSend = reverbSend;

    // Subtle Stereo Ping-Pong Delay for dreamy chimes & strings
    const dL = ctx.createDelay(1.0);
    const dR = ctx.createDelay(1.0);
    dL.delayTime.value = 0.34;
    dR.delayTime.value = 0.51;
    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.26;
    fbR.gain.value = 0.22;

    const dFilter = ctx.createBiquadFilter();
    dFilter.type = 'lowpass';
    dFilter.frequency.value = 2500;

    const panL = ctx.createStereoPanner();
    const panR = ctx.createStereoPanner();
    panL.pan.value = -0.45;
    panR.pan.value = 0.45;

    const delaySend = ctx.createGain();
    delaySend.gain.value = 0.22;

    delaySend.connect(dFilter);
    dFilter.connect(dL);
    dL.connect(fbL);
    fbL.connect(dR);
    dR.connect(fbR);
    fbR.connect(dL);

    dL.connect(panL);
    dR.connect(panR);
    panL.connect(warmth);
    panR.connect(warmth);
    this.delaySend = delaySend;

    // Reusable noise buffers
    this.pinkNoiseBuffer = this.createNoiseBuffer(ctx, 'pink', 5);
    this.brownNoiseBuffer = this.createNoiseBuffer(ctx, 'brown', 6);

    // Setup all 8 ambient layers, binaural calm wave, & tactile sand brush loop
    this.setupAmbientLayers(ctx);
    this.setupBinauralGenerator(ctx);
    this.setupSandBrush(ctx);
    this.startOrganicEventScheduler();

    this.isInitialized = true;
    this.setAmbientMix(this.currentMix);
    this.setBinauralMode(this.currentBinaural);
  }

  private createReverbImpulse(
    ctx: AudioContext,
    duration: number,
    decay: number
  ): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const attack = Math.min(1, i / (rate * 0.04));
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * attack;
      }
    }
    return impulse;
  }

  private createNoiseBuffer(
    ctx: AudioContext,
    type: 'pink' | 'brown',
    seconds: number
  ): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const out = buffer.getChannelData(ch);
      if (type === 'pink') {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          out[i] =
            (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
          b6 = white * 0.115926;
        }
      } else {
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          out[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = out[i];
          out[i] *= 2.6;
        }
      }
    }
    return buffer;
  }

  private setupAmbientLayers(ctx: AudioContext): void {
    if (
      !this.warmthFilter ||
      !this.reverbSend ||
      !this.pinkNoiseBuffer ||
      !this.brownNoiseBuffer
    ) {
      return;
    }

    // 1. SOFT RAIN
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.pinkNoiseBuffer;
    rainSrc.loop = true;
    const rainBand = ctx.createBiquadFilter();
    rainBand.type = 'bandpass';
    rainBand.frequency.value = 1350;
    rainBand.Q.value = 0.55;
    const rainHiCut = ctx.createBiquadFilter();
    rainHiCut.type = 'lowpass';
    rainHiCut.frequency.value = 3400;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainBand);
    rainBand.connect(rainHiCut);
    rainHiCut.connect(rainGain);
    rainGain.connect(this.warmthFilter);
    rainSrc.start();
    this.layerGains.rain = rainGain;

    // 2. GENTLE WAVES
    const waveSrc = ctx.createBufferSource();
    waveSrc.buffer = this.brownNoiseBuffer;
    waveSrc.loop = true;
    const waveFilter = ctx.createBiquadFilter();
    waveFilter.type = 'lowpass';
    waveFilter.frequency.value = 420;
    waveFilter.Q.value = 0.8;

    const waveLfo = ctx.createOscillator();
    waveLfo.type = 'sine';
    waveLfo.frequency.value = 0.095;
    const waveLfoFilterGain = ctx.createGain();
    waveLfoFilterGain.gain.value = 260;
    waveLfo.connect(waveLfoFilterGain);
    waveLfoFilterGain.connect(waveFilter.frequency);

    const waveAmpMod = ctx.createGain();
    waveAmpMod.gain.value = 0.65;
    const waveLfoAmpGain = ctx.createGain();
    waveLfoAmpGain.gain.value = 0.35;
    waveLfo.connect(waveLfoAmpGain);
    waveLfoAmpGain.connect(waveAmpMod.gain);

    const waveGain = ctx.createGain();
    waveGain.gain.value = 0;
    waveSrc.connect(waveFilter);
    waveFilter.connect(waveAmpMod);
    waveAmpMod.connect(waveGain);
    waveGain.connect(this.warmthFilter);
    waveSrc.start();
    waveLfo.start();
    this.layerGains.waves = waveGain;

    // 3. BREEZE & WIND
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.pinkNoiseBuffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 540;
    windFilter.Q.value = 2.4;

    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.065;
    const windLfoDepth = ctx.createGain();
    windLfoDepth.gain.value = 220;
    windLfo.connect(windLfoDepth);
    windLfoDepth.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.reverbSend);
    windGain.connect(this.warmthFilter);
    windSrc.start();
    windLfo.start();
    this.layerGains.wind = windGain;

    // 4. BIRDS BUS
    const birdsGain = ctx.createGain();
    birdsGain.gain.value = 0;
    birdsGain.connect(this.reverbSend);
    birdsGain.connect(this.warmthFilter);
    this.layerGains.birds = birdsGain;

    // 5. WARM ZEN DRONE PAD
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 620;
    droneFilter.Q.value = 0.7;

    const droneLfo = ctx.createOscillator();
    droneLfo.frequency.value = 0.08;
    const droneLfoGain = ctx.createGain();
    droneLfoGain.gain.value = 180;
    droneLfo.connect(droneLfoGain);
    droneLfoGain.connect(droneFilter.frequency);
    droneLfo.start();

    const droneGain = ctx.createGain();
    droneGain.gain.value = 0;
    droneFilter.connect(droneGain);
    droneGain.connect(this.reverbSend);
    droneGain.connect(this.warmthFilter);

    const roots = DRONE_ROOTS[this.currentScale];
    this.droneOscs = roots.map((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = idx === 1 ? 4 : idx === 2 ? -4 : 0;
      const voiceGain = ctx.createGain();
      voiceGain.gain.value = idx === 0 ? 0.14 : idx === 1 ? 0.075 : 0.05;
      osc.connect(voiceGain);
      voiceGain.connect(droneFilter);
      osc.start();
      return osc;
    });
    this.layerGains.drone = droneGain;

    // 6. COZY FIREPLACE BED
    const fireSrc = ctx.createBufferSource();
    fireSrc.buffer = this.brownNoiseBuffer;
    fireSrc.loop = true;
    const fireLow = ctx.createBiquadFilter();
    fireLow.type = 'lowpass';
    fireLow.frequency.value = 190;
    const fireGain = ctx.createGain();
    fireGain.gain.value = 0;
    fireSrc.connect(fireLow);
    fireLow.connect(fireGain);
    fireGain.connect(this.warmthFilter);
    fireSrc.start();
    this.layerGains.fire = fireGain;

    // 7. BAMBOO FLUTE / NEY BUS (scheduled poetic wooden phrases)
    const fluteGain = ctx.createGain();
    fluteGain.gain.value = 0;
    fluteGain.connect(this.reverbSend);
    fluteGain.connect(this.warmthFilter);
    this.layerGains.flute = fluteGain;

    // 8. NIGHT MEADOW CRICKETS (gentle pulsing high-band summer shimmer)
    const cricketGain = ctx.createGain();
    cricketGain.gain.value = 0;
    cricketGain.connect(this.reverbSend);
    cricketGain.connect(this.warmthFilter);
    this.layerGains.crickets = cricketGain;
  }

  private setupBinauralGenerator(ctx: AudioContext): void {
    if (!this.masterGain) return;
    const carrier = 174; // Warm soothing Solfeggio carrier Hz

    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();
    oscL.type = 'sine';
    oscR.type = 'sine';
    oscL.frequency.value = carrier;
    oscR.frequency.value = carrier + 10;

    const panL = ctx.createStereoPanner();
    const panR = ctx.createStereoPanner();
    panL.pan.value = -0.9;
    panR.pan.value = 0.9;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    oscL.connect(panL);
    oscR.connect(panR);
    panL.connect(gain);
    panR.connect(gain);
    gain.connect(this.masterGain);

    oscL.start();
    oscR.start();

    this.binauralGain = gain;
    this.binauralRightOsc = oscR;
  }

  private setupSandBrush(ctx: AudioContext): void {
    if (!this.warmthFilter || !this.pinkNoiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.warmthFilter);
    src.start();

    this.sandFilter = filter;
    this.sandGain = gain;
  }

  private startOrganicEventScheduler(): void {
    if (this.schedulerId !== null) window.clearInterval(this.schedulerId);

    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.isMuted) return;

      if (this.currentMix.rain > 0.08 && Math.random() < this.currentMix.rain * 0.7) {
        this.triggerAmbientRainDrop(this.currentMix.rain);
      }

      if (this.currentMix.fire > 0.08 && Math.random() < this.currentMix.fire * 0.85) {
        this.triggerFireCrackle(this.currentMix.fire);
      }

      if (this.currentMix.birds > 0.08 && Math.random() < this.currentMix.birds * 0.22) {
        this.triggerSongbirdChirp(this.currentMix.birds);
      }

      if (this.currentMix.wind > 0.14 && Math.random() < this.currentMix.wind * 0.14) {
        this.triggerDistantChime(this.currentMix.wind);
      }

      if (this.currentMix.flute > 0.1 && Math.random() < this.currentMix.flute * 0.09) {
        this.triggerAmbientFluteNote(this.currentMix.flute);
      }

      if (this.currentMix.crickets > 0.08 && Math.random() < this.currentMix.crickets * 0.48) {
        this.triggerCricketPulse(this.currentMix.crickets);
      }
    }, 420);
  }

  private triggerAmbientRainDrop(intensity: number): void {
    if (!this.ctx || !this.reverbSend) return;
    const now = this.ctx.currentTime + Math.random() * 0.25;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;

    const startFreq = 900 + Math.random() * 1400;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 1.65, now + 0.055);

    const vol = (0.014 + Math.random() * 0.022) * intensity;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc.connect(gain);
    gain.connect(pan);
    pan.connect(this.reverbSend);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  private triggerFireCrackle(intensity: number): void {
    if (!this.ctx || !this.warmthFilter) return;
    const now = this.ctx.currentTime + Math.random() * 0.3;
    const len = Math.floor(this.ctx.sampleRate * (0.012 + Math.random() * 0.02));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800 + Math.random() * 2800;
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.value = (0.04 + Math.random() * 0.08) * intensity;

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = Math.random() * 0.8 - 0.4;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(pan);
    pan.connect(this.warmthFilter);
    src.start(now);
  }

  private triggerSongbirdChirp(intensity: number): void {
    if (!this.ctx || !this.layerGains.birds) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + Math.random() * 0.15;
    const notes = 2 + Math.floor(Math.random() * 3);
    const baseFreq = 2100 + Math.random() * 1100;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.5 - 0.75;
    pan.connect(this.layerGains.birds);

    for (let i = 0; i < notes; i++) {
      const t = now + i * (0.11 + Math.random() * 0.07);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';

      const f1 = baseFreq * (0.92 + Math.random() * 0.28);
      const f2 = f1 * (Math.random() > 0.4 ? 1.24 : 0.82);
      osc.frequency.setValueAtTime(f1, t);
      osc.frequency.exponentialRampToValueAtTime(f2, t + 0.085);

      const peak = (0.032 + Math.random() * 0.025) * intensity;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

      osc.connect(gain);
      gain.connect(pan);
      osc.start(t);
      osc.stop(t + 0.11);
    }
  }

  private triggerDistantChime(intensity: number): void {
    if (!this.ctx || !this.reverbSend) return;
    const notes = SCALE_FREQUENCIES[this.currentScale];
    const freq = notes[5 + Math.floor(Math.random() * (notes.length - 5))] * 2;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.4 - 0.7;

    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.026 * intensity, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    osc.connect(gain);
    gain.connect(pan);
    pan.connect(this.reverbSend);
    osc.start(now);
    osc.stop(now + 1.9);
  }

  private triggerAmbientFluteNote(intensity: number): void {
    if (!this.ctx || !this.layerGains.flute) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = SCALE_FREQUENCIES[this.currentScale];
    const freq = notes[2 + Math.floor(Math.random() * 5)];

    const osc = ctx.createOscillator();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const pan = ctx.createStereoPanner();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.985, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.35);

    vib.frequency.value = 4.6;
    vibGain.gain.value = 2.6;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    filt.type = 'lowpass';
    filt.frequency.value = freq * 2.2;

    pan.pan.value = Math.random() * 1.1 - 0.55;

    const peak = 0.048 * intensity;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(pan);
    pan.connect(this.layerGains.flute);

    osc.start(now);
    vib.start(now);
    osc.stop(now + 2.5);
    vib.stop(now + 2.5);
  }

  private triggerCricketPulse(intensity: number): void {
    if (!this.ctx || !this.layerGains.crickets) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + Math.random() * 0.15;
    const pulses = 3 + Math.floor(Math.random() * 2);
    const freq = 3950 + Math.random() * 420;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.4 - 0.7;
    pan.connect(this.layerGains.crickets);

    for (let i = 0; i < pulses; i++) {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.011 * intensity, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);
      osc.connect(gain);
      gain.connect(pan);
      osc.start(t);
      osc.stop(t + 0.048);
    }
  }

  // =========================================================================
  // PUBLIC CONTROLS
  // =========================================================================

  public setMasterVolume(vol: number): void {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(
        this.masterVolume,
        this.ctx.currentTime,
        0.06
      );
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0.0001 : this.masterVolume,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public setReverbDepth(depth: number): void {
    this.reverbDepth = Math.max(0, Math.min(1, depth));
    if (this.ctx && this.reverbSend) {
      this.reverbSend.gain.setTargetAtTime(
        this.reverbDepth * 0.9,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public setScale(scale: ScaleId): void {
    this.currentScale = scale;
    if (this.ctx && this.droneOscs.length === 3) {
      const roots = DRONE_ROOTS[scale];
      const now = this.ctx.currentTime;
      this.droneOscs.forEach((osc, i) => {
        osc.frequency.setTargetAtTime(roots[i], now, 0.8);
      });
    }
  }

  public setInstrument(inst: InstrumentId): void {
    this.currentInstrument = inst;
  }

  public setBinauralMode(mode: BinauralMode): void {
    this.currentBinaural = mode;
    if (!this.ctx || !this.binauralGain || !this.binauralRightOsc) return;
    const now = this.ctx.currentTime;
    if (mode === 'off') {
      this.binauralGain.gain.setTargetAtTime(0.0001, now, 0.25);
    } else {
      this.binauralRightOsc.frequency.setTargetAtTime(
        174 + BINAURAL_BEAT_HZ[mode],
        now,
        0.2
      );
      this.binauralGain.gain.setTargetAtTime(0.055, now, 0.45);
    }
  }

  public setAmbientMix(mix: AmbientMix): void {
    this.currentMix = { ...mix };
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const gainScale: Record<AmbientLayerId, number> = {
      rain: 0.42,
      waves: 0.32,
      wind: 0.28,
      birds: 0.85,
      drone: 0.42,
      fire: 0.36,
      flute: 0.85,
      crickets: 0.75,
    };

    (Object.keys(mix) as AmbientLayerId[]).forEach((layer) => {
      const node = this.layerGains[layer];
      if (node) {
        const target = Math.max(0.0001, (mix[layer] ?? 0) * gainScale[layer]);
        node.gain.setTargetAtTime(target, now, 0.22);
      }
    });
  }

  /**
   * Gentle 4.5-second sleep timer fade-out preceded by a serene singing bowl
   */
  public fadeOutForTimer(): void {
    if (!this.ctx || !this.masterGain) return;
    this.playSingingBowl(0.95);
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.5);
  }

  private getScaleNote(index?: number): number {
    const notes = SCALE_FREQUENCIES[this.currentScale];
    if (typeof index === 'number') {
      const wrapped = ((index % notes.length) + notes.length) % notes.length;
      return notes[wrapped];
    }
    return notes[Math.floor(Math.random() * notes.length)];
  }

  /**
   * Plays a single musical voice shaped by the active InstrumentId
   */
  private playInstrumentVoice(
    freq: number,
    panNormalized: number,
    amp = 0.16,
    overrideInst?: InstrumentId
  ): void {
    if (
      !this.ctx ||
      !this.warmthFilter ||
      !this.reverbSend ||
      !this.delaySend ||
      this.isMuted
    ) {
      return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const inst = overrideInst ?? this.currentInstrument;

    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.78, Math.min(0.78, panNormalized));
    pan.connect(this.warmthFilter);
    pan.connect(this.reverbSend);
    pan.connect(this.delaySend);

    if (inst === 'kalimba') {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      o1.type = 'sine';
      o1.frequency.value = freq;
      o2.type = 'triangle';
      o2.frequency.value = freq * 2;
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(amp, now + 0.01);
      g1.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(amp * 0.24, now + 0.008);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      o1.connect(g1);
      o2.connect(g2);
      g1.connect(pan);
      g2.connect(pan);
      o1.start(now);
      o2.start(now);
      o1.stop(now + 1.5);
      o2.stop(now + 0.4);
    } else if (inst === 'harp') {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'triangle';
      o1.frequency.value = freq;
      o2.type = 'sine';
      o2.frequency.value = freq * 2;
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(freq * 4.5, now);
      filt.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 1.8);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp * 0.9, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
      const g2 = ctx.createGain();
      g2.gain.value = 0.22;
      o1.connect(filt);
      o2.connect(g2);
      g2.connect(filt);
      filt.connect(g);
      g.connect(pan);
      o1.start(now);
      o2.start(now);
      o1.stop(now + 2.3);
      o2.stop(now + 2.3);
    } else if (inst === 'marimba') {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      o1.type = 'sine';
      o1.frequency.value = freq;
      o2.type = 'sine';
      o2.frequency.value = freq * 3.98; // Wooden bar 4th harmonic
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(amp * 1.1, now + 0.006);
      g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(amp * 0.3, now + 0.004);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      o1.connect(g1);
      o2.connect(g2);
      g1.connect(pan);
      g2.connect(pan);
      o1.start(now);
      o2.start(now);
      o1.stop(now + 0.7);
      o2.stop(now + 0.12);
    } else if (inst === 'crystal') {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      o1.type = 'sine';
      o1.frequency.value = freq * 1.5;
      o2.type = 'sine';
      o2.frequency.value = freq * 3.01;
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(amp * 0.75, now + 0.015);
      g1.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(amp * 0.18, now + 0.02);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
      o1.connect(g1);
      o2.connect(g2);
      g1.connect(pan);
      g2.connect(pan);
      o1.start(now);
      o2.start(now);
      o1.stop(now + 2.6);
      o2.stop(now + 1.5);
    } else {
      // Soft Felt Piano
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'triangle';
      o1.frequency.value = freq;
      o2.type = 'sine';
      o2.frequency.value = freq * 0.5; // Warm subtle sub octave
      const subG = ctx.createGain();
      subG.gain.value = 0.35;
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(freq * 2.4, now);
      filt.frequency.exponentialRampToValueAtTime(freq * 1.05, now + 2.2);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp * 0.95, now + 0.022);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
      o1.connect(filt);
      o2.connect(subG);
      subG.connect(filt);
      filt.connect(g);
      g.connect(pan);
      o1.start(now);
      o2.start(now);
      o1.stop(now + 2.7);
      o2.stop(now + 2.7);
    }
  }

  // =========================================================================
  // INTERACTIVE JOYFUL & RELAXING SOUND EFFECTS
  // =========================================================================

  public playWaterPluck(panNormalized = 0, noteIndex?: number, gentle = false): void {
    this.init();
    if (!this.ctx || !this.warmthFilter || !this.reverbSend || this.isMuted) return;

    const freq = this.getScaleNote(noteIndex);
    this.playInstrumentVoice(freq, panNormalized, gentle ? 0.095 : 0.17);

    // Subtle organic liquid water-drop sweep
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dropOsc = ctx.createOscillator();
    const dropGain = ctx.createGain();
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.75, Math.min(0.75, panNormalized));

    dropOsc.type = 'sine';
    dropOsc.frequency.setValueAtTime(freq * 0.85, now);
    dropOsc.frequency.exponentialRampToValueAtTime(freq * 1.65, now + 0.065);

    dropGain.gain.setValueAtTime(0.0001, now);
    dropGain.gain.linearRampToValueAtTime(gentle ? 0.03 : 0.065, now + 0.009);
    dropGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    dropOsc.connect(dropGain);
    dropGain.connect(pan);
    pan.connect(this.reverbSend);
    dropOsc.start(now);
    dropOsc.stop(now + 0.1);
  }

  /**
   * Lush harp/instrument pluck for Sky Harp strings
   */
  public playStringPluck(stringIndex: number, panNormalized = 0): void {
    this.init();
    if (!this.ctx || this.isMuted) return;
    const freq = this.getScaleNote(stringIndex);
    const voice = this.currentInstrument === 'marimba' ? 'harp' : this.currentInstrument;
    this.playInstrumentVoice(freq, panNormalized, 0.18, voice);
  }

  /**
   * Ethereal breeze shimmer when sculpting Wind Petals
   */
  public playWindRibbon(panNormalized = 0, speedNorm = 0.5): void {
    this.init();
    if (!this.ctx || this.isMuted) return;
    const now = performance.now();
    if (now - this.lastWindRibbonTime < 145) return;
    this.lastWindRibbonTime = now;

    const idx = Math.floor(3 + Math.min(7, speedNorm * 7));
    const freq = this.getScaleNote(idx);
    this.playInstrumentVoice(freq, panNormalized, 0.055 + speedNorm * 0.06);
  }

  public playBloomChord(panNormalized = 0): void {
    this.init();
    if (!this.ctx || this.isMuted) return;

    const notes = SCALE_FREQUENCIES[this.currentScale];
    const startIdx = Math.floor(Math.random() * 4);
    const chordIndices = [startIdx, startIdx + 2, startIdx + 4, startIdx + 6];

    chordIndices.forEach((idx, step) => {
      window.setTimeout(() => {
        const freq = notes[Math.min(idx, notes.length - 1)];
        this.playInstrumentVoice(
          freq,
          panNormalized + (step - 1.5) * 0.18,
          0.11
        );
      }, step * 75);
    });
  }

  public playBubblePop(panNormalized = 0, sizeNormalized = 0.5, chainCount = 0): void {
    this.init();
    if (!this.ctx || !this.warmthFilter || !this.reverbSend || this.isMuted) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.8, Math.min(0.8, panNormalized));
    pan.connect(this.warmthFilter);
    pan.connect(this.reverbSend);

    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    const basePop = 340 + (1 - sizeNormalized) * 480;
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(basePop, now);
    popOsc.frequency.exponentialRampToValueAtTime(basePop * 2.45, now + 0.048);

    popGain.gain.setValueAtTime(0.0001, now);
    popGain.gain.linearRampToValueAtTime(0.16, now + 0.005);
    popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.058);

    popOsc.connect(popGain);
    popGain.connect(pan);
    popOsc.start(now);
    popOsc.stop(now + 0.065);

    const noteFreq = this.getScaleNote(chainCount % 11);
    this.playInstrumentVoice(noteFreq * 1.25, panNormalized, 0.1);
  }

  public playGoldenBurst(panNormalized = 0): void {
    this.init();
    if (!this.ctx || this.isMuted) return;
    const notes = SCALE_FREQUENCIES[this.currentScale];
    const sparkleNotes = [
      notes[2],
      notes[4],
      notes[6],
      notes[8],
      notes[notes.length - 1],
      notes[notes.length - 1] * 1.5,
    ];

    sparkleNotes.forEach((freq, i) => {
      window.setTimeout(() => {
        this.playInstrumentVoice(
          freq,
          panNormalized + Math.sin(i) * 0.45,
          0.1,
          'crystal'
        );
      }, i * 55);
    });
  }

  public playSingingBowl(pitchFactor = 1): void {
    this.init();
    if (!this.ctx || !this.reverbSend || !this.warmthFilter || this.isMuted) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const fundamental = 220 * pitchFactor;
    const partials = [
      { f: fundamental, a: 0.14, d: 5.5 },
      { f: fundamental * 1.006, a: 0.11, d: 5.2 },
      { f: fundamental * 2.756, a: 0.045, d: 3.4 },
      { f: fundamental * 5.404, a: 0.018, d: 1.9 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = p.f;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.a, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.d);

      osc.connect(gain);
      gain.connect(this.warmthFilter!);
      gain.connect(this.reverbSend!);
      osc.start(now);
      osc.stop(now + p.d + 0.1);
    });
  }

  public playWindChimeGust(): void {
    this.init();
    if (!this.ctx || !this.reverbSend || !this.delaySend || this.isMuted) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = SCALE_FREQUENCIES[this.currentScale];
    const count = 6;

    for (let i = 0; i < count; i++) {
      const t = now + i * (0.065 + Math.random() * 0.055);
      const base = notes[4 + Math.floor(Math.random() * (notes.length - 4))] * 2;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const pan = ctx.createStereoPanner();
      pan.pan.value = (i / (count - 1)) * 1.3 - 0.65;

      osc.type = 'sine';
      osc.frequency.value = base;
      overtone.type = 'sine';
      overtone.frequency.value = base * 2.41;

      const overGain = ctx.createGain();
      overGain.gain.value = 0.2;

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(pan);
      pan.connect(this.reverbSend!);
      pan.connect(this.delaySend!);

      osc.start(t);
      overtone.start(t);
      osc.stop(t + 2.3);
      overtone.stop(t + 2.3);
    }
  }

  public playStoneTap(panNormalized = 0, sizeNormalized = 0.5): void {
    this.init();
    if (!this.ctx || !this.warmthFilter || !this.reverbSend || this.isMuted) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.75, Math.min(0.75, panNormalized));
    pan.connect(this.warmthFilter);
    pan.connect(this.reverbSend);

    const baseFreq = 260 + (1 - sizeNormalized) * 240;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.15, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.04);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = baseFreq * 1.3;
    filt.Q.value = 2.2;

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(pan);
    osc.start(now);
    osc.stop(now + 0.18);

    const tone = ctx.createOscillator();
    const tGain = ctx.createGain();
    tone.type = 'sine';
    tone.frequency.value = this.getScaleNote(Math.floor((1 - sizeNormalized) * 6));
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(0.045, now + 0.008);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    tone.connect(tGain);
    tGain.connect(pan);
    tone.start(now);
    tone.stop(now + 0.5);
  }

  public updateSandBrush(speedNormalized: number, active: boolean): void {
    if (!this.ctx || !this.sandGain || !this.sandFilter || this.isMuted) return;
    const now = this.ctx.currentTime;
    if (!active || speedNormalized < 0.01) {
      this.sandGain.gain.setTargetAtTime(0.0001, now, 0.05);
      return;
    }
    const clamped = Math.min(1, speedNormalized);
    this.sandGain.gain.setTargetAtTime(0.025 + clamped * 0.19, now, 0.04);
    this.sandFilter.frequency.setTargetAtTime(750 + clamped * 1600, now, 0.05);
  }

  public playSandWash(): void {
    this.init();
    if (!this.ctx || !this.warmthFilter || !this.reverbSend || !this.pinkNoiseBuffer || this.isMuted) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(1450, now + 0.65);
    filter.frequency.exponentialRampToValueAtTime(260, now + 1.9);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.warmthFilter);
    gain.connect(this.reverbSend);
    src.start(now);
    src.stop(now + 2.1);
  }

  public playBreathCue(phase: 'inhale' | 'hold' | 'exhale'): void {
    this.init();
    if (!this.ctx || !this.reverbSend || !this.warmthFilter || this.isMuted) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = SCALE_FREQUENCIES[this.currentScale];

    if (phase === 'inhale') {
      [notes[0], notes[2]].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * 0.98, now);
        osc.frequency.linearRampToValueAtTime(freq, now + 1.2);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(i === 0 ? 0.08 : 0.055, now + 1.5);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);
        osc.connect(gain);
        gain.connect(this.reverbSend!);
        gain.connect(this.warmthFilter!);
        osc.start(now);
        osc.stop(now + 3.7);
      });
    } else if (phase === 'hold') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = notes[6];
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
      osc.connect(gain);
      gain.connect(this.reverbSend);
      osc.start(now);
      osc.stop(now + 1.9);
    } else {
      this.playSingingBowl(1.12);
      this.playBloomChord(0);
    }
  }

  public playBirdJoyChirp(): void {
    this.init();
    if (!this.ctx || !this.reverbSend || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [2350, 2820, 2540, 3180];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.18, t + 0.08);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
      osc.connect(gain);
      gain.connect(this.reverbSend!);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  /**
   * Soft cozy distant rolling thunder
   */
  public playDistantThunder(): void {
    this.init();
    if (!this.ctx || !this.warmthFilter || !this.reverbSend || !this.brownNoiseBuffer || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.brownNoiseBuffer;

    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(140, now);
    filt.frequency.linearRampToValueAtTime(220, now + 0.8);
    filt.frequency.exponentialRampToValueAtTime(65, now + 4.0);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.26, now + 0.5);
    gain.gain.linearRampToValueAtTime(0.18, now + 1.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);

    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.warmthFilter);
    gain.connect(this.reverbSend);
    src.start(now);
    src.stop(now + 4.3);
  }

  /**
   * Sparkling woodland stream droplet cascade
   */
  public playBrookSplash(): void {
    this.init();
    if (!this.ctx || !this.reverbSend || this.isMuted) return;
    for (let i = 0; i < 8; i++) {
      window.setTimeout(() => {
        this.triggerAmbientRainDrop(1.5);
      }, i * 65);
    }
  }

  /**
   * Poetic 3-note bamboo flute / Ney phrase on demand
   */
  public playNeyPhrase(): void {
    this.init();
    if (!this.ctx || !this.reverbSend || !this.warmthFilter || this.isMuted) return;
    const ctx = this.ctx;
    const notes = SCALE_FREQUENCIES[this.currentScale];
    const phrase = [notes[4], notes[5], notes[3]];

    phrase.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.65;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 0.985, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.18);
      filt.type = 'lowpass';
      filt.frequency.value = freq * 2.1;

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);

      osc.connect(filt);
      filt.connect(gain);
      gain.connect(this.reverbSend!);
      gain.connect(this.warmthFilter!);
      osc.start(t);
      osc.stop(t + 1.3);
    });
  }
}

export const soundEngine = new NaseemAudioEngine();
