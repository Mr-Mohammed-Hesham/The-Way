import React, { useMemo, useState } from 'react';
import {
  Wallet,
  Plus,
  Trash2,
  Edit2,
  TrendingUp,
  TrendingDown,
  Download,
  Calendar,
  Filter,
  Banknote,
  Receipt
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { Expense, ExpenseCategory } from '../../../types';
import { StatCard } from '../../common/StatCard';
import { ConfirmModal } from '../../common/ConfirmModal';
import { Modal } from '../../common/Modal';
import { ViewOnlyBanner } from '../../common/ViewOnlyBanner';
import { formatCurrency } from '../../../utils/formatters';
import { downloadExcelXLSX } from '../../../utils/exportUtils';

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  [ExpenseCategory.RENT]: 'إيجار ومقرات',
  [ExpenseCategory.UTILITIES]: 'كهرباء ومياه',
  [ExpenseCategory.INTERNET]: 'إنترنت واتصالات',
  [ExpenseCategory.MARKETING]: 'دعاية وتسويق',
  [ExpenseCategory.SUPPLIES]: 'أدوات ومستلزمات',
  [ExpenseCategory.MAINTENANCE]: 'صيانة ونظافة',
  [ExpenseCategory.STAFF_SALARIES]: 'رواتب إدارية',
  [ExpenseCategory.OTHER]: 'مصروفات أخرى'
};

const METHOD_LABELS: Record<string, string> = {
  cash: 'نقداً',
  bank_transfer: 'تحويل بنكي / إنستاباي',
  card: 'بطاقة ائتمان',
  other: 'أخرى'
};

