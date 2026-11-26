import React, { useState } from 'react';
import {
  Bell,
  Bird,
  BookmarkPlus,
  CloudLightning,
  CloudRain,
  Droplets,
  Flame,
  Headphones,
  MoonStar,
  Music,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  AMBIENT_LAYERS,
  BINAURAL_OPTIONS,
  INSTRUMENTS,
  SCALES,
  SOUND_PRESETS,
} from '../data/realms';
import {
  AmbientLayerId,
  AmbientMix,
  BinauralMode,
  CustomSavedMix,
  InstrumentId,
  ScaleId,
} from '../types/game';

interface SoundMixerDrawerProps {
  open: boolean;
  onClose: () => void;
  mix: AmbientMix;
  onChangeLayer: (layer: AmbientLayerId, value: number) => void;
  onApplyPreset: (
    mix: AmbientMix,
    scale?: ScaleId,
    instrument?: InstrumentId
  ) => void;
  scale: ScaleId;
  onChangeScale: (scale: ScaleId) => void;
  instrument: InstrumentId;
  onChangeInstrument: (inst: InstrumentId) => void;
  binaural: BinauralMode;
  onChangeBinaural: (mode: BinauralMode) => void;
  reverbDepth: number;
  onChangeReverbDepth: (depth: number) => void;
  masterVolume: number;
  onChangeMasterVolume: (vol: number) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onTriggerJoyGust: () => void;
  savedMixes: CustomSavedMix[];
  onSaveMix: (name: string) => void;
  onLoadMix: (saved: CustomSavedMix) => void;
  onDeleteMix: (id: string) => void;
}

type SoundTab = 'nature' | 'music' | 'saved';

const LAYER_ICONS: Record<AmbientLayerId, React.ReactNode> = {
  rain: <CloudRain className="w-4 h-4" aria-hidden="true" />,
  waves: <Waves className="w-4 h-4" aria-hidden="true" />,
  wind: <Wind className="w-4 h-4" aria-hidden="true" />,
  birds: <Bird className="w-4 h-4" aria-hidden="true" />,
  drone: <Music className="w-4 h-4" aria-hidden="true" />,
  fire: <Flame className="w-4 h-4" aria-hidden="true" />,
  flute: <Music className="w-4 h-4" aria-hidden="true" />,
  crickets: <MoonStar className="w-4 h-4" aria-hidden="true" />,
};

