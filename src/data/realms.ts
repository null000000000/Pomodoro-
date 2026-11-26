import {
  AmbientLayerId,
  BinauralMode,
  BreathPatternConfig,
  InstrumentId,
  MilestoneDef,
  ModeInfo,
  MoodId,
  RealmConfig,
  RealmId,
  ScaleId,
  SoundPreset,
  WeatherEffect,
} from '../types/game';

export const PLAY_MODES: ModeInfo[] = [
  {
    id: 'pond',
    label: 'بِركة النغم',
    shortHint: 'المس قطرات النور أو مرّر يدك فوق الماء لتتفتح أزهار اللوتس بعزفٍ هادئ',
  },
  {
    id: 'bubbles',
    label: 'فقاعات البهجة',
    shortHint: 'فرقع الفقاعات الحالمة أو انقر في الهواء لإطلاق فقاعات جديدة بأصوات مبهجة',
  },
  {
    id: 'sand',
    label: 'رمل الزِن',
    shortHint: 'اسحب بهدوء لنقش خطوط الرمل الناعم، أو ضع الحصى النهرية واستمع لصوت الطبيعة',
  },
  {
    id: 'breath',
    label: 'تنفّس النجوم',
    shortHint: 'اتبع إيقاع الزهرة المضيئة أو اضغط مطوّلاً مع الشهيق لتطلق فوانيس السماء',
  },
  {
    id: 'harp',
    label: 'أوتار السماء',
    shortHint: 'مرّر إصبعك فوق الأوتار المضيئة للعزف، أو انقر بين النجوم لرسم كوكبة مضيئة',
  },
  {
    id: 'petals',
    label: 'بتلات الريح',
    shortHint: 'حرّك يدك بنعومة لتصنع تيارات هواء تراقص البتلات المضيئة مع أنغام الرياح',
  },
];

export const REALMS: Record<RealmId, RealmConfig> = {
  lotus: {
    id: 'lotus',
    name: 'بِركة اللوتس',
    subtitle: 'مياه زمردية وأزهار متفتحة',
    imagePath: '/src/assets/images/realm_lotus_pond_1795637274921.jpg',
    fallbackGradient: 'linear-gradient(145deg, #0b2324 0%, #164042 52%, #0d2b2c 100%)',
    defaultScale: 'pentatonic',
    defaultMix: {
      rain: 0.16,
      waves: 0.34,
      wind: 0.24,
      birds: 0.22,
      drone: 0.26,
      fire: 0,
      flute: 0.14,
      crickets: 0,
    },
    palette: {
      bgTop: '#0B2324',
      bgBottom: '#133738',
      surface: '#112E2F',
      accent: '#F2C16B',
      accentSoft: 'rgba(242, 193, 107, 0.22)',
      secondary: '#E89B87',
      petalColors: ['#F9EAE1', '#F2B8A2', '#F5D594', '#D8EAD9'],
      bubbleTint: '#AEE8DF',
      sandBase: '#223A3B',
      sandLight: '#335455',
      sandShadow: '#122223',
      lanternCore: '#FFF1C4',
      lanternGlow: '#F2B85C',
    },
  },
  lantern: {
    id: 'lantern',
    name: 'ليلة الفوانيس',
    subtitle: 'سماء مخملية وفوانيس دافئة',
    imagePath: '/src/assets/images/realm_lantern_night_1795637276422.jpg',
    fallbackGradient: 'linear-gradient(145deg, #10162b 0%, #1d2747 52%, #131930 100%)',
    defaultScale: 'warmdream',
    defaultMix: {
      rain: 0,
      waves: 0.24,
      wind: 0.28,
      birds: 0,
      drone: 0.34,
      fire: 0.28,
      flute: 0.18,
      crickets: 0.26,
    },
    palette: {
      bgTop: '#0F1528',
      bgBottom: '#1B2542',
      surface: '#171F37',
      accent: '#F6BD5C',
      accentSoft: 'rgba(246, 189, 92, 0.22)',
      secondary: '#9EB7F5',
      petalColors: ['#FFE2A8', '#F6B86C', '#E4C5FF', '#FFF4DC'],
      bubbleTint: '#C3D3FA',
      sandBase: '#1F263D',
      sandLight: '#313B5C',
      sandShadow: '#111626',
      lanternCore: '#FFF3CC',
      lanternGlow: '#F5A642',
    },
  },
  rainforest: {
    id: 'rainforest',
    name: 'غابة المطر',
    subtitle: 'قطرات الندى وأوراق الخيزران',
    imagePath: '/src/assets/images/realm_rain_forest_1795637278041.jpg',
    fallbackGradient: 'linear-gradient(145deg, #10241a 0%, #1d3e2d 52%, #12291e 100%)',
    defaultScale: 'hirajoshi',
    defaultMix: {
      rain: 0.48,
      waves: 0.16,
      wind: 0.26,
      birds: 0.32,
      drone: 0.2,
      fire: 0,
      flute: 0.22,
      crickets: 0.12,
    },
    palette: {
      bgTop: '#102219',
      bgBottom: '#1A3829',
      surface: '#162F22',
      accent: '#A9E5B5',
      accentSoft: 'rgba(169, 229, 181, 0.22)',
      secondary: '#F1CF7A',
      petalColors: ['#DDF5DF', '#A9E5B5', '#F3D98B', '#F4F7EE'],
      bubbleTint: '#BBEFD0',
      sandBase: '#22352A',
      sandLight: '#334F3F',
      sandShadow: '#121E17',
      lanternCore: '#F8F6CE',
      lanternGlow: '#9FE0A8',
    },
  },
  jasmine: {
    id: 'jasmine',
    name: 'فجر الياسمين',
    subtitle: 'نسيم الصباح ودفء الشروق',
    imagePath: '/src/assets/images/realm_jasmine_dawn_1795637277551.jpg',
    fallbackGradient: 'linear-gradient(145deg, #241928 0%, #3d2a3d 52%, #291d2b 100%)',
    defaultScale: 'lydian',
    defaultMix: {
      rain: 0,
      waves: 0.18,
      wind: 0.34,
      birds: 0.42,
      drone: 0.24,
      fire: 0.1,
      flute: 0.16,
      crickets: 0,
    },
    palette: {
      bgTop: '#211725',
      bgBottom: '#352538',
      surface: '#2C1F30',
      accent: '#F5C293',
      accentSoft: 'rgba(245, 194, 147, 0.22)',
      secondary: '#E6A6BA',
      petalColors: ['#FFF8F0', '#FAD3C1', '#F2B5C7', '#F9E4B0'],
      bubbleTint: '#F7D2DC',
      sandBase: '#382A36',
      sandLight: '#523E4F',
      sandShadow: '#1F161E',
      lanternCore: '#FFF4E2',
      lanternGlow: '#F2AE85',
    },
  },
};

