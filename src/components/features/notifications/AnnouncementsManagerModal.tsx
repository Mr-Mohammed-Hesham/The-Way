import React, { useState, useMemo } from 'react';
import {
  X,
  Megaphone,
  Plus,
  Trash2,
  Edit3,
  Power,
  Users,
  Building2,
  Globe,
  Check,
  Search,
  AlertTriangle,
  Info,
  CheckCircle2,
  Flame
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import {
  Announcement,
  AnnouncementPriority,
  AnnouncementTargetType
} from '../../../types';
import { ConfirmModal } from '../../common/ConfirmModal';

interface AnnouncementsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEPARTMENTS: { key: string; label: string }[] = [
  { key: 'إدارة', label: 'الإدارة' },
  { key: 'مدرسين', label: 'المدرسين' },
  { key: 'حسابات', label: 'الحسابات' },
  { key: 'سيلز', label: 'المبيعات' },
  { key: 'ريسبشن', label: 'الاستقبال' }
];

const PRIORITY_OPTIONS: {
  value: AnnouncementPriority;
  label: string;
  previewClass: string;
  icon: React.ElementType;
}[] = [
  {
    value: 'info',
    label: 'إعلان عام',
    previewClass: 'from-[#004D99] via-[#0070CE] to-[#0284C7]',
    icon: Info
  },
  {
    value: 'warning',
    label: 'تنبيه مهم',
    previewClass: 'from-amber-600 via-amber-500 to-orange-500',
    icon: AlertTriangle
  },
  {
    value: 'urgent',
    label: 'عاجل جداً',
    previewClass: 'from-rose-700 via-rose-600 to-pink-600',
    icon: Flame
  },
  {
    value: 'success',
    label: 'خبر سار',
    previewClass: 'from-emerald-700 via-emerald-600 to-teal-600',
    icon: CheckCircle2
  }
];

export const AnnouncementsManagerModal: React.FC<AnnouncementsManagerModalProps> = ({
  isOpen,
  onClose
}) => {
  const {
    announcements,
    users,
    addAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    toggleAnnouncementActive,
    addToast
  } = useApp();

  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<AnnouncementPriority>('info');
  const [targetType, setTargetType] = useState<AnnouncementTargetType>('all');
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [userSearch, setUserSearch] = useState('');

  // Confirmation warning modal states
  const [announcementToDelete, setAnnouncementToDelete] =
    useState<Announcement | null>(null);
  const [announcementToToggle, setAnnouncementToToggle] =
    useState<Announcement | null>(null);
  const [pendingEditPayload, setPendingEditPayload] = useState<{
    id: string;
    payload: Omit<Announcement, 'id' | 'createdAt' | 'createdByName' | 'createdByRole'>;
  } | null>(null);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter(u => {
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.department || '').toLowerCase().includes(q)
      );
    });
  }, [users, userSearch]);

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setMessage('');
    setPriority('info');
    setTargetType('all');
    setSelectedDepartments([]);
    setSelectedEmails([]);
    setIsActive(true);
    setUserSearch('');
  };

  const openCreateForm = () => {
    resetForm();
    setViewMode('form');
  };

  const openEditForm = (ann: Announcement) => {
    setEditingId(ann.id);
    setTitle(ann.title || '');
    setMessage(ann.message || '');
    setPriority(ann.priority || 'info');
    setTargetType(ann.targetType || 'all');
    setSelectedDepartments(ann.targetDepartments || []);
    setSelectedEmails((ann.targetUserEmails || []).map(e => e.toLowerCase()));
    setIsActive(ann.isActive !== false);
    setUserSearch('');
    setViewMode('form');
  };

  const toggleDepartment = (deptKey: string) => {
    setSelectedDepartments(prev =>
      prev.includes(deptKey) ? prev.filter(d => d !== deptKey) : [...prev, deptKey]
    );
  };

  const toggleEmail = (email: string) => {
    const normalized = email.trim().toLowerCase();
    setSelectedEmails(prev =>
      prev.includes(normalized)
        ? prev.filter(e => e !== normalized)
        : [...prev, normalized]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      addToast('warning', 'يرجى كتابة نص الرسالة أولاً', 'حقل مطلوب');
      return;
    }

    if (targetType === 'departments' && selectedDepartments.length === 0) {
      addToast('warning', 'يرجى اختيار قسم واحد على الأقل', 'تحديد الجمهور');
      return;
    }

    if (targetType === 'users' && selectedEmails.length === 0) {
      addToast('warning', 'يرجى اختيار موظف واحد على الأقل', 'تحديد الجمهور');
      return;
    }

    const payload = {
      title: title.trim() || 'إعلان هام',
      message: message.trim(),
      priority,
      targetType,
      targetDepartments: targetType === 'departments' ? selectedDepartments : [],
      targetUserEmails: targetType === 'users' ? selectedEmails : [],
      isActive
    };

    if (editingId) {
      setPendingEditPayload({ id: editingId, payload });
      return;
    }

    setIsSaving(true);
    try {
      await addAnnouncement(payload);
      resetForm();
      setViewMode('list');
    } catch {
      // toast already handled in AppContext
    } finally {
      setIsSaving(false);
    }
  };

  const executePendingEdit = async () => {
    if (!pendingEditPayload) return;
    setIsSaving(true);
    try {
      await updateAnnouncement(pendingEditPayload.id, pendingEditPayload.payload);
      resetForm();
      setViewMode('list');
    } catch {
      // toast already handled in AppContext
    } finally {
      setIsSaving(false);
      setPendingEditPayload(null);
    }
  };

  const describeTarget = (ann: Announcement): string => {
    if (ann.targetType === 'all') return 'جميع المستخدمين';
    if (ann.targetType === 'departments') {
      const labels = (ann.targetDepartments || []).map(
        k => DEPARTMENTS.find(d => d.key === k)?.label || k
      );
      return labels.length > 0 ? `أقسام: ${labels.join('، ')}` : 'أقسام محددة';
    }
    const count = (ann.targetUserEmails || []).length;
    return `موظفون محددون (${count})`;
  };

  const currentPriorityMeta =
    PRIORITY_OPTIONS.find(p => p.value === priority) || PRIORITY_OPTIONS[0];
  const PreviewIcon = currentPriorityMeta.icon;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0D1A33] w-full max-w-2xl max-h-[90vh] rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-700/80 overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-gradient-to-l from-[#004D99] via-[#0070CE] to-[#0284C7] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-sm sm:text-base truncate">
                إدارة شريط الرسائل والإشعارات الهامة
              </h3>
              <p className="text-[11px] text-sky-100/90 truncate">
                اكتب رسائلك وحدد ظهورها لجميع الموظفين أو قسم كامل أو أشخاص معينين
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-nav Tabs */}
        <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-900 text-[#004D99] dark:text-sky-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              الرسائل الحالية ({announcements.length})
            </button>
            <button
              type="button"
              onClick={openCreateForm}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'form'
                  ? 'bg-white dark:bg-slate-900 text-[#004D99] dark:text-sky-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingId ? 'تعديل رسالة' : 'رسالة جديدة'}</span>
            </button>
          </div>

          {viewMode === 'list' && (
            <button
              type="button"
              onClick={openCreateForm}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-l from-[#004D99] to-[#0070CE] hover:opacity-95 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة رسالة</span>
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {viewMode === 'list' ? (
            announcements.length === 0 ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-sky-50 dark:bg-sky-950/50 text-[#0070CE] dark:text-sky-400 flex items-center justify-center mx-auto">
                  <Megaphone className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-black text-sm text-slate-900 dark:text-white">
                    لا توجد رسائل منشورة حالياً
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                    أنشئ رسالتك الأولى لتظهر مباشرة في الشريط العلوي لجميع المستخدمين أو للأقسام والموظفين الذين تحددهم.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0070CE] hover:bg-[#004D99] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>كتابة أول رسالة الآن</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {announcements.map(ann => {
                  const meta =
                    PRIORITY_OPTIONS.find(p => p.value === ann.priority) ||
                    PRIORITY_OPTIONS[0];
                  const Icon = meta.icon;
                  return (
                    <div
                      key={ann.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        ann.isActive
                          ? 'bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-700/80 shadow-2xs'
                          : 'bg-slate-50/70 dark:bg-slate-900/30 border-slate-200/60 dark:border-slate-800 opacity-75'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl bg-gradient-to-br ${meta.previewClass} text-white flex items-center justify-center shrink-0 shadow-xs`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                                {ann.title}
                              </h4>
                              <span
                                className={`text-[11px] font-bold ${
                                  ann.isActive
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-slate-400'
                                }`}
                              >
                                {ann.isActive ? '· مفعّلة' : '· متوقفة'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                              {ann.message}
                            </p>
                            <p className="text-[11px] text-slate-400 dark:text-slate-500">
                              {describeTarget(ann)} ·{' '}
                              {new Date(ann.createdAt).toLocaleDateString('ar-EG')}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 self-end sm:self-start shrink-0">
                          <button
                            type="button"
                            onClick={() => setAnnouncementToToggle(ann)}
                            className={`p-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                              ann.isActive
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:text-emerald-600'
                            }`}
                            title={ann.isActive ? 'إيقاف الظهور' : 'تفعيل الظهور'}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(ann)}
                            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 hover:text-[#0070CE] transition-colors cursor-pointer"
                            title="تعديل"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setAnnouncementToDelete(ann)}
                            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 transition-colors cursor-pointer"
                            title="حذف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Live Strip Preview */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  معاينة مباشرة للشريط العلوي
                </span>
                <div
                  className={`w-full rounded-2xl px-4 py-2.5 bg-gradient-to-l ${currentPriorityMeta.previewClass} text-white flex items-center gap-2.5 shadow-sm`}
                >
                  <PreviewIcon className="w-4 h-4 shrink-0" />
                  <p className="text-xs truncate">
                    <span className="font-black">{title.trim() || 'إعلان هام'}: </span>
                    <span className="text-white/95">
                      {message.trim() || 'سيظهر نص رسالتك هنا بشكل بارز وواضح...'}
                    </span>
                  </p>
                </div>
              </div>

              {/* Priority Selector */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                  نوع الرسالة ولونها
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PRIORITY_OPTIONS.map(opt => {
                    const Icon = opt.icon;
                    const active = priority === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPriority(opt.value)}
                        className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          active
                            ? `bg-gradient-to-l ${opt.previewClass} text-white border-transparent shadow-sm`
                            : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title & Message */}
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                    عنوان مختصر
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    maxLength={200}
                    placeholder="مثال: تنبيه بخصوص مواعيد الحصص اليوم"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0070CE]/30"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                    نص الرسالة <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    rows={3}
                    maxLength={1500}
                    placeholder="اكتب الرسالة الهامة التي تريد إيصالها..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0070CE]/30 resize-none"
                  />
                </div>
              </div>

              {/* Target Audience Picker */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                  من يظهر له هذا الإشعار؟
                </label>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'all' as AnnouncementTargetType, label: 'الجميع', icon: Globe },
                    { id: 'departments' as AnnouncementTargetType, label: 'أقسام محددة', icon: Building2 },
                    { id: 'users' as AnnouncementTargetType, label: 'موظفون معينون', icon: Users }
                  ].map(item => {
                    const Icon = item.icon;
                    const active = targetType === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTargetType(item.id)}
                        className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          active
                            ? 'bg-sky-50 dark:bg-sky-950/60 border-[#0070CE] text-[#004D99] dark:text-sky-300 shadow-2xs'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {targetType === 'departments' && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 flex flex-wrap gap-2">
                    {DEPARTMENTS.map(dept => {
                      const checked = selectedDepartments.includes(dept.key);
                      return (
                        <button
                          key={dept.key}
                          type="button"
                          onClick={() => toggleDepartment(dept.key)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            checked
                              ? 'bg-[#0070CE] text-white border-[#0070CE]'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#0070CE]'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                          <span>قسم {dept.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {targetType === 'users' && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="relative">
                      <input
                        type="text"
                        value={userSearch}
                        onChange={e => setUserSearch(e.target.value)}
                        placeholder="ابحث بالاسم أو البريد أو القسم..."
                        className="w-full pr-3.5 pl-9 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0070CE]/30"
                      />
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>المحددون: {selectedEmails.length}</span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedEmails(users.map(u => (u.email || '').toLowerCase()).filter(Boolean))
                          }
                          className="font-bold text-[#0070CE] hover:underline cursor-pointer"
                        >
                          تحديد الكل
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedEmails([])}
                          className="font-bold text-slate-500 hover:underline cursor-pointer"
                        >
                          إلغاء التحديد
                        </button>
                      </div>
                    </div>

                    <div className="max-h-44 overflow-y-auto divide-y divide-slate-200/60 dark:divide-slate-800">
                      {filteredUsers.map(u => {
                        const email = (u.email || '').toLowerCase();
                        const checked = selectedEmails.includes(email);
                        return (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => toggleEmail(email)}
                            className={`w-full py-2 px-2 flex items-center justify-between gap-2 text-right transition-colors cursor-pointer rounded-lg ${
                              checked
                                ? 'bg-sky-50 dark:bg-sky-950/50'
                                : 'hover:bg-white dark:hover:bg-slate-800'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-800 dark:text-white truncate">
                                {u.name}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {u.department} · <span dir="ltr">{u.email}</span>
                              </p>
                            </div>
                            <span
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                checked
                                  ? 'bg-[#0070CE] border-[#0070CE] text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {checked && <Check className="w-3.5 h-3.5" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Active Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-white">
                    تفعيل ظهور الرسالة فوراً
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    يمكنك إيقاف الرسالة أو إعادة تفعيلها لاحقاً في أي وقت
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isActive}
                  onClick={() => setIsActive(prev => !prev)}
                  className={`relative w-12 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                    isActive ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-all ${
                      isActive ? 'left-0.5' : 'left-6.5'
                    }`}
                  />
                </button>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setViewMode('list');
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#004D99] to-[#0070CE] hover:opacity-95 disabled:opacity-60 text-white text-xs font-black shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  {isSaving
                    ? 'جاري الحفظ...'
                    : editingId
                    ? 'حفظ التعديلات'
                    : 'نشر الرسالة الآن'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Warning: Confirm Delete Announcement */}
      <ConfirmModal
        isOpen={!!announcementToDelete}
        onClose={() => setAnnouncementToDelete(null)}
        title="تحذير: تأكيد حذف الرسالة"
        message={`هل أنت متأكد من حذف الرسالة «${announcementToDelete?.title || ''}» نهائياً من الشريط العلوي؟ لا يمكن التراجع عن هذا الإجراء.`}
        confirmLabel="نعم، حذف الرسالة"
        cancelLabel="إلغاء"
        type="danger"
        onConfirm={() => {
          if (announcementToDelete) {
            deleteAnnouncement(announcementToDelete.id);
            setAnnouncementToDelete(null);
          }
        }}
      />

      {/* Warning: Confirm Toggle Active Announcement */}
      <ConfirmModal
        isOpen={!!announcementToToggle}
        onClose={() => setAnnouncementToToggle(null)}
        title={
          announcementToToggle?.isActive
            ? 'تحذير: إيقاف ظهور الرسالة'
            : 'تأكيد تفعيل ظهور الرسالة'
        }
        message={
          announcementToToggle?.isActive
            ? `سيتم إخفاء الرسالة «${announcementToToggle?.title || ''}» من الشريط العلوي لجميع المستخدمين المستهدفين.`
            : `سيتم إعادة عرض الرسالة «${announcementToToggle?.title || ''}» في الشريط العلوي للمستخدمين المستهدفين.`
        }
        confirmLabel={announcementToToggle?.isActive ? 'نعم، إيقاف الظهور' : 'نعم، تفعيل الآن'}
        cancelLabel="إلغاء"
        type="warning"
        onConfirm={() => {
          if (announcementToToggle) {
            toggleAnnouncementActive(announcementToToggle.id, !announcementToToggle.isActive);
            setAnnouncementToToggle(null);
          }
        }}
      />

      {/* Warning: Confirm Edit Announcement */}
      <ConfirmModal
        isOpen={!!pendingEditPayload}
        onClose={() => setPendingEditPayload(null)}
        title="تأكيد حفظ تعديل الرسالة"
        message={`سيتم تحديث الرسالة «${pendingEditPayload?.payload.title || ''}» وتطبيق التعديلات فوراً لدى جميع المستهدفين. هل تريد المتابعة؟`}
        confirmLabel="نعم، حفظ التعديلات"
        cancelLabel="مراجعة التعديل"
        type="warning"
        onConfirm={executePendingEdit}
      />
    </div>
  );
};
