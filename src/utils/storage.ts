import {
  CustomSavedMix,
  GratitudeEntry,
  PomodoroSettings,
  SerenityStats,
  TaskItem,
} from '../types/game';

const KEYS = {
  stats: 'naseem_stats_v2',
  mixes: 'naseem_custom_mixes_v2',
  gratitude: 'naseem_gratitude_v2',
  tasks: 'naseem_tasks_v1',
  pomodoro: 'naseem_pomodoro_v1',
};

function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDefaultStats(): SerenityStats {
  return {
    totalCalmSeconds: 0,
    totalJoyMoments: 0,
    bubblesPopped: 0,
    lotusesBloomed: 0,
    lanternsReleased: 0,
    stringsPlucked: 0,
    sandStrokes: 0,
    worriesReleased: 0,
    streakDays: 1,
    lastActiveDate: todayString(),
    unlockedMilestones: [],
  };
}

export function loadStats(): SerenityStats {
  try {
    const raw = window.localStorage.getItem(KEYS.stats);
    if (!raw) return getDefaultStats();
    const parsed = { ...getDefaultStats(), ...JSON.parse(raw) } as SerenityStats;
    const today = todayString();
    if (parsed.lastActiveDate !== today) {
      const prev = new Date(parsed.lastActiveDate);
      const curr = new Date(today);
      const diffDays = Math.round(
        (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
      );
      parsed.streakDays = diffDays === 1 ? parsed.streakDays + 1 : 1;
      parsed.lastActiveDate = today;
    }
    return parsed;
  } catch {
    return getDefaultStats();
  }
}

export function saveStats(stats: SerenityStats): void {
  try {
    window.localStorage.setItem(KEYS.stats, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadCustomMixes(): CustomSavedMix[] {
  try {
    const raw = window.localStorage.getItem(KEYS.mixes);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomMixes(mixes: CustomSavedMix[]): void {
  try {
    window.localStorage.setItem(KEYS.mixes, JSON.stringify(mixes));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGratitudeEntries(): GratitudeEntry[] {
  try {
    const raw = window.localStorage.getItem(KEYS.gratitude);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGratitudeEntries(entries: GratitudeEntry[]): void {
  try {
    window.localStorage.setItem(KEYS.gratitude, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadTasks(): TaskItem[] {
  try {
    const raw = window.localStorage.getItem(KEYS.tasks);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTasks(tasks: TaskItem[]): void {
  try {
    window.localStorage.setItem(KEYS.tasks, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors
  }
}

export function getDefaultPomodoroSettings(): PomodoroSettings {
  return {
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    completedSessions: 0,
  };
}

export function loadPomodoroSettings(): PomodoroSettings {
  try {
    const raw = window.localStorage.getItem(KEYS.pomodoro);
    if (!raw) return getDefaultPomodoroSettings();
    return { ...getDefaultPomodoroSettings(), ...JSON.parse(raw) };
  } catch {
    return getDefaultPomodoroSettings();
  }
}

export function savePomodoroSettings(settings: PomodoroSettings): void {
  try {
    window.localStorage.setItem(KEYS.pomodoro, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

