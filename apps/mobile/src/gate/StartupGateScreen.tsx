import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { AppPolicy, AuthSession } from '@mathquest/shared';
import { Copy, KeyRound, Loader2, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { localStore } from '../storage/localStore';
import { useAppStore } from '../store/useAppStore';
import { useZone } from '../theme/ZoneProvider';
import { AutoCloseScreen } from './AutoCloseScreen';
import { createGateApiClient, GateApiError, type GateApiClient } from './gateApi';
import { evaluateStartupGate, type GateLocalStore, type GateReasonCode } from './startupGate';

const MAX_LOGIN_RETRIES = 5;

export interface StartupGateScreenProps {
  onAuthenticated: (session: AuthSession) => void;
  appVersionCode?: number;
  gateApi?: GateApiClient;
  store?: GateLocalStore;
  onExitApp?: () => void;
}

type GatePhase = 'checking' | 'auth' | 'auto-close';
type AuthTab = 'login' | 'register' | 'reset';

interface AutoCloseState {
  reasonCode: GateReasonCode;
  message: string;
  updateUrl?: string;
}

interface RecoveryModalState {
  code: string;
  mode: 'register' | 'reset';
  pendingSession?: AuthSession;
  usernameHint?: string;
}

function buildAuthSession(
  token: string,
  user: { userId: string; username: string; displayName: string },
): AuthSession {
  const nowIso = new Date().toISOString();
  return {
    token,
    userId: user.userId,
    username: user.username,
    displayName: user.displayName,
    activatedAt: nowIso,
    lastVerifiedAt: nowIso,
  };
}

function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

/**
 * Startup Gate container orchestrating launch policy evaluation, login/register/reset-password
 * flows, max-5 login retry protection, one-time recovery code confirmation, and Friendly Auto-Close.
 */
export function StartupGateScreen({
  onAuthenticated,
  appVersionCode = 1,
  gateApi,
  store,
  onExitApp,
}: StartupGateScreenProps) {
  const { buttonMinClass } = useZone();
  const api = useMemo(() => gateApi ?? createGateApiClient(), [gateApi]);
  const activeStore = store ?? localStore;

  const [phase, setPhase] = useState<GatePhase>('checking');
  const [policy, setPolicy] = useState<AppPolicy | null>(null);
  const [autoCloseState, setAutoCloseState] = useState<AutoCloseState | null>(null);

  const [tab, setTab] = useState<AuthTab>('login');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [failedLoginAttempts, setFailedLoginAttempts] = useState(0);

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [regUsername, setRegUsername] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regInviteCode, setRegInviteCode] = useState('');

  // Reset password fields
  const [resetUsername, setResetUsername] = useState('');
  const [resetRecoveryCode, setResetRecoveryCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');

  // One-time recovery code modal
  const [recoveryModal, setRecoveryModal] = useState<RecoveryModalState | null>(null);
  const [confirmingRecovery, setConfirmingRecovery] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const onAuthenticatedRef = useRef(onAuthenticated);
  onAuthenticatedRef.current = onAuthenticated;

  async function finalizeAuthentication(session: AuthSession): Promise<void> {
    await activeStore.saveSession(session);
    if (activeStore === localStore && typeof indexedDB !== 'undefined') {
      await useAppStore.getState().loadUserData(session);
    }
    onAuthenticatedRef.current(session);
  }

  useEffect(() => {
    let cancelled = false;

    async function runGate() {
      setPhase('checking');
      try {
        const decision = await evaluateStartupGate({
          localStore: activeStore,
          api,
          appVersionCode,
        });

        if (cancelled) {
          return;
        }

        if (decision.policy) {
          setPolicy(decision.policy);
        }

        if ((decision.outcome === 'ALLOW_ONLINE' || decision.outcome === 'ALLOW_OFFLINE') && decision.session) {
          if (activeStore === localStore && typeof indexedDB !== 'undefined') {
            await useAppStore.getState().loadUserData(decision.session);
          }
          if (!cancelled) {
            onAuthenticatedRef.current(decision.session);
          }
          return;
        }

        if (decision.outcome === 'AUTO_CLOSE') {
          setAutoCloseState({
            reasonCode: decision.reasonCode ?? 'OFFLINE_REQUIRED',
            message:
              decision.message ??
              'Aplikasi tidak dapat dilanjutkan saat ini. Silakan periksa koneksi atau versi aplikasi.',
            updateUrl: decision.updateUrl,
          });
          setPhase('auto-close');
          return;
        }

        setPhase('auth');
      } catch (error) {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          extractErrorMessage(
            error,
            'Gagal mengakses penyimpanan lokal perangkat. Silakan masuk kembali atau coba lagi.',
          ),
        );
        setPhase('auth');
      }
    }

    void runGate();

    return () => {
      cancelled = true;
    };
  }, [activeStore, api, appVersionCode]);

  const switchTab = (nextTab: AuthTab) => {
    setTab(nextTab);
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleLoginSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const identifier = loginIdentifier.trim();
    if (!identifier || !loginPassword) {
      setErrorMessage('Username/email dan kata sandi wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.login({ identifier, password: loginPassword });
      const session = buildAuthSession(response.token, response.user);
      await finalizeAuthentication(session);
    } catch (error) {
      const isTransientNetworkError =
        error instanceof GateApiError && (error.isNetworkError || error.isTimeout);

      if (isTransientNetworkError) {
        setErrorMessage(
          extractErrorMessage(error, 'Koneksi terganggu. Silakan periksa internet kamu dan coba lagi.'),
        );
        return;
      }

      const nextAttempts = failedLoginAttempts + 1;
      setFailedLoginAttempts(nextAttempts);

      if (nextAttempts >= MAX_LOGIN_RETRIES) {
        setAutoCloseState({
          reasonCode: 'LOGIN_MAX_RETRIES',
          message: `Kamu sudah gagal masuk sebanyak ${MAX_LOGIN_RETRIES} kali. Demi keamanan, aplikasi akan ditutup. Silakan coba lagi nanti.`,
        });
        setPhase('auto-close');
        return;
      }

      const remaining = MAX_LOGIN_RETRIES - nextAttempts;
      const baseMsg =
        error instanceof GateApiError
          ? error.message
          : extractErrorMessage(error, 'Username atau kata sandi salah.');
      setErrorMessage(`${baseMsg} (Sisa percobaan: ${remaining} dari ${MAX_LOGIN_RETRIES})`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const username = regUsername.trim().toLowerCase();
    const displayName = regDisplayName.trim();
    const email = regEmail.trim();
    const inviteCode = regInviteCode.trim();

    if (!username || !displayName || !regPassword) {
      setErrorMessage('Username, nama panggilan, dan kata sandi wajib diisi.');
      return;
    }

    if (policy?.requireInviteCode && !inviteCode) {
      setErrorMessage('Kode undangan wajib diisi untuk mendaftar.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.register({
        username,
        displayName,
        password: regPassword,
        ...(email ? { email } : {}),
        ...(policy?.requireInviteCode ? { inviteCode } : {}),
      });
      const pendingSession = buildAuthSession(response.token, response.user);
      setCopiedCode(false);
      setRecoveryError(null);
      setRecoveryModal({
        code: response.recoveryCode,
        mode: 'register',
        pendingSession,
      });
    } catch (error) {
      setErrorMessage(extractErrorMessage(error, 'Pendaftaran gagal. Silakan periksa data kamu.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const username = resetUsername.trim().toLowerCase();
    const recoveryCode = resetRecoveryCode.trim();

    if (!username || !recoveryCode || !resetNewPassword) {
      setErrorMessage('Username, kode pemulihan, dan kata sandi baru wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.resetPassword({
        username,
        recoveryCode,
        newPassword: resetNewPassword,
      });
      setCopiedCode(false);
      setRecoveryError(null);
      setRecoveryModal({
        code: response.newRecoveryCode,
        mode: 'reset',
        usernameHint: username,
      });
    } catch (error) {
      setErrorMessage(
        extractErrorMessage(error, 'Gagal mengatur ulang kata sandi. Periksa kode pemulihan kamu.'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRecoveryModal = async () => {
    if (!recoveryModal || confirmingRecovery) {
      return;
    }
    const current = recoveryModal;
    setRecoveryError(null);

    if (current.mode === 'register' && current.pendingSession) {
      setConfirmingRecovery(true);
      try {
        await finalizeAuthentication(current.pendingSession);
        setRecoveryModal(null);
      } catch (error) {
        setRecoveryError(
          extractErrorMessage(
            error,
            'Gagal menyimpan sesi akun ke penyimpanan lokal. Silakan coba lagi.',
          ),
        );
      } finally {
        setConfirmingRecovery(false);
      }
      return;
    }

    setRecoveryModal(null);
    setTab('login');
    if (current.usernameHint) {
      setLoginIdentifier(current.usernameHint);
    }
    setLoginPassword('');
    setResetRecoveryCode('');
    setResetNewPassword('');
    setErrorMessage(null);
    setInfoMessage('Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru.');
  };

  const handleCopyRecoveryCode = async () => {
    if (!recoveryModal || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      return;
    }
    try {
      await navigator.clipboard.writeText(recoveryModal.code);
      setCopiedCode(true);
    } catch {
      setCopiedCode(false);
    }
  };

  if (phase === 'auto-close' && autoCloseState) {
    return (
      <AutoCloseScreen
        reasonCode={autoCloseState.reasonCode}
        message={autoCloseState.message}
        updateUrl={autoCloseState.updateUrl}
        onExitApp={onExitApp}
      />
    );
  }

  if (phase === 'checking') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-mq-bg pt-safe pb-safe">
        <div className="flex w-full justify-center p-6">
          <section className="flex w-full max-w-sm flex-col items-center gap-3 rounded-mq-card border border-mq-border bg-mq-surface p-6 text-center shadow-sm">
            <Loader2 className="h-8 w-8 animate-spin text-mq-primary" aria-hidden="true" />
            <h1 className="text-lg font-bold text-mq-text">MathQuest ID</h1>
            <p className="text-sm text-mq-muted">Memeriksa akses & kebijakan aplikasi...</p>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-mq-bg pt-safe pb-safe">
      <div className="flex w-full justify-center p-4">
        <section className="w-full max-w-md rounded-mq-card border border-mq-border bg-mq-surface p-6 shadow-md">
        <header className="mb-5 text-center">
          <h1 className="text-2xl font-bold text-mq-text">MathQuest ID</h1>
          <p className="mt-1 text-sm text-mq-muted">
            Masuk atau daftar akun belajar untuk memulai petualangan matematika.
          </p>
        </header>

        <div role="tablist" aria-label="Menu Akun" className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-mq-surface-2 p-1">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            onClick={() => switchTab('login')}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${buttonMinClass} ${
              tab === 'login' ? 'bg-mq-primary text-mq-primary-fg shadow-sm' : 'text-mq-muted'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            onClick={() => switchTab('register')}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${buttonMinClass} ${
              tab === 'register' ? 'bg-mq-primary text-mq-primary-fg shadow-sm' : 'text-mq-muted'
            }`}
          >
            Daftar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'reset'}
            onClick={() => switchTab('reset')}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${buttonMinClass} ${
              tab === 'reset' ? 'bg-mq-primary text-mq-primary-fg shadow-sm' : 'text-mq-muted'
            }`}
          >
            Lupa Sandi
          </button>
        </div>

        {infoMessage && (
          <div role="status" className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-800">
            {infoMessage}
          </div>
        )}

        {errorMessage && (
          <div role="alert" className="mb-4 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-800">
            {errorMessage}
          </div>
        )}

        {tab === 'login' && (
          <form onSubmit={(e) => void handleLoginSubmit(e)} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-mq-text">
              Username atau Email
              <input
                type="text"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                placeholder="contoh: budi_pintar"
                autoComplete="username"
                className="rounded-xl border border-mq-border bg-mq-bg px-3 py-2.5 text-sm text-mq-text"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-mq-text">
              Kata Sandi
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                autoComplete="current-password"
                className="rounded-xl border border-mq-border bg-mq-bg px-3 py-2.5 text-sm text-mq-text"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className={`mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-mq-primary px-4 py-2.5 text-sm font-semibold text-mq-primary-fg disabled:opacity-60 ${buttonMinClass}`}
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Memproses...' : 'Masuk'}
            </button>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={(e) => void handleRegisterSubmit(e)} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-mq-text">
              Username
              <input
                type="text"
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                placeholder="huruf kecil, angka, titik, atau _"
                autoComplete="username"
                className="rounded-xl border border-mq-border bg-mq-bg px-3 py-2.5 text-sm text-mq-text"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-mq-text">
              Nama Panggilan
              <input
                type="text"
                value={regDisplayName}
                onChange={(e) => setRegDisplayName(e.target.value)}
                placeholder="Nama tampilan di petualangan"
                className="rounded-xl border border-mq-border bg-mq-bg px-3 py-2.5 text-sm text-mq-text"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-mq-text">
              Kata Sandi
              <input
                type="password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                autoComplete="new-password"
                className="rounded-xl border border-mq-border bg-mq-bg px-3 py-2.5 text-sm text-mq-text"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-mq-text">
              Email (Opsional)
              <input
                type="email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="email@contoh.id (boleh dikosongkan)"
                autoComplete="email"
                className="rounded-xl border border-mq-border bg-mq-bg px-3 py-2.5 text-sm text-mq-text"
              />
            </label>

            {policy?.requireInviteCode && (
              <label className="flex flex-col gap-1 text-xs font-medium text-mq-text">
                Kode Undangan
                <input
                  type="text"
                  value={regInviteCode}
                  onChange={(e) => setRegInviteCode(e.target.value)}
                  placeholder="Masukkan kode undangan kelas/sekolah"
                  className="rounded-xl border border-mq-border bg-mq-bg px-3 py-2.5 text-sm text-mq-text"
                />
              </label>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-mq-primary px-4 py-2.5 text-sm font-semibold text-mq-primary-fg disabled:opacity-60 ${buttonMinClass}`}
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Mendaftarkan...' : 'Daftar Akun'}
            </button>
          </form>
        )}

        {tab === 'reset' && (
          <form onSubmit={(e) => void handleResetSubmit(e)} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-mq-text">
              Username
              <input
                type="text"
                value={resetUsername}
                onChange={(e) => setResetUsername(e.target.value)}
                placeholder="Username akun kamu"
                autoComplete="username"
                className="rounded-xl border border-mq-border bg-mq-bg px-3 py-2.5 text-sm text-mq-text"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-mq-text">
              Kode Pemulihan
              <input
                type="text"
                value={resetRecoveryCode}
                onChange={(e) => setResetRecoveryCode(e.target.value)}
                placeholder="Contoh: MQ-XXXX-XXXX-XXXX"
                className="rounded-xl border border-mq-border bg-mq-bg px-3 py-2.5 text-sm text-mq-text"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-mq-text">
              Kata Sandi Baru
              <input
                type="password"
                value={resetNewPassword}
                onChange={(e) => setResetNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                autoComplete="new-password"
                className="rounded-xl border border-mq-border bg-mq-bg px-3 py-2.5 text-sm text-mq-text"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className={`mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-mq-primary px-4 py-2.5 text-sm font-semibold text-mq-primary-fg disabled:opacity-60 ${buttonMinClass}`}
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Memperbarui...' : 'Reset Kata Sandi'}
            </button>
          </form>
        )}
        </section>
      </div>

      {recoveryModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="recovery-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-sm rounded-mq-card border border-mq-border bg-mq-surface p-6 text-center shadow-xl">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-mq-surface-2">
              <ShieldCheck className="h-6 w-6 text-mq-accent" aria-hidden="true" />
            </div>

            <h2 id="recovery-modal-title" className="text-lg font-bold text-mq-text">
              Simpan Kode Pemulihan Kamu!
            </h2>

            <p className="mt-2 text-xs leading-relaxed text-mq-muted">
              Kode ini hanya ditampilkan <strong>satu kali</strong>. Catat atau simpan di tempat aman untuk memulihkan kata sandi jika suatu saat lupa.
            </p>

            <div
              data-testid="recovery-code-display"
              className="mt-4 rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-3 font-mono text-base font-bold tracking-wider text-mq-text select-all"
            >
              {recoveryModal.code}
            </div>

            <button
              type="button"
              disabled={confirmingRecovery}
              onClick={() => void handleCopyRecoveryCode()}
              className={`mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-mq-border bg-mq-bg px-4 py-2 text-xs font-semibold text-mq-text disabled:opacity-60 ${buttonMinClass}`}
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              {copiedCode ? 'Kode Disalin' : 'Salin Kode Pemulihan'}
            </button>

            {recoveryError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-rose-300 bg-rose-50 p-3 text-left text-xs text-rose-800"
              >
                {recoveryError}
              </div>
            )}

            <button
              type="button"
              disabled={confirmingRecovery}
              onClick={() => void handleConfirmRecoveryModal()}
              className={`mt-3 w-full rounded-xl bg-mq-primary px-4 py-2.5 text-sm font-semibold text-mq-primary-fg disabled:opacity-60 ${buttonMinClass}`}
            >
              {confirmingRecovery ? 'Menyimpan...' : 'Saya Sudah Simpan Kode'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
