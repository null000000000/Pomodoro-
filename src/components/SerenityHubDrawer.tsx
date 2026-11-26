import React, { useState } from 'react';
import {
  Award,
  Check,
  CloudSnow,
  Eye,
  Heart,
  MessageCircleHeart,
  RotateCcw,
  Send,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import {
  CALM_MILESTONES,
  MOOD_OPTIONS,
  WEATHER_OPTIONS,
} from '../data/realms';
import {
  GratitudeEntry,
  MoodId,
  SerenityStats,
  WeatherEffect,
} from '../types/game';

interface SerenityHubDrawerProps {
  open: boolean;
  onClose: () => void;
  // Mood check-in
  selectedMood: MoodId | null;
  onSelectMood: (mood: MoodId) => void;
  // Gratitude & Release Worry
  gratitudeEntries: GratitudeEntry[];
  onAddGratitude: (text: string) => void;
  onDeleteGratitude: (id: string) => void;
  onReleaseWorry: (text: string) => void;
  // Sleep / Calm Timer
  timerRemainingSec: number | null;
  onStartTimer: (minutes: number) => void;
  onCancelTimer: () => void;
  // Atmosphere & Comfort
  weather: WeatherEffect;
  onChangeWeather: (w: WeatherEffect) => void;
  eyeWarmth: number;
  onChangeEyeWarmth: (val: number) => void;
  whispersEnabled: boolean;
  onToggleWhispers: () => void;
  onRequestInstantWhisper: () => void;
  // Stats & Milestones
  stats: SerenityStats;
  savedMixCount: number;
  onResetStats: () => void;
}

type HubTab = 'mood' | 'atmosphere' | 'milestones' | 'stats';

export const SerenityHubDrawer: React.FC<SerenityHubDrawerProps> = ({
  open,
  onClose,
  selectedMood,
  onSelectMood,
  gratitudeEntries,
  onAddGratitude,
  onDeleteGratitude,
  onReleaseWorry,
  timerRemainingSec,
  onStartTimer,
  onCancelTimer,
  weather,
  onChangeWeather,
  eyeWarmth,
  onChangeEyeWarmth,
  whispersEnabled,
  onToggleWhispers,
  onRequestInstantWhisper,
  stats,
  savedMixCount,
  onResetStats,
}) => {
  const [tab, setTab] = useState<HubTab>('mood');
  const [worryInput, setWorryInput] = useState('');
  const [gratitudeInput, setGratitudeInput] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const activeMoodObj = MOOD_OPTIONS.find((m) => m.id === selectedMood);

  const handleReleaseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = worryInput.trim();
    if (!t) return;
    onReleaseWorry(t);
    setWorryInput('');
    onClose();
  };

  const handleGratitudeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = gratitudeInput.trim();
    if (!t) return;
    onAddGratitude(t);
    setGratitudeInput('');
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const unlockedCount = CALM_MILESTONES.filter(
    (m) =>
      stats.unlockedMilestones.includes(m.id) || m.check(stats, savedMixCount)
  ).length;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-start bg-black/35 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="مساحة السكينة والعناية بالذهن"
        onClick={(e) => e.stopPropagation()}
        className="relative h-full w-full max-w-[420px] bg-[#0F2324]/96 border-l border-white/12 text-[#F4F1EA] shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#F7F3EA]">
              مساحة السكينة
            </h2>
            <p className="text-xs text-[#E6E0D3]/65 mt-0.5">
              أدوات لطيفة لراحة بالك بعيداً عن التشتت
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق مساحة السكينة"
            className="flex items-center justify-center w-10 h-10 rounded-lg text-[#E6E0D3]/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Clean Tabs */}
        <div className="px-6 pt-4 pb-2 shrink-0">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-white/6 border border-white/8">
            {[
              { id: 'mood' as HubTab, label: 'المزاج' },
              { id: 'atmosphere' as HubTab, label: 'المؤقّت' },
              { id: 'milestones' as HubTab, label: 'الإنجازات' },
              { id: 'stats' as HubTab, label: 'رحلتي' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`min-h-[36px] px-1.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#F2C16B] text-[#102324] font-bold'
                    : 'text-[#E6E0D3]/78 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto zen-scroll px-6 py-4 space-y-6">
          {tab === 'mood' && (
            <>
              {/* Mood Check-in */}
              <section>
                <h3 className="text-sm font-medium text-[#F4F1EA] mb-1">
                  كيف تشعر الآن؟
                </h3>
                <p className="text-xs text-[#E6E0D3]/60 mb-3">
                  اختر شعورك وسنضبط لك الأجواء والوضع الأنسب فوراً
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {MOOD_OPTIONS.map((m) => {
                    const active = selectedMood === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onSelectMood(m.id)}
                        className={`min-h-[42px] px-3 py-2 rounded-lg text-sm font-medium border text-right transition-all cursor-pointer ${
                          active
                            ? 'bg-[#F2C16B]/18 border-[#F2C16B] text-[#F7F3EA]'
                            : 'bg-white/5 border-white/8 text-[#E6E0D3]/85 hover:bg-white/10'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
                {activeMoodObj && (
                  <p className="mt-3 text-xs text-[#F2C16B]/92 leading-relaxed">
                    {activeMoodObj.reply}
                  </p>
                )}
              </section>

              <hr className="border-white/8" />

              {/* Release Stress Thought to Sky Lantern */}
              <section>
                <h3 className="text-sm font-medium text-[#F4F1EA] mb-1">
                  أطلق ما يُقلقك في السماء
                </h3>
                <p className="text-xs text-[#E6E0D3]/60 mb-3">
                  اكتب أي فكرة متعبة لتتحول فوراً إلى فانوس مضيء يصعد ويختفي بهدوء (لا تُحفظ أبداً)
                </p>
                <form onSubmit={handleReleaseSubmit} className="space-y-2.5">
                  <input
                    type="text"
                    value={worryInput}
                    onChange={(e) => setWorryInput(e.target.value)}
                    placeholder="اكتب فكرة تريد تركها خلفك..."
                    maxLength={60}
                    className="w-full min-h-[42px] px-3.5 rounded-lg bg-white/8 border border-white/12 text-sm text-[#F7F3EA] placeholder:text-[#E6E0D3]/40 focus:border-[#F2C16B] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!worryInput.trim()}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-lg bg-[#F2C16B] text-[#102324] text-xs font-bold hover:bg-[#F7CF84] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>أطلقها في فانوس للسماء</span>
                  </button>
                </form>
              </section>

              <hr className="border-white/8" />

              {/* Quick Gratitude Jar */}
              <section className="pb-4">
                <h3 className="text-sm font-medium text-[#F4F1EA] mb-1 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-[#E89B87]" />
                  <span>جرّة الامتنان السريعة</span>
                </h3>
                <p className="text-xs text-[#E6E0D3]/60 mb-3">
                  سجّل شيئاً صغيراً أسعدك اليوم لتعود إليه كلما احتجت بهجة
                </p>
                <form onSubmit={handleGratitudeSubmit} className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={gratitudeInput}
                    onChange={(e) => setGratitudeInput(e.target.value)}
                    placeholder="شيء جميل اليوم..."
                    maxLength={80}
                    className="flex-1 min-h-[40px] px-3 rounded-lg bg-white/8 border border-white/12 text-sm text-[#F7F3EA] placeholder:text-[#E6E0D3]/40 focus:border-[#F2C16B] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!gratitudeInput.trim()}
                    className="min-h-[40px] px-4 rounded-lg bg-white/12 hover:bg-white/18 text-xs font-medium text-[#F7F3EA] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    إضافة
                  </button>
                </form>

                {gratitudeEntries.length === 0 ? (
                  <p className="text-xs text-[#E6E0D3]/50 py-3 text-center">
                    جرّتك جاهزة لأول لحظة جميلة تكتبها
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {gratitudeEntries.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-white/5 border border-white/8 text-xs text-[#F4F1EA]/90"
                      >
                        <span className="leading-relaxed">{entry.text}</span>
                        <button
                          type="button"
                          onClick={() => onDeleteGratitude(entry.id)}
                          aria-label="حذف"
                          className="text-[#E6E0D3]/45 hover:text-[#E89B87] p-1 shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}

          {tab === 'atmosphere' && (
            <>
              {/* Calm Session / Sleep Timer */}
              <section>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium text-[#F4F1EA] flex items-center gap-2">
                    <Timer className="w-4 h-4 text-[#F2C16B]" />
                    <span>مؤقّت الجلسة والنوم الهادئ</span>
                  </h3>
                  {timerRemainingSec !== null && (
                    <span className="font-mono tabular-nums text-sm font-medium text-[#F2C16B]">
                      {formatTimer(timerRemainingSec)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#E6E0D3]/60 mb-3">
                  يخفض الصوت تدريجياً بنعومة عند الانتهاء مع رنين وعاء السكينة
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {[5, 10, 15, 30].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => onStartTimer(mins)}
                      className="min-h-[40px] rounded-lg bg-white/7 hover:bg-[#F2C16B]/20 border border-white/10 hover:border-[#F2C16B]/50 text-xs font-medium text-[#F7F3EA] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {mins} د
                    </button>
                  ))}
                </div>
                {timerRemainingSec !== null && (
                  <button
                    type="button"
                    onClick={onCancelTimer}
                    className="mt-2.5 w-full min-h-[38px] rounded-lg bg-white/6 hover:bg-white/12 text-xs text-[#E89B87] font-medium transition-colors cursor-pointer"
                  >
                    إلغاء المؤقّت
                  </button>
                )}
              </section>

              <hr className="border-white/8" />

              {/* Live Canvas Weather Overlay */}
              <section>
                <h3 className="text-sm font-medium text-[#F4F1EA] mb-3 flex items-center gap-2">
                  <CloudSnow className="w-4 h-4 text-[#F2C16B]" />
                  <span>طقس الشاشة الحي</span>
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {WEATHER_OPTIONS.map((w) => {
                    const active = weather === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onChangeWeather(w.id)}
                        className={`min-h-[40px] px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#F2C16B]/18 border-[#F2C16B] text-[#F7F3EA]'
                            : 'bg-white/5 border-white/8 text-[#E6E0D3]/80 hover:bg-white/10'
                        }`}
                      >
                        {w.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              <hr className="border-white/8" />

              {/* Eye-Comfort Warm Night Filter */}
              <section>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-[#F4F1EA] flex items-center gap-2">
                    <Eye className="w-4 h-4 text-[#F2C16B]" />
                    <span>إضاءة راحة العين (دافئة)</span>
                  </span>
                  <span className="font-mono tabular-nums text-xs text-[#E6E0D3]/65">
                    {Math.round(eyeWarmth * 100)}%
                  </span>
                </div>
                <p className="text-xs text-[#E6E0D3]/60 mb-3">
                  تقلل الضوء الأزرق لراحة عينيك خاصة في المساء
                </p>
                <input
                  type="range"
                  min={0}
                  max={0.65}
                  step={0.01}
                  value={eyeWarmth}
                  aria-label="شدة إضاءة راحة العين"
                  onChange={(e) => onChangeEyeWarmth(parseFloat(e.target.value))}
                  className="zen-slider"
                />
              </section>

              <hr className="border-white/8" />

              {/* Comforting Whispers Control */}
              <section className="space-y-3 pb-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#F4F1EA] flex items-center gap-2">
                    <MessageCircleHeart className="w-4 h-4 text-[#F2C16B]" />
                    <span>الهمسات الإيجابية اللطيفة</span>
                  </span>
                  <button
                    type="button"
                    onClick={onToggleWhispers}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      whispersEnabled
                        ? 'bg-[#F2C16B]/20 text-[#F2C16B]'
                        : 'bg-white/8 text-[#E6E0D3]/65'
                    }`}
                  >
                    {whispersEnabled ? 'مفعّلة' : 'متوقفة'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onRequestInstantWhisper();
                    onClose();
                  }}
                  className="w-full min-h-[42px] rounded-lg bg-white/8 hover:bg-white/14 text-xs font-medium text-[#F7F3EA] transition-colors cursor-pointer"
                >
                  أظهر لي همسة مريحة الآن
                </button>
              </section>
            </>
          )}

          {tab === 'milestones' && (
            <section className="space-y-3 pb-4">
              <div className="flex items-baseline justify-between mb-2">
                <h3 className="text-sm font-medium text-[#F4F1EA] flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#F2C16B]" />
                  <span>حديقة الإنجازات الهادئة</span>
                </h3>
                <span className="font-mono tabular-nums text-xs text-[#F2C16B]">
                  {unlockedCount} / {CALM_MILESTONES.length}
                </span>
              </div>
              <div className="space-y-2.5">
                {CALM_MILESTONES.map((m) => {
                  const unlocked =
                    stats.unlockedMilestones.includes(m.id) ||
                    m.check(stats, savedMixCount);
                  return (
                    <div
                      key={m.id}
                      className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border ${
                        unlocked
                          ? 'bg-[#F2C16B]/12 border-[#F2C16B]/45'
                          : 'bg-white/4 border-white/8 opacity-70'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-medium text-[#F7F3EA]">
                          {m.title}
                        </div>
                        <div className="text-xs text-[#E6E0D3]/68 mt-0.5">
                          {m.description}
                        </div>
                      </div>
                      <span
                        className={`flex items-center justify-center w-7 h-7 rounded-full shrink-0 ${
                          unlocked
                            ? 'bg-[#F2C16B] text-[#102324]'
                            : 'bg-white/8 text-[#E6E0D3]/35'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {tab === 'stats' && (
            <section className="space-y-5 pb-4">
              <div>
                <h3 className="text-sm font-medium text-[#F4F1EA] mb-1">
                  وقتك الهادئ بدل البرين روت
                </h3>
                <p className="text-xs text-[#E6E0D3]/60">
                  كل دقيقة هنا هي استراحة حقيقية لأعصابك وذهنك
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    label: 'دقائق السكينة',
                    val: `${Math.max(1, Math.floor(stats.totalCalmSeconds / 60))} د`,
                  },
                  {
                    label: 'سلسلة الأيام',
                    val: `${stats.streakDays} يوم`,
                  },
                  {
                    label: 'لحظات البهجة',
                    val: String(stats.totalJoyMoments),
                  },
                  {
                    label: 'أزهار متفتحة',
                    val: String(stats.lotusesBloomed),
                  },
                  {
                    label: 'فقاعات مبهجة',
                    val: String(stats.bubblesPopped),
                  },
                  {
                    label: 'فوانيس أُطلقت',
                    val: String(stats.lanternsReleased),
                  },
                  {
                    label: 'نغمات الأوتار',
                    val: String(stats.stringsPlucked),
                  },
                  {
                    label: 'هموم أُطلقت',
                    val: String(stats.worriesReleased),
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="p-3.5 rounded-xl bg-white/5 border border-white/8"
                  >
                    <div className="text-xs text-[#E6E0D3]/65">{item.label}</div>
                    <div className="font-mono tabular-nums text-xl font-medium text-[#F2C16B] mt-1">
                      {item.val}
                    </div>
                  </div>
                ))}
              </div>

              <hr className="border-white/8" />

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-2 text-xs text-[#E6E0D3]/55 hover:text-[#E89B87] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>تصفير الإحصائيات</span>
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-white/6 border border-[#E89B87]/40">
                  <span className="text-xs text-[#F4F1EA]">
                    متأكد من تصفير الإحصائيات؟
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetStats();
                        setConfirmReset(false);
                      }}
                      className="px-3 py-1.5 rounded-md bg-[#E89B87] text-[#102324] text-xs font-bold cursor-pointer"
                    >
                      نعم
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-1.5 rounded-md bg-white/10 text-xs text-[#F4F1EA] cursor-pointer"
                    >
                      تراجع
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </aside>
    </div>
  );
};
