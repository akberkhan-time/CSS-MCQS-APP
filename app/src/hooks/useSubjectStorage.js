import { useState, useEffect, useCallback } from 'react';

const PREFS_KEY = 'css_prep_v06_prefs';
const SUBJECT_KEY_PREFIX = 'css_prep_v06_subj_';
const GLOBAL_TIMER_KEY = 'css_prep_v07_global_timer';

const FONT_SIZE_PX = {
  md: '16px',
  lg: '17.25px',
  xl: '18.5px',
  '2xl': '20px',
  '3xl': '21.5px'
};

export const STUDY_NOTE_FIELD_OPTIONS = [
  { id: 'answer', label: 'Correct Answer Box' },
  { id: 'holisticNote', label: 'Key Takeaway / Holistic Note' },
  { id: 'explanation', label: 'Core Explanation' },
  { id: 'customTags', label: 'Exam Rules, Hooks, Urdu & Pashto Tags' },
  { id: 'optionBreakdown', label: 'All 4 Options Breakdown' },
  { id: 'metaBadges', label: 'Past Paper & Syllabus Tags' },
  { id: 'legal_reference', label: 'Legal & Statutory Citations' },
  { id: 'academic_definition', label: 'Academic Definition Quote' },
  { id: 'case_study', label: 'Case Study / Precedent' },
  { id: 'comparison', label: 'Key Distinction / Comparison' },
  { id: 'statistics', label: 'Verified Data & Figures' },
  { id: 'historical_context', label: 'Historical Context' },
  { id: 'example', label: 'Concrete Example' },
  { id: 'scholarly_reference', label: 'Scholarly Sources' },
  { id: 'key_facts', label: 'High-Yield Key Facts' },
  { id: 'memory_hook', label: 'Memory Hook / Mnemonic' },
  { id: 'essay_angle', label: 'CSS Essay Angle' },
  { id: 'fact_check_alert', label: 'Key Audit Alert' }
];

export const DEFAULT_STUDY_NOTE_FIELDS = {
  answer: true,
  holisticNote: true,
  explanation: true,
  customTags: true,
  optionBreakdown: false,
  metaBadges: true,
  legal_reference: true,
  academic_definition: true,
  case_study: true,
  comparison: true,
  statistics: true,
  historical_context: true,
  example: true,
  scholarly_reference: true,
  key_facts: true,
  memory_hook: true,
  essay_angle: true,
  fact_check_alert: true
};

export const THEME_OPTIONS = [
  {
    id: 'daylight',
    label: 'Daylight Crisp',
    scenario: 'Bright daytime clarity',
    isDark: false,
    swatches: ['#ffffff', '#4f46e5', '#0f172a']
  },
  {
    id: 'sepia',
    label: 'Warm Paper',
    scenario: 'Eye-comfort long reading',
    isDark: false,
    swatches: ['#fbf7ee', '#9a5b13', '#2c2218']
  },
  {
    id: 'nord',
    label: 'Nordic Frost',
    scenario: 'Calm low-glare studio',
    isDark: false,
    swatches: ['#eceff4', '#4c709c', '#2e3440']
  },
  {
    id: 'midnight',
    label: 'Midnight Slate',
    scenario: 'Evening study dark mode',
    isDark: true,
    swatches: ['#0f172a', '#6366f1', '#f8fafc']
  },
  {
    id: 'oled',
    label: 'Obsidian Black',
    scenario: 'Pitch-black AMOLED night',
    isDark: true,
    swatches: ['#000000', '#818cf8', '#f4f4f5']
  }
];

function normalizeThemeId(rawTheme) {
  if (rawTheme === 'light') return 'daylight';
  if (rawTheme === 'dark') return 'midnight';
  if (THEME_OPTIONS.some((t) => t.id === rawTheme)) return rawTheme;
  return 'daylight';
}

