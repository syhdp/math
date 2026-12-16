import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import type { AgeZone } from '@mathquest/shared';

export interface TtsSpeakPayload {
  text: string;
  lang: 'id-ID';
  rate: number;
}

export interface TtsAdapter {
  speak(payload: TtsSpeakPayload): Promise<void>;
  stop(): Promise<void>;
}

const DEFAULT_ADAPTER: TtsAdapter = {
  async speak({ text, lang, rate }) {
    try {
      if (Capacitor.isNativePlatform()) {
        await TextToSpeech.speak({
          text,
          lang,
          rate,
          pitch: 1.0,
          volume: 1.0,
          category: 'ambient',
        });
        return;
      }
    } catch {
      // Fall back to Web Speech API if native plugin fails
    }

    if (
      typeof window !== 'undefined' &&
      typeof window.speechSynthesis !== 'undefined' &&
      typeof window.speechSynthesis.speak === 'function'
    ) {
      try {
        window.speechSynthesis.cancel?.();
        if (typeof SpeechSynthesisUtterance !== 'undefined') {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = lang;
          utterance.rate = rate;
          window.speechSynthesis.speak(utterance);
        }
      } catch {
        // Safe no-op in headless or restricted browser environments
      }
    }
  },

  async stop() {
    try {
      if (Capacitor.isNativePlatform()) {
        await TextToSpeech.stop();
        return;
      }
    } catch {
      // Ignore native stop failure
    }

    if (
      typeof window !== 'undefined' &&
      typeof window.speechSynthesis !== 'undefined' &&
      typeof window.speechSynthesis.cancel === 'function'
    ) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Safe no-op
      }
    }
  },
};

let activeAdapter: TtsAdapter = DEFAULT_ADAPTER;

/** Override the TTS adapter (primarily for unit tests). */
export function setTtsAdapter(adapter: TtsAdapter): void {
  activeAdapter = adapter;
}

/** Restore the default Capacitor + Web Speech TTS adapter. */
export function resetTtsAdapter(): void {
  activeAdapter = DEFAULT_ADAPTER;
}

/**
 * Adaptive Indonesian (`id-ID`) Text-to-Speech service.
 * Auto-speaks in `cilik` zone; stays silent in `petualang`/`master` unless `{ force: true }`.
 */
export const ttsService = {
  async speak(
    text: string,
    zone: AgeZone,
    options?: { force?: boolean },
  ): Promise<void> {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (zone !== 'cilik' && options?.force !== true) return;

    const rate = zone === 'cilik' ? 0.92 : 1.0;
    try {
      await activeAdapter.speak({ text: trimmed, lang: 'id-ID', rate });
    } catch {
      // Never crash UI on TTS failure
    }
  },

  async stop(): Promise<void> {
    try {
      await activeAdapter.stop();
    } catch {
      // Safe no-op
    }
  },
};
