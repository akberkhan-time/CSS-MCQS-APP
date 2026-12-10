import { useState, useEffect, useMemo, useCallback, useRef } from 'react';

function hashSeed(str) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)) >>> 0;
}

function createMulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(items, seedStr) {
  const arr = [...items];
  const rand = createMulberry32(hashSeed(seedStr));
  // Warm up generator 3 rounds so adjacent IDs diverge completely
  rand();
  rand();
  rand();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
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
    if (prefs?.shuffleOptions === false) return mapped;
    return seededShuffle(
      mapped,
      `${currentQuestion.id}::${currentIndex}::${subjectState?.sessionSeed || 0}`
    );
  }, [currentQuestion, currentIndex, prefs?.shuffleOptions, subjectState?.sessionSeed]);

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