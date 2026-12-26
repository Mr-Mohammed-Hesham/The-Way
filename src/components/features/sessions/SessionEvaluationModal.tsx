import React, { useEffect, useState } from 'react';
import { Star, CheckCircle2, ClipboardCheck } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import {
  Session,
  SessionEvaluationLevel,
  HomeworkStatus
} from '../../../types';
import { Modal } from '../../common/Modal';

interface SessionEvaluationModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: Session | null;
}

interface DraftEval {
  level: SessionEvaluationLevel;
  participationScore: number;
  homeworkStatus: HomeworkStatus;
  notes: string;
}

export const SessionEvaluationModal: React.FC<SessionEvaluationModalProps> = ({
  isOpen,
  onClose,
  session
}) => {
  const {
    students,
    sessionEvaluations,
    saveSessionEvaluation,
    addToast
  } = useApp();

  const [drafts, setDrafts] = useState<Record<string, DraftEval>>({});
  const [isSaving, setIsSaving] = useState(false);

  const enrolledStudents = session
    ? session.studentIds.map(id => students.find(s => s.id === id)).filter(Boolean)
    : [];

  useEffect(() => {
    if (!session || !isOpen) return;
    const next: Record<string, DraftEval> = {};
    session.studentIds.forEach(studentId => {
      const existing = sessionEvaluations.find(
        ev => ev.sessionId === session.id && ev.studentId === studentId
      );
      next[studentId] = {
        level: existing?.level || 'good',
        participationScore: existing?.participationScore || 4,
        homeworkStatus: existing?.homeworkStatus || 'completed',
        notes: existing?.notes || ''
      };
    });
    setDrafts(next);
  }, [session, isOpen, sessionEvaluations]);

  if (!isOpen || !session) return null;

  const updateDraft = (studentId: string, patch: Partial<DraftEval>) => {
    setDrafts(prev => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {
          level: 'good',
          participationScore: 4,
          homeworkStatus: 'completed',
          notes: ''
        }),
        ...patch
      }
    }));
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      await Promise.all(
        session.studentIds.map(studentId => {
          const d = drafts[studentId] || {
            level: 'good',
            participationScore: 4,
            homeworkStatus: 'completed',
            notes: ''
          };
          const existing = sessionEvaluations.find(
            ev => ev.sessionId === session.id && ev.studentId === studentId
          );
          return saveSessionEvaluation({
            id: existing?.id || `eval-${session.id}-${studentId}`,
            sessionId: session.id,
            studentId,
            teacherId: session.teacherId,
            date: session.date,
            level: d.level,
            participationScore: d.participationScore,
            homeworkStatus: d.homeworkStatus,
            notes: d.notes.trim().slice(0, 1000) || undefined,
            createdAt: existing?.createdAt || new Date().toISOString()
          });
        })
      );
      addToast('success', 'تم حفظ تقييمات الحصة وتحديث تقارير الطلاب بنجاح', 'تقييم الحصة');
      onClose();
    } catch {
      addToast('error', 'تعذر حفظ بعض التقييمات، حاول مجدداً', 'خطأ');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`تقييم سريع بعد الحصة: ${session.title}`}
      maxWidth="2xl"
    >
      <div className="space-y-4 text-right text-xs">
        <p className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <ClipboardCheck className="w-4 h-4 text-indigo-600" />
          <span>سجل مستوى كل طالب وحالة الواجب وملاحظاتك ليظهر تلقائياً في تقرير ولي الأمر.</span>
        </p>

        {enrolledStudents.length === 0 ? (
          <div className="p-6 text-center text-slate-500 bg-slate-50 dark:bg-slate-900 rounded-2xl">
            لا يوجد طلاب مرتبطون بهذه الحصة حالياً.
          </div>
        ) : (
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pl-1">
            {enrolledStudents.map(student => {
              if (!student) return null;
              const d = drafts[student.id] || {
                level: 'good',
                participationScore: 4,
                homeworkStatus: 'completed',
                notes: ''
              };
              return (
                <div
                  key={student.id}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-black text-sm text-slate-900 dark:text-white">{student.name}</p>
                      <p className="text-[11px] font-mono text-slate-400">{student.code}</p>
                    </div>
                    <div className="flex items-center gap-1" dir="ltr">
                      {[1, 2, 3, 4, 5].map(score => (
                        <button
                          key={score}
                          type="button"
                          onClick={() => updateDraft(student.id, { participationScore: score })}
                          className="p-0.5 cursor-pointer"
                          title={`التفاعل ${score}/5`}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              score <= d.participationScore
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">المستوى خلال الحصة:</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {([
                          { k: 'excellent', l: 'ممتاز', cls: 'bg-emerald-600 text-white' },
                          { k: 'good', l: 'جيد', cls: 'bg-blue-600 text-white' },
                          { k: 'needs_improvement', l: 'يحتاج متابعة', cls: 'bg-amber-600 text-white' }
                        ] as const).map(opt => (
                          <button
                            key={opt.k}
                            type="button"
                            onClick={() => updateDraft(student.id, { level: opt.k })}
                            className={`py-1.5 rounded-xl font-bold text-[11px] cursor-pointer transition-colors border ${
                              d.level === opt.k
                                ? `${opt.cls} border-transparent`
                                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {opt.l}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">حالة الواجب:</label>
                      <select
                        value={d.homeworkStatus}
                        onChange={e =>
                          updateDraft(student.id, { homeworkStatus: e.target.value as HomeworkStatus })
                        }
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                      >
                        <option value="completed">مكتمل ✅</option>
                        <option value="incomplete">غير مكتمل ❌</option>
                        <option value="none">لا يوجد واجب</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      value={d.notes}
                      onChange={e => updateDraft(student.id, { notes: e.target.value })}
                      placeholder="ملاحظة مختصرة لولي الأمر (نقطة قوة أو توصية مراجعة)..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="button"
            disabled={isSaving || enrolledStudents.length === 0}
            onClick={handleSaveAll}
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isSaving ? 'جاري الحفظ...' : 'حفظ التقييمات'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
