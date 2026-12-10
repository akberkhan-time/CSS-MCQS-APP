import React, { useState, useMemo } from 'react';
import {
  X,
  BookCheck,
  BarChart3,
  CheckCircle2,
  XCircle,
  Star,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  ChevronsDownUp,
  FolderOpen
} from 'lucide-react';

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
  const [collapsedChapters, setCollapsedChapters] = useState({});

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

    const subtopicMap = new Map();

    questions.forEach((q) => {
      const d = byDifficulty[q.difficulty] || byDifficulty.M;
      d.total += 1;

      const subId = q.subtopicId || 'general';
      const subTitle = q.subtopicTitle || 'General';
      if (!subtopicMap.has(subId)) {
        subtopicMap.set(subId, {
          subtopicId: subId,
          subtopicTitle: subTitle,
          total: 0,
          solved: 0,
          correct: 0,
          incorrect: 0
        });
      }
      const subRow = subtopicMap.get(subId);
      subRow.total += 1;

      if (subjectState.starred?.[q.id]) starred += 1;

      const ans = getSavedAnswer(q);
      if (typeof ans === 'number') {
        solved += 1;
        subRow.solved += 1;
        if (ans === q.correctIndex) {
          correct += 1;
          d.correct += 1;
          subRow.correct += 1;
        } else {
          incorrect += 1;
          subRow.incorrect += 1;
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
      byDifficulty,
      bySubtopic: Array.from(subtopicMap.values())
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

  const groupedChapters = useMemo(() => {
    const map = new Map();
    filteredList.forEach((entry) => {
      const subId = entry.q.subtopicId || 'general';
      const subTitle = entry.q.subtopicTitle || 'General';
      if (!map.has(subId)) {
        map.set(subId, {
          subtopicId: subId,
          subtopicTitle: subTitle,
          items: [],
          solvedCount: 0,
          correctCount: 0
        });
      }
      const grp = map.get(subId);
      grp.items.push(entry);
      const ans = getSavedAnswer(entry.q);
      if (typeof ans === 'number') {
        grp.solvedCount += 1;
        if (ans === entry.q.correctIndex) grp.correctCount += 1;
      }
    });
    return Array.from(map.values());
  }, [filteredList, subjectState]);

  const expandAllChapters = () => setCollapsedChapters({});
  const collapseAllChapters = () => {
    const next = {};
    groupedChapters.forEach((c) => {
      next[c.subtopicId] = true;
    });
    setCollapsedChapters(next);
  };
  const toggleChapter = (subId) => {
    setCollapsedChapters((prev) => ({
      ...prev,
      [subId]: !prev[subId]
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6 bg-slate-900/60 backdrop-blur-xs">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
              {subjectTitle} · {topicTitle}
            </h2>
            <div className="flex items-center gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('review')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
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
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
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
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'stats' ? (
            <div className="space-y-5">
              {/* Top KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div className="text-xs font-semibold text-slate-500">Solved</div>
                  <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {stats.solved} / {stats.total}
                  </div>
                </div>
                <div className="p-3.5 sm:p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Accuracy ({stats.correct} Correct)
                  </div>
                  <div className="text-xl sm:text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-1 tabular-nums">
                    {stats.accuracy}%
                  </div>
                </div>
                <div className="p-3.5 sm:p-4 rounded-xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                  <div className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                    Wrong / Incorrect
                  </div>
                  <div className="text-xl sm:text-2xl font-extrabold text-rose-700 dark:text-rose-300 mt-1 tabular-nums">
                    {stats.incorrect}
                  </div>
                </div>
                <div className="p-3.5 sm:p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                  <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                    Starred
                  </div>
                  <div className="text-xl sm:text-2xl font-extrabold text-amber-700 dark:text-amber-300 mt-1 tabular-nums">
                    {stats.starred}
                  </div>
                </div>
              </div>

              {/* Subtopic / Chapter-Wise Breakdown */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Chapter-Wise Performance ({stats.bySubtopic.length} Chapters)
                  </h3>
                  <div className="flex items-center gap-3 text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Correct
                    </span>
                    <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      Wrong
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stats.bySubtopic.map((ch) => {
                    const chUnanswered = Math.max(0, ch.total - ch.solved);
                    const chAcc = ch.solved > 0 ? Math.round((ch.correct / ch.solved) * 100) : 0;
                    const correctPct = ch.total > 0 ? (ch.correct / ch.total) * 100 : 0;
                    const wrongPct = ch.total > 0 ? (ch.incorrect / ch.total) * 100 : 0;

                    return (
                      <div key={ch.subtopicId} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                            {ch.subtopicTitle}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold tabular-nums">
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70">
                              ✓ {ch.correct} Correct
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70">
                              ✕ {ch.incorrect} Wrong
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {ch.solved}/{ch.total} ({chAcc}%)
                            </span>
                          </div>
                        </div>

                        <div
                          className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex"
                          title={`${ch.correct} Correct, ${ch.incorrect} Wrong, ${chUnanswered} Unanswered`}
                        >
                          {correctPct > 0 && (
                            <div
                              className="h-full bg-emerald-500 transition-all"
                              style={{ width: `${correctPct}%` }}
                            />
                          )}
                          {wrongPct > 0 && (
                            <div
                              className="h-full bg-rose-500 transition-all"
                              style={{ width: `${wrongPct}%` }}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mastery by Difficulty */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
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
                      <div className="flex justify-between text-xs font-semibold">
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
              {/* Filter Pills + Expand All / Collapse All Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        statusFilter === pill.id
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={expandAllChapters}
                    disabled={groupedChapters.length === 0}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
                  >
                    <ChevronsUpDown className="w-3.5 h-3.5" />
                    <span>Expand All</span>
                  </button>
                  <button
                    type="button"
                    onClick={collapseAllChapters}
                    disabled={groupedChapters.length === 0}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
                  >
                    <ChevronsDownUp className="w-3.5 h-3.5" />
                    <span>Collapse All</span>
                  </button>
                </div>
              </div>

              {/* Collapsible Subtopic Chapter Cards */}
              {groupedChapters.length === 0 ? (
                <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-xs font-semibold text-slate-500">
                  No items in this category.
                </div>
              ) : (
                <div className="space-y-3">
                  {groupedChapters.map((chapter) => {
                    const isCollapsed = Boolean(collapsedChapters[chapter.subtopicId]);
                    return (
                      <section
                        key={chapter.subtopicId}
                        className="rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleChapter(chapter.subtopicId)}
                          className="w-full flex items-center justify-between gap-2 px-4 py-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors text-left"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {isCollapsed ? (
                              <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            )}
                            <FolderOpen className="w-4 h-4 text-indigo-500 shrink-0" />
                            <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                              {chapter.subtopicTitle}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70 tabular-nums">
                              {chapter.correctCount}/{chapter.items.length} Correct
                            </span>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 tabular-nums">
                              {chapter.items.length} MCQs
                            </span>
                          </div>
                        </button>

                        {!isCollapsed && (
                          <div className="divide-y divide-slate-200/70 dark:divide-slate-800 border-t border-slate-200/80 dark:border-slate-800">
                            {chapter.items.map(({ q, idx }) => {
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
                                  className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left bg-white/60 dark:bg-slate-900/30 hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 transition-colors"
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
                                      <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
                                        Q{idx + 1}. {q.prompt || q.question}
                                      </div>
                                      <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                        Answer: {q.options[q.correctIndex]}
                                      </div>
                                    </div>
                                  </div>

                                  {isStarred && (
                                    <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}