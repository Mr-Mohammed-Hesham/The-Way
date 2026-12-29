import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Download, Sparkles } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

declare global {
  interface Window {
    __pwaInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export const InstallAppButton: React.FC<{
  className?: string;
  variant?: 'header' | 'icon' | 'floating' | 'sidebar' | 'banner';
}> = ({ className = '', variant = 'header' }) => {
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<BeforeInstallPromptEvent | null>(
    typeof window !== 'undefined' ? window.__pwaInstallPrompt || null : null
  );
  const [isAppInstalled, setIsAppInstalled] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'success' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((text: string, tone: 'info' | 'success', duration = 2000) => {
    setToast({ text, tone });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    // Sync prompt captured early in index.html / main.tsx
    if (typeof window !== 'undefined' && window.__pwaInstallPrompt) {
      setDeferredInstallPrompt(window.__pwaInstallPrompt);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__pwaInstallPrompt = promptEvent;
      setDeferredInstallPrompt(promptEvent);
    };

    const handleCustomReady = (e: Event) => {
      const custom = e as CustomEvent<BeforeInstallPromptEvent>;
      if (custom.detail) {
        window.__pwaInstallPrompt = custom.detail;
        setDeferredInstallPrompt(custom.detail);
      }
    };

    const handleAppInstalled = () => {
      setIsAppInstalled(true);
      setDeferredInstallPrompt(null);
      if (typeof window !== 'undefined') {
        window.__pwaInstallPrompt = null;
      }
      showNotice('تم تثبيت التطبيق بنجاح على جهازك!', 'success', 3000);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('theway:pwa-ready', handleCustomReady);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('theway:pwa-ready', handleCustomReady);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [showNotice]);

  // Direct native browser install — identical mechanism to Mr-Mohammed-Hesham/Records
  const handleTriggerInstall = useCallback(async () => {
    const promptEvent =
      deferredInstallPrompt ||
      (typeof window !== 'undefined' ? window.__pwaInstallPrompt : null);

    if (promptEvent) {
      try {
        await promptEvent.prompt();
        const choiceResult = await promptEvent.userChoice;
        if (choiceResult && choiceResult.outcome === 'accepted') {
          setIsAppInstalled(true);
          showNotice('تم تثبيت التطبيق بنجاح على جهازك!', 'success', 3000);
        }
      } catch (err) {
        console.warn('Direct installation trigger:', err);
      } finally {
        setDeferredInstallPrompt(null);
        if (typeof window !== 'undefined') {
          window.__pwaInstallPrompt = null;
        }
      }
      return;
    }

    if (isAppInstalled) {
      showNotice('تم تثبيت التطبيق بنجاح على جهازك!', 'success', 2500);
      return;
    }

    // Brief non-blocking feedback matching Records repo (no popups, no copy-link dialog)
    showNotice('جاري تحضير التثبيت المباشر...', 'info', 2000);
  }, [deferredInstallPrompt, isAppInstalled, showNotice]);

  return (
    <>
      {/* 0. Compact Square Header Icon Button (exclusively next to Home icon in Header) */}
      {variant === 'icon' && (
        <button
          id="btn-install-pwa-header"
          type="button"
          onClick={handleTriggerInstall}
          className={`h-8 w-8 sm:h-9 sm:w-9 lg:w-auto lg:px-2.5 rounded-xl flex items-center justify-center gap-1.5 bg-gradient-to-br from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white border border-emerald-300/90 shadow-md shadow-emerald-600/25 ring-2 ring-emerald-400/30 active:scale-95 transition-all cursor-pointer shrink-0 ${className}`}
          title="تثبيت التطبيق مباشرة على الهاتف أو سطح المكتب"
          aria-label="تثبيت التطبيق مباشرة"
        >
          <Download className="w-4 h-4 text-white stroke-[2.5] shrink-0" />
          <span className="hidden lg:inline text-xs font-black whitespace-nowrap">
            {isAppInstalled ? 'مثبّت' : 'تثبيت'}
          </span>
        </button>
      )}

      {/* 1. Header Button */}
      {variant === 'header' && (
        <button
          type="button"
          onClick={handleTriggerInstall}
          className={`bg-gradient-to-r from-amber-500 via-amber-600 to-orange-500 hover:from-amber-600 hover:via-amber-700 hover:to-orange-600 active:scale-95 text-white px-3 py-1.5 md:py-2 rounded-xl border border-amber-300/80 shadow-md shadow-amber-500/25 transition-all duration-200 flex items-center gap-1.5 sm:gap-2 text-xs md:text-sm font-black cursor-pointer select-none ${className}`}
          title="تثبيت التطبيق مباشرة على الهاتف أو سطح المكتب"
          aria-label="تثبيت التطبيق مباشرة"
        >
          <div className="w-5 h-5 rounded-lg bg-black/20 flex items-center justify-center shadow-inner shrink-0">
            <Download className="w-3.5 h-3.5 text-white stroke-[2.5]" />
          </div>
          <span className="font-black text-white tracking-wide whitespace-nowrap">تثبيت التطبيق</span>
        </button>
      )}

      {/* 2. Floating Action Button */}
      {variant === 'floating' && (
        <div className="fixed bottom-5 left-5 sm:bottom-6 sm:left-6 z-[60] group select-none">
          <span className="absolute -inset-1 rounded-2xl bg-teal-400 opacity-35 blur-md group-hover:opacity-70 animate-pulse transition duration-300 pointer-events-none" />
          <button
            type="button"
            onClick={handleTriggerInstall}
            className="relative bg-gradient-to-tr from-emerald-600 via-teal-500 to-teal-400 hover:from-emerald-700 hover:via-teal-600 hover:to-teal-500 text-white w-12 h-12 sm:w-14 sm:h-14 rounded-2xl shadow-2xl shadow-teal-600/40 flex items-center justify-center transition-all duration-300 transform hover:scale-105 active:scale-95 cursor-pointer border-2 border-white/70 dark:border-teal-200/50"
            title="تثبيت التطبيق مباشرة على جهازك"
            aria-label="تثبيت التطبيق المباشر"
          >
            <Download className="h-6 w-6 text-white stroke-[2.5]" />
          </button>
        </div>
      )}

      {/* 3. Sidebar Button */}
      {variant === 'sidebar' && (
        <button
          type="button"
          onClick={handleTriggerInstall}
          className={`w-full flex items-center justify-between p-3 rounded-2xl bg-gradient-to-r from-amber-950/40 to-slate-900/90 hover:from-amber-900/60 hover:to-slate-800/90 text-white border border-amber-500/30 transition-all text-xs font-bold cursor-pointer group shadow-sm active:scale-95 ${className}`}
          title="تثبيت التطبيق مباشرة"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-black flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform">
              <Download className="w-4 h-4 text-slate-950" />
            </div>
            <div className="text-right">
              <p className="font-extrabold text-amber-200">تثبيت التطبيق</p>
              <p className="text-[10px] text-slate-400">تثبيت مباشر بدون متصفح</p>
            </div>
          </div>
          <Sparkles className="w-4 h-4 text-amber-400" />
        </button>
      )}

      {/* 4. In-App Banner */}
      {variant === 'banner' && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/30 via-slate-900/60 to-indigo-950/30 border border-amber-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-right">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
              <Download className="w-5 h-5 text-amber-300" />
            </div>
            <div className="space-y-0.5">
              <h4 className="text-xs font-black text-amber-200">تثبيت تطبيق The Way Center مباشرة</h4>
              <p className="text-[11px] text-slate-400">أضف التطبيق إلى سطح المكتب أو الشاشة الرئيسية بنقرة واحدة</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleTriggerInstall}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-950" />
            <span>تثبيت التطبيق</span>
          </button>
        </div>
      )}

      {/* Minimal non-blocking status toast (identical to Records) */}
      {toast &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            dir="rtl"
            role="status"
            className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[150] px-4 py-2.5 text-white text-xs font-bold rounded-2xl shadow-2xl border backdrop-blur-md pointer-events-none ${
              toast.tone === 'success'
                ? 'bg-emerald-900/95 border-emerald-400/50'
                : 'bg-slate-900/95 border-amber-400/40'
            }`}
          >
            {toast.text}
          </div>,
          document.body
        )}
    </>
  );
};
