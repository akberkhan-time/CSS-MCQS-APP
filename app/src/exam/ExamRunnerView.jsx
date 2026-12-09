import React, { useState, useEffect, useCallback } from 'react';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Flag,
  CheckCircle2,
  X,
  FileText
} from 'lucide-react';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

function formatCountdown(secs) {
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function ExamRunnerView({
  session,
  onFinishExam,
  onCancelExam
}) {
  const questions = session?.questions || [];
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(session?.durationSeconds || 1200);

  const submitExam = useCallback(() => {
    let correctCount = 0;
    let wrongCount = 0;
    let unattemptedCount = 0;

    const evaluatedItems = questions.map((q) => {
      const selectedOrigIdx =
        typeof answers[q.id] === 'number' ? answers[q.id] : null;
      const isCorrect =
        selectedOrigIdx !== null && selectedOrigIdx === q.correctIndex;

      if (selectedOrigIdx === null) {
        unattemptedCount += 1;
      } else if (isCorrect) {
        correctCount += 1;
      } else {
        wrongCount += 1;
      }

      return {
        ...q,
        selectedOrigIdx,
        isCorrect
      };
    });

    const elapsedSeconds = Math.max(
      0,
      (session?.durationSeconds || 0) - secondsLeft
    );

    onFinishExam({
      subjectTitle: session?.subjectTitle || 'Mock Exam',
      topicTitles: session?.topicTitles || [],
      totalQuestions: questions.length,
      correctCount,
      wrongCount,
      unattemptedCount,
      elapsedSeconds,
      items: evaluatedItems
    });
  }, [questions, answers, session, secondsLeft, onFinishExam]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          submitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [submitExam]);

  const currentQ = questions[currentIdx];
  if (!currentQ) return null;

  const selectedOrigIdx =
    typeof answers[currentQ.id] === 'number' ? answers[currentQ.id] : null;
  const isFlagged = Boolean(flagged[currentQ.id]);
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="h-[100dvh] h-screen flex flex-col overflow-hidden bg-slate-100/70 dark:bg-slate-950">
      <header className="h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
            {session.subjectTitle} · Timed Exam
          </div>
          <div className="text-[11px] font-semibold text-slate-500">
            Answered {answeredCount} of {questions.length}
          </div>
        </div>

        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono text-sm font-extrabold border ${
            secondsLeft < 60
              ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
              : 'bg-slate-100 text-slate-900 border-slate-200 dark:bg-slate-800 dark:text-white dark:border-slate-700'
          }`}
        >
          <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span>{formatCountdown(secondsLeft)}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={submitExam}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Submit Exam</span>
          </button>

          <button
            type="button"
            onClick={onCancelExam}
            title="Exit Exam"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-5">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-4 sm:px-6 py-3 bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-extrabold text-indigo-600 dark:text-indigo-400">
                  Question {currentIdx + 1} / {questions.length}
                </span>
                {currentQ.tags?.past_paper && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-extrabold bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                    <FileText className="w-3 h-3" />
                    <span>{currentQ.tags.past_paper}</span>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  setFlagged((prev) => ({
                    ...prev,
                    [currentQ.id]: !prev[currentQ.id]
                  }))
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border ${
                  isFlagged
                    ? 'bg-amber-50 border-amber-300 text-amber-800 dark:bg-amber-950/50 dark:border-amber-700 dark:text-amber-200'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{isFlagged ? 'Flagged' : 'Flag'}</span>
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                {currentQ.prompt || currentQ.question}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(currentQ.displayedOptions || []).map((opt, idx) => {
                  const letter = OPTION_LETTERS[idx] || String(idx + 1);
                  const chosen = selectedOrigIdx === opt.origIdx;
                  return (
                    <button
                      key={`${currentQ.id}-exam-opt-${opt.origIdx}`}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQ.id]: opt.origIdx
                        }))
                      }
                      className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-2.5 ${
                        chosen
                          ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-white'
                          : 'border-slate-200 bg-slate-50/70 hover:border-indigo-300 hover:bg-indigo-50/50 text-slate-900 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-100'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md border text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${
                          chosen
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'bg-white border-slate-300 text-slate-700 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="text-sm sm:text-[15px] font-semibold leading-snug">
                        {opt.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
              Question Palette
            </div>
            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, idx) => {
                const isCurr = idx === currentIdx;
                const isAns = typeof answers[q.id] === 'number';
                const isFlg = Boolean(flagged[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`w-8 h-8 rounded-lg text-xs font-extrabold transition-all border ${
                      isCurr
                        ? 'ring-2 ring-indigo-500 border-indigo-600 bg-indigo-600 text-white'
                        : isFlg
                        ? 'bg-amber-100 border-amber-300 text-amber-900 dark:bg-amber-950/60 dark:border-amber-700 dark:text-amber-200'
                        : isAns
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-200'
                        : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      <footer className="h-12 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-3 sm:px-6 flex items-center justify-between shrink-0">
        <button
          type="button"
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold border border-slate-300 text-slate-800 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous</span>
        </button>

        <span className="text-xs font-bold text-slate-500">
          {currentIdx + 1} of {questions.length}
        </span>

        <button
          type="button"
          disabled={currentIdx >= questions.length - 1}
          onClick={() =>
            setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
          }
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-extrabold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
}