export const REALM_LIST: RealmConfig[] = [
  REALMS.lotus,
  REALMS.lantern,
  REALMS.rainforest,
  REALMS.jasmine,
];

export const AMBIENT_LAYERS: {
  id: AmbientLayerId;
  label: string;
  detail: string;
}[] = [
  { id: 'rain', label: 'مطر ناعم', detail: 'زخات هادئة وقطرات على الأوراق' },
  { id: 'waves', label: 'أمواج ساكنة', detail: 'مدّ وجزر بطيء يهدئ الإيقاع' },
  { id: 'wind', label: 'نسيم وأجراس', detail: 'هواء لطيف ورنين أجراس بعيدة' },
  { id: 'birds', label: 'عصافير الصباح', detail: 'زقزقات مبهجة وناعمة' },
  { id: 'drone', label: 'نغمة السكينة', detail: 'وتر هارموني دافئ للاسترخاء' },
  { id: 'fire', label: 'دفء المدفأة', detail: 'طقطقة حطب ناعمة ومريحة' },
  { id: 'flute', label: 'ناي الخيزران', detail: 'نغمات هوائية بعيدة وشاعرية' },
  { id: 'crickets', label: 'ليل المروج', detail: 'همس صرير ليل صيفي هادئ' },
];

export const SCALES: { id: ScaleId; label: string; mood: string }[] = [
  { id: 'pentatonic', label: 'خماسي هادئ', mood: 'سلس ومتناغم دائماً' },
  { id: 'lydian', label: 'شروق مبهج', mood: 'مشرق ويبعث السعادة' },
  { id: 'hirajoshi', label: 'حديقة الزن', mood: 'عميق وتأملي' },
  { id: 'warmdream', label: 'ليل دافئ', mood: 'حالم وناعم للأعصاب' },
];

