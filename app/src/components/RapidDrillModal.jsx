import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  X,
  Zap,
  ChevronRight,
  Check,
  RotateCcw,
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
  Award,
  Clock,
  Pause,
  Play,
  Shuffle
} from 'lucide-react';
import {
  buildVocabGraph,
  createCrossMatrixDeck,
  drawNextCrossQuestion,
  CROSS_MATRIX_MODE_IDS
} from '../engines/vocabEngine.js';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];
const TIMED_OUT = -1;

const DRILL_FIELDS_V1_KEY = 'css_prep_rapid_drill_fields_v1';
const DRILL_FIELDS_V2_KEY = 'css_prep_rapid_drill_fields_v2';
const DRILL_MATRIX_STORAGE_KEY = 'css_prep_rapid_drill_matrix_v1';
// Bumped to v2 so new defaults (30s timer, Auto-Next OFF) replace old cached 10s values
const DRILL_TIMER_V2_KEY = 'css_prep_rapid_drill_timer_v2';

const MATRIX_MODE_OPTIONS = [
  { id: 'syn-syn', label: 'Syn \u2194 Syn', hint: 'Synonym peer (no headword)' },
  { id: 'ant-ant', label: 'Ant \u2194 Ant', hint: 'Co-antonym opposite group' },
  { id: 'syn-ant', label: 'Syn \u2194 Ant', hint: 'Cross-pole opposite' },
  { id: 'gloss-cross', label: 'Gloss', hint: 'Word \u2194 meaning' },
  { id: 'hw-syn', label: 'HW \u2194 Syn', hint: 'Headword \u2194 synonym' },
  { id: 'hw-ant', label: 'HW \u2194 Ant', hint: 'Headword \u2194 antonym' },
  { id: 'hw-def', label: 'HW \u2194 Def', hint: 'Headword \u2194 definition' }
];

const TIMER_PRESETS = [0, 5, 10, 15, 20, 30];
const REVEAL_DELAY_OPTIONS = [0.5, 1.5, 2, 3, 5];

const DEFAULT_MATRIX_PREFS = {
  modes: [...CROSS_MATRIX_MODE_IDS],
  includeTraps: true
};

const DEFAULT_TIMER_PREFS = {
  seconds: 30,
  autoNext: false,
  revealDelay: 2
};

const DRILL_META_FIELD_OPTIONS = [
  { id: 'relationBadge', label: 'Relation Tag (SYN / GLOSS)', defaultOn: true },
  { id: 'subtopicHint', label: 'Subtopic Hint (spoiler)', defaultOn: false },
  { id: 'passBadge', label: 'Pass # Badge', defaultOn: false }
];

