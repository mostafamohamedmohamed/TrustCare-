import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Instagram,
  Loader2,
  MessageCircle,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext';

type SocialChannel = 'web' | 'whatsapp' | 'instagram' | 'messenger';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestBooking?: boolean;
  suggestWhatsApp?: boolean;
}

interface SocialLiveChatProps {
  clinicName: string;
  phone: string;
  whatsapp: string;
  onOpenBooking: () => void;
}

const CHANNEL_META: Record<
  SocialChannel,
  { handle: string; label: string; url: (wa: string) => string; descEn: string; descAr: string; descFr: string }
> = {
  web: {
    handle: 'Live Care Desk',
    label: 'Live Chat',
    url: () => '',
    descEn: 'Instant answers about services, pricing, doctors & booking.',
    descAr: 'إجابات فورية عن الخدمات والأسعار والأطباء وحجز المواعيد.',
    descFr: 'Réponses instantanées sur nos services, tarifs, médecins et rendez-vous.',
  },
  whatsapp: {
    handle: '+1 (415) 555-0190',
    label: 'WhatsApp',
    url: (wa) => `https://wa.me/${wa}?text=${encodeURIComponent('Hello TrustCare, I have a question.')}`,
    descEn: 'Chat directly with our front desk team on WhatsApp for appointment reminders and quick inquiries.',
    descAr: 'تواصل مباشرة مع فريق الاستقبال عبر واتساب للتذكير بالمواعيد والاستفسارات السريعة.',
    descFr: 'Échangez directement avec notre accueil sur WhatsApp pour vos rendez-vous et questions.',
  },
  instagram: {
    handle: '@trustcare.clinic',
    label: 'Instagram',
    url: () => 'https://instagram.com',
    descEn: 'Follow daily health guidance, clinic updates, and send us a direct message on Instagram.',
    descAr: 'تابع نصائحنا الصحية اليومية وأخبار العيادة وأرسل لنا رسالة مباشرة عبر إنستغرام.',
    descFr: 'Suivez nos conseils santé quotidiens et envoyez-nous un message direct sur Instagram.',
  },
  messenger: {
    handle: 'm.me/trustcareclinic',
    label: 'Messenger',
    url: () => 'https://m.me/trustcareclinic',
    descEn: 'Reach our patient coordinators anytime through Facebook Messenger.',
    descAr: 'تواصل مع منسقي رعاية المرضى في أي وقت عبر ماسنجر.',
    descFr: 'Joignez nos coordinateurs patients à tout moment via Facebook Messenger.',
  },
};

