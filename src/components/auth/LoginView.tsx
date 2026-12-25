import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TheWayLogo } from '../common/TheWayLogo';
import { InstallAppButton } from '../common/InstallAppPrompt';

const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export const LoginView: React.FC = () => {
  const {
    loginWithGoogle,
    lastAuthError,
    clearAuthError,
    settings
  } = useApp();

  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    clearAuthError();
    setIsLoading(true);
    try {
      await loginWithGoogle();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full bg-gradient-to-br from-[#F8FAFD] via-[#EDF4FC] to-[#E3EEF9] flex flex-col justify-between items-center p-4 sm:p-6 lg:p-8 font-sans antialiased text-slate-800 relative overflow-hidden"
      dir="rtl"
    >
      {/* Ambient Background Glows */}
      <div className="absolute -top-40 right-1/4 w-[600px] h-[600px] bg-blue-300/25 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-40 left-1/4 w-[600px] h-[600px] bg-sky-200/30 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-indigo-100/30 rounded-full blur-[160px] pointer-events-none" />

      {/* Top Bar */}
      <header className="w-full max-w-5xl z-20 flex items-center justify-end py-2">
        <InstallAppButton variant="header" />
      </header>

      {/* Main Content */}
      <main className="w-full max-w-md z-10 flex flex-col items-center gap-8 my-auto py-4">
        <div className="flex flex-col items-center text-center">
          <TheWayLogo variant="light" size="hero" animated={true} />
        </div>

        <div className="w-full bg-white/95 backdrop-blur-2xl border border-slate-200/90 rounded-3xl p-7 sm:p-8 shadow-2xl shadow-blue-950/5 space-y-6 text-center">
          <h2 className="text-xl font-black text-[#001F45]">
            تسجيل الدخول
          </h2>

          {lastAuthError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 leading-relaxed text-right">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{lastAuthError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full py-3.5 px-5 rounded-2xl bg-white hover:bg-slate-50 active:scale-[0.99] text-slate-800 font-bold text-sm border border-slate-300 shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
          >
            {isLoading ? (
              <span className="inline-block w-5 h-5 border-2 border-[#0070CE] border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <GoogleIcon className="w-5 h-5 shrink-0" />
                <span>تسجيل الدخول باستخدام Google</span>
              </>
            )}
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-5xl z-10 text-center py-3 text-xs text-slate-500">
        <p>© {new Date().getFullYear()} {settings.centerName} · Your Way To Success · جميع الحقوق محفوظة</p>
      </footer>
    </div>
  );
};
