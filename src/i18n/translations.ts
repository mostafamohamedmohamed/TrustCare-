export type AppLanguage = 'en' | 'ar' | 'fr';

export interface Translations {
  brand: string;
  navServices: string;
  navTeam: string;
  navPricing: string;
  navAbout: string;
  navContact: string;
  bookAppointment: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroCta: string;
  nextSlotLabel: string;
  connectedPlatforms: string;
  adminDashboard: string;
  mobileApp: string;
  portfolioSlider: string;
  cinematicArc: string;
  clinicMapHours: string;
  statYears: string;
  statYearsSub: string;
  statPatients: string;
  statRating: string;
  statSameDay: string;
  servicesTitle: string;
  servicesSubtitle: string;
  viewFullPricing: string;
  bookService: string;
  teamTitle: string;
  teamSubtitle: string;
  allSpecialties: string;
  bookVisit: string;
  nextAvailableHeading: string;
  realTimeScheduling: string;
  reserveSlot: string;
  operatingHours: string;
  upcomingHolidays: string;
  pricingTitle: string;
  pricingSubtitle: string;
  pricingDisclaimer: string;
  thService: string;
  thDepartment: string;
  thDuration: string;
  thNotes: string;
  thFee: string;
  thAction: string;
  aboutTitle: string;
  aboutStory: string;
  aboutVisionLabel: string;
  aboutVision: string;
  insuranceTitle: string;
  faqTitle: string;
  faqSubtitle: string;
  contactTitle: string;
  contactSubtitle: string;
  sendMessageTitle: string;
  fieldName: string;
  fieldMobile: string;
  fieldMessage: string;
  sendBtn: string;
  sendingBtn: string;
  sentNotice: string;
  phoneLabel: string;
  whatsappLabel: string;
  whatsappAction: string;
  privacyPolicy: string;
  termsOfUse: string;
  refundPolicy: string;
  prefsButton: string;
  languageLabel: string;
  themeLabel: string;
  closeLabel: string;
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  en: {
    brand: 'TrustCare',
    navServices: 'Services',
    navTeam: 'Team',
    navPricing: 'Pricing',
    navAbout: 'About',
    navContact: 'Contact',
    bookAppointment: 'Book Appointment',
    heroEyebrow: 'Led by Dr. Layla Haddad, MD, FACP · 18 Years of Clinical Practice',
    heroHeadline: 'Where Every Visit Builds Trust.',
    heroSubtitle:
      'Primary care, pediatrics, cardiology diagnostics, telehealth consultations, and aesthetic dentistry united inside one calm clinic.',
    heroCta: 'Book an Appointment',
    nextSlotLabel: 'Next Slot',
    connectedPlatforms: 'Connected Platforms:',
    adminDashboard: 'Admin Dashboard',
    mobileApp: 'Patient Mobile App (iOS / Android)',
    portfolioSlider: 'Portfolio Slider',
    cinematicArc: 'Cinematic Arc',
    clinicMapHours: 'Clinic Map & Hours',
    statYears: 'yrs',
    statYearsSub: 'Lead clinical experience',
    statPatients: 'Patients cared for since 2008',
    statRating: 'verified reviews',
    statSameDay: 'Urgent consults seen same day',
    servicesTitle: 'Our Services',
    servicesSubtitle:
      'Eight coordinated specialties under one roof—from everyday family consultations and rapid diagnostics to remote telehealth and cosmetic dental care.',
    viewFullPricing: 'View full service menu & pricing',
    bookService: 'Book service',
    teamTitle: 'Medical Team & Expertise',
    teamSubtitle:
      'Board-certified physicians and dental specialists collaborating across shared clinical charts for seamless continuity of care.',
    allSpecialties: 'All',
    bookVisit: 'Book visit',
    nextAvailableHeading: 'Next Available Slot',
    realTimeScheduling: 'Real-Time Scheduling',
    reserveSlot: 'Reserve This Slot',
    operatingHours: 'Operating Hours',
    upcomingHolidays: 'Upcoming Holidays',
    pricingTitle: 'Service Menu & Transparent Pricing',
    pricingSubtitle:
      'Standard self-pay fees shown below. Insured patients pay only their applicable copay or deductible.',
    pricingDisclaimer: 'Prices may vary based on individual cases.',
    thService: 'Service',
    thDepartment: 'Department',
    thDuration: 'Duration',
    thNotes: 'Notes',
    thFee: 'Standard Fee',
    thAction: 'Action',
    aboutTitle: 'About TrustCare',
    aboutStory:
      'Founded in 2008 by Dr. Layla Haddad, TrustCare was built around a simple belief: strong clinical outcomes begin with unhurried conversations and coordinated diagnostics under one roof.',
    aboutVisionLabel: 'Our Vision:',
    aboutVision:
      'To combine hospital-grade internal medicine, cardiology, pediatrics, and restorative dental care inside an environment that feels restorative rather than rushed—backed by seamless digital records, live telehealth follow-ups, and transparent fees.',
    insuranceTitle: 'Accepted Insurance Partners',
    faqTitle: 'Frequently Asked Questions',
    faqSubtitle: 'Insurance, scheduling, cancellations, telehealth, lab turnaround, and privacy.',
    contactTitle: 'Contact & Clinic Location',
    contactSubtitle: 'Reach our patient care desk by form, phone, or WhatsApp, or visit us at',
    sendMessageTitle: 'Send a Message',
    fieldName: 'Name',
    fieldMobile: 'Mobile Number',
    fieldMessage: 'Message',
    sendBtn: 'Send Message',
    sendingBtn: 'Sending...',
    sentNotice: 'Message received. Our front desk will respond during operating hours.',
    phoneLabel: 'Telephone',
    whatsappLabel: 'WhatsApp Desk',
    whatsappAction: 'Message on WhatsApp',
    privacyPolicy: 'Privacy Policy',
    termsOfUse: 'Terms of Use',
    refundPolicy: 'Refund Policy',
    prefsButton: 'Language & Theme',
    languageLabel: 'Language',
    themeLabel: 'Theme Style',
    closeLabel: 'Close',
  },
  ar: {
    brand: 'تراست كير',
    navServices: 'الخدمات',
    navTeam: 'الفريق الطبي',
    navPricing: 'الأسعار',
    navAbout: 'عن العيادة',
    navContact: 'اتصل بنا',
    bookAppointment: 'احجز موعداً',
    heroEyebrow: 'بإشراف د. ليلى حداد، استشارية الطب الباطني · 18 عاماً من الخبرة السريرية',
    heroHeadline: 'حيث تبني كل زيارة ثقةً تدوم.',
    heroSubtitle:
      'الطب العام وطب الأطفال وأمراض القلب والتحاليل المخبرية والاستشارات عن بُعد وتجميل الأسنان في عيادة واحدة هادئة.',
    heroCta: 'احجز موعداً الآن',
    nextSlotLabel: 'أقرب موعد',
    connectedPlatforms: 'المنصات المتصلة:',
    adminDashboard: 'لوحة التحكم',
    mobileApp: 'تطبيق المرضى (iOS / Android)',
    portfolioSlider: 'معرض الأقسام',
    cinematicArc: 'العرض السينمائي',
    clinicMapHours: 'الموقع وساعات العمل',
    statYears: 'عاماً',
    statYearsSub: 'خبرة سريرية متقدمة',
    statPatients: 'مريضاً تمت رعايتهم منذ 2008',
    statRating: 'تقييماً موثقاً',
    statSameDay: 'المواعيد العاجلة في نفس اليوم',
    servicesTitle: 'خدماتنا الطبية',
    servicesSubtitle:
      'ثمانية تخصصات متكاملة تحت سقف واحد — من الاستشارات العائلية والتحاليل السريعة إلى الطب عن بُعد وتجميل الأسنان.',
    viewFullPricing: 'عرض قائمة الأسعار الكاملة',
    bookService: 'احجز الخدمة',
    teamTitle: 'الفريق الطبي والخبرات',
    teamSubtitle:
      'أطباء واستشاريون معتمدون يعملون معاً عبر ملفات طبية مشتركة لضمان استمرارية الرعاية.',
    allSpecialties: 'الكل',
    bookVisit: 'احجز زيارة',
    nextAvailableHeading: 'أقرب موعد متاح',
    realTimeScheduling: 'الحجز الفوري',
    reserveSlot: 'احجز هذا الموعد',
    operatingHours: 'ساعات العمل',
    upcomingHolidays: 'العطلات القادمة',
    pricingTitle: 'قائمة الخدمات والأسعار الشفافة',
    pricingSubtitle:
      'الأسعار المعروضة للدفع المباشر. يدفع المشتركون في التأمين نسبة التحمل فقط.',
    pricingDisclaimer: 'قد تختلف الأسعار حسب حالة كل مريض.',
    thService: 'الخدمة',
    thDepartment: 'القسم',
    thDuration: 'المدة',
    thNotes: 'ملاحظات',
    thFee: 'السعر',
    thAction: 'الحجز',
    aboutTitle: 'عن عيادة تراست كير (TrustCare)',
    aboutStory:
      'تأسست عيادة تراست كير عام 2008 على يد د. ليلى حداد، انطلاقاً من قناعة واضحة: النتائج الطبية المتميزة تبدأ بحوار هادئ وتشخيص دقيق متكامل تحت سقف واحد.',
    aboutVisionLabel: 'رؤيتنا:',
    aboutVision:
      'الجمع بين الطب الباطني وأمراض القلب وطب الأطفال وتجميل الأسنان في بيئة مريحة بعيداً عن الاستعجال — مدعومة بسجلات رقمية واستشارات مرئية وتسعير شفاف.',
    insuranceTitle: 'شركاء التأمين الطبي المعتمدون',
    faqTitle: 'الأسئلة الشائعة',
    faqSubtitle: 'التأمين، المواعيد، الإلغاء، الاستشارات عن بُعد، التحاليل، والخصوصية.',
    contactTitle: 'التواصل وموقع العيادة',
    contactSubtitle: 'تواصل مع مكتب خدمة المرضى عبر النموذج أو الهاتف أو واتساب، أو تفضّل بزيارتنا في:',
    sendMessageTitle: 'أرسل رسالة',
    fieldName: 'الاسم الكامل',
    fieldMobile: 'رقم الجوال',
    fieldMessage: 'الرسالة',
    sendBtn: 'إرسال الرسالة',
    sendingBtn: 'جارٍ الإرسال...',
    sentNotice: 'استلمنا رسالتك بنجاح، وسيتواصل معك فريق الاستقبال خلال ساعات العمل.',
    phoneLabel: 'الهاتف',
    whatsappLabel: 'واتساب العيادة',
    whatsappAction: 'راسلنا عبر واتساب',
    privacyPolicy: 'سياسة الخصوصية',
    termsOfUse: 'شروط الاستخدام',
    refundPolicy: 'سياسة الاسترداد والإلغاء',
    prefsButton: 'اللغة والمظهر',
    languageLabel: 'اللغة',
    themeLabel: 'نمط الألوان',
    closeLabel: 'إغلاق',
  },
  fr: {
    brand: 'TrustCare',
    navServices: 'Services',
    navTeam: 'Équipe',
    navPricing: 'Tarifs',
    navAbout: 'À propos',
    navContact: 'Contact',
    bookAppointment: 'Prendre rendez-vous',
    heroEyebrow: 'Dirigée par Dre Layla Haddad · 18 ans de pratique clinique',
    heroHeadline: 'Où chaque visite inspire confiance.',
    heroSubtitle:
      'Médecine générale, pédiatrie, cardiologie, téléconsultation et dentisterie esthétique réunies dans une clinique apaisante.',
    heroCta: 'Prendre rendez-vous',
    nextSlotLabel: 'Prochain créneau',
    connectedPlatforms: 'Plateformes connectées :',
    adminDashboard: 'Tableau de bord',
    mobileApp: 'Application mobile',
    portfolioSlider: 'Galerie des pôles',
    cinematicArc: 'Arc cinématique',
    clinicMapHours: 'Plan et horaires',
    statYears: 'ans',
    statYearsSub: 'Expérience clinique',
    statPatients: 'Patients suivis depuis 2008',
    statRating: 'avis vérifiés',
    statSameDay: 'Urgences reçues le jour même',
    servicesTitle: 'Nos Services',
    servicesSubtitle:
      'Huit spécialités coordonnées sous un même toit, de la consultation familiale à la téléconsultation et au blanchiment dentaire.',
    viewFullPricing: 'Voir tous les tarifs',
    bookService: 'Réserver',
    teamTitle: 'Équipe Médicale & Expertise',
    teamSubtitle:
      'Médecins certifiés et spécialistes collaborant autour de dossiers partagés pour un suivi continu.',
    allSpecialties: 'Tous',
    bookVisit: 'Réserver',
    nextAvailableHeading: 'Prochain Créneau Libre',
    realTimeScheduling: 'Planification en direct',
    reserveSlot: 'Réserver ce créneau',
    operatingHours: 'Horaires d’ouverture',
    upcomingHolidays: 'Jours fériés à venir',
    pricingTitle: 'Menu des services et tarifs transparents',
    pricingSubtitle:
      'Tarifs standards indiqués ci-dessous. Les patients assurés règlent uniquement leur ticket modérateur.',
    pricingDisclaimer: 'Les prix peuvent varier selon chaque cas individuel.',
    thService: 'Service',
    thDepartment: 'Département',
    thDuration: 'Durée',
    thNotes: 'Notes',
    thFee: 'Tarif',
    thAction: 'Action',
    aboutTitle: 'À propos de TrustCare',
    aboutStory:
      'Fondée en 2008 par Dre Layla Haddad, notre clinique repose sur une conviction simple : des soins d’excellence commencent par l’écoute et un diagnostic coordonné.',
    aboutVisionLabel: 'Notre vision :',
    aboutVision:
      'Associer médecine interne, cardiologie, pédiatrie et soins dentaires dans un cadre apaisant soutenu par des dossiers numériques et une tarification claire.',
    insuranceTitle: 'Assurances acceptées',
    faqTitle: 'Questions Fréquentes',
    faqSubtitle: 'Assurances, rendez-vous, annulations, télémédecine et confidentialité.',
    contactTitle: 'Contact & Localisation',
    contactSubtitle: 'Joignez notre accueil par formulaire, téléphone ou WhatsApp, ou rendez-nous visite au',
    sendMessageTitle: 'Envoyer un message',
    fieldName: 'Nom',
    fieldMobile: 'Téléphone mobile',
    fieldMessage: 'Message',
    sendBtn: 'Envoyer',
    sendingBtn: 'Envoi...',
    sentNotice: 'Message reçu. Notre équipe vous répondra pendant les horaires d’ouverture.',
    phoneLabel: 'Téléphone',
    whatsappLabel: 'WhatsApp',
    whatsappAction: 'Écrire sur WhatsApp',
    privacyPolicy: 'Confidentialité',
    termsOfUse: 'Conditions',
    refundPolicy: 'Remboursements',
    prefsButton: 'Langue & Thème',
    languageLabel: 'Langue',
    themeLabel: 'Thème visuel',
    closeLabel: 'Fermer',
  },
};

export const SPECIALTY_LABELS: Record<AppLanguage, Record<string, string>> = {
  en: {},
  ar: {
    All: 'الكل',
    'Internal Medicine': 'الطب الباطني',
    Cardiology: 'أمراض القلب',
    Pediatrics: 'طب الأطفال',
    Dental: 'طب وتجميل الأسنان',
  },
  fr: {
    All: 'Tous',
    'Internal Medicine': 'Médecine interne',
    Cardiology: 'Cardiologie',
    Pediatrics: 'Pédiatrie',
    Dental: 'Dentaire',
  },
};
