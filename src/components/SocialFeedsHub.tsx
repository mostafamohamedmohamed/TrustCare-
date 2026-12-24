import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Heart,
  MapPin,
  MessageCircle,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext';
import { WebflowTranslate } from './WebflowTranslate';
import {
  INITIAL_SOCIAL_POSTS,
  SOCIAL_PLATFORMS,
  type PlatformMeta,
  type SocialPlatform,
  type SocialPost,
} from './socialFeedsData';

interface SocialFeedsHubProps {
  onBookRelated?: (opts: { serviceId?: string; doctorId?: string }) => void;
}

type FeedFilter = 'all' | SocialPlatform;
type TwitterSort = 'latest' | 'popular';
type TwitterMode = 'all' | 'media' | 'threads';
type TwitterDensity = 'comfortable' | 'compact';

const CUSTOM_TOPICS_KEY = 'alderwood-custom-x-topics';

function extractYouTubeId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const match = u.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  } catch {
    return null;
  }
  return null;
}

function PlatformIcon({ platform, className = 'h-4 w-4' }: { platform: SocialPlatform; className?: string }) {
  switch (platform) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M13.5 21v-7.5H16l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.5v3h2.7V21h3.3z" />
        </svg>
      );
    case 'twitter':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.2V8.8l5.2 3.2L10 15.2z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1-2.59-2.59 2.59 2.59 0 0 1 2.59-2.59c.27 0 .53.04.77.12V9.7a5.7 5.7 0 0 0-.77-.05A5.68 5.68 0 0 0 4.18 15.3 5.68 5.68 0 0 0 9.86 21a5.68 5.68 0 0 0 5.68-5.68V9.01a7.35 7.35 0 0 0 4.28 1.38V7.3a4.28 4.28 0 0 1-3.22-1.48z" />
        </svg>
      );
  }
}

function SafeMediaImage({
  src,
  alt,
  objectPosition = 'center center',
  className = '',
  platform,
}: {
  src?: string;
  alt: string;
  objectPosition?: string;
  className?: string;
  platform: SocialPlatform;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F2F1EC] text-[#5A6562] ${className}`}
        aria-label={alt}
      >
        <PlatformIcon platform={platform} className="h-8 w-8 opacity-45" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
      style={{ objectPosition }}
    />
  );
}

