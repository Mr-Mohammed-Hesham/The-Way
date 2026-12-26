import React, { useMemo, useState } from 'react';
import { ChevronRight, ChevronLeft, DoorOpen, Users, Clock } from 'lucide-react';
import { Session, SessionStatus } from '../../../types';
import { formatTime12h } from '../../../utils/formatters';

interface WeeklyCalendarViewProps {
  sessions: Session[];
  subjectsMap: Record<string, string>;
  teachersMap: Record<string, string>;
  roomsMap: Record<string, string>;
  onSelectSession: (session: Session) => void;
}

const ARABIC_DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

function getStartOfWeekSaturday(baseDateStr: string): Date {
  const d = new Date(baseDateStr + 'T00:00:00');
  const day = d.getDay(); // 0=Sun..6=Sat
  const diffToSaturday = (day + 1) % 7;
  d.setDate(d.getDate() - diffToSaturday);
  return d;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const WeeklyCalendarView: React.FC<WeeklyCalendarViewProps> = ({
  sessions,
  subjectsMap,
  teachersMap,
  roomsMap,
  onSelectSession
}) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const [weekAnchor, setWeekAnchor] = useState<string>(todayStr);

  const weekDays = useMemo(() => {
    const start = getStartOfWeekSaturday(weekAnchor);
    return ARABIC_DAYS.map((name, idx) => {
      const d = new Date(start);
      d.setDate(start.getDate() + idx);
      const iso = toIsoDate(d);
      return { name, iso, label: `${d.getDate()}/${d.getMonth() + 1}`, isToday: iso === todayStr };
    });
  }, [weekAnchor, todayStr]);

  const shiftWeek = (days: number) => {
    const d = new Date(weekAnchor + 'T00:00:00');
    d.setDate(d.getDate() + days);
    setWeekAnchor(toIsoDate(d));
  };

  const sessionsByDay = useMemo(() => {
    const map: Record<string, Session[]> = {};
    weekDays.forEach(w => {
      map[w.iso] = sessions
        .filter(s => s.date === w.iso)
        .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
    });
    return map;
  }, [sessions, weekDays]);

  const statusColor = (status: SessionStatus) => {
    switch (status) {
      case SessionStatus.LIVE:
        return 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-900 dark:text-emerald-200';
      case SessionStatus.COMPLETED:
        return 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300';
      case SessionStatus.CANCELLED:
        return 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-300 line-through opacity-75';
      default:
        return 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700 text-indigo-950 dark:text-indigo-200';
    }
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden text-right">
      {/* Week Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftWeek(-7)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 cursor-pointer"
            title="الأسبوع السابق"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setWeekAnchor(todayStr)}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
          >
            هذا الأسبوع
          </button>
          <button
            type="button"
            onClick={() => shiftWeek(7)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 cursor-pointer"
            title="الأسبوع القادم"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <span className="text-xs font-black text-slate-700 dark:text-slate-200 font-mono">
          {weekDays[0]?.iso} ← {weekDays[6]?.iso}
        </span>
      </div>

      {/* Horizontal-scroll 7-day grid */}
      <div className="overflow-x-auto">
        <div className="grid grid-cols-7 min-w-[920px] divide-x divide-x-reverse divide-slate-200 dark:divide-slate-700">
          {weekDays.map(day => {
            const list = sessionsByDay[day.iso] || [];
            return (
              <div key={day.iso} className="min-h-[280px] flex flex-col">
                <div
                  className={`p-3 text-center border-b border-slate-200 dark:border-slate-700 ${
                    day.isToday
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-black">{day.name}</div>
                  <div className={`text-[11px] font-mono ${day.isToday ? 'text-indigo-100' : 'text-slate-400'}`}>
                    {day.label}
                  </div>
                </div>

                <div className="p-2 space-y-2 flex-1">
                  {list.length === 0 ? (
                    <p className="text-[10px] text-slate-400 text-center pt-6">لا توجد حصص</p>
                  ) : (
                    list.map(ses => (
                      <button
                        key={ses.id}
                        type="button"
                        onClick={() => onSelectSession(ses)}
                        className={`w-full text-right p-2.5 rounded-2xl border transition-all hover:scale-[1.01] cursor-pointer space-y-1 ${statusColor(ses.status)}`}
                      >
                        <div className="font-black text-[11px] line-clamp-1">
                          {subjectsMap[ses.subjectId] || ses.title}
                        </div>
                        <div className="flex items-center gap-1 text-[10px] font-mono opacity-85">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{formatTime12h(ses.startTime)}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] truncate opacity-80">
                          <Users className="w-3 h-3 shrink-0" />
                          <span className="truncate">{teachersMap[ses.teacherId] || 'مدرس'}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] truncate opacity-80">
                          <DoorOpen className="w-3 h-3 shrink-0" />
                          <span className="truncate">{roomsMap[ses.roomId] || 'قاعة'}</span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
