import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export default function WorkspaceBar({
  workspaceMode,
  onChangeMode,
  currentIndex,
  totalFiltered,
  onPrev,
  onNext,
  onJumpTo
}) {
  return (
    <div className="hidden xl:flex h-11 bg-slate-50/95 dark:bg-slate-900/85 border-b border-slate-200 dark:border-slate-800 px-4 items-center justify-between gap-2 shrink-0 select-none z-10">
      {/* Left: Practice / Study Notes Mode Switch */}
      <div className="inline-flex rounded-xl bg-slate-200/80 dark:bg-slate-800 p-0.5 shrink-0">
        <button
          type="button"
          onClick={() => onChangeMode('practice')}
          className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-extrabold transition-all ${
            workspaceMode === 'practice'
              ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-900 dark:text-indigo-300'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Practice</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeMode('study')}
          className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-extrabold transition-all ${
            workspaceMode === 'study'
              ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-900 dark:text-indigo-300'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span>Study Notes</span>
        </button>
      </div>

      {/* Right: Previous / Q# / Next Navigator (Green Done Box Removed) */}
      {workspaceMode === 'practice' ? (
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onPrev}
            disabled={totalFiltered === 0 || currentIndex === 0}
            className="inline-flex items-center justify-center gap-1 h-8 px-3.5 rounded-lg text-xs font-extrabold bg-white border border-slate-300 text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-400 active:scale-[0.98] transition-all disabled:opacity-40 disabled:pointer-events-none dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label="Previous question"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-1 px-2.5 h-8 rounded-lg bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-700 text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 shrink-0">
            <span>Q</span>
            <select
              value={totalFiltered > 0 ? currentIndex : 0}
              onChange={(e) => onJumpTo(Number(e.target.value))}
              disabled={totalFiltered === 0}
              aria-label="Jump to question"
              className="bg-transparent font-extrabold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
            >
              {totalFiltered === 0 ? (
                <option value={0}>0</option>
              ) : (
                Array.from({ length: totalFiltered }, (_, idx) => (
                  <option key={idx} value={idx} className="bg-white dark:bg-slate-900">
                    {idx + 1}
                  </option>
                ))
              )}
            </select>
            <span>/ {totalFiltered}</span>
          </div>

          <button
            type="button"
            onClick={onNext}
            disabled={totalFiltered === 0 || currentIndex >= totalFiltered - 1}
            className="inline-flex items-center justify-center gap-1 h-8 px-4 rounded-lg text-xs font-extrabold bg-indigo-600 text-white shadow-2xs hover:bg-indigo-700 active:scale-[0.98] transition-all disabled:opacity-40 disabled:pointer-events-none shrink-0"
            aria-label="Next question"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      ) : (
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Showing <strong className="text-slate-900 dark:text-white">{totalFiltered}</strong> study notes
        </div>
      )}
    </div>
  );
}