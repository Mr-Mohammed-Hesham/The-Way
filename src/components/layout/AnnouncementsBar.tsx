import React, { useState, useEffect, useRef } from 'react';
import {
  Megaphone,
  BellRing,
  BellOff,
  ChevronRight,
  ChevronLeft,
  Settings2,
  Flame,
  AlertTriangle,
  Info,
  CheckCircle2,
  X
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Announcement, AnnouncementPriority, UserRole } from '../../types';
import { AnnouncementsManagerModal } from '../features/notifications/AnnouncementsManagerModal';

const PRIORITY_STYLES: Record<
  AnnouncementPriority,
  { bg: string; icon: React.ElementType; label: string }
> = {
  info: {
    bg: 'bg-gradient-to-l from-[#003D80] via-[#0066BE] to-[#0284C7]',
    icon: Info,
    label: 'إعلان'
  },
  warning: {
    bg: 'bg-gradient-to-l from-amber-700 via-amber-500 to-orange-500',
    icon: AlertTriangle,
    label: 'تنبيه'
  },
  urgent: {
    bg: 'bg-gradient-to-l from-rose-700 via-rose-600 to-pink-600',
    icon: Flame,
    label: 'عاجل'
  },
  success: {
    bg: 'bg-gradient-to-l from-emerald-700 via-emerald-600 to-teal-600',
    icon: CheckCircle2,
    label: 'خبر سار'
  }
};

/**
 * Detects whether a message is primarily Arabic/RTL or Latin/LTR
 * so the ticker scrolls in the natural reading direction for that language.
 */
function detectTextDirection(text: string): 'rtl' | 'ltr' {
  const rtlMatches = text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g);
  const ltrMatches = text.match(/[A-Za-z]/g);
  const rtlCount = rtlMatches ? rtlMatches.length : 0;
  const ltrCount = ltrMatches ? ltrMatches.length : 0;
  if (ltrCount > rtlCount) return 'ltr';
  return 'rtl';
}

