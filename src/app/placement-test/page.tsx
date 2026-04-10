"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import type { CefrLevel, PlacementQuestion, PlacementTest, Profile } from "@/types/database";
import {
  calculateCefrLevel,
  calculateTotalScore,
  getNextQuestion,
  getScoreBreakdown,
  type AnsweredQuestion,
} from "@/lib/cefr-scoring";
import questionsData from "@/data/placement-questions.json";

const TOTAL_QUESTIONS = 20;
const RETAKE_DAYS = 30;

const CEFR_COLORS: Record<CefrLevel, string> = {
  A1: "bg-cefr-a1",
  A2: "bg-cefr-a2",
  B1: "bg-cefr-b1",
  B2: "bg-cefr-b2",
  C1: "bg-cefr-c1",
  C2: "bg-cefr-c2",
};

const CEFR_LABELS: Record<CefrLevel, string> = {
  A1: "Beginner",
  A2: "Elementary",
  B1: "Intermediate",
  B2: "Upper Intermediate",
  C1: "Advanced",
  C2: "Proficient",
};

type TestPhase = "loading" | "existing" | "testing" | "results";

interface ExistingTest {
  cefrResult: CefrLevel;
  score: number;
  takenAt: string;
  expiresAt: string;
  daysUntilRetake: number;
}

