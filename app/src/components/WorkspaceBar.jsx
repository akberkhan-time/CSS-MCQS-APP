import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Search,
  SlidersHorizontal
} from 'lucide-react';

const DIFFICULTY_OPTIONS = [
  { id: 'E', label: 'Easy' },
  { id: 'M', label: 'Medium' },
  { id: 'H', label: 'Hard' }
];

function stripCategoryCodePrefix(title) {
  return String(title || '')
    .replace(/^C\d+[-_.]T\d+\s*[·\-:]\s*/i, '')
    .replace(/^C\d+\s*[·\-:]\s*/i, '')
    .trim();
}

export default function WorkspaceBar({
  workspaceMode,
  onChangeMode,
  subtopics = [],
  selectedSubtopics = [],
  onChangeSubtopics,
  selectedDifficulties = [],
  onChangeDifficulties,
  difficultyCounts = { E: 0, M: 0, H: 0 },
  currentIndex,
  totalFiltered,
  onPrev,
  onNext,
  onJumpTo,
  mobileHidden = false
}) {
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [topicSearch, setTopicSearch] = useState('');
  const barRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (barRef.current && !barRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const visibleSubtopics = useMemo(() => {
    const q = topicSearch.trim().toLowerCase();
    if (!q) return subtopics;
    return subtopics.filter((s) => s.title.toLowerCase().includes(q));
  }, [subtopics, topicSearch]);

  // Group C1/C2 categories and sort subtopics strictly in alphabetical order (A -> Z)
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

  const selectedTopicItems = useMemo(() => {
    if (isAllSubtopics) return totalTopicItems;
    return subtopics
      .filter((s) => selectedSubtopics.includes(s.id))
      .reduce((acc, s) => acc + (s.count || 0), 0);
  }, [subtopics, selectedSubtopics, isAllSubtopics, totalTopicItems]);

  const toggleSubtopic = (subId) => {
    const current = Array.isArray(selectedSubtopics) ? selectedSubtopics : [];
    const exists = current.includes(subId);
    let next = exists ? current.filter((x) => x !== subId) : [...current, subId];
    if (next.length === subtopics.length && subtopics.length > 0) {
      next = [];
    }
    onChangeSubtopics?.(next);
  };

  const subtopicButtonLabel = useMemo(() => {
    if (isAllSubtopics) return `All Subtopics (${totalTopicItems})`;
    if (selectedSubtopics.length === 1) {
      const found = subtopics.find((s) => s.id === selectedSubtopics[0]);
      return found ? `${found.title} (${found.count})` : `1 Subtopic (${selectedTopicItems})`;
    }
    return `${selectedSubtopics.length} Subtopics (${selectedTopicItems})`;
  }, [isAllSubtopics, totalTopicItems, selectedSubtopics, subtopics, selectedTopicItems]);

  const isAllDifficulties =
    !Array.isArray(selectedDifficulties) || selectedDifficulties.length === 0;

  const totalDifficultyItems =
    (difficultyCounts.E || 0) + (difficultyCounts.M || 0) + (difficultyCounts.H || 0);

  const toggleDifficulty = (diffId) => {
    const current = Array.isArray(selectedDifficulties) ? selectedDifficulties : [];
    const exists = current.includes(diffId);
    let next = exists ? current.filter((x) => x !== diffId) : [...current, diffId];
    if (next.length === DIFFICULTY_OPTIONS.length) {
      next = [];
    }
    onChangeDifficulties?.(next);
  };

  const difficultyButtonLabel = useMemo(() => {
    if (isAllDifficulties) return 'Difficulty: All';
    const labels = DIFFICULTY_OPTIONS.filter((d) => selectedDifficulties.includes(d.id)).map(
      (d) => d.label
    );
    return `Difficulty: ${labels.join(', ')}`;
  }, [isAllDifficulties, selectedDifficulties]);

  const activeFilterCount =
    (isAllSubtopics ? 0 : 1) + (isAllDifficulties ? 0 : 1);

  return (
    <div
      ref={barRef}
      className={`bg-slate-50/95 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-5 shrink-0 transition-all duration-200 ${
        mobileHidden
          ? 'max-lg:max-h-0 max-lg:py-0 max-lg:opacity-0 max-lg:overflow-hidden max-lg:border-b-0 max-lg:pointer-events-none py-2'
          : 'py-2 opacity-100'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Left: Mode Switch + Compact Mobile Filter Toggle + Desktop/Expanded Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-200/80 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => onChangeMode('practice')}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-bold transition-all ${
                workspaceMode === 'practice'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Practice</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeMode('study')}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-bold transition-all ${
                workspaceMode === 'study'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Study Notes</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className={`md:hidden inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-xs font-bold border transition-colors ${
              mobileFiltersOpen || activeFilterCount > 0
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white text-indigo-700 font-extrabold">
                {activeFilterCount}
              </span>
            )}
          </button>

          <div
            className={`${
              mobileFiltersOpen ? 'flex w-full pt-1 md:pt-0 md:w-auto' : 'hidden md:flex'
            } flex-wrap items-center gap-2`}
          >
            {/* Dropdown 1: Multi-Select Subtopics Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'subtopic' ? null : 'subtopic'))}
                className={`inline-flex items-center justify-between gap-2 h-10 px-3 rounded-xl text-xs font-bold border transition-colors max-w-[240px] ${
                  !isAllSubtopics
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'
                }`}
              >
                <span className="truncate">{subtopicButtonLabel}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-80" />
              </button>

              {openMenu === 'subtopic' && (
                <div className="absolute left-0 mt-1.5 w-72 sm:w-80 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl z-40 overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-700">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Subtopics (A–Z · Multi-Select)
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeSubtopics?.([])}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
                    >
                      Select All
                    </button>
                  </div>

                  {subtopics.length > 6 && (
                    <div className="p-2 border-b border-slate-100 dark:border-slate-800">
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
                    </div>
                  )}

                  <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => onChangeSubtopics?.([])}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                        isAllSubtopics
                          ? 'bg-indigo-50 text-indigo-900 font-extrabold dark:bg-indigo-950/60 dark:text-indigo-200'
                          : 'text-slate-700 font-semibold hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border ${
                            isAllSubtopics
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {isAllSubtopics && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span>All Subtopics</span>
                      </div>
                      <span className="text-[11px] font-bold text-slate-400">
                        {totalTopicItems}
                      </span>
                    </button>

                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                    {groupedSubtopicRows.map((row) => {
                      if (row.type === 'group') {
                        return (
                          <div
                            key={row.key}
                            className="px-2.5 pt-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400"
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
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                            checked
                              ? 'bg-indigo-50/90 text-indigo-950 font-bold dark:bg-indigo-950/50 dark:text-indigo-200'
                              : 'text-slate-700 font-medium hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                checked
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3 stroke-[3]" />}
                            </span>
                            <span className="truncate">{sub.title}</span>
                          </div>
                          <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 shrink-0">
                            {sub.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Dropdown 2: Multi-Select Difficulty Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'difficulty' ? null : 'difficulty'))}
                className={`inline-flex items-center justify-between gap-2 h-10 px-3 rounded-xl text-xs font-bold border transition-colors max-w-[210px] ${
                  !isAllDifficulties
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800'
                }`}
              >
                <span className="truncate">{difficultyButtonLabel}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-80" />
              </button>

              {openMenu === 'difficulty' && (
                <div className="absolute left-0 mt-1.5 w-60 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl z-40 overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-700">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Difficulty (Multi)
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeDifficulties?.([])}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
                    >
                      Select All
                    </button>
                  </div>

                  <div className="p-1.5 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => onChangeDifficulties?.([])}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                        isAllDifficulties
                          ? 'bg-indigo-50 text-indigo-900 font-extrabold dark:bg-indigo-950/60 dark:text-indigo-200'
                          : 'text-slate-700 font-semibold hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border ${
                            isAllDifficulties
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {isAllDifficulties && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span>All Difficulties</span>
                      </div>
                      <span className="text-[11px] font-bold text-slate-400">
                        {totalDifficultyItems}
                      </span>
                    </button>

                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                    {DIFFICULTY_OPTIONS.map((opt) => {
                      const checked = !isAllDifficulties && selectedDifficulties.includes(opt.id);
                      const count = difficultyCounts[opt.id] || 0;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleDifficulty(opt.id)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                            checked
                              ? 'bg-indigo-50/90 text-indigo-950 font-bold dark:bg-indigo-950/50 dark:text-indigo-200'
                              : 'text-slate-700 font-medium hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                checked
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3 stroke-[3]" />}
                            </span>
                            <span>{opt.label}</span>
                          </div>
                          <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 shrink-0">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Touchscreen-Optimized Sequential Navigator */}
        {workspaceMode === 'practice' ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              disabled={totalFiltered === 0 || currentIndex === 0}
              className="inline-flex items-center justify-center gap-1.5 h-10 min-w-[92px] sm:min-w-[108px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-extrabold bg-white border border-slate-300 text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-400 active:scale-[0.98] transition-all disabled:opacity-40 disabled:pointer-events-none dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-1 px-3 h-10 rounded-xl bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-700 text-xs sm:text-sm font-mono font-semibold text-slate-600 dark:text-slate-300">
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
              className="inline-flex items-center justify-center gap-1.5 h-10 min-w-[92px] sm:min-w-[108px] px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-extrabold bg-indigo-600 text-white shadow-xs hover:bg-indigo-700 active:scale-[0.98] transition-all disabled:opacity-40 disabled:pointer-events-none"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        ) : (
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Showing <span className="font-extrabold text-slate-900 dark:text-white">{totalFiltered}</span> revision entries
          </div>
        )}
      </div>
    </div>
  );
}
