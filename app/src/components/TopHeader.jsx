import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  GraduationCap,
  Clock,
  FilePlus2,
  ListOrdered,
  BookCheck,
  BarChart3,
  Settings,
  Palette,
  MoreVertical,
  Printer,
  Download,
  RotateCcw,
  Star,
  Check,
  Type,
  Sparkles,
  RefreshCw,
  Layers,
  X
} from 'lucide-react';
import { THEME_OPTIONS } from '../hooks/useSubjectStorage.js';

function formatTimer(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const FONT_LEVELS = [
  { id: 'xs', short: 'XS', label: 'Compact (15px)' },
  { id: 'sm', short: 'S', label: 'Medium (16px)' },
  { id: 'md', short: 'M', label: 'Default (17px)' },
  { id: 'lg', short: 'L', label: 'Large (18.5px)' },
  { id: 'xl', short: 'XL', label: 'Extra Large (20px)' }
];

export default function TopHeader({
  allSubjects = [],
  activeSubjectId,
  subjectTitle,
  engineType,
  studySeconds,
  onResetTimer,
  prefs,
  updatePref,
  isCurrentStarred,
  onToggleCurrentStar,
  onOpenMobileSidebar,
  onOpenCreateExam,
  onOpenLadder,
  onOpenReview,
  onOpenStats,
  onPrintGuide,
  onDownloadBackup,
  onResetProgressByScope,
  mobileHidden = false
}) {
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetScope, setResetScope] = useState('current');
  const [selectedResetSubjectIds, setSelectedResetSubjectIds] = useState([]);
  const [resetFreshSession, setResetFreshSession] = useState(true);
  const [clearNotesAndStars, setClearNotesAndStars] = useState(false);

  const optionsRef = useRef(null);
  const themeRef = useRef(null);
  const moreRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (optionsRef.current && !optionsRef.current.contains(e.target)) {
        setOptionsOpen(false);
      }
      if (themeRef.current && !themeRef.current.contains(e.target)) {
        setThemeMenuOpen(false);
      }
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const checkboxItems = [
    { key: 'showFooterBar', label: 'Show Bottom Status Bar' },
    { key: 'instantCheck', label: 'Instant Check' },
    { key: 'autoNext', label: 'Auto-Next on Correct' },
    { key: 'shuffleOptions', label: 'Shuffle Options' },
    { key: 'showAnswer', label: 'Show Answer (Persistent)' },
    { key: 'showAllOptionsAnalysis', label: 'Inline Option Analysis' }
  ];

  const activeFontMeta =
    FONT_LEVELS.find((f) => f.id === (prefs.fontSize || 'md')) || FONT_LEVELS[2];

  const activeThemeMeta =
    THEME_OPTIONS.find((t) => t.id === prefs.theme) || THEME_OPTIONS[0];

  const openExpandedResetModal = () => {
    setResetScope('current');
    setSelectedResetSubjectIds(activeSubjectId ? [activeSubjectId] : []);
    setResetFreshSession(true);
    setClearNotesAndStars(false);
    setResetModalOpen(true);
  };

  const toggleResetSubject = (id) => {
    setSelectedResetSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirmReset = () => {
    if (resetScope === 'specific' && selectedResetSubjectIds.length === 0) {
      return;
    }
    onResetProgressByScope?.({
      scope: resetScope,
      subjectIds:
        resetScope === 'specific'
          ? selectedResetSubjectIds
          : resetScope === 'all'
          ? allSubjects.map((s) => s.id)
          : [activeSubjectId],
      freshSession: resetFreshSession,
      clearNotesAndStars
    });
    setResetModalOpen(false);
    setClearNotesAndStars(false);
  };

  return (
    <>
      <header
        className={`bg-white border-b border-slate-200 dark:bg-slate-900 dark:border-slate-800 px-3 sm:px-5 grid grid-cols-[1fr_auto_1fr] items-center gap-2 shrink-0 transition-all duration-200 ${
          mobileHidden
            ? 'max-lg:h-0 max-lg:opacity-0 max-lg:overflow-hidden max-lg:border-b-0 max-lg:pointer-events-none h-14'
            : 'h-14 opacity-100'
        }`}
      >
        {/* Left: Mobile Drawer Button + Brand Logo */}
        <div className="flex items-center gap-2.5 min-w-0 justify-self-start">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="md:hidden p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 shrink-0"
            aria-label="Open subjects"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 min-w-0 select-none">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm sm:text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-none truncate">
                  CSS Prep Hub
                </span>
                <span className="hidden lg:inline-flex px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                  v0.7.5
                </span>
              </div>
              <div className="hidden sm:block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                FPSC Competitive Suite
              </div>
            </div>
          </div>
        </div>

        {/* Center: Prominent Continuous Study Timer + Quick Reset */}
        <div
          title="Continuous Study Timer (persists across subjects)"
          className="justify-self-center flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-xl bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 shadow-2xs"
        >
          <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span className="text-sm sm:text-base font-mono font-extrabold tabular-nums tracking-tight">
            {formatTimer(studySeconds)}
          </span>
          <button
            type="button"
            onClick={onResetTimer}
            title="Reset Study Timer to 00:00"
            className="ml-0.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-white text-slate-700 border border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden xs:inline sm:inline">Reset</span>
          </button>
        </div>

        {/* Right: Create Exam, Options, 5-Theme Selector, Overflow Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 justify-self-end">
          <button
            type="button"
            onClick={onOpenCreateExam}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Create Exam</span>
            <span className="sm:hidden">Exam</span>
          </button>

          {/* Options Dropdown */}
          <div className="relative" ref={optionsRef}>
            <button
              type="button"
              onClick={() => setOptionsOpen((o) => !o)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                optionsOpen
                  ? 'bg-slate-100 border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Settings className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Options</span>
            </button>

            {optionsOpen && (
              <div className="absolute right-0 mt-1.5 w-72 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-2 z-40 max-h-[82vh] overflow-y-auto">
                <div className="px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  Study Views & Tools
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOptionsOpen(false);
                    onOpenReview();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2">
                    <BookCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Chapter Review</span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">Audit</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOptionsOpen(false);
                    onOpenStats();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2">
                    <BarChart3 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Statistics</span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">Progress</span>
                </button>

                {engineType === 'vocab' && (
                  <button
                    type="button"
                    onClick={() => {
                      setOptionsOpen(false);
                      onOpenLadder();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-50/70 dark:hover:bg-amber-950/30"
                  >
                    <span className="flex items-center gap-2">
                      <ListOrdered className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Vocab Ladder</span>
                    </span>
                    <span className="text-[11px] font-medium text-amber-600/80 dark:text-amber-400/80">
                      Tiers
                    </span>
                  </button>
                )}

                <div className="my-1.5 border-t border-slate-100 dark:border-slate-800" />

                <div className="px-3 pt-1 pb-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      <Type className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Text Size</span>
                    </span>
                    <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                      {activeFontMeta.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                    {FONT_LEVELS.map((lvl) => {
                      const active = (prefs.fontSize || 'md') === lvl.id;
                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => updatePref('fontSize', lvl.id)}
                          title={lvl.label}
                          className={`py-1 rounded-md text-xs font-extrabold transition-all ${
                            active
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                          }`}
                        >
                          {lvl.short}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                <div className="px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  Workspace & Quiz Settings
                </div>

                {checkboxItems.map((item) => {
                  const checked = Boolean(prefs[item.key]);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => updatePref(item.key, !checked)}
                      className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <span>{item.label}</span>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border ${
                          checked
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                <button
                  type="button"
                  onClick={onToggleCurrentStar}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-1.5">
                    <Star
                      className={`w-3.5 h-3.5 ${
                        isCurrentStarred ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                      }`}
                    />
                    <span>Star Current Question</span>
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {isCurrentStarred ? 'Starred' : 'Off'}
                  </span>
                </button>

                {engineType === 'vocab' && (
                  <>
                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                    <div className="px-3 pt-1.5 pb-1">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                        Vocabulary Focus (Multi-Select)
                      </div>
                      {[
                        { id: 'definitions', label: 'Definitions' },
                        { id: 'synonyms', label: 'Synonyms' },
                        { id: 'antonyms', label: 'Antonyms' }
                      ].map((mode) => {
                        const activeModes =
                          Array.isArray(prefs.vocabModes) && prefs.vocabModes.length > 0
                            ? prefs.vocabModes
                            : ['definitions', 'synonyms', 'antonyms'];
                        const checked = activeModes.includes(mode.id);
                        const toggleMode = () => {
                          if (checked && activeModes.length === 1) return;
                          const next = checked
                            ? activeModes.filter((m) => m !== mode.id)
                            : [...activeModes, mode.id];
                          updatePref('vocabModes', next);
                        };
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={toggleMode}
                            className="w-full flex items-center justify-between py-1.5 px-1 rounded text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <span>{mode.label}</span>
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border ${
                                checked
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3 stroke-[3]" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* 5-Theme Selector Popover */}
          <div className="relative" ref={themeRef}>
            <button
              type="button"
              onClick={() => setThemeMenuOpen((t) => !t)}
              className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                themeMenuOpen
                  ? 'bg-slate-100 border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
              title={`Theme: ${activeThemeMeta.label}`}
              aria-label="Choose Study Theme"
            >
              <Palette className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span
                className="w-3 h-3 rounded-full border border-slate-400/50 shrink-0"
                style={{ backgroundColor: activeThemeMeta.swatches[0] }}
              />
            </button>

            {themeMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-64 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-2 z-40">
                <div className="px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  Study Atmosphere (5 Themes)
                </div>

                <div className="px-1.5 pt-1 space-y-1">
                  {THEME_OPTIONS.map((t) => {
                    const selected = activeThemeMeta.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          updatePref('theme', t.id);
                          setThemeMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                          selected
                            ? 'bg-indigo-50 text-indigo-950 font-bold dark:bg-indigo-950/60 dark:text-white'
                            : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex items-center -space-x-1 shrink-0">
                            {t.swatches.map((hex, i) => (
                              <span
                                key={i}
                                className="w-3.5 h-3.5 rounded-full border border-slate-400/50 shadow-2xs"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold leading-tight truncate">
                              {t.label}
                            </div>
                            <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                              {t.scenario}
                            </div>
                          </div>
                        </div>

                        {selected && (
                          <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0 stroke-[3]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Overflow Menu */}
          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((m) => !m)}
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
              aria-label="More actions"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {moreOpen && (
              <div className="absolute right-0 mt-1.5 w-52 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg py-1.5 z-40">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onPrintGuide();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500" />
                  <span>Print / Save PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onDownloadBackup();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>Download JSON Backup</span>
                </button>

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    openExpandedResetModal();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Progress...</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Expanded Multi-Scope Reset Progress Modal */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Reset Study Progress
                  </h3>
                  <p className="text-xs font-semibold text-slate-500">
                    Choose which subjects to reset and how to refresh questions
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  <Layers className="w-3.5 h-3.5 text-indigo-500" />
                  <span>1. Which Subjects to Reset</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'current', label: 'Current Subject', sub: subjectTitle },
                    {
                      id: 'specific',
                      label: 'Specific Subjects',
                      sub: `${selectedResetSubjectIds.length} chosen`
                    },
                    {
                      id: 'all',
                      label: 'All Subjects',
                      sub: `All ${allSubjects.length || 14}`
                    }
                  ].map((opt) => {
                    const active = resetScope === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setResetScope(opt.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          active
                            ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-white'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="text-xs font-extrabold leading-tight">{opt.label}</div>
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {opt.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {resetScope === 'specific' && (
                  <div className="mt-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-bold text-slate-500">
                        Select 1 or more subjects ({selectedResetSubjectIds.length} selected)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedResetSubjectIds(allSubjects.map((s) => s.id))
                          }
                          className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          Select All
                        </button>
                        <span className="text-slate-300 dark:text-slate-700">|</span>
                        <button
                          type="button"
                          onClick={() => setSelectedResetSubjectIds([])}
                          className="text-[11px] font-bold text-slate-500 hover:underline"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                      {allSubjects.map((subj) => {
                        const checked = selectedResetSubjectIds.includes(subj.id);
                        return (
                          <button
                            key={subj.id}
                            type="button"
                            onClick={() => toggleResetSubject(subj.id)}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left text-xs font-semibold transition-colors ${
                              checked
                                ? 'border-indigo-600 bg-white text-indigo-950 dark:border-indigo-500 dark:bg-slate-900 dark:text-indigo-200'
                                : 'border-slate-200/80 bg-white/60 text-slate-700 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                checked
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3 stroke-[3]" />}
                            </span>
                            <span className="truncate">{subj.shortTitle || subj.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  2. Question & Option Mode
                </div>

                <button
                  type="button"
                  onClick={() => setResetFreshSession(true)}
                  className={`w-full flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                    resetFreshSession
                      ? 'border-indigo-600 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/40'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div
                    className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      resetFreshSession
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {resetFreshSession && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>Fresh Practice Session (New Questions & Options)</span>
                    </div>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
                      Clears solved answers and generates fresh target words, synonyms/antonyms, and
                      option order.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setResetFreshSession(false)}
                  className={`w-full flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                    !resetFreshSession
                      ? 'border-indigo-600 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/40'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div
                    className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      !resetFreshSession
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {!resetFreshSession && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                      <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                      <span>Reset Progress Only (Keep Same Questions)</span>
                    </div>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
                      Clears solved answers while keeping the exact same questions and options to
                      retry.
                    </p>
                  </div>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setClearNotesAndStars((v) => !v)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <span>Also clear starred bookmarks & personal notes in scope</span>
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center border ${
                    clearNotesAndStars
                      ? 'bg-rose-600 border-rose-600 text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {clearNotesAndStars && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
              </button>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resetScope === 'specific' && selectedResetSubjectIds.length === 0}
                onClick={handleConfirmReset}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-rose-600 text-white hover:bg-rose-700 shadow-xs disabled:opacity-40 disabled:pointer-events-none"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {resetScope === 'all'
                    ? 'Reset All Subjects'
                    : resetScope === 'specific'
                    ? `Reset Selected (${selectedResetSubjectIds.length})`
                    : resetFreshSession
                    ? 'Start Fresh Session'
                    : 'Reset Current Subject'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
