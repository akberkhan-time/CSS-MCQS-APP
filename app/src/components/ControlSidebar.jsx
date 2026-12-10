import React, { useState, useMemo } from 'react';
import {
  SlidersHorizontal,
  PanelRightClose,
  PanelRightOpen,
  X,
  ChevronDown,
  ChevronRight,
  Check,
  Search,
  Filter,
  Eye,
  FilePlus2,
  BookCheck,
  BarChart3,
  ListOrdered,
  FastForward,
  Type,
  Palette,
  Printer,
  Download,
  RotateCcw,
  Star,
  Sparkles,
  RefreshCw,
  Layers,
  Settings2
} from 'lucide-react';
import {
  THEME_OPTIONS,
  STUDY_NOTE_FIELD_OPTIONS,
  DEFAULT_STUDY_NOTE_FIELDS
} from '../hooks/useSubjectStorage.js';

const DIFFICULTY_OPTIONS = [
  { id: 'E', label: 'Easy' },
  { id: 'M', label: 'Medium' },
  { id: 'H', label: 'Hard' }
];

const VOCAB_MODE_OPTIONS = [
  { id: 'definitions', label: 'Definitions' },
  { id: 'synonyms', label: 'Synonyms' },
  { id: 'antonyms', label: 'Antonyms' }
];

const FONT_LEVELS = [
  { id: 'xs', short: 'XS', label: 'Compact (15px)' },
  { id: 'sm', short: 'S', label: 'Medium (16px)' },
  { id: 'md', short: 'M', label: 'Default (17px)' },
  { id: 'lg', short: 'L', label: 'Large (18.5px)' },
  { id: 'xl', short: 'XL', label: 'Extra Large (20px)' }
];

const AUTO_NEXT_MODES = [
  { id: 'off', short: 'Off', label: 'No Auto-Next' },
  { id: 'correct', short: 'Correct Only', label: 'Auto-Next on Correct Only' },
  { id: 'always', short: 'Always', label: 'Auto-Next Always' }
];

function stripCategoryCodePrefix(title) {
  return String(title || '')
    .replace(/^C\d+[-_.]T\d+\s*[·\-:]\s*/i, '')
    .replace(/^C\d+\s*[·\-:]\s*/i, '')
    .trim();
}

