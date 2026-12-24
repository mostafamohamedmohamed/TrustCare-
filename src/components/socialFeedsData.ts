export type SocialPlatform = 'instagram' | 'facebook' | 'twitter' | 'youtube' | 'tiktok';

export interface SocialPost {
  id: string;
  platform: SocialPlatform;
  handle: string;
  author: string;
  authorAr: string;
  authorFr: string;
  timestamp: string;
  timestampAr: string;
  timestampFr: string;
  title?: string;
  titleAr?: string;
  titleFr?: string;
  caption: string;
  captionAr: string;
  captionFr: string;
  hashtags: string[];
  image?: string;
  objectPosition?: string;
  url: string;
  metrics: {
    primaryLabel: string;
    primaryLabelAr: string;
    primaryValue: string;
    secondaryLabel: string;
    secondaryLabelAr: string;
    secondaryValue: string;
    numericScore: number;
  };
  duration?: string;
  audioTrack?: string;
  audioTrackAr?: string;
  isThread?: boolean;
  threadReplies?: number;
  eventDate?: string;
  eventDateAr?: string;
  eventLocation?: string;
  eventLocationAr?: string;
  chapters?: { time: string; label: string; labelAr: string }[];
  relatedServiceId?: string;
  relatedDoctorId?: string;
}

export interface PlatformMeta {
  id: SocialPlatform;
  name: string;
  nameAr: string;
  nameFr: string;
  handle: string;
  url: string;
  followers: string;
  followersLabel: string;
  followersLabelAr: string;
  description: string;
  descriptionAr: string;
}

export const SOCIAL_PLATFORMS: PlatformMeta[] = [
  {
    id: 'instagram',
    name: 'Instagram',
    nameAr: 'إنستغرام',
    nameFr: 'Instagram',
    handle: '@trustcare.clinic',
    url: 'https://instagram.com/trustcare.clinic',
    followers: '28.4K',
    followersLabel: 'followers',
    followersLabelAr: 'متابع',
    description: 'Daily wellness photography, clinic spaces, and preventive reminders.',
    descriptionAr: 'صور يومية من أجنحة العيادة ونصائح الوقاية الصحية.',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    nameAr: 'فيسبوك',
    nameFr: 'Facebook',
    handle: 'TrustCare',
    url: 'https://facebook.com/trustcaremedical',
    followers: '19.2K',
    followersLabel: 'community members',
    followersLabelAr: 'عضو في المجتمع',
    description: 'Community screening days, clinic announcements, and family guides.',
    descriptionAr: 'أيام الفحص المجتمعي وإعلانات العيادة وإرشادات الأسرة.',
  },
  {
    id: 'twitter',
    name: 'Custom Twitter',
    nameAr: 'تويتر / X المخصّص',
    nameFr: 'Twitter / X personnalisé',
    handle: '@trustcaremed',
    url: 'https://x.com/trustcaremed',
    followers: '14.8K',
    followersLabel: 'followers',
    followersLabelAr: 'متابع',
    description: 'Customizable timeline with clinic threads, doctor Q&As, and saved topics.',
    descriptionAr: 'خلاصة مخصّصة قابلة للبحث والفرز تضم خيوط الأطباء وإجابات الأسئلة.',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    nameAr: 'يوتيوب',
    nameFr: 'YouTube',
    handle: '@TrustCareMedical',
    url: 'https://youtube.com/@TrustCareMedical',
    followers: '42.6K',
    followersLabel: 'subscribers',
    followersLabelAr: 'مشترك',
    description: 'In-depth doctor explainers on cardiology, pediatrics, and lab results.',
    descriptionAr: 'شروحات طبية مفصّلة من الأطباء حول القلب والأطفال والتحاليل.',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    nameAr: 'تيك توك',
    nameFr: 'TikTok',
    handle: '@trustcare.health',
    url: 'https://tiktok.com/@trustcare.health',
    followers: '64.1K',
    followersLabel: 'followers',
    followersLabelAr: 'متابع',
    description: 'Quick 45-second physician tips, dental care myths, and clinic tours.',
    descriptionAr: 'نصائح طبية سريعة خلال 45 ثانية وجولات قصيرة داخل العيادة.',
  },
];

