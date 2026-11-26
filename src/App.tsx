/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckSquare,
  Compass,
  Eye,
  EyeOff,
  HeartHandshake,
  Music2,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Timer,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { FocusDrawer } from './components/FocusDrawer';
import { RealmPickerModal } from './components/RealmPickerModal';
import { SerenityHubDrawer } from './components/SerenityHubDrawer';
import { SoundMixerDrawer } from './components/SoundMixerDrawer';
import { TitleOverlay } from './components/TitleOverlay';
import {
  StatEventType,
  ZenCanvas,
  ZenCanvasHandle,
} from './components/ZenCanvas';
import {
  BREATH_PATTERNS,
  CALM_MILESTONES,
  CALM_WHISPERS,
  MOOD_OPTIONS,
  PLAY_MODES,
  REALMS,
  SOUND_PRESETS,
} from './data/realms';
import {
  AmbientLayerId,
  AmbientMix,
  BinauralMode,
  BreathPatternId,
  BreathPhase,
  CustomSavedMix,
  GameState,
  GratitudeEntry,
  InstrumentId,
  MoodId,
  PlayMode,
  PomodoroPhase,
  PomodoroSettings,
  RealmId,
  ReleasedThought,
  SandTool,
  ScaleId,
  SerenityStats,
  TaskItem,
  WeatherEffect,
} from './types/game';
import {
  getDefaultStats,
  loadCustomMixes,
  loadGratitudeEntries,
  loadPomodoroSettings,
  loadStats,
  loadTasks,
  saveCustomMixes,
  saveGratitudeEntries,
  savePomodoroSettings,
  saveStats,
  saveTasks,
} from './utils/storage';

const BREATH_PHASE_LABELS: Record<BreathPhase, string> = {
  inhale: 'شهيق بطيء وعميق...',
  hold: 'احتفظ بالهدوء للحظة...',
  exhale: 'زفير ناعم... أطلق التوتر',
  rest: 'استراحة هادئة...',
};

