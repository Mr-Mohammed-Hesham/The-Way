import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  ShieldCheck,
  Briefcase,
  DollarSign,
  Sliders,
  CheckSquare,
  Square,
  CheckCircle2,
  User as UserIcon,
  Phone
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { User, UserRole, AppSection } from '../../../types';
import { normalizeEmail, extractUsernameFromEmail } from '../../../services/firebaseAuth';
import { PRIMARY_ADMIN_EMAIL } from '../../../data/initialData';
import { ConfirmModal } from '../../common/ConfirmModal';

interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  userToEdit?: User | null;
}

const ALL_SYSTEM_SECTIONS: { id: AppSection; label: string; description: string; category: string }[] = [
  { id: 'dashboard', label: 'لوحة التحكم والمؤشرات', description: 'عرض الإحصائيات العامة ومؤشرات الأداء اليومية', category: 'الرئيسية' },
  { id: 'live', label: 'شاشة السنتر المباشرة', description: 'متابعة القاعات والحصص الجارية الآن والإشغال', category: 'العمليات' },
  { id: 'students', label: 'شؤون الطلاب', description: 'تسجيل وتعديل وأرشفة بيانات الطلاب وأولياء الأمور', category: 'الطلاب' },
  { id: 'contracts', label: 'العقود وباقات الحصص', description: 'إنشاء وتجديد العقود واشتراكات الطلاب', category: 'الطلاب' },
  { id: 'sessions', label: 'الحصص والجداول', description: 'جدولة الحصص الدراسية والمواعيد الأسبوعية', category: 'الأكاديميا' },
  { id: 'attendance', label: 'تسجيل الحضور والـ QR', description: 'تحضير الطلاب ومسح بطاقات الباركود الذكية', category: 'الأكاديميا' },
  { id: 'teachers', label: 'طاقم المدرسين', description: 'إدارة ملفات المدرسين وبيانات التواصل', category: 'الأكاديميا' },
  { id: 'assignments', label: 'تعيينات المدرسين والطلاب', description: 'ربط المدرسين بالطلاب والمواد الدراسية', category: 'الأكاديميا' },
  { id: 'rooms', label: 'القاعات والمعامل', description: 'إدارة وتعديل أسماء القاعات وسعتها التجهيزية', category: 'المركز' },
  { id: 'subjects', label: 'المواد الدراسية', description: 'إضافة وتعديل المواد والمناهج التعليمية', category: 'المركز' },
  { id: 'payments', label: 'سندات القبض والتحصيل', description: 'إصدار وتوثيق المدفوعات النقدية والبنكية', category: 'المالية' },
  { id: 'teacher_payments', label: 'مستحقات ورواتب المدرسين', description: 'حساب أجر الحصص وإصدار مستحقات المدرسين', category: 'المالية' },
  { id: 'expenses', label: 'المصروفات وصافي الربح', description: 'تسجيل مصروفات المركز ومتابعة صافي الربح الشهري', category: 'المالية' },
  { id: 'staff_payroll', label: 'حضور ورواتب الموظفين', description: 'توثيق ساعات عمل الموظفين والخصومات والمكافآت والرواتب', category: 'المالية' },
  { id: 'reports', label: 'التقارير والإحصائيات', description: 'التقارير المالية والأكاديمية المفصلة', category: 'المالية' },
  { id: 'notifications', label: 'التنبيهات والإشعارات', description: 'إشعارات العقود المنتهية والغياب', category: 'النظام' },
  { id: 'audit', label: 'سجل التعديلات والعمليات', description: 'تتبع كافة التغييرات التي يجريها الموظفون', category: 'الإدارة' },
  { id: 'users', label: 'الموظفين وصلاحيات المستخدمين', description: 'إضافة إيميلات مصرح لها وتخصيص صلاحياتها', category: 'الإدارة' },
  { id: 'settings', label: 'إعدادات المركز والسياسات', description: 'تعديل بيانات المركز والسياسات العامة', category: 'الإدارة' }
];

type DepartmentKey = 'إدارة' | 'ريسبشن' | 'سيلز' | 'مدرسين' | 'حسابات';

