import { describe, expect, it } from 'vitest';
import { CHAPTERS, TOPICS } from '@mathquest/curriculum';
import {
  evaluateAnswer,
  generateBossBattle,
  generateQuestion,
} from '../src/index.js';

const BAD_TOKENS = ['NaN', 'Infinity', 'undefined', '/ 0', '/0'];

function findCleanTextIssue(text: string): string | null {
  if (text.trim().length === 0) return 'empty text';
  for (const token of BAD_TOKENS) {
    if (text.includes(token)) return `contains "${token}" in "${text}"`;
  }
  return null;
}

function assertCleanText(text: string): void {
  const issue = findCleanTextIssue(text);
  if (issue) {
    throw new Error(issue);
  }
}

describe('@mathquest/math-engine procedural generators', () => {
  it('passes all invariants across 72 topics x 3 difficulties x 20 seeds (4,320 questions)', () => {
    let totalGenerated = 0;
    const issues: string[] = [];

    for (const topic of TOPICS) {
      for (const difficulty of [1, 2, 3] as const) {
        for (let seed = 1; seed <= 20; seed++) {
          const q = generateQuestion(topic.id, difficulty, seed);
          totalGenerated++;
          const tag = `${topic.id} d=${difficulty} s=${seed}`;

          if (q.topicId !== topic.id || q.difficulty !== difficulty) {
            issues.push(`${tag}: mismatched topicId/difficulty`);
          }

          for (const [label, value] of [
            ['prompt', q.prompt],
            ['correctAnswer', q.correctAnswer],
            ['explanation', q.explanation],
          ] as const) {
            const issue = findCleanTextIssue(value);
            if (issue) issues.push(`${tag} ${label}: ${issue}`);
          }

          if (q.hints.length !== 3) {
            issues.push(`${tag}: hints length ${q.hints.length} !== 3`);
          } else {
            q.hints.forEach((hint, idx) => {
              const issue = findCleanTextIssue(hint);
              if (issue) issues.push(`${tag} hint[${idx}]: ${issue}`);
            });
          }

          if (q.choices) {
            if (q.choices.length < 3) {
              issues.push(`${tag}: choices length ${q.choices.length} < 3`);
            }
            if (new Set(q.choices).size !== q.choices.length) {
              issues.push(`${tag}: duplicate choices`);
            }
            if (!q.choices.includes(q.correctAnswer)) {
              issues.push(`${tag}: choices missing correctAnswer "${q.correctAnswer}"`);
            }
            for (const choice of q.choices) {
              const issue = findCleanTextIssue(choice);
              if (issue) issues.push(`${tag} choice: ${issue}`);
            }
          }

          if (q.distractorFeedback) {
            for (const [wrongChoice, feedback] of Object.entries(q.distractorFeedback)) {
              if (!q.choices || !q.choices.includes(wrongChoice)) {
                issues.push(`${tag}: distractor key "${wrongChoice}" not in choices`);
              }
              if (wrongChoice === q.correctAnswer) {
                issues.push(`${tag}: distractor key equals correctAnswer`);
              }
              const issue = findCleanTextIssue(feedback);
              if (issue) issues.push(`${tag} distractorFeedback: ${issue}`);
            }
          }

          if (!evaluateAnswer(q, q.correctAnswer).isCorrect) {
            issues.push(`${tag}: evaluateAnswer failed for exact correctAnswer`);
          }
          if (!evaluateAnswer(q, `  ${q.correctAnswer}  `).isCorrect) {
            issues.push(`${tag}: evaluateAnswer failed for trimmed whitespace`);
          }
          if (/^-?\d+\.\d+$/.test(q.correctAnswer)) {
            const commaVariant = q.correctAnswer.replace('.', ',');
            if (!evaluateAnswer(q, commaVariant).isCorrect) {
              issues.push(`${tag}: evaluateAnswer failed for comma-decimal "${commaVariant}"`);
            }
          }
        }
      }
    }

    expect(issues).toEqual([]);
    expect(totalGenerated).toBe(4320);
  });

  it('is strictly deterministic for identical (topicId, difficulty, seed)', () => {
    for (const topic of TOPICS.slice(0, 12)) {
      const a = generateQuestion(topic.id, 2, 777);
      const b = generateQuestion(topic.id, 2, 777);
      expect(a).toEqual(b);
    }
  });

  it('diagnoses distractors via evaluateAnswer', () => {
    const q = generateQuestion('w3-c1-t3', 1, 5);
    expect(q.distractorFeedback).toBeDefined();
    const entries = Object.entries(q.distractorFeedback ?? {});
    expect(entries.length).toBeGreaterThan(0);
    const [wrongChoice, expectedMessage] = entries[0];
    const result = evaluateAnswer(q, wrongChoice);
    expect(result.isCorrect).toBe(false);
    expect(result.diagnosticMessage).toBe(expectedMessage);
  });

  it('generates 5-question Boss Battles with at least 1 word problem for all 24 chapters', () => {
    for (const chapter of CHAPTERS) {
      const battle = generateBossBattle(chapter.id, 42);
      expect(battle).toHaveLength(5);
      const wordProblems = battle.filter((q) => q.isWordProblem === true);
      expect(wordProblems.length).toBeGreaterThanOrEqual(1);

      for (const q of battle) {
        assertCleanText(q.prompt);
        assertCleanText(q.correctAnswer);
        expect(q.hints).toHaveLength(3);
        expect(evaluateAnswer(q, q.correctAnswer).isCorrect).toBe(true);
      }
    }
  });

  it('uses pairwise distinct digits in w2-c1-t1 place-value numbers across seeds', () => {
    for (const difficulty of [1, 2, 3] as const) {
      for (let seed = 1; seed <= 50; seed++) {
        const q = generateQuestion('w2-c1-t1', difficulty, seed);
        const rawNumber = (q.promptKatex ?? '').replace(/[$.,\s]/g, '');
        expect(rawNumber).toMatch(/^\d{3,4}$/);
        const digits = rawNumber.split('');
        expect(new Set(digits).size).toBe(digits.length);
      }
    }
  });

  it('accepts coordinate tuples without spaces while preserving comma-decimal normalization', () => {
    const base = generateQuestion('w8-c2-t3', 1, 1);
    expect(base.correctAnswer).toMatch(/^\(-?\d+,\s*-?\d+\)$/);
    const noSpaceCoord = base.correctAnswer.replace(/\s+/g, '');
    expect(evaluateAnswer(base, noSpaceCoord).isCorrect).toBe(true);

    const coordQuestion = { ...base, correctAnswer: '(7, 3)' };
    expect(evaluateAnswer(coordQuestion, '(7,3)').isCorrect).toBe(true);
    expect(evaluateAnswer(coordQuestion, ' ( 7 , 3 ) ').isCorrect).toBe(true);
    expect(evaluateAnswer(coordQuestion, '(7, 4)').isCorrect).toBe(false);

    const decimalQuestion = { ...base, correctAnswer: '0.5' };
    expect(evaluateAnswer(decimalQuestion, '0,5').isCorrect).toBe(true);
    expect(evaluateAnswer({ ...base, correctAnswer: '-2.75' }, '-2,75').isCorrect).toBe(true);
  });

  it('always produces positive distance and speed for w10-c1-t2 word problems across seeds 1..30', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const battle = generateBossBattle('w10-c1', seed);
      const wordQuestion = battle.find(
        (q) => q.topicId === 'w10-c1-t2' && q.isWordProblem === true,
      );
      expect(wordQuestion).toBeDefined();
      if (!wordQuestion) continue;

      const speed = Number(wordQuestion.correctAnswer);
      expect(Number.isFinite(speed)).toBe(true);
      expect(speed).toBeGreaterThan(0);

      const kmMatches = Array.from(wordQuestion.prompt.matchAll(/adalah\s+(-?\d+)\s+km/g));
      expect(kmMatches).toHaveLength(2);
      for (const match of kmMatches) {
        expect(Number(match[1])).toBeGreaterThan(0);
      }
    }
  });
});