export default function SocialLiveChat({
  clinicName,
  phone,
  whatsapp,
  onOpenBooking,
}: SocialLiveChatProps) {
  const { language, isRtl, t } = usePreferences();
  const [open, setOpen] = useState(false);
  const [channel, setChannel] = useState<SocialChannel>('web');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const displayClinicName = language === 'ar' ? t.brand : clinicName;

  const channelDisplayName = (ch: SocialChannel) => {
    if (language === 'ar') {
      if (ch === 'whatsapp') return 'واتساب';
      if (ch === 'instagram') return 'إنستغرام';
      if (ch === 'messenger') return 'ماسنجر';
      return 'دردشة';
    }
    return CHANNEL_META[ch].label;
  };

  const copy = useMemo(
    () =>
      language === 'ar'
        ? {
            launcher: 'دردشة مباشرة',
            agentTitle: 'مساعد التواصل الاجتماعي',
            online: 'متصل الآن · رد فوري',
            welcome: `مرحباً بك في ${displayClinicName}. كيف يمكنني مساعدتك اليوم؟ يمكنك الاستفسار عن الخدمات أو الأسعار أو الأطباء أو حجز موعد.`,
            placeholder: 'اكتب رسالتك هنا...',
            send: 'إرسال',
            bookNow: 'احجز موعداً',
            openWa: 'افتح واتساب',
            openChannel: 'فتح المحادثة عبر',
            copyHandle: 'نسخ الحساب',
            copied: 'تم النسخ',
            typing: 'جارٍ الرد...',
            close: 'إغلاق الدردشة',
            starters: ['ما أسعار الاستشارات؟', 'ما ساعات العمل؟', 'هل تقبلون التأمين الطبي؟'],
            disclaimer: 'إرشادات عامة فقط — في الحالات الطارئة يرجى الاتصال بخدمة الإسعاف فوراً.',
            retry: 'إعادة المحاولة',
            errorGeneric: 'تعذر الوصول إلى مساعد الدردشة حالياً، يرجى المحاولة مرة أخرى.',
            errorNetwork: 'خطأ في الاتصال بالشبكة، يرجى التحقق من الإنترنت والمحاولة مجدداً.',
          }
        : language === 'fr'
          ? {
              launcher: 'Chat en direct',
              agentTitle: 'Agent Social & Patients',
              online: 'En ligne · Réponse rapide',
              welcome: `Bienvenue à ${displayClinicName}. Comment puis-je vous aider ? Posez vos questions sur nos services, tarifs, médecins ou rendez-vous.`,
              placeholder: 'Écrivez votre message...',
              send: 'Envoyer',
              bookNow: 'Prendre rendez-vous',
              openWa: 'Ouvrir WhatsApp',
              openChannel: 'Ouvrir sur',
              copyHandle: 'Copier',
              copied: 'Copié',
              typing: 'Réponse en cours...',
              close: 'Fermer le chat',
              starters: ['Quels sont vos tarifs ?', 'Quels sont vos horaires ?', 'Assurances acceptées ?'],
              disclaimer: 'Informations générales — en cas d’urgence, appelez les secours.',
              retry: 'Réessayer',
              errorGeneric: 'Impossible de joindre l’agent pour le moment. Veuillez réessayer.',
              errorNetwork: 'Erreur réseau. Vérifiez votre connexion et réessayez.',
            }
          : {
              launcher: 'Live Chat',
              agentTitle: 'Social Care Agent',
              online: 'Online · Instant reply',
              welcome: `Welcome to ${displayClinicName}. How can I help you today? Ask about services, pricing, doctors, insurance, or booking a visit.`,
              placeholder: 'Type your message...',
              send: 'Send',
              bookNow: 'Book Appointment',
              openWa: 'Open WhatsApp',
              openChannel: 'Continue on',
              copyHandle: 'Copy',
              copied: 'Copied',
              typing: 'Replying...',
              close: 'Close chat',
              starters: ['Services & pricing?', 'Operating hours?', 'Accepted insurance?'],
              disclaimer: 'General guidance only — for emergencies call local emergency services.',
              retry: 'Retry',
              errorGeneric: 'Could not reach the live chat agent. Please try again.',
              errorNetwork: 'Network error. Please check your connection and try again.',
            },
    [displayClinicName, language],
  );

  // Auto-scroll to latest message
  useEffect(() => {
    if (open && channel === 'web' && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, open, channel]);

  // Focus composer when opened on web chat
  useEffect(() => {
    if (open && channel === 'web') {
      const id = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(id);
    }
  }, [open, channel]);

  // Close with Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const sendMessage = async (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || sending) return;
    setError('');
    setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setSending(true);

    try {
      const res = await fetch('/api/chat/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language,
          channel,
          history: messages.slice(-10).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || copy.errorGeneric);
        setSending(false);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: String(data.reply || ''),
          suggestBooking: Boolean(data.suggestBooking),
          suggestWhatsApp: Boolean(data.suggestWhatsApp),
        },
      ]);
    } catch {
      setError(copy.errorNetwork);
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const activeChannel = CHANNEL_META[channel];
  const channelDesc =
    language === 'ar'
      ? activeChannel.descAr
      : language === 'fr'
        ? activeChannel.descFr
        : activeChannel.descEn;

  return (
    <div
      data-snap-ignore="true"
      className={`no-print fixed bottom-5 z-50 flex flex-col gap-2.5 ${
        isRtl ? 'right-5 items-start' : 'left-5 items-start'
      }`}
    >
      {open && (
        <div
          role="dialog"
          aria-label={copy.agentTitle}
          className="flex h-[510px] max-h-[calc(100vh-110px)] w-[350px] max-w-[calc(100vw-40px)] flex-col overflow-hidden rounded-2xl border border-[#E4E2DA] bg-white shadow-2xl"
        >
          {/* Header */}
          <div className="bg-[#134E4A] px-4 py-3.5 text-white">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <MessageSquare className="h-4 w-4 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-tight truncate">{copy.agentTitle}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/85">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                    {copy.online}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={copy.close}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/85 hover:bg-white/15 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Social Channel Switcher */}
            <div className="mt-3 grid grid-cols-4 gap-1 rounded-lg bg-black/20 p-1">
              {(
                [
                  ['web', 'Live', MessageSquare],
                  ['whatsapp', 'WhatsApp', MessageCircle],
                  ['instagram', 'IG', Instagram],
                  ['messenger', 'Msg', Send],
                ] as const
              ).map(([id, shortLabel, Icon]) => {
                const active = channel === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setChannel(id)}
                    className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-[10px] font-medium transition-colors whitespace-nowrap ${
                      active ? 'bg-white text-[#134E4A]' : 'text-white/80 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span>
                      {language === 'ar'
                        ? id === 'whatsapp'
                          ? 'واتساب'
                          : id === 'instagram'
                            ? 'إنستغرام'
                            : id === 'messenger'
                              ? 'ماسنجر'
                              : 'دردشة'
                        : shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Body */}
          {channel === 'web' ? (
            <>
              <div
                ref={scrollRef}
                data-snap-ignore="true"
                className="flex-1 overflow-y-auto bg-[#FAFAF8] px-4 py-4 space-y-3"
              >
                {/* Welcome Bubble */}
                <div className="rounded-2xl rounded-ts-sm border border-[#E4E2DA] bg-white px-3.5 py-2.5 text-xs leading-5 text-[#1C2423] shadow-2xs">
                  {copy.welcome}
                </div>

                {/* Starter Prompts */}
                {messages.length === 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {copy.starters.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="rounded-lg border border-[#E4E2DA] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#134E4A] hover:border-[#134E4A] transition-colors"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}

                {/* Messages */}
                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} gap-1.5`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-5 whitespace-pre-wrap ${
                          isUser
                            ? 'bg-[#134E4A] text-white rounded-te-sm'
                            : 'border border-[#E4E2DA] bg-white text-[#1C2423] rounded-ts-sm'
                        }`}
                      >
                        {msg.text}
                      </div>

                      {!isUser && (msg.suggestBooking || msg.suggestWhatsApp) && (
                        <div className="flex flex-wrap gap-1.5">
                          {msg.suggestBooking && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpen(false);
                                onOpenBooking();
                              }}
                              className="inline-flex items-center gap-1 rounded-md bg-[#E6EFED] px-2.5 py-1 text-[11px] font-semibold text-[#134E4A] hover:opacity-90"
                            >
                              <Calendar className="h-3 w-3" />
                              {copy.bookNow}
                            </button>
                          )}
                          {msg.suggestWhatsApp && (
                            <a
                              href={CHANNEL_META.whatsapp.url(whatsapp)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-[#E4E2DA] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1C2423] hover:border-[#134E4A]"
                            >
                              <MessageCircle className="h-3 w-3 text-[#134E4A]" />
                              {copy.openWa}
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {sending && (
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-ts-sm border border-[#E4E2DA] bg-white px-3.5 py-2 text-xs text-[#5A6562]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#134E4A]" />
                    {copy.typing}
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800 space-y-1.5">
                    <p>{error}</p>
                    <button
                      type="button"
                      onClick={() => {
                        const lastUser = [...messages].reverse().find((m) => m.role === 'user');
                        if (lastUser) {
                          setMessages((prev) => prev.filter((m) => m.id !== lastUser.id));
                          sendMessage(lastUser.text);
                        } else {
                          setError('');
                        }
                      }}
                      className="font-semibold underline"
                    >
                      {copy.retry}
                    </button>
                  </div>
                )}
              </div>

              {/* Composer */}
              <div className="border-t border-[#E4E2DA] bg-white p-3 space-y-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendMessage();
                  }}
                  className="flex items-end gap-2"
                >
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                    placeholder={copy.placeholder}
                    className="max-h-24 flex-1 resize-none rounded-lg border border-[#E4E2DA] bg-[#FAFAF8] px-3 py-2 text-xs text-[#1C2423] placeholder:text-[#5A6562] focus:border-[#134E4A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    aria-label={copy.send}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#134E4A] text-white hover:bg-[#0F3D3A] disabled:opacity-45 transition-colors"
                  >
                    <Send className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
                  </button>
                </form>
                <p className="text-[10px] leading-snug text-[#5A6562]">{copy.disclaimer}</p>
              </div>
            </>
          ) : (
            /* Direct Social Channel Handoff Card */
            <div className="flex flex-1 flex-col justify-between bg-[#FAFAF8] p-5">
              <div className="space-y-4">
                <div className="rounded-xl border border-[#E4E2DA] bg-white p-4 space-y-2">
                  <p className="text-xs font-semibold text-[#134E4A]">{channelDisplayName(channel)}</p>
                  <p className="font-mono text-sm font-semibold text-[#1C2423]" dir="ltr">
                    {channel === 'whatsapp' ? phone : activeChannel.handle}
                  </p>
                  <p className="text-xs leading-5 text-[#5A6562]">{channelDesc}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(channel === 'whatsapp' ? phone : activeChannel.handle, channel)
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E4E2DA] bg-white px-3 py-2.5 text-xs font-medium text-[#1C2423] hover:border-[#134E4A] transition-colors"
                  >
                    {copiedKey === channel ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        {copy.copied}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#134E4A]" />
                        {copy.copyHandle}
                      </>
                    )}
                  </button>
                  <a
                    href={activeChannel.url(whatsapp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#134E4A] px-3 py-2.5 text-xs font-medium text-white hover:bg-[#0F3D3A] transition-colors"
                  >
                    <span>
                      {copy.openChannel} {channelDisplayName(channel)}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              <div className="border-t border-[#E4E2DA] pt-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setChannel('web')}
                  className="text-xs font-medium text-[#134E4A] hover:underline"
                >
                  {language === 'ar'
                    ? 'العودة إلى الدردشة المباشرة'
                    : language === 'fr'
                      ? 'Retour au chat direct'
                      : 'Back to Live Chat'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenBooking();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6EFED] px-3 py-1.5 text-xs font-semibold text-[#134E4A]"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  {copy.bookNow}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Floating Launcher */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={copy.launcher}
        className="inline-flex items-center gap-2 rounded-full border border-[#E4E2DA] bg-[#134E4A] px-4 py-2.5 text-xs font-medium text-white shadow-lg hover:bg-[#0F3D3A] transition-colors whitespace-nowrap"
      >
        <MessageSquare className="h-4 w-4" />
        <span>{copy.launcher}</span>
        <span className="h-2 w-2 rounded-full bg-emerald-300" aria-hidden="true" />
      </button>
    </div>
  );
}
