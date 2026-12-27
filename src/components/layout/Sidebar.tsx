import React, { useState } from 'react';
import {
  LayoutDashboard,
  Radio,
  GraduationCap,
  Users,
  Calendar,
  CheckSquare,
  Clock,
  UserCheck,
  FileText,
  CreditCard,
  Banknote,
  DoorOpen,
  BookOpen,
  BarChart3,
  Bell,
  ShieldCheck,
  History,
  Settings,
  X,
  Eye,
  LogOut,
  ChevronLeft,
  RefreshCw,
  Wallet,
  UserCog
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppSection } from '../../types';
import { TeachingFilesButton } from '../common/TeachingFilesButton';
import { openQuranRadioModal } from '../common/QuranRadioPlayer';
import { ConfirmModal } from '../common/ConfirmModal';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const {
    activeTab,
    setActiveTab,
    sessions,
    students,
    notifications,
    currentUser,
    canViewSection,
    canEditSection,
    logout,
    isRefreshingPlatform,
    refreshPlatform
  } = useApp();

  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const liveCount = sessions.filter(s => s.status === 'live').length;
  const unreadNotifCount = notifications.filter(n => !n.isRead).length;

  interface NavItem {
    id: AppSection;
    label: string;
    icon: React.ElementType;
    badge?: string | number;
    badgeColor?: string;
    isLive?: boolean;
  }

  const navItems: NavItem[] = [
    {
      id: 'dashboard',
      label: 'لوحة التحكم',
      icon: LayoutDashboard
    },
    {
      id: 'live',
      label: 'السنتر الآن (مباشر)',
      icon: Radio,
      badge: liveCount > 0 ? `${liveCount} مباشر` : 'مباشر',
      badgeColor: 'bg-emerald-500 text-white animate-pulse',
      isLive: true
    },
    {
      id: 'students',
      label: 'الطلاب وأولياء الأمور',
      icon: GraduationCap,
      badge: students.length,
      badgeColor: 'bg-slate-800 text-slate-300'
    },
    {
      id: 'sessions',
      label: 'الحصص والجداول',
      icon: Calendar
    },
    {
      id: 'attendance',
      label: 'تسجيل الحضور والغياب',
      icon: CheckSquare
    },
    {
      id: 'teachers',
      label: 'المدرسون والمساعدون',
      icon: Users
    },
    {
      id: 'assignments',
      label: 'تعيين المدرسين',
      icon: UserCheck
    },
    {
      id: 'contracts',
      label: 'العقود والاشتراكات',
      icon: FileText
    },
    {
      id: 'payments',
      label: 'المدفوعات وسندات القبض',
      icon: CreditCard
    },
    {
      id: 'teacher_payments',
      label: 'مستحقات المدرسين',
      icon: Banknote
    },
    {
      id: 'expenses',
      label: 'المصروفات وصافي الربح',
      icon: Wallet
    },
    {
      id: 'staff_payroll',
      label: 'حضور ورواتب الموظفين',
      icon: UserCog
    },
    {
      id: 'rooms',
      label: 'القاعات والمعامل',
      icon: DoorOpen
    },
    {
      id: 'subjects',
      label: 'المواد والمناهج',
      icon: BookOpen
    },
    {
      id: 'reports',
      label: 'التقارير والإحصائيات',
      icon: BarChart3
    },
    {
      id: 'notifications',
      label: 'الإشعارات والتنبيهات',
      icon: Bell,
      badge: unreadNotifCount > 0 ? unreadNotifCount : undefined,
      badgeColor: 'bg-rose-500 text-white font-bold'
    },
    {
      id: 'audit',
      label: 'سجل العمليات والتدقيق',
      icon: History
    },
    {
      id: 'users',
      label: 'الموظفين والصلاحيات',
      icon: ShieldCheck
    },
    {
      id: 'settings',
      label: 'إعدادات المركز',
      icon: Settings
    }
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs lg:hidden transition-opacity duration-300"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Main Responsive Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 h-dvh w-[min(18rem,85vw)] sidebar-vibrant text-slate-100 flex flex-col border-l border-sky-400/15 shadow-2xl shadow-blue-950/30 transition-transform duration-300 ease-in-out lg:relative lg:inset-auto lg:h-full lg:w-72 lg:shrink-0 lg:shadow-none lg:z-auto overflow-hidden ${
          isOpen
            ? 'translate-x-0 pointer-events-auto'
            : 'translate-x-full pointer-events-none lg:translate-x-0 lg:pointer-events-auto'
        }`}
      >
        {/* Subtle ambient corner glow */}
        <div className="pointer-events-none absolute -top-24 -right-16 w-56 h-56 rounded-full bg-sky-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 w-56 h-56 rounded-full bg-amber-400/10 blur-3xl" />

        {/* Mobile close header row (top logo removed per user request) */}
        <div className="relative z-10 px-4 pt-3 pb-1 flex items-center justify-end lg:hidden">
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-sky-200/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="إغلاق القائمة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Active Employee Card */}
        <div className="relative z-10 mx-3.5 mt-2 lg:mt-4 mb-3 p-3.5 rounded-2xl bg-white/8 backdrop-blur-md border border-white/12 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0070CE] to-[#00A2F8] text-white font-black text-sm flex items-center justify-center shadow-md shadow-sky-500/25 shrink-0">
                {currentUser.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="text-white font-black text-xs truncate">{currentUser.name}</p>
                <p className="text-[11px] text-sky-200/80 font-medium truncate">
                  قسم {currentUser.department}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Items List */}
        <nav className="flex-1 overflow-y-auto px-3 py-1.5 space-y-1 scrollbar-thin scrollbar-thumb-slate-700">
          {navItems
            .filter(item => canViewSection(item.id))
            .map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const isEditable = canEditSection(item.id);

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    onClose();
                  }}
                  className={`relative z-10 w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all group cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-l from-[#0070CE] via-[#0284C7] to-[#0EA5E9] text-white shadow-lg shadow-sky-500/30 font-extrabold'
                      : 'text-sky-100/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 transition-colors ${
                        isActive
                          ? 'text-white'
                          : item.isLive
                          ? 'text-emerald-300'
                          : 'text-sky-300/75 group-hover:text-sky-200'
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!isEditable && (
                      <span
                        title="مشاهدة فقط - قسم آخر"
                        className="px-1.5 py-0.5 rounded-md text-[9px] font-semibold bg-slate-800 text-amber-300 border border-amber-500/20 flex items-center gap-1"
                      >
                        <Eye className="w-2.5 h-2.5" />
                        <span className="hidden sm:inline">مشاهدة</span>
                      </span>
                    )}

                    {item.badge !== undefined && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.badgeColor || 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
        </nav>

        {/* Quran Radio & Teaching Files Quick Links */}
        <div className="relative z-10 px-3 py-2 space-y-2">
          <button
            type="button"
            onClick={() => {
              openQuranRadioModal();
              onClose();
            }}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-gradient-to-l from-emerald-600/30 via-teal-600/20 to-slate-900/60 hover:from-emerald-600/45 hover:to-teal-600/35 text-emerald-100 border border-emerald-400/35 text-xs font-extrabold transition-all cursor-pointer active:scale-95 shadow-xs"
            title="إذاعة القرآن الكريم مباشر"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-xl bg-emerald-500/25 border border-emerald-400/40 flex items-center justify-center shrink-0">
                <Radio className="w-4 h-4 text-emerald-300" />
              </span>
              <span className="truncate">إذاعة القرآن الكريم</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          </button>
          <TeachingFilesButton variant="sidebar" user={currentUser} />
        </div>

        {/* Footer Summary / Quick Info, Refresh & Logout */}
        <div className="relative z-10 p-3 border-t border-white/10 bg-black/25 text-[11px] text-sky-200/80 space-y-2">
          <button
            onClick={() => refreshPlatform()}
            disabled={isRefreshingPlatform}
            className="flex items-center gap-2 text-xs text-amber-300 hover:text-amber-200 font-bold px-3 py-2 rounded-xl hover:bg-amber-400/15 transition-all cursor-pointer w-full justify-center border border-amber-400/30 select-none active:scale-95"
            title="تحديث المنصة ومزامنة كافة البيانات السحابية فوراً"
          >
            <RefreshCw className={`w-4 h-4 text-amber-300 ${isRefreshingPlatform ? 'animate-spin' : ''}`} />
            <span>{isRefreshingPlatform ? 'جاري تحديث المنصة...' : 'تحديث المنصة'}</span>
          </button>

          <button
            onClick={() => setIsLogoutModalOpen(true)}
            className="flex items-center gap-2 text-xs text-rose-300 hover:text-rose-200 font-bold px-3 py-2 rounded-xl hover:bg-rose-500/20 transition-colors cursor-pointer w-full justify-center border border-rose-400/25"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Logout Confirmation Dialog */}
      <ConfirmModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        title="تأكيد تسجيل الخروج"
        message="هل أنت متأكد من رغبتك في تسجيل الخروج من منظومة The Way Center؟ يمكنك تسجيل الدخول مجدداً في أي وقت."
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