export const AnnouncementsBar: React.FC = () => {
  const {
    visibleAnnouncements,
    currentUser,
    notificationsEnabled,
    toggleBrowserNotifications
  } = useApp();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isManagerOpen, setIsManagerOpen] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<Announcement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(600);

  const isAdmin =
    currentUser.role === UserRole.SUPER_ADMIN ||
    currentUser.role === UserRole.ADMIN;

  useEffect(() => {
    if (currentIndex >= visibleAnnouncements.length) {
      setCurrentIndex(0);
    }
  }, [visibleAnnouncements.length, currentIndex]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setViewportWidth(el.clientWidth);
      }
    };

    updateWidth();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateWidth);
      observer.observe(el);
    } else {
      window.addEventListener('resize', updateWidth);
    }

    return () => {
      if (observer) observer.disconnect();
      else window.removeEventListener('resize', updateWidth);
    };
  }, []);

  const activeAnnouncement =
    visibleAnnouncements.length > 0
      ? visibleAnnouncements[currentIndex % visibleAnnouncements.length]
      : null;

  const activeStyle = activeAnnouncement
    ? PRIORITY_STYLES[activeAnnouncement.priority] || PRIORITY_STYLES.info
    : null;
  const ActiveIcon = activeStyle?.icon || Megaphone;

  const fullText = activeAnnouncement
    ? `${activeAnnouncement.title} · ${activeAnnouncement.message}`
    : isAdmin
    ? 'شريط الرسائل والإشعارات الهامة — اضغط «إدارة الرسائل» لنشر أول تنبيه للموظفين.'
    : 'لا توجد رسائل أو إعلانات هامة جديدة حالياً.';

  const textDir = detectTextDirection(fullText);
  const hasMultiple = visibleAnnouncements.length > 1;
  // Calm readable pace scaled to message length + viewport width
  const durationSec = Math.max(
    11,
    Math.min(42, Math.round(fullText.length * 0.16 + viewportWidth / 95))
  );

  const goPrev = () => {
    if (!hasMultiple) return;
    setCurrentIndex(
      prev => (prev - 1 + visibleAnnouncements.length) % visibleAnnouncements.length
    );
    setCycleKey(prev => prev + 1);
  };

  const goNext = () => {
    if (!hasMultiple) return;
    setCurrentIndex(prev => (prev + 1) % visibleAnnouncements.length);
    setCycleKey(prev => prev + 1);
  };

  const handleTickerEnd = () => {
    if (hasMultiple) {
      setCurrentIndex(prev => (prev + 1) % visibleAnnouncements.length);
      setCycleKey(prev => prev + 1);
    }
  };

  return (
    <>
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        className={`relative z-30 w-full overflow-hidden px-2.5 sm:px-5 lg:px-6 py-1.5 sm:py-2 text-white shadow-sm transition-colors duration-300 ${
          activeStyle
            ? activeStyle.bg
            : 'bg-gradient-to-l from-[#00336E] via-[#0057B8] to-[#0284C7]'
        }`}
        role="region"
        aria-label="شريط الرسائل والإشعارات الهامة"
      >
        <div className="flex items-center justify-between gap-2 sm:gap-3 min-h-[28px] sm:min-h-[30px] min-w-0">
          {/* Right side: Icon + Bidirectional scrolling ticker */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="w-7 h-7 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <ActiveIcon className="w-3.5 h-3.5 text-white" />
            </span>

            <div
              ref={viewportRef}
              className="ticker-viewport min-w-0 flex-1 h-7 flex items-center"
              style={{ ['--ticker-w' as string]: `${viewportWidth}px` }}
            >
              {activeAnnouncement ? (
                <button
                  key={`${activeAnnouncement.id}-${cycleKey}`}
                  type="button"
                  dir={textDir}
                  onClick={() => setSelectedAnnouncement(activeAnnouncement)}
                  onAnimationEnd={handleTickerEnd}
                  style={{
                    animationDuration: `${durationSec}s`,
                    animationIterationCount: hasMultiple ? 1 : 'infinite'
                  }}
                  className={`${
                    textDir === 'rtl' ? 'ticker-track-rtl' : 'ticker-track-ltr'
                  } ${
                    isPaused ? 'ticker-paused' : ''
                  } text-xs sm:text-[13px] cursor-pointer hover:underline focus:outline-none`}
                  title="اضغط لقراءة الرسالة كاملة (يتوقف التمرير عند التمرير بالماوس)"
                >
                  <span className="font-black">{activeAnnouncement.title}</span>
                  <span className="mx-2 opacity-65">·</span>
                  <span className="text-white/95 font-medium">
                    {activeAnnouncement.message}
                  </span>
                </button>
              ) : (
                <span
                  key={`empty-${cycleKey}`}
                  dir="rtl"
                  style={{
                    animationDuration: `${Math.max(14, durationSec)}s`,
                    animationIterationCount: 'infinite'
                  }}
                  className={`ticker-track-rtl ${
                    isPaused ? 'ticker-paused' : ''
                  } text-xs text-white/90 font-medium`}
                >
                  {fullText}
                </span>
              )}
            </div>
          </div>

          {/* Left side: Slider controls + Notification toggle + Admin manage */}
          <div className="flex items-center gap-1.5 shrink-0">
            {hasMultiple && (
              <div className="hidden sm:flex items-center gap-1 bg-white/10 rounded-xl px-1 py-0.5 border border-white/15">
                <button
                  type="button"
                  onClick={goPrev}
                  className="p-1 rounded-lg hover:bg-white/20 transition-colors cursor-pointer"
                  aria-label="الرسالة السابقة"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] font-mono tabular-nums px-1 text-white/90">
                  {currentIndex + 1}/{visibleAnnouncements.length}
                </span>
                <button
                  type="button"
                  onClick={goNext}
                  className="p-1 rounded-lg hover:bg-white/20 transition-colors cursor-pointer"
                  aria-label="الرسالة التالية"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => toggleBrowserNotifications()}
              className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                notificationsEnabled
                  ? 'bg-white/20 border-white/35 text-white hover:bg-white/25'
                  : 'bg-black/15 border-white/20 text-white/90 hover:bg-white/20'
              }`}
              title={
                notificationsEnabled
                  ? 'إشعارات الرسائل مفعّلة (اضغط للإيقاف)'
                  : 'اضغط لتفعيل إشعارات الرسائل الهامة'
              }
            >
              {notificationsEnabled ? (
                <BellRing className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <BellOff className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="hidden md:inline">
                {notificationsEnabled ? 'الإشعارات مفعّلة' : 'تفعيل الإشعارات'}
              </span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setIsManagerOpen(true)}
                className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl bg-white text-[#003D80] hover:bg-sky-50 text-[11px] font-black shadow-xs transition-all cursor-pointer"
                title="إضافة أو تعديل الرسائل وتحديد الأقسام والموظفين"
              >
                <Settings2 className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">إدارة الرسائل</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Full Announcement Reading Modal */}
      {selectedAnnouncement && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          dir="rtl"
          onClick={() => setSelectedAnnouncement(null)}
        >
          <div
            className="bg-white dark:bg-[#0D1A33] w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div
              className={`px-6 py-4 text-white flex items-center justify-between gap-3 ${
                (PRIORITY_STYLES[selectedAnnouncement.priority] || PRIORITY_STYLES.info).bg
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Megaphone className="w-5 h-5" />
                <h3
                  dir={detectTextDirection(selectedAnnouncement.title || '')}
                  className="font-black text-sm sm:text-base"
                >
                  {selectedAnnouncement.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAnnouncement(null)}
                className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/15 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p
                dir={detectTextDirection(selectedAnnouncement.message || '')}
                className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap"
              >
                {selectedAnnouncement.message}
              </p>
              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800">
                <span>من: {selectedAnnouncement.createdByName || 'الإدارة'}</span>
                <span>
                  {new Date(selectedAnnouncement.createdAt).toLocaleString('ar-EG')}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {isAdmin && (
        <AnnouncementsManagerModal
          isOpen={isManagerOpen}
          onClose={() => setIsManagerOpen(false)}
        />
      )}
    </>
  );
};