function getInitialSidebarCollapsed() {
  if (typeof window !== 'undefined') {
    const w = window.innerWidth;
    if (w >= 768 && w < 1024) return true;
  }
  return false;
}

const DEFAULT_PREFS = {
  theme: 'daylight',
  fontSize: 'md',
  sidebarCollapsed: false,
  rightSidebarCollapsed: false,
  showFooterBar: true,
  instantCheck: true,
  autoNext: false,
  shuffleOptions: true,
  shuffleDefaultedV2: true,
  showAnswer: false,
  showAllOptionsAnalysis: true,
  autoNextMode: 'off',
  showCheckButton: false,
  vocabModes: ['definitions', 'synonyms', 'antonyms'],
  vocabFocus: 'mixed',
  lastSubjectId: 'english-precis',
  lastTopicId: 'vocabulary',
  lastTopicBySubject: {},
  studyNotesFields: { ...DEFAULT_STUDY_NOTE_FIELDS }
};

function createEmptySubjectState(sessionSeed = 0) {
  return {
    answers: {},
    starred: {},
    notes: {},
    studySeconds: 0,
    sessionSeed,
    lastTopicId: null,
    lastSubtopicId: 'ALL',
    updatedAt: Date.now()
  };
}

export function readStoredNavigationPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) {
      return {
        lastSubjectId: 'english-precis',
        lastTopicId: 'vocabulary',
        lastTopicBySubject: {}
      };
    }
    const parsed = JSON.parse(raw);
    const subjId =
      typeof parsed.lastSubjectId === 'string' && parsed.lastSubjectId.trim()
        ? parsed.lastSubjectId.trim()
        : 'english-precis';
    const bySubj =
      parsed.lastTopicBySubject && typeof parsed.lastTopicBySubject === 'object'
        ? parsed.lastTopicBySubject
        : {};
    const topicId =
      (typeof bySubj[subjId] === 'string' && bySubj[subjId].trim()) ||
      (typeof parsed.lastTopicId === 'string' && parsed.lastTopicId.trim()) ||
      'vocabulary';
    return {
      lastSubjectId: subjId,
      lastTopicId: topicId,
      lastTopicBySubject: bySubj
    };
  } catch {
    return {
      lastSubjectId: 'english-precis',
      lastTopicId: 'vocabulary',
      lastTopicBySubject: {}
    };
  }
}

