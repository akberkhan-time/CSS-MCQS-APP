import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  X,
  Zap,
  ChevronRight,
  Check,
  RotateCcw,
  Layers,
  CreditCard,
  List,
  BookMarked,
  Lightbulb,
  CheckCircle2,
  XCircle,
  Star,
  SlidersHorizontal,
  AlertTriangle,
  Quote,
  Languages,
  Award
} from 'lucide-react';
import {
  buildVocabGraph,
  buildCrossMatrixPass,
  CROSS_MATRIX_MODE_IDS
} from '../engines/vocabEngine.js';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];
const DRILL_FIELDS_STORAGE_KEY = 'css_prep_rapid_drill_fields_v1';
const DRILL_MATRIX_STORAGE_KEY = 'css_prep_rapid_drill_matrix_v1';

const MATRIX_MODE_PILLS = [
  { id: 'syn-syn', label: 'Syn\u2194Syn', title: 'Synonym paired with Synonym (no headword shown)' },
  { id: 'ant-ant', label: 'Ant\u2194Ant', title: 'Antonym paired with co-Antonym (same opposite pole)' },
  { id: 'syn-ant', label: 'Syn\u2194Ant', title: 'Synonym vs Antonym cross-pole (bidirectional)' },
  { id: 'gloss-cross', label: 'Gloss', title: 'Synonym/Antonym paired with its meaning (bidirectional)' },
  { id: 'hw-syn', label: 'HW\u2194Syn', title: 'Headword paired with Synonym (bidirectional)' },
  { id: 'hw-ant', label: 'HW\u2194Ant', title: 'Headword paired with Antonym (bidirectional)' },
  { id: 'hw-def', label: 'HW\u2194Def', title: 'Headword paired with Definition (bidirectional)' }
];

const DEFAULT_MATRIX_PREFS = {
  modes: [...CROSS_MATRIX_MODE_IDS],
  includeTraps: true
};

const DRILL_FIELD_OPTIONS = [
  { id: 'optionMeanings', label: 'Option Meanings (Why Right/Wrong)', defaultOn: true },
  { id: 'explanation', label: 'Core Explanation', defaultOn: true },
  { id: 'urduMeaning', label: 'Urdu Meaning', defaultOn: true },
  { id: 'memoryHook', label: 'Memory Hook / Key Takeaway', defaultOn: true },
  { id: 'examRule', label: 'Exam Rule & Confusable Trap', defaultOn: false },
  { id: 'exampleContext', label: 'Example / Usage Sentence', defaultOn: false },
  { id: 'synAntChips', label: 'Synonyms & Antonyms Strip', defaultOn: false },
  { id: 'pashtoParallel', label: 'Pashto Equivalent', defaultOn: false },
  { id: 'sourceBadges', label: 'Past Paper & Legal/Key Facts', defaultOn: false }
];

const DEFAULT_DRILL_FIELDS = DRILL_FIELD_OPTIONS.reduce((acc, item) => {
  acc[item.id] = item.defaultOn;
  return acc;
}, {});

function readStoredDrillFields() {
  try {
    const raw = localStorage.getItem(DRILL_FIELDS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DRILL_FIELDS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_DRILL_FIELDS };
    return { ...DEFAULT_DRILL_FIELDS, ...parsed };
  } catch {
    return { ...DEFAULT_DRILL_FIELDS };
  }
}

function readStoredMatrixPrefs() {
  try {
    const raw = localStorage.getItem(DRILL_MATRIX_STORAGE_KEY);
    if (!raw) return { modes: [...DEFAULT_MATRIX_PREFS.modes], includeTraps: true };
    const parsed = JSON.parse(raw);
    const validModes = Array.isArray(parsed?.modes)
      ? parsed.modes.filter((m) => CROSS_MATRIX_MODE_IDS.includes(m))
      : [];
    return {
      modes: validModes.length > 0 ? validModes : [...DEFAULT_MATRIX_PREFS.modes],
      includeTraps: typeof parsed?.includeTraps === 'boolean' ? parsed.includeTraps : true
    };
  } catch {
    return { modes: [...DEFAULT_MATRIX_PREFS.modes], includeTraps: true };
  }
}

function createMulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)) >>> 0;
}

