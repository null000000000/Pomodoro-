import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Pause,
  Pin,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react';
import { PomodoroPhase, PomodoroSettings, TaskItem } from '../types/game';

interface FocusDrawerProps {
  open: boolean;
  onClose: () => void;
  // Pomodoro state
  phase: PomodoroPhase;
  secondsLeft: number;
  totalPhaseSeconds: number;
  isRunning: boolean;
  settings: PomodoroSettings;
  onToggleRun: () => void;
  onResetPhase: () => void;
  onSkipPhase: () => void;
  onSelectPhase: (phase: PomodoroPhase) => void;
  onUpdateDuration: (phase: PomodoroPhase, minutes: number) => void;
  // Tasks state
  tasks: TaskItem[];
  activeTaskId: string | null;
  onAddTask: (title: string, estimatedPomodoros: number) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onSelectActiveTask: (id: string | null) => void;
  onClearCompletedTasks: () => void;
}

type TaskFilter = 'all' | 'active' | 'done';

const PHASE_META: Record<
  PomodoroPhase,
  { label: string; subtitle: string; presets: number[] }
> = {
  focus: {
    label: 'تركيز هادئ',
    subtitle: 'جلسة عمل عميق مع أصوات الطبيعة',
    presets: [15, 25, 45, 50],
  },
  shortBreak: {
    label: 'استراحة قصيرة',
    subtitle: 'ارح عينيك وفرقع بعض الفقاعات أو تنفّس بعمق',
    presets: [5, 10],
  },
  longBreak: {
    label: 'استراحة طويلة',
    subtitle: 'مكافأة جميلة بعد إنجاز 4 جلسات تركيز',
    presets: [15, 20, 30],
  },
};