const storageAdapter = {
  readPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) {
        return { ...DEFAULT_PREFS, sidebarCollapsed: getInitialSidebarCollapsed() };
      }
      const parsed = JSON.parse(raw);
      const merged = { ...DEFAULT_PREFS, ...parsed };
      if (!parsed.shuffleDefaultedV2) {
        merged.shuffleOptions = true;
        merged.shuffleDefaultedV2 = true;
      }
      merged.theme = normalizeThemeId(merged.theme);
      if (typeof merged.showFooterBar !== 'boolean') {
        merged.showFooterBar = true;
      }
      if (!['off', 'correct', 'always'].includes(merged.autoNextMode)) {
        merged.autoNextMode = merged.autoNext === true ? 'correct' : 'off';
      }
      if (typeof merged.showCheckButton !== 'boolean') {
        merged.showCheckButton = false;
      }
      if (!Array.isArray(merged.vocabModes) || merged.vocabModes.length === 0) {
        merged.vocabModes = ['definitions', 'synonyms', 'antonyms'];
      }
      if (!FONT_SIZE_PX[merged.fontSize]) {
        merged.fontSize = 'md';
      }
      merged.lastTopicBySubject =
        parsed.lastTopicBySubject && typeof parsed.lastTopicBySubject === 'object'
          ? parsed.lastTopicBySubject
          : {};
      merged.studyNotesFields = {
        ...DEFAULT_STUDY_NOTE_FIELDS,
        ...(parsed.studyNotesFields && typeof parsed.studyNotesFields === 'object'
          ? parsed.studyNotesFields
          : {})
      };
      return merged;
    } catch {
      return DEFAULT_PREFS;
    }
  },
  writePrefs(prefs) {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  },
  readGlobalTimer() {
    try {
      const raw = localStorage.getItem(GLOBAL_TIMER_KEY);
      if (raw !== null) {
        const parsed = Number(raw);
        return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
      }
      let maxExisting = 0;
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && k.startsWith(SUBJECT_KEY_PREFIX)) {
          try {
            const obj = JSON.parse(localStorage.getItem(k));
            if (obj && typeof obj.studySeconds === 'number' && obj.studySeconds > maxExisting) {
              maxExisting = obj.studySeconds;
            }
          } catch {
            // ignore
          }
        }
      }
      return maxExisting;
    } catch {
      return 0;
    }
  },
  writeGlobalTimer(seconds) {
    try {
      localStorage.setItem(GLOBAL_TIMER_KEY, String(Math.max(0, Math.floor(seconds))));
    } catch {
      // Ignore storage quota errors
    }
  },
  readSubject(subjectId) {
    try {
      const raw = localStorage.getItem(`${SUBJECT_KEY_PREFIX}${subjectId}`);
      if (!raw) return createEmptySubjectState(0);
      return { ...createEmptySubjectState(0), ...JSON.parse(raw) };
    } catch {
      return createEmptySubjectState(0);
    }
  },
  writeSubject(subjectId, data) {
    try {
      const stamped = { ...data, updatedAt: Date.now() };
      localStorage.setItem(`${SUBJECT_KEY_PREFIX}${subjectId}`, JSON.stringify(stamped));
    } catch {
      // Ignore storage quota errors
    }
  }
};

