import React, { useState, useMemo } from 'react';
import { X, BookCheck, BarChart3, CheckCircle2, XCircle, Star, HelpCircle } from 'lucide-react';

export default function ReviewWorkspaceModal({
  isOpen,
  initialTab = 'review',
  onClose,
  subjectTitle,
  topicTitle,
  questions,
  subjectState,
  onJumpToQuestion
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [statusFilter, setStatusFilter] = useState('ALL');

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, isOpen]);

  const getSavedAnswer = (q) => {
    const key = q.answerKey || q.id;
    if (typeof subjectState.answers?.[key] === 'number') return subjectState.answers[key];
    if (typeof subjectState.answers?.[q.id] === 'number') return subjectState.answers[q.id];
    return undefined;
  };

  const stats = useMemo(() => {
    let solved = 0;
    let correct = 0;
    let incorrect = 0;
    let starred = 0;

    const byDifficulty = {
      E: { total: 0, correct: 0 },
      M: { total: 0, correct: 0 },
      H: { total: 0, correct: 0 }
    };

    questions.forEach((q) => {
      const d = byDifficulty[q.difficulty] || byDifficulty.M;
      d.total += 1;
      if (subjectState.starred?.[q.id]) starred += 1;

      const ans = getSavedAnswer(q);
      if (typeof ans === 'number') {
        solved += 1;
        if (ans === q.correctIndex) {
          correct += 1;
          d.correct += 1;
        } else {
          incorrect += 1;
        }
      }
    });

    const unanswered = questions.length - solved;
    const accuracy = solved > 0 ? Math.round((correct / solved) * 100) : 0;

    return {
      total: questions.length,
      solved,
      unanswered,
      correct,
      incorrect,
      starred,
      accuracy,
      byDifficulty
    };
  }, [questions, subjectState]);

  const filteredList = useMemo(() => {
    return questions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q }) => {
        const ans = getSavedAnswer(q);
        if (statusFilter === 'SOLVED') return typeof ans === 'number';
        if (statusFilter === 'UNANSWERED') return typeof ans !== 'number';
        if (statusFilter === 'INCORRECT')
          return typeof ans === 'number' && ans !== q.correctIndex;
        if (statusFilter === 'STARRED') return Boolean(subjectState.starred?.[q.id]);
        return true;
      });
  }, [questions, subjectState, statusFilter]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {subjectTitle} · {topicTitle}
            </h2>
            <div className="flex items-center gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('review')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold ${
                  activeTab === 'review'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <BookCheck className="w-3.5 h-3.5" />
                <span>Chapter Review</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('stats')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold ${
                  activeTab === 'stats'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Statistics</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'stats' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div className="text-xs text-slate-500">Solved</div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                    {stats.solved} / {stats.total}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                  <div className="text-xs text-emerald-700 dark:text-emerald-300">Accuracy</div>
                  <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                    {stats.accuracy}%
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                  <div className="text-xs text-rose-700 dark:text-rose-300">Incorrect</div>
                  <div className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-1">
                    {stats.incorrect}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                  <div className="text-xs text-amber-700 dark:text-amber-300">Starred</div>
                  <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1">
                    {stats.starred}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Mastery by Difficulty
                </h3>
                {[
                  { key: 'E', label: 'Easy', color: 'bg-emerald-500' },
                  { key: 'M', label: 'Medium', color: 'bg-amber-500' },
                  { key: 'H', label: 'Hard', color: 'bg-rose-500' }
                ].map((tier) => {
                  const row = stats.byDifficulty[tier.key];
                  const pct = row.total > 0 ? Math.round((row.correct / row.total) * 100) : 0;
                  return (
                    <div key={tier.key} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span>{tier.label}</span>
                        <span>
                          {row.correct} / {row.total} correct ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full ${tier.color} transition-all`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'ALL', label: `All (${stats.total})` },
                  { id: 'SOLVED', label: `Solved (${stats.solved})` },
                  { id: 'UNANSWERED', label: `Unanswered (${stats.unanswered})` },
                  { id: 'INCORRECT', label: `Incorrect (${stats.incorrect})` },
                  { id: 'STARRED', label: `★ Starred (${stats.starred})` }
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setStatusFilter(pill.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      statusFilter === pill.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {filteredList.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No items in this category.
                  </div>
                ) : (
                  filteredList.map(({ q, idx }) => {
                    const ans = getSavedAnswer(q);
                    const answered = typeof ans === 'number';
                    const isCorrect = answered && ans === q.correctIndex;
                    const isStarred = Boolean(subjectState.starred?.[q.id]);

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          onJumpToQuestion(idx);
                          onClose();
                        }}
                        className="w-full flex items-center justify-between gap-3 p-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          {answered ? (
                            isCorrect ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                            )
                          ) : (
                            <HelpCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              Q{idx + 1}. {q.prompt || q.question}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {q.subtopicTitle} · Answer: {q.options[q.correctIndex]}
                            </div>
                          </div>
                        </div>

                        {isStarred && (
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
