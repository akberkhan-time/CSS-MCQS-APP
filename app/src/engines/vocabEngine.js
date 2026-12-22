/**
 * Dynamic Vocabulary & Cross-Matrix Cluster Engine (v2.0)
 * - WeakMap-cached global semantic & collision graph (zero rebuild on modal reopen)
 * - Prevents cross-entry collisions, polarity flips, & morphological stem leaks
 * - O(1) POS-bucketed random-probe distractor sampling (no full-pool clone/shuffle per card)
 * - Lazy single-card generator (createCrossMatrixDeck + drawNextCrossQuestion)
 * - Strict relation filtering (deselected types never sneak back in)
 * - Keeps normalizeVocabTopic answerKeys 100% backwards-compatible for Practice Mode
 */

const STOPWORDS = new Set([
  'a', 'an', 'the', 'of', 'to', 'in', 'on', 'at', 'by', 'for', 'from', 'with',
  'into', 'onto', 'over', 'under', 'about', 'as', 'is', 'are', 'was', 'were',
  'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'or', 'and',
  'not', 'no', 'nor', 'but', 'that', 'this', 'these', 'those', 'who', 'whom',
  'which', 'whose', 'what', 'when', 'where', 'how', 'one', 'someone', 'something',
  'person', 'people', 'thing', 'things', 'act', 'state', 'quality', 'manner',
  'very', 'more', 'most', 'less', 'least', 'high', 'low', 'make', 'making',
  'made', 'having', 'showing', 'causing', 'being', 'used', 'able', 'lack',
  'lacking', 'without', 'too', 'much', 'many', 'also', 'often', 'especially'
]);

const SUFFIX_RULES = [
  { s: 'ization', min: 4 },
  { s: 'isation', min: 4 },
  { s: 'fulness', min: 4 },
  { s: 'ousness', min: 4 },
  { s: 'iveness', min: 4 },
  { s: 'ability', min: 4 },
  { s: 'ibility', min: 4 },
  { s: 'ation', min: 4 },
  { s: 'ition', min: 4 },
  { s: 'ement', min: 4 },
  { s: 'ness', min: 4 },
  { s: 'ment', min: 4 },
  { s: 'tion', min: 4 },
  { s: 'sion', min: 4 },
  { s: 'ance', min: 4 },
  { s: 'ence', min: 4 },
  { s: 'ical', min: 4 },
  { s: 'ious', min: 4 },
  { s: 'eous', min: 4 },
  { s: 'able', min: 4 },
  { s: 'ible', min: 4 },
  { s: 'less', min: 4 },
  { s: 'ity', min: 4 },
  { s: 'ous', min: 4 },
  { s: 'ful', min: 4 },
  { s: 'ive', min: 4 },
  { s: 'ize', min: 4 },
  { s: 'ise', min: 4 },
  { s: 'ing', min: 4 },
  { s: 'ion', min: 4 },
  { s: 'est', min: 4 },
  { s: 'ary', min: 4 },
  { s: 'ory', min: 4 },
  { s: 'ly', min: 4 },
  { s: 'ed', min: 4 },
  { s: 'es', min: 4 },
  { s: 'er', min: 4 },
  { s: 'al', min: 5 },
  { s: 'ic', min: 5 },
  { s: 's', min: 4 }
];

const POS_SHORT = {
  adjective: 'adj.',
  noun: 'n.',
  verb: 'v.',
  adverb: 'adv.'
};

export const CROSS_MATRIX_MODE_IDS = [
  'hw-syn',
  'hw-ant',
  'hw-def',
  'syn-syn',
  'ant-ant',
  'syn-ant',
  'gloss-cross'
];

export const RELATION_LABELS = {
  'hw-syn': 'HW \u2194 SYN',
  'hw-ant': 'HW \u2194 ANT',
  'hw-def': 'HW \u2194 DEF',
  'syn-syn': 'SYN \u2194 SYN',
  'ant-ant': 'ANT \u2194 ANT',
  'syn-ant': 'SYN \u2194 ANT',
  'gloss-cross': 'GLOSS'
};

// Module-level WeakMap cache so reopening Rapid Fire never rebuilds the graph
const graphWeakCache = new WeakMap();

function normWord(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\u2019/g, "'")
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')
    .replace(/\s+/g, ' ');
}

function stemWord(value) {
  const w = normWord(value);
  if (!w || w.includes(' ') || w.includes('-')) return w;
  let out = w;
  for (let i = 0; i < SUFFIX_RULES.length; i += 1) {
    const { s, min } = SUFFIX_RULES[i];
    if (out.endsWith(s) && out.length - s.length >= min) {
      out = out.slice(0, out.length - s.length);
      break;
    }
  }
  if ((out.endsWith('y') || out.endsWith('e')) && out.length >= 6) {
    out = out.slice(0, -1);
  }
  return out;
}

function tokenizeMeaning(text) {
  const cleaned = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ');
  const parts = cleaned.split(/[\s-]+/).filter(Boolean);
  const stems = new Set();
  for (let i = 0; i < parts.length; i += 1) {
    const tok = parts[i];
    if (tok.length < 3 || STOPWORDS.has(tok)) continue;
    const st = stemWord(tok);
    if (st.length >= 4 && !STOPWORDS.has(st)) {
      stems.add(st);
    }
  }
  return stems;
}

function parsePosSet(posStr) {
  const tokens = String(posStr || '')
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
  const set = new Set();
  tokens.forEach((t) => {
    if (t === 'adj') set.add('adjective');
    else if (t === 'adv') set.add('adverb');
    else if (t === 'n') set.add('noun');
    else if (t === 'v') set.add('verb');
    else set.add(t);
  });
  return set;
}

function posIntersects(setA, setB) {
  if (!setA.size || !setB.size) return false;
  for (const p of setA) {
    if (setB.has(p)) return true;
  }
  return false;
}

function formatPosShort(posStr) {
  const raw = String(posStr || '').trim().toLowerCase();
  if (!raw) return 'word';
  return raw
    .split('/')
    .map((part) => {
      const k = part.trim();
      return POS_SHORT[k] || k;
    })
    .join('/');
}

function normalizeTermItem(item) {
  if (!item) return null;
  if (typeof item === 'string') {
    const word = item.trim();
    return word ? { word, gloss: '' } : null;
  }
  const word = String(item.word || '').trim();
  if (!word) return null;
  const gloss = String(item.gloss || item.meaning || '').trim();
  return { word, gloss };
}