export const INSTRUMENTS: { id: InstrumentId; label: string; feel: string }[] = [
  { id: 'kalimba', label: 'كاليمبا', feel: 'دافئ وحنون' },
  { id: 'harp', label: 'هارب سماوي', feel: 'ناعم ورنان' },
  { id: 'marimba', label: 'ماريمبا', feel: 'خشبي ومبهج' },
  { id: 'crystal', label: 'كريستال', feel: 'نقي ومضيء' },
  { id: 'piano', label: 'بيانو مخملي', feel: 'هادئ وعميق' },
];

export const BINAURAL_OPTIONS: {
  id: BinauralMode;
  label: string;
  hz: string;
  detail: string;
}[] = [
  { id: 'off', label: 'إيقاف', hz: '—', detail: 'بدون ترددات ثنائية' },
  { id: 'alpha', label: 'ألفا', hz: '10Hz', detail: 'صفاء وتركيز هادئ' },
  { id: 'theta', label: 'ثيتا', hz: '6Hz', detail: 'استرخاء عميق وتأمل' },
  { id: 'delta', label: 'دلتا', hz: '3Hz', detail: 'تهدئة قبل النوم' },
];

export const WEATHER_OPTIONS: { id: WeatherEffect; label: string }[] = [
  { id: 'none', label: 'صافي' },
  { id: 'rain', label: 'مطر خفيف' },
  { id: 'snow', label: 'ثلج ناعم' },
  { id: 'petals', label: 'بتلات متطايرة' },
  { id: 'stars', label: 'شُهُب هادئة' },
];

export const BREATH_PATTERNS: BreathPatternConfig[] = [
  {
    id: 'calm-426',
    label: 'متوازن (4-2-6)',
    detail: 'مثالي لتخفيف التوتر اليومي',
    inhale: 4,
    hold: 2,
    exhale: 6,
    rest: 2,
  },
  {
    id: 'relax-478',
    label: 'تهدئة عميقة (4-7-8)',
    detail: 'يساعد على تهدئة الأعصاب والنوم',
    inhale: 4,
    hold: 7,
    exhale: 8,
    rest: 1.5,
  },
  {
    id: 'box-4444',
    label: 'تركيز الصندوق (4-4-4-4)',
    detail: 'يعيد صفاء الذهن والتوازن',
    inhale: 4,
    hold: 4,
    exhale: 4,
    rest: 4,
  },
  {
    id: 'manual',
    label: 'إيقاعك الحر باللمس',
    detail: 'اضغط مطوّلاً للشهيق واترك للزفير',
    inhale: 4,
    hold: 2,
    exhale: 6,
    rest: 2,
  },
];

export const SOUND_PRESETS: SoundPreset[] = [
  {
    id: 'rainy-garden',
    name: 'مطر وهدوء',
    description: 'مطر دافئ وناي خفيف',
    scale: 'pentatonic',
    instrument: 'kalimba',
    mix: {
      rain: 0.56,
      waves: 0.14,
      wind: 0.22,
      birds: 0.1,
      drone: 0.25,
      fire: 0.16,
      flute: 0.22,
      crickets: 0,
    },
  },
  {
    id: 'morning-joy',
    name: 'صباح مبهج',
    description: 'عصافير ونسيم مشرق',
    scale: 'lydian',
    instrument: 'marimba',
    mix: {
      rain: 0,
      waves: 0.2,
      wind: 0.34,
      birds: 0.52,
      drone: 0.22,
      fire: 0,
      flute: 0.15,
      crickets: 0,
    },
  },
  {
    id: 'cozy-night',
    name: 'أمسية دافئة',
    description: 'مدفأة وصرير ليل هادئ',
    scale: 'warmdream',
    instrument: 'piano',
    mix: {
      rain: 0.26,
      waves: 0,
      wind: 0.15,
      birds: 0,
      drone: 0.32,
      fire: 0.54,
      flute: 0.14,
      crickets: 0.32,
    },
  },
  {
    id: 'ocean-calm',
    name: 'شاطئ ساكن',
    description: 'أمواج عميقة وهارب سماوي',
    scale: 'hirajoshi',
    instrument: 'harp',
    mix: {
      rain: 0,
      waves: 0.58,
      wind: 0.35,
      birds: 0.08,
      drone: 0.26,
      fire: 0,
      flute: 0.24,
      crickets: 0,
    },
  },
  {
    id: 'pure-silence',
    name: 'أصوات اللعب فقط',
    description: 'خلفية صامتة مع أصوات اللمس',
    mix: {
      rain: 0,
      waves: 0,
      wind: 0,
      birds: 0,
      drone: 0,
      fire: 0,
      flute: 0,
      crickets: 0,
    },
  },
];

