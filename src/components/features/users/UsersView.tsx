import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Search,
  ShieldCheck,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Phone,
  Mail,
  Lock,
  AlertTriangle
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { User, UserRole } from '../../../types';
import { UserFormModal, DEFAULT_DEPT_PERMISSIONS } from './UserFormModal';
import { formatCurrency } from '../../../utils/formatters';
import { PRIMARY_ADMIN_EMAIL } from '../../../data/initialData';
import { ConfirmModal } from '../../common/ConfirmModal';

export const UsersView: React.FC = () => {
  const {
    currentUser,
    users,
    updateUser,
    deleteUser,
    settings
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<User | null>(null);
  const [toggleConfirmUser, setToggleConfirmUser] = useState<User | null>(null);

  const isAdmin =
    currentUser.role === UserRole.SUPER_ADMIN ||
    currentUser.role === UserRole.ADMIN;

  const handleOpenAdd = () => {
    setEditingUser(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (user: User) => {
    setEditingUser(user);
    setIsModalOpen(true);
  };

  const handleToggleActive = async (user: User) => {
    if (user.email.toLowerCase() === PRIMARY_ADMIN_EMAIL) return;
    setToggleConfirmUser(user);
  };

  const handleConfirmToggleActive = async () => {
    if (!toggleConfirmUser) return;
    await updateUser(toggleConfirmUser.id, { isActive: !toggleConfirmUser.isActive });
    setToggleConfirmUser(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmUser) return;
    await deleteUser(deleteConfirmUser.id);
    setDeleteConfirmUser(null);
  };

  const departmentMeta: Record<
    'إدارة' | 'ريسبشن' | 'سيلز' | 'مدرسين' | 'حسابات',
    { title: string; desc: string; boards: string[]; bgBadge: string; textBadge: string }
  > = {
    إدارة: {
      title: 'الإدارة (Admin)',
      desc: 'صلاحية كاملة لجميع الأقسام وإدارة الحسابات المصرح لها',
      boards: ['كافة الأقسام واللوحات'],
      bgBadge: 'bg-rose-100 dark:bg-rose-950/60',
      textBadge: 'text-rose-800 dark:text-rose-300'
    },
    ريسبشن: {
      title: 'الريسبشن والاستقبال',
      desc: 'شؤون الطلاب، الحصص، الحضور والباركود، القاعات',
      boards: ['السنتر الآن', 'الطلاب', 'الحصص', 'الحضور', 'القاعات'],
      bgBadge: 'bg-emerald-100 dark:bg-emerald-950/60',
      textBadge: 'text-emerald-800 dark:text-emerald-300'
    },
    سيلز: {
      title: 'المبيعات والعقود (Sales)',
      desc: 'باقات الحصص، العقود والاشتراكات، والمواد',
      boards: ['الطلاب', 'العقود', 'المواد'],
      bgBadge: 'bg-amber-100 dark:bg-amber-950/60',
      textBadge: 'text-amber-800 dark:text-amber-300'
    },
    مدرسين: {
      title: 'طاقم التدريس',
      desc: 'جدول الحصص الخاصة وتحضير الطلاب وملفات التدريس',
      boards: ['السنتر الآن', 'الحصص', 'الحضور', 'التعيينات'],
      bgBadge: 'bg-blue-100 dark:bg-blue-950/60',
      textBadge: 'text-blue-800 dark:text-blue-300'
    },
    حسابات: {
      title: 'المحاسبة والمالية',
      desc: 'سندات القبض، مستحقات المدرسين، العقود والتقارير',
      boards: ['العقود', 'المدفوعات', 'مستحقات المدرسين', 'التقارير'],
      bgBadge: 'bg-cyan-100 dark:bg-cyan-950/60',
      textBadge: 'text-cyan-800 dark:text-cyan-300'
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) ||
        (user.phone || '').includes(q);

      const matchesDept = selectedDept === 'all' || user.department === selectedDept;
      const matchesStatus =
        selectedStatus === 'all' ||
        (selectedStatus === 'active' && user.isActive) ||
        (selectedStatus === 'inactive' && !user.isActive);

      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [users, searchQuery, selectedDept, selectedStatus]);

  const deptCounts = useMemo(() => {
    const counts: Record<string, number> = {
      إدارة: 0,
      ريسبشن: 0,
      سيلز: 0,
      مدرسين: 0,
      حسابات: 0
    };
    users.forEach(u => {
      if (counts[u.department] !== undefined) {
        counts[u.department]++;
      }
    });
    return counts;
  }, [users]);

  if (!isAdmin) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm max-w-lg mx-auto my-12">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-4 border border-rose-100 dark:border-rose-800">
          <Lock className="w-8 h-8" />
        </div>
        <h3 className="font-black text-lg text-slate-800 dark:text-white mb-2">إدارة المستخدمين مخصصة للإدارة فقط</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          فقط الأدمن يمتلك صلاحية إضافة أو تعديل أو إزالة حسابات Gmail المصرح لها بالدخول إلى المنصة.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200 text-right">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-black">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>إدارة صلاحيات الدخول • {settings.centerName}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            الحسابات المصرح لها بالدخول (Gmail)
          </h2>
          <p className="text-xs sm:text-sm text-indigo-200 max-w-2xl leading-relaxed">
            أضف حسابات Gmail المسموح لها بتسجيل الدخول فقط، واختر دور كل موظف مع تطبيق الصلاحيات الافتراضية أو تحديد الصلاحيات يدوياً.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="relative z-10 flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm shadow-lg shadow-indigo-600/40 transition-all transform active:scale-95 shrink-0 cursor-pointer"
        >
          <UserPlus className="w-5 h-5" />
          <span>إضافة بريد مصرح به</span>
        </button>

        <div className="absolute top-0 left-0 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Department Filter Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {(['إدارة', 'ريسبشن', 'سيلز', 'مدرسين', 'حسابات'] as const).map(dept => {
          const count = deptCounts[dept] || 0;
          const meta = departmentMeta[dept];
          const isSelected = selectedDept === dept;

          return (
            <button
              key={dept}
              onClick={() => setSelectedDept(selectedDept === dept ? 'all' : dept)}
              className={`p-4 rounded-3xl border text-right transition-all flex flex-col justify-between cursor-pointer ${
                isSelected
                  ? 'border-indigo-600 bg-white dark:bg-slate-800 ring-2 ring-indigo-500/30 shadow-md scale-[1.02]'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between w-full mb-3">
                <span className={`px-2.5 py-1 rounded-xl text-xs font-black ${meta.bgBadge} ${meta.textBadge}`}>
                  {dept}
                </span>
                <span className="text-xl font-black font-mono text-slate-800 dark:text-white">{count}</span>
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-800 dark:text-white mb-1">{meta.title}</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                  {meta.boards.slice(0, 3).join(' • ')}
                  {meta.boards.length > 3 ? '...' : ''}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="بحث بالاسم، بريد Gmail، أو رقم الهاتف..."
            className="w-full pl-4 pr-10 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
            >
              مسح
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs">
            <span className="font-bold text-slate-500 dark:text-slate-400">القسم:</span>
            <select
              value={selectedDept}
              onChange={e => setSelectedDept(e.target.value)}
              className="bg-transparent font-black text-slate-800 dark:text-white outline-none cursor-pointer"
            >
              <option value="all">الكل ({users.length})</option>
              <option value="إدارة">إدارة ({deptCounts['إدارة']})</option>
              <option value="ريسبشن">ريسبشن ({deptCounts['ريسبشن']})</option>
              <option value="سيلز">سيلز ({deptCounts['سيلز']})</option>
              <option value="مدرسين">مدرسين ({deptCounts['مدرسين']})</option>
              <option value="حسابات">حسابات ({deptCounts['حسابات']})</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs">
            <span className="font-bold text-slate-500 dark:text-slate-400">الحالة:</span>
            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="bg-transparent font-black text-slate-800 dark:text-white outline-none cursor-pointer"
            >
              <option value="all">الكل</option>
              <option value="active">مفعل</option>
              <option value="inactive">معطل</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredUsers.map(user => {
          const dept = (user.department in departmentMeta ? user.department : 'ريسبشن') as keyof typeof departmentMeta;
          const meta = departmentMeta[dept];
          const isSelf = user.email.toLowerCase() === currentUser.email.toLowerCase();
          const isPrimaryAdmin = user.email.toLowerCase() === PRIMARY_ADMIN_EMAIL;
          const hasManualPerms = Array.isArray(user.customPermissions) && user.customPermissions.length > 0;
          const effectivePermsCount =
            isPrimaryAdmin
              ? 'كامل الصلاحيات (الأدمن الرئيسي)'
              : user.role === UserRole.ADMIN || dept === 'إدارة'
                ? 'كامل الصلاحيات (أدمن)'
                : hasManualPerms
                  ? `صلاحيات مخصصة (${user.customPermissions!.length})`
                  : `افتراضي القسم (${DEFAULT_DEPT_PERMISSIONS[dept].length})`;

          return (
            <div
              key={user.id}
              className={`bg-white dark:bg-slate-800 rounded-3xl p-5 border transition-all shadow-xs hover:shadow-md flex flex-col justify-between ${
                isSelf
                  ? 'border-indigo-400 ring-2 ring-indigo-500/20 bg-indigo-50/20 dark:bg-indigo-950/20'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {user.avatar ? (
                      <div className="w-12 h-12 rounded-2xl overflow-hidden border border-indigo-300 dark:border-indigo-700 shadow-sm shrink-0">
                        <img
                          src={user.avatar}
                          alt={user.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center font-black text-base shadow-sm shrink-0">
                        {user.name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-black text-sm text-slate-900 dark:text-white truncate">{user.name}</h4>
                        {isSelf && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-600 text-white">
                            حسابك
                          </span>
                        )}
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold mt-1 ${
                          user.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {user.isActive ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        {user.isActive ? 'مصرح له بالدخول' : 'موقوف مؤقتاً'}
                      </span>
                    </div>
                  </div>

                  <span className={`px-2.5 py-1 rounded-xl text-xs font-black shrink-0 ${meta.bgBadge} ${meta.textBadge}`}>
                    {user.department}
                  </span>
                </div>

                {/* Authorized Google Email */}
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-bold text-[11px]">
                    <Mail className="w-3.5 h-3.5 text-indigo-500" />
                    <span>حساب Google / Gmail المصرح له:</span>
                  </div>
                  <p className="font-mono font-bold text-indigo-900 dark:text-indigo-300 text-xs truncate text-left" dir="ltr">
                    {user.email}
                  </p>
                </div>

                {/* Permissions Info */}
                <div className="flex items-center justify-between text-[11px] bg-indigo-50/60 dark:bg-indigo-950/30 p-2.5 rounded-xl border border-indigo-100 dark:border-indigo-800/60">
                  <span className="font-bold text-slate-600 dark:text-slate-300">نظام الصلاحيات:</span>
                  <span className="font-black text-indigo-800 dark:text-indigo-300">
                    {effectivePermsCount}
                  </span>
                </div>

                {/* Optional Salary & Join Date */}
                <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 dark:bg-slate-900/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700/60">
                  <div>
                    <span className="text-slate-400 block font-semibold">الراتب / الاستحقاق:</span>
                    <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono">
                      {user.salary ? formatCurrency(user.salary, settings.currency) : 'غير محدد'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">تاريخ التعيين:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      {user.joinedDate || '—'}
                    </span>
                  </div>
                </div>

                {user.phone && (
                  <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-700">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono" dir="ltr">{user.phone}</span>
                  </div>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleOpenEdit(user)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-slate-700 dark:text-slate-200 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>تعديل</span>
                  </button>

                  {!isPrimaryAdmin && !isSelf && (
                    <button
                      onClick={() => handleToggleActive(user)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                        user.isActive
                          ? 'border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300'
                          : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300'
                      }`}
                    >
                      {user.isActive ? 'تعطيل' : 'تفعيل'}
                    </button>
                  )}
                </div>

                {!isPrimaryAdmin && !isSelf && (
                  <button
                    onClick={() => setDeleteConfirmUser(user)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                    title="إزالة التصريح"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredUsers.length === 0 && (
        <div className="p-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-3">
          <Users className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
          <h4 className="font-bold text-slate-700 dark:text-white">لا توجد حسابات مطابقة لخيارات البحث</h4>
          <p className="text-xs text-slate-400">جرب تغيير كلمة البحث أو إضافة بريد Gmail جديد</p>
        </div>
      )}

      <UserFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingUser(null);
        }}
        userToEdit={editingUser}
      />

      {deleteConfirmUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 text-right animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-3 border border-rose-100 dark:border-rose-800">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-black text-base text-slate-900 dark:text-white mb-1">تأكيد إزالة صلاحية الدخول</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
              هل أنت متأكد من إزالة الحساب <strong className="text-slate-900 dark:text-white">{deleteConfirmUser.name}</strong> (<span dir="ltr" className="font-mono">{deleteConfirmUser.email}</span>)؟ لن يتمكن من تسجيل الدخول بعد ذلك.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmUser(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md shadow-rose-600/30 cursor-pointer"
              >
                تأكيد الإزالة
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal
        isOpen={!!toggleConfirmUser}
        onClose={() => setToggleConfirmUser(null)}
        title={
          toggleConfirmUser?.isActive
            ? 'تحذير: تعطيل حساب الموظف'
            : 'تأكيد إعادة تفعيل الحساب'
        }
        message={
          toggleConfirmUser?.isActive
            ? `سيتم منع «${toggleConfirmUser?.name || ''}» من الدخول إلى المنصة مؤقتاً حتى إعادة التفعيل.`
            : `سيتم السماح لـ «${toggleConfirmUser?.name || ''}» بتسجيل الدخول مجدداً وفق صلاحياته المحددة.`
        }
        confirmLabel={toggleConfirmUser?.isActive ? 'نعم، تعطيل الحساب' : 'نعم، إعادة التفعيل'}
        cancelLabel="إلغاء"
        type="warning"
        onConfirm={handleConfirmToggleActive}
      />
    </div>
  );
};