function hashStr(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function createRng(seedStr) {
  let a = hashStr(seedStr) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededIndex(seedStr, modulo) {
  if (modulo <= 0) return 0;
  return hashStr(seedStr) % modulo;
}

function shuffleWithRng(list, rand) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function shuffleOptionsWithSeed(options, optionDetails, seedKey) {
  const rand = createRng(seedKey);
  const indices = shuffleWithRng(
    options.map((_, i) => i),
    rand
  );
  return {
    options: indices.map((i) => options[i]),
    optionDetails: indices.map((i) => optionDetails[i]),
    correctIndex: indices.indexOf(0)
  };
}

function setsOverlapCount(setA, setB) {
  let count = 0;
  for (const x of setA) {
    if (setB.has(x)) count += 1;
  }
  return count;
}

function hasRareOverlap(setA, setB, docFreqMap, maxFreq) {
  for (const x of setA) {
    if (setB.has(x) && (docFreqMap.get(x) || 0) <= maxFreq) {
      return true;
    }
  }
  return false;
}

function containsWholeWord(haystack, needleWord) {
  const n = normWord(needleWord);
  if (!n || n.length < 3) return false;
  const escaped = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i').test(String(haystack || ''));
}

function flattenTopicEntries(rawTopic, subjectId, topicId) {
  const sections = Array.isArray(rawTopic?.sections) ? rawTopic.sections : [];
  const flatEntries = [];

  sections.forEach((section, sIdx) => {
    const subtopicId = section.subtopicId || `c-${sIdx + 1}`;
    const subtopicTitle = section.subtopicTitle || `Subtopic ${sIdx + 1}`;
    const items = Array.isArray(section.items) ? section.items : [];

    items.forEach((item, iIdx) => {
      if (!item || !item.headword) return;
      const synonyms = (Array.isArray(item.synonyms) ? item.synonyms : [])
        .map(normalizeTermItem)
        .filter(Boolean);
      const antonyms = (Array.isArray(item.antonyms) ? item.antonyms : [])
        .map(normalizeTermItem)
        .filter(Boolean);
      const safeTags = item.tags && typeof item.tags === 'object' ? { ...item.tags } : {};
      if (!safeTags.urdu_meaning && item.urdu_meaning) safeTags.urdu_meaning = item.urdu_meaning;
      if (!safeTags.trick && (item.trick || item.memory_hook)) {
        safeTags.trick = item.trick || item.memory_hook;
      }

      flatEntries.push({
        ...item,
        _idx: flatEntries.length,
        _id: item.id || `${subjectId}-${topicId}-${sIdx}-${iIdx}`,
        _subtopicId: subtopicId,
        _subtopicTitle: subtopicTitle,
        _synonyms: synonyms,
        _antonyms: antonyms,
        _difficulty: ['E', 'M', 'H'].includes(item.difficulty) ? item.difficulty : 'M',
        _posSet: parsePosSet(item.pos),
        _posShort: formatPosShort(item.pos),
        _tags: safeTags
      });
    });
  });

  return flatEntries;
}

function buildPosBuckets(candidates) {
  const buckets = new Map();
  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    c.posSet.forEach((pos) => {
      if (!buckets.has(pos)) buckets.set(pos, []);
      buckets.get(pos).push(c);
    });
  }
  return buckets;
}

/**
 * Build (or fetch from WeakMap cache) the global semantic & collision graph.
 */
export function buildVocabGraph(rawOrEntries, subjectId = 'subj', topicId = 'topic') {
  const isRawObj = rawOrEntries && typeof rawOrEntries === 'object' && !Array.isArray(rawOrEntries);
  if (isRawObj) {
    const cached = graphWeakCache.get(rawOrEntries);
    if (cached && cached.subjectId === subjectId && cached.topicId === topicId) {
      return cached.graph;
    }
  }

  const entries = Array.isArray(rawOrEntries)
    ? rawOrEntries
    : flattenTopicEntries(rawOrEntries, subjectId, topicId);

  const exactWordToEntries = new Map();
  const rareStemToEntries = new Map();
  const meaningStemDocFreq = new Map();

  const entryMeta = entries.map((e) => {
    const posWords = new Set();
    const negWords = new Set();
    const allWords = new Set();
    const posStems = new Set();
    const negStems = new Set();
    const allStems = new Set();
    const meaningStems = tokenizeMeaning(e.meaning);

    const recordWord = (rawW, role) => {
      const nw = normWord(rawW);
      if (!nw) return;
      allWords.add(nw);
      const st = stemWord(nw);
      if (st && st.length >= 4) allStems.add(st);

      if (role === 'ant') {
        negWords.add(nw);
        if (st && st.length >= 4) negStems.add(st);
      } else {
        posWords.add(nw);
        if (st && st.length >= 4) posStems.add(st);
      }

      if (!exactWordToEntries.has(nw)) exactWordToEntries.set(nw, []);
      exactWordToEntries.get(nw).push({ idx: e._idx, role });

      if (st && st.length >= 5) {
        if (!rareStemToEntries.has(st)) rareStemToEntries.set(st, new Set());
        rareStemToEntries.get(st).add(e._idx);
      }
    };

    recordWord(e.headword, 'hw');
    e._synonyms.forEach((s) => recordWord(s.word, 'syn'));
    e._antonyms.forEach((a) => recordWord(a.word, 'ant'));

    meaningStems.forEach((st) => {
      meaningStemDocFreq.set(st, (meaningStemDocFreq.get(st) || 0) + 1);
    });

    return {
      posWords,
      negWords,
      allWords,
      posStems,
      negStems,
      allStems,
      meaningStems
    };
  });

  // Scale-aware cutoffs: stay sensible whether bank has 200 or 2,000+ entries
  const maxStemBucket = Math.max(15, Math.ceil(entries.length * 0.06));
  const maxRareMeaning = Math.max(5, Math.ceil(entries.length * 0.02));

  const exactLinkedEntries = entries.map(() => new Set());
  const blockedEntries = entries.map(() => new Set());
  const samePolarityWords = entries.map(() => new Set());
  const oppositePolarityWords = entries.map(() => new Set());

  for (let i = 0; i < entries.length; i += 1) {
    const metaI = entryMeta[i];
    exactLinkedEntries[i].add(i);
    blockedEntries[i].add(i);

    metaI.posWords.forEach((w) => samePolarityWords[i].add(w));
    metaI.negWords.forEach((w) => oppositePolarityWords[i].add(w));

    metaI.allWords.forEach((w) => {
      const occ = exactWordToEntries.get(w);
      if (!occ) return;
      const iHasPos = metaI.posWords.has(w);
      const iHasNeg = metaI.negWords.has(w);

      for (let k = 0; k < occ.length; k += 1) {
        const j = occ[k].idx;
        if (j === i) continue;
        exactLinkedEntries[i].add(j);
        blockedEntries[i].add(j);

        const jIsNeg = occ[k].role === 'ant';
        const samePolarity = (iHasPos && !jIsNeg) || (iHasNeg && jIsNeg);
        const metaJ = entryMeta[j];
        if (samePolarity) {
          metaJ.posWords.forEach((jw) => samePolarityWords[i].add(jw));
          metaJ.negWords.forEach((jw) => oppositePolarityWords[i].add(jw));
        } else {
          metaJ.negWords.forEach((jw) => samePolarityWords[i].add(jw));
          metaJ.posWords.forEach((jw) => oppositePolarityWords[i].add(jw));
        }
      }
    });

    metaI.allStems.forEach((st) => {
      if (st.length < 5) return;
      const set = rareStemToEntries.get(st);
      if (!set || set.size > maxStemBucket) return;
      set.forEach((j) => {
        if (j !== i) blockedEntries[i].add(j);
      });
    });
  }

  // Inverted index for rare meaning tokens (avoids full O(n^2) sweep at large scale)
  const rareMeaningToEntries = new Map();
  for (let i = 0; i < entries.length; i += 1) {
    entryMeta[i].meaningStems.forEach((st) => {
      if ((meaningStemDocFreq.get(st) || 0) <= maxRareMeaning) {
        if (!rareMeaningToEntries.has(st)) rareMeaningToEntries.set(st, []);
        rareMeaningToEntries.get(st).push(i);
      }
    });
  }
  rareMeaningToEntries.forEach((idxList) => {
    if (idxList.length <= 1) return;
    for (let a = 0; a < idxList.length; a += 1) {
      for (let b = a + 1; b < idxList.length; b += 1) {
        blockedEntries[idxList[a]].add(idxList[b]);
        blockedEntries[idxList[b]].add(idxList[a]);
      }
    }
  });

  // Check pairwise multi-token meaning overlap efficiently when bank is moderate
  if (entries.length <= 600) {
    for (let i = 0; i < entries.length; i += 1) {
      const mI = entryMeta[i].meaningStems;
      if (mI.size < 2) continue;
      for (let j = i + 1; j < entries.length; j += 1) {
        if (blockedEntries[i].has(j)) continue;
        if (setsOverlapCount(mI, entryMeta[j].meaningStems) >= 2) {
          blockedEntries[i].add(j);
          blockedEntries[j].add(i);
        }
      }
    }
  }

  const hwCandidates = entries.map((e) => ({
    entryIdx: e._idx,
    word: e.headword,
    norm: normWord(e.headword),
    stem: stemWord(e.headword),
    gloss: e.meaning || '',
    glossNorm: normWord(e.meaning || ''),
    glossStems: tokenizeMeaning(e.meaning || ''),
    posSet: e._posSet,
    anchor: `headword: ${e.headword}`,
    role: 'hw'
  }));

  const termCandidates = [];
  entries.forEach((e) => {
    e._synonyms.forEach((s) => {
      const g = s.gloss || e.meaning || '';
      termCandidates.push({
        entryIdx: e._idx,
        word: s.word,
        norm: normWord(s.word),
        stem: stemWord(s.word),
        gloss: g,
        glossNorm: normWord(g),
        glossStems: tokenizeMeaning(g),
        posSet: e._posSet,
        anchor: `synonym of ${e.headword}`,
        role: 'syn'
      });
    });
    e._antonyms.forEach((a) => {
      const g = a.gloss || `opposite of ${e.headword}`;
      termCandidates.push({
        entryIdx: e._idx,
        word: a.word,
        norm: normWord(a.word),
        stem: stemWord(a.word),
        gloss: g,
        glossNorm: normWord(g),
        glossStems: tokenizeMeaning(a.gloss || ''),
        posSet: e._posSet,
        anchor: `antonym of ${e.headword}`,
        role: 'ant'
      });
    });
  });

  const hwPosBuckets = buildPosBuckets(hwCandidates);
  const termPosBuckets = buildPosBuckets(termCandidates);

  let sharedWords = 0;
  let polarityFlips = 0;
  exactWordToEntries.forEach((occ) => {
    const uniqEntries = new Set(occ.map((o) => o.idx));
    if (uniqEntries.size > 1) {
      sharedWords += 1;
      const hasPos = occ.some((o) => o.role !== 'ant');
      const hasNeg = occ.some((o) => o.role === 'ant');
      if (hasPos && hasNeg) polarityFlips += 1;
    }
  });

  const graph = {
    entries,
    entryMeta,
    exactLinkedEntries,
    blockedEntries,
    samePolarityWords,
    oppositePolarityWords,
    hwCandidates,
    termCandidates,
    hwPosBuckets,
    termPosBuckets,
    stats: {
      entryCount: entries.length,
      uniqueWords: exactWordToEntries.size,
      sharedWords,
      polarityFlips
    }
  };

  if (isRawObj) {
    graphWeakCache.set(rawOrEntries, { subjectId, topicId, graph });
  }
  return graph;
}

function buildOptionDetail(isCorrect, word, gloss, anchor, trapKind = '') {
  const prefix = isCorrect ? 'Correct' : 'Distractor';
  const trapTag = trapKind ? `[${trapKind}] ` : '';
  const body = gloss ? (anchor ? `${gloss} (${anchor})` : gloss) : anchor || '';
  return body ? `${prefix}: "${word}" \u2014 ${trapTag}${body}` : `${prefix}: "${word}"`;
}

function buildBaseQuestionPayload({
  entry,
  subjectId,
  topicId,
  answerKey,
  relationId,
  prompt,
  options,
  optionDetails,
  seedKey,
  explanationSuffix = ''
}) {
  const finalized = shuffleOptionsWithSeed(options, optionDetails, seedKey);
  const baseExp = entry.explanation || entry.meaning || '';
  const explanation = explanationSuffix ? `${explanationSuffix} ${baseExp}`.trim() : baseExp;

  return {
    id: entry._id,
    answerKey,
    pairKey: answerKey,
    subjectId,
    topicId,
    subtopicId: entry._subtopicId,
    subtopicTitle: entry._subtopicTitle,
    difficulty: entry._difficulty,
    relationId,
    relationTag: RELATION_LABELS[relationId] || 'VOCAB',
    prompt,
    options: finalized.options,
    correctIndex: finalized.correctIndex,
    explanation,
    optionDetails: finalized.optionDetails,
    holisticNote: entry.holistic_note || null,
    tags: entry._tags,
    studyRecord: {
      type: 'vocab',
      headword: entry.headword,
      pos: entry.pos || '',
      meaning: entry.meaning || '',
      explanation: entry.explanation || '',
      example: entry.example || '',
      synonyms: entry._synonyms,
      antonyms: entry._antonyms
    }
  };
}

/**
 * O(1) random-probe distractor sampler:
 * Samples directly from matching POS bucket first (finds 3 distractors in ~4-10 probes
 * instead of cloning & shuffling 3,600+ items per card!).
 */
function pickCleanDistractors({
  graph,
  entryIdx,
  poolKind, // 'hw' | 'term'
  needed,
  seedKey,
  excludeWords,
  excludeStems,
  excludeEntries,
  targetGlossStems = null,
  excludeGlosses = null,
  requireNonEmptyGloss = false
}) {
  if (needed <= 0) return [];
  const entry = graph.entries[entryIdx];
  const meta = graph.entryMeta[entryIdx];
  const blocked = graph.blockedEntries[entryIdx];
  const linkedExact = graph.exactLinkedEntries[entryIdx];
  const fullPool = poolKind === 'hw' ? graph.hwCandidates : graph.termCandidates;
  const posBuckets = poolKind === 'hw' ? graph.hwPosBuckets : graph.termPosBuckets;
  if (!fullPool.length) return [];

  const rand = createRng(seedKey);
  const picked = [];

  const isCandidateAllowed = (c, tierLevel) => {
    if (excludeEntries.has(c.entryIdx)) return false;
    if (excludeWords.has(c.norm)) return false;
    if (c.stem && c.stem.length >= 4 && excludeStems.has(c.stem)) return false;
    if (requireNonEmptyGloss && !c.gloss) return false;

    if (excludeGlosses && c.glossNorm) {
      if (excludeGlosses.has(c.glossNorm)) return false;
      if (tierLevel <= 1 && targetGlossStems && c.glossStems.size > 0) {
        if (setsOverlapCount(targetGlossStems, c.glossStems) >= 2) return false;
      }
    }

    if (tierLevel === 0) {
      return (
        !blocked.has(c.entryIdx) &&
        !meta.allWords.has(c.norm) &&
        (!c.stem || !meta.allStems.has(c.stem))
      );
    }
    if (tierLevel === 1) {
      return !linkedExact.has(c.entryIdx) && !meta.allWords.has(c.norm);
    }
    if (tierLevel === 2) {
      return !linkedExact.has(c.entryIdx) && !meta.allWords.has(c.norm);
    }
    return !meta.allWords.has(c.norm);
  };

  const commitCandidate = (c) => {
    picked.push(c);
    excludeEntries.add(c.entryIdx);
    excludeWords.add(c.norm);
    if (c.stem && c.stem.length >= 4) excludeStems.add(c.stem);
    if (excludeGlosses && c.glossNorm) excludeGlosses.add(c.glossNorm);
  };

  const probeArray = (arr, tierLevel, maxProbes) => {
    const len = arr.length;
    if (len === 0 || picked.length >= needed) return;
    const tries = Math.min(maxProbes, len * 2);
    for (let i = 0; i < tries && picked.length < needed; i += 1) {
      const c = arr[Math.floor(rand() * len)];
      if (isCandidateAllowed(c, tierLevel)) {
        commitCandidate(c);
      }
    }
    // Deterministic short wrap-around scan if random probes hit heavy collisions
    if (picked.length < needed && len <= 1200) {
      const start = Math.floor(rand() * len);
      for (let i = 0; i < len && picked.length < needed; i += 1) {
        const c = arr[(start + i) % len];
        if (isCandidateAllowed(c, tierLevel)) {
          commitCandidate(c);
        }
      }
    }
  };

  // Pick primary matching POS bucket (usually covers 99% of distractors in ~5 iterations)
  const matchingBuckets = [];
  entry._posSet.forEach((pos) => {
    const b = posBuckets.get(pos);
    if (b && b.length > 0) matchingBuckets.push(b);
  });

  if (matchingBuckets.length > 0) {
    const primaryBucket =
      matchingBuckets.length === 1
        ? matchingBuckets[0]
        : matchingBuckets[Math.floor(rand() * matchingBuckets.length)];
    // Tier 0: strict unblocked same-POS
    probeArray(primaryBucket, 0, 56);
    if (picked.length < needed && matchingBuckets.length > 1) {
      matchingBuckets.forEach((b) => {
        if (b !== primaryBucket) probeArray(b, 0, 32);
      });
    }
    // Tier 1: same-POS no exact shared-word link
    if (picked.length < needed) {
      probeArray(primaryBucket, 1, 48);
    }
  }

  // Tier 2: any POS, no exact shared-word link
  if (picked.length < needed) {
    probeArray(fullPool, 2, 72);
  }
  // Tier 3: safety floor
  if (picked.length < needed) {
    probeArray(fullPool, 3, 72);
  }

  return picked;
}

function pickVerifiedTrap({
  trapSourceList,
  forbiddenWordSet,
  excludeWords,
  excludeStems,
  seedKey,
  requireGloss = false,
  excludeGlosses = null,
  targetGlossStems = null
}) {
  if (!Array.isArray(trapSourceList) || trapSourceList.length === 0) return null;
  const rand = createRng(seedKey);
  const len = trapSourceList.length;
  const start = Math.floor(rand() * len);

  for (let i = 0; i < len; i += 1) {
    const item = trapSourceList[(start + i) % len];
    const nw = normWord(item.word);
    const st = stemWord(nw);
    if (!nw || excludeWords.has(nw)) continue;
    if (st && st.length >= 4 && excludeStems.has(st)) continue;
    if (forbiddenWordSet && forbiddenWordSet.has(nw)) continue;
    if (requireGloss) {
      if (!item.gloss) continue;
      const gNorm = normWord(item.gloss);
      if (excludeGlosses && excludeGlosses.has(gNorm)) continue;
      if (targetGlossStems && setsOverlapCount(targetGlossStems, tokenizeMeaning(item.gloss)) >= 2) {
        continue;
      }
    }
    return {
      word: item.word,
      norm: nw,
      stem: st,
      gloss: item.gloss || ''
    };
  }
  return null;
}

function pickFromList(list, tier, isExplicitTier, sessionSeed, seedKey) {
  if (!Array.isArray(list) || list.length === 0) return null;
  if (list.length === 1) return list[0];

  if (!isExplicitTier && sessionSeed > 0) {
    return list[seededIndex(`${seedKey}-${sessionSeed}`, list.length)];
  }
  if (tier === 'E') {
    const bandEnd = Math.max(1, Math.ceil(list.length / 2));
    return list[sessionSeed > 0 ? seededIndex(`${seedKey}-E-${sessionSeed}`, bandEnd) : 0];
  }
  if (tier === 'H') {
    const bandStart = Math.floor(list.length / 2);
    const bandLen = list.length - bandStart;
    return list[
      sessionSeed > 0
        ? bandStart + seededIndex(`${seedKey}-H-${sessionSeed}`, bandLen)
        : list.length - 1
    ];
  }
  const mid = Math.floor((list.length - 1) / 2);
  if (sessionSeed > 0 && list.length >= 3) {
    const offset = seededIndex(`${seedKey}-M-${sessionSeed}`, 2);
    return list[Math.min(list.length - 1, mid + offset)];
  }
  return list[mid];
}

function pickTightPeerPair(list, entryId, relationTag, seedKey, seenPairKeys) {
  if (!Array.isArray(list) || list.length < 2) return null;
  const pairs = [];
  const tokenCache = list.map((it) => tokenizeMeaning(it.gloss || ''));
  const stemCache = list.map((it) => stemWord(it.word));

  for (let i = 0; i < list.length; i += 1) {
    for (let j = 0; j < list.length; j += 1) {
      if (i === j) continue;
      if (stemCache[i] && stemCache[i] === stemCache[j]) continue;
      if (normWord(list[i].word) === normWord(list[j].word)) continue;

      const glossOverlap = setsOverlapCount(tokenCache[i], tokenCache[j]);
      const dist = Math.abs(i - j);
      const score = glossOverlap * 3 + (dist <= 2 ? 2 : dist <= 4 ? 1 : 0);
      const key = `${entryId}::${relationTag}::${normWord(list[i].word)}->${normWord(list[j].word)}`;
      pairs.push({ a: list[i], b: list[j], score, key });
    }
  }

  if (pairs.length === 0) return null;
  const unseen = seenPairKeys ? pairs.filter((p) => !seenPairKeys.has(p.key)) : pairs;
  const pool = unseen.length > 0 ? unseen : pairs;

  pool.sort((x, y) => y.score - x.score);
  const maxScore = pool[0].score;
  const topBand =
    maxScore >= 2
      ? pool.filter((p) => p.score >= Math.max(2, maxScore - 2))
      : pool.slice(0, Math.max(4, Math.ceil(pool.length * 0.5)));

  const choice = topBand[seededIndex(seedKey, topBand.length)];
  if (seenPairKeys) seenPairKeys.add(choice.key);
  return choice;
}

function pickCrossPair(listA, listB, entryId, relationTag, seedKey, seenPairKeys) {
  if (!Array.isArray(listA) || !Array.isArray(listB) || !listA.length || !listB.length) return null;
  const pairs = [];
  for (let i = 0; i < listA.length; i += 1) {
    for (let j = 0; j < listB.length; j += 1) {
      const na = normWord(listA[i].word);
      const nb = normWord(listB[j].word);
      if (!na || !nb || na === nb) continue;
      const key = `${entryId}::${relationTag}::${na}->${nb}`;
      pairs.push({ a: listA[i], b: listB[j], key });
    }
  }
  if (pairs.length === 0) return null;
  const unseen = seenPairKeys ? pairs.filter((p) => !seenPairKeys.has(p.key)) : pairs;
  const pool = unseen.length > 0 ? unseen : pairs;
  const choice = pool[seededIndex(seedKey, pool.length)];
  if (seenPairKeys) seenPairKeys.add(choice.key);
  return choice;
}

function buildQuestionForRelation({
  graph,
  entry,
  relationId,
  subjectId,
  topicId,
  seedKey,
  includeTraps = false,
  seenPairKeys = null,
  ladderTier = null,
  isExplicitTier = false,
  sessionSeed = 0
}) {
  const entryIdx = entry._idx;
  const syns = entry._synonyms;
  const ants = entry._antonyms;
  const posShort = entry._posShort;
  const hwNorm = normWord(entry.headword);
  const hwStem = stemWord(entry.headword);
  const samePolSet = graph.samePolarityWords[entryIdx];
  const oppPolSet = graph.oppositePolarityWords[entryIdx];

  const excludeWords = new Set();
  const excludeStems = new Set();
  const excludeEntries = new Set([entryIdx]);

  const markUsed = (w) => {
    const nw = normWord(w);
    if (!nw) return;
    excludeWords.add(nw);
    const st = stemWord(nw);
    if (st && st.length >= 4) excludeStems.add(st);
  };

  if (relationId === 'syn-syn') {
    const pair = pickTightPeerPair(syns, entry._id, 'syn-syn', `${seedKey}-ss`, seenPairKeys);
    if (!pair) return null;

    markUsed(pair.a.word);
    markUsed(pair.b.word);
    markUsed(entry.headword);

    const options = [pair.b.word];
    const details = [buildOptionDetail(true, pair.b.word, pair.b.gloss, `cluster: ${entry.headword}`)];

    if (includeTraps) {
      const trap = pickVerifiedTrap({
        trapSourceList: ants,
        forbiddenWordSet: samePolSet,
        excludeWords,
        excludeStems,
        seedKey: `${seedKey}-ss-trap`
      });
      if (trap) {
        markUsed(trap.word);
        options.push(trap.word);
        details.push(
          buildOptionDetail(false, trap.word, trap.gloss, `antonym of ${entry.headword}`, 'Opposite trap')
        );
      }
    }

    const clean = pickCleanDistractors({
      graph,
      entryIdx,
      poolKind: 'term',
      needed: 4 - options.length,
      seedKey: `${seedKey}-ss-dist`,
      excludeWords,
      excludeStems,
      excludeEntries
    });
    clean.forEach((c) => {
      options.push(c.word);
      details.push(buildOptionDetail(false, c.word, c.gloss, c.anchor));
    });

    return buildBaseQuestionPayload({
      entry,
      subjectId,
      topicId,
      answerKey: pair.key,
      relationId: 'syn-syn',
      prompt: `Which word belongs to the same synonym family as "${pair.a.word}" (${posShort})?`,
      options,
      optionDetails: details,
      seedKey: `${seedKey}-ss-shuf`,
      explanationSuffix: `Both "${pair.a.word}" (${pair.a.gloss || 'synonym'}) and "${pair.b.word}" (${pair.b.gloss || 'synonym'}) anchor to "${entry.headword}".`
    });
  }

  if (relationId === 'ant-ant') {
    const pair = pickTightPeerPair(ants, entry._id, 'ant-ant', `${seedKey}-aa`, seenPairKeys);
    if (!pair) return null;

    markUsed(pair.a.word);
    markUsed(pair.b.word);
    markUsed(entry.headword);

    const options = [pair.b.word];
    const details = [
      buildOptionDetail(true, pair.b.word, pair.b.gloss, `opposite cluster of ${entry.headword}`)
    ];

    if (includeTraps) {
      const trap = pickVerifiedTrap({
        trapSourceList: syns,
        forbiddenWordSet: oppPolSet,
        excludeWords,
        excludeStems,
        seedKey: `${seedKey}-aa-trap`
      });
      if (trap) {
        markUsed(trap.word);
        options.push(trap.word);
        details.push(
          buildOptionDetail(false, trap.word, trap.gloss, `synonym of ${entry.headword}`, 'Opposite trap')
        );
      }
    }

    const clean = pickCleanDistractors({
      graph,
      entryIdx,
      poolKind: 'term',
      needed: 4 - options.length,
      seedKey: `${seedKey}-aa-dist`,
      excludeWords,
      excludeStems,
      excludeEntries
    });
    clean.forEach((c) => {
      options.push(c.word);
      details.push(buildOptionDetail(false, c.word, c.gloss, c.anchor));
    });

    return buildBaseQuestionPayload({
      entry,
      subjectId,
      topicId,
      answerKey: pair.key,
      relationId: 'ant-ant',
      prompt: `Which word is closest in meaning (same group) to "${pair.a.word}" (${posShort})?`,
      options,
      optionDetails: details,
      seedKey: `${seedKey}-aa-shuf`,
      explanationSuffix: `Both "${pair.a.word}" and "${pair.b.word}" sit on the antonym pole of "${entry.headword}".`
    });
  }

  if (relationId === 'syn-ant') {
    const isForward = seededIndex(`${seedKey}-sa-dir`, 2) === 0;
    const pair = isForward
      ? pickCrossPair(syns, ants, entry._id, 'syn-to-ant', `${seedKey}-sa`, seenPairKeys)
      : pickCrossPair(ants, syns, entry._id, 'ant-to-syn', `${seedKey}-as`, seenPairKeys);
    if (!pair) return null;

    markUsed(pair.a.word);
    markUsed(pair.b.word);
    markUsed(entry.headword);

    const options = [pair.b.word];
    const details = [
      buildOptionDetail(
        true,
        pair.b.word,
        pair.b.gloss,
        isForward ? `antonym of ${entry.headword}` : `synonym of ${entry.headword}`
      )
    ];

    if (includeTraps) {
      const trap = pickVerifiedTrap({
        trapSourceList: isForward ? syns : ants,
        forbiddenWordSet: isForward ? oppPolSet : samePolSet,
        excludeWords,
        excludeStems,
        seedKey: `${seedKey}-sa-trap`
      });
      if (trap) {
        markUsed(trap.word);
        options.push(trap.word);
        details.push(
          buildOptionDetail(
            false,
            trap.word,
            trap.gloss,
            isForward ? `synonym of ${entry.headword}` : `antonym of ${entry.headword}`,
            'Same-pole trap'
          )
        );
      }
    }

    const clean = pickCleanDistractors({
      graph,
      entryIdx,
      poolKind: 'term',
      needed: 4 - options.length,
      seedKey: `${seedKey}-sa-dist`,
      excludeWords,
      excludeStems,
      excludeEntries
    });
    clean.forEach((c) => {
      options.push(c.word);
      details.push(buildOptionDetail(false, c.word, c.gloss, c.anchor));
    });

    return buildBaseQuestionPayload({
      entry,
      subjectId,
      topicId,
      answerKey: pair.key,
      relationId: 'syn-ant',
      prompt: `Select the clearest ANTONYM (opposite) of "${pair.a.word}" (${posShort}):`,
      options,
      optionDetails: details,
      seedKey: `${seedKey}-sa-shuf`,
      explanationSuffix: `Via "${entry.headword}": "${pair.a.word}" (${pair.a.gloss || 'cluster word'}) contrasts directly with "${pair.b.word}" (${pair.b.gloss || 'opposite'}).`
    });
  }

  if (relationId === 'gloss-cross') {
    const useSyn = ants.length === 0 ? true : syns.length === 0 ? false : seededIndex(`${seedKey}-gc-pol`, 2) === 0;
    const poolSrc = (useSyn ? syns : ants).filter((x) => Boolean(x.gloss));
    if (poolSrc.length === 0) return null;

    const picked = poolSrc[seededIndex(`${seedKey}-gc-item`, poolSrc.length)];
    const wantReverse =
      !containsWholeWord(picked.gloss, picked.word) &&
      seededIndex(`${seedKey}-gc-dir`, 2) === 1;
    const key = `${entry._id}::gloss-${useSyn ? 'syn' : 'ant'}-${wantReverse ? 'rev' : 'fwd'}::${normWord(picked.word)}`;
    if (seenPairKeys) seenPairKeys.add(key);

    markUsed(picked.word);
    markUsed(entry.headword);

    const anchorLabel = useSyn ? `synonym of ${entry.headword}` : `antonym of ${entry.headword}`;
    const oppositeSrc = useSyn ? ants : syns;
    const forbiddenOpp = useSyn ? samePolSet : oppPolSet;
    const targetGlossStems = tokenizeMeaning(picked.gloss);
    const excludeGlosses = new Set([normWord(picked.gloss)]);

    if (wantReverse) {
      const options = [picked.word];
      const details = [buildOptionDetail(true, picked.word, picked.gloss, anchorLabel)];

      if (includeTraps) {
        const trap = pickVerifiedTrap({
          trapSourceList: oppositeSrc,
          forbiddenWordSet: forbiddenOpp,
          excludeWords,
          excludeStems,
          seedKey: `${seedKey}-gc-rtrap`
        });
        if (trap) {
          markUsed(trap.word);
          options.push(trap.word);
          details.push(
            buildOptionDetail(
              false,
              trap.word,
              trap.gloss,
              useSyn ? `antonym of ${entry.headword}` : `synonym of ${entry.headword}`,
              'Opposite trap'
            )
          );
        }
      }

      const clean = pickCleanDistractors({
        graph,
        entryIdx,
        poolKind: 'term',
        needed: 4 - options.length,
        seedKey: `${seedKey}-gc-rdist`,
        excludeWords,
        excludeStems,
        excludeEntries,
        requireNonEmptyGloss: true
      });
      clean.forEach((c) => {
        options.push(c.word);
        details.push(buildOptionDetail(false, c.word, c.gloss, c.anchor));
      });

      return buildBaseQuestionPayload({
        entry,
        subjectId,
        topicId,
        answerKey: key,
        relationId: 'gloss-cross',
        prompt: `Which word means "${picked.gloss}" (${posShort})?`,
        options,
        optionDetails: details,
        seedKey: `${seedKey}-gc-rshuf`,
        explanationSuffix: `"${picked.word}" links to headword "${entry.headword}".`
      });
    }

    const options = [picked.gloss];
    const details = [buildOptionDetail(true, picked.word, picked.gloss, anchorLabel)];

    if (includeTraps) {
      const trap = pickVerifiedTrap({
        trapSourceList: oppositeSrc,
        forbiddenWordSet: forbiddenOpp,
        excludeWords,
        excludeStems,
        seedKey: `${seedKey}-gc-ftrap`,
        requireGloss: true,
        excludeGlosses,
        targetGlossStems
      });
      if (trap) {
        markUsed(trap.word);
        excludeGlosses.add(normWord(trap.gloss));
        options.push(trap.gloss);
        details.push(
          buildOptionDetail(
            false,
            trap.word,
            trap.gloss,
            useSyn ? `antonym of ${entry.headword}` : `synonym of ${entry.headword}`,
            'Opposite trap'
          )
        );
      }
    }

    const clean = pickCleanDistractors({
      graph,
      entryIdx,
      poolKind: 'term',
      needed: 4 - options.length,
      seedKey: `${seedKey}-gc-fdist`,
      excludeWords,
      excludeStems,
      excludeEntries,
      targetGlossStems,
      excludeGlosses,
      requireNonEmptyGloss: true
    });
    clean.forEach((c) => {
      options.push(c.gloss);
      details.push(buildOptionDetail(false, c.word, c.gloss, c.anchor));
    });

    return buildBaseQuestionPayload({
      entry,
      subjectId,
      topicId,
      answerKey: key,
      relationId: 'gloss-cross',
      prompt: `Which meaning best fits "${picked.word}" (${posShort})?`,
      options,
      optionDetails: details,
      seedKey: `${seedKey}-gc-fshuf`,
      explanationSuffix: `"${picked.word}" is a ${anchorLabel}.`
    });
  }

  if (relationId === 'hw-syn' && syns.length > 0) {
    const targetSyn = pickFromList(
      syns,
      ladderTier || entry._difficulty,
      isExplicitTier,
      sessionSeed,
      `${entry._id}-tsyn`
    );
    const isReverse = seededIndex(`${seedKey}-hws-dir`, 2) === 1;
    const key = seenPairKeys
      ? `${entry._id}::hw-syn-${isReverse ? 'rev' : 'fwd'}::${normWord(targetSyn.word)}`
      : `${entry._id}::synonyms::${ladderTier || entry._difficulty}`;
    if (seenPairKeys) seenPairKeys.add(key);

    markUsed(entry.headword);
    markUsed(targetSyn.word);

    if (isReverse) {
      const options = [entry.headword];
      const details = [buildOptionDetail(true, entry.headword, entry.meaning, 'headword')];

      if (includeTraps) {
        const trap = pickVerifiedTrap({
          trapSourceList: ants,
          forbiddenWordSet: samePolSet,
          excludeWords,
          excludeStems,
          seedKey: `${seedKey}-hws-rtrap`
        });
        if (trap) {
          markUsed(trap.word);
          options.push(trap.word);
          details.push(
            buildOptionDetail(false, trap.word, trap.gloss, `antonym of ${entry.headword}`, 'Opposite trap')
          );
        }
      }

      const clean = pickCleanDistractors({
        graph,
        entryIdx,
        poolKind: 'hw',
        needed: 4 - options.length,
        seedKey: `${seedKey}-hws-rdist`,
        excludeWords,
        excludeStems,
        excludeEntries
      });
      clean.forEach((c) => {
        options.push(c.word);
        details.push(buildOptionDetail(false, c.word, c.gloss, c.anchor));
      });

      return buildBaseQuestionPayload({
        entry,
        subjectId,
        topicId,
        answerKey: key,
        relationId: 'hw-syn',
        prompt: `Which word is a direct SYNONYM of "${targetSyn.word}" (${posShort})?`,
        options,
        optionDetails: details,
        seedKey: `${seedKey}-hws-rshuf`
      });
    }

    const options = [targetSyn.word];
    const details = [
      buildOptionDetail(true, targetSyn.word, targetSyn.gloss || `matches ${entry.headword}`, `synonym of ${entry.headword}`)
    ];

    if (includeTraps) {
      const trap = pickVerifiedTrap({
        trapSourceList: ants,
        forbiddenWordSet: samePolSet,
        excludeWords,
        excludeStems,
        seedKey: `${seedKey}-hws-ftrap`
      });
      if (trap) {
        markUsed(trap.word);
        options.push(trap.word);
        details.push(
          buildOptionDetail(false, trap.word, trap.gloss, `antonym of ${entry.headword}`, 'Opposite trap')
        );
      }
    }

    const clean = pickCleanDistractors({
      graph,
      entryIdx,
      poolKind: 'term',
      needed: 4 - options.length,
      seedKey: `${seedKey}-hws-fdist`,
      excludeWords,
      excludeStems,
      excludeEntries
    });
    clean.forEach((c) => {
      options.push(c.word);
      details.push(buildOptionDetail(false, c.word, c.gloss, c.anchor));
    });

    return buildBaseQuestionPayload({
      entry,
      subjectId,
      topicId,
      answerKey: key,
      relationId: 'hw-syn',
      prompt: `Select the closest SYNONYM for "${entry.headword}" (${posShort}):`,
      options,
      optionDetails: details,
      seedKey: `${seedKey}-hws-fshuf`
    });
  }

  if (relationId === 'hw-ant' && ants.length > 0) {
    const targetAnt = pickFromList(
      ants,
      ladderTier || entry._difficulty,
      isExplicitTier,
      sessionSeed,
      `${entry._id}-tant`
    );
    const isReverse = seededIndex(`${seedKey}-hwa-dir`, 2) === 1;
    const key = seenPairKeys
      ? `${entry._id}::hw-ant-${isReverse ? 'rev' : 'fwd'}::${normWord(targetAnt.word)}`
      : `${entry._id}::antonyms::${ladderTier || entry._difficulty}`;
    if (seenPairKeys) seenPairKeys.add(key);

    markUsed(entry.headword);
    markUsed(targetAnt.word);

    if (isReverse) {
      const options = [entry.headword];
      const details = [buildOptionDetail(true, entry.headword, entry.meaning, 'headword')];

      if (includeTraps) {
        const trap = pickVerifiedTrap({
          trapSourceList: syns,
          forbiddenWordSet: oppPolSet,
          excludeWords,
          excludeStems,
          seedKey: `${seedKey}-hwa-rtrap`
        });
        if (trap) {
          markUsed(trap.word);
          options.push(trap.word);
          details.push(
            buildOptionDetail(false, trap.word, trap.gloss, `synonym of ${entry.headword}`, 'Same-pole trap')
          );
        }
      }

      const clean = pickCleanDistractors({
        graph,
        entryIdx,
        poolKind: 'hw',
        needed: 4 - options.length,
        seedKey: `${seedKey}-hwa-rdist`,
        excludeWords,
        excludeStems,
        excludeEntries
      });
      clean.forEach((c) => {
        options.push(c.word);
        details.push(buildOptionDetail(false, c.word, c.gloss, c.anchor));
      });

      return buildBaseQuestionPayload({
        entry,
        subjectId,
        topicId,
        answerKey: key,
        relationId: 'hw-ant',
        prompt: `Which word is the clearest ANTONYM of "${targetAnt.word}" (${posShort})?`,
        options,
        optionDetails: details,
        seedKey: `${seedKey}-hwa-rshuf`
      });
    }

    const options = [targetAnt.word];
    const details = [
      buildOptionDetail(true, targetAnt.word, targetAnt.gloss || `opposite of ${entry.headword}`, `antonym of ${entry.headword}`)
    ];

    if (includeTraps) {
      const trap = pickVerifiedTrap({
        trapSourceList: syns,
        forbiddenWordSet: oppPolSet,
        excludeWords,
        excludeStems,
        seedKey: `${seedKey}-hwa-ftrap`
      });
      if (trap) {
        markUsed(trap.word);
        options.push(trap.word);
        details.push(
          buildOptionDetail(false, trap.word, trap.gloss, `synonym of ${entry.headword}`, 'Same-pole trap')
        );
      }
    }

    const clean = pickCleanDistractors({
      graph,
      entryIdx,
      poolKind: 'term',
      needed: 4 - options.length,
      seedKey: `${seedKey}-hwa-fdist`,
      excludeWords,
      excludeStems,
      excludeEntries
    });
    clean.forEach((c) => {
      options.push(c.word);
      details.push(buildOptionDetail(false, c.word, c.gloss, c.anchor));
    });

    return buildBaseQuestionPayload({
      entry,
      subjectId,
      topicId,
      answerKey: key,
      relationId: 'hw-ant',
      prompt: `Select the clearest ANTONYM (opposite) for "${entry.headword}" (${posShort}):`,
      options,
      optionDetails: details,
      seedKey: `${seedKey}-hwa-fshuf`
    });
  }

  if (entry.meaning) {
    const allowReverseDef = Boolean(seenPairKeys);
    const wantReverse =
      allowReverseDef &&
      !containsWholeWord(entry.meaning, entry.headword) &&
      seededIndex(`${seedKey}-hwd-dir`, 2) === 1;
    const key = seenPairKeys
      ? `${entry._id}::hw-def-${wantReverse ? 'rev' : 'fwd'}`
      : `${entry._id}::definitions::${ladderTier || entry._difficulty}`;
    if (seenPairKeys) seenPairKeys.add(key);

    markUsed(entry.headword);
    if (hwNorm) excludeWords.add(hwNorm);
    if (hwStem && hwStem.length >= 4) excludeStems.add(hwStem);

    if (wantReverse) {
      const options = [entry.headword];
      const details = [buildOptionDetail(true, entry.headword, entry.meaning, 'headword')];
      const clean = pickCleanDistractors({
        graph,
        entryIdx,
        poolKind: 'hw',
        needed: 3,
        seedKey: `${seedKey}-hwd-rdist`,
        excludeWords,
        excludeStems,
        excludeEntries
      });
      clean.forEach((c) => {
        options.push(c.word);
        details.push(buildOptionDetail(false, c.word, c.gloss, c.anchor));
      });

      return buildBaseQuestionPayload({
        entry,
        subjectId,
        topicId,
        answerKey: key,
        relationId: 'hw-def',
        prompt: `Which vocabulary word is defined as: "${entry.meaning}" (${posShort})?`,
        options,
        optionDetails: details,
        seedKey: `${seedKey}-hwd-rshuf`
      });
    }

    const excludeGlosses = new Set([normWord(entry.meaning)]);
    const targetGlossStems = tokenizeMeaning(entry.meaning);
    const options = [entry.meaning];
    const details = [buildOptionDetail(true, entry.headword, entry.meaning, 'headword')];

    const clean = pickCleanDistractors({
      graph,
      entryIdx,
      poolKind: 'hw',
      needed: 3,
      seedKey: `${seedKey}-hwd-fdist`,
      excludeWords,
      excludeStems,
      excludeEntries,
      targetGlossStems,
      excludeGlosses,
      requireNonEmptyGloss: true
    });
    clean.forEach((c) => {
      options.push(c.gloss);
      details.push(buildOptionDetail(false, c.word, c.gloss, c.anchor));
    });

    return buildBaseQuestionPayload({
      entry,
      subjectId,
      topicId,
      answerKey: key,
      relationId: 'hw-def',
      prompt: `Which definition most accurately captures the meaning of "${entry.headword}" (${posShort})?`,
      options,
      optionDetails: details,
      seedKey: `${seedKey}-hwd-fshuf`
    });
  }

  return null;
}

function getStrictAvailableRelations(entry, requestedIds) {
  const wanted =
    Array.isArray(requestedIds) && requestedIds.length > 0
      ? requestedIds
      : CROSS_MATRIX_MODE_IDS;

  return wanted.filter((id) => {
    if (id === 'syn-syn') return entry._synonyms.length >= 2;
    if (id === 'ant-ant') return entry._antonyms.length >= 2;
    if (id === 'syn-ant') return entry._synonyms.length >= 1 && entry._antonyms.length >= 1;
    if (id === 'gloss-cross') {
      return (
        entry._synonyms.some((s) => Boolean(s.gloss)) ||
        entry._antonyms.some((a) => Boolean(a.gloss))
      );
    }
    if (id === 'hw-syn') return entry._synonyms.length >= 1;
    if (id === 'hw-ant') return entry._antonyms.length >= 1;
    if (id === 'hw-def') return Boolean(entry.meaning);
    return false;
  });
}

function getFallbackRelation(entry) {
  if (entry._synonyms.length >= 1) return 'hw-syn';
  if (entry._antonyms.length >= 1) return 'hw-ant';
  return 'hw-def';
}

/**
 * Lightweight lazy deck controller for Rapid Fire:
 * Builds ZERO questions upfront — generates 1 card on demand in <0.1ms.
 */
export function createCrossMatrixDeck(
  rawTopicOrGraph,
  {
    subjectId,
    topicId,
    allowedSubtopicIds = null,
    allowedDifficulties = null
  }
) {
  const graph =
    rawTopicOrGraph && Array.isArray(rawTopicOrGraph.entries) && rawTopicOrGraph.blockedEntries
      ? rawTopicOrGraph
      : buildVocabGraph(rawTopicOrGraph, subjectId, topicId);

  const subSet =
    allowedSubtopicIds instanceof Set
      ? allowedSubtopicIds
      : Array.isArray(allowedSubtopicIds) && allowedSubtopicIds.length > 0
      ? new Set(allowedSubtopicIds)
      : null;

  const diffSet =
    allowedDifficulties instanceof Set
      ? allowedDifficulties
      : Array.isArray(allowedDifficulties) && allowedDifficulties.length > 0
      ? new Set(allowedDifficulties)
      : null;

  let targetIndices = [];
  for (let i = 0; i < graph.entries.length; i += 1) {
    const e = graph.entries[i];
    const subOk = !subSet || subSet.size === 0 || subSet.has(e._subtopicId);
    const diffOk = !diffSet || diffSet.size === 0 || diffSet.has(e._difficulty);
    if (subOk && diffOk) targetIndices.push(i);
  }
  if (targetIndices.length === 0) {
    targetIndices = graph.entries.map((e) => e._idx);
  }

  const rand = createRng(`deck-${subjectId}-${topicId}-${Date.now()}-${Math.random()}`);
  return {
    graph,
    targetIndices,
    order: shuffleWithRng(targetIndices, rand),
    cursor: 0,
    cycleNum: 1,
    drawCount: 0,
    lastRelationId: null
  };
}

/**
 * Draw strictly ONE question honoring matrixModes (zero leakage of deselected types).
 * Incompatible entries stay safely in the pass order in case user toggles modes back on.
 */
export function drawNextCrossQuestion(
  deck,
  {
    subjectId,
    topicId,
    matrixModes = CROSS_MATRIX_MODE_IDS,
    includeTraps = true,
    seenPairKeys = null
  }
) {
  if (!deck || !deck.order.length) return null;
  const { graph, order } = deck;

  const findMatchingIdx = (startPos) => {
    for (let k = startPos; k < order.length; k += 1) {
      const entry = graph.entries[order[k]];
      if (getStrictAvailableRelations(entry, matrixModes).length > 0) {
        return k;
      }
    }
    return -1;
  };

  let matchPos = findMatchingIdx(deck.cursor);

  // If no remaining entry matches current modes, roll into next shuffled cycle
  if (matchPos === -1) {
    const reshuffleRand = createRng(
      `deck-cycle-${subjectId}-${topicId}-${deck.cycleNum + 1}-${Date.now()}`
    );
    deck.order = shuffleWithRng(deck.targetIndices, reshuffleRand);
    deck.cursor = 0;
    deck.cycleNum += 1;
    matchPos = findMatchingIdx(0);
  }

  let entryIdx;
  let relationId;
  if (matchPos !== -1) {
    // Swap chosen entry into cursor slot so skipped entries remain available later
    const tmp = deck.order[deck.cursor];
    deck.order[deck.cursor] = deck.order[matchPos];
    deck.order[matchPos] = tmp;
    entryIdx = deck.order[deck.cursor];
    deck.cursor += 1;

    const entry = graph.entries[entryIdx];
    const rels = getStrictAvailableRelations(entry, matrixModes);
    const nonRepeat =
      rels.length > 1 && deck.lastRelationId
        ? rels.filter((r) => r !== deck.lastRelationId)
        : rels;
    const pool = nonRepeat.length > 0 ? nonRepeat : rels;
    relationId = pool[seededIndex(`${entry._id}-r-${deck.cycleNum}-${deck.drawCount}`, pool.length)];
  } else {
    // Ultimate edge-case floor: no entry in filtered pool supports any enabled mode
    if (deck.cursor >= deck.order.length) {
      deck.cursor = 0;
      deck.cycleNum += 1;
    }
    entryIdx = deck.order[deck.cursor];
    deck.cursor += 1;
    relationId = getFallbackRelation(graph.entries[entryIdx]);
  }

  deck.drawCount += 1;
  deck.lastRelationId = relationId;
  const entry = graph.entries[entryIdx];

  return buildQuestionForRelation({
    graph,
    entry,
    relationId,
    subjectId,
    topicId,
    seedKey: `${entry._id}-${relationId}-c${deck.cycleNum}-d${deck.drawCount}-${Math.floor(Math.random() * 1e6)}`,
    includeTraps,
    seenPairKeys,
    ladderTier: entry._difficulty,
    isExplicitTier: false,
    sessionSeed: deck.cycleNum
  });
}

/**
 * Classic Practice Mode & Exam Builder entry point (backwards-compatible answerKeys,
 * now powered by WeakMap-cached graph + O(1) random-probe distractors!).
 */
export function normalizeVocabTopic(
  rawTopic,
  {
    subjectId,
    topicId,
    vocabFocus = 'mixed',
    vocabModes,
    selectedDifficulty = 'ALL',
    sessionSeed = 0
  }
) {
  const graph = buildVocabGraph(rawTopic, subjectId, topicId);
  const requestedModes =
    Array.isArray(vocabModes) && vocabModes.length > 0
      ? vocabModes
      : vocabFocus === 'mixed'
      ? ['definitions', 'synonyms', 'antonyms']
      : [vocabFocus];

  const isExplicitTier = ['E', 'M', 'H'].includes(selectedDifficulty);

  return graph.entries.map((entry, idx) => {
    const ladderTier = isExplicitTier ? selectedDifficulty : entry._difficulty;
    const availableModes = requestedModes.filter((m) => {
      if (m === 'synonyms') return entry._synonyms.length > 0;
      if (m === 'antonyms') return entry._antonyms.length > 0;
      return true;
    });
    const effectiveModes = availableModes.length > 0 ? availableModes : ['definitions'];
    const modeOffset =
      sessionSeed > 0 ? seededIndex(`${entry._id}-mode-${sessionSeed}`, effectiveModes.length) : 0;
    const mode = effectiveModes[(idx + modeOffset) % effectiveModes.length];

    const relationId =
      mode === 'synonyms' ? 'hw-syn' : mode === 'antonyms' ? 'hw-ant' : 'hw-def';

    const built = buildQuestionForRelation({
      graph,
      entry,
      relationId,
      subjectId,
      topicId,
      seedKey: `${entry._id}-${mode}-${ladderTier}-${sessionSeed}`,
      includeTraps: false,
      seenPairKeys: null,
      ladderTier,
      isExplicitTier,
      sessionSeed
    });

    if (built) return built;

    return buildBaseQuestionPayload({
      entry,
      subjectId,
      topicId,
      answerKey: `${entry._id}::definitions::${ladderTier}`,
      relationId: 'hw-def',
      prompt: `Define "${entry.headword}" (${entry._posShort}):`,
      options: [entry.meaning || entry.headword],
      optionDetails: [buildOptionDetail(true, entry.headword, entry.meaning, 'headword')],
      seedKey: `${entry._id}-fallback`
    });
  });
}

/**
 * Legacy helper kept for backwards compatibility (uses lazy generator internally).
 */
export function buildCrossMatrixPass(rawTopicOrGraph, options = {}) {
  const deck = createCrossMatrixDeck(rawTopicOrGraph, options);
  const out = [];
  for (let i = 0; i < deck.targetIndices.length; i += 1) {
    const q = drawNextCrossQuestion(deck, options);
    if (q) out.push(q);
  }
  return out;
}