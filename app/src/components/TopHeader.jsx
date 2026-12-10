import React from 'react';
import {
  Menu,
  GraduationCap,
  Clock,
  RotateCcw,
  SlidersHorizontal,
  Maximize2,
  Minimize2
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
  onOpenMobileLeftSidebar,
  onOpenMobileRightSidebar,
  activeFilterCount = 0,
  isFullscreen = false,
  onToggleFullscreen
}) {
  return (
    <header className="h-12 bg-white border-b border-slate-200 dark:bg-slate-900 dark:border-slate-800 px-2 sm:px-4 grid grid-cols-[auto_1fr_auto] xl:grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-2 shrink-0 select-none z-20">
      {/* Left: Mobile/Tablet Subjects Drawer Button (< lg) + Brand Logo (Tablet < lg & Desktop xl+) */}
      <div className="flex items-center gap-2 min-w-0 justify-self-start">
        <button
          type="button"
          onClick={onOpenMobileLeftSidebar}
          className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 shrink-0"
          aria-label="Open Subjects Sidebar"
          title="Subjects"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden md:flex lg:hidden xl:flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-2xs shrink-0">
            <GraduationCap className="w-4 h-4" />
          </div>
          <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white leading-none truncate">
            CSS Prep Hub
          </span>
        </div>
      </div>

      {/* Center: Always-Visible Prominent Study Timer + Fullscreen Mode Toggle */}
      <div className="justify-self-center flex items-center gap-1.5 min-w-0">
        <div
          title="Continuous Study Timer (persists across subjects)"
          className="flex items-center gap-1.5 pl-2.5 pr-1 h-9 rounded-xl bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0"
        >
          <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span className="text-xs sm:text-sm font-mono font-extrabold tabular-nums tracking-tight">
            {formatTimer(studySeconds)}
          </span>
          <button
            type="button"
            onClick={onResetTimer}
            title="Reset Study Timer to 00:00"
            aria-label="Reset Study Timer"
            className="inline-flex items-center justify-center gap-1 w-7 h-7 sm:w-auto sm:h-auto sm:px-1.5 sm:py-0.5 rounded-lg text-[10px] font-bold bg-white text-slate-700 border border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 transition-colors shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
          aria-label={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
          className={`inline-flex items-center justify-center gap-1.5 w-9 h-9 lg:w-auto lg:px-2.5 rounded-xl text-xs font-extrabold border transition-all active:scale-95 shrink-0 ${
            isFullscreen
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-indigo-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="w-4 h-4 stroke-[2.25] shrink-0" />
              <span className="hidden lg:inline">Exit Full</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4 stroke-[2.25] shrink-0" />
              <span className="hidden lg:inline">Full Screen</span>
            </>
          )}
        </button>
      </div>

      {/* Right: Mobile & Tablet Controls Drawer Button (< xl) */}
      <div className="flex items-center gap-1.5 justify-self-end">
        <button
          type="button"
          onClick={onOpenMobileRightSidebar}
          className={`xl:hidden relative inline-flex items-center justify-center gap-1.5 w-9 h-9 md:w-auto md:px-2.5 rounded-xl text-xs font-bold border transition-colors shrink-0 ${
            activeFilterCount > 0
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200'
          }`}
          aria-label="Open Controls & Filters"
          title="Filters, Options & Tools"
        >
          <SlidersHorizontal className="w-4 h-4 stroke-[2.25] shrink-0" />
          <span className="hidden md:inline">Controls</span>
          {activeFilterCount > 0 && (
            <span className="md:hidden absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-extrabold bg-amber-400 text-slate-950 flex items-center justify-center shadow-2xs">
              {activeFilterCount}
            </span>
          )}
          {activeFilterCount > 0 && (
            <span className="hidden md:inline-flex px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-white text-indigo-700">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}