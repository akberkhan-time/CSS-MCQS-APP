import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  CheckCircle2,
  Search,
  Star,
  FileText,
  SlidersHorizontal,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  BookMarked,
  Lightbulb,
  Quote,
  Sparkles
} from 'lucide-react';
import EnrichmentBlocks from './EnrichmentBlocks.jsx';
import TagMetadataRenderer from './TagMetadataRenderer.jsx';
import {
  STUDY_NOTE_FIELD_OPTIONS,
  DEFAULT_STUDY_NOTE_FIELDS
} from '../hooks/useSubjectStorage.js';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];
const DIFF_LABELS = { E: 'Easy', M: 'Med', H: 'Hard' };

function getTermWord(entry) {
  if (!entry) return '';
  return typeof entry === 'string' ? entry : entry.word || '';
}

function getTermGloss(entry) {
  if (!entry || typeof entry === 'string') return '';
  return entry.gloss || entry.meaning || '';
}

function matchesSearch(q, term) {
  if (!term) return true;
  const vocabSynText = Array.isArray(q.studyRecord?.synonyms)
    ? q.studyRecord.synonyms
        .map((s) => `${getTermWord(s)} ${getTermGloss(s)}`)
        .join(' ')
    : '';
  const vocabAntText = Array.isArray(q.studyRecord?.antonyms)
    ? q.studyRecord.antonyms
        .map((a) => `${getTermWord(a)} ${getTermGloss(a)}`)
        .join(' ')
    : '';

  const haystacks = [
    q.prompt,
    q.question,
    q.explanation,
    q.holisticNote,
    q.subtopicTitle,
    q.studyRecord?.headword,
    q.studyRecord?.meaning,
    q.studyRecord?.example,
    vocabSynText,
    vocabAntText,
    q.tags?.urdu_meaning,
    q.tags?.trick,
    q.tags?.past_paper,
    q.tags?.rule,
    q.tags?.confusables,
    q.tags?.simple_explanation,
    q.tags?.root_etymology,
    q.tags?.pronunciation,
    q.tags?.register,
    q.tags?.css_usage_tip,
    q.tags?.memory_tip,
    q.tags?.related_urdu_idiom,
    q.tags?.pashto_related?.pashto,
    q.tags?.pashto_related?.roman,
    q.tags?.pashto_related?.urdu_meaning,
    q.tags?.pashto_related?.english_meaning,
    ...(Array.isArray(q.tags?.related_english_idioms) ? q.tags.related_english_idioms : []),
    ...(Array.isArray(q.tags?.collocations) ? q.tags.collocations : []),
    q.extra?.paper,
    q.extra?.syllabus_link,
    q.extra?.example,
    q.extra?.historical_context,
    q.extra?.memory_hook,
    q.extra?.essay_angle,
    q.extra?.academic_definition?.term,
    q.extra?.academic_definition?.definition,
    q.extra?.academic_definition?.source,
    q.extra?.case_study?.title,
    q.extra?.case_study?.takeaway,
    q.extra?.comparison?.versus,
    q.extra?.comparison?.difference,
    ...(Array.isArray(q.options) ? q.options : []),
    ...(Array.isArray(q.option_explanations) ? q.option_explanations : []),
    ...(Array.isArray(q.extra?.legal_reference) ? q.extra.legal_reference : []),
    ...(Array.isArray(q.extra?.scholarly_reference) ? q.extra.scholarly_reference : []),
    ...(Array.isArray(q.extra?.statistics) ? q.extra.statistics : []),
    ...(Array.isArray(q.extra?.key_facts) ? q.extra.key_facts : [])
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return haystacks.includes(term);
}

export default function StudyNotesView({
  questions = [],
  starredMap = {},
  onToggleStar,
  visibleFields,
  onChangeVisibleFields
}) {
  const [query, setQuery] = useState('');
  const [starredOnly, setStarredOnly] = useState(false);
  const [fieldsMenuOpen, setFieldsMenuOpen] = useState(false);
  const [perCardOptionsMap, setPerCardOptionsMap] = useState({});
  const [collapsedMap, setCollapsedMap] = useState({});
  const fieldsMenuRef = useRef(null);

  const activeFields = useMemo(
    () => ({ ...DEFAULT_STUDY_NOTE_FIELDS, ...(visibleFields || {}) }),
    [visibleFields]
  );

  useEffect(() => {
    const handleOutside = (e) => {
      if (fieldsMenuRef.current && !fieldsMenuRef.current.contains(e.target)) {
        setFieldsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const enabledCount = useMemo(
    () => STUDY_NOTE_FIELD_OPTIONS.filter((f) => activeFields[f.id] !== false).length,
    [activeFields]
  );

  const toggleField = (fieldId) => {
    const next = {
      ...activeFields,
      [fieldId]: activeFields[fieldId] === false
    };
    onChangeVisibleFields?.(next);
  };

  const setAllFields = (val) => {
    const next = {};
    STUDY_NOTE_FIELD_OPTIONS.forEach((f) => {
      next[f.id] = val;
    });
    onChangeVisibleFields?.(next);
  };

  const resetDefaultFields = () => {
    onChangeVisibleFields?.({ ...DEFAULT_STUDY_NOTE_FIELDS });
  };

  const visibleNotes = useMemo(() => {
    const term = query.trim().toLowerCase();
    return questions.filter((q) => {
      if (starredOnly && !starredMap[q.id]) return false;
      return matchesSearch(q, term);
    });
  }, [questions, query, starredOnly, starredMap]);

  const groupedSections = useMemo(() => {
    const map = new Map();
    visibleNotes.forEach((q) => {
      const secId = q.subtopicId || 'default-sec';
      if (!map.has(secId)) {
        map.set(secId, {
          subtopicId: secId,
          subtopicTitle: q.subtopicTitle || 'Study Notes',
          items: []
        });
      }
      map.get(secId).items.push(q);
    });
    return Array.from(map.values());
  }, [visibleNotes]);

  useEffect(() => {
    setCollapsedMap({});
  }, [questions]);

  const expandAll = () => setCollapsedMap({});
  const collapseAll = () => {
    const next = {};
    groupedSections.forEach((sec) => {
      next[sec.subtopicId] = true;
    });
    setCollapsedMap(next);
  };

  const toggleSection = (subtopicId) => {
    setCollapsedMap((prev) => ({
      ...prev,
      [subtopicId]: !prev[subtopicId]
    }));
  };

  const toggleCardOptions = (id) => {
    setPerCardOptionsMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-5 space-y-4">
      {/* Top Toolbar: Search + Show Fields + Starred + Expand All / Collapse All */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search words, Urdu meanings, tricks, questions, citations, cases..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          {/* Field Visibility Checkbox Dropdown */}
          <div className="relative" ref={fieldsMenuRef}>
            <button
              type="button"
              onClick={() => setFieldsMenuOpen((o) => !o)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border transition-colors ${
                fieldsMenuOpen
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Show Fields ({enabledCount}/{STUDY_NOTE_FIELD_OPTIONS.length})</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-80" />
            </button>

            {fieldsMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-72 sm:w-80 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl z-40 overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-700">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Study Card Sections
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

                <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
                  {STUDY_NOTE_FIELD_OPTIONS.map((field) => {
                    const checked = activeFields[field.id] !== false;
                    return (
                      <button
                        key={field.id}
                        type="button"
                        onClick={() => toggleField(field.id)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                          checked
                            ? 'bg-indigo-50/70 text-indigo-950 font-bold dark:bg-indigo-950/40 dark:text-indigo-200'
                            : 'text-slate-600 font-medium hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span>{field.label}</span>
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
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
              </div>
            )}
          </div>

          {/* Starred Only Filter */}
          <button
            type="button"
            onClick={() => setStarredOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border transition-colors ${
              starredOnly
                ? 'bg-amber-50 border-amber-300 text-amber-900 dark:bg-amber-950/50 dark:border-amber-700 dark:text-amber-200'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${
                starredOnly ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
              }`}
            />
            <span>Starred</span>
          </button>
        </div>

        {/* Subtopic Accordion Summary + Expand All / Collapse All */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
            Revision Sheet {'\u00B7'} {groupedSections.length} Subtopic(s) {'\u00B7'} {visibleNotes.length} Items
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={expandAll}
              disabled={groupedSections.length === 0}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
            >
              <ChevronsUpDown className="w-3.5 h-3.5" />
              <span>Expand All</span>
            </button>
            <button
              type="button"
              onClick={collapseAll}
              disabled={groupedSections.length === 0}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
            >
              <ChevronsDownUp className="w-3.5 h-3.5" />
              <span>Collapse All</span>
            </button>
          </div>
        </div>
      </div>

      {groupedSections.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm font-semibold text-slate-500">
          No revision entries match your search.
        </div>
      ) : (
        <div className="space-y-4">
          {groupedSections.map((section) => {
            const isCollapsed = Boolean(collapsedMap[section.subtopicId]);

            return (
              <section
                key={section.subtopicId}
                className="rounded-2xl bg-slate-100/75 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                {/* Collapsible Subtopic Header */}
                <button
                  type="button"
                  onClick={() => toggleSection(section.subtopicId)}
                  className="w-full flex items-center justify-between px-4 sm:px-5 py-3 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors text-left"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    )}
                    <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                      {section.subtopicTitle}
                    </span>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 shrink-0">
                    {section.items.length} {section.items.length === 1 ? 'item' : 'items'}
                  </span>
                </button>

                {/* Subtopic Cards */}
                {!isCollapsed && (
                  <div className="p-3 sm:p-4 space-y-3.5">
                    {section.items.map((q, idx) => {
                      const isStarred = Boolean(starredMap[q.id]);
                      const isVocab = q.studyRecord?.type === 'vocab';

                      if (isVocab) {
                        const rec = q.studyRecord;
                        const tags = q.tags || {};
                        const urduMeaning = tags.urdu_meaning;
                        const memoryHook = tags.trick;

                        return (
                          <article
                            key={q.id}
                            className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 sm:p-5 space-y-3.5"
                          >
                            {/* Vocab Header: Headword + POS + Meaning + Urdu Meaning + Memory Trick */}
                            <div className="flex flex-wrap items-start justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                                <span className="text-xs font-mono font-extrabold text-indigo-600 dark:text-indigo-400">
                                  {idx + 1}.
                                </span>
                                <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-indigo-950 dark:text-white">
                                  {rec.headword}
                                </h3>
                                {rec.pos && (
                                  <span className="text-xs sm:text-sm italic font-semibold text-indigo-600 dark:text-indigo-400">
                                    ({rec.pos})
                                  </span>
                                )}
                                {activeFields.answer !== false && rec.meaning && (
                                  <>
                                    <span className="text-slate-300 dark:text-slate-600">
                                      {'\u2014'}
                                    </span>
                                    <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                                      {rec.meaning}
                                    </span>
                                  </>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {urduMeaning && (
                                  <span
                                    dir="auto"
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs sm:text-sm font-bold bg-emerald-50 text-emerald-950 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/70"
                                  >
                                    <BookMarked className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                    <span>{urduMeaning}</span>
                                  </span>
                                )}
                                {activeFields.memoryHook !== false && memoryHook && (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-950 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/70">
                                    <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                                    <span>{memoryHook}</span>
                                  </span>
                                )}
                                {activeFields.metaBadges !== false && (
                                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                    {DIFF_LABELS[q.difficulty] || 'Med'}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onToggleStar?.(q.id)}
                                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                                  title={isStarred ? 'Unstar' : 'Star word'}
                                >
                                  <Star
                                    className={`w-4 h-4 ${
                                      isStarred
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'text-slate-300 dark:text-slate-600'
                                    }`}
                                  />
                                </button>
                              </div>
                            </div>

                            {/* Side-by-Side Synonyms & Antonyms Cards with Glosses */}
                            {(rec.synonyms?.length > 0 || rec.antonyms?.length > 0) && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/30 dark:border-emerald-900/50 dark:bg-emerald-950/20 p-3.5 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                      Synonyms
                                    </span>
                                    <span className="text-[11px] font-semibold text-slate-400">
                                      {rec.synonyms?.length || 0} terms
                                    </span>
                                  </div>
                                  {rec.synonyms?.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                      {rec.synonyms.map((s, sIdx) => {
                                        const word = getTermWord(s);
                                        const gloss = getTermGloss(s);
                                        return (
                                          <span
                                            key={sIdx}
                                            className="inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200/90 dark:border-emerald-800/70 text-xs shadow-2xs"
                                          >
                                            <strong className="font-extrabold text-emerald-800 dark:text-emerald-300">
                                              {word}
                                            </strong>
                                            {gloss && (
                                              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                                                ({gloss})
                                              </span>
                                            )}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <p className="text-xs text-slate-400 italic">None listed</p>
                                  )}
                                </div>

                                <div className="rounded-xl border border-rose-200/80 bg-rose-50/30 dark:border-rose-900/50 dark:bg-rose-950/20 p-3.5 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                                      Antonyms
                                    </span>
                                    <span className="text-[11px] font-semibold text-slate-400">
                                      {rec.antonyms?.length || 0} terms
                                    </span>
                                  </div>
                                  {rec.antonyms?.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                      {rec.antonyms.map((a, aIdx) => {
                                        const word = getTermWord(a);
                                        const gloss = getTermGloss(a);
                                        return (
                                          <span
                                            key={aIdx}
                                            className="inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-200/90 dark:border-rose-800/70 text-xs shadow-2xs"
                                          >
                                            <strong className="font-extrabold text-rose-800 dark:text-rose-300">
                                              {word}
                                            </strong>
                                            {gloss && (
                                              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                                                ({gloss})
                                              </span>
                                            )}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <p className="text-xs text-slate-400 italic">None listed</p>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Sentence Example + Holistic Note + CSS Usage Explanation + Tags */}
                            <div className="space-y-2 pt-0.5 text-xs sm:text-[15px] font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                              {activeFields.example !== false && rec.example && (
                                <div className="flex items-start gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 px-3 py-2 italic text-slate-800 dark:text-slate-200">
                                  <Quote className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                                  <span>
                                    {'\u201C'}
                                    {rec.example}
                                    {'\u201D'}
                                  </span>
                                </div>
                              )}

                              {activeFields.explanation !== false && q.holisticNote && (
                                <div className="flex items-start gap-2 rounded-lg bg-amber-50/90 border border-amber-200/80 dark:bg-amber-950/40 dark:border-amber-800/70 px-3 py-2 text-xs sm:text-sm font-semibold text-amber-950 dark:text-amber-200">
                                  <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                  <p>{q.holisticNote}</p>
                                </div>
                              )}

                              {activeFields.explanation !== false &&
                                rec.explanation &&
                                rec.explanation !== rec.meaning && <p>{rec.explanation}</p>}

                              {activeFields.customTags !== false && (
                                <TagMetadataRenderer
                                  tags={tags}
                                  excludeKeys={['urdu_meaning', 'trick', 'past_paper']}
                                />
                              )}
                            </div>
                          </article>
                        );
                      }

                      const correctText = q.options?.[q.correctIndex] || '';
                      const correctLetter = OPTION_LETTERS[q.correctIndex] || 'A';
                      const correctOptTag = q.option_tags?.[q.correctIndex];
                      const showAllOpts =
                        activeFields.optionBreakdown !== false || Boolean(perCardOptionsMap[q.id]);
                      const hasOptionDetails =
                        Array.isArray(q.options) &&
                        q.options.length > 0 &&
                        Array.isArray(q.option_explanations) &&
                        q.option_explanations.some(Boolean);

                      return (
                        <article
                          key={q.id}
                          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 sm:p-5 space-y-3.5"
                        >
                          {/* Header Row */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-mono font-extrabold text-indigo-600 dark:text-indigo-400">
                                {idx + 1}.
                              </span>
                              {activeFields.metaBadges !== false && q.tags?.past_paper && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-extrabold bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                                  <FileText className="w-3 h-3" />
                                  <span>{q.tags.past_paper}</span>
                                </span>
                              )}
                              {activeFields.metaBadges !== false && (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                  {DIFF_LABELS[q.difficulty] || 'Med'}
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => onToggleStar?.(q.id)}
                              className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                              title={isStarred ? 'Unstar' : 'Star entry'}
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  isStarred
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-300 dark:text-slate-600'
                                }`}
                              />
                            </button>
                          </div>

                          {/* Question Stem */}
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                            {q.question || q.prompt}
                          </h3>

                          {/* Highlighted Correct Answer Pill */}
                          {activeFields.answer !== false && (
                            <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 dark:bg-emerald-950/35 dark:border-emerald-800/70 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-emerald-950 dark:text-emerald-200">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span>
                                  ({correctLetter}) {correctText}
                                </span>
                              </div>
                              {correctOptTag && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide bg-white/80 text-emerald-800 border border-emerald-200 dark:bg-slate-900 dark:text-emerald-300 dark:border-emerald-800">
                                  {correctOptTag}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Holistic Note / Key Takeaway */}
                          {activeFields.holisticNote !== false && q.holisticNote && (
                            <div className="flex items-start gap-2 rounded-xl bg-amber-50/90 border border-amber-200/90 dark:bg-amber-950/40 dark:border-amber-800/70 px-3 py-2 text-xs sm:text-sm font-semibold text-amber-950 dark:text-amber-200 leading-relaxed">
                              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                              <p>{q.holisticNote}</p>
                            </div>
                          )}

                          {/* Core Explanation */}
                          {activeFields.explanation !== false && q.explanation && (
                            <p className="text-xs sm:text-[14px] font-medium text-slate-700 dark:text-slate-300 leading-relaxed">
                              {q.explanation}
                            </p>
                          )}

                          {/* Structured Exam Rules, Hooks, Urdu, Pashto & Idiom Tags */}
                          {activeFields.customTags !== false && (
                            <TagMetadataRenderer
                              tags={q.tags}
                              excludeKeys={['past_paper']}
                            />
                          )}

                          {/* All-Options Breakdown */}
                          {hasOptionDetails && (
                            <div>
                              {activeFields.optionBreakdown === false && (
                                <button
                                  type="button"
                                  onClick={() => toggleCardOptions(q.id)}
                                  className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
                                >
                                  {showAllOpts ? (
                                    <>
                                      <ChevronUp className="w-3.5 h-3.5" />
                                      <span>Hide Option-by-Option Breakdown</span>
                                    </>
                                  ) : (
                                    <>
                                      <ChevronDown className="w-3.5 h-3.5" />
                                      <span>Show All 4 Options Breakdown</span>
                                    </>
                                  )}
                                </button>
                              )}

                              {showAllOpts && (
                                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {q.options.map((optText, optIdx) => {
                                    const isCorr = optIdx === q.correctIndex;
                                    const oTag = q.option_tags?.[optIdx];
                                    const oExp = q.option_explanations?.[optIdx];
                                    return (
                                      <div
                                        key={optIdx}
                                        className={`p-2.5 rounded-xl border text-xs space-y-1 ${
                                          isCorr
                                            ? 'bg-emerald-50/50 border-emerald-200 dark:bg-emerald-950/25 dark:border-emerald-800/60'
                                            : 'bg-slate-50/70 border-slate-200/80 dark:bg-slate-800/40 dark:border-slate-700/70'
                                        }`}
                                      >
                                        <div className="flex items-center justify-between gap-1.5">
                                          <span className="font-extrabold text-slate-900 dark:text-white">
                                            {OPTION_LETTERS[optIdx]}. {optText}
                                          </span>
                                          {oTag && (
                                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-white text-slate-600 border border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 shrink-0">
                                              {oTag}
                                            </span>
                                          )}
                                        </div>
                                        {oExp && (
                                          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                            {oExp}
                                          </p>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Modular Enriched Schema Blocks */}
                          <EnrichmentBlocks question={q} visibleFields={activeFields} />
                        </article>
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
  );
}
