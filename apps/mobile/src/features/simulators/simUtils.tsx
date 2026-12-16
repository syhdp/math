import type { ReactNode } from 'react';
import type { AgeZone } from '@mathquest/shared';

export type SimulatorParams = Record<string, number | string | boolean>;

export interface SimulatorProps {
  params: SimulatorParams;
  zone: AgeZone;
  buttonMinClass: string;
  onInteract: (feedback?: string) => void;
}

/** Read a finite numeric parameter from `params` with a safe fallback. */
export function numParam(params: SimulatorParams, key: string, fallback: number): number {
  const raw = params[key];
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

/** Read a string parameter from `params` with a safe fallback. */
export function strParam(params: SimulatorParams, key: string, fallback: string): string {
  const raw = params[key];
  return typeof raw === 'string' && raw.length > 0 ? raw : fallback;
}

/** Read a boolean parameter from `params` with a safe fallback. */
export function boolParam(params: SimulatorParams, key: string, fallback: boolean): boolean {
  const raw = params[key];
  return typeof raw === 'boolean' ? raw : fallback;
}

/** Parse comma-separated numbers from a string parameter (e.g., `"20,35,25,20"`). */
export function numListParam(params: SimulatorParams, key: string, fallback: number[]): number[] {
  const raw = params[key];
  if (typeof raw !== 'string') return fallback;
  const parsed = raw
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
  return parsed.length > 0 ? parsed : fallback;
}

/** Clamp a number to `[min, max]`. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Greatest common divisor for positive/integer values. */
export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/** Least common multiple of two integers. */
export function lcm(a: number, b: number): number {
  const x = Math.abs(Math.round(a));
  const y = Math.abs(Math.round(b));
  if (x === 0 || y === 0) return 0;
  return Math.round((x * y) / gcd(x, y));
}

/** Format integer amount in Indonesian Rupiah style (`Rp50.000`). */
export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded).toLocaleString('id-ID');
  return rounded < 0 ? `-Rp${absFormatted}` : `Rp${absFormatted}`;
}

/** Zone-aware touch-friendly action button guaranteeing >=56dp in `cilik` zone. */
export function SimButton({
  buttonMinClass,
  active = false,
  disabled = false,
  onClick,
  ariaLabel,
  children,
}: {
  buttonMinClass: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  ariaLabel?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
      className={`inline-flex items-center justify-center rounded-xl border px-3 py-2 text-sm font-semibold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${buttonMinClass} ${
        active
          ? 'border-mq-primary bg-mq-primary text-mq-primary-fg'
          : 'border-mq-border bg-mq-surface-2 text-mq-text hover:border-mq-primary'
      }`}
    >
      {children}
    </button>
  );
}

/** Accessible labeled range slider for continuous exploration controls. */
export function SimSlider({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  zone,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  zone: AgeZone;
  onChange: (next: number) => void;
}) {
  const trackClass = zone === 'cilik' ? 'min-h-[56px]' : 'min-h-[44px]';
  return (
    <label htmlFor={id} className="flex flex-col gap-1 text-xs font-medium text-mq-text">
      <span className="flex items-center justify-between gap-2">
        <span>{label}</span>
        <span className="rounded-md bg-mq-surface-2 px-2 py-0.5 font-mono text-xs font-bold text-mq-primary">
          {Number.isInteger(value) ? value : value.toFixed(2)}
          {unit}
        </span>
      </span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`w-full cursor-pointer accent-mq-primary ${trackClass}`}
      />
    </label>
  );
}