export default function App() {
  const canvasHandleRef = useRef<ZenCanvasHandle | null>(null);

  // Core game & audio state
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [mode, setMode] = useState<PlayMode>('pond');
  const [realmId, setRealmId] = useState<RealmId>('lotus');
  const [scale, setScale] = useState<ScaleId>(REALMS.lotus.defaultScale);
  const [instrument, setInstrument] = useState<InstrumentId>('kalimba');
  const [binaural, setBinaural] = useState<BinauralMode>('off');
  const [reverbDepth, setReverbDepth] = useState<number>(0.5);
  const [ambientMix, setAmbientMix] = useState<AmbientMix>(
    REALMS.lotus.defaultMix
  );
  const [masterVolume, setMasterVolume] = useState<number>(0.78);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Mode-specific & visual atmosphere state
  const [sandTool, setSandTool] = useState<SandTool>('rake-triple');
  const [breathPattern, setBreathPattern] =
    useState<BreathPatternId>('calm-426');
  const [weather, setWeather] = useState<WeatherEffect>('none');
  const [eyeWarmth, setEyeWarmth] = useState<number>(0);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [zenFocusMode, setZenFocusMode] = useState<boolean>(false);
  const [whispersEnabled, setWhispersEnabled] = useState<boolean>(true);

  // Signals & transient UI
  const [smoothSandSignal, setSmoothSandSignal] = useState<number>(0);
  const [joyGustSignal, setJoyGustSignal] = useState<number>(0);
  const [releasedThought, setReleasedThought] =
    useState<ReleasedThought | null>(null);

  // Drawers & Modals
  const [mixerOpen, setMixerOpen] = useState<boolean>(false);
  const [serenityOpen, setSerenityOpen] = useState<boolean>(false);
  const [focusOpen, setFocusOpen] = useState<boolean>(false);
  const [realmModalOpen, setRealmModalOpen] = useState<boolean>(false);

  // Calm Timer (Sleep / Session Fade-out)
  const [timerRemainingSec, setTimerRemainingSec] = useState<number | null>(
    null
  );

  // Pomodoro & Tasks State
  const [pomoSettings, setPomoSettings] = useState<PomodoroSettings>(() =>
    loadPomodoroSettings()
  );
  const [pomoPhase, setPomoPhase] = useState<PomodoroPhase>('focus');
  const [pomoSecondsLeft, setPomoSecondsLeft] = useState<number>(
    () => loadPomodoroSettings().focusMinutes * 60
  );
  const [pomoRunning, setPomoRunning] = useState<boolean>(false);
  const [tasks, setTasks] = useState<TaskItem[]>(() => loadTasks());
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  // Session counters & persisted user data
  const [sessionJoy, setSessionJoy] = useState<number>(0);
  const [sessionSeconds, setSessionSeconds] = useState<number>(0);
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('inhale');
  const [whisper, setWhisper] = useState<string | null>(null);
  const [selectedMood, setSelectedMood] = useState<MoodId | null>(null);

  const [stats, setStats] = useState<SerenityStats>(() => loadStats());
  const [savedMixes, setSavedMixes] = useState<CustomSavedMix[]>(() =>
    loadCustomMixes()
  );
  const [gratitudeEntries, setGratitudeEntries] = useState<GratitudeEntry[]>(
    () => loadGratitudeEntries()
  );

  const whisperTimerRef = useRef<number | null>(null);
  const lastMilestoneWhisperRef = useRef<number>(0);

  const currentRealm = REALMS[realmId];
  const currentModeInfo = useMemo(
    () => PLAY_MODES.find((m) => m.id === mode) ?? PLAY_MODES[0],
    [mode]
  );

  const showWhisper = useCallback((text: string, force = false) => {
    if (!force && !whispersEnabled) return;
    setWhisper(text);
    if (whisperTimerRef.current !== null) {
      window.clearTimeout(whisperTimerRef.current);
    }
    whisperTimerRef.current = window.setTimeout(() => {
      setWhisper(null);
    }, 4400);
  }, [whispersEnabled]);

  // Persist stats & check newly unlocked calm milestones
  const updateStatsAndCheckMilestones = useCallback(
    (updater: (prev: SerenityStats) => SerenityStats, currentSavedCount?: number) => {
      setStats((prev) => {
        const next = updater(prev);
        const mixCount = currentSavedCount ?? savedMixes.length;
        const newlyUnlocked: string[] = [];

        CALM_MILESTONES.forEach((m) => {
          if (
            !next.unlockedMilestones.includes(m.id) &&
            m.check(next, mixCount)
          ) {
            newlyUnlocked.push(m.id);
          }
        });

        const finalStats =
          newlyUnlocked.length > 0
            ? {
                ...next,
                unlockedMilestones: [
                  ...next.unlockedMilestones,
                  ...newlyUnlocked,
                ],
              }
            : next;

        saveStats(finalStats);

        if (newlyUnlocked.length > 0) {
          const firstDef = CALM_MILESTONES.find(
            (m) => m.id === newlyUnlocked[0]
          );
          if (firstDef) {
            soundEngine.playGoldenBurst(0);
            showWhisper(`إنجاز هادئ جديد: ${firstDef.title}`, true);
          }
        }
        return finalStats;
      });
    },
    [savedMixes.length, showWhisper]
  );

  // Calm session timer + cumulative anti-brain-rot time tracking
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const id = window.setInterval(() => {
      setSessionSeconds((prev) => prev + 1);
      updateStatsAndCheckMilestones((s) => ({
        ...s,
        totalCalmSeconds: s.totalCalmSeconds + 1,
      }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [gameState, updateStatsAndCheckMilestones]);

  // Sleep / Calm Session Countdown Timer with Gentle Fade-Out
  useEffect(() => {
    if (timerRemainingSec === null) return;
    if (timerRemainingSec <= 0) {
      setTimerRemainingSec(null);
      setAutoPlay(false);
      soundEngine.fadeOutForTimer();
      window.setTimeout(() => {
        setIsMuted(true);
        soundEngine.setMuted(true);
      }, 4500);
      showWhisper('انتهى مؤقّت الاسترخاء بهدوء... أتمنى لك راحة عميقة', true);
      return;
    }
    const id = window.setTimeout(() => {
      setTimerRemainingSec((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [timerRemainingSec, showWhisper]);

  const getPhaseDurationSeconds = useCallback(
    (phase: PomodoroPhase, s: PomodoroSettings = pomoSettings) => {
      if (phase === 'focus') return s.focusMinutes * 60;
      if (phase === 'shortBreak') return s.shortBreakMinutes * 60;
      return s.longBreakMinutes * 60;
    },
    [pomoSettings]
  );

  const advancePomodoroPhase = useCallback(
    (completedNaturally: boolean) => {
      setPomoRunning(false);

      if (pomoPhase === 'focus') {
        const nextCompleted = completedNaturally
          ? pomoSettings.completedSessions + 1
          : pomoSettings.completedSessions;

        if (completedNaturally) {
          const updatedSettings = {
            ...pomoSettings,
            completedSessions: nextCompleted,
          };
          setPomoSettings(updatedSettings);
          savePomodoroSettings(updatedSettings);

          if (activeTaskId) {
            setTasks((prev) => {
              const updated = prev.map((t) =>
                t.id === activeTaskId
                  ? { ...t, completedPomodoros: t.completedPomodoros + 1 }
                  : t
              );
              saveTasks(updated);
              return updated;
            });
          }

          soundEngine.playGoldenBurst(0);
          soundEngine.playSingingBowl(1.12);
          showWhisper(
            'أحسنت! أتممت جلسة تركيز هادئة — حان وقت استراحة لطيفة',
            true
          );
        }

        const nextPhase: PomodoroPhase =
          completedNaturally && nextCompleted % 4 === 0
            ? 'longBreak'
            : 'shortBreak';
        setPomoPhase(nextPhase);
        setPomoSecondsLeft(getPhaseDurationSeconds(nextPhase));
      } else {
        if (completedNaturally) {
          soundEngine.playWindChimeGust();
          showWhisper('انتهت الاستراحة بهدوء — مستعد لجلسة تركيز جديدة؟', true);
        }
        setPomoPhase('focus');
        setPomoSecondsLeft(getPhaseDurationSeconds('focus'));
      }
    },
    [
      activeTaskId,
      getPhaseDurationSeconds,
      pomoPhase,
      pomoSettings,
      showWhisper,
    ]
  );

  // Pomodoro 1-second tick loop
  useEffect(() => {
    if (!pomoRunning) return;
    if (pomoSecondsLeft <= 0) {
      advancePomodoroPhase(true);
      return;
    }
    const id = window.setTimeout(() => {
      setPomoSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [pomoRunning, pomoSecondsLeft, advancePomodoroPhase]);

  const handleTogglePomoRun = useCallback(() => {
    soundEngine.init();
    setPomoRunning((prev) => {
      const next = !prev;
      if (next) {
        soundEngine.playSingingBowl(pomoPhase === 'focus' ? 1 : 1.15);
        showWhisper(
          pomoPhase === 'focus'
            ? 'بدأت جلسة التركيز الهادئ — بالتوفيق!'
            : 'بدأت الاستراحة — استرخِ واستمتع',
          true
        );
      }
      return next;
    });
  }, [pomoPhase, showWhisper]);

  const handleResetPomoPhase = useCallback(() => {
    setPomoRunning(false);
    setPomoSecondsLeft(getPhaseDurationSeconds(pomoPhase));
  }, [getPhaseDurationSeconds, pomoPhase]);

  const handleSelectPomoPhase = useCallback(
    (nextPhase: PomodoroPhase) => {
      setPomoRunning(false);
      setPomoPhase(nextPhase);
      setPomoSecondsLeft(getPhaseDurationSeconds(nextPhase));
    },
    [getPhaseDurationSeconds]
  );

  const handleUpdatePomoDuration = useCallback(
    (phase: PomodoroPhase, minutes: number) => {
      const updated: PomodoroSettings = {
        ...pomoSettings,
        focusMinutes: phase === 'focus' ? minutes : pomoSettings.focusMinutes,
        shortBreakMinutes:
          phase === 'shortBreak' ? minutes : pomoSettings.shortBreakMinutes,
        longBreakMinutes:
          phase === 'longBreak' ? minutes : pomoSettings.longBreakMinutes,
      };
      setPomoSettings(updated);
      savePomodoroSettings(updated);
      if (phase === pomoPhase) {
        setPomoRunning(false);
        setPomoSecondsLeft(minutes * 60);
      }
    },
    [pomoPhase, pomoSettings]
  );

  const handleAddTask = useCallback(
    (title: string, estimatedPomodoros: number) => {
      const newTask: TaskItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        completed: false,
        estimatedPomodoros,
        completedPomodoros: 0,
        createdAt: Date.now(),
      };
      setTasks((prev) => {
        const updated = [newTask, ...prev];
        saveTasks(updated);
        return updated;
      });
      if (!activeTaskId) {
        setActiveTaskId(newTask.id);
      }
      soundEngine.init();
      soundEngine.playWaterPluck(0, 4, true);
    },
    [activeTaskId]
  );

  const handleToggleTask = useCallback(
    (id: string) => {
      soundEngine.init();
      let justCompletedTitle: string | null = null;
      setTasks((prev) => {
        const updated = prev.map((t) => {
          if (t.id !== id) return t;
          const nextDone = !t.completed;
          if (nextDone) justCompletedTitle = t.title;
          return { ...t, completed: nextDone };
        });
        saveTasks(updated);
        return updated;
      });
      if (justCompletedTitle) {
        soundEngine.playBloomChord(0);
        setJoyGustSignal((n) => n + 1);
        showWhisper(`أنجزت: ${justCompletedTitle}`, true);
        if (activeTaskId === id) setActiveTaskId(null);
      }
    },
    [activeTaskId, showWhisper]
  );

  const handleDeleteTask = useCallback(
    (id: string) => {
      setTasks((prev) => {
        const updated = prev.filter((t) => t.id !== id);
        saveTasks(updated);
        return updated;
      });
      if (activeTaskId === id) setActiveTaskId(null);
    },
    [activeTaskId]
  );

  const handleClearCompletedTasks = useCallback(() => {
    setTasks((prev) => {
      const updated = prev.filter((t) => !t.completed);
      saveTasks(updated);
      return updated;
    });
  }, []);

  const handleSelectRealm = useCallback(
    (id: RealmId) => {
      const next = REALMS[id];
      setRealmId(id);
      setScale(next.defaultScale);
      setAmbientMix(next.defaultMix);

      if (gameState === 'PLAYING') {
        soundEngine.setScale(next.defaultScale);
        soundEngine.setAmbientMix(next.defaultMix);
        soundEngine.playSingingBowl(1);
        showWhisper(`أهلاً بك في ${next.name}`);
      }
    },
    [gameState, showWhisper]
  );

  const handleStartGame = useCallback(() => {
    soundEngine.init();
    soundEngine.setMasterVolume(masterVolume);
    soundEngine.setMuted(isMuted);
    soundEngine.setReverbDepth(reverbDepth);
    soundEngine.setScale(scale);
    soundEngine.setInstrument(instrument);
    soundEngine.setBinauralMode(binaural);
    soundEngine.setAmbientMix(ambientMix);
    soundEngine.playBloomChord(0);

    setGameState('PLAYING');
    showWhisper(currentModeInfo.shortHint, true);
  }, [
    ambientMix,
    binaural,
    currentModeInfo.shortHint,
    instrument,
    isMuted,
    masterVolume,
    reverbDepth,
    scale,
    showWhisper,
  ]);

  const handleSwitchMode = useCallback(
    (nextMode: PlayMode) => {
      setMode(nextMode);
      soundEngine.init();
      soundEngine.playWaterPluck(
        0,
        PLAY_MODES.findIndex((m) => m.id === nextMode) * 2,
        true
      );
      const info = PLAY_MODES.find((m) => m.id === nextMode);
      if (info) showWhisper(info.shortHint);
    },
    [showWhisper]
  );

  const handleChangeLayer = useCallback((layer: AmbientLayerId, value: number) => {
    soundEngine.init();
    setAmbientMix((prev) => {
      const next = { ...prev, [layer]: value };
      soundEngine.setAmbientMix(next);
      return next;
    });
  }, []);

  const handleApplyPreset = useCallback(
    (mix: AmbientMix, presetScale?: ScaleId, presetInst?: InstrumentId) => {
      soundEngine.init();
      setAmbientMix(mix);
      soundEngine.setAmbientMix(mix);
      if (presetScale) {
        setScale(presetScale);
        soundEngine.setScale(presetScale);
      }
      if (presetInst) {
        setInstrument(presetInst);
        soundEngine.setInstrument(presetInst);
      }
      soundEngine.playWindChimeGust();
    },
    []
  );

  const handleChangeMasterVolume = useCallback((vol: number) => {
    setMasterVolume(vol);
    soundEngine.setMasterVolume(vol);
  }, []);

  const handleChangeReverbDepth = useCallback((depth: number) => {
    setReverbDepth(depth);
    soundEngine.setReverbDepth(depth);
  }, []);

  const handleChangeBinaural = useCallback(
    (bMode: BinauralMode) => {
      soundEngine.init();
      setBinaural(bMode);
      soundEngine.setBinauralMode(bMode);
      if (bMode !== 'off') {
        showWhisper('موجات الاسترخاء الثنائية تعمل الآن بنعومة (يفضّل السماعات)');
      }
    },
    [showWhisper]
  );

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleSaveCustomMix = useCallback(
    (name: string) => {
      const entry: CustomSavedMix = {
        id: `${Date.now()}`,
        name,
        mix: { ...ambientMix },
        scale,
        instrument,
        createdAt: Date.now(),
      };
      const updated = [entry, ...savedMixes];
      setSavedMixes(updated);
      saveCustomMixes(updated);
      soundEngine.playBloomChord(0);
      showWhisper(`تم حفظ خلطتك الصوتية: ${name}`, true);
      updateStatsAndCheckMilestones((s) => s, updated.length);
    },
    [
      ambientMix,
      instrument,
      savedMixes,
      scale,
      showWhisper,
      updateStatsAndCheckMilestones,
    ]
  );

  const handleLoadCustomMix = useCallback(
    (saved: CustomSavedMix) => {
      handleApplyPreset(saved.mix, saved.scale, saved.instrument);
      showWhisper(`تم تشغيل خلطتك: ${saved.name}`, true);
    },
    [handleApplyPreset, showWhisper]
  );

  const handleDeleteCustomMix = useCallback(
    (id: string) => {
      const updated = savedMixes.filter((m) => m.id !== id);
      setSavedMixes(updated);
      saveCustomMixes(updated);
    },
    [savedMixes]
  );

  const handleSelectMood = useCallback(
    (mood: MoodId) => {
      setSelectedMood(mood);
      const found = MOOD_OPTIONS.find((m) => m.id === mood);
      if (!found) return;

      const targetRealm = REALMS[found.recommendedRealm];
      const preset = SOUND_PRESETS.find((p) => p.id === found.recommendedPresetId);

      setRealmId(found.recommendedRealm);
      setMode(found.recommendedMode);
      const nextMix = preset ? preset.mix : targetRealm.defaultMix;
      const nextScale = preset?.scale ?? targetRealm.defaultScale;
      const nextInst = preset?.instrument ?? instrument;

      setAmbientMix(nextMix);
      setScale(nextScale);
      setInstrument(nextInst);

      soundEngine.init();
      soundEngine.setAmbientMix(nextMix);
      soundEngine.setScale(nextScale);
      soundEngine.setInstrument(nextInst);
      soundEngine.playBloomChord(0);
      showWhisper(found.reply, true);
    },
    [instrument, showWhisper]
  );

  const handleReleaseWorry = useCallback(
    (text: string) => {
      soundEngine.init();
      setReleasedThought({ id: Date.now(), text });
      updateStatsAndCheckMilestones((s) => ({
        ...s,
        worriesReleased: s.worriesReleased + 1,
        lanternsReleased: s.lanternsReleased + 1,
      }));
      showWhisper('شاهدها تصعد وتختفي في السماء بهدوء...', true);
    },
    [showWhisper, updateStatsAndCheckMilestones]
  );

  const handleAddGratitude = useCallback(
    (text: string) => {
      const entry: GratitudeEntry = {
        id: `${Date.now()}`,
        text,
        createdAt: Date.now(),
      };
      const updated = [entry, ...gratitudeEntries].slice(0, 30);
      setGratitudeEntries(updated);
      saveGratitudeEntries(updated);
      soundEngine.playWaterPluck(0, 5, false);
    },
    [gratitudeEntries]
  );

  const handleDeleteGratitude = useCallback(
    (id: string) => {
      const updated = gratitudeEntries.filter((g) => g.id !== id);
      setGratitudeEntries(updated);
      saveGratitudeEntries(updated);
    },
    [gratitudeEntries]
  );

  const handleCaptureSnapshot = useCallback(() => {
    const dataUrl = canvasHandleRef.current?.captureSnapshot();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `naseem-${mode}-${Date.now()}.png`;
    a.click();
    soundEngine.playWaterPluck(0, 8, false);
    showWhisper('تم حفظ لوحتك الهادئة كصورة بنجاح', true);
  }, [mode, showWhisper]);

  const handleJoyMoment = useCallback(
    (points = 1, statType?: StatEventType) => {
      setSessionJoy((prev) => {
        const next = prev + points;
        const milestone = Math.floor(next / 20);
        if (milestone > lastMilestoneWhisperRef.current) {
          lastMilestoneWhisperRef.current = milestone;
          const msg = CALM_WHISPERS[(milestone - 1) % CALM_WHISPERS.length];
          showWhisper(msg);
        }
        return next;
      });

      updateStatsAndCheckMilestones((s) => ({
        ...s,
        totalJoyMoments: s.totalJoyMoments + points,
        lotusesBloomed: s.lotusesBloomed + (statType === 'lotus' ? 1 : 0),
        bubblesPopped: s.bubblesPopped + (statType === 'bubble' ? 1 : 0),
        sandStrokes: s.sandStrokes + (statType === 'sand' ? 1 : 0),
        lanternsReleased: s.lanternsReleased + (statType === 'lantern' ? 1 : 0),
        stringsPlucked: s.stringsPlucked + (statType === 'string' ? 1 : 0),
      }));
    },
    [showWhisper, updateStatsAndCheckMilestones]
  );

  const handleTriggerJoyGust = useCallback(() => {
    soundEngine.init();
    setJoyGustSignal((n) => n + 1);
  }, []);

  const handleResetStats = useCallback(() => {
    const fresh = getDefaultStats();
    setStats(fresh);
    saveStats(fresh);
    setSessionJoy(0);
    setSessionSeconds(0);
    showWhisper('تم تصفير الإحصائيات لبداية جديدة هادئة', true);
  }, [showWhisper]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMixerOpen(false);
        setSerenityOpen(false);
        setFocusOpen(false);
        setRealmModalOpen(false);
        setZenFocusMode(false);
        return;
      }
      if (gameState !== 'PLAYING') return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.key === '1') handleSwitchMode('pond');
      else if (e.key === '2') handleSwitchMode('bubbles');
      else if (e.key === '3') handleSwitchMode('sand');
      else if (e.key === '4') handleSwitchMode('breath');
      else if (e.key === '5') handleSwitchMode('harp');
      else if (e.key === '6') handleSwitchMode('petals');
      else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        handleTriggerJoyGust();
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      } else if (e.key.toLowerCase() === 'h') {
        setZenFocusMode((prev) => !prev);
      } else if (e.key.toLowerCase() === 'p') {
        setFocusOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, handleSwitchMode, handleToggleMute, handleTriggerJoyGust]);

  const formattedTime = useMemo(() => {
    const mins = Math.floor(sessionSeconds / 60);
    const secs = sessionSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [sessionSeconds]);

  const formattedTimer = useMemo(() => {
    if (timerRemainingSec === null) return null;
    const mins = Math.floor(timerRemainingSec / 60);
    const secs = timerRemainingSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [timerRemainingSec]);

  const formattedPomo = useMemo(() => {
    const mins = Math.floor(pomoSecondsLeft / 60);
    const secs = pomoSecondsLeft % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [pomoSecondsLeft]);

  const remainingTaskCount = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks]
  );

  const activeTask = useMemo(
    () => tasks.find((t) => t.id === activeTaskId) ?? null,
    [tasks, activeTaskId]
  );

  const pomoTotalSeconds = getPhaseDurationSeconds(pomoPhase);
  const isPomoActiveInBg = pomoRunning || pomoSecondsLeft < pomoTotalSeconds;

  return (
    <div className="relative h-full w-full overflow-hidden select-none text-[#F4F1EA]">
      {/* Live Interactive 60FPS Zen Canvas with Organically Blended Background Pomodoro */}
      <ZenCanvas
        ref={canvasHandleRef}
        mode={mode}
        realm={currentRealm}
        isPlaying={gameState === 'PLAYING'}
        sandTool={sandTool}
        breathPattern={breathPattern}
        weather={weather}
        autoPlay={autoPlay}
        smoothSandSignal={smoothSandSignal}
        joyGustSignal={joyGustSignal}
        releasedThought={releasedThought}
        ambientPomodoro={{
          active: isPomoActiveInBg,
          isRunning: pomoRunning,
          phase: pomoPhase,
          secondsLeft: pomoSecondsLeft,
          totalSeconds: pomoTotalSeconds,
          taskTitle: activeTask ? activeTask.title : null,
        }}
        onJoyMoment={handleJoyMoment}
        onBreathPhaseChange={(phase) => setBreathPhase(phase)}
      />

      {/* Eye-Comfort Warm Night Filter Overlay (Non-blocking) */}
      {eyeWarmth > 0.01 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 transition-opacity duration-300"
          style={{
            backgroundColor: `rgba(255, 148, 52, ${eyeWarmth * 0.42})`,
            mixBlendMode: 'multiply',
          }}
        />
      )}

      {/* Title Welcome Overlay */}
      {gameState === 'TITLE_MENU' && (
        <TitleOverlay
          selectedRealm={realmId}
          onSelectRealm={handleSelectRealm}
          onStart={handleStartGame}
        />
      )}

      {/* Zen Focus Mode Restore Button (when HUD is hidden) */}
      {gameState === 'PLAYING' && zenFocusMode && (
        <button
          type="button"
          onClick={() => setZenFocusMode(false)}
          aria-label="إظهار أدوات التحكم"
          className="fixed bottom-5 left-5 z-30 inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0B1B1C]/65 backdrop-blur-md border border-white/12 text-xs font-medium text-[#E6E0D3]/85 hover:text-white hover:bg-[#0B1B1C]/85 transition-all cursor-pointer"
        >
          <Eye className="w-4 h-4 text-[#F2C16B]" />
          <span>إظهار الواجهة</span>
        </button>
      )}

      {/* Active Play Minimalist HUD */}
      {gameState === 'PLAYING' && !zenFocusMode && (
        <>
          {/* Clean 3-Zone Top Bar */}
          <header className="fixed top-0 inset-x-0 z-20 flex items-center justify-between gap-4 sm:gap-8 h-14 px-4 sm:px-6 bg-[#0B1B1C]/58 backdrop-blur-md border-b border-white/8">
            {/* Zone 1: Brand Wordmark */}
            <button
              type="button"
              onClick={() => setGameState('TITLE_MENU')}
              className="font-display text-2xl font-bold tracking-tight text-[#F7F3EA] hover:text-[#F2C16B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="العودة للشاشة الرئيسية"
            >
              نَسِيم
            </button>

            {/* Zone 2: Clean Single-Line Mode Links */}
            <nav
              aria-label="أوضاع اللعب"
              className="flex items-center gap-1 sm:gap-5 overflow-x-auto no-scrollbar"
            >
              {PLAY_MODES.map((m) => {
                const active = m.id === mode;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSwitchMode(m.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative px-2 sm:px-1 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'text-[#F2C16B]'
                        : 'text-[#E6E0D3]/75 hover:text-[#F7F3EA]'
                    }`}
                  >
                    <span>{m.label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-1 bottom-0.5 h-[2px] rounded-full bg-[#F2C16B]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Single Primary Action */}
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => setMixerOpen(true)}
                className="inline-flex items-center gap-2 min-h-[38px] px-3.5 sm:px-4 py-1.5 rounded-lg bg-[#F2C16B] text-[#102324] text-xs sm:text-sm font-bold hover:bg-[#F7CF84] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>الأصوات</span>
              </button>
            </div>
          </header>

          {/* Gentle Poetic Whisper Toast (Non-Blocking) */}
          <div
            aria-live="polite"
            className="pointer-events-none fixed top-20 inset-x-0 z-10 flex justify-center px-4"
          >
            <div
              className={`max-w-lg text-center px-5 py-2.5 rounded-xl bg-[#0D2021]/72 backdrop-blur-md border border-white/10 text-sm text-[#F7F3EA]/92 transition-all duration-500 ${
                whisper
                  ? 'opacity-100 translate-y-0'
                  : 'opacity-0 -translate-y-2'
              }`}
            >
              {whisper ?? ''}
            </div>
          </div>

          {/* Subtle Mode-Contextual Bottom Bar */}
          <div className="pointer-events-none fixed bottom-0 inset-x-0 z-20 flex items-end justify-between gap-2 sm:gap-3 px-3 sm:px-6 pb-4 sm:pb-5">
            {/* Right (RTL start): Quiet Unboxed Serenity Metadata */}
            <div className="pointer-events-auto hidden lg:flex items-center gap-2.5 text-xs text-[#E6E0D3]/72 bg-[#0B1B1C]/52 backdrop-blur-md px-3.5 py-2 rounded-lg border border-white/8 whitespace-nowrap">
              <span>{currentRealm.name}</span>
              <span aria-hidden="true">·</span>
              <span>
                البهجة{' '}
                <strong className="font-mono tabular-nums text-[#F2C16B] font-medium">
                  {sessionJoy}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formattedTime}</span>
              {formattedTimer && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[#AEE8DF]">
                    مؤقّت {formattedTimer}
                  </span>
                </>
              )}
            </div>

            {/* Center: Context-Aware Play Controls */}
            <div className="pointer-events-auto mx-auto lg:mx-0 flex items-center gap-1 bg-[#0B1B1C]/62 backdrop-blur-md p-1.5 rounded-xl border border-white/10 overflow-x-auto max-w-full">
              {mode === 'sand' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSandTool('rake-triple')}
                    className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      sandTool === 'rake-triple'
                        ? 'bg-[#F2C16B]/22 text-[#F2C16B]'
                        : 'text-[#E6E0D3]/80 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    مشط ثلاثي
                  </button>
                  <button
                    type="button"
                    onClick={() => setSandTool('rake-fine')}
                    className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      sandTool === 'rake-fine'
                        ? 'bg-[#F2C16B]/22 text-[#F2C16B]'
                        : 'text-[#E6E0D3]/80 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    خط ناعم
                  </button>
                  <button
                    type="button"
                    onClick={() => setSandTool('stone')}
                    className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      sandTool === 'stone'
                        ? 'bg-[#F2C16B]/22 text-[#F2C16B]'
                        : 'text-[#E6E0D3]/80 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    وضع حصى
                  </button>
                  <span className="w-px h-5 bg-white/12 mx-0.5" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setSmoothSandSignal((n) => n + 1)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium text-[#AEE8DF] hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Waves className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>تنعيم الرمل</span>
                  </button>
                </>
              ) : mode === 'breath' ? (
                <div className="flex items-center gap-1.5 px-1.5">
                  <span className="text-xs font-medium text-[#F7F3EA] px-2 whitespace-nowrap">
                    {BREATH_PHASE_LABELS[breathPhase]}
                  </span>
                  <span className="w-px h-4 bg-white/14" aria-hidden="true" />
                  {BREATH_PATTERNS.map((bp) => (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => {
                        setBreathPattern(bp.id);
                        showWhisper(`${bp.label} — ${bp.detail}`);
                      }}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        breathPattern === bp.id
                          ? 'bg-[#F2C16B]/22 text-[#F2C16B]'
                          : 'text-[#E6E0D3]/75 hover:text-white hover:bg-white/8'
                      }`}
                    >
                      {bp.id === 'calm-426'
                        ? '4-2-6'
                        : bp.id === 'relax-478'
                          ? '4-7-8'
                          : bp.id === 'box-4444'
                            ? 'صندوق'
                            : 'حر'}
                    </button>
                  ))}
                </div>
              ) : mode === 'harp' ? (
                <>
                  <button
                    type="button"
                    onClick={() => canvasHandleRef.current?.strumAllStrings()}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium text-[#F7F3EA] hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Music2 className="w-4 h-4 text-[#F2C16B]" aria-hidden="true" />
                    <span>عزف الأوتار كلها</span>
                  </button>
                  <span className="w-px h-5 bg-white/12 mx-0.5" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => canvasHandleRef.current?.clearConstellations()}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#E6E0D3]/80 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>مسح الكوكبة</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleTriggerJoyGust}
                  className="inline-flex items-center gap-2 min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium text-[#F7F3EA] hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#F2C16B]" aria-hidden="true" />
                  <span>
                    {mode === 'petals' ? 'دوّامة بتلات ونسيم' : 'نسمة بهجة وأجراس'}
                  </span>
                </button>
              )}
            </div>

            {/* Left (RTL end): Unified Utility Actions */}
            <div className="pointer-events-auto flex items-center gap-1 bg-[#0B1B1C]/62 backdrop-blur-md p-1.5 rounded-xl border border-white/10 shrink-0">
              <button
                type="button"
                onClick={handleTogglePomoRun}
                aria-label={
                  pomoRunning
                    ? 'إيقاف البومودورو مؤقتاً'
                    : 'تشغيل جلسة البومودورو في الخلفية'
                }
                title={
                  pomoRunning
                    ? 'إيقاف البومودورو مؤقتاً'
                    : 'بدء البومودورو في الخلفية'
                }
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  pomoRunning
                    ? 'bg-[#F2C16B]/20 text-[#F2C16B]'
                    : 'text-[#F7F3EA] hover:bg-white/10'
                }`}
              >
                <Timer className="w-4 h-4 text-[#F2C16B]" aria-hidden="true" />
                {isPomoActiveInBg ? (
                  <span className="font-mono tabular-nums font-medium">
                    {formattedPomo}
                  </span>
                ) : (
                  <span className="hidden md:inline">ابدأ بومودورو</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setFocusOpen(true)}
                aria-label="قائمة المهام وإعدادات البومودورو"
                title="المهام وإعدادات البومودورو (P)"
                className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium text-[#F7F3EA] hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                <CheckSquare
                  className="w-4 h-4 text-[#F2C16B]"
                  aria-hidden="true"
                />
                <span className="hidden md:inline">
                  المهام
                  {remainingTaskCount > 0 ? ` (${remainingTaskCount})` : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSerenityOpen(true)}
                aria-label="مساحة السكينة والمزاج والمؤقت"
                title="مساحة السكينة والمزاج والمؤقت"
                className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium text-[#F7F3EA] hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                <HeartHandshake
                  className="w-4 h-4 text-[#F2C16B]"
                  aria-hidden="true"
                />
                <span className="hidden md:inline">السكينة</span>
              </button>

              <button
                type="button"
                onClick={() => setRealmModalOpen(true)}
                aria-label="تغيير العالم"
                title="تغيير العالم"
                className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#E6E0D3]/85 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#F2C16B]" aria-hidden="true" />
                <span className="hidden xl:inline">العوالم</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAutoPlay((prev) => {
                    const next = !prev;
                    if (next) {
                      soundEngine.init();
                      showWhisper('تم تفعيل العزف التلقائي — استرخِ واستمتع بالمشاهدة');
                    } else {
                      showWhisper('تم إيقاف العزف التلقائي');
                    }
                    return next;
                  });
                }}
                aria-pressed={autoPlay}
                aria-label="عزف تلقائي تأملي"
                title="عزف تلقائي تأملي"
                className={`flex items-center justify-center w-[38px] h-[38px] rounded-lg transition-colors cursor-pointer ${
                  autoPlay
                    ? 'bg-[#F2C16B]/22 text-[#F2C16B]'
                    : 'text-[#E6E0D3]/85 hover:text-white hover:bg-white/10'
                }`}
              >
                {autoPlay ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={handleCaptureSnapshot}
                aria-label="حفظ صورة للوحة"
                title="التقاط وحفظ صورة للوحة"
                className="hidden sm:flex items-center justify-center w-[38px] h-[38px] rounded-lg text-[#E6E0D3]/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setZenFocusMode(true)}
                aria-label="إخفاء الواجهة للتركيز الكامل"
                title="إخفاء الواجهة (H)"
                className="hidden sm:flex items-center justify-center w-[38px] h-[38px] rounded-lg text-[#E6E0D3]/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <EyeOff className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
                title={isMuted ? 'تشغيل الصوت (M)' : 'كتم الصوت (M)'}
                className="flex items-center justify-center w-[38px] h-[38px] rounded-lg text-[#E6E0D3]/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-[#E89B87]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#F2C16B]" />
                )}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Slide-over Soundscape Studio Drawer */}
      <SoundMixerDrawer
        open={mixerOpen}
        onClose={() => setMixerOpen(false)}
        mix={ambientMix}
        onChangeLayer={handleChangeLayer}
        onApplyPreset={handleApplyPreset}
        scale={scale}
        onChangeScale={setScale}
        instrument={instrument}
        onChangeInstrument={setInstrument}
        binaural={binaural}
        onChangeBinaural={handleChangeBinaural}
        reverbDepth={reverbDepth}
        onChangeReverbDepth={handleChangeReverbDepth}
        masterVolume={masterVolume}
        onChangeMasterVolume={handleChangeMasterVolume}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onTriggerJoyGust={handleTriggerJoyGust}
        savedMixes={savedMixes}
        onSaveMix={handleSaveCustomMix}
        onLoadMix={handleLoadCustomMix}
        onDeleteMix={handleDeleteCustomMix}
      />

      {/* Slide-over Serenity Hub Drawer (Mood, Release Lantern, Gratitude, Timer, Weather, Milestones, Stats) */}
      <SerenityHubDrawer
        open={serenityOpen}
        onClose={() => setSerenityOpen(false)}
        selectedMood={selectedMood}
        onSelectMood={handleSelectMood}
        gratitudeEntries={gratitudeEntries}
        onAddGratitude={handleAddGratitude}
        onDeleteGratitude={handleDeleteGratitude}
        onReleaseWorry={handleReleaseWorry}
        timerRemainingSec={timerRemainingSec}
        onStartTimer={(mins) => {
          setTimerRemainingSec(mins * 60);
          showWhisper(`تم تشغيل مؤقّت الاسترخاء لمدة ${mins} دقائق`, true);
        }}
        onCancelTimer={() => {
          setTimerRemainingSec(null);
          showWhisper('تم إلغاء المؤقّت', true);
        }}
        weather={weather}
        onChangeWeather={setWeather}
        eyeWarmth={eyeWarmth}
        onChangeEyeWarmth={setEyeWarmth}
        whispersEnabled={whispersEnabled}
        onToggleWhispers={() => setWhispersEnabled((p) => !p)}
        onRequestInstantWhisper={() => {
          const randomMsg =
            CALM_WHISPERS[Math.floor(Math.random() * CALM_WHISPERS.length)];
          soundEngine.playWaterPluck(0, 6, true);
          showWhisper(randomMsg, true);
        }}
        stats={stats}
        savedMixCount={savedMixes.length}
        onResetStats={handleResetStats}
      />

      {/* Slide-over Pomodoro & Tasks Focus Drawer */}
      <FocusDrawer
        open={focusOpen}
        onClose={() => setFocusOpen(false)}
        phase={pomoPhase}
        secondsLeft={pomoSecondsLeft}
        totalPhaseSeconds={getPhaseDurationSeconds(pomoPhase)}
        isRunning={pomoRunning}
        settings={pomoSettings}
        onToggleRun={handleTogglePomoRun}
        onResetPhase={handleResetPomoPhase}
        onSkipPhase={() => advancePomodoroPhase(false)}
        onSelectPhase={handleSelectPomoPhase}
        onUpdateDuration={handleUpdatePomoDuration}
        tasks={tasks}
        activeTaskId={activeTaskId}
        onAddTask={handleAddTask}
        onToggleTask={handleToggleTask}
        onDeleteTask={handleDeleteTask}
        onSelectActiveTask={setActiveTaskId}
        onClearCompletedTasks={handleClearCompletedTasks}
      />

      {/* Painterly Realm Picker Modal */}
      <RealmPickerModal
        open={realmModalOpen}
        currentRealm={realmId}
        onSelect={handleSelectRealm}
        onClose={() => setRealmModalOpen(false)}
      />
    </div>
  );
}
