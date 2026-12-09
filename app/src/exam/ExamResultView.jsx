import React, { useState, useMemo } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  MinusCircle,
  ArrowLeft,
  FileText
} from 'lucide-react';
import EnrichmentBlocks from '../components/EnrichmentBlocks.jsx';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export default function ExamResultView({ result, onExitToWorkspace }) {
  const [filter, setFilter] = useState('all');

  const items = result?.items || [];
  const accuracy =
    result?.totalQuestions > 0
      ? Math.round((result.correctCount / result.totalQuestions) * 100)
      : 0;

  const filteredItems = useMemo(() => {
    if (filter === 'correct') return items.filter((i) => i.isCorrect);
    if (filter === 'wrong')
      return items.filter((i) => i.selectedOrigIdx !== null && !i.isCorrect);
    if (filter === 'unattempted')
      return items.filter((i) => i.selectedOrigIdx === null);
    return items;
  }, [items, filter]);

  if (!result) return null;

  return (
    <div className="h-[100dvh] h-screen flex flex-col overflow-hidden bg-slate-100/70 dark:bg-slate-950">
      {/* Static Top Header */}
      <header className="h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Award className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
            {result.subjectTitle} · Exam Scorecard & Detailed Review
          </span>
        </div>

        <button
          type="button"
          onClick={onExitToWorkspace}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Workspace</span>
        </button>
      </header>

      {/* Scrollable Results & Enriched Review */}
      <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-5">
        <div className="max-w-4xl mx-auto space-y-5">
          {/* Summary Scorecard */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Score / Accuracy
              </div>
              <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">
                {result.correctCount}/{result.totalQuestions}{' '}
                <span className="text-sm font-bold text-slate-500">
                  ({accuracy}%)
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600">
                Correct
              </div>
              <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
                {result.correctCount}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-rose-600">
                Incorrect
              </div>
              <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-400 mt-1">
                {result.wrongCount}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Unattempted
              </div>
              <div className="text-2xl font-extrabold text-slate-700 dark:text-slate-300 mt-1">
                {result.unattemptedCount}
              </div>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: `All (${items.length})` },
              { id: 'wrong', label: `Incorrect (${result.wrongCount})` },
              {
                id: 'unattempted',
                label: `Unattempted (${result.unattemptedCount})`
              },
              { id: 'correct', label: `Correct (${result.correctCount})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-colors ${
                  filter === tab.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Detailed Question-by-Question Review with Full Enriched Schema */}
          <div className="space-y-4">
            {filteredItems.map((item, idx) => {
              const opts =
                item.displayedOptions ||
                (item.options || []).map((text, origIdx) => ({
                  text,
                  origIdx
                }));

              return (
                <div
                  key={`${item.id}-rev-${idx}`}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-extrabold text-indigo-600 dark:text-indigo-400">
                        #{idx + 1}
                      </span>
                      {item.tags?.past_paper && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-extrabold bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                          <FileText className="w-3 h-3" />
                          <span>{item.tags.past_paper}</span>
                        </span>
                      )}
                      <span className="text-xs font-semibold text-slate-500">
                        {item.subtopicTitle}
                      </span>
                    </div>

                    {item.selectedOrigIdx === null ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <MinusCircle className="w-3.5 h-3.5" />
                        <span>Unattempted</span>
                      </span>
                    ) : item.isCorrect ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Correct</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Incorrect</span>
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                    {item.question}
                  </h3>

                  {/* Options with aligned option_tags & option_explanations */}
                  <div className="space-y-2">
                    {opts.map((opt, optPos) => {
                      const letter = OPTION_LETTERS[optPos] || String(optPos + 1);
                      const isCorr = opt.origIdx === item.correctIndex;
                      const isChosen = opt.origIdx === item.selectedOrigIdx;
                      const optTag = item.option_tags?.[opt.origIdx];
                      const optExp = item.option_explanations?.[opt.origIdx];

                      return (
                        <div
                          key={opt.origIdx}
                          className={`p-3 rounded-xl border text-xs sm:text-sm space-y-1 ${
                            isCorr
                              ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950 dark:border-emerald-600 dark:bg-emerald-950/35 dark:text-emerald-100'
                              : isChosen
                              ? 'border-rose-500 bg-rose-50/70 text-rose-950 dark:border-rose-600 dark:bg-rose-950/35 dark:text-rose-100'
                              : 'border-slate-200/80 bg-slate-50/50 text-slate-700 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold">
                              ({letter}) {opt.text}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {optTag && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-white/80 text-slate-600 border border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700">
                                  {optTag}
                                </span>
                              )}
                              {isCorr && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                              )}
                              {isChosen && !isCorr && (
                                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                              )}
                            </div>
                          </div>
                          {optExp && (
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
                              {optExp}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {item.explanation && (
                    <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed pt-1">
                      {item.explanation}
                    </p>
                  )}

                  <EnrichmentBlocks question={item} />
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
