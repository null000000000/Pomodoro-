export type GameState = 'TITLE_MENU' | 'PLAYING';

export type PlayMode = 'pond' | 'bubbles' | 'sand' | 'breath' | 'harp' | 'petals';

export type RealmId = 'lotus' | 'lantern' | 'rainforest' | 'jasmine';

export type ScaleId = 'pentatonic' | 'hirajoshi' | 'lydian' | 'warmdream';

export type InstrumentId = 'kalimba' | 'harp' | 'marimba' | 'crystal' | 'piano';

export type BinauralMode = 'off' | 'alpha' | 'theta' | 'delta';

export type WeatherEffect = 'none' | 'rain' | 'snow' | 'petals' | 'stars';

export type BreathPatternId = 'calm-426' | 'relax-478' | 'box-4444' | 'manual';

export type AmbientLayerId =
  | 'rain'
  | 'waves'
  | 'wind'
  | 'birds'
  | 'drone'
  | 'fire'
  | 'flute'
  | 'crickets';

export type SandTool = 'rake-fine' | 'rake-triple' | 'stone';

export type BreathPhase = 'inhale' | 'hold' | 'exhale' | 'rest';

export type MoodId = 'stressed' | 'bored' | 'distracted' | 'calm' | 'joyful';

export type AmbientMix = Record<AmbientLayerId, number>;

export interface RealmConfig {
  id: RealmId;
  name: string;
  subtitle: string;
  imagePath: string;
  fallbackGradient: string;
  defaultScale: ScaleId;
  defaultMix: AmbientMix;
  palette: {
    bgTop: string;
    bgBottom: string;
    surface: string;
    accent: string;
    accentSoft: string;
    secondary: string;
    petalColors: string[];
    bubbleTint: string;
    sandBase: string;
    sandLight: string;
    sandShadow: string;
    lanternCore: string;
    lanternGlow: string;
  };
}

export interface SoundPreset {
  id: string;
  name: string;
  description: string;
  mix: AmbientMix;
  scale?: ScaleId;
  instrument?: InstrumentId;
}

export interface CustomSavedMix {
  id: string;
  name: string;
  mix: AmbientMix;
  scale: ScaleId;
  instrument: InstrumentId;
  createdAt: number;
}

export interface ModeInfo {
  id: PlayMode;
  label: string;
  shortHint: string;
}

export interface BreathPatternConfig {
  id: BreathPatternId;
  label: string;
  detail: string;
  inhale: number;
  hold: number;
  exhale: number;
  rest: number;
}

export interface GratitudeEntry {
  id: string;
  text: string;
  createdAt: number;
}

export interface SerenityStats {
  totalCalmSeconds: number;
  totalJoyMoments: number;
  bubblesPopped: number;
  lotusesBloomed: number;
  lanternsReleased: number;
  stringsPlucked: number;
  sandStrokes: number;
  worriesReleased: number;
  streakDays: number;
  lastActiveDate: string;
  unlockedMilestones: string[];
}

export interface MilestoneDef {
  id: string;
  title: string;
  description: string;
  check: (stats: SerenityStats, savedMixCount: number) => boolean;
}

export interface ReleasedThought {
  id: number;
  text: string;
}

export type PomodoroPhase = 'focus' | 'shortBreak' | 'longBreak';

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  completedSessions: number;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  estimatedPomodoros: number;
  completedPomodoros: number;
  createdAt: number;
}