export default function SocialFeedsHub({ onBookRelated }: SocialFeedsHubProps) {
  const { language, isRtl } = usePreferences();
  const [activeTab, setActiveTab] = useState<FeedFilter>('all');
  const [selectedPost, setSelectedPost] = useState<SocialPost | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Custom Twitter / X state
  const [twitterQuery, setTwitterQuery] = useState('');
  const [twitterSort, setTwitterSort] = useState<TwitterSort>('latest');
  const [twitterMode, setTwitterMode] = useState<TwitterMode>('all');
  const [twitterDensity, setTwitterDensity] = useState<TwitterDensity>('comfortable');
  const [topicDraft, setTopicDraft] = useState('');
  const [savedTopics, setSavedTopics] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_TOPICS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.every((x) => typeof x === 'string')) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return ['#HeartHealth', '#Pediatrics', '#LabResults', '#CalmCare'];
  });

  // YouTube featured video + optional real URL player
  const [activeVideoId, setActiveVideoId] = useState<string>('yt-1');
  const [customYtUrl, setCustomYtUrl] = useState('');
  const [customYtEmbedId, setCustomYtEmbedId] = useState<string | null>(null);
  const [ytError, setYtError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_TOPICS_KEY, JSON.stringify(savedTopics));
    } catch {
      // ignore storage errors
    }
  }, [savedTopics]);

  useEffect(() => {
    if (!selectedPost) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedPost(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPost]);

  const copy = useMemo(() => {
    if (language === 'ar') {
      return {
        eyebrow: 'قنواتنا الاجتماعية',
        title: 'تابع آخر نصائح الأطباء وأخبار العيادة',
        subtitle:
          'خلاصة موحّدة تضم إنستغرام، وفيسبوك، وخلاصة تويتر/X المخصّصة، ويوتيوب، وتيك توك في مكان واحد.',
        allChannels: 'جميع القنوات',
        openChannel: 'زيارة القناة',
        copyLink: 'نسخ الرابط',
        copied: 'تم النسخ',
        bookRelated: 'احجز الخدمة المرتبطة',
        close: 'إغلاق',
        viewPost: 'عرض التفاصيل',
        watchVideo: 'تشغيل المقطع',
        featuredVideo: 'الفيديو المميّز',
        playlist: 'قائمة الشروحات الطبية',
        pasteYtPlaceholder: 'ألصق رابط فيديو يوتيوب لتشغيله هنا...',
        loadYt: 'تشغيل',
        clearYt: 'العودة للقائمة',
        invalidYt: 'يُرجى إدخال رابط يوتيوب صحيح.',
        customXTitle: 'تخصيص خلاصة تويتر / X',
        searchXPlaceholder: 'ابحث في المنشورات أو الوسوم أو اسم الطبيب...',
        addTopicPlaceholder: 'أضف وسماً أو حساباً...',
        addTopic: 'إضافة',
        sortLatest: 'الأحدث',
        sortPopular: 'الأكثر تفاعلاً',
        filterAll: 'الكل',
        filterMedia: 'مع وسائط',
        filterThreads: 'سلاسل',
        comfortable: 'مريح',
        compact: 'مدمج',
        noMatchingPosts: 'لا توجد منشورات تطابق التصفية الحالية.',
        resetFilters: 'إعادة ضبط التصفية',
        threadLabel: 'سلسلة',
        repliesLabel: 'تغريدات',
        communityEvent: 'فعالية مجتمعية',
      };
    }
    if (language === 'fr') {
      return {
        eyebrow: 'Réseaux sociaux',
        title: 'Suivez les conseils de nos médecins et l’actualité',
        subtitle:
          'Flux unifiés pour Instagram, Facebook, Twitter / X personnalisé, YouTube et TikTok.',
        allChannels: 'Tous les canaux',
        openChannel: 'Ouvrir le canal',
        copyLink: 'Copier le lien',
        copied: 'Copié',
        bookRelated: 'Réserver la visite liée',
        close: 'Fermer',
        viewPost: 'Voir la publication',
        watchVideo: 'Lire la vidéo',
        featuredVideo: 'Vidéo à la une',
        playlist: 'Guides médicaux',
        pasteYtPlaceholder: 'Collez un lien YouTube à lire ici...',
        loadYt: 'Lire',
        clearYt: 'Retour',
        invalidYt: 'Veuillez saisir un lien YouTube valide.',
        customXTitle: 'Personnaliser le flux Twitter / X',
        searchXPlaceholder: 'Rechercher un mot-clé, hashtag ou médecin...',
        addTopicPlaceholder: 'Ajouter un sujet...',
        addTopic: 'Ajouter',
        sortLatest: 'Récents',
        sortPopular: 'Populaires',
        filterAll: 'Tout',
        filterMedia: 'Médias',
        filterThreads: 'Fils',
        comfortable: 'Confortable',
        compact: 'Compact',
        noMatchingPosts: 'Aucune publication ne correspond au filtre.',
        resetFilters: 'Réinitialiser',
        threadLabel: 'Fil',
        repliesLabel: 'messages',
        communityEvent: 'Événement local',
      };
    }
    return {
      eyebrow: 'Social Channels',
      title: 'Follow Clinic Updates & Physician Guides',
      subtitle:
        'Browse our Instagram, Facebook, customizable Twitter / X, YouTube, and TikTok feeds from one calm hub.',
      allChannels: 'All Channels',
      openChannel: 'Visit Channel',
      copyLink: 'Copy Link',
      copied: 'Copied',
      bookRelated: 'Book Related Visit',
      close: 'Close',
      viewPost: 'View Post',
      watchVideo: 'Preview Video',
      featuredVideo: 'Featured Video',
      playlist: 'Doctor Explainer Playlist',
      pasteYtPlaceholder: 'Paste a YouTube video URL to play inline...',
      loadYt: 'Play',
      clearYt: 'Reset Player',
      invalidYt: 'Please enter a valid YouTube URL or 11-character video ID.',
      customXTitle: 'Customize Twitter / X Feed',
      searchXPlaceholder: 'Filter by keyword, #hashtag, or doctor...',
      addTopicPlaceholder: 'Add #topic or @handle...',
      addTopic: 'Add',
      sortLatest: 'Latest',
      sortPopular: 'Most Liked',
      filterAll: 'All',
      filterMedia: 'With Media',
      filterThreads: 'Threads',
      comfortable: 'Comfortable',
      compact: 'Compact',
      noMatchingPosts: 'No posts match your current filter.',
      resetFilters: 'Reset Filters',
      threadLabel: 'Thread',
      repliesLabel: 'posts',
      communityEvent: 'Community Event',
    };
  }, [language]);

  const getPlatformName = (p: PlatformMeta) =>
    language === 'ar' ? p.nameAr : language === 'fr' ? p.nameFr : p.name;

  const getAuthor = (post: SocialPost) =>
    language === 'ar' ? post.authorAr : language === 'fr' ? post.authorFr : post.author;

  const getTime = (post: SocialPost) =>
    language === 'ar' ? post.timestampAr : language === 'fr' ? post.timestampFr : post.timestamp;

  const getTitle = (post: SocialPost) =>
    language === 'ar' ? post.titleAr || post.title : language === 'fr' ? post.titleFr || post.title : post.title;

  const getCaption = (post: SocialPost) =>
    language === 'ar' ? post.captionAr : language === 'fr' ? post.captionFr : post.caption;

  const getMetricPair = (post: SocialPost) => ({
    primary: `${post.metrics.primaryValue} ${language === 'ar' ? post.metrics.primaryLabelAr : post.metrics.primaryLabel}`,
    secondary: `${post.metrics.secondaryValue} ${language === 'ar' ? post.metrics.secondaryLabelAr : post.metrics.secondaryLabel}`,
  });

  const igPosts = useMemo(() => INITIAL_SOCIAL_POSTS.filter((p) => p.platform === 'instagram'), []);
  const fbPosts = useMemo(() => INITIAL_SOCIAL_POSTS.filter((p) => p.platform === 'facebook'), []);
  const ytPosts = useMemo(() => INITIAL_SOCIAL_POSTS.filter((p) => p.platform === 'youtube'), []);
  const ttPosts = useMemo(() => INITIAL_SOCIAL_POSTS.filter((p) => p.platform === 'tiktok'), []);

  const filteredTwitterPosts = useMemo(() => {
    let list = INITIAL_SOCIAL_POSTS.filter((p) => p.platform === 'twitter');
    if (twitterMode === 'media') list = list.filter((p) => Boolean(p.image));
    if (twitterMode === 'threads') list = list.filter((p) => Boolean(p.isThread));
    const q = twitterQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((p) => {
        const hay = [
          p.author,
          p.authorAr,
          p.handle,
          p.caption,
          p.captionAr,
          ...p.hashtags,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });
    }
    if (twitterSort === 'popular') {
      list = [...list].sort((a, b) => b.metrics.numericScore - a.metrics.numericScore);
    }
    return list;
  }, [twitterMode, twitterQuery, twitterSort]);

  const activeVideo = ytPosts.find((v) => v.id === activeVideoId) || ytPosts[0];
  const activePlatformMeta =
    activeTab === 'all' ? null : SOCIAL_PLATFORMS.find((p) => p.id === activeTab) || null;

  const handleCopy = async (post: SocialPost) => {
    try {
      await navigator.clipboard.writeText(post.url);
    } catch {
      // clipboard blocked in sandbox
    }
    setCopiedId(post.id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === post.id ? null : cur));
    }, 1800);
  };

  const handleAddTopic = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = topicDraft.trim();
    if (!cleaned) return;
    const normalized = cleaned.startsWith('#') || cleaned.startsWith('@') ? cleaned : `#${cleaned}`;
    if (!savedTopics.some((x) => x.toLowerCase() === normalized.toLowerCase())) {
      setSavedTopics((prev) => [...prev.slice(-7), normalized]);
    }
    setTwitterQuery(normalized);
    setTopicDraft('');
  };

  const handleLoadCustomYt = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeId(customYtUrl);
    if (!id) {
      setYtError(copy.invalidYt);
      return;
    }
    setYtError('');
    setCustomYtEmbedId(id);
  };

  // Pick 1 flagship post per channel for the unified All Channels view
  const featuredIg = igPosts[0];
  const featuredFb = fbPosts[0];
  const featuredTw = INITIAL_SOCIAL_POSTS.find((p) => p.id === 'tw-1')!;
  const featuredYt = ytPosts[0];
  const featuredTt = ttPosts[0];

  return (
    <section
      id="social-feeds"
      aria-label={copy.title}
      className="snap-section border-t border-[#E4E2DA] bg-white py-20"
    >
      <div className="mx-auto max-w-7xl px-6">
        {/* Section Header + Channel Segmented Filter */}
        <WebflowTranslate direction="up" distance={24}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#134E4A]">{copy.eyebrow}</p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#1C2423] mt-1">
                {copy.title}
              </h2>
              <p className="mt-2.5 text-sm leading-6 text-[#5A6562]">{copy.subtitle}</p>
            </div>

            <div
              className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#F2F1EC] p-1 max-w-full"
              role="tablist"
              aria-label={copy.eyebrow}
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'all'}
                onClick={() => setActiveTab('all')}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'all'
                    ? 'bg-white text-[#1C2423] shadow-xs'
                    : 'text-[#5A6562] hover:text-[#1C2423]'
                }`}
              >
                {copy.allChannels}
              </button>
              {SOCIAL_PLATFORMS.map((platform) => {
                const isActive = activeTab === platform.id;
                return (
                  <button
                    key={platform.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(platform.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-white text-[#1C2423] shadow-xs'
                        : 'text-[#5A6562] hover:text-[#1C2423]'
                    }`}
                  >
                    <PlatformIcon platform={platform.id} className="h-3.5 w-3.5 shrink-0" />
                    <span>{getPlatformName(platform)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </WebflowTranslate>

        {/* Channel Summary Strip when focused on one platform */}
        {activePlatformMeta && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-y border-[#E4E2DA] py-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E6EFED] text-[#134E4A] shrink-0">
                <PlatformIcon platform={activePlatformMeta.id} className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-[#1C2423]">
                  <span>{getPlatformName(activePlatformMeta)}</span>
                  <span aria-hidden="true" className="text-[#5A6562]">·</span>
                  <span dir="ltr" className="font-mono text-xs text-[#5A6562]">
                    {activePlatformMeta.handle}
                  </span>
                  <span aria-hidden="true" className="text-[#5A6562]">·</span>
                  <span className="text-xs font-normal text-[#5A6562] tabular-nums">
                    {activePlatformMeta.followers}{' '}
                    {language === 'ar'
                      ? activePlatformMeta.followersLabelAr
                      : activePlatformMeta.followersLabel}
                  </span>
                </div>
                <p className="text-xs text-[#5A6562] mt-0.5 truncate">
                  {language === 'ar'
                    ? activePlatformMeta.descriptionAr
                    : activePlatformMeta.description}
                </p>
              </div>
            </div>
            <a
              href={activePlatformMeta.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E2DA] bg-[#FAFAF8] px-4 py-2 text-xs font-medium text-[#1C2423] hover:border-[#134E4A] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.openChannel}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}

        {/* VIEW: ALL CHANNELS (Asymmetric 5-Platform Editorial Overview) */}
        {activeTab === 'all' && (
          <div className="space-y-8">
            <div className="grid gap-6 lg:grid-cols-12 items-stretch">
              {/* YouTube 16:9 Featured Card (7 cols) */}
              <article className="lg:col-span-7 flex flex-col rounded-2xl border border-[#E4E2DA] bg-[#FAFAF8] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setSelectedPost(featuredYt)}
                  className="group relative aspect-[16/9] w-full overflow-hidden bg-[#1C2423] text-start"
                >
                  <SafeMediaImage
                    src={featuredYt.image}
                    alt={getTitle(featuredYt) || getCaption(featuredYt)}
                    objectPosition={featuredYt.objectPosition}
                    platform="youtube"
                    className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-[#134E4A] shadow-lg transition-transform duration-200 group-hover:scale-105">
                      <Play className="h-5 w-5 fill-current ms-0.5" />
                    </span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                    <p className="text-xs text-white/80 flex items-center gap-2">
                      <PlatformIcon platform="youtube" className="h-3.5 w-3.5" />
                      <span>YouTube</span>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr" className="font-mono tabular-nums">{featuredYt.duration}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getMetricPair(featuredYt).primary}</span>
                    </p>
                    <h3 className="font-serif text-2xl sm:text-3xl leading-snug mt-1.5">
                      {getTitle(featuredYt)}
                    </h3>
                  </div>
                </button>
                <div className="flex flex-wrap items-center justify-between gap-4 p-5 mt-auto">
                  <p className="text-xs text-[#5A6562] line-clamp-2 max-w-lg">
                    {getCaption(featuredYt)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('youtube')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#134E4A] hover:underline whitespace-nowrap shrink-0"
                  >
                    YouTube
                    <ArrowRight className={`h-3.5 w-3.5 ${isRtl ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </article>

              {/* TikTok Vertical + Instagram Square Pair (5 cols) */}
              <div className="lg:col-span-5 grid sm:grid-cols-2 gap-6">
                {/* TikTok 9:16 Highlight */}
                <article className="flex flex-col rounded-2xl border border-[#E4E2DA] bg-[#162321] text-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSelectedPost(featuredTt)}
                    className="group relative flex-1 min-h-[290px] w-full overflow-hidden text-start"
                  >
                    <SafeMediaImage
                      src={featuredTt.image}
                      alt={getCaption(featuredTt)}
                      objectPosition={featuredTt.objectPosition}
                      platform="tiktok"
                      className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/20" />
                    <div className="absolute top-4 start-4 flex items-center gap-1.5 text-[11px] font-medium text-white/95">
                      <PlatformIcon platform="tiktok" className="h-3.5 w-3.5" />
                      <span>TikTok</span>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr" className="font-mono tabular-nums">{featuredTt.duration}</span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <p className="text-xs text-white/75">{getAuthor(featuredTt)}</p>
                      <p className="text-sm leading-5 font-medium mt-1 line-clamp-3">
                        {getCaption(featuredTt)}
                      </p>
                      <p className="text-[11px] text-[#A7D5D0] mt-2 tabular-nums">
                        {getMetricPair(featuredTt).primary} · {getMetricPair(featuredTt).secondary}
                      </p>
                    </div>
                  </button>
                </article>

                {/* Instagram Square Highlight */}
                <article className="flex flex-col rounded-2xl border border-[#E4E2DA] bg-[#FAFAF8] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSelectedPost(featuredIg)}
                    className="group relative aspect-square w-full overflow-hidden bg-[#F2F1EC]"
                  >
                    <SafeMediaImage
                      src={featuredIg.image}
                      alt={getCaption(featuredIg)}
                      objectPosition={featuredIg.objectPosition}
                      platform="instagram"
                      className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </button>
                  <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-[#5A6562] flex items-center gap-1.5">
                        <PlatformIcon platform="instagram" className="h-3 w-3 text-[#134E4A]" />
                        <span>Instagram</span>
                        <span aria-hidden="true">·</span>
                        <span>{getTime(featuredIg)}</span>
                      </p>
                      <p className="text-xs leading-5 text-[#1C2423] mt-1.5 line-clamp-3">
                        {getCaption(featuredIg)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('instagram')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#134E4A] hover:underline self-start"
                    >
                      {getPlatformName(SOCIAL_PLATFORMS[0])}
                      <ArrowRight className={`h-3 w-3 ${isRtl ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                </article>
              </div>
            </div>

            {/* Bottom Row: Facebook Community Event + Custom Twitter/X Thread */}
            <div className="grid gap-6 lg:grid-cols-12 items-stretch">
              <article className="lg:col-span-6 rounded-2xl border border-[#E4E2DA] bg-[#FAFAF8] p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6562]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#134E4A]">
                      <PlatformIcon platform="facebook" className="h-3.5 w-3.5" />
                      {getPlatformName(SOCIAL_PLATFORMS[1])}
                    </span>
                    <span>
                      {copy.communityEvent} · {getTime(featuredFb)}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl sm:text-2xl text-[#1C2423] leading-snug">
                    {getTitle(featuredFb)}
                  </h3>
                  <p className="text-sm leading-6 text-[#5A6562]">{getCaption(featuredFb)}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#1C2423] pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#134E4A]" />
                      {language === 'ar' ? featuredFb.eventDateAr : featuredFb.eventDate}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#134E4A]" />
                      <span dir="auto">
                        {language === 'ar' ? featuredFb.eventLocationAr : featuredFb.eventLocation}
                      </span>
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-[#E4E2DA]">
                  <span className="text-xs text-[#5A6562] tabular-nums">
                    {getMetricPair(featuredFb).primary} · {getMetricPair(featuredFb).secondary}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('facebook')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#134E4A] hover:underline"
                  >
                    {copy.viewPost}
                    <ArrowRight className={`h-3.5 w-3.5 ${isRtl ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </article>

              <article className="lg:col-span-6 rounded-2xl border border-[#E4E2DA] bg-[#FAFAF8] p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6562]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#1C2423]">
                      <PlatformIcon platform="twitter" className="h-3.5 w-3.5" />
                      {getPlatformName(SOCIAL_PLATFORMS[2])}
                    </span>
                    <span>
                      <span dir="ltr" className="font-mono">{featuredTw.handle}</span> · {getTime(featuredTw)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#1C2423]">{getAuthor(featuredTw)}</p>
                  <p className="text-sm leading-6 text-[#5A6562]">{getCaption(featuredTw)}</p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#134E4A]">
                    {featuredTw.hashtags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          setTwitterQuery(tag);
                          setActiveTab('twitter');
                        }}
                        className="hover:underline"
                      >
                        <span dir="ltr">{tag}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-[#E4E2DA]">
                  <span className="text-xs text-[#5A6562] tabular-nums">
                    {copy.threadLabel} · {featuredTw.threadReplies} {copy.repliesLabel} ·{' '}
                    {getMetricPair(featuredTw).primary}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('twitter')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#134E4A] hover:underline"
                  >
                    {copy.customXTitle}
                    <ArrowRight className={`h-3.5 w-3.5 ${isRtl ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </article>
            </div>
          </div>
        )}

        {/* VIEW: INSTAGRAM (3-Column Square Photo Grid) */}
        {activeTab === 'instagram' && (
          <div className="grid gap-6 md:grid-cols-3">
            {igPosts.map((post) => {
              const metrics = getMetricPair(post);
              return (
                <article
                  key={post.id}
                  className="group rounded-2xl border border-[#E4E2DA] bg-[#FAFAF8] overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPost(post)}
                    className="relative aspect-square w-full overflow-hidden bg-[#F2F1EC]"
                  >
                    <SafeMediaImage
                      src={post.image}
                      alt={getCaption(post)}
                      objectPosition={post.objectPosition}
                      platform="instagram"
                      className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/70 via-transparent to-transparent p-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      <div className="flex items-center gap-4 text-xs font-medium text-white tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-3.5 w-3.5" />
                          {post.metrics.primaryValue}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageCircle className="h-3.5 w-3.5" />
                          {post.metrics.secondaryValue}
                        </span>
                      </div>
                    </div>
                  </button>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#5A6562]">
                        <span className="font-medium text-[#1C2423]">{getAuthor(post)}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{getTime(post)}</span>
                      </p>
                      <p className="text-sm leading-6 text-[#5A6562] mt-2 line-clamp-3">
                        {getCaption(post)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#E4E2DA] text-xs text-[#5A6562] tabular-nums">
                      <span>{metrics.primary} · {metrics.secondary}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedPost(post)}
                        className="font-medium text-[#134E4A] hover:underline"
                      >
                        {copy.viewPost}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* VIEW: FACEBOOK (Community Updates & Event Cards) */}
        {activeTab === 'facebook' && (
          <div className="grid gap-6 lg:grid-cols-3">
            {fbPosts.map((post) => {
              const metrics = getMetricPair(post);
              return (
                <article
                  key={post.id}
                  className="rounded-2xl border border-[#E4E2DA] bg-[#FAFAF8] overflow-hidden flex flex-col"
                >
                  {post.image ? (
                    <button
                      type="button"
                      onClick={() => setSelectedPost(post)}
                      className="aspect-[16/10] w-full overflow-hidden bg-[#F2F1EC]"
                    >
                      <SafeMediaImage
                        src={post.image}
                        alt={getTitle(post) || getCaption(post)}
                        objectPosition={post.objectPosition}
                        platform="facebook"
                        className="h-full w-full transition-transform duration-500 hover:scale-[1.03]"
                      />
                    </button>
                  ) : null}
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <p className="text-xs text-[#5A6562]">
                        {getAuthor(post)} · {getTime(post)}
                      </p>
                      <h3 className="font-serif text-xl text-[#1C2423] leading-snug">
                        {getTitle(post)}
                      </h3>
                      <p className="text-sm leading-6 text-[#5A6562]">{getCaption(post)}</p>
                      {post.eventDate && (
                        <div className="pt-2 space-y-1 text-xs text-[#1C2423]">
                          <p className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-[#134E4A] shrink-0" />
                            <span>{language === 'ar' ? post.eventDateAr : post.eventDate}</span>
                          </p>
                          {post.eventLocation && (
                            <p className="flex items-center gap-1.5 text-[#5A6562]">
                              <MapPin className="h-3.5 w-3.5 text-[#134E4A] shrink-0" />
                              <span dir="auto">
                                {language === 'ar' ? post.eventLocationAr : post.eventLocation}
                              </span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t border-[#E4E2DA] text-xs text-[#5A6562] tabular-nums">
                      <span>{metrics.primary} · {metrics.secondary}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedPost(post)}
                        className="font-medium text-[#134E4A] hover:underline"
                      >
                        {copy.viewPost}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* VIEW: CUSTOM TWITTER / X (Interactive Feed Builder + Saved Topics) */}
        {activeTab === 'twitter' && (
          <div className="grid gap-8 lg:grid-cols-12 items-start">
            {/* Customizer Sidebar */}
            <aside className="lg:col-span-4 rounded-2xl border border-[#E4E2DA] bg-[#FAFAF8] p-6 space-y-5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#134E4A]" />
                <h3 className="font-serif text-lg text-[#1C2423]">{copy.customXTitle}</h3>
              </div>

              <div className="relative">
                <Search className={`h-4 w-4 text-[#5A6562] absolute top-1/2 -translate-y-1/2 ${isRtl ? 'right-3' : 'left-3'}`} />
                <input
                  type="text"
                  value={twitterQuery}
                  onChange={(e) => setTwitterQuery(e.target.value)}
                  placeholder={copy.searchXPlaceholder}
                  className={`w-full rounded-lg border border-[#E4E2DA] bg-white py-2.5 text-xs text-[#1C2423] focus:border-[#134E4A] focus:outline-none ${
                    isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  }`}
                />
              </div>

              <div className="space-y-3">
                <div className="flex rounded-lg bg-[#F2F1EC] p-1">
                  {(
                    [
                      ['all', copy.filterAll],
                      ['media', copy.filterMedia],
                      ['threads', copy.filterThreads],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTwitterMode(id)}
                      className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        twitterMode === id
                          ? 'bg-white text-[#1C2423] shadow-xs'
                          : 'text-[#5A6562] hover:text-[#1C2423]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex rounded-lg bg-[#F2F1EC] p-1">
                    {(
                      [
                        ['latest', copy.sortLatest],
                        ['popular', copy.sortPopular],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setTwitterSort(id)}
                        className={`flex-1 rounded-md py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                          twitterSort === id
                            ? 'bg-white text-[#1C2423] shadow-xs'
                            : 'text-[#5A6562] hover:text-[#1C2423]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex rounded-lg bg-[#F2F1EC] p-1">
                    {(
                      [
                        ['comfortable', copy.comfortable],
                        ['compact', copy.compact],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setTwitterDensity(id)}
                        className={`flex-1 rounded-md py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                          twitterDensity === id
                            ? 'bg-white text-[#1C2423] shadow-xs'
                            : 'text-[#5A6562] hover:text-[#1C2423]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E2DA] space-y-3">
                <p className="text-xs font-medium text-[#1C2423] flex items-center gap-1.5">
                  <Bookmark className="h-3.5 w-3.5 text-[#134E4A]" />
                  {language === 'ar' ? 'الوسوم والحسابات المحفوظة' : 'Saved Topics & Handles'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {savedTopics.map((topic) => {
                    const active = twitterQuery.toLowerCase() === topic.toLowerCase();
                    return (
                      <div key={topic} className="inline-flex items-center">
                        <button
                          type="button"
                          onClick={() => setTwitterQuery(active ? '' : topic)}
                          className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                            active
                              ? 'border-[#134E4A] bg-[#134E4A] text-white'
                              : 'border-[#E4E2DA] bg-white text-[#1C2423] hover:border-[#134E4A]'
                          }`}
                        >
                          <span dir="ltr">{topic}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
                <form onSubmit={handleAddTopic} className="flex gap-2">
                  <input
                    type="text"
                    value={topicDraft}
                    onChange={(e) => setTopicDraft(e.target.value)}
                    placeholder={copy.addTopicPlaceholder}
                    className="flex-1 min-w-0 rounded-lg border border-[#E4E2DA] bg-white px-3 py-1.5 text-xs text-[#1C2423] focus:border-[#134E4A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#134E4A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F3D3A] whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {copy.addTopic}
                  </button>
                </form>
              </div>
            </aside>

            {/* Filtered Timeline Stream */}
            <div className="lg:col-span-8 space-y-4">
              {filteredTwitterPosts.length === 0 ? (
                <div className="rounded-2xl border border-[#E4E2DA] bg-[#FAFAF8] p-10 text-center space-y-3">
                  <p className="text-sm text-[#5A6562]">{copy.noMatchingPosts}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setTwitterQuery('');
                      setTwitterMode('all');
                      setTwitterSort('latest');
                    }}
                    className="rounded-lg border border-[#E4E2DA] bg-white px-4 py-2 text-xs font-medium text-[#1C2423] hover:border-[#134E4A]"
                  >
                    {copy.resetFilters}
                  </button>
                </div>
              ) : (
                filteredTwitterPosts.map((post) => {
                  const metrics = getMetricPair(post);
                  const isCompact = twitterDensity === 'compact';
                  return (
                    <article
                      key={post.id}
                      className={`rounded-2xl border border-[#E4E2DA] bg-[#FAFAF8] transition-colors hover:border-[#134E4A]/40 ${
                        isCompact ? 'p-4' : 'p-6'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5A6562]">
                            <span className="font-semibold text-[#1C2423] text-sm">
                              {getAuthor(post)}
                            </span>
                            <span dir="ltr" className="font-mono">{post.handle}</span>
                            <span aria-hidden="true">·</span>
                            <span>{getTime(post)}</span>
                            {post.isThread && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#134E4A] font-medium">
                                  {copy.threadLabel} ({post.threadReplies} {copy.repliesLabel})
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedPost(post)}
                          aria-label={copy.viewPost}
                          className="text-[#5A6562] hover:text-[#1C2423] shrink-0"
                        >
                          <PlatformIcon platform="twitter" className="h-4 w-4" />
                        </button>
                      </div>

                      <p
                        className={`text-[#1C2423] mt-2.5 ${
                          isCompact ? 'text-xs leading-5' : 'text-sm leading-6'
                        }`}
                      >
                        {getCaption(post)}
                      </p>

                      {post.image && !isCompact && (
                        <button
                          type="button"
                          onClick={() => setSelectedPost(post)}
                          className="mt-4 block w-full overflow-hidden rounded-xl border border-[#E4E2DA] aspect-[16/9] bg-[#F2F1EC]"
                        >
                          <SafeMediaImage
                            src={post.image}
                            alt={getCaption(post)}
                            objectPosition={post.objectPosition}
                            platform="twitter"
                            className="h-full w-full"
                          />
                        </button>
                      )}

                      <div className="mt-4 pt-3 border-t border-[#E4E2DA] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5A6562]">
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[#134E4A]">
                          {post.hashtags.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => setTwitterQuery(tag)}
                              className="hover:underline"
                            >
                              <span dir="ltr">{tag}</span>
                            </button>
                          ))}
                        </div>
                        <span className="tabular-nums">
                          {metrics.primary} · {metrics.secondary}
                        </span>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* VIEW: YOUTUBE (16:9 Featured Video + Playlist + Inline Real Embed URL Player) */}
        {activeTab === 'youtube' && (
          <div className="grid gap-8 lg:grid-cols-12 items-start">
            <div className="lg:col-span-8 space-y-5">
              <div className="overflow-hidden rounded-2xl border border-[#E4E2DA] bg-[#162321] aspect-[16/9] relative">
                {customYtEmbedId ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${customYtEmbedId}?rel=0`}
                    title="YouTube video player"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedPost(activeVideo)}
                    className="group relative h-full w-full text-start"
                  >
                    <SafeMediaImage
                      src={activeVideo.image}
                      alt={getTitle(activeVideo) || getCaption(activeVideo)}
                      objectPosition={activeVideo.objectPosition}
                      platform="youtube"
                      className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#134E4A] shadow-xl transition-transform duration-200 group-hover:scale-105">
                        <Play className="h-6 w-6 fill-current ms-0.5" />
                      </span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                      <p className="text-xs text-white/80">
                        {copy.featuredVideo} · <span dir="ltr" className="font-mono">{activeVideo.duration}</span> · {getMetricPair(activeVideo).primary}
                      </p>
                      <h3 className="font-serif text-2xl sm:text-3xl mt-1 leading-snug">
                        {getTitle(activeVideo)}
                      </h3>
                    </div>
                  </button>
                )}
              </div>

              {!customYtEmbedId && (
                <div className="space-y-3">
                  <p className="text-sm leading-6 text-[#5A6562]">{getCaption(activeVideo)}</p>
                  {activeVideo.chapters && (
                    <div className="grid sm:grid-cols-3 gap-3 pt-2">
                      {activeVideo.chapters.map((ch) => (
                        <div
                          key={ch.time}
                          className="rounded-xl border border-[#E4E2DA] bg-[#FAFAF8] p-3"
                        >
                          <p dir="ltr" className="font-mono text-xs text-[#134E4A] tabular-nums text-start">
                            {ch.time}
                          </p>
                          <p className="text-xs font-medium text-[#1C2423] mt-1">
                            {language === 'ar' ? ch.labelAr : ch.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Optional Real YouTube URL Loader */}
              <form
                onSubmit={handleLoadCustomYt}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E4E2DA] bg-[#FAFAF8] p-3"
              >
                <input
                  type="text"
                  dir="ltr"
                  value={customYtUrl}
                  onChange={(e) => {
                    setCustomYtUrl(e.target.value);
                    if (ytError) setYtError('');
                  }}
                  placeholder={copy.pasteYtPlaceholder}
                  className="flex-1 min-w-[200px] rounded-lg border border-[#E4E2DA] bg-white px-3 py-2 text-xs text-[#1C2423] focus:border-[#134E4A] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#134E4A] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F3D3A] whitespace-nowrap shrink-0"
                >
                  {copy.loadYt}
                </button>
                {customYtEmbedId && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomYtEmbedId(null);
                      setCustomYtUrl('');
                    }}
                    className="rounded-lg border border-[#E4E2DA] bg-white px-3 py-2 text-xs text-[#1C2423] hover:border-[#134E4A] whitespace-nowrap shrink-0"
                  >
                    {copy.clearYt}
                  </button>
                )}
                {ytError && <p className="w-full text-xs text-rose-700 px-1">{ytError}</p>}
              </form>
            </div>

            {/* Playlist Queue */}
            <div className="lg:col-span-4 space-y-3">
              <p className="text-xs font-medium text-[#1C2423]">{copy.playlist}</p>
              {ytPosts.map((vid) => {
                const isSelected = !customYtEmbedId && vid.id === activeVideo.id;
                return (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => {
                      setCustomYtEmbedId(null);
                      setActiveVideoId(vid.id);
                    }}
                    className={`w-full flex gap-3 rounded-xl border p-3 text-start transition-colors ${
                      isSelected
                        ? 'border-[#134E4A] bg-[#E6EFED]/50'
                        : 'border-[#E4E2DA] bg-[#FAFAF8] hover:border-[#134E4A]/40'
                    }`}
                  >
                    <div className="relative w-28 aspect-video rounded-lg overflow-hidden bg-[#1C2423] shrink-0">
                      <SafeMediaImage
                        src={vid.image}
                        alt={getTitle(vid) || ''}
                        objectPosition={vid.objectPosition}
                        platform="youtube"
                        className="h-full w-full"
                      />
                      <span
                        dir="ltr"
                        className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-white tabular-nums"
                      >
                        {vid.duration}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1C2423] line-clamp-2 leading-4">
                        {getTitle(vid)}
                      </p>
                      <p className="text-[11px] text-[#5A6562] mt-1">{getAuthor(vid)}</p>
                      <p className="text-[11px] text-[#5A6562] tabular-nums">
                        {getMetricPair(vid).primary}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW: TIKTOK (9:16 Vertical Short-Form Video Cards) */}
        {activeTab === 'tiktok' && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {ttPosts.map((post) => {
              const metrics = getMetricPair(post);
              return (
                <article
                  key={post.id}
                  className="group relative aspect-[9/16] overflow-hidden rounded-2xl border border-[#E4E2DA] bg-[#162321] text-white"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPost(post)}
                    className="relative h-full w-full text-start"
                  >
                    <SafeMediaImage
                      src={post.image}
                      alt={getCaption(post)}
                      objectPosition={post.objectPosition}
                      platform="tiktok"
                      className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/20" />
                    <div className="absolute top-4 inset-x-4 flex items-center justify-between text-xs text-white/95">
                      <span dir="ltr" className="font-mono">{post.handle}</span>
                      <span dir="ltr" className="font-mono tabular-nums">{post.duration}</span>
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#134E4A] shadow-lg">
                        <Play className="h-5 w-5 fill-current ms-0.5" />
                      </span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-5 space-y-2">
                      <p className="text-xs font-medium text-[#A7D5D0]">{getAuthor(post)}</p>
                      <p className="text-sm leading-5 line-clamp-3">{getCaption(post)}</p>
                      <p className="text-[11px] text-white/75 truncate">
                        {language === 'ar' ? post.audioTrackAr : post.audioTrack}
                      </p>
                      <p className="text-[11px] text-white/85 tabular-nums pt-1 border-t border-white/15">
                        {metrics.primary} · {metrics.secondary}
                      </p>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Inline Post / Video Preview Modal */}
      {selectedPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={getTitle(selectedPost) || getCaption(selectedPost)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E4E2DA] bg-white text-[#1C2423] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#E4E2DA] px-6 py-4">
              <div className="flex items-center gap-2 text-xs text-[#5A6562] min-w-0">
                <PlatformIcon platform={selectedPost.platform} className="h-4 w-4 text-[#134E4A] shrink-0" />
                <span className="font-semibold text-[#1C2423] truncate">
                  {getAuthor(selectedPost)}
                </span>
                <span aria-hidden="true">·</span>
                <span dir="ltr" className="font-mono truncate">{selectedPost.handle}</span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">{getTime(selectedPost)}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label={copy.close}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E2DA] text-[#5A6562] hover:text-[#1C2423] shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedPost.image && (
              <div
                className={`w-full overflow-hidden bg-[#1C2423] ${
                  selectedPost.platform === 'tiktok' ? 'aspect-[4/3] sm:aspect-[16/10]' : 'aspect-[16/10]'
                }`}
              >
                <SafeMediaImage
                  src={selectedPost.image}
                  alt={getTitle(selectedPost) || getCaption(selectedPost)}
                  objectPosition={selectedPost.objectPosition}
                  platform={selectedPost.platform}
                  className="h-full w-full"
                />
              </div>
            )}

            <div className="p-6 space-y-4">
              {getTitle(selectedPost) && (
                <h3 className="font-serif text-2xl text-[#1C2423] leading-snug">
                  {getTitle(selectedPost)}
                </h3>
              )}
              <p className="text-sm leading-7 text-[#5A6562]">{getCaption(selectedPost)}</p>

              {selectedPost.eventDate && (
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#1C2423] pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#134E4A]" />
                    {language === 'ar' ? selectedPost.eventDateAr : selectedPost.eventDate}
                  </span>
                  {selectedPost.eventLocation && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#134E4A]" />
                      <span dir="auto">
                        {language === 'ar' ? selectedPost.eventLocationAr : selectedPost.eventLocation}
                      </span>
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#134E4A]">
                {selectedPost.hashtags.map((tag) => (
                  <span key={tag} dir="ltr">{tag}</span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E4E2DA]">
                <span className="text-xs text-[#5A6562] tabular-nums">
                  {getMetricPair(selectedPost).primary} · {getMetricPair(selectedPost).secondary}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(selectedPost)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E2DA] bg-[#FAFAF8] px-3.5 py-2 text-xs font-medium text-[#1C2423] hover:border-[#134E4A]"
                  >
                    {copiedId === selectedPost.id ? (
                      <Check className="h-3.5 w-3.5 text-[#134E4A]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedId === selectedPost.id ? copy.copied : copy.copyLink}
                  </button>
                  <a
                    href={selectedPost.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E2DA] bg-[#FAFAF8] px-3.5 py-2 text-xs font-medium text-[#1C2423] hover:border-[#134E4A]"
                  >
                    {copy.openChannel}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  {onBookRelated && (selectedPost.relatedServiceId || selectedPost.relatedDoctorId) && (
                    <button
                      type="button"
                      onClick={() => {
                        const opts = {
                          serviceId: selectedPost.relatedServiceId,
                          doctorId: selectedPost.relatedDoctorId,
                        };
                        setSelectedPost(null);
                        onBookRelated(opts);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#134E4A] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F3D3A]"
                    >
                      {copy.bookRelated}
                      <ArrowRight className={`h-3.5 w-3.5 ${isRtl ? 'rotate-180' : ''}`} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