export default function PlacementTestPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [phase, setPhase] = useState<TestPhase>("loading");
  const [existingTest, setExistingTest] = useState<ExistingTest | null>(null);

  // Test state
  const [answers, setAnswers] = useState<AnsweredQuestion[]>([]);
  const [currentQuestion, setCurrentQuestion] =
    useState<PlacementQuestion | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [fadeIn, setFadeIn] = useState(true);

  // Results state
  const [finalLevel, setFinalLevel] = useState<CefrLevel | null>(null);
  const [totalScore, setTotalScore] = useState(0);
  const [breakdown, setBreakdown] = useState<ReturnType<
    typeof getScoreBreakdown
  > | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const questionBank = questionsData as PlacementQuestion[];

  // Check for existing valid test
  useEffect(() => {
    const checkExistingTest = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data: tests } = await supabase
        .from("placement_tests")
        .select("*")
        .eq("user_id", user.id)
        .order("taken_at", { ascending: false })
        .limit(1) as { data: PlacementTest[] | null };

      if (tests && tests.length > 0) {
        const latestTest = tests[0];
        const expiresAt = new Date(latestTest.expires_at);
        const now = new Date();

        if (expiresAt > now) {
          const diffMs = expiresAt.getTime() - now.getTime();
          const daysUntilRetake = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

          setExistingTest({
            cefrResult: latestTest.cefr_result,
            score: latestTest.score,
            takenAt: latestTest.taken_at,
            expiresAt: latestTest.expires_at,
            daysUntilRetake,
          });
          setPhase("existing");
          return;
        }
      }

      // No valid test — start fresh
      startTest();
    };

    checkExistingTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startTest = useCallback(() => {
    const firstQuestion = getNextQuestion([], questionBank);
    if (firstQuestion) {
      setCurrentQuestion(firstQuestion);
      setAnswers([]);
      setElapsedSeconds(0);
      setPhase("testing");
      setFadeIn(true);

      // Start timer
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
  }, [questionBank]);

  // Cleanup timer
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSelectOption = async (optionIndex: number) => {
    if (showFeedback || !currentQuestion) return;

    setSelectedOption(optionIndex);
    setShowFeedback(true);

    const isCorrect = optionIndex === currentQuestion.correct_index;
    const adaptiveLevel = currentQuestion.cefr_level;

    const newAnswer: AnsweredQuestion = {
      question: currentQuestion,
      selectedIndex: optionIndex,
      isCorrect,
      adaptiveLevel,
    };

    const updatedAnswers = [...answers, newAnswer];
    setAnswers(updatedAnswers);

    // Wait for feedback flash
    setTimeout(() => {
      setShowFeedback(false);
      setSelectedOption(null);

      if (updatedAnswers.length >= TOTAL_QUESTIONS) {
        // Test complete
        finishTest(updatedAnswers);
      } else {
        // Fade out, get next question, fade in
        setFadeIn(false);
        setTimeout(() => {
          const nextQ = getNextQuestion(updatedAnswers, questionBank);
          if (nextQ) {
            setCurrentQuestion(nextQ);
            setFadeIn(true);
          } else {
            finishTest(updatedAnswers);
          }
        }, 200);
      }
    }, 300);
  };

  const finishTest = async (finalAnswers: AnsweredQuestion[]) => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    const level = calculateCefrLevel(finalAnswers);
    const score = calculateTotalScore(finalAnswers);
    const scoreBreakdown = getScoreBreakdown(finalAnswers);

    setFinalLevel(level);
    setTotalScore(score);
    setBreakdown(scoreBreakdown);
    setPhase("results");

    // Save to Supabase
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const now = new Date();
      const expiresAt = new Date(now);
      expiresAt.setDate(expiresAt.getDate() + RETAKE_DAYS);

      // Save placement test
      const insertData: Omit<PlacementTest, "id"> = {
        user_id: user.id,
        score,
        cefr_result: level,
        answers: Object.fromEntries(
          finalAnswers.map((a, i) => [
            String(i),
            {
              question: a.question.question,
              cefrLevel: a.question.cefr_level,
              category: a.question.category,
              selectedIndex: a.selectedIndex,
              correctIndex: a.question.correct_index,
              isCorrect: a.isCorrect,
            },
          ])
        ),
        taken_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
      };
      await supabase
        .from("placement_tests")
        .insert(insertData as never);

      // Update profile CEFR level
      await supabase
        .from("profiles")
        .update({ cefr_level: level } as Partial<Profile> as never)
        .eq("user_id", user.id);
    }
  };

  // Loading state
  if (phase === "loading") {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-lg text-muted">Loading placement test...</p>
        </div>
      </div>
    );
  }

  // Existing valid test
  if (phase === "existing" && existingTest) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="w-full max-w-2xl bg-white rounded-2xl border border-border p-8 text-center">
          <h1 className="text-3xl font-bold text-foreground">
            Your Placement Result
          </h1>
          <p className="mt-2 text-base text-muted">
            You took this test on{" "}
            {new Date(existingTest.takenAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>

          {/* Level Badge */}
          <div className="mt-8 flex flex-col items-center gap-3">
            <div
              className={`w-24 h-24 ${CEFR_COLORS[existingTest.cefrResult]} rounded-2xl flex items-center justify-center`}
            >
              <span className="text-3xl font-bold text-white">
                {existingTest.cefrResult}
              </span>
            </div>
            <p className="text-xl font-semibold text-foreground">
              {CEFR_LABELS[existingTest.cefrResult]}
            </p>
            <p className="text-base text-muted">
              Score: {existingTest.score}%
            </p>
          </div>

          {/* Retake countdown */}
          <div className="mt-8 p-4 bg-gray-50 rounded-xl">
            <p className="text-base text-muted">
              You can retake the test in{" "}
              <span className="font-semibold text-foreground">
                {existingTest.daysUntilRetake} day
                {existingTest.daysUntilRetake !== 1 ? "s" : ""}
              </span>
            </p>
          </div>

          <button
            onClick={() => router.push("/members")}
            className="mt-8 inline-flex items-center justify-center px-8 py-4 bg-primary text-white text-lg font-semibold rounded-xl hover:bg-primary-hover transition-colors"
          >
            Go to Members
          </button>
        </div>
      </div>
    );
  }

  // Active test
  if (phase === "testing" && currentQuestion) {
    const questionNumber = answers.length + 1;
    const progressPercent = (answers.length / TOTAL_QUESTIONS) * 100;

    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="w-full max-w-2xl">
          {/* Header: progress + timer */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-base font-semibold text-foreground">
              Question {questionNumber} of {TOTAL_QUESTIONS}
            </span>
            <span className="text-base text-muted font-mono">
              {formatTime(elapsedSeconds)}
            </span>
          </div>

          {/* Progress bar */}
          <div className="h-2 bg-gray-100 rounded-full mb-8 overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Question card */}
          <div
            className={`bg-white rounded-2xl border border-border p-8 transition-opacity duration-200 ${
              fadeIn ? "opacity-100" : "opacity-0"
            }`}
          >
            {/* Level indicator */}
            <div className="flex items-center gap-2 mb-6">
              <span
                className={`w-2.5 h-2.5 rounded-full ${CEFR_COLORS[currentQuestion.cefr_level]}`}
              />
              <span className="text-sm font-medium text-muted uppercase tracking-wide">
                {currentQuestion.category}
              </span>
            </div>

            {/* Question text */}
            <h2 className="text-xl font-semibold text-foreground leading-relaxed mb-8">
              {currentQuestion.question}
            </h2>

            {/* Options: 2x2 grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {currentQuestion.options.map((option, index) => {
                let buttonStyle =
                  "bg-white border border-border text-foreground hover:bg-gray-50";

                if (showFeedback && selectedOption === index) {
                  if (index === currentQuestion.correct_index) {
                    buttonStyle =
                      "bg-green-50 border-2 border-green-500 text-green-800";
                  } else {
                    buttonStyle =
                      "bg-red-50 border-2 border-red-500 text-red-800";
                  }
                } else if (
                  showFeedback &&
                  index === currentQuestion.correct_index
                ) {
                  buttonStyle =
                    "bg-green-50 border-2 border-green-500 text-green-800";
                }

                return (
                  <button
                    key={index}
                    onClick={() => handleSelectOption(index)}
                    disabled={showFeedback}
                    className={`py-4 px-6 rounded-xl text-base font-medium text-left transition-all duration-150 cursor-pointer disabled:cursor-default ${buttonStyle}`}
                  >
                    <span className="text-muted mr-3 font-semibold">
                      {String.fromCharCode(65 + index)}.
                    </span>
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Results screen
  if (phase === "results" && finalLevel && breakdown) {
    const CEFR_ORDER: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-2xl bg-white rounded-2xl border border-border p-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-foreground">
              Test Complete!
            </h1>
            <p className="mt-2 text-base text-muted">
              Here are your results based on {TOTAL_QUESTIONS} questions
            </p>

            {/* Time taken */}
            <p className="mt-1 text-base text-muted">
              Time: {formatTime(elapsedSeconds)}
            </p>

            {/* Level Badge */}
            <div className="mt-8 flex flex-col items-center gap-3">
              <div
                className={`w-28 h-28 ${CEFR_COLORS[finalLevel]} rounded-2xl flex items-center justify-center shadow-lg`}
              >
                <span className="text-4xl font-bold text-white">
                  {finalLevel}
                </span>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {CEFR_LABELS[finalLevel]}
              </p>
              <p className="text-lg text-muted">
                Overall score:{" "}
                <span className="font-semibold text-foreground">
                  {totalScore}%
                </span>
              </p>
            </div>
          </div>

          {/* Score breakdown */}
          <div className="mt-10">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Score Breakdown by Level
            </h3>
            <div className="space-y-3">
              {CEFR_ORDER.map((level) => {
                const stats = breakdown[level];
                if (stats.total === 0) return null;
                return (
                  <div key={level} className="flex items-center gap-4">
                    <div className="flex items-center gap-2 w-20">
                      <span
                        className={`w-3 h-3 rounded-full ${CEFR_COLORS[level]}`}
                      />
                      <span className="text-base font-semibold text-foreground">
                        {level}
                      </span>
                    </div>
                    <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${CEFR_COLORS[level]}`}
                        style={{ width: `${stats.percentage}%` }}
                      />
                    </div>
                    <span className="text-base text-muted w-24 text-right">
                      {stats.correct}/{stats.total} ({stats.percentage}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action button */}
          <div className="mt-10 text-center">
            <button
              onClick={() => router.push("/members")}
              className="inline-flex items-center justify-center px-10 py-4 bg-primary text-white text-lg font-semibold rounded-xl hover:bg-primary-hover transition-colors shadow-lg shadow-primary/25"
            >
              Go to Members
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