const DRILL_REVEAL_FIELD_OPTIONS = [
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

const ALL_DRILL_FIELD_OPTIONS = [
  ...DRILL_META_FIELD_OPTIONS,
  ...DRILL_REVEAL_FIELD_OPTIONS
];

const DEFAULT_DRILL_FIELDS = ALL_DRILL_FIELD_OPTIONS.reduce((acc, item) => {
  acc[item.id] = item.defaultOn;
  return acc;
}, {});

function formatSessionTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

/**
 * Isolated 1-second session elapsed timer pill so ticking never re-renders cards.
 */
const SessionTimerBadge = React.memo(function SessionTimerBadge({
  isPaused,
  isHidden,
  resetKey
}) {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    setElapsedSec(0);
  }, [resetKey]);

  useEffect(() => {
    if (isPaused || isHidden) return undefined;
    const id = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isPaused, isHidden]);

  const pausedState = isPaused || isHidden;

  return (
    <div
      title={pausedState ? 'Session time spent (paused)' : 'Session time spent'}
      aria-label={`Session time spent ${formatSessionTime(elapsedSec)}`}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] sm:text-xs font-mono font-extrabold tabular-nums shrink-0 ${
        pausedState
          ? 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
          : 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700'
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full shrink-0 ${
          pausedState ? 'bg-amber-400' : 'bg-emerald-500 animate-pulse'
        }`}
      />
      <span>{formatSessionTime(elapsedSec)}</span>
    </div>
  );
});

function readStoredDrillFields() {
  try {
    const rawV2 = localStorage.getItem(DRILL_FIELDS_V2_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (parsed && typeof parsed === 'object') {
        return { ...DEFAULT_DRILL_FIELDS, ...parsed };
      }
    }
    const rawV1 = localStorage.getItem(DRILL_FIELDS_V1_KEY);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1);
      if (parsedV1 && typeof parsedV1 === 'object') {
        return {
          ...DEFAULT_DRILL_FIELDS,
          ...parsedV1,
          subtopicHint: false,
          passBadge: false
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_DRILL_FIELDS };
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

function readStoredTimerPrefs() {
  try {
    const raw = localStorage.getItem(DRILL_TIMER_V2_KEY);
    if (!raw) return { ...DEFAULT_TIMER_PREFS };
    const parsed = JSON.parse(raw);
    const sec = Number(parsed?.seconds);
    const delay = Number(parsed?.revealDelay);
    return {
      seconds: Number.isFinite(sec) && sec >= 0 && sec <= 600 ? Math.round(sec) : 30,
      autoNext: typeof parsed?.autoNext === 'boolean' ? parsed.autoNext : false,
      revealDelay:
        Number.isFinite(delay) && delay >= 0.5 && delay <= 10
          ? delay
          : DEFAULT_TIMER_PREFS.revealDelay
    };
  } catch {
    return { ...DEFAULT_TIMER_PREFS };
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

  // Card mode is default on ALL screen sizes
  const [drillMode, setDrillMode] = useState('card');

  // Single unified dropdown state: null | 'timer' | 'options'
  const [openMenu, setOpenMenu] = useState(null);
  const [optionsTab, setOptionsTab] = useState('mix'); // 'mix' | 'fields'

  // Persisted preferences
  const [matrixPrefs, setMatrixPrefs] = useState(() => readStoredMatrixPrefs());
  const [drillFields, setDrillFields] = useState(() => readStoredDrillFields());
  const [timerPrefs, setTimerPrefs] = useState(() => readStoredTimerPrefs());
  const [customSecInput, setCustomSecInput] = useState(() => {
    const initial = readStoredTimerPrefs();
    return initial.seconds > 0 && !TIMER_PRESETS.includes(initial.seconds)
      ? String(initial.seconds)
      : '';
  });

  // Timer runtime state
  const [timerPaused, setTimerPaused] = useState(false);
  const [timeLeftMs, setTimeLeftMs] = useState(0);
  const [tabHidden, setTabHidden] = useState(false);
  const [sessionResetKey, setSessionResetKey] = useState(0);

  // Session state
  const [cards, setCards] = useState([]);
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState({});
  const [stats, setStats] = useState({ answered: 0, correct: 0, streak: 0 });

  // Imperative refs
  const vocabDeckRef = useRef(null);
  const mcqDeckRef = useRef({ items: [], cursor: 0, cycleNum: 1 });
  const seqRef = useRef(0);
  const seenPairKeysRef = useRef(new Set());
  const cardsRef = useRef([]);
  const answersMapRef = useRef({});
  const activeCardIdxRef = useRef(0);
  const matrixPrefsRef = useRef(matrixPrefs);
  const timerPrefsRef = useRef(timerPrefs);
  const timerDeadlineRef = useRef(0);
  const remainingRef = useRef(0);
  const autoNextTimeoutRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const controlsBarRef = useRef(null);

  cardsRef.current = cards;
  answersMapRef.current = answersMap;
  activeCardIdxRef.current = activeCardIdx;
  matrixPrefsRef.current = matrixPrefs;
  timerPrefsRef.current = timerPrefs;

  // WeakMap-cached semantic graph (instant reopen)
  const vocabGraph = useMemo(() => {
    if (!isVocabTopic || !rawTopicJson || !Array.isArray(rawTopicJson.sections)) return null;
    return buildVocabGraph(rawTopicJson, subjectId, topicId);
  }, [isVocabTopic, rawTopicJson, subjectId, topicId]);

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

  const enabledFieldCount = useMemo(
    () => ALL_DRILL_FIELD_OPTIONS.filter((f) => Boolean(drillFields[f.id])).length,
    [drillFields]
  );

  const clearAutoNextTimeout = useCallback(() => {
    if (autoNextTimeoutRef.current !== null) {
      clearTimeout(autoNextTimeoutRef.current);
      autoNextTimeoutRef.current = null;
    }
  }, []);

  const updateDrillFields = useCallback((updater) => {
    setDrillFields((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem(DRILL_FIELDS_V2_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, []);

  const updateMatrixPrefs = useCallback((next) => {
    matrixPrefsRef.current = next;
    setMatrixPrefs(next);
    try {
      localStorage.setItem(DRILL_MATRIX_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }, []);

  const updateTimerPrefs = useCallback((next) => {
    timerPrefsRef.current = next;
    setTimerPrefs(next);
    try {
      localStorage.setItem(DRILL_TIMER_V2_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }, []);

  const initDecks = useCallback(() => {
    seenPairKeysRef.current = new Set();
    if (isVocabTopic && vocabGraph) {
      vocabDeckRef.current = createCrossMatrixDeck(vocabGraph, {
        subjectId,
        topicId,
        allowedSubtopicIds: activeFilterSignature.subtopicIds,
        allowedDifficulties: activeFilterSignature.difficulties
      });
    } else {
      vocabDeckRef.current = null;
    }
    mcqDeckRef.current = {
      items:
        filteredQuestions.length > 0
          ? shuffleWithSeed(filteredQuestions, `mcq-init-${Date.now()}-${Math.random()}`)
          : [],
      cursor: 0,
      cycleNum: 1
    };
  }, [isVocabTopic, vocabGraph, subjectId, topicId, activeFilterSignature, filteredQuestions]);

  // Lazy single-card generator
  const generateOneCard = useCallback(
    (modesOverride, trapsOverride, forcedSeq = null) => {
      const modesToUse = modesOverride || matrixPrefsRef.current.modes;
      const trapsToUse =
        typeof trapsOverride === 'boolean' ? trapsOverride : matrixPrefsRef.current.includeTraps;

      let baseItem = null;
      let cycleNum = 1;

      if (isVocabTopic && vocabDeckRef.current) {
        baseItem = drawNextCrossQuestion(vocabDeckRef.current, {
          subjectId,
          topicId,
          matrixModes: modesToUse,
          includeTraps: trapsToUse,
          seenPairKeys: seenPairKeysRef.current
        });
        cycleNum = vocabDeckRef.current.cycleNum;
      } else {
        const mcqDeck = mcqDeckRef.current;
        if (mcqDeck.items.length === 0) return null;
        if (mcqDeck.cursor >= mcqDeck.items.length) {
          mcqDeck.cycleNum += 1;
          mcqDeck.cursor = 0;
          mcqDeck.items = shuffleWithSeed(
            filteredQuestions,
            `mcq-cycle-${mcqDeck.cycleNum}-${Date.now()}-${Math.random()}`
          );
        }
        baseItem = mcqDeck.items[mcqDeck.cursor];
        mcqDeck.cursor += 1;
        cycleNum = mcqDeck.cycleNum;
      }

      if (!baseItem) return null;

      let seqNum;
      if (forcedSeq !== null) {
        seqNum = forcedSeq;
      } else {
        seqRef.current += 1;
        seqNum = seqRef.current;
      }

      const rawOpts = Array.isArray(baseItem.options) ? baseItem.options : [];
      const mappedOpts = rawOpts.map((text, origIdx) => ({ text, origIdx }));
      const shuffledOpts = shuffleWithSeed(
        mappedOpts,
        `drill-${baseItem.pairKey || baseItem.id}-s${seqNum}-c${cycleNum}-${Math.random()}`
      );

      return {
        uid: `drill-${seqNum}-${baseItem.id}-${Math.floor(Math.random() * 1e6)}`,
        seq: seqNum,
        cycle: cycleNum,
        question: baseItem,
        options: shuffledOpts
      };
    },
    [isVocabTopic, subjectId, topicId, filteredQuestions]
  );

  const drawBatch = useCallback(
    (count, modesOverride, trapsOverride) => {
      const batch = [];
      for (let i = 0; i < count; i += 1) {
        const card = generateOneCard(modesOverride, trapsOverride);
        if (!card) break;
        batch.push(card);
      }
      return batch;
    },
    [generateOneCard]
  );

  const fullResetSession = useCallback(
    (modesOverride, trapsOverride) => {
      clearAutoNextTimeout();
      initDecks();
      seqRef.current = 0;
      const initialCards = drawBatch(drillMode === 'scroll' ? 6 : 3, modesOverride, trapsOverride);
      setCards(initialCards);
      setAnswersMap({});
      setStats({ answered: 0, correct: 0, streak: 0 });
      setActiveCardIdx(0);
      setTimerPaused(false);
      setSessionResetKey((k) => k + 1);
      setOpenMenu(null);
      if (timerPrefsRef.current.seconds > 0) {
        const fullMs = timerPrefsRef.current.seconds * 1000;
        remainingRef.current = fullMs;
        timerDeadlineRef.current = Date.now() + fullMs;
        setTimeLeftMs(fullMs);
      } else {
        remainingRef.current = 0;
        setTimeLeftMs(0);
      }
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    },
    [clearAutoNextTimeout, initDecks, drillMode, drawBatch]
  );

  // Continuity-preserving update when toggling Mix links or Traps (NO 0/0 reset!)
  const applyMatrixUpdateWithContinuity = useCallback(
    (nextModes, nextTraps, trapsChanged) => {
      updateMatrixPrefs({ modes: nextModes, includeTraps: nextTraps });

      const prevCards = cardsRef.current;
      const ans = answersMapRef.current;
      const curIdx = activeCardIdxRef.current;

      if (drillMode === 'card') {
        const keptPrefix = prevCards.slice(0, curIdx);
        const curCard = prevCards[curIdx];
        let nextList;

        if (!curCard) {
          nextList = [...keptPrefix, ...drawBatch(3, nextModes, nextTraps)];
        } else {
          const curAnswered = ans[curCard.uid] !== undefined;
          const curAllowed = nextModes.includes(curCard.question.relationId);
          const keepCurrent = curAnswered || (curAllowed && !trapsChanged);

          if (keepCurrent) {
            nextList = [...keptPrefix, curCard, ...drawBatch(2, nextModes, nextTraps)];
          } else {
            clearAutoNextTimeout();
            const replacement = generateOneCard(nextModes, nextTraps, curCard.seq);
            nextList = replacement
              ? [...keptPrefix, replacement, ...drawBatch(2, nextModes, nextTraps)]
              : [...keptPrefix, ...drawBatch(3, nextModes, nextTraps)];
            if (timerPrefsRef.current.seconds > 0) {
              const fullMs = timerPrefsRef.current.seconds * 1000;
              remainingRef.current = fullMs;
              timerDeadlineRef.current = Date.now() + fullMs;
              setTimeLeftMs(fullMs);
            }
          }
        }
        setCards(nextList);
        return;
      }

      const kept = prevCards.filter(
        (c) =>
          ans[c.uid] !== undefined ||
          (nextModes.includes(c.question.relationId) && !trapsChanged)
      );
      const unansweredCount = kept.filter((c) => ans[c.uid] === undefined).length;
      const topUp = Math.max(0, 5 - unansweredCount);
      setCards(topUp > 0 ? [...kept, ...drawBatch(topUp, nextModes, nextTraps)] : kept);
    },
    [drillMode, updateMatrixPrefs, drawBatch, generateOneCard, clearAutoNextTimeout]
  );

  // Initialize cleanly on modal open or topic/filter change
  useEffect(() => {
    if (!isOpen) {
      clearAutoNextTimeout();
      setOpenMenu(null);
      return;
    }
    setDrillMode('card');
    setOptionsTab(isVocabTopic ? 'mix' : 'fields');
    setOpenMenu(null);
    initDecks();
    seqRef.current = 0;
    const firstCards = drawBatch(
      3,
      matrixPrefsRef.current.modes,
      matrixPrefsRef.current.includeTraps
    );
    setCards(firstCards);
    setAnswersMap({});
    setStats({ answered: 0, correct: 0, streak: 0 });
    setActiveCardIdx(0);
    setTimerPaused(false);
    setSessionResetKey((k) => k + 1);
    if (timerPrefsRef.current.seconds > 0) {
      const fullMs = timerPrefsRef.current.seconds * 1000;
      remainingRef.current = fullMs;
      timerDeadlineRef.current = Date.now() + fullMs;
      setTimeLeftMs(fullMs);
    } else {
      remainingRef.current = 0;
      setTimeLeftMs(0);
    }
  }, [isOpen, activeFilterSignature.key, isVocabTopic]);

  // Cleanup on unmount
  useEffect(() => () => clearAutoNextTimeout(), [clearAutoNextTimeout]);

  // Close dropdown menus on outside click
  useEffect(() => {
    if (!openMenu) return undefined;
    const handleOutside = (e) => {
      if (controlsBarRef.current && !controlsBarRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenu]);

  // Pause timers when browser tab is hidden
  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const handleNextCard = useCallback(() => {
    clearAutoNextTimeout();
    const curCards = cardsRef.current;
    const nextIdx = activeCardIdxRef.current + 1;
    if (nextIdx >= curCards.length - 1) {
      const extra = drawBatch(2);
      setCards([...curCards, ...extra]);
    }
    setActiveCardIdx(nextIdx);
  }, [clearAutoNextTimeout, drawBatch]);

  const scheduleAutoNextIfNeeded = useCallback(() => {
    clearAutoNextTimeout();
    if (drillMode !== 'card') return;
    if (timerPrefsRef.current.seconds <= 0 || !timerPrefsRef.current.autoNext) return;
    const delayMs = Math.max(500, Math.round(timerPrefsRef.current.revealDelay * 1000));
    autoNextTimeoutRef.current = setTimeout(() => {
      autoNextTimeoutRef.current = null;
      handleNextCard();
    }, delayMs);
  }, [clearAutoNextTimeout, drillMode, handleNextCard]);

  const handleSelectOption = useCallback(
    (card, origIdx) => {
      if (!card || answersMapRef.current[card.uid] !== undefined) return;
      const isCorrect = origIdx === card.question.correctIndex;

      setAnswersMap((prev) => ({ ...prev, [card.uid]: origIdx }));
      setStats((prev) => ({
        answered: prev.answered + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
        streak: isCorrect ? prev.streak + 1 : 0
      }));

      if (drillMode === 'card') {
        scheduleAutoNextIfNeeded();
      } else {
        const curCards = cardsRef.current;
        const ans = answersMapRef.current;
        const remaining = curCards.filter(
          (c) => c.uid !== card.uid && ans[c.uid] === undefined
        ).length;
        if (remaining < 3) {
          setCards([...curCards, ...drawBatch(3)]);
        }
      }
    },
    [drillMode, drawBatch, scheduleAutoNextIfNeeded]
  );

  const handleTimeoutActiveCard = useCallback(() => {
    const curCard = cardsRef.current[activeCardIdxRef.current];
    if (!curCard || answersMapRef.current[curCard.uid] !== undefined) return;
    setAnswersMap((prev) => ({ ...prev, [curCard.uid]: TIMED_OUT }));
    setStats((prev) => ({
      answered: prev.answered + 1,
      correct: prev.correct,
      streak: 0
    }));
    scheduleAutoNextIfNeeded();
  }, [scheduleAutoNextIfNeeded]);

  const activeCard = cards[activeCardIdx] || cards[0] || null;
  const activeCardUid = activeCard?.uid || '';
  const activeCardAnswered = activeCardUid ? answersMap[activeCardUid] !== undefined : false;

  useEffect(() => {
    if (!isOpen || drillMode !== 'card' || timerPrefs.seconds <= 0 || !activeCardUid) {
      return;
    }
    if (activeCardAnswered) {
      setTimeLeftMs(0);
      remainingRef.current = 0;
      return;
    }
    const fullMs = timerPrefs.seconds * 1000;
    remainingRef.current = fullMs;
    timerDeadlineRef.current = Date.now() + fullMs;
    setTimeLeftMs(fullMs);
  }, [isOpen, drillMode, timerPrefs.seconds, activeCardUid]);

  const shouldTick =
    isOpen &&
    drillMode === 'card' &&
    timerPrefs.seconds > 0 &&
    Boolean(activeCardUid) &&
    !activeCardAnswered &&
    !timerPaused &&
    !tabHidden &&
    openMenu === null;

  useEffect(() => {
    if (!shouldTick) return undefined;
    if (remainingRef.current <= 0) {
      handleTimeoutActiveCard();
      return undefined;
    }
    timerDeadlineRef.current = Date.now() + remainingRef.current;

    const id = setInterval(() => {
      const left = Math.max(0, timerDeadlineRef.current - Date.now());
      remainingRef.current = left;
      setTimeLeftMs(left);
      if (left <= 0) {
        clearInterval(id);
        handleTimeoutActiveCard();
      }
    }, 100);

    return () => {
      clearInterval(id);
      remainingRef.current = Math.max(0, timerDeadlineRef.current - Date.now());
    };
  }, [shouldTick, activeCardUid, handleTimeoutActiveCard]);

  useEffect(() => {
    if (timerPaused || openMenu !== null || drillMode !== 'card') {
      clearAutoNextTimeout();
    }
  }, [timerPaused, openMenu, drillMode, clearAutoNextTimeout]);

  const handleToggleMatrixMode = (modeId) => {
    const cur = matrixPrefs.modes;
    const exists = cur.includes(modeId);
    if (exists && cur.length === 1) return;
    const nextModes = exists ? cur.filter((m) => m !== modeId) : [...cur, modeId];
    applyMatrixUpdateWithContinuity(nextModes, matrixPrefs.includeTraps, false);
  };

  const handleToggleTraps = () => {
    applyMatrixUpdateWithContinuity(matrixPrefs.modes, !matrixPrefs.includeTraps, true);
  };

  const handlePureCrossPreset = () => {
    const pureCross = ['syn-syn', 'ant-ant', 'syn-ant', 'gloss-cross'];
    const isAlreadyPure =
      matrixPrefs.modes.length === pureCross.length &&
      pureCross.every((m) => matrixPrefs.modes.includes(m));
    const nextModes = isAlreadyPure ? [...CROSS_MATRIX_MODE_IDS] : pureCross;
    applyMatrixUpdateWithContinuity(nextModes, matrixPrefs.includeTraps, false);
  };

  const handleAllModesPreset = () => {
    applyMatrixUpdateWithContinuity([...CROSS_MATRIX_MODE_IDS], matrixPrefs.includeTraps, false);
  };

  const handleSelectTimerPreset = (sec) => {
    if (sec === 0) clearAutoNextTimeout();
    updateTimerPrefs({ ...timerPrefs, seconds: sec });
    setCustomSecInput('');
    setTimerPaused(false);
    if (sec > 0 && activeCard && !activeCardAnswered) {
      const fullMs = sec * 1000;
      remainingRef.current = fullMs;
      timerDeadlineRef.current = Date.now() + fullMs;
      setTimeLeftMs(fullMs);
    } else {
      remainingRef.current = 0;
      setTimeLeftMs(0);
    }
  };

  const handleApplyCustomTimer = (e) => {
    e.preventDefault();
    const parsed = Math.round(Number(customSecInput));
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 600) return;
    updateTimerPrefs({ ...timerPrefs, seconds: parsed });
    setTimerPaused(false);
    if (activeCard && !activeCardAnswered) {
      const fullMs = parsed * 1000;
      remainingRef.current = fullMs;
      timerDeadlineRef.current = Date.now() + fullMs;
      setTimeLeftMs(fullMs);
    }
  };

  const handleStreamScroll = useCallback(
    (e) => {
      if (drillMode !== 'scroll') return;
      const el = e.currentTarget;
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 340) {
        setCards([...cardsRef.current, ...drawBatch(3)]);
      }
    },
    [drillMode, drawBatch]
  );

  // Keyboard shortcuts (Card mode: 1-5/A-E answer, Enter/Right next, Space pause/resume timers)
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'Escape' && openMenu) {
        setOpenMenu(null);
        return;
      }
      if (drillMode !== 'card') return;
      const curCard = cardsRef.current[activeCardIdxRef.current];
      if (!curCard) return;
      const isAns = answersMapRef.current[curCard.uid] !== undefined;

      const key = e.key.toUpperCase();
      const idxFromNum = ['1', '2', '3', '4', '5'].indexOf(key);
      const idxFromLet = ['A', 'B', 'C', 'D', 'E'].indexOf(key);
      const optSlot = idxFromNum !== -1 ? idxFromNum : idxFromLet;

      if (!isAns && optSlot !== -1 && curCard.options[optSlot]) {
        e.preventDefault();
        handleSelectOption(curCard, curCard.options[optSlot].origIdx);
      } else if (isAns && (e.key === 'Enter' || e.key === 'ArrowRight')) {
        e.preventDefault();
        handleNextCard();
      } else if (e.key === ' ') {
        e.preventDefault();
        setTimerPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, drillMode, openMenu, handleSelectOption, handleNextCard]);

  if (!isOpen) return null;

  const accuracyPct =
    stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : 0;
  const deckPoolSize = filteredQuestions.length;
  const isPureCross =
    matrixPrefs.modes.length === 4 &&
    ['syn-syn', 'ant-ant', 'syn-ant', 'gloss-cross'].every((m) =>
      matrixPrefs.modes.includes(m)
    );
  const timerActive = drillMode === 'card' && timerPrefs.seconds > 0;
  const secondsDisplay = Math.ceil(timeLeftMs / 1000);
  const progressRatio =
    timerActive && !activeCardAnswered
      ? Math.max(0, Math.min(1, timeLeftMs / (timerPrefs.seconds * 1000)))
      : 0;

  const renderDrillCard = (card, isFocusedSingle = false) => {
    const q = card.question;
    const chosenOrigIdx = answersMap[card.uid];
    const isAnswered = chosenOrigIdx !== undefined;
    const isTimedOut = chosenOrigIdx === TIMED_OUT;
    const isCorrectAnswer = isAnswered && chosenOrigIdx === q.correctIndex;
    const isStarred = Boolean(starredMap?.[q.id]);
    const promptText = q.prompt || q.question || '';

    const showRelationBadge = Boolean(drillFields.relationBadge && q.relationTag);
    const showSubtopicHint = Boolean(drillFields.subtopicHint && q.subtopicTitle);
    const showPassBadge = Boolean(drillFields.passBadge);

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

    const barColor =
      secondsDisplay <= 3
        ? 'bg-rose-500'
        : secondsDisplay <= 5
        ? 'bg-amber-500'
        : 'bg-indigo-600 dark:bg-indigo-400';

    return (
      <article
        key={card.uid}
        className="relative rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 border-l-4 border-l-indigo-600 dark:border-l-indigo-400 p-3.5 sm:p-5 space-y-3 min-w-0 overflow-hidden"
      >
        {/* GPU-composited countdown bar along top edge (Card mode + timer ON) */}
        {isFocusedSingle && timerActive && !isAnswered && (
          <div className="absolute top-0 left-0 right-0 h-1 bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full origin-left transition-transform duration-100 ease-linear ${barColor}`}
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>
        )}

        {/* Card Top Meta Strip */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
            <span className="px-2 py-0.5 rounded-md text-xs font-mono font-extrabold bg-indigo-600 text-white shrink-0">
              #{card.seq}
            </span>
            {showRelationBadge && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold border shrink-0 whitespace-nowrap ${getRelationBadgeClasses(
                  q.relationId
                )}`}
              >
                {q.relationTag}
              </span>
            )}
            {showSubtopicHint && (
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate">
                {q.subtopicTitle}
              </span>
            )}
            {showPassBadge && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 shrink-0">
                Pass {card.cycle}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isFocusedSingle && timerActive && !isAnswered && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-extrabold tabular-nums border ${
                  timerPaused
                    ? 'bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                    : secondsDisplay <= 3
                    ? 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-700'
                    : secondsDisplay <= 5
                    ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-700'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>{timerPaused ? 'Paused' : `${secondsDisplay}s`}</span>
              </span>
            )}

            {isAnswered && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                  isCorrectAnswer
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200'
                    : isTimedOut
                    ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200'
                    : 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200'
                }`}
              >
                {isCorrectAnswer ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Correct</span>
                  </>
                ) : isTimedOut ? (
                  <>
                    <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Time&apos;s Up</span>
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

        {/* Options Grid */}
        <div className="practice-options-grid grid grid-cols-1 md:grid-cols-2 gap-2 min-w-0">
          {card.options.map((opt, idx) => {
            const isCorr = opt.origIdx === q.correctIndex;
            const isPicked = !isTimedOut && chosenOrigIdx === opt.origIdx;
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
                className={`flex items-start gap-2.5 p-2.5 sm:p-3 rounded-xl border text-left transition-colors min-w-0 overflow-hidden ${btnStyle} ${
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
                        <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide bg-amber-100 text-amber-900 border border-amber-300/80 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700">
                          {parsedMeaning.trapLabel}
                        </span>
                      )}
                      {optTag && (
                        <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-white/80 dark:bg-slate-900/80 border border-slate-300/60 dark:border-slate-700">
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

        {/* Feedback Strip + Next Action */}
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
                  {timerActive && timerPrefs.autoNext && !timerPaused && openMenu === null
                    ? `Auto-advancing in ${timerPrefs.revealDelay}s...`
                    : 'Tip: Press Enter or \u2192 for next'}
                </span>
                <button
                  type="button"
                  onClick={handleNextCard}
                  className="ml-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.98] transition-colors shadow-sm"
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-1.5 sm:p-4 bg-slate-950/75">
      <div className="w-full max-w-4xl h-[94vh] sm:h-[88vh] flex flex-col rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 shadow-2xl overflow-hidden">
        {/* Clean Header: Left Logo/Title | Center Session Elapsed Timer | Right Compact Controls */}
        <div
          ref={controlsBarRef}
          className="px-2.5 sm:px-4 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-col gap-2 md:flex-row md:items-center md:justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] shrink-0 min-w-0"
        >
          {/* Row 1 (mobile) / Left Column (desktop): Logo + Title (+ Session Timer & Close on mobile) */}
          <div className="flex items-center justify-between gap-2 min-w-0 lg:justify-self-start">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 fill-current" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  Rapid Fire
                </h2>
                <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                  {topicTitle} ({deckPoolSize})
                </p>
              </div>
            </div>

            {/* Mobile-only center timer + close button */}
            <div className="flex items-center gap-1.5 md:hidden shrink-0">
              <SessionTimerBadge
                isPaused={timerPaused}
                isHidden={tabHidden}
                resetKey={sessionResetKey}
              />
              <button
                type="button"
                onClick={onClose}
                title="Close Rapid Fire Drill"
                aria-label="Close Rapid Fire Drill"
                className="p-1.5 rounded-xl text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 border border-slate-200 dark:border-slate-700 transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Center Column (tablet & desktop): Session Elapsed Timer */}
          <div className="hidden md:flex items-center justify-center lg:justify-self-center shrink-0">
            <SessionTimerBadge
              isPaused={timerPaused}
              isHidden={tabHidden}
              resetKey={sessionResetKey}
            />
          </div>

          {/* Row 2 (mobile) / Right Column (desktop): Score | Card/Scroll | Play/Pause | Timer | Options | Close */}
          <div className="flex items-center justify-between md:justify-end gap-1.5 lg:justify-self-end shrink-0">
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Score Pill */}
              <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] sm:text-xs font-extrabold">
                <span className="text-slate-700 dark:text-slate-200 tabular-nums">
                  {stats.correct}/{stats.answered}
                </span>
                {stats.answered > 0 && (
                  <span className="hidden xl:inline text-emerald-600 dark:text-emerald-400 tabular-nums">
                    ({accuracyPct}%)
                  </span>
                )}
                {stats.streak >= 2 && (
                  <span className="px-1 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 text-[10px]">
                    {stats.streak}x
                  </span>
                )}
              </div>

              {/* Card vs Scroll Toggle (selected shows icon + text; inactive shows icon only) */}
              <div
                className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700 shrink-0"
                role="group"
                aria-label="Drill layout mode"
              >
                <button
                  type="button"
                  onClick={() => setDrillMode('card')}
                  title="Focused Card Mode (supports Timer & Auto-Next)"
                  aria-label="Card mode"
                  aria-pressed={drillMode === 'card'}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg text-[11px] font-extrabold transition-colors ${
                    drillMode === 'card'
                      ? 'px-2 py-1 bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                      : 'px-1.5 py-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5 shrink-0" />
                  {drillMode === 'card' && <span>Card</span>}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrillMode('scroll');
                    if (cardsRef.current.length < 6) {
                      setCards([...cardsRef.current, ...drawBatch(6 - cardsRef.current.length)]);
                    }
                  }}
                  title="Continuous Vertical Stream"
                  aria-label="Scroll mode"
                  aria-pressed={drillMode === 'scroll'}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg text-[11px] font-extrabold transition-colors ${
                    drillMode === 'scroll'
                      ? 'px-2 py-1 bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                      : 'px-1.5 py-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <List className="w-3.5 h-3.5 shrink-0" />
                  {drillMode === 'scroll' && <span>Scroll</span>}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Play / Pause Button on the Row (controls both countdown & session timer) */}
              <button
                type="button"
                onClick={() => setTimerPaused((p) => !p)}
                title={timerPaused ? 'Resume Timer (Space)' : 'Pause Timer (Space)'}
                aria-label={timerPaused ? 'Resume Timer' : 'Pause Timer'}
                className="p-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shrink-0"
              >
                {timerPaused ? (
                  <Play className="w-3.5 h-3.5 fill-current text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Pause className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                )}
              </button>

              {/* TIMER Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === 'timer' ? null : 'timer'))}
                  title="Per-Card Timer & Auto-Next Settings"
                  aria-label="Timer settings"
                  className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-extrabold border transition-colors ${
                    openMenu === 'timer'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : timerPrefs.seconds > 0
                      ? 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span className="tabular-nums">
                    {timerPrefs.seconds > 0 ? `${timerPrefs.seconds}s` : 'Off'}
                  </span>
                </button>

                {openMenu === 'timer' && (
                  <div className="fixed inset-x-3 top-24 md:inset-x-auto md:top-full md:right-0 md:absolute md:mt-1.5 md:w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-3 z-50 space-y-2.5">
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        Per-Card Timer
                      </span>
                      {drillMode === 'scroll' && (
                        <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                          Card mode only
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-1">
                      {TIMER_PRESETS.map((sec) => {
                        const active = timerPrefs.seconds === sec;
                        return (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => handleSelectTimerPreset(sec)}
                            className={`py-1.5 rounded-lg text-xs font-extrabold border transition-colors ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {sec === 0 ? 'Off' : `${sec}s`}
                          </button>
                        );
                      })}
                    </div>

                    <form onSubmit={handleApplyCustomTimer} className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={600}
                        placeholder="Custom (sec)"
                        value={customSecInput}
                        onChange={(e) => setCustomSecInput(e.target.value)}
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1.5 rounded-lg text-xs font-extrabold bg-indigo-600 text-white hover:bg-indigo-700 shrink-0"
                      >
                        Set
                      </button>
                    </form>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateTimerPrefs({ ...timerPrefs, autoNext: !timerPrefs.autoNext })
                        }
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          timerPrefs.autoNext
                            ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                            : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span>Auto-Next after reveal</span>
                        <span
                          className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                            timerPrefs.autoNext
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {timerPrefs.autoNext && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </span>
                      </button>

                      {timerPrefs.autoNext && (
                        <div className="space-y-1">
                          <span className="block px-1 text-[10px] font-bold text-slate-400">
                            Show answer before advancing:
                          </span>
                          <div className="grid grid-cols-5 gap-1">
                            {REVEAL_DELAY_OPTIONS.map((d) => (
                              <button
                                key={d}
                                type="button"
                                onClick={() =>
                                  updateTimerPrefs({ ...timerPrefs, revealDelay: d })
                                }
                                className={`py-1 rounded-md text-[11px] font-extrabold border ${
                                  timerPrefs.revealDelay === d
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                                }`}
                              >
                                {d}s
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <p className="text-[10px] leading-snug text-slate-400 px-1">
                        Default: 30s per card, Auto-Next off. Pauses while menus are open.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* UNIFIED OPTIONS Dropdown (Mix + Fields + Reshuffle/Reset Session) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    if (openMenu === 'options') {
                      setOpenMenu(null);
                    } else {
                      if (!isVocabTopic) setOptionsTab('fields');
                      setOpenMenu('options');
                    }
                  }}
                  title="Question Mix, Card Fields & Reshuffle"
                  aria-label="Options: mix, fields, and reshuffle"
                  className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-xl text-[11px] font-extrabold border transition-colors ${
                    openMenu === 'options'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden lg:inline">Options</span>
                </button>

                {openMenu === 'options' && (
                  <div className="fixed inset-x-3 top-24 md:inset-x-auto md:top-full md:right-0 md:absolute md:mt-1.5 md:w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-2.5 z-50 space-y-2">
                    {/* Tabs inside unified dropdown (only show switcher for vocab topics) */}
                    {isVocabTopic ? (
                      <div className="grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <button
                          type="button"
                          onClick={() => setOptionsTab('mix')}
                          className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-extrabold transition-colors ${
                            optionsTab === 'mix'
                              ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                          }`}
                        >
                          <Shuffle className="w-3 h-3" />
                          <span>Mix</span>
                          <span className="text-[10px] opacity-75 tabular-nums">
                            ({matrixPrefs.modes.length})
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setOptionsTab('fields')}
                          className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-extrabold transition-colors ${
                            optionsTab === 'fields'
                              ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                          }`}
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                          <span>Fields</span>
                          <span className="text-[10px] opacity-75 tabular-nums">
                            ({enabledFieldCount})
                          </span>
                        </button>
                      </div>
                    ) : (
                      <div className="px-1 pb-1 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                          Card Fields
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                          {enabledFieldCount} active
                        </span>
                      </div>
                    )}

                    {/* MIX Tab Body */}
                    {isVocabTopic && optionsTab === 'mix' ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between px-1">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Question Links
                          </span>
                          <div className="flex items-center gap-1.5 text-[11px] font-bold">
                            <button
                              type="button"
                              onClick={handlePureCrossPreset}
                              className={`${
                                isPureCross
                                  ? 'text-violet-700 dark:text-violet-300 underline'
                                  : 'text-violet-600 dark:text-violet-400 hover:underline'
                              }`}
                            >
                              Pure Cross
                            </button>
                            <span className="text-slate-300 dark:text-slate-700">|</span>
                            <button
                              type="button"
                              onClick={handleAllModesPreset}
                              className="text-slate-500 hover:underline"
                            >
                              All
                            </button>
                          </div>
                        </div>

                        <div className="space-y-0.5 max-h-56 overflow-y-auto pr-0.5">
                          {MATRIX_MODE_OPTIONS.map((m) => {
                            const checked = matrixPrefs.modes.includes(m.id);
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => handleToggleMatrixMode(m.id)}
                                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left transition-colors ${
                                  checked
                                    ? 'bg-indigo-50/80 text-indigo-950 dark:bg-indigo-950/50 dark:text-indigo-200'
                                    : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-bold leading-tight">{m.label}</div>
                                  <div className="text-[10px] text-slate-400 truncate">{m.hint}</div>
                                </div>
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

                        <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 space-y-1">
                          <button
                            type="button"
                            onClick={handleToggleTraps}
                            className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                              matrixPrefs.includeTraps
                                ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'
                            }`}
                          >
                            <span>Polarity Traps</span>
                            <span
                              className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                                matrixPrefs.includeTraps
                                  ? 'bg-amber-500 border-amber-500 text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {matrixPrefs.includeTraps && (
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              )}
                            </span>
                          </button>
                          <p className="text-[10px] text-slate-400 px-1 leading-snug">
                            Updates apply to upcoming cards without resetting score.
                          </p>
                        </div>
                      </div>
                    ) : (
                      /* FIELDS Tab Body */
                      <div className="space-y-2">
                        <div className="flex items-center justify-end gap-1.5 px-1 text-[11px] font-bold">
                          <button
                            type="button"
                            onClick={() => updateDrillFields({ ...DEFAULT_DRILL_FIELDS })}
                            className="text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            Default
                          </button>
                          <span className="text-slate-300 dark:text-slate-700">|</span>
                          <button
                            type="button"
                            onClick={() => {
                              const allOn = {};
                              ALL_DRILL_FIELD_OPTIONS.forEach((f) => {
                                allOn[f.id] = true;
                              });
                              updateDrillFields(allOn);
                            }}
                            className="text-slate-500 hover:underline"
                          >
                            All
                          </button>
                        </div>

                        <div className="max-h-60 overflow-y-auto space-y-2 pr-0.5">
                          <div className="space-y-0.5">
                            <div className="px-2 text-[9px] font-extrabold uppercase tracking-wider text-slate-400">
                              Header &amp; Hints
                            </div>
                            {DRILL_META_FIELD_OPTIONS.map((field) => {
                              const checked = Boolean(drillFields[field.id]);
                              return (
                                <button
                                  key={field.id}
                                  type="button"
                                  onClick={() =>
                                    updateDrillFields((prev) => ({
                                      ...prev,
                                      [field.id]: !prev[field.id]
                                    }))
                                  }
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

                          <div className="space-y-0.5 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                            <div className="px-2 text-[9px] font-extrabold uppercase tracking-wider text-slate-400">
                              Show on Reveal
                            </div>
                            {DRILL_REVEAL_FIELD_OPTIONS.map((field) => {
                              const checked = Boolean(drillFields[field.id]);
                              return (
                                <button
                                  key={field.id}
                                  type="button"
                                  onClick={() =>
                                    updateDrillFields((prev) => ({
                                      ...prev,
                                      [field.id]: !prev[field.id]
                                    }))
                                  }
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
                      </div>
                    )}

                    {/* Combined Reshuffle & Reload Session Action */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() =>
                          fullResetSession(matrixPrefs.modes, matrixPrefs.includeTraps)
                        }
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reshuffle &amp; Reset Session (0/0)</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Tablet/Desktop Close Button */}
              <button
                type="button"
                onClick={onClose}
                title="Close Rapid Fire Drill"
                aria-label="Close Rapid Fire Drill"
                className="hidden md:inline-flex p-1.5 rounded-xl text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 border border-slate-200 dark:border-slate-700 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Drill Body */}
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
                  onClick={() => setCards([...cardsRef.current, ...drawBatch(5)])}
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