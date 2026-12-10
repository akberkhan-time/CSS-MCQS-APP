import { useState, useEffect, useMemo, useCallback, useRef } from 'react';

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle(items, seedStr) {
  const arr = [...items];
  let state = hashSeed(seedStr) || 1;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function useQuizEngine({ questions = [], subjectState, prefs, recordAnswer }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealedMap, setRevealedMap] = useState({});
  const autoNextTimerRef = useRef(null);

  useEffect(() => {
    setCurrentIndex(0);
  }, [questions]);

  useEffect(() => {
    if (!subjectState?.answers || Object.keys(subjectState.answers).length === 0) {
      setRevealedMap({});
    }
  }, [subjectState?.answers, subjectState?.sessionSeed]);

  useEffect(() => {
    if (autoNextTimerRef.current) {
      clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
  }, [currentIndex]);

  useEffect(() => {
    return () => {
      if (autoNextTimerRef.current) {
        clearTimeout(autoNextTimerRef.current);
      }
    };
  }, []);

  const currentQuestion =
    questions.length > 0
      ? questions[Math.min(currentIndex, questions.length - 1)]
      : null;

  const displayedOptions = useMemo(() => {
    if (!currentQuestion || !Array.isArray(currentQuestion.options)) return [];
    const mapped = currentQuestion.options.map((text, origIdx) => ({
      text,
      origIdx
    }));
    if (!prefs?.shuffleOptions) return mapped;
    return seededShuffle(
      mapped,
      `${currentQuestion.id}::${subjectState?.sessionSeed || 0}`
    );
  }, [currentQuestion, prefs?.shuffleOptions, subjectState?.sessionSeed]);

  const answerKey = currentQuestion ? currentQuestion.answerKey || currentQuestion.id : null;
  const savedRaw = answerKey ? subjectState?.answers?.[answerKey] : undefined;
  const savedOrigIdx = typeof savedRaw === 'number' ? savedRaw : null;

  const isAnswered = savedOrigIdx !== null;
  const instantCheckEnabled = prefs?.instantCheck !== false;
  const isManuallyRevealed = Boolean(answerKey && revealedMap[answerKey]);
  const shouldRevealExplanation =
    Boolean(prefs?.showAnswer) || (isAnswered && (instantCheckEnabled || isManuallyRevealed));

  const goPrev = useCallback(() => {
    setCurrentIndex((idx) => Math.max(0, idx - 1));
  }, []);

  const goNext = useCallback(() => {
    setCurrentIndex((idx) =>
      questions.length > 0 ? Math.min(questions.length - 1, idx + 1) : 0
    );
  }, [questions.length]);

  const goToIndex = useCallback(
    (idx) => {
      if (questions.length === 0) return;
      const clamped = Math.max(0, Math.min(questions.length - 1, Number(idx) || 0));
      setCurrentIndex(clamped);
    },
    [questions.length]
  );

  const selectOption = useCallback(
    (origIdx) => {
      if (!currentQuestion || typeof origIdx !== 'number') return;
      if (shouldRevealExplanation) return;

      const key = currentQuestion.answerKey || currentQuestion.id;
      recordAnswer(key, origIdx);

      const resolvedAutoNext =
        prefs?.autoNextMode || (prefs?.autoNext === true ? 'correct' : 'off');
      const isCorrect = origIdx === currentQuestion.correctIndex;
      const shouldAdvance =
        currentIndex < questions.length - 1 &&
        (resolvedAutoNext === 'always' || (resolvedAutoNext === 'correct' && isCorrect));

      if (shouldAdvance) {
        if (autoNextTimerRef.current) clearTimeout(autoNextTimerRef.current);
        const delayMs = instantCheckEnabled ? 950 : 650;
        autoNextTimerRef.current = setTimeout(() => {
          setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1));
        }, delayMs);
      }
    },
    [
      currentQuestion,
      shouldRevealExplanation,
      recordAnswer,
      prefs?.autoNextMode,
      prefs?.autoNext,
      instantCheckEnabled,
      currentIndex,
      questions.length
    ]
  );

  const revealCurrentQuestion = useCallback(() => {
    if (!answerKey) return;
    setRevealedMap((prev) => ({ ...prev, [answerKey]: true }));
  }, [answerKey]);

  return {
    currentIndex,
    currentQuestion,
    displayedOptions,
    savedOrigIdx,
    isAnswered,
    shouldRevealExplanation,
    goPrev,
    goNext,
    goToIndex,
    selectOption,
    revealCurrentQuestion
  };
}