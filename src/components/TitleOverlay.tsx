import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { REALM_LIST } from '../data/realms';
import { RealmId } from '../types/game';

interface TitleOverlayProps {
  selectedRealm: RealmId;
  onSelectRealm: (id: RealmId) => void;
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  selectedRealm,
  onSelectRealm,
  onStart,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-8 bg-[#081516]/62 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-4xl mx-auto py-6 sm:py-8">
        {/* Editorial Hero Header */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
          <h1
            className="font-display font-bold tracking-tight text-[#F7F3EA] leading-tight mb-3"
            style={{ fontSize: 'clamp(3rem, 6vw, 4.75rem)' }}
          >
            نَسِيم
          </h1>
          <p className="text-base sm:text-lg text-[#E6E0D3]/88 leading-relaxed">
            مساحتك الهادئة بدل التشتت والضوضاء — المس الماء، فرقع الفقاعات، انقش الرمل،
            واستمع لأصوات الطبيعة والموسيقى الدافئة على مهلك.
          </p>
        </div>

        {/* 4 Painterly Realms Grid */}
        <div className="mb-8 sm:mb-10">
          <div className="flex items-center justify-between mb-3.5 px-1">
            <h2 className="text-sm font-medium text-[#E6E0D3]/75">
              اختر الأجواء التي تريحك الآن
            </h2>
            <span className="text-xs text-[#E6E0D3]/55">
              6 أوضاع لعب · 8 أصوات طبيعية · 5 آلات موسيقية
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {REALM_LIST.map((realm) => {
              const isSelected = realm.id === selectedRealm;
              const imgFailed = failedImages[realm.id];

              return (
                <button
                  key={realm.id}
                  type="button"
                  onClick={() => onSelectRealm(realm.id)}
                  aria-pressed={isSelected}
                  className={`group relative overflow-hidden rounded-xl text-right transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#F2C16B] cursor-pointer ${
                    isSelected
                      ? 'ring-2 ring-[#F2C16B] shadow-[0_12px_32px_rgba(0,0,0,0.45)] scale-[1.015]'
                      : 'ring-1 ring-white/15 hover:ring-white/35 opacity-88 hover:opacity-100'
                  }`}
                >
                  <div
                    className="relative aspect-[16/10] w-full overflow-hidden"
                    style={{ background: realm.fallbackGradient }}
                  >
                    {!imgFailed && (
                      <img
                        src={realm.imagePath}
                        alt={realm.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [realm.id]: true }))
                        }
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                    {/* Measured contrast scrim for crisp WCAG AA Arabic legibility */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

                    <div className="absolute inset-x-0 bottom-0 p-3.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-xl font-bold text-[#F7F3EA]">
                          {realm.name}
                        </span>
                        {isSelected && (
                          <span className="text-xs font-medium text-[#F2C16B] shrink-0">
                            مختار
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#E8E2D5]/80 mt-0.5 truncate">
                        {realm.subtitle}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Single Dominant Focal CTA */}
        <div className="flex flex-col items-center gap-3.5">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-10 py-3.5 rounded-xl bg-[#F2C16B] text-[#112324] font-bold text-base shadow-[0_10px_28px_rgba(242,193,107,0.28)] hover:bg-[#F7CF84] active:scale-[0.985] transition-all duration-150 whitespace-nowrap cursor-pointer"
          >
            <Volume2 className="w-5 h-5" aria-hidden="true" />
            <span>ابدأ الاسترخاء</span>
          </button>
          <p className="text-xs text-[#E6E0D3]/60 text-center">
            يُفضّل استخدام سماعات الأذن للاستمتاع بعمق المؤثرات الصوتية الطبيعية
          </p>
        </div>
      </div>
    </div>
  );
};
