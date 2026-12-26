import React from 'react';
import {
  Printer,
  Copy,
  MessageCircle,
  Star,
  CheckCircle2,
  BookOpen,
  Calendar,
  CreditCard
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Student, Contract, Payment, SessionEvaluation } from '../../types';
import { Modal } from './Modal';
import { formatCurrency } from '../../utils/formatters';
import { buildParentSummaryMessage, buildWhatsAppUrl } from '../../utils/whatsapp';

interface ParentSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student;
  attendanceRate: number;
  remainingSessions: number;
  totalPaid: number;
  outstandingBalance: number;
  contracts: Contract[];
  payments: Payment[];
  evaluations: SessionEvaluation[];
}

const LEVEL_MAP: Record<string, { label: string; cls: string }> = {
  excellent: { label: 'ممتاز', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' },
  good: { label: 'جيد', cls: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300' },
  needs_improvement: { label: 'يحتاج متابعة', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' }
};

const HW_MAP: Record<string, string> = {
  completed: 'مكتمل ✅',
  incomplete: 'غير مكتمل ❌',
  none: 'لا يوجد'
};

export const ParentSummaryModal: React.FC<ParentSummaryModalProps> = ({
  isOpen,
  onClose,
  student,
  attendanceRate,
  remainingSessions,
  totalPaid,
  outstandingBalance,
  payments,
  evaluations
}) => {
  const { settings, teachersMap, addToast } = useApp();

  if (!isOpen) return null;

  const sortedEvals = [...evaluations].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const latestEval = sortedEvals[0] || null;
  const summaryText = buildParentSummaryMessage({
    centerName: settings.centerName,
    student,
    attendanceRate,
    remainingSessions,
    outstandingBalance,
    currency: settings.currency,
    latestEvaluation: latestEval
  });

  const waUrl = buildWhatsAppUrl(student.parent?.whatsapp || student.parent?.phone, summaryText);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      addToast('success', 'تم نسخ تقرير ولي الأمر للحافظة', 'تم النسخ');
    } catch {
      addToast('warning', 'تعذر النسخ التلقائي', 'تنبيه');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`بوابة / ملخص ولي الأمر — ${student.name}`} maxWidth="2xl">
      <div className="space-y-5 text-right text-xs">
        {/* Controls (hidden on print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-700">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            معاينة قراءة فقط آمنة لبيانات الطالب يمكن إرسالها لولي الأمر أو طباعتها PDF.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>إرسال واتساب</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-800 dark:text-white font-bold cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              <span>نسخ الملخص</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة / PDF</span>
            </button>
          </div>
        </div>

        {/* Summary Card */}
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-gradient-to-l from-indigo-600 to-blue-700 text-white flex items-center justify-between">
            <div>
              <p className="text-[11px] text-indigo-100">{settings.centerName} • تقرير متابعة الطالب</p>
              <h3 className="text-lg font-black mt-0.5">{student.name}</h3>
              <p className="text-xs text-indigo-100 font-mono">{student.code} • {student.grade}</p>
            </div>
            <CheckCircle2 className="w-10 h-10 text-indigo-200/80 shrink-0" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 text-[10px] flex items-center gap-1">
                <Calendar className="w-3 h-3" /> نسبة الحضور
              </span>
              <span className="text-lg font-black text-emerald-600 font-mono">{attendanceRate}%</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 text-[10px] flex items-center gap-1">
                <BookOpen className="w-3 h-3" /> الحصص المتبقية
              </span>
              <span className="text-lg font-black text-indigo-600 font-mono">{remainingSessions}</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 text-[10px] flex items-center gap-1">
                <CreditCard className="w-3 h-3" /> المسدد
              </span>
              <span className="text-sm font-black text-emerald-700 dark:text-emerald-400 font-mono">
                {formatCurrency(totalPaid, settings.currency)}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 text-[10px] flex items-center gap-1">
                <CreditCard className="w-3 h-3" /> المتبقي
              </span>
              <span className={`text-sm font-black font-mono ${outstandingBalance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {outstandingBalance > 0 ? formatCurrency(outstandingBalance, settings.currency) : 'مسدد بالكامل'}
              </span>
            </div>
          </div>

          {/* Evaluations */}
          <div className="space-y-2">
            <h4 className="font-black text-sm text-slate-900 dark:text-white">آخر تقييمات الحصص</h4>
            {sortedEvals.length === 0 ? (
              <p className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 text-slate-500 text-center">
                لم تُسجل تقييمات حصص لهذا الطالب بعد.
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {sortedEvals.slice(0, 6).map(ev => {
                  const meta = LEVEL_MAP[ev.level] || LEVEL_MAP.good;
                  return (
                    <div
                      key={ev.id}
                      className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-slate-500">{ev.date}</span>
                          <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${meta.cls}`}>{meta.label}</span>
                          <span className="text-[11px] text-slate-600 dark:text-slate-300">
                            الواجب: {HW_MAP[ev.homeworkStatus] || ev.homeworkStatus}
                          </span>
                        </div>
                        <div className="flex items-center gap-0.5" dir="ltr">
                          {[1, 2, 3, 4, 5].map(s => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= ev.participationScore ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      {ev.notes && <p className="text-[11px] text-slate-600 dark:text-slate-300">{ev.notes}</p>}
                      <p className="text-[10px] text-slate-400">المدرس: {teachersMap[ev.teacherId] || '—'}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Latest payments */}
          {payments.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-black text-sm text-slate-900 dark:text-white">آخر المدفوعات</h4>
              <div className="divide-y divide-slate-100 dark:divide-slate-700 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                {payments.slice(0, 4).map(p => (
                  <div key={p.id} className="px-3.5 py-2 flex items-center justify-between bg-white dark:bg-slate-800">
                    <div>
                      <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">{p.receiptNumber}</span>
                      <span className="mx-2 text-slate-400">•</span>
                      <span className="font-mono text-slate-500">{p.date}</span>
                    </div>
                    <span className="font-mono font-black text-emerald-600">
                      {formatCurrency(p.amount, settings.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
