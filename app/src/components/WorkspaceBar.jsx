import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Zap
} from 'lucide-react';

export default function WorkspaceBar({
  workspaceMode,
  onChangeMode,
  onOpenRapidDrill,
  currentIndex,
  totalFiltered,
  onPrev,
  onNext,
  onJumpTo
}) {
  return (
    <div className="flex h-11 bg-slate-50/95 dark:bg-slate-900/85 border-b border-slate-200 dark:border-slate-800 px-1.5 sm:px-4 items-center justify-between gap-1 sm:gap-2 shrink-0 select-none z-10 overflow-x-hidden">
      {/* Left Cluster: Rapid Fire Drill (Exclusive) + Practice / Study Notes Switch */}
      <div className="flex items-center gap-1 sm:gap-2 min-w-0 shrink">
        <button
          type="button"
          onClick={onOpenRapidDrill}
          title="Rapid Fire Drill (Infinite Practice)"
          aria-label="Rapid Fire Drill"
          className="inline-flex items-center justify-center gap-1.5 h-8 w-8 sm:w-auto sm:px-2.5 md:px-3 rounded-xl text-xs font-extrabold bg-amber-50 text-amber-950 border border-amber-300/90 hover:bg-amber-100 active:scale-[0.98] dark:bg-amber-950/55 dark:text-amber-200 dark:border-amber-700/80 dark:hover:bg-amber-900/60 transition-all shrink-0"
        >
          <Zap className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-600 dark:text-amber-400 fill-current shrink-0" />
          <span className="hidden sm:inline whitespace-nowrap">Rapid Fire</span>
        </button>

        <div className="inline-flex rounded-xl bg-slate-200/80 dark:bg-slate-800 p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onChangeMode('practice')}
            title="Practice Mode"
            aria-label="Practice Mode"
            className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 sm:w-auto sm:px-2.5 md:px-3 rounded-lg text-xs font-extrabold transition-all ${
              workspaceMode === 'practice'
                ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">Practice</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeMode('study')}
            title="Study Notes Mode"
            aria-label="Study Notes Mode"
            className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 sm:w-auto sm:px-2.5 md:px-3 rounded-lg text-xs font-extrabold transition-all ${
              workspaceMode === 'study'
                ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="hidden sm:inline md:hidden whitespace-nowrap">Study</span>
            <span className="hidden md:inline whitespace-nowrap">Study Notes</span>
          </button>
        </div>
      </div>

      {/* Right Cluster: Previous / Question Selector / Next Navigator */}
      {workspaceMode === 'practice' ? (
        <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2 min-w-0 shrink">
          <button
            type="button"
            onClick={onPrev}
            disabled={totalFiltered === 0 || currentIndex === 0}
            className="inline-flex items-center justify-center gap-1 h-8 w-8 md:w-auto md:px-3.5 rounded-lg text-xs font-extrabold bg-white border border-slate-300 text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-400 active:scale-[0.98] transition-all disabled:opacity-40 disabled:pointer-events-none dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label="Previous question"
            title="Previous Question"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.5] shrink-0" />
            <span className="hidden md:inline whitespace-nowrap">Previous</span>
          </button>

          <div className="flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2.5 h-8 rounded-lg bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-700 text-[11px] sm:text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 shrink-0">
            <span className="hidden md:inline">Q</span>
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
            <span>/{totalFiltered}</span>
          </div>

          <button
            type="button"
            onClick={onNext}
            disabled={totalFiltered === 0 || currentIndex >= totalFiltered - 1}
            className="inline-flex items-center justify-center gap-1 h-8 w-8 md:w-auto md:px-4 rounded-lg text-xs font-extrabold bg-indigo-600 text-white shadow-2xs hover:bg-indigo-700 active:scale-[0.98] transition-all disabled:opacity-40 disabled:pointer-events-none shrink-0"
            aria-label="Next question"
            title="Next Question"
          >
            <span className="hidden md:inline whitespace-nowrap">Next</span>
            <ChevronRight className="w-4 h-4 stroke-[2.5] shrink-0" />
          </button>
        </div>
      ) : (
        <div className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
          <strong className="text-slate-900 dark:text-white">{totalFiltered}</strong>{' '}
          <span>notes</span>
        </div>
      )}
    </div>
  );
}