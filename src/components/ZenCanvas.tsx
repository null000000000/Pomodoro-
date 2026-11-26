import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { BREATH_PATTERNS } from '../data/realms';
import {
  BreathPatternId,
  BreathPhase,
  PlayMode,
  PomodoroPhase,
  RealmConfig,
  ReleasedThought,
  SandTool,
  WeatherEffect,
} from '../types/game';

export interface AmbientPomodoroState {
  active: boolean;
  isRunning: boolean;
  phase: PomodoroPhase;
  secondsLeft: number;
  totalSeconds: number;
  taskTitle: string | null;
}

export interface ZenCanvasHandle {
  captureSnapshot: () => string | null;
  strumAllStrings: () => void;
  clearConstellations: () => void;
}

export type StatEventType =
  | 'lotus'
  | 'bubble'
  | 'sand'
  | 'lantern'
  | 'string'
  | 'petal';

interface ZenCanvasProps {
  mode: PlayMode;
  realm: RealmConfig;
  isPlaying: boolean;
  sandTool: SandTool;
  breathPattern: BreathPatternId;
  weather: WeatherEffect;
  autoPlay: boolean;
  smoothSandSignal: number;
  joyGustSignal: number;
  releasedThought: ReleasedThought | null;
  ambientPomodoro: AmbientPomodoroState;
  onJoyMoment: (points?: number, statType?: StatEventType) => void;
  onBreathPhaseChange?: (phase: BreathPhase, progress: number) => void;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: 'dot' | 'petal' | 'star';
}

interface DewOrb {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  golden: boolean;
  noteIndex: number;
}

interface LotusBloom {
  x: number;
  y: number;
  scale: number;
  targetScale: number;
  alpha: number;
  rotation: number;
  color: string;
  age: number;
  maxAge: number;
}

interface KoiFish {
  x: number;
  y: number;
  angle: number;
  targetAngle: number;
  speed: number;
  size: number;
  tailPhase: number;
  color: string;
  accent: string;
}

interface SoapBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  wobblePhase: number;
  wobbleSpeed: number;
  golden: boolean;
}

interface RiverStone {
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle: number;
  tone: number;
}

interface SkyLantern {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  swayPhase: number;
  alpha: number;
  label?: string;
}

interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

interface ChimeStrand {
  xRatio: number;
  length: number;
  angle: number;
  angularVel: number;
  cooldown: number;
}

interface HarpString {
  index: number;
  xRatio: number;
  amplitude: number;
  phase: number;
  pluckY: number;
  glow: number;
  cooldown: number;
}

interface ConstellationStar {
  xRatio: number;
  yRatio: number;
  size: number;
  phase: number;
  lit: boolean;
}

interface FlowPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  vAngle: number;
  colorIdx: number;
  alpha: number;
  trail: { x: number; y: number }[];
}