function shuffleWithSeed(items, seedStr) {
  const arr = [...items];
  const rand = createMulberry32(hashSeed(seedStr));
  rand();
  rand();
  rand();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getIsDesktopViewport() {
  if (typeof window === 'undefined') return true;
  return window.innerWidth >= 1024;
}

function parseRapidOptionMeaning(question, origIdx, optText) {
  const rawExp = question?.option_explanations?.[origIdx];
  if (typeof rawExp === 'string' && rawExp.trim()) {
    return { trapLabel: '', text: rawExp.trim() };
  }

  const rawDetail = question?.optionDetails?.[origIdx];
  if (typeof rawDetail !== 'string' || !rawDetail.trim()) {
    return { trapLabel: '', text: '' };
  }

  let cleaned = rawDetail.trim().replace(/^(?:Correct|Distractor|Incorrect)\s*:\s*/i, '');
  let trapLabel = '';
  const trapMatch = cleaned.match(/\[(Opposite trap|Same-pole trap)\]\s*/i);
  if (trapMatch) {
    trapLabel = trapMatch[1];
    cleaned = cleaned.replace(trapMatch[0], '').trim();
  }

  // Split strictly on spaced em-dash so hyphenated terms like "Strait-laced" stay intact
  const emIdx = cleaned.indexOf(' \u2014 ');
  if (emIdx !== -1) {
    const term = cleaned.slice(0, emIdx).replace(/^["'\u201C]|["'\u201D]$/g, '').trim();
    const rest = cleaned.slice(emIdx + 3).trim();
    if (term.toLowerCase() === String(optText || '').trim().toLowerCase()) {
      return { trapLabel, text: rest };
    }
    return { trapLabel, text: rest ? `${term} \u2014 ${rest}` : term };
  }

  const parenMatch = cleaned.match(/^\(([^)]+)\)\s*:\s*(.+)$/);
  if (parenMatch) {
    const term = parenMatch[1].replace(/^["'\u201C]|["'\u201D]$/g, '').trim();
    const rest = parenMatch[2].trim();
    return { trapLabel, text: `${term} \u2014 ${rest}` };
  }

  return { trapLabel, text: cleaned };
}

function getTermListPreview(entries, limit = 5) {
  if (!Array.isArray(entries) || entries.length === 0) return '';
  return entries
    .slice(0, limit)
    .map((item) => (typeof item === 'string' ? item : item?.word || ''))
    .filter(Boolean)
    .join(', ');
}

function getRelationBadgeClasses(relationId) {
  switch (relationId) {
    case 'syn-syn':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
    case 'ant-ant':
      return 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
    case 'syn-ant':
      return 'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800';
    case 'gloss-cross':
      return 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  }
}

export default function RapidDrillModal({
  isOpen,
  onClose,
  subjectId,
  subjectTitle,
  topicId,
  topicTitle,
  engineType = 'fixed-mcq',
  rawTopicJson,
  filteredQuestions = [],
  vocabModes = ['definitions', 'synonyms', 'antonyms'],
  starredMap = {},
  onToggleStar
}) {
  const isVocabTopic =
    engineType === 'vocab' ||
    (filteredQuestions.length > 0 && filteredQuestions[0]?.studyRecord?.type === 'vocab');

  const [drillMode, setDrillMode] = useState(() =>
    getIsDesktopViewport() ? 'card' : 'scroll'
  );

  // Cross-matrix mode toggles (persisted separately so Practice Mode remains untouched)
  const [matrixPrefs, setMatrixPrefs] = useState(() => readStoredMatrixPrefs());
  const activeMatrixModes = matrixPrefs.modes;
  const includeTraps = matrixPrefs.includeTraps;

  // Top-bar Field Visibility Filter State (default: 4 essential fields ON, extras OFF)
  const [drillFields, setDrillFields] = useState(() => readStoredDrillFields());
  const [fieldMenuOpen, setFieldMenuOpen] = useState(false);

  // Stateless session state (resets automatically whenever modal opens/closes)
  const [cards, setCards] = useState([]);
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState({});
  const [stats, setStats] = useState({ answered: 0, correct: 0, streak: 0 });
  const [cycleCount, setCycleCount] = useState(1);

  const deckRef = useRef([]);
  const cycleRef = useRef(0);
  const seqRef = useRef(0);
  const seenPairKeysRef = useRef(new Set());
  const scrollContainerRef = useRef(null);
  const fieldDropdownRef = useRef(null);

  // Precompute semantic graph once per topic JSON for instant collision-free distractor lookups
  const vocabGraph = useMemo(() => {
    if (!isVocabTopic || !rawTopicJson || !Array.isArray(rawTopicJson.sections)) return null;
    return buildVocabGraph(rawTopicJson, subjectId, topicId);
  }, [isVocabTopic, rawTopicJson, subjectId, topicId]);

  const enabledFieldCount = useMemo(
    () => DRILL_FIELD_OPTIONS.filter((f) => Boolean(drillFields[f.id])).length,
    [drillFields]
  );

  const updateDrillFields = useCallback((updater) => {
    setDrillFields((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem(DRILL_FIELDS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const updateMatrixPrefs = useCallback((next) => {
    setMatrixPrefs(next);
    try {
      localStorage.setItem(DRILL_MATRIX_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const toggleDrillField = (fieldId) => {
    updateDrillFields((prev) => ({ ...prev, [fieldId]: !prev[fieldId] }));
  };

  // Close field dropdown when clicking outside
  useEffect(() => {
    if (!fieldMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (fieldDropdownRef.current && !fieldDropdownRef.current.contains(e.target)) {
        setFieldMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [fieldMenuOpen]);

  // Active subtopic IDs & difficulty codes inferred from currently filtered questions
  const activeFilterSignature = useMemo(() => {
    const subIds = new Set();
    const diffs = new Set();
    filteredQuestions.forEach((q) => {
      if (q.subtopicId) subIds.add(q.subtopicId);
      if (q.difficulty) diffs.add(q.difficulty);
    });
    return {
      subtopicIds: subIds,
      difficulties: diffs,
      key: `${subjectId}::${topicId}::${Array.from(subIds).sort().join(',')}::${Array.from(diffs)
        .sort()
        .join(',')}`
    };
  }, [filteredQuestions, subjectId, topicId]);

  const buildCyclePool = useCallback(
    (cycleNum, modesOverride, trapsOverride) => {
      const modesToUse = modesOverride || activeMatrixModes;
      const trapsToUse = typeof trapsOverride === 'boolean' ? trapsOverride : includeTraps;

      if (isVocabTopic && vocabGraph) {
        return buildCrossMatrixPass(vocabGraph, {
          subjectId,
          topicId,
          allowedSubtopicIds: activeFilterSignature.subtopicIds,
          allowedDifficulties: activeFilterSignature.difficulties,
          matrixModes: modesToUse,
          includeTraps: trapsToUse,
          cycleNum,
          seenPairKeys: seenPairKeysRef.current
        });
      }

      const base = filteredQuestions.length > 0 ? filteredQuestions : [];
      return shuffleWithSeed(base, `mcq-cycle-${cycleNum}-${Date.now()}`);
    },
    [
      isVocabTopic,
      vocabGraph,
      subjectId,
      topicId,
      activeMatrixModes,
      includeTraps,
      activeFilterSignature,
      filteredQuestions
    ]
  );

  const instantiateDrillCard = useCallback((baseItem, seqNum, cycleNum) => {
    const rawOpts = Array.isArray(baseItem.options) ? baseItem.options : [];
    const mappedOpts = rawOpts.map((text, origIdx) => ({ text, origIdx }));
    const shuffledOpts = shuffleWithSeed(
      mappedOpts,
      `drill-card-${baseItem.pairKey || baseItem.id}-seq-${seqNum}-cycle-${cycleNum}`
    );
    return {
      uid: `drill-${seqNum}-${baseItem.id}`,
      seq: seqNum,
      cycle: cycleNum + 1,
      question: baseItem,
      options: shuffledOpts
    };
  }, []);

  const drawCards = useCallback(
    (count, modesOverride, trapsOverride) => {
      const drawn = [];
      for (let i = 0; i < count; i += 1) {
        if (deckRef.current.length === 0) {
          const nextPool = buildCyclePool(cycleRef.current, modesOverride, trapsOverride);
          if (nextPool.length === 0) break;
          deckRef.current = nextPool;
          cycleRef.current += 1;
          setCycleCount(cycleRef.current);
        }
        const nextItem = deckRef.current.shift();
        seqRef.current += 1;
        drawn.push(instantiateDrillCard(nextItem, seqRef.current, cycleRef.current - 1));
      }
      return drawn;
    },
    [buildCyclePool, instantiateDrillCard]
  );

  const resetDrillSession = useCallback(
    (modesOverride, trapsOverride, clearSeen = false) => {
      deckRef.current = [];
      cycleRef.current = 0;
      seqRef.current = 0;
      if (clearSeen) {
        seenPairKeysRef.current = new Set();
      }
      setAnswersMap({});
      setStats({ answered: 0, correct: 0, streak: 0 });
      setActiveCardIdx(0);
      setCycleCount(1);

      const initialBatchSize = drillMode === 'scroll' ? 6 : 2;
      const initialCards = drawCards(initialBatchSize, modesOverride, trapsOverride);
      setCards(initialCards);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    },
    [drillMode, drawCards]
  );

  // Start a clean session when modal opens or active topic/filter changes
  useEffect(() => {
    if (!isOpen) return;
    setDrillMode(getIsDesktopViewport() ? 'card' : 'scroll');
    setFieldMenuOpen(false);
    deckRef.current = [];
    cycleRef.current = 0;
    seqRef.current = 0;
    seenPairKeysRef.current = new Set();
    setAnswersMap({});
    setStats({ answered: 0, correct: 0, streak: 0 });
    setActiveCardIdx(0);
    setCycleCount(1);

    const startCount = getIsDesktopViewport() ? 2 : 6;
    const firstCards = drawCards(startCount, activeMatrixModes, includeTraps);
    setCards(firstCards);
  }, [isOpen, activeFilterSignature.key]);

  const handleToggleMatrixPill = (modeId) => {
    const exists = activeMatrixModes.includes(modeId);
    if (exists && activeMatrixModes.length === 1) return;
    const nextModes = exists
      ? activeMatrixModes.filter((m) => m !== modeId)
      : [...activeMatrixModes, modeId];
    updateMatrixPrefs({ modes: nextModes, includeTraps });
    resetDrillSession(nextModes, includeTraps, false);
  };

  const handleToggleTraps = () => {
    const nextTraps = !includeTraps;
    updateMatrixPrefs({ modes: activeMatrixModes, includeTraps: nextTraps });
    resetDrillSession(activeMatrixModes, nextTraps, false);
  };

  const handleApplyOnlyCrossPreset = () => {
    const pureCross = ['syn-syn', 'ant-ant', 'syn-ant', 'gloss-cross'];
    const isAlreadyPureCross =
      activeMatrixModes.length === pureCross.length &&
      pureCross.every((m) => activeMatrixModes.includes(m));
    const nextModes = isAlreadyPureCross ? [...CROSS_MATRIX_MODE_IDS] : pureCross;
    updateMatrixPrefs({ modes: nextModes, includeTraps });
    resetDrillSession(nextModes, includeTraps, false);
  };

  const handleSelectOption = useCallback(
    (card, origIdx) => {
      if (!card || answersMap[card.uid] !== undefined) return;
      const isCorrect = origIdx === card.question.correctIndex;

      setAnswersMap((prev) => ({ ...prev, [card.uid]: origIdx }));
      setStats((prev) => ({
        answered: prev.answered + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
        streak: isCorrect ? prev.streak + 1 : 0
      }));

      if (drillMode === 'scroll') {
        setCards((prev) => {
          const unansweredRemaining = prev.filter(
            (c) => c.uid !== card.uid && answersMap[c.uid] === undefined
          ).length;
          if (unansweredRemaining < 3) {
            return [...prev, ...drawCards(4)];
          }
          return prev;
        });
      }
    },
    [answersMap, drillMode, drawCards]
  );

  const handleNextCard = useCallback(() => {
    setCards((prev) => {
      const nextIdx = activeCardIdx + 1;
      if (nextIdx >= prev.length - 1) {
        return [...prev, ...drawCards(2)];
      }
      return prev;
    });
    setActiveCardIdx((idx) => idx + 1);
  }, [activeCardIdx, drawCards]);

  const handleStreamScroll = useCallback(
    (e) => {
      if (drillMode !== 'scroll') return;
      const el = e.currentTarget;
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 340) {
        setCards((prev) => [...prev, ...drawCards(4)]);
      }
    },
    [drillMode, drawCards]
  );

  // Keyboard shortcuts in focused Card Mode (1-5 / A-E to answer, Enter / Right Arrow for Next)
  useEffect(() => {
    if (!isOpen || drillMode !== 'card') return undefined;
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'Escape' && fieldMenuOpen) {
        setFieldMenuOpen(false);
        return;
      }
      const currentCard = cards[activeCardIdx];
      if (!currentCard) return;
      const isAnswered = answersMap[currentCard.uid] !== undefined;

      const key = e.key.toUpperCase();
      const idxFromNum = ['1', '2', '3', '4', '5'].indexOf(key);
      const idxFromLet = ['A', 'B', 'C', 'D', 'E'].indexOf(key);
      const optSlot = idxFromNum !== -1 ? idxFromNum : idxFromLet;

      if (!isAnswered && optSlot !== -1 && currentCard.options[optSlot]) {
        e.preventDefault();
        handleSelectOption(currentCard, currentCard.options[optSlot].origIdx);
      } else if (isAnswered && (e.key === 'Enter' || e.key === 'ArrowRight')) {
        e.preventDefault();
        handleNextCard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isOpen,
    drillMode,
    fieldMenuOpen,
    cards,
    activeCardIdx,
    answersMap,
    handleSelectOption,
    handleNextCard
  ]);

  if (!isOpen) return null;

  const accuracyPct =
    stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : 0;
  const deckPoolSize = filteredQuestions.length;
  const activeCard = cards[activeCardIdx] || cards[0] || null;
  const isPureCross =
    activeMatrixModes.length === 4 &&
    ['syn-syn', 'ant-ant', 'syn-ant', 'gloss-cross'].every((m) =>
      activeMatrixModes.includes(m)
    );

  const renderDrillCard = (card, isFocusedSingle = false) => {
    const q = card.question;
    const chosenOrigIdx = answersMap[card.uid];
    const isAnswered = chosenOrigIdx !== undefined;
    const isCorrectAnswer = isAnswered && chosenOrigIdx === q.correctIndex;
    const isStarred = Boolean(starredMap?.[q.id]);
    const promptText = q.prompt || q.question || '';

    const urduMeaning = q.tags?.urdu_meaning;
    const memoryHook =
      q.tags?.trick || q.tags?.memory_tip || q.extra?.memory_hook || q.holisticNote;
    const examRule = q.tags?.rule || q.tags?.confusables || q.extra?.fact_check_alert;
    const exampleText = q.studyRecord?.example || q.extra?.example || q.tags?.css_usage_tip;
    const synPreview = getTermListPreview(q.studyRecord?.synonyms, 5);
    const antPreview = getTermListPreview(q.studyRecord?.antonyms, 5);
    const pashtoRaw = q.tags?.pashto_related;
    const pashtoText =
      typeof pashtoRaw === 'string'
        ? pashtoRaw
        : pashtoRaw?.pashto || pashtoRaw?.roman || '';
    const sourceBadgeText = [
      q.tags?.past_paper,
      q.extra?.paper,
      q.extra?.legal_reference,
      Array.isArray(q.extra?.key_facts) ? q.extra.key_facts[0] : q.extra?.key_facts
    ]
      .filter(Boolean)
      .join(' \u00B7 ');

    const showExplanationBlock = Boolean(drillFields.explanation && q.explanation);
    const showUrduBadge = Boolean(drillFields.urduMeaning && urduMeaning);
    const showHookBadge = Boolean(drillFields.memoryHook && memoryHook);
    const showRuleBadge = Boolean(drillFields.examRule && examRule);
    const showExampleLine = Boolean(drillFields.exampleContext && exampleText);
    const showSynAntLine = Boolean(drillFields.synAntChips && (synPreview || antPreview));
    const showPashtoBadge = Boolean(drillFields.pashtoParallel && pashtoText);
    const showSourceBadge = Boolean(drillFields.sourceBadges && sourceBadgeText);

    const hasAnyFeedbackItem =
      showExplanationBlock ||
      showUrduBadge ||
      showHookBadge ||
      showRuleBadge ||
      showExampleLine ||
      showSynAntLine ||
      showPashtoBadge ||
      showSourceBadge;

    return (
      <article
        key={card.uid}
        className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 border-l-4 border-l-indigo-600 dark:border-l-indigo-400 p-3.5 sm:p-4.5 space-y-3 transition-all min-w-0 overflow-hidden"
      >
        {/* Card Top Meta Strip */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
            <span className="px-2 py-0.5 rounded-md text-xs font-mono font-extrabold bg-indigo-600 text-white shrink-0">
              #{card.seq}
            </span>
            {q.relationTag && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold border shrink-0 whitespace-nowrap ${getRelationBadgeClasses(
                  q.relationId
                )}`}
              >
                {q.relationTag}
              </span>
            )}
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate">
              {q.subtopicTitle}
            </span>
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 shrink-0">
              Pass {card.cycle}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAnswered && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                  isCorrectAnswer
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200'
                    : 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200'
                }`}
              >
                {isCorrectAnswer ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Correct</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                    <span>Missed</span>
                  </>
                )}
              </span>
            )}

            <button
              type="button"
              onClick={() => onToggleStar?.(q.id)}
              title={
                isStarred
                  ? 'Remove from Starred'
                  : 'Star parent word (saves to Starred & Review)'
              }
              aria-label={isStarred ? 'Remove Star' : 'Star question'}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-extrabold transition-colors shrink-0 ${
                isStarred
                  ? 'bg-amber-50 border-amber-300 text-amber-900 dark:bg-amber-950/60 dark:border-amber-700 dark:text-amber-200'
                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-amber-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  isStarred ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                }`}
              />
              <span className="hidden sm:inline">{isStarred ? 'Starred' : 'Star'}</span>
            </button>
          </div>
        </div>

        {/* Question Prompt */}
        <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug break-words">
          {promptText}
        </h3>

        {/* Options Grid with Compact Non-Bloating Inline Option Meanings & Trap Badge */}
        <div className="practice-options-grid grid grid-cols-1 md:grid-cols-2 gap-2 min-w-0">
          {card.options.map((opt, idx) => {
            const isCorr = opt.origIdx === q.correctIndex;
            const isPicked = chosenOrigIdx === opt.origIdx;
            const parsedMeaning = isAnswered
              ? parseRapidOptionMeaning(q, opt.origIdx, opt.text)
              : { trapLabel: '', text: '' };
            const optTag = isAnswered ? q.option_tags?.[opt.origIdx] : '';

            let btnStyle =
              'border-slate-300/90 bg-slate-50/80 hover:bg-indigo-50/70 hover:border-indigo-400 text-slate-900 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:bg-slate-800 dark:text-slate-100';
            let letterStyle =
              'bg-white border-slate-300 text-slate-700 dark:bg-slate-900 dark:border-slate-600 dark:text-slate-200';
            let subDivider = 'border-slate-200/80 dark:border-slate-700/80';
            let subText = 'text-slate-600 dark:text-slate-300';

            if (isAnswered) {
              if (isCorr) {
                btnStyle =
                  'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100';
                letterStyle = 'bg-emerald-600 border-emerald-600 text-white';
                subDivider = 'border-emerald-200/85 dark:border-emerald-800/70';
                subText = 'text-emerald-900/90 dark:text-emerald-200/90';
              } else if (isPicked) {
                btnStyle =
                  'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-100';
                letterStyle = 'bg-rose-600 border-rose-600 text-white';
                subDivider = 'border-rose-200/85 dark:border-rose-800/70';
                subText = 'text-rose-900/90 dark:text-rose-200/90';
              } else {
                btnStyle =
                  'border-slate-200 bg-slate-50/40 text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400';
                subDivider = 'border-slate-200/70 dark:border-slate-800';
                subText = 'text-slate-500 dark:text-slate-400';
              }
            }

            const showOptionSubline = Boolean(
              isAnswered &&
                drillFields.optionMeanings &&
                (parsedMeaning.text || parsedMeaning.trapLabel || optTag)
            );

            return (
              <button
                key={`${card.uid}-opt-${opt.origIdx}`}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelectOption(card, opt.origIdx)}
                className={`flex items-start gap-2.5 p-2.5 sm:p-3 rounded-xl border text-left transition-all min-w-0 overflow-hidden ${btnStyle} ${
                  isAnswered ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-md border text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${letterStyle}`}
                >
                  {isAnswered && isCorr ? (
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  ) : isAnswered && isPicked && !isCorr ? (
                    <X className="w-3.5 h-3.5 stroke-[3]" />
                  ) : (
                    OPTION_LETTERS[idx] || idx + 1
                  )}
                </span>

                <div className="flex-1 min-w-0">
                  <div className="text-sm sm:text-[15px] font-semibold leading-snug break-words">
                    {opt.text}
                  </div>

                  {showOptionSubline && (
                    <div
                      title={`${parsedMeaning.trapLabel ? `[${parsedMeaning.trapLabel}] ` : ''}${parsedMeaning.text}`}
                      className={`mt-1.5 pt-1.5 border-t ${subDivider} text-[11px] sm:text-xs leading-snug break-words line-clamp-2 ${subText}`}
                    >
                      {parsedMeaning.trapLabel && (
                        <span className="inline-block mr-1.5 px-1.5 py-0.2 rounded text-[9px] font-extrabold uppercase tracking-wide bg-amber-100 text-amber-900 border border-amber-300/80 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700">
                          {parsedMeaning.trapLabel}
                        </span>
                      )}
                      {optTag && (
                        <span className="inline-block mr-1.5 px-1.5 py-0.2 rounded text-[10px] font-extrabold bg-white/80 dark:bg-slate-900/80 border border-slate-300/60 dark:border-slate-700">
                          {optTag}
                        </span>
                      )}
                      <span className="font-medium">{parsedMeaning.text}</span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Compact Filtered Feedback Strip + Next Button */}
        {isAnswered && (hasAnyFeedbackItem || isFocusedSingle) && (
          <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2 min-w-0">
            {showExplanationBlock && (
              <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed break-words">
                {q.explanation}
              </p>
            )}

            {showExampleLine && (
              <div className="flex items-start gap-1.5 text-xs italic text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80 min-w-0">
                <Quote className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                <span className="break-words">{exampleText}</span>
              </div>
            )}

            {showSynAntLine && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] min-w-0">
                {synPreview && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50/90 text-emerald-900 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800/70 break-words">
                    <strong className="font-extrabold">Syn:</strong> {synPreview}
                  </span>
                )}
                {antPreview && (
                  <span className="px-2 py-0.5 rounded-md bg-rose-50/90 text-rose-900 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800/70 break-words">
                    <strong className="font-extrabold">Ant:</strong> {antPreview}
                  </span>
                )}
              </div>
            )}

            {(showUrduBadge ||
              showHookBadge ||
              showRuleBadge ||
              showPashtoBadge ||
              showSourceBadge) && (
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                {showUrduBadge && (
                  <span
                    dir="auto"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-950 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800 break-words max-w-full"
                  >
                    <BookMarked className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="break-words">{urduMeaning}</span>
                  </span>
                )}
                {showHookBadge && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-950 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800 break-words max-w-full">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="break-words">{memoryHook}</span>
                  </span>
                )}
                {showRuleBadge && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky-50 text-sky-950 border border-sky-300 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800 break-words max-w-full">
                    <AlertTriangle className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                    <span className="break-words">{examRule}</span>
                  </span>
                )}
                {showPashtoBadge && (
                  <span
                    dir="auto"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-teal-50 text-teal-950 border border-teal-300 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-800 break-words max-w-full"
                  >
                    <Languages className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span className="break-words">{pashtoText}</span>
                  </span>
                )}
                {showSourceBadge && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-indigo-50 text-indigo-900 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800 break-words max-w-full">
                    <Award className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="break-words">{sourceBadgeText}</span>
                  </span>
                )}
              </div>
            )}

            {isFocusedSingle && (
              <div className="pt-1.5 flex items-center justify-between gap-2">
                <span className="hidden sm:inline text-[11px] font-semibold text-slate-400">
                  Tip: Press{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">
                    Enter
                  </kbd>{' '}
                  or{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">
                    {'\u2192'}
                  </kbd>{' '}
                  for next
                </span>
                <button
                  type="button"
                  onClick={handleNextCard}
                  className="ml-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.98] transition-all shadow-2xs"
                >
                  <span>Next Question</span>
                  <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            )}
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-1.5 sm:p-4 bg-slate-950/65 backdrop-blur-xs">
      <div className="w-full max-w-4xl h-[94vh] sm:h-[88vh] flex flex-col rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 shadow-2xl overflow-hidden">
        {/* Compact Top Header */}
        <div className="px-2.5 sm:px-4 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1.5 sm:gap-2 shrink-0 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 fill-current" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-xs sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                  Rapid Fire
                </h2>
                <span className="hidden md:inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800 shrink-0">
                  {isVocabTopic ? 'Cross-Matrix' : 'Infinite Rotation'}
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                {topicTitle} ({deckPoolSize})
              </p>
            </div>
          </div>

          {/* Right Controls: Score Pill + Card/Scroll + Field Filter Dropdown + Reshuffle + Close */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <div className="flex items-center gap-1 sm:gap-1.5 px-2 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] sm:text-xs font-extrabold">
              <span className="text-slate-700 dark:text-slate-200 tabular-nums">
                {stats.correct}/{stats.answered}
              </span>
              {stats.answered > 0 && (
                <span className="hidden sm:inline text-emerald-600 dark:text-emerald-400 tabular-nums">
                  ({accuracyPct}%)
                </span>
              )}
              {stats.streak >= 2 && (
                <span className="px-1 py-0.2 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 text-[10px]">
                  {stats.streak}x
                </span>
              )}
            </div>

            {/* Card vs Infinite Stream Mode Toggle */}
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setDrillMode('card')}
                title="Focused Card Mode (Next Button)"
                className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 rounded-lg text-[11px] font-extrabold transition-colors ${
                  drillMode === 'card'
                    ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Card</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrillMode('scroll');
                  if (cards.length < 6) {
                    setCards((prev) => [...prev, ...drawCards(6 - prev.length)]);
                  }
                }}
                title="Continuous Vertical Stream (Infinite Scroll)"
                className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 rounded-lg text-[11px] font-extrabold transition-colors ${
                  drillMode === 'scroll'
                    ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Scroll</span>
              </button>
            </div>

            {/* Data Fields Dropdown Filter */}
            <div className="relative" ref={fieldDropdownRef}>
              <button
                type="button"
                onClick={() => setFieldMenuOpen((v) => !v)}
                title="Filter visible card fields (4 essential items on by default)"
                aria-label="Filter visible card fields"
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-extrabold border transition-colors ${
                  fieldMenuOpen
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">Fields</span>
                <span
                  className={`px-1 rounded text-[10px] tabular-nums ${
                    fieldMenuOpen
                      ? 'bg-white/20 text-white'
                      : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                  }`}
                >
                  {enabledFieldCount}
                </span>
              </button>

              {fieldMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-64 max-w-[88vw] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-2.5 z-40 space-y-2">
                  <div className="flex items-center justify-between px-1 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Show on Reveal
                    </span>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => updateDrillFields({ ...DEFAULT_DRILL_FIELDS })}
                        className="text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Default (4)
                      </button>
                      <span className="text-slate-300 dark:text-slate-700">|</span>
                      <button
                        type="button"
                        onClick={() => {
                          const allOn = {};
                          DRILL_FIELD_OPTIONS.forEach((f) => {
                            allOn[f.id] = true;
                          });
                          updateDrillFields(allOn);
                        }}
                        className="text-slate-500 hover:underline"
                      >
                        All
                      </button>
                    </div>
                  </div>

                  <div className="max-h-60 overflow-y-auto space-y-0.5 pr-0.5">
                    {DRILL_FIELD_OPTIONS.map((field) => {
                      const checked = Boolean(drillFields[field.id]);
                      return (
                        <button
                          key={field.id}
                          type="button"
                          onClick={() => toggleDrillField(field.id)}
                          className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
                            checked
                              ? 'bg-indigo-50/80 text-indigo-950 font-bold dark:bg-indigo-950/50 dark:text-indigo-200'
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

            <button
              type="button"
              onClick={() => resetDrillSession(activeMatrixModes, includeTraps, false)}
              title="Reshuffle Session Deck (fresh word pairs)"
              className="p-1.5 sm:p-2 rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              title="Close Rapid Fire Drill (session resets)"
              className="p-1.5 sm:p-2 rounded-xl text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 border border-slate-200 dark:border-slate-700 transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Sub-Bar: Graph Info + Cross-Matrix Relation Pills */}
        <div className="px-2.5 sm:px-4 py-1.5 bg-slate-100/80 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>
              Pass #{cycleCount}
              {isVocabTopic && vocabGraph
                ? ` \u00B7 ${vocabGraph.stats.uniqueWords.toLocaleString()} words \u00B7 collision-safe`
                : ' \u00B7 Full deck rotates before repeating'}
            </span>
          </div>

          {isVocabTopic && (
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={handleApplyOnlyCrossPreset}
                title={
                  isPureCross
                    ? 'Switch back to all 7 relation types'
                    : 'Quiz strictly Syn/Ant cross-links & glosses (hide headword links)'
                }
                className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold border transition-colors ${
                  isPureCross
                    ? 'bg-violet-600 text-white border-violet-600'
                    : 'bg-white text-violet-700 border-violet-300 hover:bg-violet-50 dark:bg-slate-800 dark:text-violet-300 dark:border-violet-700'
                }`}
              >
                {isPureCross ? 'All Links' : 'Pure Cross'}
              </button>

              {MATRIX_MODE_PILLS.map((m) => {
                const selected = activeMatrixModes.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleToggleMatrixPill(m.id)}
                    title={m.title}
                    className={`px-2 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold border transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleToggleTraps}
                title="Inject 1 verified opposite-pole or same-pole trap distractor per MCQ"
                className={`px-2 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold border transition-colors whitespace-nowrap ${
                  includeTraps
                    ? 'bg-amber-500 text-white border-amber-500'
                    : 'bg-white text-slate-500 border-slate-300 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                }`}
              >
                Traps
              </button>
            </div>
          )}
        </div>

        {/* Main Drill Body: Card Mode vs Infinite Scroll Stream */}
        <div
          ref={scrollContainerRef}
          onScroll={handleStreamScroll}
          className="study-scale-area flex-1 overflow-y-auto overflow-x-hidden p-2.5 sm:p-4"
        >
          {deckPoolSize === 0 ? (
            <div className="max-w-md mx-auto my-12 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-center space-y-2">
              <p className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                No items available in the active filter
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select at least one subtopic or difficulty in the right sidebar to start Rapid Fire Drill.
              </p>
            </div>
          ) : drillMode === 'card' ? (
            <div className="max-w-3xl mx-auto space-y-3">
              {activeCard && renderDrillCard(activeCard, true)}
              {activeCard && answersMap[activeCard.uid] === undefined && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextCard}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 transition-colors"
                  >
                    <span>Skip to Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-3 pb-6">
              {cards.map((card) => renderDrillCard(card, false))}
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setCards((prev) => [...prev, ...drawCards(5)])}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-white text-indigo-700 border border-indigo-300 hover:bg-indigo-50 dark:bg-slate-900 dark:text-indigo-300 dark:border-indigo-800 transition-colors"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Load More Questions</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}