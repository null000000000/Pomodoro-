import React, { useState } from 'react';
import { X } from 'lucide-react';
import { REALM_LIST } from '../data/realms';
import { RealmId } from '../types/game';

interface RealmPickerModalProps {
  open: boolean;
  currentRealm: RealmId;
  onSelect: (id: RealmId) => void;
  onClose: () => void;
}

export const RealmPickerModal: React.FC<RealmPickerModalProps> = ({
  open,
  currentRealm,
  onSelect,
  onClose,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="تغيير العالم والأجواء"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-[#102526]/95 border border-white/12 p-6 text-[#F4F1EA] shadow-2xl"
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#F7F3EA]">
              اختر عالمك الهادئ
            </h2>
            <p className="text-xs text-[#E6E0D3]/65 mt-0.5">
              يتغير الجو اللوني والمزيج الصوتي تلقائياً مع كل عالم
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex items-center justify-center w-10 h-10 rounded-lg text-[#E6E0D3]/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {REALM_LIST.map((realm) => {
            const active = realm.id === currentRealm;
            const imgFailed = failedImages[realm.id];

            return (
              <button
                key={realm.id}
                type="button"
                onClick={() => {
                  onSelect(realm.id);
                  onClose();
                }}
                className={`group relative overflow-hidden rounded-xl text-right transition-all cursor-pointer ${
                  active
                    ? 'ring-2 ring-[#F2C16B]'
                    : 'ring-1 ring-white/12 hover:ring-white/35'
                }`}
              >
                <div
                  className="relative aspect-[16/9] w-full overflow-hidden"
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
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-xl font-bold text-[#F7F3EA]">
                        {realm.name}
                      </span>
                      {active && (
                        <span className="text-xs font-medium text-[#F2C16B]">
                          الحالي
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#E8E2D5]/80 mt-0.5">
                      {realm.subtitle}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