export default function ControlSidebar({
  allSubjects = [],
  activeSubjectId,
  subjectTitle,
  engineType = 'fixed-mcq',
  prefs,
  updatePref,
  subtopics = [],
  selectedSubtopics = [],
  onChangeSubtopics,
  selectedDifficulties = [],
  onChangeDifficulties,
  difficultyCounts = { E: 0, M: 0, H: 0 },
  isCurrentStarred,
  onToggleCurrentStar,
  onOpenCreateExam,
  onOpenLadder,
  onOpenReview,
  onOpenStats,
  onPrintGuide,
  onDownloadBackup,
  onResetProgressByScope,
  mobileOpen = false,
  onCloseMobile,
  collapsed = false,
  onToggleCollapse
}) {
  const [sectionsOpen, setSectionsOpen] = useState({
    filters: true,
    fields: false,
    quiz: true,
    appearance: false
  });
  const [topicSearch, setTopicSearch] = useState('');

  // Reset Progress Modal State
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetScope, setResetScope] = useState('current');
  const [selectedResetSubjectIds, setSelectedResetSubjectIds] = useState([]);
  const [resetFreshSession, setResetFreshSession] = useState(true);
  const [clearNotesAndStars, setClearNotesAndStars] = useState(false);

  const toggleSection = (key) => {
    setSectionsOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Subtopic Filtering & Grouping
  const visibleSubtopics = useMemo(() => {
    const q = topicSearch.trim().toLowerCase();
    if (!q) return subtopics;
    return subtopics.filter((s) => s.title.toLowerCase().includes(q));
  }, [subtopics, topicSearch]);

  const groupedSubtopicRows = useMemo(() => {
    const hasCategoryGroups = visibleSubtopics.some((s) =>
      /^(C\d+)[-_]/i.test(String(s.id || ''))
    );

    if (!hasCategoryGroups) {
      return visibleSubtopics.map((sub) => ({ type: 'item', key: sub.id, sub }));
    }

    const buckets = new Map();
    const ungrouped = [];

    visibleSubtopics.forEach((sub) => {
      const match = String(sub.id || '').match(/^(C\d+)[-_]/i);
      if (match) {
        const groupCode = match[1].toUpperCase();
        if (!buckets.has(groupCode)) buckets.set(groupCode, []);
        buckets.get(groupCode).push(sub);
      } else {
        ungrouped.push(sub);
      }
    });

    const sortedCodes = Array.from(buckets.keys()).sort((a, b) => {
      const numA = parseInt(a.replace(/^C/i, ''), 10) || 0;
      const numB = parseInt(b.replace(/^C/i, ''), 10) || 0;
      return numA - numB;
    });

    const rows = [];
    sortedCodes.forEach((groupCode) => {
      const num = groupCode.replace(/^C/i, '');
      rows.push({
        type: 'group',
        key: `grp-${groupCode}`,
        label: `Category ${num} (${groupCode})`
      });
      const sortedItems = [...buckets.get(groupCode)].sort((a, b) =>
        stripCategoryCodePrefix(a.title).localeCompare(stripCategoryCodePrefix(b.title), undefined, {
          sensitivity: 'base'
        })
      );
      sortedItems.forEach((sub) => {
        rows.push({ type: 'item', key: sub.id, sub });
      });
    });

    ungrouped
      .sort((a, b) =>
        stripCategoryCodePrefix(a.title).localeCompare(stripCategoryCodePrefix(b.title), undefined, {
          sensitivity: 'base'
        })
      )
      .forEach((sub) => {
        rows.push({ type: 'item', key: sub.id, sub });
      });

    return rows;
  }, [visibleSubtopics]);

  const isAllSubtopics = !Array.isArray(selectedSubtopics) || selectedSubtopics.length === 0;
  const totalTopicItems = useMemo(
    () => subtopics.reduce((acc, s) => acc + (s.count || 0), 0),
    [subtopics]
  );

  const toggleSubtopic = (subId) => {
    const current = Array.isArray(selectedSubtopics) ? selectedSubtopics : [];
    const exists = current.includes(subId);
    let next = exists ? current.filter((x) => x !== subId) : [...current, subId];
    if (next.length === subtopics.length && subtopics.length > 0) {
      next = [];
    }
    onChangeSubtopics?.(next);
  };

  // Difficulty
  const isAllDifficulties =
    !Array.isArray(selectedDifficulties) || selectedDifficulties.length === 0;

  const toggleDifficulty = (diffId) => {
    const current = Array.isArray(selectedDifficulties) ? selectedDifficulties : [];
    const exists = current.includes(diffId);
    let next = exists ? current.filter((x) => x !== diffId) : [...current, diffId];
    if (next.length === DIFFICULTY_OPTIONS.length) {
      next = [];
    }
    onChangeDifficulties?.(next);
  };

  // Vocabulary Modes
  const activeVocabModes =
    Array.isArray(prefs.vocabModes) && prefs.vocabModes.length > 0
      ? prefs.vocabModes
      : ['definitions', 'synonyms', 'antonyms'];

  const toggleVocabMode = (modeId) => {
    const checked = activeVocabModes.includes(modeId);
    if (checked && activeVocabModes.length === 1) return;
    const next = checked
      ? activeVocabModes.filter((m) => m !== modeId)
      : [...activeVocabModes, modeId];
    updatePref('vocabModes', next);
  };

  // Unified Show Fields (Practice & Study)
  const activeFields = useMemo(
    () => ({ ...DEFAULT_STUDY_NOTE_FIELDS, ...(prefs.studyNotesFields || {}) }),
    [prefs.studyNotesFields]
  );

  const enabledFieldsCount = useMemo(
    () => STUDY_NOTE_FIELD_OPTIONS.filter((f) => activeFields[f.id] !== false).length,
    [activeFields]
  );

  const toggleField = (id) => {
    updatePref('studyNotesFields', {
      ...activeFields,
      [id]: activeFields[id] === false
    });
  };

  const setAllFields = (val) => {
    const next = {};
    STUDY_NOTE_FIELD_OPTIONS.forEach((f) => {
      next[f.id] = val;
    });
    updatePref('studyNotesFields', next);
  };

  const resetDefaultFields = () => {
    updatePref('studyNotesFields', { ...DEFAULT_STUDY_NOTE_FIELDS });
  };

  // Quiz Settings
  const activeAutoNextId =
    prefs.autoNextMode || (prefs.autoNext === true ? 'correct' : 'off');
  const activeAutoNextMeta =
    AUTO_NEXT_MODES.find((m) => m.id === activeAutoNextId) || AUTO_NEXT_MODES[0];

  const quizCheckboxItems = [
    { key: 'instantCheck', label: 'Instant Check' },
    { key: 'showCheckButton', label: 'Show Check Answer Button' },
    { key: 'shuffleOptions', label: 'Shuffle Options' },
    { key: 'showAnswer', label: 'Show Answer (Persistent)' }
  ];

  // Appearance
  const activeFontMeta =
    FONT_LEVELS.find((f) => f.id === (prefs.fontSize || 'md')) || FONT_LEVELS[2];
  const activeThemeMeta =
    THEME_OPTIONS.find((t) => t.id === prefs.theme) || THEME_OPTIONS[0];

  // Reset Modal Handlers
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
    if (resetScope === 'specific' && selectedResetSubjectIds.length === 0) return;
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

  const expandedContent = (
    <aside className="flex flex-col h-full w-[300px] min-w-[300px] max-w-[300px] bg-white border-l border-slate-200 dark:bg-slate-900 dark:border-slate-800 select-none overflow-x-hidden">
      {/* Header (Aligned h-12 with TopHeader & SubjectSidebar) */}
      <div className="flex items-center justify-between px-3.5 h-12 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <SlidersHorizontal className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200 truncate">
            Controls & Filters
          </span>
        </div>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden xl:inline-flex p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors shrink-0"
            title="Collapse Controls Sidebar"
            aria-label="Collapse Controls Sidebar"
          >
            <PanelRightClose className="w-4 h-4" />
          </button>
        )}

        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="xl:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label="Close Controls"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Scrollable Control Sections */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-3">
        {/* Quick Actions Bar (Create Exam, Chapter Review, Statistics, Vocab Ladder) */}
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              onCloseMobile?.();
              onOpenCreateExam();
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-extrabold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-2xs"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>Create Custom Exam</span>
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                onCloseMobile?.();
                onOpenReview();
              }}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-800 hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <BookCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className="truncate">Review</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onCloseMobile?.();
                onOpenStats();
              }}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-800 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">Statistics</span>
            </button>
          </div>

          {engineType === 'vocab' && (
            <button
              type="button"
              onClick={() => {
                onCloseMobile?.();
                onOpenLadder();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold bg-amber-50/80 text-amber-900 border border-amber-200/80 hover:bg-amber-100/70 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800/60 transition-colors"
            >
              <span className="flex items-center gap-2">
                <ListOrdered className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Vocab Ladder</span>
              </span>
              <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-75">
                Tiers
              </span>
            </button>
          )}
        </div>

        {/* Section 1: Topic Filters (Subtopics, Difficulty, Vocab Focus) */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection('filters')}
            className="w-full flex items-center justify-between px-3 py-2.5 bg-slate-50/80 dark:bg-slate-800/60 text-left"
          >
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
              <Filter className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Subtopics & Difficulty</span>
            </span>
            {sectionsOpen.filters ? (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {sectionsOpen.filters && (
            <div className="p-2.5 space-y-3 bg-white dark:bg-slate-900">
              {engineType === 'vocab' && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Vocabulary Mode
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {VOCAB_MODE_OPTIONS.map((m) => {
                      const checked = activeVocabModes.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleVocabMode(m.id)}
                          className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded-lg text-[11px] font-extrabold border transition-colors ${
                            checked
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3] shrink-0" />}
                          <span className="truncate">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Difficulty Multi-Select Pills */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Difficulty
                  </span>
                  {!isAllDifficulties && (
                    <button
                      type="button"
                      onClick={() => onChangeDifficulties?.([])}
                      className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Reset
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {DIFFICULTY_OPTIONS.map((opt) => {
                    const checked = !isAllDifficulties && selectedDifficulties.includes(opt.id);
                    const count = difficultyCounts[opt.id] || 0;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleDifficulty(opt.id)}
                        className={`py-1.5 px-1.5 rounded-lg text-[11px] font-bold border text-center transition-colors ${
                          checked
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {opt.label} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subtopics Checklist */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Subtopics ({isAllSubtopics ? 'All' : selectedSubtopics.length})
                  </span>
                  {!isAllSubtopics && (
                    <button
                      type="button"
                      onClick={() => onChangeSubtopics?.([])}
                      className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Select All
                    </button>
                  )}
                </div>

                {subtopics.length > 5 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                    <input
                      type="text"
                      value={topicSearch}
                      onChange={(e) => setTopicSearch(e.target.value)}
                      placeholder="Filter subtopics..."
                      className="w-full pl-8 pr-2.5 py-1 rounded-lg text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                )}

                <div className="max-h-48 overflow-y-auto pr-0.5 space-y-0.5 border border-slate-100 dark:border-slate-800 rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => onChangeSubtopics?.([])}
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-left text-xs transition-colors ${
                      isAllSubtopics
                        ? 'bg-indigo-50 text-indigo-900 font-extrabold dark:bg-indigo-950/60 dark:text-indigo-200'
                        : 'text-slate-700 font-semibold hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                          isAllSubtopics
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {isAllSubtopics && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                      <span>All Subtopics</span>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400">{totalTopicItems}</span>
                  </button>

                  {groupedSubtopicRows.map((row) => {
                    if (row.type === 'group') {
                      return (
                        <div
                          key={row.key}
                          className="px-2 pt-1.5 pb-0.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400"
                        >
                          {row.label}
                        </div>
                      );
                    }
                    const { sub } = row;
                    const checked = !isAllSubtopics && selectedSubtopics.includes(sub.id);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => toggleSubtopic(sub.id)}
                        className={`w-full flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-md text-left text-xs transition-colors ${
                          checked
                            ? 'bg-indigo-50/90 text-indigo-950 font-bold dark:bg-indigo-950/50 dark:text-indigo-200'
                            : 'text-slate-700 font-medium hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                              checked
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                          <span className="truncate">{sub.title}</span>
                        </div>
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 shrink-0">
                          {sub.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Unified Show Fields (Practice & Study Notes) */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection('fields')}
            className="w-full flex items-center justify-between px-3 py-2.5 bg-slate-50/80 dark:bg-slate-800/60 text-left"
          >
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
              <Eye className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>
                Show Fields ({enabledFieldsCount}/{STUDY_NOTE_FIELD_OPTIONS.length})
              </span>
            </span>
            {sectionsOpen.fields ? (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {sectionsOpen.fields && (
            <div className="p-2.5 space-y-2 bg-white dark:bg-slate-900">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Practice & Study Cards
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAllFields(true)}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    All
                  </button>
                  <span className="text-slate-300 dark:text-slate-600">|</span>
                  <button
                    type="button"
                    onClick={resetDefaultFields}
                    className="text-[11px] font-bold text-slate-500 hover:underline"
                  >
                    Default
                  </button>
                </div>
              </div>

              <div className="max-h-52 overflow-y-auto space-y-0.5 pr-0.5">
                {STUDY_NOTE_FIELD_OPTIONS.map((field) => {
                  const checked = activeFields[field.id] !== false;
                  return (
                    <button
                      key={field.id}
                      type="button"
                      onClick={() => toggleField(field.id)}
                      className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
                        checked
                          ? 'bg-indigo-50/70 text-indigo-950 font-bold dark:bg-indigo-950/40 dark:text-indigo-200'
                          : 'text-slate-600 font-medium hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="truncate">{field.label}</span>
                      <span
                        className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                          checked
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Section 3: Quiz & Practice Settings */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection('quiz')}
            className="w-full flex items-center justify-between px-3 py-2.5 bg-slate-50/80 dark:bg-slate-800/60 text-left"
          >
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
              <Settings2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Practice Behavior</span>
            </span>
            {sectionsOpen.quiz ? (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {sectionsOpen.quiz && (
            <div className="p-2.5 space-y-2.5 bg-white dark:bg-slate-900">
              {/* 3-Mode Auto-Next */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    <FastForward className="w-3 h-3 text-indigo-500" />
                    <span>Auto-Next</span>
                  </span>
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                    {activeAutoNextMeta.short}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {AUTO_NEXT_MODES.map((mode) => {
                    const active = activeAutoNextId === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => updatePref('autoNextMode', mode.id)}
                        title={mode.label}
                        className={`py-1 px-1 rounded-md text-[11px] font-extrabold transition-all truncate ${
                          active
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                        }`}
                      >
                        {mode.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quiz Checkboxes */}
              <div className="space-y-0.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                {quizCheckboxItems.map((item) => {
                  const checked = Boolean(prefs[item.key]);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => updatePref(item.key, !checked)}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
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

                <button
                  type="button"
                  onClick={onToggleCurrentStar}
                  className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-1.5">
                    <Star
                      className={`w-3.5 h-3.5 ${
                        isCurrentStarred ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                      }`}
                    />
                    <span>Star Current Question</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {isCurrentStarred ? 'On' : 'Off'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Section 4: Appearance & Display */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection('appearance')}
            className="w-full flex items-center justify-between px-3 py-2.5 bg-slate-50/80 dark:bg-slate-800/60 text-left"
          >
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
              <Palette className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Theme & Text Size</span>
            </span>
            {sectionsOpen.appearance ? (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {sectionsOpen.appearance && (
            <div className="p-2.5 space-y-3 bg-white dark:bg-slate-900">
              {/* Text Size */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    <Type className="w-3 h-3 text-indigo-500" />
                    <span>Text Size</span>
                  </span>
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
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

              {/* 5 Themes */}
              <div className="space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Study Atmosphere
                </div>
                <div className="space-y-1">
                  {THEME_OPTIONS.map((t) => {
                    const selected = activeThemeMeta.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => updatePref('theme', t.id)}
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left transition-colors ${
                          selected
                            ? 'bg-indigo-50 text-indigo-950 font-bold dark:bg-indigo-950/60 dark:text-white'
                            : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="flex items-center -space-x-1 shrink-0">
                            {t.swatches.map((hex, i) => (
                              <span
                                key={i}
                                className="w-3 h-3 rounded-full border border-slate-400/50"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <span className="text-xs font-bold truncate">{t.label}</span>
                        </div>
                        {selected && (
                          <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0 stroke-[3]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Status Bar Toggle */}
              <button
                type="button"
                onClick={() => updatePref('showFooterBar', !(prefs.showFooterBar !== false))}
                className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 border-t border-slate-100 dark:border-slate-800 pt-2"
              >
                <span>Show Bottom Status Bar</span>
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center border ${
                    prefs.showFooterBar !== false
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {prefs.showFooterBar !== false && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Footer: Print, Backup & Reset Progress */}
      <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 space-y-1.5 shrink-0">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onPrintGuide}
            className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span>Print PDF</span>
          </button>

          <button
            type="button"
            onClick={onDownloadBackup}
            className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Backup</span>
          </button>
        </div>

        <button
          type="button"
          onClick={openExpandedResetModal}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-[11px] font-extrabold text-rose-600 bg-rose-50/80 border border-rose-200/80 hover:bg-rose-100/80 dark:text-rose-400 dark:bg-rose-950/40 dark:border-rose-900/60 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Progress...</span>
        </button>
      </div>
    </aside>
  );

  const collapsedRailContent = (
    <aside className="flex flex-col items-center h-full w-14 min-w-[56px] max-w-[56px] bg-white border-l border-slate-200 dark:bg-slate-900 dark:border-slate-800 select-none overflow-x-hidden">
      <div className="w-full h-12 flex items-center justify-center border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-indigo-400 transition-colors"
          title="Expand Controls & Filters"
          aria-label="Expand Controls Sidebar"
        >
          <PanelRightOpen className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 w-full py-3 flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Filters & Options"
          className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-800 dark:text-slate-300 flex items-center justify-center transition-colors"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenCreateExam}
          title="Create Custom Exam"
          className="w-9 h-9 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 flex items-center justify-center shadow-2xs transition-colors"
        >
          <FilePlus2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenReview}
          title="Chapter Review"
          className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-800 dark:text-slate-300 flex items-center justify-center transition-colors"
        >
          <BookCheck className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenStats}
          title="Statistics"
          className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-600 dark:bg-slate-800 dark:text-slate-300 flex items-center justify-center transition-colors"
        >
          <BarChart3 className="w-4 h-4" />
        </button>

        {engineType === 'vocab' && (
          <button
            type="button"
            onClick={onOpenLadder}
            title="Vocab Ladder"
            className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300 flex items-center justify-center transition-colors"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden xl:block shrink-0 h-full">
        {collapsed ? collapsedRailContent : expandedContent}
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{expandedContent}</div>
        </div>
      )}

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