interface WeatherDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export const ZenCanvas = forwardRef<ZenCanvasHandle, ZenCanvasProps>(
  (
    {
      mode,
      realm,
      isPlaying,
      sandTool,
      breathPattern,
      weather,
      autoPlay,
      smoothSandSignal,
      joyGustSignal,
      releasedThought,
      ambientPomodoro,
      onJoyMoment,
      onBreathPhaseChange,
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const sandLayerRef = useRef<HTMLCanvasElement | null>(null);
    const bgImageRef = useRef<HTMLImageElement | null>(null);

    const propsRef = useRef({
      mode,
      realm,
      isPlaying,
      sandTool,
      breathPattern,
      weather,
      autoPlay,
      ambientPomodoro,
      onJoyMoment,
      onBreathPhaseChange,
    });
    propsRef.current = {
      mode,
      realm,
      isPlaying,
      sandTool,
      breathPattern,
      weather,
      autoPlay,
      ambientPomodoro,
      onJoyMoment,
      onBreathPhaseChange,
    };

    const worldRef = useRef({
      width: window.innerWidth,
      height: window.innerHeight,
      time: 0,
      pomoBlendAlpha: 0,
      pointerDown: false,
      pointerX: window.innerWidth / 2,
      pointerY: window.innerHeight / 2,
      lastPointerX: window.innerWidth / 2,
      lastPointerY: window.innerHeight / 2,
      dragDistance: 0,
      chainCount: 0,
      lastChainTime: 0,
      lastWaterTrailTime: 0,
      bubblePopStreak: 0,
      autoPlayTimer: 0,

      ripples: [] as Ripple[],
      particles: [] as Particle[],
      orbs: [] as DewOrb[],
      lotuses: [] as LotusBloom[],
      koi: [] as KoiFish[],
      bubbles: [] as SoapBubble[],
      stones: [] as RiverStone[],
      lanterns: [] as SkyLantern[],
      thoughtLanterns: [] as SkyLantern[],
      fireflies: [] as Firefly[],
      chimes: [
        { xRatio: 0.24, length: 78, angle: 0, angularVel: 0, cooldown: 0 },
        { xRatio: 0.37, length: 94, angle: 0, angularVel: 0, cooldown: 0 },
        { xRatio: 0.5, length: 108, angle: 0, angularVel: 0, cooldown: 0 },
        { xRatio: 0.63, length: 90, angle: 0, angularVel: 0, cooldown: 0 },
        { xRatio: 0.76, length: 74, angle: 0, angularVel: 0, cooldown: 0 },
      ] as ChimeStrand[],

      // Mode 5: Sky Harp & Constellations
      harpStrings: Array.from({ length: 9 }, (_, i) => ({
        index: i,
        xRatio: 0.14 + (i / 8) * 0.72,
        amplitude: 0,
        phase: 0,
        pluckY: 0.5,
        glow: 0,
        cooldown: 0,
      })) as HarpString[],
      stars: Array.from({ length: 18 }, (_, i) => ({
        xRatio: 0.08 + ((i * 37) % 84) / 100,
        yRatio: 0.16 + ((i * 23 + 11) % 64) / 100,
        size: 2.2 + (i % 3) * 1.1,
        phase: i * 0.7,
        lit: false,
      })) as ConstellationStar[],
      constellationLinks: [] as [number, number][],
      lastStarIdx: -1,

      // Mode 6: Wind Petals Flow Field
      flowPetals: [] as FlowPetal[],

      // Live Weather Particles
      weatherDrops: [] as WeatherDrop[],
      shootingStars: [] as ShootingStar[],

      // Sand smooth wave animation
      sandWaveActive: false,
      sandWaveX: 0,

      // Breath state
      breathHoldManual: false,
      breathLevel: 0.15,
      breathPhase: 'inhale' as BreathPhase,
      breathCycleTime: 0,
      lastReportedBreathPhase: '' as string,
    });

    // Expose Snapshot PNG, Harp Strum, and Clear Constellations to App
    useImperativeHandle(ref, () => ({
      captureSnapshot: () => {
        const c = canvasRef.current;
        if (!c) return null;
        return c.toDataURL('image/png');
      },
      strumAllStrings: () => {
        const w = worldRef.current;
        const cfg = propsRef.current.realm;
        w.harpStrings.forEach((s, idx) => {
          window.setTimeout(() => {
            s.amplitude = 26;
            s.phase = 0;
            s.glow = 1;
            s.pluckY = 0.5;
            const pan = s.xRatio * 2 - 1;
            soundEngine.playStringPluck(s.index, pan);
            const sx = s.xRatio * w.width;
            for (let p = 0; p < 6; p++) {
              w.particles.push({
                x: sx,
                y: w.height * (0.25 + Math.random() * 0.5),
                vx: (Math.random() - 0.5) * 1.8,
                vy: (Math.random() - 0.5) * 1.8,
                size: 3 + Math.random() * 2.5,
                alpha: 0.95,
                decay: 0.018,
                color: cfg.palette.accent,
                rotation: 0,
                vRot: 0.05,
                shape: 'star',
              });
            }
          }, idx * 85);
        });
        propsRef.current.onJoyMoment(3, 'string');
      },
      clearConstellations: () => {
        const w = worldRef.current;
        w.constellationLinks = [];
        w.lastStarIdx = -1;
        w.stars.forEach((st) => {
          st.lit = false;
        });
        soundEngine.playWindChimeGust();
      },
    }));

    // Load painterly realm background image
    useEffect(() => {
      const img = new Image();
      img.src = realm.imagePath;
      img.onload = () => {
        bgImageRef.current = img;
      };
    }, [realm.imagePath]);

    // Trigger Released Stress Thought Lantern floating across ANY mode
    useEffect(() => {
      if (!releasedThought) return;
      const w = worldRef.current;
      w.thoughtLanterns.push({
        x: w.width * 0.5 + (Math.random() - 0.5) * 80,
        y: w.height * 0.78,
        vx: (Math.random() - 0.5) * 0.18,
        vy: -0.68,
        size: 26,
        swayPhase: Math.random() * Math.PI * 2,
        alpha: 1,
        label: releasedThought.text,
      });
      soundEngine.playSingingBowl(1.06);
      soundEngine.playBloomChord(0);
    }, [releasedThought]);

    // Trigger Sand Smooth Wave
    useEffect(() => {
      if (smoothSandSignal === 0) return;
      const w = worldRef.current;
      w.sandWaveActive = true;
      w.sandWaveX = w.width + 120;
      soundEngine.playSandWash();
    }, [smoothSandSignal]);

    // Trigger Joy Gust across active mode
    useEffect(() => {
      if (joyGustSignal === 0) return;
      const w = worldRef.current;
      const currentRealm = propsRef.current.realm;
      const currentMode = propsRef.current.mode;

      soundEngine.playWindChimeGust();
      propsRef.current.onJoyMoment(3);

      w.chimes.forEach((c, idx) => {
        c.angularVel += (idx % 2 === 0 ? 1 : -1) * (0.045 + Math.random() * 0.03);
      });

      for (let i = 0; i < 24; i++) {
        w.particles.push({
          x: Math.random() * w.width,
          y: Math.random() * w.height * 0.7,
          vx: -1.4 - Math.random() * 1.8,
          vy: 0.4 + Math.random() * 1.1,
          size: 5 + Math.random() * 6,
          alpha: 0.9,
          decay: 0.0055,
          color:
            currentRealm.palette.petalColors[
              i % currentRealm.palette.petalColors.length
            ],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.05,
          shape: i % 3 === 0 ? 'star' : 'petal',
        });
      }

      if (currentMode === 'bubbles') {
        for (let i = 0; i < 10; i++) {
          w.bubbles.push({
            x: w.width * (0.15 + Math.random() * 0.7),
            y: w.height + 20 + Math.random() * 120,
            vx: (Math.random() - 0.5) * 0.6,
            vy: -(0.7 + Math.random() * 0.9),
            radius: 22 + Math.random() * 28,
            wobblePhase: Math.random() * Math.PI * 2,
            wobbleSpeed: 0.02 + Math.random() * 0.02,
            golden: i === 0,
          });
        }
      } else if (currentMode === 'breath') {
        for (let i = 0; i < 5; i++) {
          w.lanterns.push({
            x: w.width * (0.2 + i * 0.15) + (Math.random() - 0.5) * 40,
            y: w.height * 0.75 + Math.random() * 60,
            vx: (Math.random() - 0.5) * 0.25,
            vy: -(0.55 + Math.random() * 0.45),
            size: 16 + Math.random() * 10,
            swayPhase: Math.random() * Math.PI * 2,
            alpha: 0.95,
          });
        }
        propsRef.current.onJoyMoment(2, 'lantern');
      } else if (currentMode === 'harp') {
        w.harpStrings.forEach((s, i) => {
          s.amplitude = 22;
          s.glow = 1;
          s.pluckY = 0.4 + (i % 3) * 0.1;
        });
      } else if (currentMode === 'petals') {
        const cx = w.width * 0.5;
        const cy = w.height * 0.5;
        w.flowPetals.forEach((fp) => {
          const ang = Math.atan2(fp.y - cy, fp.x - cx) + 1.1;
          fp.vx += Math.cos(ang) * 4.5;
          fp.vy += Math.sin(ang) * 4.5;
        });
      } else if (currentMode === 'pond') {
        for (let i = 0; i < 3; i++) {
          const bx = w.width * (0.25 + i * 0.25);
          const by = w.height * (0.35 + Math.random() * 0.35);
          w.ripples.push({
            x: bx,
            y: by,
            radius: 8,
            maxRadius: 140,
            alpha: 0.75,
            color: currentRealm.palette.accent,
            lineWidth: 2,
          });
          w.lotuses.push({
            x: bx,
            y: by,
            scale: 0.1,
            targetScale: 0.95 + Math.random() * 0.35,
            alpha: 1,
            rotation: Math.random() * Math.PI * 2,
            color:
              currentRealm.palette.petalColors[
                i % currentRealm.palette.petalColors.length
              ],
            age: 0,
            maxAge: 420,
          });
        }
      }
    }, [joyGustSignal]);

    useEffect(() => {
      if (mode !== 'sand') {
        soundEngine.updateSandBrush(0, false);
      }
    }, [mode]);

    useEffect(() => {
      const sandCanvas = sandLayerRef.current;
      if (!sandCanvas) return;
      paintSandBase(sandCanvas, realm);
    }, [realm]);

    // Seed weather drops when weather effect changes
    useEffect(() => {
      const w = worldRef.current;
      if (weather === 'none') {
        w.weatherDrops = [];
        return;
      }
      const count = weather === 'rain' ? 95 : weather === 'snow' ? 68 : weather === 'petals' ? 38 : 0;
      w.weatherDrops = Array.from({ length: count }, () => ({
        x: Math.random() * w.width,
        y: Math.random() * w.height,
        vx:
          weather === 'rain'
            ? -1.6
            : weather === 'snow'
              ? (Math.random() - 0.5) * 0.4
              : -0.7 - Math.random() * 0.7,
        vy:
          weather === 'rain'
            ? 8.5 + Math.random() * 4.5
            : weather === 'snow'
              ? 0.55 + Math.random() * 0.9
              : 0.65 + Math.random() * 0.85,
        size:
          weather === 'rain'
            ? 12 + Math.random() * 10
            : weather === 'snow'
              ? 2 + Math.random() * 3.5
              : 4.5 + Math.random() * 4.5,
        alpha: 0.25 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      }));
    }, [weather]);

    function paintSandBase(sandCanvas: HTMLCanvasElement, cfg: RealmConfig) {
      const sctx = sandCanvas.getContext('2d');
      if (!sctx) return;
      const w = sandCanvas.width;
      const h = sandCanvas.height;

      const grad = sctx.createRadialGradient(
        w * 0.5,
        h * 0.45,
        40,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.75
      );
      grad.addColorStop(0, cfg.palette.sandLight);
      grad.addColorStop(1, cfg.palette.sandBase);
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, w, h);

      sctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
      const grainCount = Math.min(6000, Math.floor((w * h) / 280));
      for (let i = 0; i < grainCount; i++) {
        sctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
      }

      sctx.strokeStyle = 'rgba(255,255,255,0.03)';
      sctx.lineWidth = 1.5;
      for (let y = 24; y < h; y += 22) {
        sctx.beginPath();
        sctx.moveTo(0, y);
        sctx.lineTo(w, y);
        sctx.stroke();
      }
    }

    function carveSandStroke(
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      tool: SandTool,
      cfg: RealmConfig
    ) {
      const sandCanvas = sandLayerRef.current;
      if (!sandCanvas) return;
      const sctx = sandCanvas.getContext('2d');
      if (!sctx) return;

      const dx = x1 - x0;
      const dy = y1 - y0;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.5) return;

      const nx = -dy / dist;
      const ny = dx / dist;
      const offsets = tool === 'rake-triple' ? [-18, 0, 18] : [0];
      const grooveW = tool === 'rake-triple' ? 9 : 14;

      sctx.lineCap = 'round';
      sctx.lineJoin = 'round';

      offsets.forEach((off) => {
        const ox = nx * off;
        const oy = ny * off;

        sctx.strokeStyle = 'rgba(255, 248, 232, 0.14)';
        sctx.lineWidth = grooveW + 5;
        sctx.beginPath();
        sctx.moveTo(x0 + ox - 2, y0 + oy - 2);
        sctx.lineTo(x1 + ox - 2, y1 + oy - 2);
        sctx.stroke();

        sctx.strokeStyle = cfg.palette.sandShadow;
        sctx.globalAlpha = 0.55;
        sctx.lineWidth = grooveW;
        sctx.beginPath();
        sctx.moveTo(x0 + ox, y0 + oy);
        sctx.lineTo(x1 + ox, y1 + oy);
        sctx.stroke();
        sctx.globalAlpha = 1;

        sctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        sctx.lineWidth = 2;
        sctx.beginPath();
        sctx.moveTo(x0 + ox + 2.5, y0 + oy + 2.5);
        sctx.lineTo(x1 + ox + 2.5, y1 + oy + 2.5);
        sctx.stroke();
      });
    }

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sandCanvas = document.createElement('canvas');
      sandLayerRef.current = sandCanvas;
      const w = worldRef.current;

      const setupSize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = window.innerWidth;
        const height = window.innerHeight;
        w.width = width;
        w.height = height;

        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        sandCanvas.width = width;
        sandCanvas.height = height;
        paintSandBase(sandCanvas, propsRef.current.realm);
      };

      setupSize();

      const spawnDewOrb = (width: number, height: number, idx: number): DewOrb => {
        const margin = 80;
        return {
          id: Math.random(),
          x: margin + Math.random() * Math.max(120, width - margin * 2),
          y: 120 + Math.random() * Math.max(120, height - 220),
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          radius: 17 + Math.random() * 11,
          phase: Math.random() * Math.PI * 2,
          golden: Math.random() < 0.16,
          noteIndex: idx % 10,
        };
      };

      const spawnBubble = (
        width: number,
        height: number,
        randomY: boolean,
        forceGolden = false
      ): SoapBubble => ({
        x: 60 + Math.random() * Math.max(100, width - 120),
        y: randomY
          ? 100 + Math.random() * (height - 160)
          : height + 40 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -(0.45 + Math.random() * 0.72),
        radius: 22 + Math.random() * 30,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.018 + Math.random() * 0.02,
        golden: forceGolden || Math.random() < 0.11,
      });

      const seedEntities = () => {
        w.fireflies = Array.from({ length: 34 }, () => ({
          x: Math.random() * w.width,
          y: Math.random() * w.height,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          size: 1.5 + Math.random() * 2.5,
          phase: Math.random() * Math.PI * 2,
        }));

        w.koi = [
          {
            x: w.width * 0.3,
            y: w.height * 0.55,
            angle: 0.4,
            targetAngle: 0.4,
            speed: 0.55,
            size: 24,
            tailPhase: 0,
            color: '#E9896A',
            accent: '#FFF2DC',
          },
          {
            x: w.width * 0.68,
            y: w.height * 0.42,
            angle: 2.6,
            targetAngle: 2.6,
            speed: 0.48,
            size: 20,
            tailPhase: 2.1,
            color: '#F3C677',
            accent: '#FFF8EA',
          },
          {
            x: w.width * 0.5,
            y: w.height * 0.72,
            angle: -1.1,
            targetAngle: -1.1,
            speed: 0.42,
            size: 17,
            tailPhase: 4.0,
            color: '#F6E7D8',
            accent: '#E48A73',
          },
        ];

        w.orbs = Array.from({ length: 9 }, (_, i) =>
          spawnDewOrb(w.width, w.height, i)
        );
        w.bubbles = Array.from({ length: 14 }, (_, i) =>
          spawnBubble(w.width, w.height, true, i === 0)
        );
        w.lanterns = Array.from({ length: 7 }, () => ({
          x: Math.random() * w.width,
          y: Math.random() * w.height,
          vx: (Math.random() - 0.5) * 0.16,
          vy: -(0.22 + Math.random() * 0.3),
          size: 13 + Math.random() * 9,
          swayPhase: Math.random() * Math.PI * 2,
          alpha: 0.65 + Math.random() * 0.3,
        }));

        w.flowPetals = Array.from({ length: 135 }, (_, i) => ({
          x: Math.random() * w.width,
          y: Math.random() * w.height,
          vx: (Math.random() - 0.5) * 0.6,
          vy: (Math.random() - 0.5) * 0.6,
          size: 4.5 + Math.random() * 5.5,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() - 0.5) * 0.04,
          colorIdx: i % 4,
          alpha: 0.55 + Math.random() * 0.4,
          trail: [],
        }));
      };

      seedEntities();

      const spawnParticles = (
        x: number,
        y: number,
        count: number,
        colors: string[],
        shape: 'dot' | 'petal' | 'star' = 'dot',
        speed = 2.4
      ) => {
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
          const spd = (0.4 + Math.random() * 0.85) * speed;
          w.particles.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            size:
              shape === 'petal'
                ? 5 + Math.random() * 5
                : 2.5 + Math.random() * 3.5,
            alpha: 0.95,
            decay: 0.012 + Math.random() * 0.01,
            color: colors[i % colors.length],
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.08,
            shape,
          });
        }
      };

      const attractKoi = (tx: number, ty: number) => {
        w.koi.forEach((fish) => {
          const dist = Math.hypot(tx - fish.x, ty - fish.y);
          if (dist < 420) {
            fish.targetAngle = Math.atan2(ty - fish.y, tx - fish.x);
          }
        });
      };

      const interactPondAt = (x: number, y: number, isClick: boolean) => {
        const cfg = propsRef.current.realm;
        const pan = (x / Math.max(1, w.width)) * 2 - 1;
        const now = performance.now();

        w.chimes.forEach((chime, idx) => {
          const cx = chime.xRatio * w.width;
          const cy = 62 + chime.length * 0.65;
          if (Math.hypot(x - cx, y - cy) < 42 && chime.cooldown <= 0) {
            chime.angularVel += (x > cx ? -1 : 1) * 0.065;
            chime.cooldown = 28;
            soundEngine.playWaterPluck(pan, 6 + idx, false);
            spawnParticles(
              cx,
              cy + 20,
              6,
              [cfg.palette.accent, '#FFFFFF'],
              'star',
              1.6
            );
            propsRef.current.onJoyMoment(1);
          }
        });

        let hitOrb = false;
        for (let i = w.orbs.length - 1; i >= 0; i--) {
          const orb = w.orbs[i];
          if (Math.hypot(x - orb.x, y - orb.y) <= orb.radius + 20) {
            hitOrb = true;
            const isGolden = orb.golden;
            if (now - w.lastChainTime < 1500) w.chainCount += 1;
            else w.chainCount = 1;
            w.lastChainTime = now;

            w.ripples.push({
              x: orb.x,
              y: orb.y,
              radius: orb.radius * 0.5,
              maxRadius: isGolden ? 175 : 115,
              alpha: 0.85,
              color: isGolden ? cfg.palette.accent : cfg.palette.secondary,
              lineWidth: isGolden ? 2.5 : 1.8,
            });

            w.lotuses.push({
              x: orb.x,
              y: orb.y,
              scale: 0.1,
              targetScale: isGolden ? 1.25 : 0.78 + Math.random() * 0.35,
              alpha: 1,
              rotation: Math.random() * Math.PI * 2,
              color: isGolden
                ? cfg.palette.accent
                : cfg.palette.petalColors[
                    orb.noteIndex % cfg.palette.petalColors.length
                  ],
              age: 0,
              maxAge: 360,
            });

            spawnParticles(
              orb.x,
              orb.y,
              isGolden ? 18 : 10,
              isGolden ? [cfg.palette.accent, '#FFF8DF'] : cfg.palette.petalColors,
              isGolden ? 'star' : 'petal',
              isGolden ? 2.8 : 2.0
            );

            if (isGolden) {
              soundEngine.playGoldenBurst(pan);
              propsRef.current.onJoyMoment(3, 'lotus');
            } else if (w.chainCount >= 3 && w.chainCount % 3 === 0) {
              soundEngine.playBloomChord(pan);
              propsRef.current.onJoyMoment(2, 'lotus');
            } else {
              soundEngine.playWaterPluck(pan, orb.noteIndex + (w.chainCount % 3));
              propsRef.current.onJoyMoment(1, 'lotus');
            }

            attractKoi(orb.x, orb.y);
            w.orbs.splice(i, 1);
            w.orbs.push(
              spawnDewOrb(w.width, w.height, Math.floor(Math.random() * 10))
            );
          }
        }

        if (!hitOrb && (isClick || now - w.lastWaterTrailTime > 125)) {
          w.lastWaterTrailTime = now;
          w.ripples.push({
            x,
            y,
            radius: 4,
            maxRadius: isClick ? 92 : 52,
            alpha: isClick ? 0.65 : 0.35,
            color: cfg.palette.accent,
            lineWidth: isClick ? 1.6 : 1,
          });
          if (isClick) {
            const noteIdx = Math.floor((1 - y / Math.max(1, w.height)) * 9);
            soundEngine.playWaterPluck(pan, noteIdx, true);
            attractKoi(x, y);
            spawnParticles(x, y, 5, [cfg.palette.accent, '#FFFFFF'], 'dot', 1.2);
          }
        }
      };

      const interactBubblesAt = (x: number, y: number, isClick: boolean) => {
        const cfg = propsRef.current.realm;
        const pan = (x / Math.max(1, w.width)) * 2 - 1;
        let popped = false;

        for (let i = w.bubbles.length - 1; i >= 0; i--) {
          const b = w.bubbles[i];
          if (Math.hypot(x - b.x, y - b.y) <= b.radius + 16) {
            popped = true;
            w.bubblePopStreak += 1;
            const sizeNorm = Math.min(1, Math.max(0, (b.radius - 20) / 36));

            w.ripples.push({
              x: b.x,
              y: b.y,
              radius: b.radius * 0.7,
              maxRadius: b.radius * 1.9,
              alpha: 0.65,
              color: b.golden ? cfg.palette.accent : cfg.palette.bubbleTint,
              lineWidth: 1.6,
            });

            if (b.golden) {
              soundEngine.playGoldenBurst(pan);
              spawnParticles(
                b.x,
                b.y,
                22,
                [cfg.palette.accent, '#FFF8DF', cfg.palette.secondary],
                'star',
                3.4
              );
              propsRef.current.onJoyMoment(3, 'bubble');
            } else {
              soundEngine.playBubblePop(pan, sizeNorm, w.bubblePopStreak);
              spawnParticles(
                b.x,
                b.y,
                11,
                [cfg.palette.bubbleTint, '#FFFFFF', cfg.palette.accent],
                'dot',
                2.6
              );
              propsRef.current.onJoyMoment(1, 'bubble');
            }

            w.bubbles.splice(i, 1);
            break;
          }
        }

        if (!popped && isClick) {
          for (let i = 0; i < 3; i++) {
            w.bubbles.push({
              x: x + (Math.random() - 0.5) * 34,
              y: y + (Math.random() - 0.5) * 24,
              vx: (Math.random() - 0.5) * 0.85,
              vy: -(0.7 + Math.random() * 0.75),
              radius: 18 + Math.random() * 20,
              wobblePhase: Math.random() * Math.PI * 2,
              wobbleSpeed: 0.024,
              golden: Math.random() < 0.14,
            });
          }
          soundEngine.playWaterPluck(pan, Math.floor(Math.random() * 8), true);
        }
      };

      const interactHarpAt = (
        x: number,
        y: number,
        prevX: number,
        isClick: boolean
      ) => {
        const cfg = propsRef.current.realm;
        const pan = (x / Math.max(1, w.width)) * 2 - 1;

        // 1. Check harp string crossing or direct click
        w.harpStrings.forEach((s) => {
          const sx = s.xRatio * w.width;
          const crossed =
            (prevX <= sx && x >= sx) || (prevX >= sx && x <= sx);
          const clickedNear = isClick && Math.abs(x - sx) < 22;

          if (
            (crossed || clickedNear) &&
            s.cooldown <= 0 &&
            y > 70 &&
            y < w.height - 70
          ) {
            const dir = x >= prevX ? 1 : -1;
            s.amplitude = dir * (20 + Math.random() * 10);
            s.phase = 0;
            s.pluckY = y / Math.max(1, w.height);
            s.glow = 1;
            s.cooldown = 14;
            soundEngine.playStringPluck(s.index, pan);
            spawnParticles(
              sx,
              y,
              9,
              [cfg.palette.accent, '#FFFFFF', cfg.palette.secondary],
              'star',
              2.2
            );
            w.ripples.push({
              x: sx,
              y,
              radius: 4,
              maxRadius: 68,
              alpha: 0.55,
              color: cfg.palette.accent,
              lineWidth: 1.4,
            });
            propsRef.current.onJoyMoment(1, 'string');
          }
        });

        // 2. Check Constellation Star tap
        if (isClick) {
          w.stars.forEach((st, idx) => {
            const sx = st.xRatio * w.width;
            const sy = st.yRatio * w.height;
            if (Math.hypot(x - sx, y - sy) < 28) {
              st.lit = true;
              if (w.lastStarIdx !== -1 && w.lastStarIdx !== idx) {
                w.constellationLinks.push([w.lastStarIdx, idx]);
              }
              w.lastStarIdx = idx;
              soundEngine.playWaterPluck(pan, 6 + (idx % 5), false);
              spawnParticles(sx, sy, 10, [cfg.palette.accent, '#FFFFFF'], 'star', 2.0);
              propsRef.current.onJoyMoment(1, 'string');
            }
          });
        }
      };

      const interactPetalsAt = (
        x: number,
        y: number,
        dx: number,
        dy: number,
        isClick: boolean
      ) => {
        const cfg = propsRef.current.realm;
        const pan = (x / Math.max(1, w.width)) * 2 - 1;
        const speed = Math.hypot(dx, dy);

        w.flowPetals.forEach((fp) => {
          const dist = Math.hypot(fp.x - x, fp.y - y);
          if (dist < (isClick ? 240 : 190)) {
            const strength = 1 - dist / (isClick ? 240 : 190);
            if (isClick) {
              const ang = Math.atan2(fp.y - y, fp.x - x) + 0.65;
              fp.vx += Math.cos(ang) * strength * 6.5;
              fp.vy += Math.sin(ang) * strength * 6.5;
            } else {
              // Swirling silky wind force
              fp.vx += (dx * 0.22 - (fp.y - y) * 0.015) * strength;
              fp.vy += (dy * 0.22 + (fp.x - x) * 0.015) * strength;
            }
          }
        });

        if (isClick) {
          w.ripples.push({
            x,
            y,
            radius: 10,
            maxRadius: 150,
            alpha: 0.6,
            color: cfg.palette.accent,
            lineWidth: 1.5,
          });
          soundEngine.playBloomChord(pan);
          propsRef.current.onJoyMoment(2, 'petal');
        } else if (speed > 4) {
          soundEngine.playWindRibbon(pan, Math.min(1, speed / 35));
          if (w.dragDistance > 180) {
            w.dragDistance = 0;
            propsRef.current.onJoyMoment(1, 'petal');
          }
        }
      };

      const placeRiverStone = (x: number, y: number) => {
        const cfg = propsRef.current.realm;
        const pan = (x / Math.max(1, w.width)) * 2 - 1;
        const rx = 20 + Math.random() * 18;
        const ry = rx * (0.68 + Math.random() * 0.24);
        w.stones.push({
          x,
          y,
          rx,
          ry,
          angle: (Math.random() - 0.5) * 1.4,
          tone: Math.random(),
        });

        const sCanvas = sandLayerRef.current;
        if (sCanvas) {
          const sctx = sCanvas.getContext('2d');
          if (sctx) {
            sctx.save();
            sctx.translate(x, y);
            [rx + 12, rx + 24].forEach((r) => {
              sctx.strokeStyle = cfg.palette.sandShadow;
              sctx.globalAlpha = 0.35;
              sctx.lineWidth = 4;
              sctx.beginPath();
              sctx.ellipse(0, 0, r, r * 0.85, 0, 0, Math.PI * 2);
              sctx.stroke();

              sctx.strokeStyle = 'rgba(255,255,255,0.09)';
              sctx.globalAlpha = 1;
              sctx.lineWidth = 1.5;
              sctx.beginPath();
              sctx.ellipse(0, 0, r + 2.5, r * 0.85 + 2.5, 0, 0, Math.PI * 2);
              sctx.stroke();
            });
            sctx.restore();
          }
        }

        soundEngine.playStoneTap(pan, (rx - 20) / 18);
        w.ripples.push({
          x,
          y,
          radius: rx * 0.8,
          maxRadius: rx * 2.5,
          alpha: 0.45,
          color: cfg.palette.accent,
          lineWidth: 1.5,
        });
        propsRef.current.onJoyMoment(1, 'sand');
      };

      const releaseWishLantern = (x: number, y: number, big = false) => {
        const cfg = propsRef.current.realm;
        const pan = (x / Math.max(1, w.width)) * 2 - 1;
        w.lanterns.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 0.28,
          vy: -(big ? 0.65 : 0.45 + Math.random() * 0.35),
          size: big ? 23 : 15 + Math.random() * 8,
          swayPhase: Math.random() * Math.PI * 2,
          alpha: 1,
        });
        spawnParticles(
          x,
          y,
          big ? 14 : 6,
          [cfg.palette.lanternCore, cfg.palette.lanternGlow],
          'star',
          1.9
        );
        if (!big) {
          soundEngine.playWaterPluck(pan, Math.floor(Math.random() * 9), false);
        }
        propsRef.current.onJoyMoment(big ? 2 : 1, 'lantern');
      };

      // Pointer Events
      const onPointerDown = (e: PointerEvent) => {
        if (!propsRef.current.isPlaying) return;
        soundEngine.init();

        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        w.pointerDown = true;
        w.pointerX = x;
        w.pointerY = y;
        w.lastPointerX = x;
        w.lastPointerY = y;
        w.dragDistance = 0;

        const m = propsRef.current.mode;
        if (m === 'pond') interactPondAt(x, y, true);
        else if (m === 'bubbles') interactBubblesAt(x, y, true);
        else if (m === 'sand' && propsRef.current.sandTool === 'stone') {
          placeRiverStone(x, y);
        } else if (m === 'harp') {
          interactHarpAt(x, y, x, true);
        } else if (m === 'petals') {
          interactPetalsAt(x, y, 0, 0, true);
        } else if (m === 'breath') {
          const cx = w.width / 2;
          const cy = w.height / 2;
          if (Math.hypot(x - cx, y - cy) < Math.min(w.width, w.height) * 0.34) {
            w.breathHoldManual = true;
            soundEngine.playBreathCue('inhale');
          } else {
            releaseWishLantern(x, y, false);
          }
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const dx = x - w.pointerX;
        const dy = y - w.pointerY;
        const speed = Math.hypot(dx, dy);

        w.lastPointerX = w.pointerX;
        w.lastPointerY = w.pointerY;
        w.pointerX = x;
        w.pointerY = y;

        if (!propsRef.current.isPlaying) return;
        const m = propsRef.current.mode;

        if (m === 'bubbles') {
          w.bubbles.forEach((b) => {
            if (Math.hypot(b.x - x, b.y - y) < 130) {
              b.vx += dx * 0.008;
              b.vy += dy * 0.006;
            }
          });
        } else if (m === 'petals' && speed > 1) {
          // Petals react softly even on hover!
          interactPetalsAt(x, y, dx, dy, false);
        }

        if (!w.pointerDown) return;
        w.dragDistance += speed;

        if (m === 'pond') interactPondAt(x, y, false);
        else if (m === 'bubbles') interactBubblesAt(x, y, false);
        else if (m === 'harp') interactHarpAt(x, y, w.lastPointerX, false);
        else if (m === 'sand' && propsRef.current.sandTool !== 'stone') {
          carveSandStroke(
            w.lastPointerX,
            w.lastPointerY,
            x,
            y,
            propsRef.current.sandTool,
            propsRef.current.realm
          );
          soundEngine.updateSandBrush(Math.min(1, speed / 22), true);
          if (w.dragDistance > 160) {
            w.dragDistance = 0;
            propsRef.current.onJoyMoment(1, 'sand');
          }
        }
      };

      const onPointerUp = () => {
        if (w.breathHoldManual && propsRef.current.mode === 'breath') {
          w.breathHoldManual = false;
          soundEngine.playBreathCue('exhale');
          const cx = w.width / 2;
          const cy = w.height / 2;
          for (let i = 0; i < 3; i++) {
            releaseWishLantern(
              cx + (i - 1) * 44,
              cy + (Math.random() - 0.5) * 20,
              true
            );
          }
        }
        w.pointerDown = false;
        soundEngine.updateSandBrush(0, false);
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('resize', setupSize);

      // =======================================================================
      // 60FPS ANIMATION LOOP
      // =======================================================================
      let rafId = 0;
      let lastTimestamp = performance.now();

      const drawLotusShape = (
        x: number,
        y: number,
        radius: number,
        rotation: number,
        color: string,
        alpha: number
      ) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.globalAlpha = alpha;
        for (let i = 0; i < 8; i++) {
          ctx.save();
          ctx.rotate((Math.PI * 2 * i) / 8);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(radius * 0.36, -radius * 0.55, 0, -radius);
          ctx.quadraticCurveTo(-radius * 0.36, -radius * 0.55, 0, 0);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = '#F8DC88';
        ctx.fill();
        ctx.restore();
      };

      const drawKoi = (fish: KoiFish) => {
        ctx.save();
        ctx.translate(fish.x, fish.y);
        ctx.rotate(fish.angle);
        const wag = Math.sin(fish.tailPhase) * 0.28;

        ctx.globalAlpha = 0.22;
        ctx.fillStyle = '#041010';
        ctx.beginPath();
        ctx.ellipse(-2, 7, fish.size * 1.15, fish.size * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.72;
        ctx.fillStyle = fish.accent;
        ctx.beginPath();
        ctx.moveTo(-fish.size * 0.8, 0);
        ctx.quadraticCurveTo(
          -fish.size * 1.4,
          -fish.size * 0.45 + wag * 18,
          -fish.size * 1.85,
          -fish.size * 0.3 + wag * 24
        );
        ctx.quadraticCurveTo(
          -fish.size * 1.45,
          wag * 14,
          -fish.size * 1.85,
          fish.size * 0.3 + wag * 24
        );
        ctx.quadraticCurveTo(
          -fish.size * 1.4,
          fish.size * 0.45 + wag * 18,
          -fish.size * 0.8,
          0
        );
        ctx.fill();

        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.ellipse(fish.size * 0.1, -fish.size * 0.38, fish.size * 0.35, fish.size * 0.15, -0.5, 0, Math.PI * 2);
        ctx.ellipse(fish.size * 0.1, fish.size * 0.38, fish.size * 0.35, fish.size * 0.15, 0.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.82;
        ctx.fillStyle = fish.color;
        ctx.beginPath();
        ctx.moveTo(fish.size, 0);
        ctx.bezierCurveTo(
          fish.size * 0.6,
          -fish.size * 0.42,
          -fish.size * 0.45,
          -fish.size * 0.32,
          -fish.size * 1.05,
          wag * 10
        );
        ctx.bezierCurveTo(
          -fish.size * 0.45,
          fish.size * 0.32,
          fish.size * 0.6,
          fish.size * 0.42,
          fish.size,
          0
        );
        ctx.fill();

        ctx.globalAlpha = 0.7;
        ctx.fillStyle = fish.accent;
        ctx.beginPath();
        ctx.ellipse(fish.size * 0.25, 0, fish.size * 0.3, fish.size * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      const drawLantern = (l: SkyLantern, cfg: RealmConfig) => {
        ctx.save();
        ctx.translate(l.x, l.y);
        const tilt = Math.sin(l.swayPhase) * 0.08;
        ctx.rotate(tilt);
        ctx.globalAlpha = l.alpha;

        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, l.size * 2.6);
        glow.addColorStop(0, cfg.palette.lanternGlow);
        glow.addColorStop(0.45, 'rgba(245, 185, 95, 0.18)');
        glow.addColorStop(1, 'rgba(245, 185, 95, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, l.size * 2.6, 0, Math.PI * 2);
        ctx.fill();

        const wHalf = l.size * 0.62;
        const hHalf = l.size * 0.85;
        const bodyGrad = ctx.createLinearGradient(0, -hHalf, 0, hHalf);
        bodyGrad.addColorStop(0, cfg.palette.lanternGlow);
        bodyGrad.addColorStop(0.55, cfg.palette.lanternCore);
        bodyGrad.addColorStop(1, '#FFFDF5');

        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(-wHalf * 0.75, -hHalf);
        ctx.quadraticCurveTo(0, -hHalf * 1.12, wHalf * 0.75, -hHalf);
        ctx.quadraticCurveTo(wHalf * 1.15, 0, wHalf * 0.62, hHalf);
        ctx.lineTo(-wHalf * 0.62, hHalf);
        ctx.quadraticCurveTo(-wHalf * 1.15, 0, -wHalf * 0.75, -hHalf);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, hHalf * 0.48, l.size * 0.16, 0, Math.PI * 2);
        ctx.fill();

        // Optional softly glowing Arabic thought text dissolving upward
        if (l.label) {
          ctx.rotate(-tilt);
          ctx.font = '500 15px "Tajawal", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(255, 248, 232, 0.92)';
          ctx.fillText(l.label, 0, hHalf + 26);
        }

        ctx.restore();
      };

      const render = (now: number) => {
        const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
        lastTimestamp = now;
        w.time += dt;

        const cfg = propsRef.current.realm;
        const currentMode = propsRef.current.mode;
        const { width, height } = w;

        // Auto-Play Ambient Meditation Driver
        if (propsRef.current.isPlaying && propsRef.current.autoPlay) {
          w.autoPlayTimer += dt;
          if (w.autoPlayTimer >= 1.85) {
            w.autoPlayTimer = 0;
            if (currentMode === 'pond' && w.orbs.length > 0) {
              const orb = w.orbs[Math.floor(Math.random() * w.orbs.length)];
              interactPondAt(orb.x, orb.y, true);
            } else if (currentMode === 'bubbles' && w.bubbles.length > 0) {
              const bub = w.bubbles[Math.floor(Math.random() * w.bubbles.length)];
              interactBubblesAt(bub.x, bub.y, true);
            } else if (currentMode === 'harp') {
              const s =
                w.harpStrings[Math.floor(Math.random() * w.harpStrings.length)];
              const sx = s.xRatio * width;
              interactHarpAt(sx, height * (0.35 + Math.random() * 0.3), sx - 4, true);
            } else if (currentMode === 'petals') {
              interactPetalsAt(
                width * (0.25 + Math.random() * 0.5),
                height * (0.25 + Math.random() * 0.5),
                0,
                0,
                true
              );
            }
          }
        }

        // 1. Base Realm Atmosphere
        if (currentMode === 'sand' && sandLayerRef.current) {
          ctx.drawImage(sandLayerRef.current, 0, 0, width, height);
        } else {
          const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
          bgGrad.addColorStop(0, cfg.palette.bgTop);
          bgGrad.addColorStop(1, cfg.palette.bgBottom);
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, width, height);

          if (bgImageRef.current) {
            ctx.save();
            ctx.globalAlpha = currentMode === 'breath' || currentMode === 'harp' ? 0.24 : 0.2;
            const img = bgImageRef.current;
            const scale = Math.max(width / img.width, height / img.height);
            const iw = img.width * scale;
            const ih = img.height * scale;
            ctx.drawImage(img, (width - iw) / 2, (height - ih) / 2, iw, ih);
            ctx.restore();
          }

          const vig = ctx.createRadialGradient(
            width * 0.5,
            height * 0.45,
            Math.min(width, height) * 0.18,
            width * 0.5,
            height * 0.5,
            Math.max(width, height) * 0.78
          );
          vig.addColorStop(0, 'rgba(0,0,0,0)');
          vig.addColorStop(1, 'rgba(4, 10, 12, 0.46)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, width, height);
        }

        // 1.5 ENVIRONMENT-BLENDED AMBIENT POMODORO (lives inside background, behind all active play!)
        const pomo = propsRef.current.ambientPomodoro;
        const targetPomoAlpha =
          propsRef.current.isPlaying && pomo.active
            ? pomo.isRunning
              ? 1
              : 0.55
            : 0;
        w.pomoBlendAlpha += (targetPomoAlpha - w.pomoBlendAlpha) * Math.min(1, dt * 3.2);

        if (w.pomoBlendAlpha > 0.01) {
          const cx = width * 0.5;
          const cy =
            currentMode === 'breath' ? height * 0.24 : height * 0.5;
          const baseRadius =
            currentMode === 'breath'
              ? Math.min(width, height) * 0.115
              : Math.min(width, height) * 0.285;
          const progress =
            pomo.totalSeconds > 0
              ? Math.min(1, Math.max(0, 1 - pomo.secondsLeft / pomo.totalSeconds))
              : 0;

          const phaseColor =
            pomo.phase === 'focus' ? cfg.palette.accent : '#A9E5B5';
          const phaseLabel =
            pomo.phase === 'focus'
              ? pomo.isRunning
                ? 'تركيز هادئ'
                : 'تركيز · متوقف مؤقتاً'
              : pomo.phase === 'shortBreak'
                ? 'استراحة قصيرة'
                : 'استراحة طويلة';

          const mins = Math.floor(pomo.secondsLeft / 60);
          const secs = pomo.secondsLeft % 60;
          const clockText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

          // Super gentle ambient breath shimmer (calm, zero distraction)
          const slowPulse = pomo.isRunning
            ? 0.94 + Math.sin(w.time * 0.55) * 0.06
            : 0.92;
          const isSand = currentMode === 'sand';
          const baseVis = w.pomoBlendAlpha * slowPulse;

          ctx.save();

          // Soft atmospheric mist halo woven into the sky/water
          if (!isSand) {
            const halo = ctx.createRadialGradient(
              cx,
              cy,
              baseRadius * 0.15,
              cx,
              cy,
              baseRadius * 1.45
            );
            halo.addColorStop(
              0,
              pomo.phase === 'focus'
                ? `rgba(242, 193, 107, ${0.075 * baseVis})`
                : `rgba(169, 229, 181, ${0.075 * baseVis})`
            );
            halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(cx, cy, baseRadius * 1.45, 0, Math.PI * 2);
            ctx.fill();
          }

          // Subtle celestial sundial guide track (fine etched orbital hairlines)
          ctx.strokeStyle = isSand
            ? `rgba(255, 248, 232, ${0.09 * baseVis})`
            : `rgba(244, 241, 234, ${0.09 * baseVis})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(cx, cy, baseRadius, 0, Math.PI * 2);
          ctx.stroke();

          // Delicate outer secondary ring (like a gentle water ripple / astrolabe)
          ctx.strokeStyle = `rgba(244, 241, 234, ${0.045 * baseVis})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx, cy, baseRadius + 14, 0, Math.PI * 2);
          ctx.stroke();

          // Softly glowing progress arc
          const startAng = -Math.PI / 2;
          const endAng = startAng + Math.PI * 2 * progress;
          if (progress > 0.002) {
            ctx.save();
            ctx.strokeStyle = phaseColor;
            ctx.globalAlpha = (isSand ? 0.24 : 0.34) * baseVis;
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(cx, cy, baseRadius, startAng, endAng);
            ctx.stroke();

            // Tiny luminous traveling star-pearl at the progress tip
            const tipX = cx + Math.cos(endAng) * baseRadius;
            const tipY = cy + Math.sin(endAng) * baseRadius;
            const tipGlow = ctx.createRadialGradient(tipX, tipY, 0.5, tipX, tipY, 12);
            tipGlow.addColorStop(0, phaseColor);
            tipGlow.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = tipGlow;
            ctx.globalAlpha = 0.55 * baseVis;
            ctx.beginPath();
            ctx.arc(tipX, tipY, 12, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#FFFDF7';
            ctx.globalAlpha = 0.65 * baseVis;
            ctx.beginPath();
            ctx.arc(tipX, tipY, 2.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Organically blended time reflection typography (calm, low-contrast, zero glare)
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          const clockFontSize =
            currentMode === 'breath'
              ? Math.max(24, Math.min(36, baseRadius * 0.52))
              : Math.max(46, Math.min(88, baseRadius * 0.44));

          // Soft luminous text glow matching the environment
          ctx.shadowColor = isSand
            ? 'rgba(0, 0, 0, 0.22)'
            : 'rgba(242, 193, 107, 0.18)';
          ctx.shadowBlur = 18;

          ctx.fillStyle = '#F7F3EA';
          ctx.globalAlpha = (isSand ? 0.28 : 0.32) * baseVis;
          ctx.font = `400 ${clockFontSize}px "IBM Plex Mono", ui-monospace, monospace`;
          ctx.fillText(clockText, cx, cy);

          // Whisper-soft Arabic phase label above time
          ctx.shadowBlur = 8;
          ctx.fillStyle = phaseColor;
          ctx.globalAlpha = (isSand ? 0.3 : 0.36) * baseVis;
          ctx.font = `500 ${currentMode === 'breath' ? 11 : 14}px "Tajawal", sans-serif`;
          ctx.fillText(phaseLabel, cx, cy - clockFontSize * 0.72);

          // Optional softly blended active task whisper beneath time
          if (pomo.taskTitle && currentMode !== 'breath') {
            const clipped =
              pomo.taskTitle.length > 34
                ? `${pomo.taskTitle.slice(0, 34)}…`
                : pomo.taskTitle;
            ctx.fillStyle = '#F4F1EA';
            ctx.globalAlpha = (isSand ? 0.22 : 0.27) * baseVis;
            ctx.font = '400 15px "Tajawal", sans-serif';
            ctx.fillText(clipped, cx, cy + clockFontSize * 0.72);
          }

          ctx.restore();
        }

        // 2. MODE RENDERERS
        if (currentMode === 'pond') {
          ctx.save();
          ctx.globalAlpha = 0.05;
          ctx.strokeStyle = cfg.palette.accent;
          ctx.lineWidth = 2;
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            const yBase = height * (0.25 + i * 0.18);
            for (let x = 0; x <= width; x += 60) {
              const yOff = Math.sin(x * 0.008 + w.time * 0.65 + i * 1.4) * 14;
              if (x === 0) ctx.moveTo(x, yBase + yOff);
              else ctx.lineTo(x, yBase + yOff);
            }
            ctx.stroke();
          }
          ctx.restore();

          w.koi.forEach((fish) => {
            fish.tailPhase += dt * 4.2;
            if (Math.random() < 0.008) {
              fish.targetAngle += (Math.random() - 0.5) * 0.9;
            }
            const pad = 90;
            if (
              fish.x < pad ||
              fish.x > width - pad ||
              fish.y < pad + 50 ||
              fish.y > height - pad
            ) {
              fish.targetAngle = Math.atan2(
                height * 0.5 - fish.y,
                width * 0.5 - fish.x
              );
            }
            let diff = fish.targetAngle - fish.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            fish.angle += diff * 0.025;
            fish.x += Math.cos(fish.angle) * fish.speed;
            fish.y += Math.sin(fish.angle) * fish.speed;
            drawKoi(fish);
          });

          for (let i = w.lotuses.length - 1; i >= 0; i--) {
            const l = w.lotuses[i];
            l.age += 1;
            l.scale += (l.targetScale - l.scale) * 0.07;
            l.rotation += 0.0018;
            if (l.age > l.maxAge - 90) {
              l.alpha = Math.max(0, (l.maxAge - l.age) / 90);
            }
            drawLotusShape(l.x, l.y, 26 * l.scale, l.rotation, l.color, l.alpha * 0.92);
            if (l.age >= l.maxAge) w.lotuses.splice(i, 1);
          }

          w.orbs.forEach((orb) => {
            orb.phase += dt * 1.9;
            orb.x += orb.vx + Math.sin(orb.phase * 0.7) * 0.14;
            orb.y += orb.vy + Math.cos(orb.phase * 0.6) * 0.14;
            if (orb.x < 50 || orb.x > width - 50) orb.vx *= -1;
            if (orb.y < 110 || orb.y > height - 90) orb.vy *= -1;

            const pulse = 1 + Math.sin(orb.phase) * 0.08;
            const r = orb.radius * pulse;
            const coreCol = orb.golden
              ? cfg.palette.accent
              : cfg.palette.petalColors[
                  orb.noteIndex % cfg.palette.petalColors.length
                ];

            const halo = ctx.createRadialGradient(
              orb.x,
              orb.y,
              r * 0.2,
              orb.x,
              orb.y,
              r * 2.2
            );
            halo.addColorStop(
              0,
              orb.golden ? 'rgba(246, 200, 108, 0.45)' : 'rgba(255, 255, 255, 0.22)'
            );
            halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(orb.x, orb.y, r * 2.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.beginPath();
            ctx.arc(orb.x, orb.y, r, 0, Math.PI * 2);
            ctx.fillStyle = coreCol;
            ctx.globalAlpha = orb.golden ? 0.85 : 0.62;
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.65)';
            ctx.lineWidth = 1.4;
            ctx.stroke();

            ctx.globalAlpha = 0.85;
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(orb.x - r * 0.3, orb.y - r * 0.3, r * 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          });

          if (propsRef.current.isPlaying) {
            w.chimes.forEach((chime) => {
              chime.angularVel += -0.012 * chime.angle;
              chime.angularVel *= 0.965;
              chime.angle += chime.angularVel;
              if (chime.cooldown > 0) chime.cooldown -= 1;

              const anchorX = chime.xRatio * width;
              const anchorY = 60;
              const tipX = anchorX + Math.sin(chime.angle) * chime.length;
              const tipY = anchorY + Math.cos(chime.angle) * chime.length;

              ctx.save();
              ctx.strokeStyle = 'rgba(244, 241, 234, 0.26)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(anchorX, anchorY);
              ctx.lineTo(tipX, tipY);
              ctx.stroke();

              ctx.fillStyle = cfg.palette.accent;
              ctx.globalAlpha = 0.78;
              ctx.beginPath();
              ctx.arc(tipX, tipY, 5.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            });
          }
        } else if (currentMode === 'bubbles') {
          if (w.bubbles.length < 15 && Math.random() < 0.045) {
            w.bubbles.push(spawnBubble(width, height, false));
          }

          for (let i = w.bubbles.length - 1; i >= 0; i--) {
            const b = w.bubbles[i];
            b.wobblePhase += b.wobbleSpeed;
            b.vx *= 0.985;
            b.x += b.vx + Math.sin(b.wobblePhase) * 0.5;
            b.y += b.vy;

            if (b.y < -b.radius - 40) {
              w.bubbles.splice(i, 1);
              continue;
            }
            if (b.x < b.radius) b.vx += 0.04;
            if (b.x > width - b.radius) b.vx -= 0.04;

            ctx.save();
            if (b.golden) {
              const gHalo = ctx.createRadialGradient(
                b.x,
                b.y,
                b.radius * 0.2,
                b.x,
                b.y,
                b.radius * 1.9
              );
              gHalo.addColorStop(0, 'rgba(248, 212, 118, 0.4)');
              gHalo.addColorStop(1, 'rgba(248, 212, 118, 0)');
              ctx.fillStyle = gHalo;
              ctx.beginPath();
              ctx.arc(b.x, b.y, b.radius * 1.9, 0, Math.PI * 2);
              ctx.fill();
            }

            const bGrad = ctx.createRadialGradient(
              b.x - b.radius * 0.3,
              b.y - b.radius * 0.3,
              b.radius * 0.1,
              b.x,
              b.y,
              b.radius
            );
            if (b.golden) {
              bGrad.addColorStop(0, 'rgba(255, 250, 232, 0.45)');
              bGrad.addColorStop(0.7, 'rgba(246, 198, 102, 0.22)');
              bGrad.addColorStop(1, 'rgba(255, 230, 150, 0.65)');
            } else {
              bGrad.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
              bGrad.addColorStop(0.68, 'rgba(255, 255, 255, 0.04)');
              bGrad.addColorStop(1, 'rgba(210, 244, 240, 0.44)');
            }

            ctx.beginPath();
            ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
            ctx.fillStyle = bGrad;
            ctx.fill();

            ctx.strokeStyle = b.golden
              ? 'rgba(255, 229, 158, 0.85)'
              : 'rgba(244, 248, 250, 0.52)';
            ctx.lineWidth = b.golden ? 2 : 1.4;
            ctx.stroke();

            ctx.beginPath();
            ctx.ellipse(
              b.x - b.radius * 0.36,
              b.y - b.radius * 0.36,
              b.radius * 0.24,
              b.radius * 0.12,
              -0.75,
              0,
              Math.PI * 2
            );
            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.fill();
            ctx.restore();
          }
        } else if (currentMode === 'sand') {
          w.stones.forEach((s) => {
            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.rotate(s.angle);

            ctx.fillStyle = 'rgba(4, 10, 10, 0.42)';
            ctx.beginPath();
            ctx.ellipse(4, 6, s.rx, s.ry, 0, 0, Math.PI * 2);
            ctx.fill();

            const sGrad = ctx.createRadialGradient(
              -s.rx * 0.3,
              -s.ry * 0.35,
              s.rx * 0.1,
              0,
              0,
              s.rx * 1.1
            );
            const lum = 46 + s.tone * 24;
            sGrad.addColorStop(0, `hsl(180, 8%, ${lum + 14}%)`);
            sGrad.addColorStop(0.7, `hsl(185, 10%, ${lum}%)`);
            sGrad.addColorStop(1, `hsl(190, 14%, ${lum - 18}%)`);

            ctx.fillStyle = sGrad;
            ctx.beginPath();
            ctx.ellipse(0, 0, s.rx, s.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.restore();
          });

          if (w.sandWaveActive) {
            w.sandWaveX -= dt * Math.max(760, width * 0.92);
            if (sandLayerRef.current) {
              const sctx = sandLayerRef.current.getContext('2d');
              if (sctx) {
                sctx.save();
                sctx.beginPath();
                sctx.rect(
                  Math.max(0, w.sandWaveX),
                  0,
                  width - w.sandWaveX + 120,
                  height
                );
                sctx.clip();
                paintSandBase(sandLayerRef.current, cfg);
                sctx.restore();
              }
            }
            w.stones = w.stones.filter((st) => st.x < w.sandWaveX + 10);

            const waveGrad = ctx.createLinearGradient(
              w.sandWaveX - 70,
              0,
              w.sandWaveX + 120,
              0
            );
            waveGrad.addColorStop(0, 'rgba(170, 232, 224, 0)');
            waveGrad.addColorStop(0.42, 'rgba(190, 240, 234, 0.38)');
            waveGrad.addColorStop(0.56, 'rgba(255, 255, 255, 0.55)');
            waveGrad.addColorStop(1, 'rgba(170, 232, 224, 0)');
            ctx.fillStyle = waveGrad;
            ctx.fillRect(w.sandWaveX - 70, 0, 190, height);

            if (w.sandWaveX < -160) {
              w.sandWaveActive = false;
              w.stones = [];
            }
          }
        } else if (currentMode === 'breath') {
          const cx = width / 2;
          const cy = height / 2;
          const patternCfg =
            BREATH_PATTERNS.find((p) => p.id === propsRef.current.breathPattern) ??
            BREATH_PATTERNS[0];

          if (w.breathHoldManual || patternCfg.id === 'manual') {
            if (w.breathHoldManual) {
              w.breathLevel = Math.min(1, w.breathLevel + dt * 0.28);
              w.breathPhase = w.breathLevel >= 0.96 ? 'hold' : 'inhale';
            } else {
              w.breathLevel = Math.max(0.16, w.breathLevel - dt * 0.22);
              w.breathPhase = w.breathLevel <= 0.19 ? 'rest' : 'exhale';
            }
          } else {
            const total =
              patternCfg.inhale +
              patternCfg.hold +
              patternCfg.exhale +
              patternCfg.rest;
            w.breathCycleTime = (w.breathCycleTime + dt) % total;
            const t = w.breathCycleTime;

            if (t < patternCfg.inhale) {
              w.breathPhase = 'inhale';
              const p = t / patternCfg.inhale;
              w.breathLevel = 0.18 + 0.82 * (0.5 - 0.5 * Math.cos(Math.PI * p));
            } else if (t < patternCfg.inhale + patternCfg.hold) {
              w.breathPhase = 'hold';
              w.breathLevel = 1;
            } else if (
              t <
              patternCfg.inhale + patternCfg.hold + patternCfg.exhale
            ) {
              w.breathPhase = 'exhale';
              const p =
                (t - patternCfg.inhale - patternCfg.hold) / patternCfg.exhale;
              w.breathLevel = 1 - 0.82 * (0.5 - 0.5 * Math.cos(Math.PI * p));
            } else {
              w.breathPhase = 'rest';
              w.breathLevel = 0.18;
            }
          }

          if (w.lastReportedBreathPhase !== w.breathPhase) {
            w.lastReportedBreathPhase = w.breathPhase;
            propsRef.current.onBreathPhaseChange?.(w.breathPhase, w.breathLevel);

            if (
              propsRef.current.isPlaying &&
              !w.breathHoldManual &&
              patternCfg.id !== 'manual'
            ) {
              if (w.breathPhase === 'inhale') soundEngine.playBreathCue('inhale');
              else if (w.breathPhase === 'hold') soundEngine.playBreathCue('hold');
              else if (w.breathPhase === 'exhale') {
                soundEngine.playBreathCue('exhale');
                releaseWishLantern(cx + (Math.random() - 0.5) * 70, cy - 20, true);
              }
            }
          }

          for (let i = w.lanterns.length - 1; i >= 0; i--) {
            const l = w.lanterns[i];
            l.swayPhase += dt * 1.4;
            l.x += l.vx + Math.sin(l.swayPhase) * 0.25;
            l.y += l.vy;
            if (l.y < -60) w.lanterns.splice(i, 1);
            else drawLantern(l, cfg);
          }
          if (w.lanterns.length < 7 && Math.random() < 0.012) {
            w.lanterns.push({
              x: Math.random() * width,
              y: height + 30,
              vx: (Math.random() - 0.5) * 0.2,
              vy: -(0.28 + Math.random() * 0.3),
              size: 13 + Math.random() * 8,
              swayPhase: Math.random() * Math.PI * 2,
              alpha: 0.75,
            });
          }

          const baseR = Math.min(width, height) * 0.13;
          const maxR = Math.min(width, height) * 0.27;
          const radius = baseR + (maxR - baseR) * w.breathLevel;

          const aura = ctx.createRadialGradient(
            cx,
            cy,
            radius * 0.2,
            cx,
            cy,
            radius * 1.65
          );
          aura.addColorStop(0, cfg.palette.accentSoft);
          aura.addColorStop(0.65, 'rgba(245, 200, 120, 0.06)');
          aura.addColorStop(1, 'rgba(245, 200, 120, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(cx, cy, radius * 1.65, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(244, 241, 234, 0.16)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(w.time * 0.12);
          for (let i = 0; i < 12; i++) {
            ctx.save();
            ctx.rotate((Math.PI * 2 * i) / 12);
            ctx.beginPath();
            ctx.ellipse(
              0,
              -radius * 0.48,
              radius * 0.28,
              radius * 0.52,
              0,
              0,
              Math.PI * 2
            );
            ctx.fillStyle =
              i % 2 === 0 ? cfg.palette.accent : cfg.palette.secondary;
            ctx.globalAlpha = 0.14 + w.breathLevel * 0.12;
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 248, 235, 0.28)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
          }
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = cfg.palette.lanternCore;
          ctx.beginPath();
          ctx.arc(0, 0, 10 + w.breathLevel * 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (currentMode === 'harp') {
          // Draw Constellation Links
          ctx.save();
          ctx.strokeStyle = cfg.palette.accent;
          ctx.lineWidth = 1.3;
          ctx.globalAlpha = 0.52;
          w.constellationLinks.forEach(([aIdx, bIdx]) => {
            const a = w.stars[aIdx];
            const b = w.stars[bIdx];
            if (!a || !b) return;
            ctx.beginPath();
            ctx.moveTo(a.xRatio * width, a.yRatio * height);
            ctx.lineTo(b.xRatio * width, b.yRatio * height);
            ctx.stroke();
          });
          ctx.restore();

          // Draw Twinkling Constellation Stars
          w.stars.forEach((st) => {
            st.phase += dt * 2.2;
            const sx = st.xRatio * width;
            const sy = st.yRatio * height;
            const twinkle = 0.55 + Math.sin(st.phase) * 0.35;
            ctx.save();
            ctx.globalAlpha = st.lit ? 0.95 : twinkle * 0.72;
            ctx.fillStyle = st.lit ? cfg.palette.accent : '#F7F3EA';
            ctx.beginPath();
            ctx.arc(sx, sy, st.lit ? st.size * 1.45 : st.size, 0, Math.PI * 2);
            ctx.fill();

            if (st.lit) {
              const halo = ctx.createRadialGradient(sx, sy, 1, sx, sy, 18);
              halo.addColorStop(0, cfg.palette.accentSoft);
              halo.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = halo;
              ctx.beginPath();
              ctx.arc(sx, sy, 18, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          });

          // Draw 9 Vibrating Sky Harp Strings
          const topY = 82;
          const botY = height - 86;
          w.harpStrings.forEach((s) => {
            s.phase += dt * 36;
            s.amplitude *= 0.935;
            s.glow = Math.max(0, s.glow - dt * 1.15);
            if (s.cooldown > 0) s.cooldown -= 1;

            const sx = s.xRatio * width;
            const bendX = sx + Math.sin(s.phase) * s.amplitude;
            const bendY = topY + (botY - topY) * s.pluckY;

            ctx.save();
            // Soft outer glow when plucked
            if (s.glow > 0.04) {
              ctx.strokeStyle = cfg.palette.accent;
              ctx.globalAlpha = s.glow * 0.38;
              ctx.lineWidth = 7;
              ctx.beginPath();
              ctx.moveTo(sx, topY);
              ctx.quadraticCurveTo(bendX, bendY, sx, botY);
              ctx.stroke();
            }

            // Crisp luminous string
            ctx.strokeStyle =
              s.glow > 0.05 ? cfg.palette.accent : 'rgba(244, 241, 234, 0.32)';
            ctx.globalAlpha = 0.55 + s.glow * 0.45;
            ctx.lineWidth = 1.5 + s.glow * 1.2;
            ctx.beginPath();
            ctx.moveTo(sx, topY);
            ctx.quadraticCurveTo(bendX, bendY, sx, botY);
            ctx.stroke();

            // Delicate anchor pearls top & bottom
            ctx.fillStyle = cfg.palette.accent;
            ctx.globalAlpha = 0.45 + s.glow * 0.55;
            ctx.beginPath();
            ctx.arc(sx, topY, 3.5, 0, Math.PI * 2);
            ctx.arc(sx, botY, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
        } else if (currentMode === 'petals') {
          // 135 Silky Flow-Field Blossoms & Wind Ribbons
          w.flowPetals.forEach((fp) => {
            // Organic gentle ambient wind field
            const fieldAngle =
              Math.sin(fp.x * 0.004 + w.time * 0.45) +
              Math.cos(fp.y * 0.004 + w.time * 0.35);
            fp.vx += Math.cos(fieldAngle) * 0.028;
            fp.vy += Math.sin(fieldAngle) * 0.022;

            fp.vx *= 0.968;
            fp.vy *= 0.968;
            fp.x += fp.vx;
            fp.y += fp.vy;
            fp.angle += fp.vAngle + Math.hypot(fp.vx, fp.vy) * 0.015;

            // Wrap seamlessly around viewport
            if (fp.x < -20) {
              fp.x = width + 20;
              fp.trail = [];
            } else if (fp.x > width + 20) {
              fp.x = -20;
              fp.trail = [];
            }
            if (fp.y < -20) {
              fp.y = height + 20;
              fp.trail = [];
            } else if (fp.y > height + 20) {
              fp.y = -20;
              fp.trail = [];
            }

            fp.trail.push({ x: fp.x, y: fp.y });
            if (fp.trail.length > 7) fp.trail.shift();

            const col = cfg.palette.petalColors[fp.colorIdx % cfg.palette.petalColors.length];

            // Silky faint ribbon trail when moving smoothly
            if (fp.trail.length > 2 && Math.hypot(fp.vx, fp.vy) > 0.9) {
              ctx.save();
              ctx.strokeStyle = col;
              ctx.globalAlpha = 0.22;
              ctx.lineWidth = fp.size * 0.35;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(fp.trail[0].x, fp.trail[0].y);
              for (let t = 1; t < fp.trail.length; t++) {
                ctx.lineTo(fp.trail[t].x, fp.trail[t].y);
              }
              ctx.stroke();
              ctx.restore();
            }

            // Blossom petal
            ctx.save();
            ctx.translate(fp.x, fp.y);
            ctx.rotate(fp.angle);
            ctx.globalAlpha = fp.alpha;
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.ellipse(0, 0, fp.size * 0.52, fp.size, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
        }

        // 3. SHARED AMBIENT FIREFLIES
        if (currentMode !== 'sand') {
          w.fireflies.forEach((f) => {
            f.phase += dt * 1.6;
            if (
              currentMode === 'breath' &&
              (w.breathPhase === 'inhale' || w.breathHoldManual)
            ) {
              f.x += (width / 2 - f.x) * 0.004;
              f.y += (height / 2 - f.y) * 0.004;
            } else {
              f.x += f.vx + Math.sin(f.phase * 0.8) * 0.22;
              f.y += f.vy + Math.cos(f.phase * 0.6) * 0.22;
            }
            if (f.x < -10) f.x = width + 10;
            if (f.x > width + 10) f.x = -10;
            if (f.y < -10) f.y = height + 10;
            if (f.y > height + 10) f.y = -10;

            ctx.fillStyle = cfg.palette.accent;
            ctx.globalAlpha = 0.16 + (Math.sin(f.phase) * 0.5 + 0.5) * 0.52;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.globalAlpha = 1;
        }

        // 4. RELEASED THOUGHT LANTERNS (visible across EVERY mode!)
        for (let i = w.thoughtLanterns.length - 1; i >= 0; i--) {
          const tl = w.thoughtLanterns[i];
          tl.swayPhase += dt * 1.3;
          tl.x += tl.vx + Math.sin(tl.swayPhase) * 0.35;
          tl.y += tl.vy;
          if (tl.y < height * 0.26) {
            tl.alpha -= dt * 0.35;
          }
          if (tl.alpha <= 0.02 || tl.y < -80) {
            w.thoughtLanterns.splice(i, 1);
          } else {
            drawLantern(tl, cfg);
          }
        }

        // 5. LIVE WEATHER OVERLAY (Rain, Snow, Drifting Petals, Shooting Stars)
        const activeWeather = propsRef.current.weather;
        if (activeWeather !== 'none') {
          if (activeWeather === 'stars') {
            if (Math.random() < 0.015) {
              w.shootingStars.push({
                x: Math.random() * width * 0.8 + width * 0.1,
                y: Math.random() * height * 0.35 + 40,
                vx: -4.2 - Math.random() * 2.5,
                vy: 1.6 + Math.random() * 1.4,
                life: 0,
                maxLife: 45 + Math.random() * 25,
              });
            }
            for (let i = w.shootingStars.length - 1; i >= 0; i--) {
              const ss = w.shootingStars[i];
              ss.x += ss.vx;
              ss.y += ss.vy;
              ss.life += 1;
              const prog = ss.life / ss.maxLife;
              const alpha = Math.sin(prog * Math.PI) * 0.85;
              ctx.save();
              const grad = ctx.createLinearGradient(
                ss.x,
                ss.y,
                ss.x - ss.vx * 11,
                ss.y - ss.vy * 11
              );
              grad.addColorStop(0, `rgba(255, 245, 215, ${alpha})`);
              grad.addColorStop(1, 'rgba(255, 245, 215, 0)');
              ctx.strokeStyle = grad;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(ss.x, ss.y);
              ctx.lineTo(ss.x - ss.vx * 11, ss.y - ss.vy * 11);
              ctx.stroke();
              ctx.restore();
              if (ss.life >= ss.maxLife) w.shootingStars.splice(i, 1);
            }
          } else {
            w.weatherDrops.forEach((d) => {
              d.phase += dt * 1.5;
              d.x +=
                d.vx +
                (activeWeather === 'snow' || activeWeather === 'petals'
                  ? Math.sin(d.phase) * 0.45
                  : 0);
              d.y += d.vy;

              if (d.y > height + 20) {
                d.y = -20;
                d.x = Math.random() * width;
              }
              if (d.x < -20) d.x = width + 20;
              if (d.x > width + 20) d.x = -20;

              ctx.save();
              ctx.globalAlpha = d.alpha;
              if (activeWeather === 'rain') {
                ctx.strokeStyle = 'rgba(220, 242, 245, 0.55)';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(d.x, d.y);
                ctx.lineTo(d.x + d.vx * 1.6, d.y + d.size);
                ctx.stroke();
              } else if (activeWeather === 'snow') {
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
                ctx.fill();
              } else if (activeWeather === 'petals') {
                ctx.translate(d.x, d.y);
                ctx.rotate(d.phase);
                ctx.fillStyle = cfg.palette.petalColors[0];
                ctx.beginPath();
                ctx.ellipse(0, 0, d.size * 0.5, d.size, 0, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
            });
          }
        }

        // 6. SHARED RIPPLES
        for (let i = w.ripples.length - 1; i >= 0; i--) {
          const r = w.ripples[i];
          r.radius += (r.maxRadius - r.radius) * 0.055 + 0.45;
          r.alpha *= 0.962;

          ctx.save();
          ctx.strokeStyle = r.color;
          ctx.globalAlpha = Math.max(0, r.alpha);
          ctx.lineWidth = r.lineWidth;
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          if (r.alpha < 0.015 || r.radius >= r.maxRadius) {
            w.ripples.splice(i, 1);
          }
        }

        // 7. SHARED PARTICLES
        for (let i = w.particles.length - 1; i >= 0; i--) {
          const p = w.particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.985;
          p.vy = p.vy * 0.985 + (p.shape === 'petal' ? 0.015 : 0);
          p.rotation += p.vRot;
          p.alpha -= p.decay;

          if (p.alpha <= 0) {
            w.particles.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.fillStyle = p.color;

          if (p.shape === 'petal') {
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'star') {
            ctx.beginPath();
            for (let s = 0; s < 4; s++) {
              const a = (Math.PI / 2) * s;
              ctx.lineTo(Math.cos(a) * p.size, Math.sin(a) * p.size);
              ctx.lineTo(
                Math.cos(a + Math.PI / 4) * p.size * 0.35,
                Math.sin(a + Math.PI / 4) * p.size * 0.35
              );
            }
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        rafId = requestAnimationFrame(render);
      };

      rafId = requestAnimationFrame(render);

      return () => {
        cancelAnimationFrame(rafId);
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('resize', setupSize);
        soundEngine.updateSandBrush(0, false);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        aria-label="لوحة اللعب التفاعلية للاسترخاء"
        className="fixed inset-0 h-full w-full block cursor-pointer"
      />
    );
  }
);

ZenCanvas.displayName = 'ZenCanvas';
