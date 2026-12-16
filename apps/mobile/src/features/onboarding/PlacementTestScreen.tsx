import { useEffect, useMemo, useState } from 'react';
import { WORLDS, getTopicById } from '@mathquest/curriculum';
import {
  evaluateAnswer,
  finalizePlacement,
  startPlacementTest,
  submitPlacementAnswer,
  type PlacementState,
} from '@mathquest/math-engine';
import type { PlacementResult, TopicProgress } from '@mathquest/shared';
import { KaTeXText } from '../../components/KaTeXText';
import { ttsService } from '../../services/tts';
import { localStore } from '../../storage/localStore';
import { useAppStore } from '../../store/useAppStore';
import { useZone } from '../../theme/ZoneProvider';
import { ZONE_LABELS, buildPlacementProgressRecords } from '../map/progressionRules';

export interface PlacementTestScreenProps {
  age: number;
  onComplete: (result: PlacementResult) => void;
  onCancel: () => void;
}

/**
 * Adaptive 8–12 question diagnostic placement flow that determines the learner's
 * starting World, marks mastered lower Worlds as `placed_out`, and flags weak
 * prerequisite topics as `remedial` ("Misi Tambal Fondasi").
 */
export function PlacementTestScreen({ age, onComplete, onCancel }: PlacementTestScreenProps) {
  const { zone, isCilik, buttonMinClass } = useZone();
  const session = useAppStore((state) => state.session);
  const profile = useAppStore((state) => state.profile);
  const ttsEnabled = useAppStore((state) => state.ttsEnabled);
  const loadUserData = useAppStore((state) => state.loadUserData);

  const [placementState, setPlacementState] = useState<PlacementState>(() =>
    startPlacementTest(age),
  );
  const [textAnswer, setTextAnswer] = useState('');
  const [finalResult, setFinalResult] = useState<PlacementResult | null>(null);
  const [pendingCompletedState, setPendingCompletedState] = useState<PlacementState | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const currentQuestion = placementState.currentQuestion;
  const activePrompt = currentQuestion?.question.prompt ?? '';

  useEffect(() => {
    if (!ttsEnabled || !isCilik || !activePrompt || finalResult || pendingCompletedState) return;
    void ttsService.speak(activePrompt.replace(/\$/g, ''), zone);
  }, [activePrompt, finalResult, isCilik, pendingCompletedState, ttsEnabled, zone]);

  const placedWorld = useMemo(() => {
    if (!finalResult) return undefined;
    return WORLDS.find((w) => w.order === finalResult.targetWorldNumber);
  }, [finalResult]);

  async function persistPlacementCompletion(completedState: PlacementState) {
    setIsSaving(true);
    setSaveError(null);
    try {
      const result = finalizePlacement(completedState);
      const userId = session?.userId ?? profile?.userId ?? 'local-learner';
      const records = buildPlacementProgressRecords(userId, result);
      await localStore.bulkUpsertTopicProgress(records);

      if (session) {
        await loadUserData(session);
      } else {
        const merged: Record<string, TopicProgress> = { ...useAppStore.getState().progressMap };
        for (const rec of records) {
          merged[rec.topicId] = rec;
        }
        useAppStore.setState({ progressMap: merged });
      }

      setPlacementState(completedState);
      setPendingCompletedState(null);
      setTextAnswer('');
      setFinalResult(result);
    } catch {
      setPendingCompletedState(completedState);
      setSaveError(
        'Gagal menyimpan hasil tes penempatan. Periksa penyimpanan lokal lalu coba simpan ulang.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAnswer(rawAnswer: string) {
    if (isSaving || !currentQuestion || finalResult || pendingCompletedState) return;
    const evaluation = evaluateAnswer(currentQuestion.question, rawAnswer);
    const nextState = submitPlacementAnswer(placementState, evaluation.isCorrect);

    if (!nextState.isComplete && nextState.currentQuestion) {
      setPlacementState(nextState);
      setTextAnswer('');
      setSaveError(null);
      return;
    }

    setPendingCompletedState(nextState);
    await persistPlacementCompletion(nextState);
  }

  if (finalResult) {
    const remedialTitles = finalResult.remedialTopicIds.map(
      (id) => getTopicById(id)?.title ?? id,
    );

    return (
      <section className="mx-auto flex max-w-2xl flex-col gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full bg-mq-surface-2 px-3 py-1 text-xs font-semibold text-mq-primary">
            {ZONE_LABELS[finalResult.recommendedZone].name}
          </span>
          <span className="text-xs text-mq-muted">Penempatan Selesai</span>
        </div>

        <h1 className="text-2xl font-bold text-mq-text">Hasil Tes Penempatan</h1>
        <p className="text-sm text-mq-muted">
          Titik awal yang direkomendasikan:{' '}
          <strong className="text-mq-text">
            {placedWorld ? placedWorld.title : `Dunia ${finalResult.targetWorldNumber}`}
          </strong>
          .
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-mq-card border border-mq-border bg-mq-surface-2 p-4">
            <p className="text-xs font-medium text-mq-muted">Dikuasai (Penempatan)</p>
            <p className="mt-1 text-xl font-bold text-mq-text">
              {finalResult.placedOutTopicIds.length} topik
            </p>
          </div>
          <div className="rounded-mq-card border border-mq-border bg-mq-surface-2 p-4">
            <p className="text-xs font-medium text-mq-muted">Misi Tambal Fondasi</p>
            <p className="mt-1 text-xl font-bold text-mq-text">
              {finalResult.remedialTopicIds.length} topik
            </p>
          </div>
        </div>

        {remedialTitles.length > 0 && (
          <div
            data-testid="placement-remedial-summary"
            className="rounded-mq-card border border-mq-border bg-mq-surface-2 p-4"
          >
            <h2 className="text-sm font-bold text-mq-text">Misi Tambal Fondasi</h2>
            <p className="mt-1 text-xs text-mq-muted">
              Topik prasyarat berikut disarankan untuk diperkuat lebih dulu:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-mq-text">
              {remedialTitles.map((title) => (
                <li key={title}>{title}</li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="button"
          onClick={() => onComplete(finalResult)}
          className={`mt-2 rounded-xl bg-mq-primary px-5 py-3 font-semibold text-mq-primary-fg ${buttonMinClass}`}
        >
          Lanjut ke Peta Dunia
        </button>
      </section>
    );
  }

  if (pendingCompletedState && saveError) {
    return (
      <section className="mx-auto flex max-w-2xl flex-col gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-6 shadow-sm">
        <span className="w-fit rounded-full bg-mq-surface-2 px-3 py-1 text-xs font-semibold text-mq-primary">
          Tes Penempatan Selesai
        </span>
        <h1 className="text-xl font-bold text-mq-text">Penyimpanan Hasil Tertunda</h1>
        <p
          role="alert"
          className="rounded-xl border border-mq-border bg-mq-surface-2 p-4 text-sm font-medium text-mq-text"
        >
          {saveError}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={onCancel}
            className={`rounded-xl border border-mq-border px-4 py-2 text-sm font-medium text-mq-muted hover:text-mq-text ${buttonMinClass}`}
          >
            Kembali
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void persistPlacementCompletion(pendingCompletedState)}
            className={`rounded-xl bg-mq-primary px-5 py-3 font-semibold text-mq-primary-fg ${buttonMinClass}`}
          >
            {isSaving ? 'Menyimpan...' : 'Coba Simpan Ulang'}
          </button>
        </div>
      </section>
    );
  }

  const questionObj = currentQuestion?.question;
  const choices = questionObj?.choices ?? [];

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-mq-primary">
          Soal {placementState.questionIndex + 1} dari {placementState.maxQuestions}
        </span>
        {currentQuestion && (
          <span className="rounded-full bg-mq-surface-2 px-3 py-1 text-xs font-medium text-mq-muted">
            Menjelajahi Dunia {currentQuestion.worldOrder}
          </span>
        )}
      </div>

      <h1 className="text-xl font-bold text-mq-text">Tes Penempatan Adaptif</h1>

      {questionObj && (
        <div className="rounded-mq-card border border-mq-border bg-mq-surface-2 p-4">
          <p className="text-base font-medium text-mq-text">
            <KaTeXText text={questionObj.prompt} />
          </p>
          {questionObj.promptKatex && (
            <div className="mt-3 rounded-lg border border-mq-border bg-mq-surface px-4 py-2 text-center text-base font-semibold text-mq-text">
              <KaTeXText text={questionObj.promptKatex} />
            </div>
          )}
        </div>
      )}

      {choices.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {choices.map((choice) => (
            <button
              key={choice}
              type="button"
              data-testid="placement-choice"
              data-choice-value={choice}
              aria-label={choice.replace(/\$/g, '')}
              disabled={isSaving}
              onClick={() => void handleAnswer(choice)}
              className={`rounded-xl border border-mq-border bg-mq-surface px-4 py-3 text-left font-semibold text-mq-text transition hover:border-mq-primary hover:bg-mq-surface-2 ${buttonMinClass}`}
            >
              <KaTeXText text={choice} />
            </button>
          ))}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (textAnswer.trim()) {
              void handleAnswer(textAnswer);
            }
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={textAnswer}
            onChange={(e) => setTextAnswer(e.target.value)}
            placeholder="Ketik jawabanmu..."
            className="flex-1 rounded-xl border border-mq-border bg-mq-surface px-4 py-3 text-mq-text"
          />
          <button
            type="submit"
            disabled={isSaving || !textAnswer.trim()}
            className={`rounded-xl bg-mq-primary px-5 py-3 font-semibold text-mq-primary-fg ${buttonMinClass}`}
          >
            Kirim Jawaban
          </button>
        </form>
      )}

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onCancel}
          className={`rounded-xl border border-mq-border px-4 py-2 text-sm font-medium text-mq-muted hover:text-mq-text ${buttonMinClass}`}
        >
          Kembali
        </button>
        {isSaving && <span className="text-xs text-mq-muted">Menyimpan hasil penempatan...</span>}
      </div>
    </section>
  );
}