export const ExpensesView: React.FC = () => {
  const {
    expenses,
    payments,
    teacherPayments,
    staffPayroll,
    saveExpense,
    deleteExpense,
    settings,
    currentUser,
    canEditSection,
    addToast
  } = useApp();

  const isEditable = canEditSection('expenses');
  const currentMonth = new Date().toISOString().slice(0, 7);

  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>(ExpenseCategory.RENT);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank_transfer' | 'card' | 'other'>('cash');
  const [notes, setNotes] = useState('');

  const matchMonth = (d?: string) => !selectedMonth || (d || '').startsWith(selectedMonth);

  const monthRevenue = useMemo(
    () => payments.filter(p => matchMonth(p.date)).reduce((sum, p) => sum + p.amount, 0),
    [payments, selectedMonth]
  );

  const monthTeacherPayouts = useMemo(
    () => teacherPayments.filter(tp => matchMonth(tp.date)).reduce((sum, tp) => sum + tp.amount, 0),
    [teacherPayments, selectedMonth]
  );

  const monthStaffSalaries = useMemo(
    () =>
      staffPayroll
        .filter(sp => sp.status === 'paid' && (!selectedMonth || sp.month === selectedMonth))
        .reduce((sum, sp) => sum + sp.netSalary, 0),
    [staffPayroll, selectedMonth]
  );

  const filteredExpenses = useMemo(
    () =>
      expenses.filter(
        e => matchMonth(e.date) && (selectedCategory === 'all' || e.category === selectedCategory)
      ),
    [expenses, selectedMonth, selectedCategory]
  );

  const monthOperatingExpenses = useMemo(
    () => expenses.filter(e => matchMonth(e.date)).reduce((sum, e) => sum + e.amount, 0),
    [expenses, selectedMonth]
  );

  const totalCosts = monthTeacherPayouts + monthStaffSalaries + monthOperatingExpenses;
  const netProfit = monthRevenue - totalCosts;

  const openAdd = () => {
    setEditingExpense(null);
    setTitle('');
    setCategory(ExpenseCategory.RENT);
    setAmount('');
    setDate(new Date().toISOString().split('T')[0]);
    setPaymentMethod('cash');
    setNotes('');
    setIsModalOpen(true);
  };

  const openEdit = (item: Expense) => {
    setEditingExpense(item);
    setTitle(item.title);
    setCategory(item.category);
    setAmount(String(item.amount));
    setDate(item.date);
    setPaymentMethod(item.paymentMethod || 'cash');
    setNotes(item.notes || '');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!title.trim() || Number.isNaN(numericAmount) || numericAmount < 0) {
      addToast('warning', 'يرجى إدخال بيان المصروف ومبلغ صحيح', 'بيانات ناقصة');
      return;
    }

    const payload: Expense = {
      id: editingExpense?.id || `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim().slice(0, 200),
      category,
      amount: numericAmount,
      date,
      paymentMethod,
      notes: notes.trim().slice(0, 1000) || undefined,
      createdAt: editingExpense?.createdAt || new Date().toISOString(),
      createdByUserId: currentUser.isHidden ? undefined : currentUser.id
    };

    try {
      await saveExpense(payload);
      setIsModalOpen(false);
      addToast('success', editingExpense ? 'تم تحديث المصروف بنجاح' : 'تم تسجيل المصروف بنجاح', 'المصروفات');
    } catch {
      addToast('error', 'تعذر حفظ المصروف، يرجى المحاولة مجدداً', 'خطأ');
    }
  };

  const handleExport = () => {
    const headers = ['البيان', 'الفئة', 'المبلغ', 'طريقة الدفع', 'التاريخ', 'ملاحظات'];
    const rows = filteredExpenses.map(e => [
      e.title,
      CATEGORY_LABELS[e.category] || e.category,
      e.amount,
      METHOD_LABELS[e.paymentMethod] || e.paymentMethod,
      e.date,
      e.notes || '-'
    ]);
    rows.push(['', '', '', '', '', '']);
    rows.push(['إجمالي الإيرادات', '', monthRevenue, '', selectedMonth || 'الكل', '']);
    rows.push(['مستحقات المدرسين', '', monthTeacherPayouts, '', selectedMonth || 'الكل', '']);
    rows.push(['رواتب الموظفين المصروفة', '', monthStaffSalaries, '', selectedMonth || 'الكل', '']);
    rows.push(['المصروفات التشغيلية', '', monthOperatingExpenses, '', selectedMonth || 'الكل', '']);
    rows.push(['صافي الربح', '', netProfit, '', selectedMonth || 'الكل', '']);
    downloadExcelXLSX('تقرير_المصروفات_وصافي_الربح_The_Way', 'المصروفات وصافي الربح', headers, rows);
    addToast('success', 'تم تصدير تقرير المصروفات وصافي الربح بصيغة Excel', 'تصدير Excel');
  };

  return (
    <div className="space-y-6 text-right">
      <ViewOnlyBanner section="expenses" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xs">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Wallet className="w-6 h-6 text-rose-600 dark:text-rose-400" />
            المصروفات وصافي الربح الشهري
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            تسجيل مصروفات المركز التشغيلية وحساب صافي الربح الحقيقي بعد خصم مستحقات المدرسين والرواتب
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold rounded-2xl transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تصدير Excel</span>
          </button>
          {isEditable && (
            <button
              onClick={openAdd}
              className="flex items-center gap-1.5 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-2xl shadow-lg shadow-rose-600/25 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>تسجيل مصروف</span>
            </button>
          )}
        </div>
      </div>

      {/* Profit & Loss Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="الإيرادات المحصلة"
          value={formatCurrency(monthRevenue, settings.currency)}
          subtitle={selectedMonth ? `شهر ${selectedMonth}` : 'كافة الفترات'}
          icon={Banknote}
          color="emerald"
        />
        <StatCard
          title="مستحقات ورواتب"
          value={formatCurrency(monthTeacherPayouts + monthStaffSalaries, settings.currency)}
          subtitle={`مدرسون: ${formatCurrency(monthTeacherPayouts, settings.currency)} • موظفون: ${formatCurrency(monthStaffSalaries, settings.currency)}`}
          icon={Receipt}
          color="amber"
        />
        <StatCard
          title="المصروفات التشغيلية"
          value={formatCurrency(monthOperatingExpenses, settings.currency)}
          subtitle={`${filteredExpenses.length} بند مصروف`}
          icon={TrendingDown}
          color="rose"
        />
        <StatCard
          title="صافي الربح الحقيقي"
          value={formatCurrency(netProfit, settings.currency)}
          subtitle={netProfit >= 0 ? 'فائض ربحي إيجابي' : 'عجز مالي هذا الشهر'}
          icon={netProfit >= 0 ? TrendingUp : TrendingDown}
          color={netProfit >= 0 ? 'indigo' : 'rose'}
        />
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
            <Calendar className="w-4 h-4" />
            <span>الشهر:</span>
          </div>
          <input
            type="month"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white"
          />
          <button
            type="button"
            onClick={() => setSelectedMonth('')}
            className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              !selectedMonth
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            كل الفترات
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white"
          >
            <option value="all">جميع الفئات</option>
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        {filteredExpenses.length === 0 ? (
          <div className="p-12 text-center text-slate-500 dark:text-slate-400 space-y-2">
            <Wallet className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-bold">لا توجد مصروفات مسجلة لهذه الفترة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 font-bold">
                  <th className="py-3.5 px-4">البيان</th>
                  <th className="py-3.5 px-4">الفئة</th>
                  <th className="py-3.5 px-4">المبلغ</th>
                  <th className="py-3.5 px-4">طريقة الدفع</th>
                  <th className="py-3.5 px-4">التاريخ</th>
                  <th className="py-3.5 px-4">ملاحظات</th>
                  {isEditable && <th className="py-3.5 px-4 text-center">إجراءات</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                {filteredExpenses.map(exp => (
                  <tr key={exp.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">{exp.title}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[11px] font-bold">
                        {CATEGORY_LABELS[exp.category] || exp.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-black text-rose-600 dark:text-rose-400">
                      {formatCurrency(exp.amount, settings.currency)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {METHOD_LABELS[exp.paymentMethod] || exp.paymentMethod}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-300">{exp.date}</td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 max-w-xs truncate">
                      {exp.notes || '—'}
                    </td>
                    {isEditable && (
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openEdit(exp)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                            title="تعديل"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setExpenseToDelete(exp)}
                            className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 cursor-pointer"
                            title="حذف"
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

      {/* Add / Edit Expense Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingExpense ? 'تعديل بند مصروف' : 'تسجيل مصروف تشغيلي جديد'}
      >
        <form onSubmit={handleSave} className="space-y-4 text-right text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">بيان المصروف *</label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="مثال: إيجار مقر المركز لشهر يناير"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الفئة</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">المبلغ ({settings.currency}) *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">التاريخ</label>
              <input
                type="date"
                required
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">طريقة الدفع</label>
              <select
                value={paymentMethod}
                onChange={e => setPaymentMethod(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                {Object.entries(METHOD_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">ملاحظات</label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="تفاصيل إضافية (اختياري)..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black cursor-pointer"
            >
              {editingExpense ? 'حفظ التعديل' : 'تسجيل المصروف'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        isOpen={!!expenseToDelete}
        onClose={() => setExpenseToDelete(null)}
        onConfirm={async () => {
          if (expenseToDelete) {
            await deleteExpense(expenseToDelete.id);
            addToast('info', 'تم حذف المصروف بنجاح', 'المصروفات');
            setExpenseToDelete(null);
          }
        }}
        title="تأكيد حذف المصروف"
        message={`هل أنت متأكد من حذف المصروف "${expenseToDelete?.title}"؟`}
        confirmText="نعم، حذف"
        cancelText="إلغاء"
        variant="danger"
      />
    </div>
  );
};
