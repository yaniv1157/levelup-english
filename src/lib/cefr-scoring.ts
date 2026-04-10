import type { CefrLevel, PlacementQuestion } from "@/types/database";

const CEFR_ORDER: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

const CEFR_INDEX: Record<CefrLevel, number> = {
  A1: 0,
  A2: 1,
  B1: 2,
  B2: 3,
  C1: 4,
  C2: 5,
};

export interface AnsweredQuestion {
  question: PlacementQuestion;
  selectedIndex: number;
  isCorrect: boolean;
  adaptiveLevel: CefrLevel;
}

/**
 * Determines the next adaptive level based on performance.
 * If correct → move up one level (max C2).
 * If wrong → move down one level (min A1).
 */
export const getAdaptiveLevel = (
  correctCount: number,
  wrongCount: number,
  currentLevel: CefrLevel
): CefrLevel => {
  const currentIndex = CEFR_INDEX[currentLevel];

  if (correctCount > wrongCount) {
    // Move up
    const nextIndex = Math.min(currentIndex + 1, CEFR_ORDER.length - 1);
    return CEFR_ORDER[nextIndex];
  } else if (wrongCount > correctCount) {
    // Move down
    const nextIndex = Math.max(currentIndex - 1, 0);
    return CEFR_ORDER[nextIndex];
  }

  return currentLevel;
};

/**
 * Selects the next question from the bank, targeting the adaptive level.
 * Avoids questions that have already been answered.
 * Falls back to adjacent levels if no questions remain at the target level.
 */
export const getNextQuestion = (
  answeredQuestions: AnsweredQuestion[],
  questionBank: PlacementQuestion[]
): PlacementQuestion | null => {
  const answeredSet = new Set(
    answeredQuestions.map((aq) => aq.question.question)
  );

  // Determine target level
  let targetLevel: CefrLevel = "B1"; // Starting level

  if (answeredQuestions.length > 0) {
    const lastAnswer = answeredQuestions[answeredQuestions.length - 1];
    const currentIndex = CEFR_INDEX[lastAnswer.adaptiveLevel];

    if (lastAnswer.isCorrect) {
      const nextIndex = Math.min(currentIndex + 1, CEFR_ORDER.length - 1);
      targetLevel = CEFR_ORDER[nextIndex];
    } else {
      const nextIndex = Math.max(currentIndex - 1, 0);
      targetLevel = CEFR_ORDER[nextIndex];
    }
  }

  // Try to find a question at the target level
  const available = questionBank.filter(
    (q) => !answeredSet.has(q.question) && q.cefr_level === targetLevel
  );

  if (available.length > 0) {
    // Pick a random question from available ones at this level
    const randomIndex = Math.floor(Math.random() * available.length);
    return available[randomIndex];
  }

  // Fallback: search adjacent levels (expanding outward)
  const targetIndex = CEFR_INDEX[targetLevel];
  for (let offset = 1; offset < CEFR_ORDER.length; offset++) {
    for (const direction of [1, -1]) {
      const searchIndex = targetIndex + offset * direction;
      if (searchIndex >= 0 && searchIndex < CEFR_ORDER.length) {
        const searchLevel = CEFR_ORDER[searchIndex];
        const fallbackAvailable = questionBank.filter(
          (q) => !answeredSet.has(q.question) && q.cefr_level === searchLevel
        );
        if (fallbackAvailable.length > 0) {
          const randomIndex = Math.floor(
            Math.random() * fallbackAvailable.length
          );
          return fallbackAvailable[randomIndex];
        }
      }
    }
  }

  return null;
};

/**
 * Calculates the final CEFR level from answered questions.
 * Returns the highest level where the user scored >= 60% of attempted questions.
 */
export const calculateCefrLevel = (answers: AnsweredQuestion[]): CefrLevel => {
  // Group answers by level
  const scoresByLevel: Record<CefrLevel, { correct: number; total: number }> = {
    A1: { correct: 0, total: 0 },
    A2: { correct: 0, total: 0 },
    B1: { correct: 0, total: 0 },
    B2: { correct: 0, total: 0 },
    C1: { correct: 0, total: 0 },
    C2: { correct: 0, total: 0 },
  };

  for (const answer of answers) {
    const level = answer.question.cefr_level;
    scoresByLevel[level].total++;
    if (answer.isCorrect) {
      scoresByLevel[level].correct++;
    }
  }

  // Find highest level with >= 60% accuracy (must have at least 1 question attempted)
  let finalLevel: CefrLevel = "A1";

  for (const level of CEFR_ORDER) {
    const stats = scoresByLevel[level];
    if (stats.total > 0) {
      const percentage = stats.correct / stats.total;
      if (percentage >= 0.6) {
        finalLevel = level;
      }
    }
  }

  return finalLevel;
};

/**
 * Calculates a total score percentage across all answers.
 */
export const calculateTotalScore = (answers: AnsweredQuestion[]): number => {
  if (answers.length === 0) return 0;
  const correct = answers.filter((a) => a.isCorrect).length;
  return Math.round((correct / answers.length) * 100);
};

/**
 * Returns score breakdown by CEFR level.
 */
export const getScoreBreakdown = (
  answers: AnsweredQuestion[]
): Record<CefrLevel, { correct: number; total: number; percentage: number }> => {
  const breakdown: Record<
    CefrLevel,
    { correct: number; total: number; percentage: number }
  > = {
    A1: { correct: 0, total: 0, percentage: 0 },
    A2: { correct: 0, total: 0, percentage: 0 },
    B1: { correct: 0, total: 0, percentage: 0 },
    B2: { correct: 0, total: 0, percentage: 0 },
    C1: { correct: 0, total: 0, percentage: 0 },
    C2: { correct: 0, total: 0, percentage: 0 },
  };

  for (const answer of answers) {
    const level = answer.question.cefr_level;
    breakdown[level].total++;
    if (answer.isCorrect) {
      breakdown[level].correct++;
    }
  }

  for (const level of CEFR_ORDER) {
    const stats = breakdown[level];
    stats.percentage =
      stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
  }

  return breakdown;
};
