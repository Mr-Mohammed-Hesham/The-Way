import React, { useState } from 'react';
import {
  Search,
  Bell,
  Clock,
  Menu,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  LogOut,
  Sun,
  Moon,
  Edit3,
  FileText,
  Cloud,
  RefreshCw,
  Home,
  Quote,
  Copy,
  Check,
  X,
  BookOpen,
  Radio
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatArabicDate } from '../../utils/formatters';
import { UserRole } from '../../types';
import { TheWayLogo } from '../common/TheWayLogo';
import { InstallAppButton } from '../common/InstallAppPrompt';
import { TeachingFilesButton } from '../common/TeachingFilesButton';
import { openQuranRadioModal } from '../common/QuranRadioPlayer';
import { ConfirmModal } from '../common/ConfirmModal';
import {
  EducationQuote,
  QuoteCategory,
  getDifferentQuote,
  getNextSessionQuote
} from '../../data/educationQuotes';

interface HeaderProps {
  onOpenSearch: () => void;
  onOpenAddSession: () => void;
  onOpenAddContract?: () => void;
  onOpenAddStudent?: () => void;
  onOpenEditProfile?: () => void;
  onToggleSidebar?: () => void;
}

const QUOTE_CATEGORY_META: Record<
  QuoteCategory,
  { label: string; badgeClass: string }
> = {
  poetry: {
    label: 'شعر عربي',
    badgeClass:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300/60 dark:border-amber-800/70'
  },
  heritage: {
    label: 'قرآن وأثر',
    badgeClass:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-800/70'
  },
  arabic: {
    label: 'حكمة عربية',
    badgeClass:
      'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-300/60 dark:border-sky-800/70'
  },
  world: {
    label: 'مقولة عالمية',
    badgeClass:
      'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border-indigo-300/60 dark:border-indigo-800/70'
  }
};

