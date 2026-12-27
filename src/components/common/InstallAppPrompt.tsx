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
    deferredPrompt?: BeforeInstallPromptEvent | null;
    onBeforeInstallPrompt?: ((e: BeforeInstallPromptEvent) => void) | null;
  }
}

export const InstallAppButton: React.FC<{
  className?: string;
  variant?: 'header' | 'icon' | 'floating' | 'sidebar' | 'banner';
}> = ({ className = '', variant = 'header' }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    typeof window !== 'undefined' ? window.deferredPrompt || null : null
  );
  const [justInstalled, setJustInstalled] = useState(false);
  const [installedToast, setInstalledToast] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const showInstalledNotice = useCallback(() => {
    setInstalledToast(true);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setInstalledToast(false);
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.removeItem('theway_installed');
    } catch {}

    const handleAppInstalled = () => {
      setJustInstalled(true);
      setDeferredPrompt(null);
      if (typeof window !== 'undefined') {
        window.deferredPrompt = null;
      }
      showInstalledNotice();
    };

    window.addEventListener('appinstalled', handleAppInstalled);

    if (typeof window !== 'undefined' && window.deferredPrompt) {
      setDeferredPrompt(window.deferredPrompt);
    }

    if (typeof window !== 'undefined') {
      window.onBeforeInstallPrompt = (e: BeforeInstallPromptEvent) => {
        setDeferredPrompt(e);
      };
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.deferredPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handleCustomPwaReady = (e: Event) => {
      const custom = e as CustomEvent<BeforeInstallPromptEvent>;
      if (custom.detail) {
        setDeferredPrompt(custom.detail);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('theway:pwa-ready', handleCustomPwaReady);

    return () => {
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('theway:pwa-ready', handleCustomPwaReady);
      if (typeof window !== 'undefined') {
        delete window.onBeforeInstallPrompt;
      }
    };
  }, [showInstalledNotice]);

  // Direct native browser install only — zero custom popups or copy-link dialogs
  const handleInstallClick = useCallback(async () => {
    let activePrompt =
      deferredPrompt || (typeof window !== 'undefined' ? window.deferredPrompt : null);

    if (!activePrompt) {
      activePrompt = await new Promise<BeforeInstallPromptEvent | null>((resolve) => {
        const timer = window.setTimeout(() => {
          window.removeEventListener('beforeinstallprompt', onPrompt);
          resolve(null);
        }, 400);

        const onPrompt = (e: Event) => {
          window.clearTimeout(timer);
          window.removeEventListener('beforeinstallprompt', onPrompt);
          resolve(e as BeforeInstallPromptEvent);
        };

        window.addEventListener('beforeinstallprompt', onPrompt, { once: true });
      });
    }

    if (activePrompt) {
      try {
        await activePrompt.prompt();
        const { outcome } = await activePrompt.userChoice;
        if (outcome === 'accepted') {
          setJustInstalled(true);
          showInstalledNotice();
        }
      } catch (err) {
        console.warn('Native install prompt failed:', err);
      } finally {
        setDeferredPrompt(null);
        if (typeof window !== 'undefined') {
          window.deferredPrompt = null;
        }
      }
    }
  }, [deferredPrompt, showInstalledNotice]);

  return (
    <>
      {/* 0. Compact Square Header Icon Button (exclusively next to Home icon in Header) */}
      {variant === 'icon' && (
        <button
          type="button"
          onClick={handleInstallClick}
          className={`h-8 w-8 sm:h-9 sm:w-9 lg:w-auto lg:px-2.5 rounded-xl flex items-center justify-center gap-1.5 bg-gradient-to-br from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white border border-emerald-300/90 shadow-md shadow-emerald-600/25 ring-2 ring-emerald-400/30 active:scale-95 transition-all cursor-pointer shrink-0 ${className}`}
          title={justInstalled ? 'تم تثبيت التطبيق على جهازك' : 'تثبيت التطبيق مباشرة على الجهاز'}
          aria-label="تثبيت التطبيق مباشرة"
        >
          <Download className="w-4 h-4 text-white stroke-[2.5] shrink-0" />
          <span className="hidden lg:inline text-xs font-black whitespace-nowrap">
            {justInstalled ? 'مثبّت' : 'تثبيت'}
          </span>
        </button>
      )}

      {/* 1. Header Button */}
      {variant === 'header' && (
        <button
          type="button"
          onClick={handleInstallClick}
          className={`bg-gradient-to-r from-amber-500 via-amber-600 to-orange-500 hover:from-amber-600 hover:via-amber-700 hover:to-orange-600 active:scale-95 text-white px-3 py-1.5 md:py-2 rounded-xl border border-amber-300/80 shadow-md shadow-amber-500/25 transition-all duration-200 flex items-center gap-1.5 sm:gap-2 text-xs md:text-sm font-black cursor-pointer select-none ${className}`}
          title="تثبيت التطبيق مباشرة على الجهاز"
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
            onClick={handleInstallClick}
            className="relative bg-gradient-to-tr from-emerald-600 via-teal-500 to-teal-400 hover:from-emerald-700 hover:via-teal-600 hover:to-teal-500 text-white w-12 h-12 sm:w-14 sm:h-14 rounded-2xl shadow-2xl shadow-teal-600/40 flex items-center justify-center transition-all duration-300 transform hover:scale-105 active:scale-95 cursor-pointer border-2 border-white/70 dark:border-teal-200/50"
            title="تثبيت التطبيق مباشرة على جهازك"
            aria-label="تثبيت التطبيق المباشر"
          >
            <Download className="h-6 w-6 text-white stroke-[2.5]" />
            <span className="absolute left-16 top-1/2 -translate-y-1/2 bg-slate-900/95 text-white text-xs font-bold py-1.5 px-3 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap shadow-xl pointer-events-none border border-teal-500/30 backdrop-blur-md">
              تثبيت التطبيق
            </span>
          </button>
        </div>
      )}

      {/* 3. Sidebar Button */}
      {variant === 'sidebar' && (
        <button
          type="button"
          onClick={handleInstallClick}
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
            onClick={handleInstallClick}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-950" />
            <span>تثبيت التطبيق</span>
          </button>
        </div>
      )}

      {/* Confirmation only after the OS actually finishes installing */}
      {installedToast &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            dir="rtl"
            role="status"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[150] flex items-center gap-2.5 px-4 py-2.5 bg-emerald-900/95 text-white text-xs font-bold rounded-2xl shadow-2xl border border-emerald-400/50 backdrop-blur-md"
          >
            <span>تم تثبيت تطبيق The Way بنجاح على جهازك</span>
          </div>,
          document.body
        )}
    </>
  );
};
