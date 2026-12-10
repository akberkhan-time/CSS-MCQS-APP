import React from 'react';
import {
  Menu,
  GraduationCap,
  Clock,
  RotateCcw,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  SlidersHorizontal,
  CheckCircle2,
  BookOpen,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

function formatTimer(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TopHeader({
  studySeconds,
  onResetTimer,
  leftSidebarCollapsed = false,
  onToggleLeftSidebar,
  onOpenMobileLeftSidebar,
  rightSidebarCollapsed = false,
  onToggleRightSidebar,
  onOpenMobileRightSidebar,
  activeFilterCount = 0,
  workspaceMode = 'practice',
  onChangeMode,
  currentIndex = 0,
  totalFiltered = 0,
  onPrev,
  onNext,
  onJumpTo
}) {
  return (
    <header className="h-12 bg-white border-b border-slate-200 dark:bg-slate-900 dark:border-slate-800 px-2 sm:px-4 shrink-0 select-none z-20">
      {/* MOBILE & TABLET (< xl): Single Unified 48px Top Bar */}
      <div className="h-full flex xl:hidden items-center justify-between gap-1.5">
        {/* Left: Menu Icon + Practice / Study Notes 2-Icon Toggle */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenMobileLeftSidebar}
            className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 shrink-0"
            aria-label="Open Subjects Sidebar"
            title="Subjects"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onToggleLeftSidebar}
            className="hidden lg:inline-flex w-9 h-9 rounded-xl items-center justify-center text-slate-600 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-indigo-400 transition-colors shrink-0"
            aria-label={leftSidebarCollapsed ? 'Expand Subjects Sidebar' : 'Collapse Subjects Sidebar'}
            title={leftSidebarCollapsed ? 'Expand Subjects' : 'Collapse Subjects'}
          >
            {leftSidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          {/* 2-Icon Practice / Study Notes Switch */}
          <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200/70 dark:border-slate-700/70">
            <button
              type="button"
              onClick={() => onChangeMode?.('practice')}
              title="Practice Mode"
              aria-label="Practice Mode"
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                workspaceMode === 'practice'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 stroke-[2.25]" />
            </button>

            <button
              type="button"
              onClick={() => onChangeMode?.('study')}
              title="Study Notes Mode"
              aria-label="Study Notes Mode"
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                workspaceMode === 'study'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-4 h-4 stroke-[2.25]" />
            </button>
          </div>
        </div>

        {/* Center: Big Prev Icon + MCQ Selector + Big Next Icon */}
        {workspaceMode === 'practice' ? (
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={onPrev}
              disabled={totalFiltered === 0 || currentIndex === 0}
              aria-label="Previous question"
              title="Previous Question"
              className="w-9 h-9 rounded-xl flex items-center justify-center bg-white border border-slate-300 text-slate-800 shadow-2xs hover:bg-slate-50 active:scale-95 transition-all disabled:opacity-35 disabled:pointer-events-none dark:bg-slate-800 dark:border-slate-700 dark:text-slate-100 shrink-0"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.75]" />
            </button>

            <div className="flex items-center gap-1 px-2 h-9 rounded-xl bg-slate-100 border border-slate-200 dark:bg-slate-800 dark:border-slate-700 text-xs font-mono font-bold text-slate-600 dark:text-slate-300 shrink-0">
              <select
                value={totalFiltered > 0 ? currentIndex : 0}
                onChange={(e) => onJumpTo?.(Number(e.target.value))}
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
              aria-label="Next question"
              title="Next Question"
              className="w-9 h-9 rounded-xl flex items-center justify-center bg-indigo-600 text-white shadow-2xs hover:bg-indigo-700 active:scale-95 transition-all disabled:opacity-35 disabled:pointer-events-none shrink-0"
            >
              <ChevronRight className="w-5 h-5 stroke-[2.75]" />
            </button>
          </div>
        ) : (
          <div className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-200">
            {totalFiltered} Notes
          </div>
        )}

        {/* Right: Compact Timer (Landscape/Tablet) + Icon-Only Controls Button */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            title="Study Timer (tap Reset icon to reset)"
            className="hidden md:flex items-center gap-1 px-2 h-9 rounded-xl bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
          >
            <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span className="text-xs font-mono font-extrabold tabular-nums">
              {formatTimer(studySeconds)}
            </span>
            <button
              type="button"
              onClick={onResetTimer}
              title="Reset Study Timer"
              aria-label="Reset Study Timer"
              className="p-1 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-900 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenMobileRightSidebar}
            className={`relative w-9 h-9 rounded-xl flex items-center justify-center border transition-colors shrink-0 ${
              activeFilterCount > 0
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200'
            }`}
            aria-label="Open Controls & Filters"
            title="Filters, Options & Tools"
          >
            <SlidersHorizontal className="w-4 h-4 stroke-[2.25]" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-extrabold bg-amber-400 text-slate-950 flex items-center justify-center shadow-2xs">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* DESKTOP (xl+): 3-Column Header Paired with WorkspaceBar */}
      <div className="h-full hidden xl:grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="flex items-center gap-2 min-w-0 justify-self-start">
          <button
            type="button"
            onClick={onToggleLeftSidebar}
            className="inline-flex p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-indigo-400 transition-colors shrink-0"
            aria-label={leftSidebarCollapsed ? 'Expand Subjects Sidebar' : 'Collapse Subjects Sidebar'}
            title={leftSidebarCollapsed ? 'Expand Subjects Sidebar' : 'Collapse Subjects Sidebar'}
          >
            {leftSidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-2xs shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white leading-none truncate">
              CSS Prep Hub
            </span>
          </div>
        </div>

        <div
          title="Continuous Study Timer (persists across subjects)"
          className="justify-self-center flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-xl bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0"
        >
          <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span className="text-sm font-mono font-extrabold tabular-nums tracking-tight">
            {formatTimer(studySeconds)}
          </span>
          <button
            type="button"
            onClick={onResetTimer}
            title="Reset Study Timer to 00:00"
            aria-label="Reset Study Timer"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg text-[10px] font-bold bg-white text-slate-700 border border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 justify-self-end">
          <button
            type="button"
            onClick={onToggleRightSidebar}
            className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-indigo-400 transition-colors"
            aria-label={rightSidebarCollapsed ? 'Expand Controls Sidebar' : 'Collapse Controls Sidebar'}
            title={rightSidebarCollapsed ? 'Expand Controls & Filters' : 'Collapse Controls Sidebar'}
          >
            {activeFilterCount > 0 && rightSidebarCollapsed && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-indigo-600 text-white">
                {activeFilterCount}
              </span>
            )}
            {rightSidebarCollapsed ? (
              <PanelRightOpen className="w-4 h-4" />
            ) : (
              <PanelRightClose className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}