export const FocusDrawer: React.FC<FocusDrawerProps> = ({
  open,
  onClose,
  phase,
  secondsLeft,
  totalPhaseSeconds,
  isRunning,
  settings,
  onToggleRun,
  onResetPhase,
  onSkipPhase,
  onSelectPhase,
  onUpdateDuration,
  tasks,
  activeTaskId,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onSelectActiveTask,
  onClearCompletedTasks,
}) => {
  const [taskInput, setTaskInput] = useState('');
  const [estPomodoros, setEstPomodoros] = useState(1);
  const [filter, setFilter] = useState<TaskFilter>('all');

  const activeTask = useMemo(
    () => tasks.find((t) => t.id === activeTaskId) ?? null,
    [tasks, activeTaskId]
  );

  const filteredTasks = useMemo(() => {
    if (filter === 'active') return tasks.filter((t) => !t.completed);
    if (filter === 'done') return tasks.filter((t) => t.completed);
    return tasks;
  }, [tasks, filter]);

  const completedCount = useMemo(
    () => tasks.filter((t) => t.completed).length,
    [tasks]
  );

  if (!open) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timeText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const progress =
    totalPhaseSeconds > 0
      ? Math.min(1, Math.max(0, 1 - secondsLeft / totalPhaseSeconds))
      : 0;
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const currentPhaseMinutes =
    phase === 'focus'
      ? settings.focusMinutes
      : phase === 'shortBreak'
        ? settings.shortBreakMinutes
        : settings.longBreakMinutes;

  const handleSubmitTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = taskInput.trim();
    if (!trimmed) return;
    onAddTask(trimmed, estPomodoros);
    setTaskInput('');
    setEstPomodoros(1);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-start bg-black/35 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="مؤقّت البومودورو والمهام"
        onClick={(e) => e.stopPropagation()}
        className="relative h-full w-full max-w-[430px] bg-[#0F2324]/96 border-l border-white/12 text-[#F4F1EA] shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#F7F3EA]">
              البومودورو والمهام
            </h2>
            <p className="text-xs text-[#E6E0D3]/65 mt-0.5">
              أنجز مهامك بهدوء · جلسات مكتملة:{' '}
              <span className="font-mono tabular-nums text-[#F2C16B]">
                {settings.completedSessions}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق لوحة البومودورو والمهام"
            className="flex items-center justify-center w-10 h-10 rounded-lg text-[#E6E0D3]/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto zen-scroll px-6 py-5 space-y-6">
          {/* POMODORO SECTION */}
          <section className="space-y-4">
            {/* Phase Segmented Switch */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-white/6 border border-white/8">
              {(['focus', 'shortBreak', 'longBreak'] as PomodoroPhase[]).map(
                (p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onSelectPhase(p)}
                    className={`min-h-[36px] px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      phase === p
                        ? 'bg-[#F2C16B] text-[#102324] font-bold'
                        : 'text-[#E6E0D3]/78 hover:text-white'
                    }`}
                  >
                    {PHASE_META[p].label}
                  </button>
                )
              )}
            </div>

            {/* Circular Timer Ring */}
            <div className="flex flex-col items-center py-2">
              <div className="relative flex items-center justify-center w-48 h-48">
                <svg
                  className="w-full h-full -rotate-90"
                  viewBox="0 0 180 180"
                  aria-hidden="true"
                >
                  <circle
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke="rgba(244, 241, 234, 0.1)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke={phase === 'focus' ? '#F2C16B' : '#A9E5B5'}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-[stroke-dashoffset] duration-500 ease-out"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                  <span className="font-mono tabular-nums text-4xl font-medium tracking-tight text-[#F7F3EA]">
                    {timeText}
                  </span>
                  <span className="text-xs text-[#E6E0D3]/68 mt-1">
                    {PHASE_META[phase].label}
                  </span>
                </div>
              </div>

              {/* Active Focused Task Anchor */}
              {activeTask ? (
                <div className="mt-1 text-center max-w-full px-3">
                  <div className="text-[11px] text-[#E6E0D3]/55">
                    المهمة الحالية
                  </div>
                  <div className="text-sm font-medium text-[#F2C16B] truncate max-w-[300px]">
                    {activeTask.title}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#E6E0D3]/60 text-center mt-1 max-w-xs">
                  {PHASE_META[phase].subtitle}
                </p>
              )}

              {/* Primary Timer Controls */}
              <div className="flex items-center justify-center gap-2.5 mt-4">
                <button
                  type="button"
                  onClick={onResetPhase}
                  aria-label="إعادة ضبط المؤقّت"
                  title="إعادة الضبط"
                  className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/7 hover:bg-white/14 text-[#E6E0D3] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onToggleRun}
                  className="inline-flex items-center justify-center gap-2 min-w-[132px] min-h-[44px] px-6 py-2.5 rounded-xl bg-[#F2C16B] text-[#102324] text-sm font-bold hover:bg-[#F7CF84] active:scale-[0.985] transition-all whitespace-nowrap cursor-pointer"
                >
                  {isRunning ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>إيقاف مؤقت</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>ابدأ الجلسة</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onSkipPhase}
                  aria-label="الانتقال للمرحلة التالية"
                  title="المرحلة التالية"
                  className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/7 hover:bg-white/14 text-[#E6E0D3] transition-colors cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Duration Presets for Active Phase */}
              <div className="flex items-center justify-center gap-1.5 mt-4">
                <span className="text-[11px] text-[#E6E0D3]/55 ml-1">
                  المدة:
                </span>
                {PHASE_META[phase].presets.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onUpdateDuration(phase, m)}
                    className={`min-h-[30px] px-2.5 rounded-md text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                      currentPhaseMinutes === m
                        ? 'bg-[#F2C16B]/22 text-[#F2C16B] font-medium'
                        : 'bg-white/5 text-[#E6E0D3]/70 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {m}د
                  </button>
                ))}
              </div>
            </div>
          </section>

          <hr className="border-white/10" />

          {/* TASKS SECTION */}
          <section className="space-y-4 pb-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-medium text-[#F7F3EA]">
                قائمة المهام
              </h3>
              <span className="text-xs text-[#E6E0D3]/60 font-mono tabular-nums">
                {completedCount} / {tasks.length} مكتمل
              </span>
            </div>

            {/* Add Task Form */}
            <form onSubmit={handleSubmitTask} className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={taskInput}
                  onChange={(e) => setTaskInput(e.target.value)}
                  placeholder="أضف مهمة جديدة لإنجازها بهدوء..."
                  maxLength={90}
                  className="flex-1 min-h-[42px] px-3.5 rounded-lg bg-white/8 border border-white/12 text-sm text-[#F7F3EA] placeholder:text-[#E6E0D3]/42 focus:border-[#F2C16B] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!taskInput.trim()}
                  aria-label="إضافة المهمة"
                  className="inline-flex items-center justify-center gap-1 min-h-[42px] px-4 rounded-lg bg-[#F2C16B] text-[#102324] text-xs font-bold hover:bg-[#F7CF84] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة</span>
                </button>
              </div>

              {/* Estimated Pomodoro Sessions Picker */}
              <div className="flex items-center justify-between text-xs text-[#E6E0D3]/65 px-0.5">
                <span>عدد جلسات البومودورو المتوقعة:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setEstPomodoros(num)}
                      className={`w-7 h-7 rounded-md font-mono tabular-nums text-xs transition-colors cursor-pointer ${
                        estPomodoros === num
                          ? 'bg-[#F2C16B]/22 text-[#F2C16B] font-bold'
                          : 'bg-white/5 text-[#E6E0D3]/70 hover:bg-white/10'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            </form>

            {/* Filter Tabs & Clear Completed */}
            {tasks.length > 0 && (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/5 border border-white/8">
                  {(
                    [
                      { id: 'all', label: 'الكل' },
                      { id: 'active', label: 'الحالية' },
                      { id: 'done', label: 'المكتملة' },
                    ] as { id: TaskFilter; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilter(f.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        filter === f.id
                          ? 'bg-white/14 text-[#F7F3EA]'
                          : 'text-[#E6E0D3]/65 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {completedCount > 0 && (
                  <button
                    type="button"
                    onClick={onClearCompletedTasks}
                    className="text-xs text-[#E6E0D3]/58 hover:text-[#E89B87] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    مسح المكتملة
                  </button>
                )}
              </div>
            )}

            {/* Task Items List */}
            {filteredTasks.length === 0 ? (
              <div className="py-8 text-center space-y-1.5">
                <p className="text-sm text-[#E6E0D3]/72">
                  {tasks.length === 0
                    ? 'لا توجد مهام بعد'
                    : 'لا توجد مهام في هذا القسم'}
                </p>
                <p className="text-xs text-[#E6E0D3]/48">
                  اكتب مهمة واحدة صغيرة وابدأ جلسة تركيز هادئة
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {filteredTasks.map((task) => {
                  const isPinned = task.id === activeTaskId;
                  return (
                    <li
                      key={task.id}
                      className={`flex items-start justify-between gap-2.5 p-3 rounded-xl border transition-colors ${
                        isPinned
                          ? 'bg-[#F2C16B]/12 border-[#F2C16B]/50'
                          : 'bg-white/5 border-white/8'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        aria-label={
                          task.completed
                            ? `إلغاء إكمال ${task.title}`
                            : `إكمال ${task.title}`
                        }
                        className="mt-0.5 text-[#F2C16B] hover:scale-105 transition-transform shrink-0 cursor-pointer"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-[#A9E5B5]" />
                        ) : (
                          <Circle className="w-5 h-5 text-[#E6E0D3]/45 hover:text-[#F2C16B]" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div
                          className={`text-sm leading-snug break-words ${
                            task.completed
                              ? 'line-through text-[#E6E0D3]/45'
                              : 'text-[#F7F3EA]'
                          }`}
                        >
                          {task.title}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-[#E6E0D3]/58">
                          <span className="font-mono tabular-nums">
                            {task.completedPomodoros} / {task.estimatedPomodoros}{' '}
                            جلسة
                          </span>
                          {isPinned && !task.completed && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#F2C16B]">قيد التركيز</span>
                            </>
                          )}
                          {task.completed && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-0.5 text-[#A9E5B5]">
                                <Check className="w-3 h-3" />
                                <span>تمت</span>
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {!task.completed && (
                          <button
                            type="button"
                            onClick={() =>
                              onSelectActiveTask(isPinned ? null : task.id)
                            }
                            aria-label={
                              isPinned
                                ? 'إلغاء تثبيت المهمة'
                                : 'التركيز على هذه المهمة'
                            }
                            title={
                              isPinned
                                ? 'إلغاء التثبيت'
                                : 'اجعلها المهمة الحالية للتركيز'
                            }
                            className={`flex items-center justify-center w-8 h-8 rounded-lg transition-colors cursor-pointer ${
                              isPinned
                                ? 'bg-[#F2C16B] text-[#102324]'
                                : 'text-[#E6E0D3]/55 hover:text-[#F2C16B] hover:bg-white/8'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={`حذف ${task.title}`}
                          className="flex items-center justify-center w-8 h-8 rounded-lg text-[#E6E0D3]/45 hover:text-[#E89B87] hover:bg-white/8 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
};