export const SoundMixerDrawer: React.FC<SoundMixerDrawerProps> = ({
  open,
  onClose,
  mix,
  onChangeLayer,
  onApplyPreset,
  scale,
  onChangeScale,
  instrument,
  onChangeInstrument,
  binaural,
  onChangeBinaural,
  reverbDepth,
  onChangeReverbDepth,
  masterVolume,
  onChangeMasterVolume,
  isMuted,
  onToggleMute,
  onTriggerJoyGust,
  savedMixes,
  onSaveMix,
  onLoadMix,
  onDeleteMix,
}) => {
  const [activeTab, setActiveTab] = useState<SoundTab>('nature');
  const [mixName, setMixName] = useState('');

  if (!open) return null;

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = mixName.trim();
    if (!trimmed) return;
    onSaveMix(trimmed);
    setMixName('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/35 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="استوديو الأصوات والاسترخاء"
        onClick={(e) => e.stopPropagation()}
        className="relative h-full w-full max-w-[420px] bg-[#0F2324]/96 border-r border-white/12 text-[#F4F1EA] shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#F7F3EA]">
              استوديو الأصوات
            </h2>
            <p className="text-xs text-[#E6E0D3]/65 mt-0.5">
              8 طبقات طبيعية · 5 آلات · ترددات هادئة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق استوديو الأصوات"
            className="flex items-center justify-center w-10 h-10 rounded-lg text-[#E6E0D3]/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean Segmented Tabs */}
        <div className="px-6 pt-4 pb-2 shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-white/6 border border-white/8">
            {[
              { id: 'nature' as SoundTab, label: 'الطبيعة' },
              { id: 'music' as SoundTab, label: 'الآلات والنغم' },
              { id: 'saved' as SoundTab, label: `خلطاتي (${savedMixes.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[36px] px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-[#F2C16B] text-[#102324] font-bold'
                    : 'text-[#E6E0D3]/78 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto zen-scroll px-6 py-4 space-y-6">
          {activeTab === 'nature' && (
            <>
              {/* Master Volume & Reverb Space */}
              <section className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-[#F4F1EA]">
                      الصوت العام
                    </span>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono tabular-nums text-xs text-[#E6E0D3]/70">
                        {isMuted ? '0%' : `${Math.round(masterVolume * 100)}%`}
                      </span>
                      <button
                        type="button"
                        onClick={onToggleMute}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-white/8 hover:bg-white/14 text-[#F4F1EA] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {isMuted ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-[#E89B87]" />
                            <span>مكتوم</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-[#F2C16B]" />
                            <span>مفعّل</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={isMuted ? 0 : masterVolume}
                    aria-label="مستوى الصوت العام"
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (isMuted && v > 0) onToggleMute();
                      onChangeMasterVolume(v);
                    }}
                    className="zen-slider"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-[#E6E0D3]/80">
                      عمق الصدى والمساحة الصوتية
                    </span>
                    <span className="font-mono tabular-nums text-xs text-[#E6E0D3]/65">
                      {Math.round(reverbDepth * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={reverbDepth}
                    aria-label="عمق الصدى الصوتي"
                    onChange={(e) => onChangeReverbDepth(parseFloat(e.target.value))}
                    className="zen-slider"
                  />
                </div>
              </section>

              <hr className="border-white/8" />

              {/* Quick Presets */}
              <section>
                <h3 className="text-sm font-medium text-[#E6E0D3]/85 mb-3">
                  أجواء جاهزة بنقرة واحدة
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {SOUND_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onApplyPreset(preset.mix, preset.scale, preset.instrument)
                      }
                      className="text-right px-3 py-2.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/8 hover:border-[#F2C16B]/40 transition-all cursor-pointer"
                    >
                      <div className="text-sm font-medium text-[#F7F3EA] whitespace-nowrap truncate">
                        {preset.name}
                      </div>
                      <div className="text-[11px] text-[#E6E0D3]/60 truncate mt-0.5">
                        {preset.description}
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              <hr className="border-white/8" />

              {/* 8 Live Nature Layers */}
              <section className="pb-4">
                <h3 className="text-sm font-medium text-[#E6E0D3]/85 mb-4">
                  طبقات الطبيعة الحية (8 مؤثرات)
                </h3>
                <div className="space-y-4">
                  {AMBIENT_LAYERS.map((layer) => {
                    const val = mix[layer.id] ?? 0;
                    return (
                      <div key={layer.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={
                                val > 0.02 ? 'text-[#F2C16B]' : 'text-[#E6E0D3]/45'
                              }
                            >
                              {LAYER_ICONS[layer.id]}
                            </span>
                            <span className="text-sm font-medium text-[#F4F1EA] whitespace-nowrap">
                              {layer.label}
                            </span>
                          </div>
                          <span className="font-mono tabular-nums text-xs text-[#E6E0D3]/60">
                            {Math.round(val * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.01}
                          value={val}
                          aria-label={layer.label}
                          onChange={(e) =>
                            onChangeLayer(layer.id, parseFloat(e.target.value))
                          }
                          className="zen-slider"
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {activeTab === 'music' && (
            <>
              {/* 5 Playable Instrument Voices */}
              <section>
                <h3 className="text-sm font-medium text-[#E6E0D3]/85 mb-3">
                  آلة العزف عند اللمس
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {INSTRUMENTS.map((inst) => {
                    const active = inst.id === instrument;
                    return (
                      <button
                        key={inst.id}
                        type="button"
                        onClick={() => {
                          onChangeInstrument(inst.id);
                          soundEngine.setInstrument(inst.id);
                          soundEngine.playBloomChord(0);
                        }}
                        className={`text-right px-3.5 py-2.5 rounded-lg border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#F2C16B]/18 border-[#F2C16B] text-[#F7F3EA]'
                            : 'bg-white/5 border-white/8 text-[#E6E0D3]/80 hover:bg-white/10'
                        }`}
                      >
                        <div className="text-sm font-medium whitespace-nowrap">
                          {inst.label}
                        </div>
                        <div className="text-[11px] text-[#E6E0D3]/60 mt-0.5">
                          {inst.feel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <hr className="border-white/8" />

              {/* Musical Scale */}
              <section>
                <h3 className="text-sm font-medium text-[#E6E0D3]/85 mb-3">
                  السُلّم الموسيقي
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {SCALES.map((s) => {
                    const active = s.id === scale;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          onChangeScale(s.id);
                          soundEngine.setScale(s.id);
                          soundEngine.playBloomChord(0);
                        }}
                        className={`text-right px-3.5 py-2.5 rounded-lg border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#F2C16B]/18 border-[#F2C16B] text-[#F7F3EA]'
                            : 'bg-white/5 border-white/8 text-[#E6E0D3]/80 hover:bg-white/10'
                        }`}
                      >
                        <div className="text-sm font-medium whitespace-nowrap">
                          {s.label}
                        </div>
                        <div className="text-[11px] text-[#E6E0D3]/60 mt-0.5">
                          {s.mood}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <hr className="border-white/8" />

              {/* Stereo Binaural Calm Waves */}
              <section>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium text-[#E6E0D3]/85 flex items-center gap-2">
                    <Headphones className="w-4 h-4 text-[#F2C16B]" />
                    <span>موجات الاسترخاء (للسماعات)</span>
                  </h3>
                </div>
                <p className="text-[11px] text-[#E6E0D3]/60 mb-3">
                  ترددات ثنائية ناعمة تساعد الدماغ على الهدوء والصفاء
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {BINAURAL_OPTIONS.map((b) => {
                    const active = b.id === binaural;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onChangeBinaural(b.id)}
                        className={`text-right px-3 py-2.5 rounded-lg border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#F2C16B]/18 border-[#F2C16B] text-[#F7F3EA]'
                            : 'bg-white/5 border-white/8 text-[#E6E0D3]/80 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-medium">{b.label}</span>
                          <span className="font-mono text-[11px] text-[#F2C16B]">
                            {b.hz}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#E6E0D3]/60 mt-0.5 truncate">
                          {b.detail}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <hr className="border-white/8" />

              {/* 8-Pad Instant Relaxation Soundboard */}
              <section className="pb-4">
                <h3 className="text-sm font-medium text-[#E6E0D3]/85 mb-3">
                  لوحة المؤثرات الصوتية الفورية
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => soundEngine.playSingingBowl(1)}
                    className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-lg bg-white/7 hover:bg-white/14 text-xs font-medium text-[#F7F3EA] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Bell className="w-4 h-4 text-[#F2C16B]" />
                    <span>وعاء السكينة</span>
                  </button>
                  <button
                    type="button"
                    onClick={onTriggerJoyGust}
                    className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-lg bg-white/7 hover:bg-white/14 text-xs font-medium text-[#F7F3EA] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Wind className="w-4 h-4 text-[#F2C16B]" />
                    <span>أجراس النسيم</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => soundEngine.playBirdJoyChirp()}
                    className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-lg bg-white/7 hover:bg-white/14 text-xs font-medium text-[#F7F3EA] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Bird className="w-4 h-4 text-[#F2C16B]" />
                    <span>تغريد مبهج</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => soundEngine.playGoldenBurst(0)}
                    className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-lg bg-white/7 hover:bg-white/14 text-xs font-medium text-[#F7F3EA] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#F2C16B]" />
                    <span>نغمة بهجة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => soundEngine.playDistantThunder()}
                    className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-lg bg-white/7 hover:bg-white/14 text-xs font-medium text-[#F7F3EA] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <CloudLightning className="w-4 h-4 text-[#F2C16B]" />
                    <span>رعد بعيد دافئ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => soundEngine.playBrookSplash()}
                    className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-lg bg-white/7 hover:bg-white/14 text-xs font-medium text-[#F7F3EA] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Droplets className="w-4 h-4 text-[#F2C16B]" />
                    <span>قطرات ندى</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => soundEngine.playNeyPhrase()}
                    className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-lg bg-white/7 hover:bg-white/14 text-xs font-medium text-[#F7F3EA] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Music className="w-4 h-4 text-[#F2C16B]" />
                    <span>جملة ناي هادئة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => soundEngine.playSandWash()}
                    className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-lg bg-white/7 hover:bg-white/14 text-xs font-medium text-[#F7F3EA] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Waves className="w-4 h-4 text-[#F2C16B]" />
                    <span>موجة شاطئ</span>
                  </button>
                </div>
              </section>
            </>
          )}

          {activeTab === 'saved' && (
            <section className="space-y-5">
              <form onSubmit={handleSaveSubmit} className="space-y-2.5">
                <label
                  htmlFor="mix-name-input"
                  className="block text-sm font-medium text-[#F4F1EA]"
                >
                  احفظ خلطتك الصوتية الحالية
                </label>
                <p className="text-xs text-[#E6E0D3]/60">
                  يحفظ مستويات الطبيعة الثمانية والآلة والسُلّم الموسيقي للعودة لها فوراً
                </p>
                <div className="flex gap-2">
                  <input
                    id="mix-name-input"
                    type="text"
                    value={mixName}
                    onChange={(e) => setMixName(e.target.value)}
                    placeholder="مثلاً: مطر قبل النوم"
                    maxLength={32}
                    className="flex-1 min-h-[42px] px-3.5 rounded-lg bg-white/8 border border-white/12 text-sm text-[#F7F3EA] placeholder:text-[#E6E0D3]/40 focus:border-[#F2C16B] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!mixName.trim()}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-lg bg-[#F2C16B] text-[#102324] text-xs font-bold hover:bg-[#F7CF84] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <BookmarkPlus className="w-4 h-4" />
                    <span>حفظ</span>
                  </button>
                </div>
              </form>

              <hr className="border-white/8" />

              {savedMixes.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm text-[#E6E0D3]/75">
                    لم تحفظ أي خلطة بعد
                  </p>
                  <p className="text-xs text-[#E6E0D3]/50">
                    اضبط الأصوات من تبويب الطبيعة ثم احفظ مزيجك المفضّل هنا
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {savedMixes.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/6 border border-white/8"
                    >
                      <button
                        type="button"
                        onClick={() => onLoadMix(item)}
                        className="flex-1 text-right min-w-0 cursor-pointer group"
                      >
                        <div className="text-sm font-medium text-[#F7F3EA] group-hover:text-[#F2C16B] transition-colors truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-[#E6E0D3]/55 mt-0.5">
                          {INSTRUMENTS.find((i) => i.id === item.instrument)?.label ??
                            'كاليمبا'}{' '}
                          ·{' '}
                          {SCALES.find((s) => s.id === item.scale)?.label ??
                            'خماسي هادئ'}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMix(item.id)}
                        aria-label={`حذف ${item.name}`}
                        className="flex items-center justify-center w-9 h-9 rounded-lg text-[#E6E0D3]/55 hover:text-[#E89B87] hover:bg-white/8 transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </aside>
    </div>
  );
};