export const Header: React.FC<HeaderProps> = ({
  onOpenSearch,
  onOpenAddSession,
  onOpenAddContract,
  onOpenAddStudent,
  onOpenEditProfile,
  onToggleSidebar
}) => {
  const {
    currentUser,
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    currentTime,
    activeTab,
    setActiveTab,
    setSelectedStudentId,
    setSelectedTeacherId,
    sessions,
    logout,
    canEditSection,
    theme,
    toggleTheme,
    cloudSyncStatus,
    syncWithFirebase,
    isRefreshingPlatform,
    refreshPlatform
  } = useApp();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  // Daily rotating quote — new authentic quote on every refresh / login
  const [quoteState, setQuoteState] = useState<{
    quote: EducationQuote;
    index: number;
  }>(() => getNextSessionQuote());
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [copiedQuote, setCopiedQuote] = useState(false);

  const isAdmin =
    currentUser.role === UserRole.SUPER_ADMIN ||
    currentUser.role === UserRole.ADMIN ||
    currentUser.department === 'الإدارة';

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const todayStr = new Date().toISOString().split('T')[0];
  const liveSessionsCount = sessions.filter(
    s => s.status === 'live' || (s.date === todayStr && s.status === 'scheduled')
  ).length;

  const roleBadges: Record<UserRole, string> = {
    [UserRole.SUPER_ADMIN]:
      'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    [UserRole.ADMIN]:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    [UserRole.MANAGER]:
      'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    [UserRole.RECEPTION]:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    [UserRole.SALES]:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    [UserRole.TEACHER]:
      'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    [UserRole.ACCOUNTANT]:
      'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800'
  };

  const canAddContract = canEditSection('contracts') || canEditSection('students');
  const canAddSession = canEditSection('sessions');

  const handleContractTrigger = () => {
    if (onOpenAddContract) {
      onOpenAddContract();
    } else if (onOpenAddStudent) {
      onOpenAddStudent();
    }
  };

  const handleGoHome = () => {
    setSelectedStudentId(null);
    setSelectedTeacherId(null);
    setActiveTab('dashboard');
    setShowNotifications(false);
    setShowUserMenu(false);
  };

  const handleCycleQuote = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setQuoteState(prev => getDifferentQuote(prev.index));
    setCopiedQuote(false);
  };

  const handleCopyQuote = async () => {
    const fullText = `«${quoteState.quote.text}»\n— ${quoteState.quote.author}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedQuote(true);
      setTimeout(() => setCopiedQuote(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const activeCategoryMeta =
    QUOTE_CATEGORY_META[quoteState.quote.category] || QUOTE_CATEGORY_META.arabic;

  return (
    <>
    <header className="sticky top-0 z-20 header-glass border-b border-slate-200/80 dark:border-sky-400/15 px-2 sm:px-4 lg:px-6 py-2 shadow-sm shadow-blue-950/5 transition-colors w-full">
      {/* Row 1: Primary responsive navigation bar (fits cleanly inside 360px mobile & 1024-1440px laptop) */}
      <div className="flex items-center justify-between gap-1.5 sm:gap-3 min-w-0">
        {/* RTL Start (Right): Menu + Home + Logo + Daily Quote (md+) */}
        <div className="flex items-center gap-1 sm:gap-2.5 min-w-0 flex-1">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="lg:hidden h-8 w-8 sm:h-9 sm:w-9 rounded-xl flex items-center justify-center shrink-0 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 transition-colors cursor-pointer"
              aria-label="القائمة"
              title="القائمة"
            >
              <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}

          {/* Top Home Icon Button */}
          <button
            type="button"
            onClick={handleGoHome}
            className={`h-8 w-8 sm:h-9 sm:w-9 rounded-xl flex items-center justify-center shrink-0 border transition-all cursor-pointer active:scale-95 ${
              activeTab === 'dashboard'
                ? 'bg-[#0057B8] text-white border-[#0057B8] shadow-sm shadow-blue-600/25'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700 hover:bg-sky-50 dark:hover:bg-slate-700 hover:text-[#0057B8] dark:hover:text-sky-300'
            }`}
            title="الصفحة الرئيسية"
            aria-label="الصفحة الرئيسية"
          >
            <Home className="w-4 h-4" />
          </button>

          {/* Direct Install App Icon (exclusively next to Home icon in Header) */}
          <InstallAppButton variant="icon" />

          {/* Header Logo (clickable home) */}
          <button
            type="button"
            onClick={handleGoHome}
            className="shrink-0 cursor-pointer focus:outline-none rounded-2xl transition-transform active:scale-95"
            title="The Way — الصفحة الرئيسية"
          >
            <TheWayLogo
              variant="white"
              size="custom"
              customSizeClass="h-5 sm:h-8 max-w-[60px] sm:max-w-[130px]"
              className="px-1 sm:px-1.5 py-0.5 sm:py-1"
              animated={false}
            />
          </button>

          {/* Daily Quote Slot next to Logo (Tablet & Desktop md+) */}
          <div
            onClick={() => setIsQuoteModalOpen(true)}
            role="button"
            tabIndex={0}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsQuoteModalOpen(true);
              }
            }}
            className="hidden md:flex items-center gap-2.5 flex-1 min-w-0 max-w-sm lg:max-w-lg xl:max-w-2xl px-3 py-1.5 rounded-2xl bg-gradient-to-l from-sky-50/90 via-white/90 to-amber-50/75 dark:from-sky-950/50 dark:via-slate-800/70 dark:to-amber-950/35 border border-sky-200/70 dark:border-sky-800/50 hover:border-amber-400/70 dark:hover:border-amber-500/50 transition-all cursor-pointer group shadow-2xs"
            title="اضغط لقراءة الاقتباس اليومي كاملاً"
          >
            <span className="w-7 h-7 rounded-xl bg-amber-500/15 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 border border-amber-300/50 dark:border-amber-600/40 flex items-center justify-center shrink-0">
              <Quote className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0 flex-1 text-right">
              <p className="text-[11px] lg:text-xs font-bold text-slate-800 dark:text-slate-100 truncate leading-snug group-hover:text-[#004D99] dark:group-hover:text-sky-300 transition-colors">
                {quoteState.quote.text}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 truncate">
                  — {quoteState.quote.author}
                </span>
                <span className="hidden lg:inline text-[9px] text-slate-400 shrink-0">
                  · {activeCategoryMeta.label}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCycleQuote}
              className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400 hover:bg-amber-100/80 dark:hover:bg-slate-700 hover:text-amber-800 dark:hover:text-amber-300 transition-colors cursor-pointer"
              title="اقتباس آخر"
              aria-label="اقتباس آخر"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* RTL End (Left): Compact primary icons */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Global Search Button */}
          <button
            type="button"
            onClick={onOpenSearch}
            className="h-8 w-8 sm:h-9 sm:w-auto sm:px-2.5 lg:px-3 rounded-xl bg-slate-100/90 dark:bg-slate-800 hover:bg-amber-50/70 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:border-amber-300 transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
            title="البحث الشامل (Ctrl + K)"
            aria-label="البحث الشامل"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span className="hidden xl:inline text-xs font-semibold">بحث</span>
            <kbd className="hidden 2xl:inline-block px-1.5 py-0.5 text-[10px] font-mono font-bold bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 rounded border border-slate-300 dark:border-slate-600">
              Ctrl+K
            </kbd>
          </button>

          {/* Refresh Platform (sm+ in Row 1; in Row 2 strip on mobile) */}
          <button
            type="button"
            onClick={() => refreshPlatform()}
            disabled={isRefreshingPlatform}
            className={`hidden sm:flex h-9 w-9 lg:w-auto lg:px-2.5 rounded-xl border text-xs font-bold items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
              isRefreshingPlatform
                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-700 dark:text-amber-300'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-amber-50/70 dark:hover:bg-amber-950/30 hover:border-amber-400/80'
            }`}
            title="تحديث المنصة ومزامنة البيانات السحابية"
            aria-label="تحديث المنصة"
          >
            <RefreshCw
              className={`w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 ${
                isRefreshingPlatform ? 'animate-spin' : ''
              }`}
            />
            <span className="hidden xl:inline">
              {isRefreshingPlatform ? 'جاري التحديث...' : 'تحديث'}
            </span>
          </button>

          {/* Teaching Files Drive Button (sm+ in Row 1; in Row 2 strip on mobile) */}
          <div className="hidden sm:flex shrink-0">
            <TeachingFilesButton variant="header" user={currentUser} />
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl flex items-center justify-center bg-amber-50 dark:bg-slate-800 text-amber-800 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-slate-700 border border-amber-300/60 dark:border-slate-700 transition-all cursor-pointer shrink-0"
            title={
              theme === 'dark'
                ? 'تفعيل الوضع النهاري'
                : 'تفعيل الوضع الليلي'
            }
            aria-label="تبديل الوضع الليلي والنهاري"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-amber-700" />
            )}
          </button>

          {/* Notifications Dropdown (Admin Only) */}
          {isAdmin && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowUserMenu(false);
                }}
                className="relative h-8 w-8 sm:h-9 sm:w-9 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
                aria-label="الإشعارات والتنبيهات"
                title="الإشعارات والتنبيهات (الإدارة)"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute -left-[50px] sm:left-0 mt-2 w-[min(22rem,calc(100vw-1.25rem))] sm:w-96 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50 text-right">
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-xs text-slate-800 dark:text-white truncate">
                        التنبيهات والإشعارات
                      </span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 rounded-full text-[10px] font-bold shrink-0">
                          {unreadCount} جديد
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsAsRead()}
                        className="text-[11px] text-amber-600 dark:text-amber-400 hover:underline font-bold cursor-pointer shrink-0"
                      >
                        تحديد الكل كمقروء
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs font-semibold">
                        لا توجد إشعارات جديدة حالياً
                      </div>
                    ) : (
                      notifications.map(notif => (
                        <div
                          key={notif.id}
                          onClick={() => markNotificationAsRead(notif.id)}
                          className={`p-3.5 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer flex gap-3 items-start ${
                            !notif.isRead ? 'bg-amber-50/40 dark:bg-amber-950/20' : ''
                          }`}
                        >
                          <div className="mt-0.5 shrink-0">
                            {notif.type === 'danger' && (
                              <AlertTriangle className="w-4 h-4 text-rose-500" />
                            )}
                            {notif.type === 'warning' && (
                              <Clock className="w-4 h-4 text-amber-500" />
                            )}
                            {notif.type === 'success' && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            )}
                            {notif.type === 'info' && (
                              <Bell className="w-4 h-4 text-blue-500" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                              {notif.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                              {notif.message}
                            </p>
                            <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                              {new Date(notif.timestamp).toLocaleTimeString('ar-EG', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-2.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('notifications');
                        setShowNotifications(false);
                      }}
                      className="text-xs text-amber-700 dark:text-amber-400 font-bold hover:underline cursor-pointer"
                    >
                      عرض جميع الإشعارات والسجلات
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* User Profile Menu */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowUserMenu(!showUserMenu);
                setShowNotifications(false);
              }}
              className="flex items-center gap-1.5 h-8 sm:h-9 px-1 sm:px-2 rounded-xl border border-amber-300/50 dark:border-slate-700 bg-white/80 dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
              aria-label="حساب المستخدم"
            >
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-400/40 flex items-center justify-center font-black text-xs shrink-0">
                {currentUser.name.charAt(0)}
              </div>
              <div className="hidden xl:block text-right max-w-[120px]">
                <p className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight truncate">
                  {currentUser.name}
                </p>
                <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {currentUser.department}
                </p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
            </button>

            {showUserMenu && (
              <div className="absolute left-0 mt-2 w-64 sm:w-72 max-w-[calc(100vw-1.25rem)] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50 text-right">
                <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {currentUser.name}
                  </p>
                  <p
                    className="text-[11px] text-slate-500 font-mono mt-0.5 truncate"
                    dir="ltr"
                  >
                    {currentUser.email}
                  </p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${roleBadges[currentUser.role]}`}
                    >
                      {currentUser.department}
                    </span>
                  </div>
                </div>

                {onOpenEditProfile && (
                  <div className="p-2 border-b border-slate-100 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        onOpenEditProfile();
                      }}
                      className="w-full text-right p-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-slate-700 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>تعديل الملف الشخصي</span>
                    </button>
                  </div>
                )}

                <div className="p-2 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      setIsLogoutModalOpen(true);
                    }}
                    className="w-full text-right p-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>تسجيل الخروج من المنظومة</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2A: Mobile (< md) — Full-width Daily Quote card + scrollable compact action strip */}
      <div className="md:hidden mt-2 space-y-2 min-w-0">
        <div
          onClick={() => setIsQuoteModalOpen(true)}
          role="button"
          tabIndex={0}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsQuoteModalOpen(true);
            }
          }}
          className="flex items-start gap-2 w-full px-2.5 py-2 rounded-2xl bg-gradient-to-l from-sky-50/95 via-white/95 to-amber-50/80 dark:from-sky-950/55 dark:via-slate-800/80 dark:to-amber-950/35 border border-sky-200/75 dark:border-sky-800/50 cursor-pointer shadow-2xs"
          title="اضغط لقراءة الاقتباس كاملاً"
        >
          <span className="w-6 h-6 mt-0.5 rounded-lg bg-amber-500/15 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Quote className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0 flex-1 text-right">
            <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100 line-clamp-2 leading-relaxed">
              {quoteState.quote.text}
            </p>
            <div className="flex items-center justify-between gap-2 mt-0.5">
              <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 truncate">
                — {quoteState.quote.author}
              </span>
              <span className="text-[9px] font-semibold text-slate-400 shrink-0">
                {activeCategoryMeta.label}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCycleQuote}
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400 hover:bg-amber-100 dark:hover:bg-slate-700 active:scale-95 transition-all cursor-pointer"
            aria-label="اقتباس آخر"
            title="اقتباس آخر"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Scrollable compact actions row on mobile */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => openQuranRadioModal()}
            className="flex items-center gap-1 px-2.5 py-1.5 shrink-0 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 rounded-xl text-[11px] font-bold border border-emerald-300/80 dark:border-emerald-700/70 cursor-pointer"
            title="إذاعة القرآن الكريم مباشر"
          >
            <Radio className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>القرآن</span>
          </button>

          {canAddContract && (
            <button
              type="button"
              onClick={handleContractTrigger}
              className="flex items-center gap-1.5 px-3 py-1.5 shrink-0 bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 text-white rounded-xl text-[11px] font-black shadow-xs cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>عقد جديد</span>
            </button>
          )}

          {canAddSession && (
            <button
              type="button"
              onClick={onOpenAddSession}
              className="flex items-center gap-1.5 px-2.5 py-1.5 shrink-0 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl text-[11px] font-bold border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>جدولة حصة</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => refreshPlatform()}
            disabled={isRefreshingPlatform}
            className="sm:hidden flex items-center gap-1 px-2.5 py-1.5 shrink-0 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-[11px] font-bold border border-slate-200 dark:border-slate-700 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-amber-600 dark:text-amber-400 ${
                isRefreshingPlatform ? 'animate-spin' : ''
              }`}
            />
            <span>تحديث</span>
          </button>

          <div className="sm:hidden shrink-0">
            <TeachingFilesButton variant="header" user={currentUser} />
          </div>

          <button
            type="button"
            onClick={() => syncWithFirebase()}
            disabled={cloudSyncStatus.isSyncing}
            className={`flex items-center gap-1 px-2.5 py-1.5 shrink-0 rounded-xl border text-[11px] font-bold cursor-pointer ${
              cloudSyncStatus.isConnected
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800/70 text-amber-700 dark:text-amber-300'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>{cloudSyncStatus.isSyncing ? 'مزامنة...' : 'سحابي'}</span>
          </button>

          {liveSessionsCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 shrink-0 rounded-xl text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {liveSessionsCount} حصص اليوم
            </span>
          )}
        </div>
      </div>

      {/* Row 2B: Desktop & Tablet (md+) — Slim utility bar with Date/Time + Quick Actions */}
      <div className="hidden md:flex items-center justify-between gap-3 mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-800/80 min-w-0">
        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-2 min-w-0 flex-wrap">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
            <span>{formatArabicDate(todayStr)}</span>
          </span>
          <span className="text-slate-300 dark:text-slate-600">•</span>
          <span className="font-mono text-slate-700 dark:text-slate-300 font-bold tabular-nums whitespace-nowrap">
            {currentTime.toLocaleTimeString('ar-EG', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit'
            })}
          </span>
          <span className="text-slate-300 dark:text-slate-600">•</span>
          <span className="font-bold text-amber-900 dark:text-amber-300 whitespace-nowrap">
            قسم {currentUser.department}
          </span>
          {liveSessionsCount > 0 && (
            <>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {liveSessionsCount} حصص نشطة
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openQuranRadioModal()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-emerald-300/80 dark:border-emerald-700/70 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold transition-all cursor-pointer"
            title="إذاعة القرآن الكريم مباشر"
          >
            <Radio className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>إذاعة القرآن</span>
          </button>

          <button
            type="button"
            onClick={() => syncWithFirebase()}
            disabled={cloudSyncStatus.isSyncing}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
              cloudSyncStatus.isConnected
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800/70 text-amber-700 dark:text-amber-300'
            }`}
            title={`مشروع Firebase: ${cloudSyncStatus.projectId} | اضغط للمزامنة الفورية`}
          >
            {cloudSyncStatus.isSyncing ? (
              <RefreshCw className="w-3 h-3 text-amber-600 dark:text-amber-400 animate-spin" />
            ) : (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            )}
            <Cloud className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>{cloudSyncStatus.isSyncing ? 'جاري المزامنة...' : 'Firebase سحابي'}</span>
          </button>

          {canAddSession && (
            <button
              type="button"
              onClick={onOpenAddSession}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-[11px] font-bold border border-slate-300/70 dark:border-slate-700 transition-all cursor-pointer"
              title="جدولة حصة جديدة"
            >
              <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>جدولة حصة</span>
            </button>
          )}

          {canAddContract && (
            <button
              type="button"
              onClick={handleContractTrigger}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 hover:from-amber-700 hover:to-amber-600 text-white rounded-xl text-[11px] font-black shadow-sm shadow-amber-600/20 transition-all cursor-pointer"
              title="إنشاء عقد اشتراك جديد للطالب"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>عقد اشتراك جديد</span>
            </button>
          )}
        </div>
      </div>
    </header>

    {/* Daily Quote Full Reading Modal (rendered outside backdrop-filter header) */}
    {isQuoteModalOpen && (
      <div
        className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        dir="rtl"
        onClick={() => setIsQuoteModalOpen(false)}
      >
        <div
          className="bg-white dark:bg-[#0D1A33] w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          <div className="px-5 py-4 bg-gradient-to-l from-[#00336E] via-[#0057B8] to-[#0284C7] text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 text-amber-200" />
              </span>
              <div>
                <h3 className="font-black text-sm sm:text-base">
                  إشراقة اليوم في العلم والأمانة
                </h3>
                <p className="text-[11px] text-sky-100/90">
                  يتجدد الاقتباس تلقائياً مع كل تحديث أو دخول للمنصة
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsQuoteModalOpen(false)}
              className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/15 cursor-pointer shrink-0"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${activeCategoryMeta.badgeClass}`}
              >
                <Quote className="w-3 h-3" />
                {activeCategoryMeta.label}
              </span>
            </div>

            <blockquote className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-loose text-center px-2 py-4 rounded-2xl bg-slate-50/90 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-700/70">
              «{quoteState.quote.text}»
            </blockquote>

            <p className="text-sm font-extrabold text-amber-800 dark:text-amber-300 text-center">
              — {quoteState.quote.author}
            </p>

            <div className="flex items-center justify-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleCycleQuote()}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0057B8] hover:bg-[#004494] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>اقتباس آخر</span>
              </button>

              <button
                type="button"
                onClick={handleCopyQuote}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all cursor-pointer"
              >
                {copiedQuote ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ الاقتباس</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    )}

    {/* Logout Confirmation Dialog */}
    <ConfirmModal
      isOpen={isLogoutModalOpen}
      onClose={() => setIsLogoutModalOpen(false)}
      title="تأكيد تسجيل الخروج"
      message="هل أنت متأكد من رغبتك في تسجيل الخروج من منظومة The Way Center؟"
      confirmLabel="نعم، تسجيل الخروج"
      cancelLabel="إلغاء التراجع"
      type="danger"
      onConfirm={() => {
        setIsLogoutModalOpen(false);
        logout();
      }}
      onCancel={() => setIsLogoutModalOpen(false)}
    />
    </>
  );
};
