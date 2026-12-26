import React, { useMemo, useState } from 'react';
import {
  UserCog,
  Clock,
  Banknote,
  Plus,
  CheckCircle2,
  Trash2,
  Download,
  Calendar
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import {
  StaffAttendanceRecord,
  StaffAttendanceStatus,
  StaffPayrollRecord
} from '../../../types';
import { StatCard } from '../../common/StatCard';
import { ConfirmModal } from '../../common/ConfirmModal';
import { Modal } from '../../common/Modal';
import { ViewOnlyBanner } from '../../common/ViewOnlyBanner';
import { formatCurrency } from '../../../utils/formatters';
import { downloadExcelXLSX } from '../../../utils/exportUtils';

const STATUS_LABELS: Record<StaffAttendanceStatus, { label: string; cls: string }> = {
  [StaffAttendanceStatus.PRESENT]: { label: 'حاضر', cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' },
  [StaffAttendanceStatus.LATE]: { label: 'متأخر', cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300' },
  [StaffAttendanceStatus.ABSENT]: { label: 'غائب', cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300' },
  [StaffAttendanceStatus.LEAVE]: { label: 'إجازة', cls: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300' }
};

function calcHours(checkIn?: string, checkOut?: string): number {
  if (!checkIn || !checkOut) return 0;
  const [h1, m1] = checkIn.split(':').map(Number);
  const [h2, m2] = checkOut.split(':').map(Number);
  if ([h1, m1, h2, m2].some(n => Number.isNaN(n))) return 0;
  const diff = h2 * 60 + m2 - (h1 * 60 + m1);
  return diff > 0 ? Math.round((diff / 60) * 100) / 100 : 0;
}

export const StaffPayrollView: React.FC = () => {
  const {
    users,
    staffAttendance,
    staffPayroll,
    saveStaffAttendance,
    deleteStaffAttendance,
    saveStaffPayroll,
    deleteStaffPayroll,
    settings,
    canEditSection,
    addToast
  } = useApp();

  const isEditable = canEditSection('staff_payroll');
  const todayStr = new Date().toISOString().split('T')[0];
  const currentMonth = todayStr.slice(0, 7);

  const [tab, setTab] = useState<'attendance' | 'payroll'>('attendance');
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  // Attendance modal state
  const [isAttOpen, setIsAttOpen] = useState(false);
  const [attUserId, setAttUserId] = useState('');
  const [attDate, setAttDate] = useState(todayStr);
  const [attIn, setAttIn] = useState('09:00');
  const [attOut, setAttOut] = useState('17:00');
  const [attStatus, setAttStatus] = useState<StaffAttendanceStatus>(StaffAttendanceStatus.PRESENT);
  const [attNotes, setAttNotes] = useState('');
  const [attToDelete, setAttToDelete] = useState<StaffAttendanceRecord | null>(null);

  // Payroll modal state
  const [isPayOpen, setIsPayOpen] = useState(false);
  const [payUserId, setPayUserId] = useState('');
  const [payBase, setPayBase] = useState('0');
  const [payBonus, setPayBonus] = useState('0');
  const [payDeduction, setPayDeduction] = useState('0');
  const [payStatus, setPayStatus] = useState<'pending' | 'paid'>('paid');
  const [payNotes, setPayNotes] = useState('');
  const [payToDelete, setPayToDelete] = useState<StaffPayrollRecord | null>(null);

  const nonTeacherStaff = useMemo(
    () => users.filter(u => u.department !== 'مدرسين'),
    [users]
  );

  const monthAttendance = useMemo(
    () => staffAttendance.filter(r => !selectedMonth || (r.date || '').startsWith(selectedMonth)),
    [staffAttendance, selectedMonth]
  );

  const monthPayroll = useMemo(
    () => staffPayroll.filter(p => !selectedMonth || p.month === selectedMonth),
    [staffPayroll, selectedMonth]
  );

  const totalHours = useMemo(
    () => monthAttendance.reduce((s, r) => s + (r.hoursWorked || 0), 0),
    [monthAttendance]
  );

  const totalPaidSalaries = useMemo(
    () => monthPayroll.filter(p => p.status === 'paid').reduce((s, p) => s + p.netSalary, 0),
    [monthPayroll]
  );

  const totalPendingSalaries = useMemo(
    () => monthPayroll.filter(p => p.status === 'pending').reduce((s, p) => s + p.netSalary, 0),
    [monthPayroll]
  );

  const handleOpenAtt = () => {
    setAttUserId(nonTeacherStaff[0]?.id || users[0]?.id || '');
    setAttDate(todayStr);
    setAttIn('09:00');
    setAttOut('17:00');
    setAttStatus(StaffAttendanceStatus.PRESENT);
    setAttNotes('');
    setIsAttOpen(true);
  };

  const handleSaveAtt = async (e: React.FormEvent) => {
    e.preventDefault();
    const staff = users.find(u => u.id === attUserId);
    if (!staff) {
      addToast('warning', 'يرجى اختيار الموظف', 'تنبيه');
      return;
    }

    const hoursWorked =
      attStatus === StaffAttendanceStatus.PRESENT || attStatus === StaffAttendanceStatus.LATE
        ? calcHours(attIn, attOut)
        : 0;

    await saveStaffAttendance({
      id: `satt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: staff.id,
      userName: staff.name,
      date: attDate,
      checkIn: attStatus === StaffAttendanceStatus.ABSENT || attStatus === StaffAttendanceStatus.LEAVE ? '' : attIn,
      checkOut: attStatus === StaffAttendanceStatus.ABSENT || attStatus === StaffAttendanceStatus.LEAVE ? '' : attOut,
      hoursWorked,
      status: attStatus,
      notes: attNotes.trim() || undefined
    });

    setIsAttOpen(false);
    addToast('success', `تم تسجيل حضور ${staff.name}`, 'حضور الموظفين');
  };

  const handleOpenPay = (prefillUserId?: string) => {
    const chosen = users.find(u => u.id === (prefillUserId || nonTeacherStaff[0]?.id || users[0]?.id));
    setPayUserId(chosen?.id || '');
    setPayBase(String(chosen?.salary || 0));
    setPayBonus('0');
    setPayDeduction('0');
    setPayStatus('paid');
    setPayNotes('');
    setIsPayOpen(true);
  };

  const handleSavePay = async (e: React.FormEvent) => {
    e.preventDefault();
    const staff = users.find(u => u.id === payUserId);
    if (!staff) {
      addToast('warning', 'يرجى اختيار الموظف', 'تنبيه');
      return;
    }
    const baseSalary = Math.max(0, parseFloat(payBase) || 0);
    const bonuses = Math.max(0, parseFloat(payBonus) || 0);
    const deductions = Math.max(0, parseFloat(payDeduction) || 0);
    const netSalary = Math.max(0, baseSalary + bonuses - deductions);

    await saveStaffPayroll({
      id: `spay-${selectedMonth}-${staff.id.replace(/[^a-z0-9]/gi, '_')}`,
      userId: staff.id,
      userName: staff.name,
      month: selectedMonth || currentMonth,
      baseSalary,
      bonuses,
      deductions,
      netSalary,
      status: payStatus,
      paidDate: payStatus === 'paid' ? todayStr : undefined,
      paymentMethod: 'cash',
      notes: payNotes.trim() || undefined
    });

    setIsPayOpen(false);
    addToast('success', `تم حفظ مسير راتب ${staff.name}`, 'رواتب الموظفين');
  };

  const handleMarkPaid = async (record: StaffPayrollRecord) => {
    await saveStaffPayroll({
      ...record,
      status: 'paid',
      paidDate: todayStr
    });
    addToast('success', `تم تأكيد صرف راتب ${record.userName}`, 'رواتب الموظفين');
  };

  const handleExport = () => {
    const headers = ['الموظف', 'الشهر', 'الأساسي', 'المكافآت', 'الخصومات', 'الصافي', 'الحالة', 'تاريخ الصرف'];
    const rows = monthPayroll.map(p => [
      p.userName,
      p.month,
      p.baseSalary,
      p.bonuses,
      p.deductions,
      p.netSalary,
      p.status === 'paid' ? 'تم الصرف' : 'معلق',
      p.paidDate || '-'
    ]);
    downloadExcelXLSX('رواتب_الموظفين_The_Way', 'مسير رواتب الموظفين', headers, rows);
    addToast('success', 'تم تصدير مسير الرواتب بصيغة Excel', 'تصدير Excel');
  };

  return (
    <div className="space-y-6 text-right">
      <ViewOnlyBanner section="staff_payroll" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xs">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <UserCog className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            حضور ورواتب الموظفين
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            توثيق ساعات عمل الموظفين الإداريين، الخصومات والمكافآت، وصرف الرواتب الشهرية
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold rounded-2xl cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تصدير الرواتب Excel</span>
          </button>
          {isEditable && (
            <button
              onClick={() => (tab === 'attendance' ? handleOpenAtt() : handleOpenPay())}
              className="flex items-center gap-1.5 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-2xl shadow-lg shadow-indigo-600/25 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{tab === 'attendance' ? 'تسجيل حضور موظف' : 'إصدار مسير راتب'}</span>
            </button>
          )}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="إجمالي ساعات العمل"
          value={`${totalHours.toFixed(1)} س`}
          subtitle={`${monthAttendance.length} سجل دوام`}
          icon={Clock}
          color="sky"
        />
        <StatCard
          title="الرواتب المصروفة"
          value={formatCurrency(totalPaidSalaries, settings.currency)}
          subtitle={`شهر ${selectedMonth || 'الكل'}`}
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="رواتب معلقة"
          value={formatCurrency(totalPendingSalaries, settings.currency)}
          subtitle="بانتظار الصرف"
          icon={Banknote}
          color="amber"
        />
      </div>

      {/* Tabs + Month Filter */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab('attendance')}
            className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer transition-colors ${
              tab === 'attendance'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            سجل الحضور والساعات
          </button>
          <button
            onClick={() => setTab('payroll')}
            className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer transition-colors ${
              tab === 'payroll'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            مسير الرواتب والخصومات
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="month"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-white"
          />
        </div>
      </div>

      {/* Content */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        {tab === 'attendance' ? (
          monthAttendance.length === 0 ? (
            <div className="p-12 text-center text-slate-500 dark:text-slate-400 text-sm font-bold">
              لا توجد سجلات حضور موظفين لهذا الشهر
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 font-bold">
                    <th className="py-3.5 px-4">الموظف</th>
                    <th className="py-3.5 px-4">التاريخ</th>
                    <th className="py-3.5 px-4">الحضور</th>
                    <th className="py-3.5 px-4">الانصراف</th>
                    <th className="py-3.5 px-4">الساعات</th>
                    <th className="py-3.5 px-4">الحالة</th>
                    <th className="py-3.5 px-4">ملاحظات</th>
                    {isEditable && <th className="py-3.5 px-4 text-center">حذف</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                  {monthAttendance.map(rec => {
                    const meta = STATUS_LABELS[rec.status] || STATUS_LABELS.present;
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/30">
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{rec.userName}</td>
                        <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">{rec.date}</td>
                        <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">{rec.checkIn || '—'}</td>
                        <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">{rec.checkOut || '—'}</td>
                        <td className="py-3 px-4 font-mono font-bold text-indigo-700 dark:text-indigo-300">{rec.hoursWorked || 0} س</td>
                        <td className="py-3 px-4">
                          <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${meta.cls}`}>{meta.label}</span>
                        </td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{rec.notes || '—'}</td>
                        {isEditable && (
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => setAttToDelete(rec)}
                              className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : monthPayroll.length === 0 ? (
          <div className="p-12 text-center text-slate-500 dark:text-slate-400 text-sm font-bold">
            لا توجد مسيرات رواتب مسجلة لهذا الشهر
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 font-bold">
                  <th className="py-3.5 px-4">الموظف</th>
                  <th className="py-3.5 px-4">الأساسي</th>
                  <th className="py-3.5 px-4">المكافآت</th>
                  <th className="py-3.5 px-4">الخصومات</th>
                  <th className="py-3.5 px-4">الصافي</th>
                  <th className="py-3.5 px-4">الحالة</th>
                  {isEditable && <th className="py-3.5 px-4 text-center">إجراءات</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                {monthPayroll.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/30">
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{p.userName}</td>
                    <td className="py-3 px-4 font-mono">{formatCurrency(p.baseSalary, settings.currency)}</td>
                    <td className="py-3 px-4 font-mono text-emerald-600 dark:text-emerald-400">+{formatCurrency(p.bonuses, settings.currency)}</td>
                    <td className="py-3 px-4 font-mono text-rose-600 dark:text-rose-400">-{formatCurrency(p.deductions, settings.currency)}</td>
                    <td className="py-3 px-4 font-mono font-black text-indigo-700 dark:text-indigo-300">{formatCurrency(p.netSalary, settings.currency)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                          p.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                        }`}
                      >
                        {p.status === 'paid' ? `مدفوع (${p.paidDate || ''})` : 'معلق'}
                      </span>
                    </td>
                    {isEditable && (
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          {p.status === 'pending' && (
                            <button
                              onClick={() => handleMarkPaid(p)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                            >
                              تأكيد الصرف
                            </button>
                          )}
                          <button
                            onClick={() => setPayToDelete(p)}
                            className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Attendance Modal */}
      <Modal isOpen={isAttOpen} onClose={() => setIsAttOpen(false)} title="تسجيل دوام / حضور موظف">
        <form onSubmit={handleSaveAtt} className="space-y-4 text-right text-xs">
          <div>
            <label className="block font-bold mb-1">الموظف</label>
            <select
              value={attUserId}
              onChange={e => setAttUserId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              {(nonTeacherStaff.length > 0 ? nonTeacherStaff : users).map(u => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.department})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">التاريخ</label>
              <input type="date" value={attDate} onChange={e => setAttDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label className="block font-bold mb-1">الحالة</label>
              <select value={attStatus} onChange={e => setAttStatus(e.target.value as StaffAttendanceStatus)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <option value={StaffAttendanceStatus.PRESENT}>حاضر</option>
                <option value={StaffAttendanceStatus.LATE}>متأخر</option>
                <option value={StaffAttendanceStatus.ABSENT}>غائب</option>
                <option value={StaffAttendanceStatus.LEAVE}>إجازة</option>
              </select>
            </div>
          </div>
          {(attStatus === StaffAttendanceStatus.PRESENT || attStatus === StaffAttendanceStatus.LATE) && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">وقت الحضور</label>
                <input type="time" value={attIn} onChange={e => setAttIn(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
              </div>
              <div>
                <label className="block font-bold mb-1">وقت الانصراف</label>
                <input type="time" value={attOut} onChange={e => setAttOut(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
              </div>
            </div>
          )}
          <div>
            <label className="block font-bold mb-1">ملاحظات</label>
            <input type="text" value={attNotes} onChange={e => setAttNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button type="button" onClick={() => setIsAttOpen(false)} className="px-4 py-2 rounded-xl border font-bold cursor-pointer">إلغاء</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-black cursor-pointer">حفظ</button>
          </div>
        </form>
      </Modal>

      {/* Add Payroll Modal */}
      <Modal isOpen={isPayOpen} onClose={() => setIsPayOpen(false)} title={`مسير راتب شهر ${selectedMonth || currentMonth}`}>
        <form onSubmit={handleSavePay} className="space-y-4 text-right text-xs">
          <div>
            <label className="block font-bold mb-1">الموظف</label>
            <select
              value={payUserId}
              onChange={e => {
                setPayUserId(e.target.value);
                const found = users.find(u => u.id === e.target.value);
                if (found?.salary !== undefined) setPayBase(String(found.salary));
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              {(nonTeacherStaff.length > 0 ? nonTeacherStaff : users).map(u => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.department})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-bold mb-1">الأساسي</label>
              <input type="number" min="0" value={payBase} onChange={e => setPayBase(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
            </div>
            <div>
              <label className="block font-bold mb-1">مكافآت (+)</label>
              <input type="number" min="0" value={payBonus} onChange={e => setPayBonus(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
            </div>
            <div>
              <label className="block font-bold mb-1">خصومات (-)</label>
              <input type="number" min="0" value={payDeduction} onChange={e => setPayDeduction(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
            </div>
          </div>
          <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-between font-black">
            <span>صافي الراتب المستحق:</span>
            <span className="font-mono text-indigo-700 dark:text-indigo-300">
              {formatCurrency(Math.max(0, (parseFloat(payBase) || 0) + (parseFloat(payBonus) || 0) - (parseFloat(payDeduction) || 0)), settings.currency)}
            </span>
          </div>
          <div>
            <label className="block font-bold mb-1">حالة الصرف</label>
            <select value={payStatus} onChange={e => setPayStatus(e.target.value as 'pending' | 'paid')} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="paid">تم الصرف الآن</option>
              <option value="pending">معلق (قيد الانتظار)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold mb-1">ملاحظات</label>
            <input type="text" value={payNotes} onChange={e => setPayNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button type="button" onClick={() => setIsPayOpen(false)} className="px-4 py-2 rounded-xl border font-bold cursor-pointer">إلغاء</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-black cursor-pointer">حفظ المسير</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={!!attToDelete}
        onClose={() => setAttToDelete(null)}
        onConfirm={async () => {
          if (attToDelete) {
            await deleteStaffAttendance(attToDelete.id);
            setAttToDelete(null);
          }
        }}
        title="حذف سجل دوام"
        message={`هل أنت متأكد من حذف سجل حضور "${attToDelete?.userName}" بتاريخ ${attToDelete?.date}؟`}
        confirmText="نعم، حذف"
        variant="danger"
      />

      <ConfirmModal
        isOpen={!!payToDelete}
        onClose={() => setPayToDelete(null)}
        onConfirm={async () => {
          if (payToDelete) {
            await deleteStaffPayroll(payToDelete.id);
            setPayToDelete(null);
          }
        }}
        title="حذف مسير راتب"
        message={`هل أنت متأكد من حذف مسير راتب "${payToDelete?.userName}"؟`}
        confirmText="نعم، حذف"
        variant="danger"
      />
    </div>
  );
};
