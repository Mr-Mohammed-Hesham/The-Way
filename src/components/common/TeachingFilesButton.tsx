import React from 'react';
import { FolderGit2, ExternalLink, Sparkles } from 'lucide-react';
import { User, UserRole } from '../../types';

export const TEACHING_FILES_DRIVE_URL =
  'https://drive.google.com/drive/folders/1I4ngfyPiia8czsRqfk3ineXbinXBqKq4?usp=drive_link';

/**
 * Checks whether the current user is eligible to see the Teaching Files Drive button.
 * Eligible: Teachers (role === TEACHER or department === 'مدرسين')
 * and Administration (SUPER_ADMIN, ADMIN, or department === 'إدارة' / 'الإدارة').
 */
export const canAccessTeachingFiles = (user?: User | null): boolean => {
  if (!user) return false;

  const role = (user.role || '').toString().toUpperCase();
  const dept = (user.department || '').trim();

  const isTeacher =
    role === UserRole.TEACHER ||
    role === 'TEACHER' ||
    dept === 'مدرسين' ||
    dept === 'المدرسين' ||
    dept === 'تدريس' ||
    dept === 'التدريس' ||
    !!user.teacherId;

  const isAdmin =
    role === UserRole.SUPER_ADMIN ||
    role === UserRole.ADMIN ||
    role === 'SUPER_ADMIN' ||
    role === 'ADMIN' ||
    role === UserRole.MANAGER ||
    role === 'MANAGER' ||
    dept === 'إدارة' ||
    dept === 'الإدارة';

  return isTeacher || isAdmin;
};

interface TeachingFilesButtonProps {
  variant?: 'header' | 'sidebar' | 'banner' | 'dashboard';
  className?: string;
  user?: User | null;
}

export const TeachingFilesButton: React.FC<TeachingFilesButtonProps> = ({
  variant = 'header',
  className = '',
  user
}) => {
  if (!canAccessTeachingFiles(user)) {
    return null;
  }

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      window.open(TEACHING_FILES_DRIVE_URL, '_blank', 'noopener,noreferrer');
    } catch {
      window.location.href = TEACHING_FILES_DRIVE_URL;
    }
  };

  if (variant === 'sidebar') {
    return (
      <a
        href={TEACHING_FILES_DRIVE_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all group select-none text-emerald-200 bg-gradient-to-r from-emerald-950/70 via-teal-950/60 to-emerald-900/60 hover:from-emerald-900/90 hover:to-teal-800/90 border border-emerald-500/30 hover:border-emerald-400/60 shadow-sm shadow-emerald-950/40 hover:shadow-emerald-500/20 active:scale-[0.99] cursor-pointer ${className}`}
        title="فتح مجلد ملفات ومناهج التدريس على Google Drive"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center group-hover:scale-105 transition-transform">
            <FolderGit2 className="w-4 h-4 text-emerald-300" />
          </div>
          <div className="text-right">
            <span className="block font-black text-white text-xs leading-tight">
              ملفات التدريس
            </span>
            <span className="block text-[10px] text-emerald-300/80 font-normal">
              Google Drive المباشر
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 text-emerald-300 text-[11px] font-bold">
          <ExternalLink className="w-3.5 h-3.5 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </div>
      </a>
    );
  }

  if (variant === 'dashboard') {
    return (
      <a
        href={TEACHING_FILES_DRIVE_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className={`relative overflow-hidden group flex items-center justify-between p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 hover:from-emerald-500 hover:to-cyan-600 text-white shadow-lg shadow-emerald-700/20 hover:shadow-xl hover:shadow-emerald-600/30 border border-emerald-300/30 transition-all select-none active:scale-[0.99] cursor-pointer ${className}`}
        title="الانتقال إلى درايف ملفات التدريس"
      >
        {/* Glow Overlay */}
        <div className="absolute -right-8 -top-8 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform" />

        <div className="flex items-center gap-3.5 sm:gap-4 relative z-10">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center shrink-0 shadow-inner group-hover:scale-105 transition-transform">
            <FolderGit2 className="w-6 h-6 text-white" />
          </div>
          <div className="text-right">
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-white tracking-tight">
                ملفات ومناهج التدريس (Google Drive)
              </h3>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white border border-white/30">
                <Sparkles className="w-3 h-3 text-amber-200" />
                سحابي مباشر
              </span>
            </div>
            <p className="text-xs text-emerald-50/90 mt-0.5">
              مجلد المذكرات، نماذج الامتحانات، خطط المناهج الوزارية والـ EmSAT لطاقم التدريس والإدارة
            </p>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold border border-white/30 backdrop-blur-md transition-all shrink-0">
          <span className="hidden md:inline">فتح الدرايف</span>
          <ExternalLink className="w-4 h-4 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </div>
      </a>
    );
  }

  // Default: Header button (Responsive, compact, prominent with Google Drive green/emerald brand color)
  return (
    <a
      href={TEACHING_FILES_DRIVE_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className={`flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-2xl text-xs font-black transition-all cursor-pointer select-none active:scale-95 shadow-xs bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-600 text-white border border-emerald-400/40 hover:border-emerald-300 shadow-emerald-600/20 hover:shadow-md hover:shadow-emerald-600/30 ${className}`}
      title="الانتقال إلى مجلد ملفات التدريس على Google Drive"
      aria-label="ملفات التدريس على Google Drive"
    >
      <FolderGit2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-100 shrink-0" />
      <span className="hidden sm:inline">ملفات التدريس</span>
      <ExternalLink className="w-3 h-3 text-emerald-200/90 shrink-0 hidden md:inline" />
    </a>
  );
};