export function useSubjectStorage(activeSubjectId) {
  const [prefs, setPrefs] = useState(() => storageAdapter.readPrefs());
  const [subjectState, setSubjectState] = useState(() =>
    storageAdapter.readSubject(activeSubjectId)
  );
  const [globalStudySeconds, setGlobalStudySeconds] = useState(() =>
    storageAdapter.readGlobalTimer()
  );

  useEffect(() => {
    const root = document.documentElement;
    const resolvedTheme = normalizeThemeId(prefs.theme);
    const meta = THEME_OPTIONS.find((t) => t.id === resolvedTheme) || THEME_OPTIONS[0];

    const resolvedFontKey = FONT_SIZE_PX[prefs.fontSize] ? prefs.fontSize : 'md';
    root.dataset.theme = resolvedTheme;
    root.dataset.fontSize = resolvedFontKey;
    if (meta.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.fontSize = FONT_SIZE_PX[resolvedFontKey];
    storageAdapter.writePrefs({ ...prefs, theme: resolvedTheme });
  }, [prefs]);

  useEffect(() => {
    setSubjectState(storageAdapter.readSubject(activeSubjectId));
  }, [activeSubjectId]);

  const updatePref = useCallback((key, value) => {
    setPrefs((prev) => ({
      ...prev,
      [key]: typeof value === 'function' ? value(prev[key]) : value
    }));
  }, []);

  const persistActiveLocation = useCallback((subjectId, topicId) => {
    if (!subjectId || !topicId) return;
    setPrefs((prev) => ({
      ...prev,
      lastSubjectId: subjectId,
      lastTopicId: topicId,
      lastTopicBySubject: {
        ...(prev.lastTopicBySubject || {}),
        [subjectId]: topicId
      }
    }));
    try {
      const existingSubj = storageAdapter.readSubject(subjectId);
      if (existingSubj.lastTopicId !== topicId) {
        storageAdapter.writeSubject(subjectId, {
          ...existingSubj,
          lastTopicId: topicId
        });
      }
    } catch {
      // ignore
    }
  }, []);

  const updateSubjectState = useCallback(
    (updater) => {
      setSubjectState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        storageAdapter.writeSubject(activeSubjectId, next);
        return next;
      });
    },
    [activeSubjectId]
  );

  const recordAnswer = useCallback(
    (answerKey, originalOptionIndex) => {
      updateSubjectState((prev) => ({
        ...prev,
        answers: {
          ...prev.answers,
          [answerKey]: originalOptionIndex
        }
      }));
    },
    [updateSubjectState]
  );

  const toggleStar = useCallback(
    (questionId) => {
      updateSubjectState((prev) => {
        const nextStarred = { ...prev.starred };
        if (nextStarred[questionId]) {
          delete nextStarred[questionId];
        } else {
          nextStarred[questionId] = true;
        }
        return { ...prev, starred: nextStarred };
      });
    },
    [updateSubjectState]
  );

  const saveNote = useCallback(
    (questionId, noteText) => {
      updateSubjectState((prev) => {
        const nextNotes = { ...prev.notes };
        if (!noteText || !noteText.trim()) {
          delete nextNotes[questionId];
        } else {
          nextNotes[questionId] = noteText;
        }
        return { ...prev, notes: nextNotes };
      });
    },
    [updateSubjectState]
  );

  const incrementTimer = useCallback(() => {
    setGlobalStudySeconds((prev) => {
      const next = prev + 1;
      storageAdapter.writeGlobalTimer(next);
      return next;
    });
  }, []);

  const resetGlobalTimer = useCallback(() => {
    setGlobalStudySeconds(0);
    storageAdapter.writeGlobalTimer(0);
  }, []);

  const resetProgressByScope = useCallback(
    ({
      scope = 'current',
      subjectIds = [],
      freshSession = false,
      clearNotesAndStars = false
    } = {}) => {
      const targetIds = new Set();

      if (scope === 'current') {
        targetIds.add(activeSubjectId);
      } else if (scope === 'specific') {
        subjectIds.forEach((id) => targetIds.add(id));
      } else if (scope === 'all') {
        subjectIds.forEach((id) => targetIds.add(id));
        targetIds.add(activeSubjectId);
        for (let i = 0; i < localStorage.length; i += 1) {
          const k = localStorage.key(i);
          if (k && k.startsWith(SUBJECT_KEY_PREFIX)) {
            targetIds.add(k.replace(SUBJECT_KEY_PREFIX, ''));
          }
        }
      }

      const nextSeedBase = Date.now();

      targetIds.forEach((subjId) => {
        const existing = storageAdapter.readSubject(subjId);
        const nextSeed = freshSession ? nextSeedBase : existing.sessionSeed || 0;
        const fresh = {
          ...createEmptySubjectState(nextSeed),
          starred: clearNotesAndStars ? {} : existing.starred || {},
          notes: clearNotesAndStars ? {} : existing.notes || {},
          lastTopicId: existing.lastTopicId || null
        };
        storageAdapter.writeSubject(subjId, fresh);
        if (subjId === activeSubjectId) {
          setSubjectState(fresh);
        }
      });
    },
    [activeSubjectId]
  );

  const downloadBackup = useCallback(() => {
    const backup = {
      exportedAt: new Date().toISOString(),
      version: '0.7.4',
      prefs,
      globalStudySeconds,
      subjects: {}
    };
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(SUBJECT_KEY_PREFIX)) {
        const subjKey = k.replace(SUBJECT_KEY_PREFIX, '');
        try {
          backup.subjects[subjKey] = JSON.parse(localStorage.getItem(k));
        } catch {
          // skip corrupt entry
        }
      }
    }
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `css-prep-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [prefs, globalStudySeconds]);

  return {
    prefs,
    updatePref,
    persistActiveLocation,
    subjectState,
    updateSubjectState,
    recordAnswer,
    toggleStar,
    saveNote,
    globalStudySeconds,
    incrementTimer,
    resetGlobalTimer,
    resetProgressByScope,
    downloadBackup
  };
}