export const INITIAL_SOCIAL_POSTS: SocialPost[] = [
  // Instagram (3)
  {
    id: 'ig-1',
    platform: 'instagram',
    handle: '@trustcare.clinic',
    author: 'TrustCare',
    authorAr: 'تراست كير',
    authorFr: 'TrustCare',
    timestamp: '2h ago',
    timestampAr: 'منذ ساعتين',
    timestampFr: 'Il y a 2 h',
    caption:
      'Morning light across our limestone main pavilion. We replaced crowded waiting rooms with acoustic private seating so your visit begins calmly.',
    captionAr:
      'ضوء الصباح يتسلل عبر الجناح الرئيسي. استبدلنا صالات الانتظار المزدحمة بمساحات خاصة وهادئة لتبدأ زيارتك بكل طمأنينة.',
    captionFr:
      'Lumière matinale dans notre pavillon principal en pierre calcaire pour des visites apaisées.',
    hashtags: ['#ClinicArchitecture', '#CalmCare', '#TrustCare'],
    image: '/src/assets/images/hero_clinic_arab_reception_1798110246542.jpg',
    objectPosition: 'center center',
    url: 'https://instagram.com/trustcare.clinic',
    metrics: {
      primaryLabel: 'Likes',
      primaryLabelAr: 'إعجاب',
      primaryValue: '1,482',
      secondaryLabel: 'Comments',
      secondaryLabelAr: 'تعليق',
      secondaryValue: '64',
      numericScore: 1482,
    },
    relatedServiceId: 'srv-general',
  },
  {
    id: 'ig-2',
    platform: 'instagram',
    handle: '@trustcare.clinic',
    author: 'Dr. Layla Haddad',
    authorAr: 'د. ليلى حداد',
    authorFr: 'Dre Layla Haddad',
    timestamp: '1d ago',
    timestampAr: 'منذ يوم',
    timestampFr: 'Il y a 1 j',
    caption:
      'Three subtle markers we always include in your annual preventive blood panel: ApoB, hs-CRP, and Vitamin D alongside standard thyroid and metabolic screening.',
    captionAr:
      'ثلاثة مؤشرات دقيقة نحرص على إدراجها في فحص الدم السنوي الوقائي: ApoB وhs-CRP وفيتامين د إلى جانب وظائف الغدة الدرقية والأيض.',
    captionFr:
      'Trois biomarqueurs clés inclus dans notre bilan sanguin préventif annuel.',
    hashtags: ['#PreventiveCare', '#InternalMedicine', '#LabResults'],
    image: '/src/assets/images/doctor_arab_female_cmo_1798110246871.jpg',
    objectPosition: 'center top',
    url: 'https://instagram.com/trustcare.clinic',
    metrics: {
      primaryLabel: 'Likes',
      primaryLabelAr: 'إعجاب',
      primaryValue: '2,190',
      secondaryLabel: 'Comments',
      secondaryLabelAr: 'تعليق',
      secondaryValue: '118',
      numericScore: 2190,
    },
    relatedDoctorId: 'doc-jenkins',
    relatedServiceId: 'srv-executive',
  },
  {
    id: 'ig-3',
    platform: 'instagram',
    handle: '@trustcare.clinic',
    author: 'Dr. Rami Khoury',
    authorAr: 'د. رامي خوري',
    authorFr: 'Dr Rami Khoury',
    timestamp: '3d ago',
    timestampAr: 'منذ 3 أيام',
    timestampFr: 'Il y a 3 j',
    caption:
      'Healthy whitening never rushes enamel hydration. Our studio protocol calibrates a natural shade lift with desensitizing minerals built in.',
    captionAr:
      'التبييض الآمن لا يضرّ بمينا الأسنان. يعتمد بروتوكولنا داخل العيادة على تفتيح طبيعي مدعّم بمعادن تقلّل الحساسية.',
    captionFr:
      'Un éclaircissement dentaire sûr respectant l’hydratation de l’émail.',
    hashtags: ['#DentalAesthetics', '#OralHealth', '#SmileCare'],
    image: '/src/assets/images/doctor_arab_male_dental_1798110247366.jpg',
    objectPosition: 'center top',
    url: 'https://instagram.com/trustcare.clinic',
    metrics: {
      primaryLabel: 'Likes',
      primaryLabelAr: 'إعجاب',
      primaryValue: '986',
      secondaryLabel: 'Comments',
      secondaryLabelAr: 'تعليق',
      secondaryValue: '42',
      numericScore: 986,
    },
    relatedDoctorId: 'doc-turner',
    relatedServiceId: 'srv-whitening',
  },

  // Facebook (3)
  {
    id: 'fb-1',
    platform: 'facebook',
    handle: 'TrustCare',
    author: 'TrustCare',
    authorAr: 'تراست كير',
    authorFr: 'TrustCare',
    timestamp: '5h ago',
    timestampAr: 'منذ 5 ساعات',
    timestampFr: 'Il y a 5 h',
    title: 'Community Heart Screening & Blood Pressure Morning',
    titleAr: 'يوم الفحص المجتمعي لصحة القلب وضغط الدم',
    titleFr: 'Matinée communautaire de dépistage cardiaque',
    caption:
      'Join Dr. Tariq Al-Mansour this Saturday for complimentary resting blood pressure checks, lipid consultations, and guided ECG Q&A sessions for local families.',
    captionAr:
      'انضموا إلى د. طارق المنصور يوم السبت لإجراء قياسات مجانية لضغط الدم واستشارات الكوليسترول وجلسات توعية مفتوحة حول تخطيط القلب.',
    captionFr:
      'Rejoignez Dr Tariq Al-Mansour ce samedi pour des bilans de tension gratuits et des conseils cardiovasculaires.',
    hashtags: ['#CommunityHealth', '#HeartHealth'],
    image: '/src/assets/images/doctor_arab_male_cardio_1798110246256.jpg',
    objectPosition: 'center top',
    url: 'https://facebook.com/trustcaremedical',
    eventDate: 'Saturday · 09:00 – 13:00',
    eventDateAr: 'السبت · 09:00 – 13:00',
    eventLocation: 'Main Pavilion, 410 Alderwood Way',
    eventLocationAr: 'الجناح الرئيسي، 410 شارع Alderwood Way',
    metrics: {
      primaryLabel: 'Reactions',
      primaryLabelAr: 'تفاعل',
      primaryValue: '642',
      secondaryLabel: 'Going',
      secondaryLabelAr: 'مهتم',
      secondaryValue: '184',
      numericScore: 642,
    },
    relatedDoctorId: 'doc-tanaka',
    relatedServiceId: 'srv-cardio',
  },
  {
    id: 'fb-2',
    platform: 'facebook',
    handle: 'TrustCare',
    author: 'TrustCare Pediatrics Team',
    authorAr: 'فريق طب الأطفال في تراست كير',
    authorFr: 'Équipe de pédiatrie Alderwood',
    timestamp: '2d ago',
    timestampAr: 'منذ يومين',
    timestampFr: 'Il y a 2 j',
    title: 'Back-to-School Checkup & Immunization Schedule Guide',
    titleAr: 'دليل الفحوصات المدرسية وجداول تطعيمات الأطفال',
    titleFr: 'Guide des visites scolaires et vaccins',
    caption:
      'Same-day morning pediatric slots are now reserved for sick visits and school forms. Parents can download digital immunization certificates directly from the patient companion app.',
    captionAr:
      'خصّصنا مواعيد صباحية في نفس اليوم لزيارات الأطفال العاجلة ونماذج المدارس، مع إمكانية تحميل شهادات التطعيم الرقمية مباشرة عبر التطبيق.',
    captionFr:
      'Créneaux pédiatriques réservés chaque matin avec certificats numériques dans l’application.',
    hashtags: ['#Pediatrics', '#FamilyCare'],
    image: '/src/assets/images/doctor_arab_female_pediatric_1798110246249.jpg',
    objectPosition: 'center top',
    url: 'https://facebook.com/trustcaremedical',
    metrics: {
      primaryLabel: 'Reactions',
      primaryLabelAr: 'تفاعل',
      primaryValue: '418',
      secondaryLabel: 'Shares',
      secondaryLabelAr: 'مشاركة',
      secondaryValue: '97',
      numericScore: 418,
    },
    relatedDoctorId: 'doc-roberts',
    relatedServiceId: 'srv-pediatrics',
  },
  {
    id: 'fb-3',
    platform: 'facebook',
    handle: 'TrustCare',
    author: 'TrustCare Patient Desk',
    authorAr: 'مكتب رعاية المرضى',
    authorFr: 'Accueil patients Alderwood',
    timestamp: '5d ago',
    timestampAr: 'منذ 5 أيام',
    timestampFr: 'Il y a 5 j',
    title: 'Extended Saturday Hours & Quiet Acoustic Suites',
    titleAr: 'تمديد ساعات العمل يوم السبت والأجنحة الخاصة الجديدة',
    titleFr: 'Horaires élargis le samedi et suites acoustiques',
    caption:
      'Our Saturday clinic desk now stays open until 15:00 with on-site phlebotomy and encrypted telehealth prescription renewals for patients who cannot visit on weekdays.',
    captionAr:
      'أصبح مكتب العيادة مفتوحاً يوم السبت حتى الساعة 15:00 مع خدمات سحب العينات المخبرية وتجديد الوصفات الطبية عبر الاستشارة المرئية.',
    captionFr:
      'Ouverture prolongée le samedi jusqu’à 15h00 avec laboratoire sur place et téléconsultation.',
    hashtags: ['#ClinicHours', '#Telehealth'],
    url: 'https://facebook.com/trustcaremedical',
    metrics: {
      primaryLabel: 'Reactions',
      primaryLabelAr: 'تفاعل',
      primaryValue: '309',
      secondaryLabel: 'Shares',
      secondaryLabelAr: 'مشاركة',
      secondaryValue: '51',
      numericScore: 309,
    },
    relatedServiceId: 'srv-telehealth',
  },

  // Custom Twitter / X (4)
  {
    id: 'tw-1',
    platform: 'twitter',
    handle: '@trustcaremed',
    author: 'Dr. Tariq Al-Mansour',
    authorAr: 'د. طارق المنصور',
    authorFr: 'Dr Tariq Al-Mansour',
    timestamp: '38m ago',
    timestampAr: 'منذ 38 دقيقة',
    timestampFr: 'Il y a 38 min',
    caption:
      'Quick thread on resting blood pressure accuracy: sit quietly for 5 minutes, feet flat on the floor, arm supported at heart level, and avoid coffee for 30 minutes prior. Small technique shifts prevent false elevations.',
    captionAr:
      'خيط سريع حول دقّة قياس ضغط الدم: اجلس بهدوء لخمس دقائق، وضع قدميك بشكل مستوٍ على الأرض، وأسند ذراعك بمستوى القلب، وتجنّب القهوة قبل القياس بـ 30 دقيقة.',
    captionFr:
      'Fil rapide sur la mesure précise de la tension artérielle au repos.',
    hashtags: ['#HeartHealth', '#Cardiology', '#Thread'],
    isThread: true,
    threadReplies: 6,
    url: 'https://x.com/trustcaremed',
    metrics: {
      primaryLabel: 'Likes',
      primaryLabelAr: 'إعجاب',
      primaryValue: '842',
      secondaryLabel: 'Reposts',
      secondaryLabelAr: 'إعادة نشر',
      secondaryValue: '219',
      numericScore: 842,
    },
    relatedDoctorId: 'doc-tanaka',
    relatedServiceId: 'srv-cardio',
  },
  {
    id: 'tw-2',
    platform: 'twitter',
    handle: '@trustcaremed',
    author: 'TrustCare',
    authorAr: 'تراست كير',
    authorFr: 'TrustCare',
    timestamp: '6h ago',
    timestampAr: 'منذ 6 ساعات',
    timestampFr: 'Il y a 6 h',
    caption:
      'Inside our quiet consultation suite before the morning appointments begin. Unhurried 45-minute visits mean patients leave with clear written action plans instead of unanswered questions.',
    captionAr:
      'لقطة من جناح الاستشارات الهادئ قبل بدء مواعيد الصباح. نخصّص 45 دقيقة لكل مريض ليغادر بخطة واضحة ومكتوبة بدلاً من التساؤلات غير المجاب عنها.',
    captionFr:
      'Notre suite de consultation silencieuse avant les rendez-vous du matin.',
    hashtags: ['#CalmCare', '#ClinicDesign', '#PrimaryCare'],
    image: '/src/assets/images/clinic_arab_consultation_1798110247753.jpg',
    objectPosition: 'center center',
    url: 'https://x.com/trustcaremed',
    metrics: {
      primaryLabel: 'Likes',
      primaryLabelAr: 'إعجاب',
      primaryValue: '519',
      secondaryLabel: 'Reposts',
      secondaryLabelAr: 'إعادة نشر',
      secondaryValue: '78',
      numericScore: 519,
    },
    relatedServiceId: 'srv-general',
  },
  {
    id: 'tw-3',
    platform: 'twitter',
    handle: '@trustcaremed',
    author: 'Dr. Nadia Karim',
    authorAr: 'د. نادية كريم',
    authorFr: 'Dre Nadia Karim',
    timestamp: '1d ago',
    timestampAr: 'منذ يوم',
    timestampFr: 'Il y a 1 j',
    caption:
      'Parents often ask when a mild fever warrants a telehealth check vs. an in-person exam. Hydration, breathing comfort, and alertness matter more than the exact thermometer number alone.',
    captionAr:
      'يسأل الأهالي كثيراً متى تستدعي الحرارة البسيطة استشارة مرئية أو فحصاً حضورياً؟ الترطيب وراحة التنفّس ودرجة النشاط مؤشرات أهم من رقم ميزان الحرارة وحده.',
    captionFr:
      'Conseils pédiatriques : hydratation et confort respiratoire avant tout face à une fièvre légère.',
    hashtags: ['#Pediatrics', '#Telehealth', '#ParentTips'],
    isThread: true,
    threadReplies: 4,
    url: 'https://x.com/trustcaremed',
    metrics: {
      primaryLabel: 'Likes',
      primaryLabelAr: 'إعجاب',
      primaryValue: '1,104',
      secondaryLabel: 'Reposts',
      secondaryLabelAr: 'إعادة نشر',
      secondaryValue: '305',
      numericScore: 1104,
    },
    relatedDoctorId: 'doc-roberts',
    relatedServiceId: 'srv-pediatrics',
  },
  {
    id: 'tw-4',
    platform: 'twitter',
    handle: '@trustcaremed',
    author: 'Dr. Layla Haddad',
    authorAr: 'د. ليلى حداد',
    authorFr: 'Dre Layla Haddad',
    timestamp: '2d ago',
    timestampAr: 'منذ يومين',
    timestampFr: 'Il y a 2 j',
    caption:
      'Routine blood chemistry and thyroid panels drawn before 11:00 AM at Alderwood are now posting directly into patient dashboards within 24 hours with plain-language doctor notes.',
    captionAr:
      'نتائج تحاليل الدم ووظائف الغدة الدرقية المسحوبة قبل الساعة 11 صباحاً أصبحت تظهر في حساب المريض خلال 24 ساعة مرفقة بملاحظة الطبيب.',
    captionFr:
      'Résultats d’analyses disponibles sous 24 h avec notes claires du médecin.',
    hashtags: ['#LabResults', '#PrimaryCare', '#DigitalHealth'],
    url: 'https://x.com/trustcaremed',
    metrics: {
      primaryLabel: 'Likes',
      primaryLabelAr: 'إعجاب',
      primaryValue: '633',
      secondaryLabel: 'Reposts',
      secondaryLabelAr: 'إعادة نشر',
      secondaryValue: '141',
      numericScore: 633,
    },
    relatedDoctorId: 'doc-jenkins',
    relatedServiceId: 'srv-lab',
  },

  // YouTube (3)
  {
    id: 'yt-1',
    platform: 'youtube',
    handle: '@TrustCareMedical',
    author: 'Dr. Tariq Al-Mansour',
    authorAr: 'د. طارق المنصور',
    authorFr: 'Dr Tariq Al-Mansour',
    timestamp: '4d ago',
    timestampAr: 'منذ 4 أيام',
    timestampFr: 'Il y a 4 j',
    title: 'Understanding Your 12-Lead ECG & Heart Screening Results',
    titleAr: 'دليلك المبسط لفهم تخطيط القلب (ECG) ونتائج فحص القلب',
    titleFr: 'Comprendre votre ECG 12 dérivations',
    caption:
      'A clear walkthrough of what preventive cardiologists inspect during a 45-minute baseline heart screening, from resting rhythm to ApoB lipid markers.',
    captionAr:
      'شرح عملي ومبسّط لما يفحصه طبيب القلب الوقائي خلال جلسة التقييم القلبية، بدءاً من نظم القلب في وضع الراحة وحتى مؤشرات الدهون.',
    captionFr:
      'Explication claire de chaque étape d’un bilan cardiaque préventif.',
    hashtags: ['#Cardiology', '#ECG', '#HeartHealth'],
    image: '/src/assets/images/doctor_arab_male_cardio_1798110246256.jpg',
    objectPosition: 'center top',
    duration: '12:48',
    url: 'https://youtube.com/@TrustCareMedical',
    chapters: [
      { time: '00:00', label: 'Why baseline ECG matters', labelAr: 'أهمية تخطيط القلب الأساسي' },
      { time: '04:15', label: 'Reading resting rhythm cleanly', labelAr: 'قراءة نبض الراحة بوضوح' },
      { time: '08:30', label: 'Combining ECG with lipid labs', labelAr: 'ربط التخطيط بتحاليل الدهون' },
    ],
    metrics: {
      primaryLabel: 'Views',
      primaryLabelAr: 'مشاهدة',
      primaryValue: '18.4K',
      secondaryLabel: 'Likes',
      secondaryLabelAr: 'إعجاب',
      secondaryValue: '1.2K',
      numericScore: 18400,
    },
    relatedDoctorId: 'doc-tanaka',
    relatedServiceId: 'srv-cardio',
  },
  {
    id: 'yt-2',
    platform: 'youtube',
    handle: '@TrustCareMedical',
    author: 'Dr. Layla Haddad',
    authorAr: 'د. ليلى حداد',
    authorFr: 'Dre Layla Haddad',
    timestamp: '1w ago',
    timestampAr: 'منذ أسبوع',
    timestampFr: 'Il y a 1 sem',
    title: 'Annual Preventive Lab Panel Explained in Plain Language',
    titleAr: 'شرح تحاليل الفحص الوقائي السنوي بلغة واضحة وبسيطة',
    titleFr: 'Le bilan préventif annuel expliqué simplement',
    caption:
      'Learn how metabolic panels, fasting insulin, thyroid TSH, and vitamin D levels fit together into one practical annual health roadmap.',
    captionAr:
      'تعرّف على كيفية ترابط مؤشرات الأيض والغدة الدرقية وفيتامين د لتكوين خارطة صحية سنوية واضحة وقابلة للتطبيق.',
    captionFr:
      'Comment lire vos bilans thyroïdiens, métaboliques et vitaminiques.',
    hashtags: ['#LabResults', '#PreventiveCare'],
    image: '/src/assets/images/doctor_arab_female_cmo_1798110246871.jpg',
    objectPosition: 'center top',
    duration: '15:20',
    url: 'https://youtube.com/@TrustCareMedical',
    chapters: [
      { time: '00:00', label: 'Before your blood draw', labelAr: 'التحضير قبل سحب العينة' },
      { time: '06:10', label: 'Thyroid & fatigue markers', labelAr: 'مؤشرات الغدة الدرقية والإرهاق' },
      { time: '11:45', label: 'Planning next-year targets', labelAr: 'وضع أهداف السنة القادمة' },
    ],
    metrics: {
      primaryLabel: 'Views',
      primaryLabelAr: 'مشاهدة',
      primaryValue: '24.9K',
      secondaryLabel: 'Likes',
      secondaryLabelAr: 'إعجاب',
      secondaryValue: '1.9K',
      numericScore: 24900,
    },
    relatedDoctorId: 'doc-jenkins',
    relatedServiceId: 'srv-executive',
  },
  {
    id: 'yt-3',
    platform: 'youtube',
    handle: '@TrustCareMedical',
    author: 'Dr. Nadia Karim',
    authorAr: 'د. نادية كريم',
    authorFr: 'Dre Nadia Karim',
    timestamp: '2w ago',
    timestampAr: 'منذ أسبوعين',
    timestampFr: 'Il y a 2 sem',
    title: 'Inside Our Calm Family-Centered Pediatric Suite',
    titleAr: 'جولة داخل جناح طب الأطفال الهادئ والمصمّم لراحة الأسرة',
    titleFr: 'Visite de notre suite pédiatrique apaisante',
    caption:
      'How softer acoustics, daylight, and unhurried appointments help young children feel genuinely safe during checkups and vaccinations.',
    captionAr:
      'كيف يساعد العزل الصوتي والضوء الطبيعي والمواعيد المتأنّية في منح الأطفال شعوراً بالأمان أثناء الفحص والتطعيمات.',
    captionFr:
      'Comment l’acoustique douce rassure les enfants lors des consultations.',
    hashtags: ['#Pediatrics', '#ClinicTour'],
    image: '/src/assets/images/doctor_arab_female_pediatric_1798110246249.jpg',
    objectPosition: 'center top',
    duration: '08:14',
    url: 'https://youtube.com/@TrustCareMedical',
    chapters: [
      { time: '00:00', label: 'Sensory-friendly arrival', labelAr: 'استقبال مريح للطفل' },
      { time: '03:50', label: 'Gentle immunization room', labelAr: 'غرفة تطعيم هادئة' },
    ],
    metrics: {
      primaryLabel: 'Views',
      primaryLabelAr: 'مشاهدة',
      primaryValue: '9.6K',
      secondaryLabel: 'Likes',
      secondaryLabelAr: 'إعجاب',
      secondaryValue: '740',
      numericScore: 9600,
    },
    relatedDoctorId: 'doc-roberts',
    relatedServiceId: 'srv-pediatrics',
  },

  // TikTok (4)
  {
    id: 'tt-1',
    platform: 'tiktok',
    handle: '@trustcare.health',
    author: 'Dr. Rami Khoury',
    authorAr: 'د. رامي خوري',
    authorFr: 'Dr Rami Khoury',
    timestamp: '9h ago',
    timestampAr: 'منذ 9 ساعات',
    timestampFr: 'Il y a 9 h',
    caption: '3 enamel-safe habits to keep whitening results natural without sensitivity.',
    captionAr: '3 عادات تحافظ على بياض أسنانك الطبيعي بعد التبييض دون أي حساسية.',
    captionFr: '3 habitudes pour préserver l’émail après un blanchiment.',
    hashtags: ['#DentalTips', '#Whitening', '#HealthShorts'],
    image: '/src/assets/images/doctor_arab_male_dental_1798110247366.jpg',
    objectPosition: 'center top',
    duration: '0:46',
    audioTrack: 'Original audio · Dr. Rami Khoury',
    audioTrackAr: 'صوت أصلي · د. رامي خوري',
    url: 'https://tiktok.com/@trustcare.health',
    metrics: {
      primaryLabel: 'Views',
      primaryLabelAr: 'مشاهدة',
      primaryValue: '54.2K',
      secondaryLabel: 'Likes',
      secondaryLabelAr: 'إعجاب',
      secondaryValue: '4.1K',
      numericScore: 54200,
    },
    relatedDoctorId: 'doc-turner',
    relatedServiceId: 'srv-whitening',
  },
  {
    id: 'tt-2',
    platform: 'tiktok',
    handle: '@trustcare.health',
    author: 'Dr. Nadia Karim',
    authorAr: 'د. نادية كريم',
    authorFr: 'Dre Nadia Karim',
    timestamp: '1d ago',
    timestampAr: 'منذ يوم',
    timestampFr: 'Il y a 1 j',
    caption: 'What to pack in your 2-minute pediatric sick-visit checklist before arriving.',
    captionAr: 'قائمة سريعة قبل زيارة طفلك المرضية للعيادة في دقيقتين.',
    captionFr: 'Check-list rapide avant une visite pédiatrique.',
    hashtags: ['#Pediatrics', '#ParentTips'],
    image: '/src/assets/images/doctor_arab_female_pediatric_1798110246249.jpg',
    objectPosition: 'center top',
    duration: '0:52',
    audioTrack: 'Original audio · Dr. Nadia Karim',
    audioTrackAr: 'صوت أصلي · د. نادية كريم',
    url: 'https://tiktok.com/@trustcare.health',
    metrics: {
      primaryLabel: 'Views',
      primaryLabelAr: 'مشاهدة',
      primaryValue: '39.8K',
      secondaryLabel: 'Likes',
      secondaryLabelAr: 'إعجاب',
      secondaryValue: '3.2K',
      numericScore: 39800,
    },
    relatedDoctorId: 'doc-roberts',
    relatedServiceId: 'srv-pediatrics',
  },
  {
    id: 'tt-3',
    platform: 'tiktok',
    handle: '@trustcare.health',
    author: 'Dr. Tariq Al-Mansour',
    authorAr: 'د. طارق المنصور',
    authorFr: 'Dr Tariq Al-Mansour',
    timestamp: '3d ago',
    timestampAr: 'منذ 3 أيام',
    timestampFr: 'Il y a 3 j',
    caption: 'POV: Your blood pressure cuff reads 15 points too high because of arm posture.',
    captionAr: 'خطأ شائع يرفع قراءة ضغط الدم 15 درجة بسبب وضعية الذراع أثناء القياس.',
    captionFr: 'L’erreur de posture qui fausse votre mesure de tension.',
    hashtags: ['#Cardiology', '#HeartHealth'],
    image: '/src/assets/images/doctor_arab_male_cardio_1798110246256.jpg',
    objectPosition: 'center top',
    duration: '0:38',
    audioTrack: 'Original audio · TrustCare Cardio',
    audioTrackAr: 'صوت أصلي · قسم القلب',
    url: 'https://tiktok.com/@trustcare.health',
    metrics: {
      primaryLabel: 'Views',
      primaryLabelAr: 'مشاهدة',
      primaryValue: '81.5K',
      secondaryLabel: 'Likes',
      secondaryLabelAr: 'إعجاب',
      secondaryValue: '6.8K',
      numericScore: 81500,
    },
    relatedDoctorId: 'doc-tanaka',
    relatedServiceId: 'srv-cardio',
  },
  {
    id: 'tt-4',
    platform: 'tiktok',
    handle: '@trustcare.health',
    author: 'TrustCare',
    authorAr: 'تراست كير',
    authorFr: 'TrustCare',
    timestamp: '5d ago',
    timestampAr: 'منذ 5 أيام',
    timestampFr: 'Il y a 5 j',
    caption: '30-second walk through our acoustic private clinic pavilion at sunrise.',
    captionAr: 'جولة سريعة خلال 30 ثانية داخل أجنحة العيادة الهادئة مع شروق الشمس.',
    captionFr: 'Visite de 30 secondes de nos suites silencieuses au lever du jour.',
    hashtags: ['#ClinicTour', '#CalmCare'],
    image: '/src/assets/images/hero_clinic_arab_reception_1798110246542.jpg',
    objectPosition: 'center center',
    duration: '0:31',
    audioTrack: 'Ambient studio · TrustCare',
    audioTrackAr: 'موسيقى هادئة · تراست كير',
    url: 'https://tiktok.com/@trustcare.health',
    metrics: {
      primaryLabel: 'Views',
      primaryLabelAr: 'مشاهدة',
      primaryValue: '46.0K',
      secondaryLabel: 'Likes',
      secondaryLabelAr: 'إعجاب',
      secondaryValue: '3.9K',
      numericScore: 46000,
    },
    relatedServiceId: 'srv-general',
  },
];