export const DEFAULT_DEPT_PERMISSIONS: Record<DepartmentKey, AppSection[]> = {
  إدارة: [
    'dashboard', 'live', 'students', 'teachers', 'sessions', 'attendance', 'assignments',
    'contracts', 'payments', 'teacher_payments', 'expenses', 'staff_payroll', 'rooms', 'subjects', 'reports',
    'notifications', 'audit', 'users', 'settings'
  ],
  ريسبشن: [
    'dashboard', 'live', 'students', 'teachers', 'sessions', 'attendance', 'rooms'
  ],
  سيلز: [
    'dashboard', 'students', 'contracts', 'subjects'
  ],
  مدرسين: [
    'dashboard', 'live', 'attendance', 'assignments', 'sessions'
  ],
  حسابات: [
    'dashboard', 'contracts', 'payments', 'teacher_payments', 'expenses', 'staff_payroll', 'reports'
  ]
};

const DEPARTMENT_META: Record<
  DepartmentKey,
  { role: UserRole; title: string; desc: string }
> = {
  إدارة: {
    role: UserRole.ADMIN,
    title: 'إدارة (Admin)',
    desc: 'صلاحيات كاملة للاطلاع والتعديل والإضافة والحذف وإدارة الحسابات المصرح لها'
  },
  ريسبشن: {
    role: UserRole.RECEPTION,
    title: 'ريسبشن واستقبال',
    desc: 'تسجيل الطلاب، الحصص والجداول، مسح باركود الحضور، وتنظيم القاعات'
  },
  سيلز: {
    role: UserRole.SALES,
    title: 'سيلز ومبيعات',
    desc: 'إدارة باقات الحصص والعقود والاشتراكات وتسجيل الطلاب الجدد'
  },
  مدرسين: {
    role: UserRole.TEACHER,
    title: 'مدرس',
    desc: 'جدول الحصص، تسجيل الحضور، وتعيينات الطلاب'
  },
  حسابات: {
    role: UserRole.ACCOUNTANT,
    title: 'محاسب',
    desc: 'سندات القبض، مستحقات المدرسين، العقود والتقارير المالية'
  }
};

