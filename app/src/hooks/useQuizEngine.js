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
  const [pendingSelection, setPendingSelection] = useState(null);
  const autoNextTimerRef = useRef(null);

  useEffect(() => {
    setCurrentIndex(0);
    setPendingSelection(null);
  }, [questions]);

  useEffect(() => {
    setPendingSelection(null);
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
  const shouldRevealExplanation = isAnswered || Boolean(prefs?.showAnswer);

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

  const commitAnswer = useCallback(
    (origIdx) => {
      if (!currentQuestion || typeof origIdx !== 'number') return;
      const key = currentQuestion.answerKey || currentQuestion.id;
      recordAnswer(key, origIdx);
      setPendingSelection(null);

      if (
        prefs?.autoNext &&
        origIdx === currentQuestion.correctIndex &&
        currentIndex < questions.length - 1
      ) {
        if (autoNextTimerRef.current) clearTimeout(autoNextTimerRef.current);
        autoNextTimerRef.current = setTimeout(() => {
          setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1));
        }, 650);
      }
    },
    [currentQuestion, recordAnswer, prefs?.autoNext, currentIndex, questions.length]
  );

  const selectOption = useCallback(
    (origIdx) => {
      if (!currentQuestion || isAnswered) return;
      if (prefs?.instantCheck !== false) {
        commitAnswer(origIdx);
      } else {
        setPendingSelection(origIdx);
      }
    },
    [currentQuestion, isAnswered, prefs?.instantCheck, commitAnswer]
  );

  const commitPendingSelection = useCallback(() => {
    if (pendingSelection !== null) {
      commitAnswer(pendingSelection);
    }
  }, [pendingSelection, commitAnswer]);

  return {
    currentIndex,
    currentQuestion,
    displayedOptions,
    savedOrigIdx,
    pendingSelection,
    isAnswered,
    shouldRevealExplanation,
    goPrev,
    goNext,
    goToIndex,
    selectOption,
    commitPendingSelection
  };
}
