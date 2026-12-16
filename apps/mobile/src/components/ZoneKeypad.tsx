import type { AgeZone } from '@mathquest/shared';

export interface ZoneKeypadProps {
  zone: AgeZone;
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
}

interface KeypadConfig {
  keys: readonly string[];
  submitLabel: string;
  columnsClass: string;
  buttonSizeClass: string;
  placeholder: string;
}

const KEYPAD_CONFIGS: Readonly<Record<AgeZone, KeypadConfig>> = {
  cilik: {
    keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '0', '⌫'],
    submitLabel: 'Jawab',
    columnsClass: 'grid-cols-3',
    buttonSizeClass: 'min-h-[56px] min-w-[56px] text-lg rounded-2xl',
    placeholder: 'Ketuk angka atau ketik jawaban...',
  },
  petualang: {
    keys: ['7', '8', '9', '/', '4', '5', '6', ',', '1', '2', '3', '-', '0', '⌫'],
    submitLabel: 'Kirim',
    columnsClass: 'grid-cols-4',
    buttonSizeClass: 'min-h-[48px] min-w-[48px] text-base rounded-xl',
    placeholder: 'Tulis angka, pecahan (1/2), atau desimal (0,5)...',
  },
  master: {
    keys: [
      '7', '8', '9', '/', '(', ')',
      '4', '5', '6', ',', 'x', 'y',
      '1', '2', '3', '-', '^', '√',
      '0', 'π', 'C', '⌫',
    ],
    submitLabel: 'Kirim',
    columnsClass: 'grid-cols-6',
    buttonSizeClass: 'min-h-[44px] min-w-[44px] text-sm rounded-lg',
    placeholder: 'Tulis jawaban aljabar, pecahan, atau angka...',
  },
};

/**
 * Adaptive mathematical keypad for `cilik` (large >=56dp tiles), `petualang`
 * (fractions/decimals/negatives), and `master` (scientific variables & operators),
 * paired with a synced accessible text input.
 */
export function ZoneKeypad({
  zone,
  value,
  onChange,
  onSubmit,
  disabled = false,
}: ZoneKeypadProps) {
  const config = KEYPAD_CONFIGS[zone];

  function handleKeyPress(key: string) {
    if (disabled) return;
    if (key === '⌫') {
      onChange(value.slice(0, -1));
      return;
    }
    if (key === 'C') {
      onChange('');
      return;
    }
    onChange(`${value}${key}`);
  }

  return (
    <div
      data-testid="zone-keypad"
      data-zone={zone}
      className="flex flex-col gap-3 rounded-xl border border-mq-border bg-mq-surface-2/60 p-3"
    >
      <div className="flex items-center gap-2">
        <input
          type="text"
          aria-label="Ketik jawaban"
          value={value}
          disabled={disabled}
          placeholder={config.placeholder}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !disabled) {
              event.preventDefault();
              onSubmit();
            }
          }}
          className={`flex-1 rounded-xl border border-mq-border bg-mq-surface px-3 py-2 font-mono text-base font-semibold text-mq-text focus:border-mq-primary focus:outline-none disabled:opacity-50 ${
            zone === 'cilik' ? 'min-h-[56px] text-lg' : 'min-h-[44px]'
          }`}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={onSubmit}
          className={`bg-mq-primary px-4 font-bold text-mq-primary-fg shadow-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${config.buttonSizeClass}`}
        >
          {config.submitLabel}
        </button>
      </div>

      <div className={`grid gap-2 ${config.columnsClass}`}>
        {config.keys.map((key) => {
          const isControl = key === '⌫' || key === 'C';
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              aria-label={
                key === '⌫'
                  ? 'Hapus satu karakter'
                  : key === 'C'
                    ? 'C'
                    : key
              }
              onClick={() => handleKeyPress(key)}
              className={`flex items-center justify-center border font-semibold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${config.buttonSizeClass} ${
                isControl
                  ? 'border-mq-border bg-mq-surface text-mq-muted hover:border-mq-primary'
                  : 'border-mq-border bg-mq-surface text-mq-text hover:border-mq-primary hover:bg-mq-surface-2'
              }`}
            >
              {key}
            </button>
          );
        })}
      </div>
    </div>
  );
}