export const UserFormModal: React.FC<UserFormModalProps> = ({
  isOpen,
  onClose,
  userToEdit
}) => {
  const { addUser, updateUser, teachers } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [salary, setSalary] = useState<string>('');
  const [salaryType, setSalaryType] = useState<'monthly' | 'hourly' | 'per_session' | 'commission'>('monthly');
  const [joinedDate, setJoinedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [department, setDepartment] = useState<DepartmentKey>('ريسبشن');
  const [permissionMode, setPermissionMode] = useState<'default' | 'manual'>('default');
  const [customPermissions, setCustomPermissions] = useState<AppSection[]>(DEFAULT_DEPT_PERMISSIONS['ريسبشن']);
  const [teacherId, setTeacherId] = useState<string>('');
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isEditConfirmOpen, setIsEditConfirmOpen] = useState(false);

  const isPrimaryAdminEdit =
    !!userToEdit && normalizeEmail(userToEdit.email) === PRIMARY_ADMIN_EMAIL;

  useEffect(() => {
    if (userToEdit) {
      const isPrimaryTarget = normalizeEmail(userToEdit.email) === PRIMARY_ADMIN_EMAIL;
      const safeDept: DepartmentKey = isPrimaryTarget
        ? 'إدارة'
        : userToEdit.department in DEFAULT_DEPT_PERMISSIONS
          ? (userToEdit.department as DepartmentKey)
          : userToEdit.role === UserRole.ADMIN
            ? 'إدارة'
            : 'ريسبشن';

      setName(userToEdit.name || '');
      setEmail(userToEdit.email || '');
      setPhone(userToEdit.phone || '');
      setNationalId(userToEdit.nationalId || '');
      setSalary(userToEdit.salary ? String(userToEdit.salary) : '');
      setSalaryType((userToEdit.salaryType as any) || 'monthly');
      setJoinedDate(userToEdit.joinedDate || new Date().toISOString().split('T')[0]);
      setNotes(userToEdit.notes || '');
      setDepartment(safeDept);
      setTeacherId(userToEdit.teacherId || '');
      setIsActive(userToEdit.isActive !== false);

      if (Array.isArray(userToEdit.customPermissions) && userToEdit.customPermissions.length > 0) {
        setPermissionMode('manual');
        setCustomPermissions(userToEdit.customPermissions);
      } else {
        setPermissionMode('default');
        setCustomPermissions(DEFAULT_DEPT_PERMISSIONS[safeDept]);
      }
    } else {
      setName('');
      setEmail('');
      setPhone('');
      setNationalId('');
      setSalary('');
      setSalaryType('monthly');
      setJoinedDate(new Date().toISOString().split('T')[0]);
      setNotes('');
      setDepartment('ريسبشن');
      setPermissionMode('default');
      setCustomPermissions(DEFAULT_DEPT_PERMISSIONS['ريسبشن']);
      setTeacherId('');
      setIsActive(true);
    }
    setErrors({});
  }, [userToEdit, isOpen]);

  if (!isOpen) return null;

  const handleDepartmentChange = (dept: DepartmentKey) => {
    setDepartment(dept);
    if (permissionMode === 'default') {
      setCustomPermissions(DEFAULT_DEPT_PERMISSIONS[dept]);
    }
  };

  const handlePermissionModeChange = (mode: 'default' | 'manual') => {
    setPermissionMode(mode);
    if (mode === 'manual' && customPermissions.length === 0) {
      setCustomPermissions(DEFAULT_DEPT_PERMISSIONS[department]);
    }
    if (mode === 'default') {
      setCustomPermissions(DEFAULT_DEPT_PERMISSIONS[department]);
    }
  };

  const togglePermission = (sectionId: AppSection) => {
    setCustomPermissions(prev =>
      prev.includes(sectionId)
        ? prev.filter(p => p !== sectionId)
        : [...prev, sectionId]
    );
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    const cleanEmail = normalizeEmail(email);

    if (!name.trim()) {
      errs.name = 'يرجى إدخال اسم الموظف';
    }

    if (!cleanEmail) {
      errs.email = 'يرجى إدخال بريد Gmail / Google المصرح له';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errs.email = 'صيغة البريد الإلكتروني غير صحيحة';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (userToEdit) {
      setIsEditConfirmOpen(true);
      return;
    }

    await executeSaveUser();
  };

  const executeSaveUser = async () => {
    const cleanEmail = normalizeEmail(email);
    const effectiveDept: DepartmentKey = isPrimaryAdminEdit ? 'إدارة' : department;
    const selectedMeta = DEPARTMENT_META[effectiveDept];
    const numericSalary = salary ? parseFloat(salary) : 0;
    const finalCustomPermissions =
      permissionMode === 'manual' && effectiveDept !== 'إدارة'
        ? customPermissions
        : undefined;

    setIsSubmitting(true);
    try {
      if (userToEdit) {
        await updateUser(userToEdit.id, {
          name: name.trim(),
          phone: phone.trim(),
          nationalId: nationalId.trim(),
          salary: numericSalary,
          salaryType,
          joinedDate,
          notes: notes.trim(),
          department: effectiveDept,
          role: isPrimaryAdminEdit ? UserRole.ADMIN : selectedMeta.role,
          departmentDescription: selectedMeta.desc,
          teacherId: effectiveDept === 'مدرسين' ? teacherId || undefined : undefined,
          isActive: isPrimaryAdminEdit ? true : isActive,
          customPermissions: finalCustomPermissions
        });
      } else {
        await addUser({
          name: name.trim(),
          username: extractUsernameFromEmail(cleanEmail),
          email: cleanEmail,
          phone: phone.trim(),
          nationalId: nationalId.trim(),
          salary: numericSalary,
          salaryType,
          joinedDate,
          notes: notes.trim(),
          department: effectiveDept,
          role: selectedMeta.role,
          departmentDescription: selectedMeta.desc,
          teacherId: effectiveDept === 'مدرسين' ? teacherId || undefined : undefined,
          isActive,
          customPermissions: finalCustomPermissions
        });
      }

      onClose();
    } catch {
      // Error feedback is already displayed via toast
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#FBF9F4] dark:bg-slate-900 w-full max-w-3xl rounded-3xl shadow-2xl border border-amber-500/20 overflow-hidden text-right animate-in fade-in zoom-in-95 duration-200 my-8">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-[#1E2538] to-slate-900 text-white flex items-center justify-between border-b border-amber-500/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-amber-100">
                {userToEdit ? 'تعديل صلاحيات وبيانات الحساب المصرح له' : 'تصريح حساب Gmail جديد'}
              </h3>
              <p className="text-xs text-slate-300">
                تحديد البريد المسموح له بالدخول والدور الوظيفي والصلاحيات الافتراضية أو اليدوية
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          {/* Email & Name */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/90 border border-amber-500/20 space-y-4">
            <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>حساب Google / Gmail المصرح له بالدخول</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  البريد الإلكتروني (Gmail): <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  dir="ltr"
                  disabled={!!userToEdit}
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono text-left text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                />
                {errors.email && (
                  <p className="text-[11px] text-rose-500 font-semibold">{errors.email}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                  <span>اسم الموظف الكامل:</span>
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="الاسم الكامل"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
                />
                {errors.name && (
                  <p className="text-[11px] text-rose-500 font-semibold">{errors.name}</p>
                )}
              </div>
            </div>
          </div>

          {/* Role / Department Selection */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>الدور الوظيفي / القسم:</span>
              <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(['إدارة', 'ريسبشن', 'سيلز', 'مدرسين', 'حسابات'] as const).map(dept => {
                const isSelected = department === dept;
                const isDisabled = isPrimaryAdminEdit && dept !== 'إدارة';
                return (
                  <button
                    key={dept}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleDepartmentChange(dept)}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 ring-2 ring-amber-500/40 font-black text-amber-900 dark:text-amber-300 shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold'
                    }`}
                  >
                    <div className="text-xs font-bold">{dept === 'إدارة' ? 'أدمن' : dept}</div>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {DEPARTMENT_META[department].desc}
            </p>
          </div>

          {/* Permission Mode Selector (Default vs Manual) */}
          {department !== 'إدارة' ? (
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/90 border border-amber-500/20 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h4 className="text-xs font-black text-slate-900 dark:text-white">
                    طريقة تحديد الصلاحيات:
                  </h4>
                </div>

                <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => handlePermissionModeChange('default')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      permissionMode === 'default'
                        ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    الصلاحيات الافتراضية للقسم
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePermissionModeChange('manual')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      permissionMode === 'manual'
                        ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    تحديد يدوي للصلاحيات
                  </button>
                </div>
              </div>

              {permissionMode === 'default' ? (
                <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>سيتم تطبيق الصلاحيات الافتراضية لقسم ({department}) تلقائياً:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {DEFAULT_DEPT_PERMISSIONS[department].map(secId => {
                      const sec = ALL_SYSTEM_SECTIONS.find(s => s.id === secId);
                      return (
                        <span
                          key={secId}
                          className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold text-emerald-900 dark:text-emerald-200"
                        >
                          {sec?.label || secId}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="px-2.5 py-0.5 rounded-full font-black bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300/40">
                      {customPermissions.length} من {ALL_SYSTEM_SECTIONS.length} صلاحية مفعلة
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCustomPermissions(ALL_SYSTEM_SECTIONS.map(s => s.id))}
                        className="px-2.5 py-1 font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-lg transition-colors cursor-pointer"
                      >
                        منح الكل
                      </button>
                      <span className="text-slate-300 dark:text-slate-600">|</span>
                      <button
                        type="button"
                        onClick={() => setCustomPermissions(['dashboard'])}
                        className="px-2.5 py-1 font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors cursor-pointer"
                      >
                        إلغاء الكل
                      </button>
                      <span className="text-slate-300 dark:text-slate-600">|</span>
                      <button
                        type="button"
                        onClick={() => setCustomPermissions(DEFAULT_DEPT_PERMISSIONS[department])}
                        className="px-2.5 py-1 font-bold text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 rounded-lg transition-colors cursor-pointer"
                      >
                        استعادة الافتراضي
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {ALL_SYSTEM_SECTIONS.map(sec => {
                      const isGranted = customPermissions.includes(sec.id);
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => togglePermission(sec.id)}
                          className={`p-2.5 rounded-xl border text-right transition-all flex items-start gap-2.5 cursor-pointer ${
                            isGranted
                              ? 'border-emerald-500/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-slate-900 dark:text-white'
                              : 'border-slate-200 dark:border-slate-700/80 bg-slate-50/40 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 hover:border-slate-300'
                          }`}
                        >
                          <div className="mt-0.5">
                            {isGranted ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 dark:text-slate-600 shrink-0" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className={`text-xs font-bold truncate ${isGranted ? 'text-slate-900 dark:text-slate-100' : 'text-slate-500'}`}>
                                {sec.label}
                              </span>
                              <span className="text-[9px] px-1.5 py-0.2 rounded font-medium bg-slate-200/60 dark:bg-slate-700 text-slate-600 dark:text-slate-400 shrink-0">
                                {sec.category}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {sec.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>حساب الأدمن يمتلك كافة الصلاحيات لإدارة المنصة وتحديد الحسابات المصرح لها بالدخول.</span>
            </div>
          )}

          {/* Optional Personal Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>رقم الهاتف / الواتساب (اختياري):</span>
              </label>
              <input
                type="tel"
                dir="ltr"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+971 50 000 0000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono text-left text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                رقم الهوية (اختياري):
              </label>
              <input
                type="text"
                dir="ltr"
                value={nationalId}
                onChange={e => setNationalId(e.target.value)}
                placeholder=""
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono text-left text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
              />
            </div>
          </div>

          {/* Salary & Compensation */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/90 border border-emerald-500/20 space-y-4">
            <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>الراتب وتاريخ التعيين (اختياري)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">نظام الراتب:</label>
                <select
                  value={salaryType}
                  onChange={e => setSalaryType(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white outline-none"
                >
                  <option value="monthly">راتب شهري ثابت</option>
                  <option value="per_session">أجر لكل حصة</option>
                  <option value="hourly">أجر بالساعة</option>
                  <option value="commission">نسبة مئوية / عمولة</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">قيمة الراتب / الأجر:</label>
                <input
                  type="number"
                  value={salary}
                  onChange={e => setSalary(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">تاريخ التعيين:</label>
                <input
                  type="date"
                  value={joinedDate}
                  onChange={e => setJoinedDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white outline-none"
                />
              </div>
            </div>
          </div>

          {department === 'مدرسين' && teachers.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                ربط الحساب بملف مدرس:
              </label>
              <select
                value={teacherId}
                onChange={e => setTeacherId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500/20 outline-none"
              >
                <option value="">-- بدون ربط --</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name} {t.phone ? `(${t.phone})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">ملاحظات إضافية:</label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="ملاحظات اختيارية..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white outline-none"
            />
          </div>

          {!isPrimaryAdminEdit && (
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700">
              <input
                type="checkbox"
                id="user-active-status"
                checked={isActive}
                onChange={e => setIsActive(e.target.checked)}
                className="w-4 h-4 text-amber-600 rounded-md focus:ring-amber-500 cursor-pointer"
              />
              <label htmlFor="user-active-status" className="text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer">
                مسموح لهذا البريد بتسجيل الدخول حالياً
              </label>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-white text-xs font-black shadow-lg shadow-amber-600/30 transition-all cursor-pointer disabled:opacity-60"
            >
              {isSubmitting
                ? 'جاري الحفظ...'
                : userToEdit
                  ? 'حفظ التعديلات والصلاحيات'
                  : 'إضافة وتصريح البريد'}
            </button>
          </div>
        </form>
      </div>

      <ConfirmModal
        isOpen={isEditConfirmOpen}
        onClose={() => setIsEditConfirmOpen(false)}
        title="تأكيد تعديل بيانات وصلاحيات الموظف"
        message={`هل أنت متأكد من حفظ التعديلات والصلاحيات الجديدة للحساب «${name.trim() || userToEdit?.name || ''}»؟`}
        confirmLabel="نعم، حفظ التعديلات"
        cancelLabel="مراجعة"
        type="warning"
        onConfirm={() => {
          setIsEditConfirmOpen(false);
          executeSaveUser();
        }}
      />
    </div>
  );
};