export const MOOD_OPTIONS: {
  id: MoodId;
  label: string;
  reply: string;
  recommendedRealm: RealmId;
  recommendedMode: 'pond' | 'bubbles' | 'sand' | 'breath' | 'harp' | 'petals';
  recommendedPresetId: string;
}[] = [
  {
    id: 'stressed',
    label: 'متوتر شوية',
    reply: 'جهزتلك جو مطر دافئ مع تمارين تنفّس هادئة تفكّ التوتر فوراً',
    recommendedRealm: 'rainforest',
    recommendedMode: 'breath',
    recommendedPresetId: 'rainy-garden',
  },
  {
    id: 'bored',
    label: 'زهقان',
    reply: 'يلا نبدّل الملل بفقاعات مبهجة وعصافير الصباح وأنغام ماريمبا لطيفة',
    recommendedRealm: 'jasmine',
    recommendedMode: 'bubbles',
    recommendedPresetId: 'morning-joy',
  },
  {
    id: 'distracted',
    label: 'مشتّت من السكرول',
    reply: 'رمل الزِن والأمواج الهادئة هيساعدوا دماغك يصفى ويرتاح من الضوضاء',
    recommendedRealm: 'lotus',
    recommendedMode: 'sand',
    recommendedPresetId: 'ocean-calm',
  },
  {
    id: 'calm',
    label: 'رايق وهادي',
    reply: 'جميل! استمتع بعزف أوتار السماء تحت أضواء الفوانيس الدافئة',
    recommendedRealm: 'lantern',
    recommendedMode: 'harp',
    recommendedPresetId: 'cozy-night',
  },
  {
    id: 'joyful',
    label: 'مبسوط',
    reply: 'يا رب دايماً! حرّك بتلات الريح وارسم ألوان البهجة على الشاشة',
    recommendedRealm: 'jasmine',
    recommendedMode: 'petals',
    recommendedPresetId: 'morning-joy',
  },
];

export const CALM_MILESTONES: MilestoneDef[] = [
  {
    id: 'first-bloom',
    title: 'أول تفتّح',
    description: 'فتّح 10 أزهار لوتس في بِركة النغم',
    check: (s) => s.lotusesBloomed >= 10,
  },
  {
    id: 'bubble-joy',
    title: 'بهجة الفقاعات',
    description: 'فرقع 25 فقاعة مبهجة',
    check: (s) => s.bubblesPopped >= 25,
  },
  {
    id: 'sand-artist',
    title: 'نحّات السكينة',
    description: 'انقش 15 حركة في حديقة رمل الزِن',
    check: (s) => s.sandStrokes >= 15,
  },
  {
    id: 'sky-musician',
    title: 'عازف السماء',
    description: 'اعزف 20 نغمة على أوتار السماء',
    check: (s) => s.stringsPlucked >= 20,
  },
  {
    id: 'lantern-keeper',
    title: 'حارس الفوانيس',
    description: 'أطلق 10 فوانيس مضيئة في السماء',
    check: (s) => s.lanternsReleased >= 10,
  },
  {
    id: 'let-it-go',
    title: 'خفّة القلب',
    description: 'أطلق فكرة مُقلقة في فانوس للسماء',
    check: (s) => s.worriesReleased >= 1,
  },
  {
    id: 'sound-crafter',
    title: 'صانع الأجواء',
    description: 'احفظ خلطة صوتية خاصة بك',
    check: (_s, saved) => saved >= 1,
  },
  {
    id: 'anti-brainrot',
    title: 'انتصار على التشتت',
    description: 'اقضِ 5 دقائق من الهدوء والصفاء',
    check: (s) => s.totalCalmSeconds >= 300,
  },
];

export const CALM_WHISPERS: string[] = [
  'خُذ نفساً عميقاً... لا يوجد ما يستعجلك هنا',
  'تناغم جميل يملأ المكان بالهدوء',
  'عقلك يستحق هذه الاستراحة اللطيفة بعيداً عن التشتت',
  'كل لمسة ترسم نغمة دافئة جديدة',
  'أرخِ كتفيك وفكّك واستمتع بصفاء اللحظة',
  'لحظات صغيرة من البهجة تصنع فرقاً كبيراً في يومك',
  'دَع الضوضاء خلفك وتنفّس بهدوء',
  'إيقاعك الهادئ يبدو رائعاً الآن',
  'أنت تختار راحة بالك الآن — وهذه أجمل هدية لنفسك',
  'اسمح لذهنك أن يهدأ كصفحة ماء صافية',
];
