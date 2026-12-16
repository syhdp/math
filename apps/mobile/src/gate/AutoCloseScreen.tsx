import { useCallback, useEffect, useRef, useState } from 'react';
import { App } from '@capacitor/app';
import { AlertTriangle, Copy, Download, Power, RefreshCw, WifiOff } from 'lucide-react';
import { useZone } from '../theme/ZoneProvider';
import type { GateReasonCode } from './startupGate';

export interface AutoCloseScreenProps {
  reasonCode: GateReasonCode;
  message: string;
  updateUrl?: string;
  onExitApp?: () => void;
}

const REASON_TITLES: Record<GateReasonCode, string> = {
  OFFLINE_REQUIRED: 'Koneksi Internet Diperlukan',
  VERSION_OUTDATED: 'Pembaruan Aplikasi Diperlukan',
  MAINTENANCE: 'Aplikasi Sedang Pemeliharaan',
  AUTH_REVOKED: 'Sesi Akun Tidak Berlaku',
  LOGIN_MAX_RETRIES: 'Batas Percobaan Masuk Tercapai',
};

function defaultExitApp(): void {
  try {
    void Promise.resolve(App.exitApp()).catch(() => {
      if (typeof window !== 'undefined') {
        window.close();
      }
    });
  } catch {
    if (typeof window !== 'undefined') {
      window.close();
    }
  }
}

function renderReasonIcon(reasonCode: GateReasonCode) {
  switch (reasonCode) {
    case 'OFFLINE_REQUIRED':
      return <WifiOff className="h-8 w-8 text-amber-600" aria-hidden="true" />;
    case 'VERSION_OUTDATED':
      return <Download className="h-8 w-8 text-mq-primary" aria-hidden="true" />;
    case 'MAINTENANCE':
      return <RefreshCw className="h-8 w-8 text-amber-600" aria-hidden="true" />;
    case 'AUTH_REVOKED':
    case 'LOGIN_MAX_RETRIES':
      return <AlertTriangle className="h-8 w-8 text-rose-600" aria-hidden="true" />;
  }
}

/**
 * Friendly Auto-Close screen showing the exact Bahasa Indonesia reason, optional update actions,
 * and a countdown (3s default, 5s for `VERSION_OUTDATED` with `updateUrl`) before invoking `App.exitApp()`.
 */
export function AutoCloseScreen({
  reasonCode,
  message,
  updateUrl,
  onExitApp,
}: AutoCloseScreenProps) {
  const { buttonMinClass } = useZone();
  const trimmedUpdateUrl = updateUrl?.trim() ?? '';
  const hasUpdateUrl = trimmedUpdateUrl.length > 0;
  const initialSeconds = reasonCode === 'VERSION_OUTDATED' && hasUpdateUrl ? 5 : 3;

  const [secondsLeft, setSecondsLeft] = useState<number>(initialSeconds);
  const [copied, setCopied] = useState(false);
  const hasExitedRef = useRef(false);
  const exitHandlerRef = useRef(onExitApp);
  exitHandlerRef.current = onExitApp;

  const triggerExit = useCallback(() => {
    if (hasExitedRef.current) {
      return;
    }
    hasExitedRef.current = true;
    if (exitHandlerRef.current) {
      exitHandlerRef.current();
      return;
    }
    defaultExitApp();
  }, []);

  useEffect(() => {
    setSecondsLeft(initialSeconds);
    hasExitedRef.current = false;

    const intervalId = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => {
      clearInterval(intervalId);
    };
  }, [initialSeconds]);

  useEffect(() => {
    if (secondsLeft === 0) {
      triggerExit();
    }
  }, [secondsLeft, triggerExit]);

  const handleOpenUpdate = () => {
    if (!hasUpdateUrl || typeof window === 'undefined') {
      return;
    }
    window.open(trimmedUpdateUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCopyUrl = async () => {
    if (!hasUpdateUrl || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      return;
    }
    try {
      await navigator.clipboard.writeText(trimmedUpdateUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-mq-bg pt-safe pb-safe">
      <div className="flex w-full justify-center p-6">
        <section
          role="alertdialog"
        aria-labelledby="autoclose-title"
        aria-describedby="autoclose-message"
        className="w-full max-w-md rounded-mq-card border border-mq-border bg-mq-surface p-6 text-center shadow-lg"
      >
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-mq-surface-2">
          {renderReasonIcon(reasonCode)}
        </div>

        <h1 id="autoclose-title" className="text-xl font-bold text-mq-text">
          {REASON_TITLES[reasonCode]}
        </h1>

        <p id="autoclose-message" className="mt-3 text-sm leading-relaxed text-mq-muted">
          {message}
        </p>

        {hasUpdateUrl && (
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleOpenUpdate}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl bg-mq-primary px-4 py-2.5 text-sm font-semibold text-mq-primary-fg ${buttonMinClass}`}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Unduh Pembaruan
            </button>
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-2 text-sm font-medium text-mq-text ${buttonMinClass}`}
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              {copied ? 'Tautan Disalin' : 'Salin Tautan'}
            </button>
          </div>
        )}

        <p aria-live="polite" className="mt-5 text-xs font-medium text-mq-muted">
          Aplikasi akan tertutup otomatis dalam {secondsLeft} detik...
        </p>

        <button
          type="button"
          onClick={triggerExit}
          className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 ${buttonMinClass}`}
        >
          <Power className="h-4 w-4" aria-hidden="true" />
          Tutup Aplikasi Sekarang
        </button>
        </section>
      </div>
    </main>
  );
}
