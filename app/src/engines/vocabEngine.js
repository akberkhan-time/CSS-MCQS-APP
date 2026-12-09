/**
 * Dynamic Vocabulary Engine (v0.7.5)
 * - Multi-select modes: ['definitions', 'synonyms', 'antonyms']
 * - Difficulty-scaled selection (E = start, M = middle, H = end)
 * - Bidirectional prompts: Forward (Headword -> Syn/Ant) & Reverse (Syn/Ant -> Headword)
 * - Clean Unicode separators (\u2014) so optionParser extracts term + gloss cleanly
 * - Preserves tags (urdu_meaning, trick, past_paper) and holistic_note for ExplanationCard & StudyNotes
 */

function seededIndex(seedStr, modulo) {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  return modulo > 0 ? hash % modulo : 0;
}

function pickDistractors(pool, excludeIndex, count, seedKey) {
  const candidates = pool.filter((_, idx) => idx !== excludeIndex);
  if (candidates.length <= count) return candidates;
  const start = seededIndex(seedKey, candidates.length);
  const step = 1 + seededIndex(`${seedKey}-step`, Math.max(1, candidates.length - 1));
  const picked = [];
  const used = new Set();
  for (let i = 0; picked.length < count && i < candidates.length * 2; i += 1) {
    const candidateIdx = (start + i * step) % candidates.length;
    if (!used.has(candidateIdx)) {
      used.add(candidateIdx);
      picked.push(candidates[candidateIdx]);
    }
  }
  return picked;
}

function pickFromList(list, tier, isExplicitTier, sessionSeed, seedKey) {
  if (!Array.isArray(list) || list.length === 0) return null;
  if (list.length === 1) return list[0];

  if (!isExplicitTier && sessionSeed > 0) {
    const idx = seededIndex(`${seedKey}-${sessionSeed}`, list.length);
    return list[idx];
  }

  if (tier === 'E') {
    const bandEnd = Math.max(1, Math.ceil(list.length / 2));
    const idx = sessionSeed > 0 ? seededIndex(`${seedKey}-E-${sessionSeed}`, bandEnd) : 0;
    return list[idx];
  }
  if (tier === 'H') {
    const bandStart = Math.floor(list.length / 2);
    const bandLen = list.length - bandStart;
    const idx =
      sessionSeed > 0
        ? bandStart + seededIndex(`${seedKey}-H-${sessionSeed}`, bandLen)
        : list.length - 1;
    return list[idx];
  }
  const mid = Math.floor((list.length - 1) / 2);
  if (sessionSeed > 0 && list.length >= 3) {
    const offset = seededIndex(`${seedKey}-M-${sessionSeed}`, 2);
    return list[Math.min(list.length - 1, mid + offset)];
  }
  return list[mid];
}

function shuffleOptionsWithSeed(options, optionDetails, seedKey) {
  const indices = options.map((_, i) => i);
  let seed = 0;
  for (let i = 0; i < seedKey.length; i += 1) {
    seed = (seed * 33 + seedKey.charCodeAt(i)) >>> 0;
  }
  for (let i = indices.length - 1; i > 0; i -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return {
    options: indices.map((i) => options[i]),
    optionDetails: indices.map((i) => optionDetails[i]),
    correctIndex: indices.indexOf(0)
  };
}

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
  const sections = Array.isArray(rawTopic?.sections) ? rawTopic.sections : [];
  const flatEntries = [];

  sections.forEach((section, sIdx) => {
    const subtopicId = section.subtopicId || `c-${sIdx + 1}`;
    const subtopicTitle = section.subtopicTitle || `Subtopic ${sIdx + 1}`;
    const items = Array.isArray(section.items) ? section.items : [];

    items.forEach((item, iIdx) => {
      flatEntries.push({
        ...item,
        _id: item.id || `${subjectId}-${topicId}-${sIdx}-${iIdx}`,
        _subtopicId: subtopicId,
        _subtopicTitle: subtopicTitle
      });
    });
  });

  const requestedModes =
    Array.isArray(vocabModes) && vocabModes.length > 0
      ? vocabModes
      : vocabFocus === 'mixed'
      ? ['definitions', 'synonyms', 'antonyms']
      : [vocabFocus];

  const isExplicitTier = ['E', 'M', 'H'].includes(selectedDifficulty);

  return flatEntries.map((entry, idx) => {
    const synonyms = Array.isArray(entry.synonyms) ? entry.synonyms : [];
    const antonyms = Array.isArray(entry.antonyms) ? entry.antonyms : [];
    const entryDiff = ['E', 'M', 'H'].includes(entry.difficulty) ? entry.difficulty : 'M';
    const ladderTier = isExplicitTier ? selectedDifficulty : entryDiff;

    const availableModes = requestedModes.filter((m) => {
      if (m === 'synonyms') return synonyms.length > 0;
      if (m === 'antonyms') return antonyms.length > 0;
      return true;
    });

    const effectiveModes = availableModes.length > 0 ? availableModes : ['definitions'];
    const modeOffset =
      sessionSeed > 0 ? seededIndex(`${entry._id}-mode-${sessionSeed}`, effectiveModes.length) : 0;
    const mode = effectiveModes[(idx + modeOffset) % effectiveModes.length];

    const dirOffset = sessionSeed > 0 ? seededIndex(`${entry._id}-dir-${sessionSeed}`, 2) : 0;
    const isReverse = (idx + dirOffset) % 2 === 1;

    let prompt = '';
    let correctText = '';
    let distractorTexts = [];
    const optionDetails = [];

    if (mode === 'synonyms' && synonyms.length > 0) {
      const targetSyn = pickFromList(
        synonyms,
        ladderTier,
        isExplicitTier,
        sessionSeed,
        `${entry._id}-tsyn`
      );
      if (isReverse) {
        prompt = `Which word is a direct SYNONYM of "${targetSyn.word}" (${entry.pos || 'word'})?`;
        correctText = entry.headword;
        optionDetails.push(`Correct: "${entry.headword}" \u2014 ${entry.meaning}`);
        const picked = pickDistractors(flatEntries, idx, 3, `${entry._id}-rsyn-${sessionSeed}`);
        distractorTexts = picked.map((p) => p.headword);
        picked.forEach((p) => optionDetails.push(`Distractor: "${p.headword}" \u2014 ${p.meaning}`));
      } else {
        prompt = `Select the closest SYNONYM for "${entry.headword}" (${entry.pos || 'word'}):`;
        correctText = targetSyn.word;
        optionDetails.push(
          `Correct: "${targetSyn.word}" \u2014 ${targetSyn.gloss || 'matches ' + entry.headword}`
        );
        const pool = flatEntries.map((peer) => {
          const cand = pickFromList(
            peer.synonyms,
            ladderTier,
            isExplicitTier,
            sessionSeed,
            `${peer._id}-psyn`
          );
          return { word: cand?.word || peer.headword, gloss: cand?.gloss || peer.meaning };
        });
        const picked = pickDistractors(pool, idx, 3, `${entry._id}-fsyn-${sessionSeed}`);
        distractorTexts = picked.map((p) => p.word);
        picked.forEach((p) => optionDetails.push(`Distractor: "${p.word}" \u2014 ${p.gloss}`));
      }
    } else if (mode === 'antonyms' && antonyms.length > 0) {
      const targetAnt = pickFromList(
        antonyms,
        ladderTier,
        isExplicitTier,
        sessionSeed,
        `${entry._id}-tant`
      );
      if (isReverse) {
        prompt = `Which word is the clearest ANTONYM of "${targetAnt.word}" (${entry.pos || 'word'})?`;
        correctText = entry.headword;
        optionDetails.push(`Correct: "${entry.headword}" \u2014 ${entry.meaning}`);
        const picked = pickDistractors(flatEntries, idx, 3, `${entry._id}-rant-${sessionSeed}`);
        distractorTexts = picked.map((p) => p.headword);
        picked.forEach((p) => optionDetails.push(`Distractor: "${p.headword}" \u2014 ${p.meaning}`));
      } else {
        prompt = `Select the clearest ANTONYM (opposite) for "${entry.headword}" (${entry.pos || 'word'}):`;
        correctText = targetAnt.word;
        optionDetails.push(
          `Correct: "${targetAnt.word}" \u2014 ${targetAnt.gloss || 'opposite of ' + entry.headword}`
        );
        const pool = flatEntries.map((peer) => {
          const cand = pickFromList(
            peer.antonyms,
            ladderTier,
            isExplicitTier,
            sessionSeed,
            `${peer._id}-pant`
          );
          return { word: cand?.word || peer.headword, gloss: cand?.gloss || peer.meaning };
        });
        const picked = pickDistractors(pool, idx, 3, `${entry._id}-fant-${sessionSeed}`);
        distractorTexts = picked.map((p) => p.word);
        picked.forEach((p) => optionDetails.push(`Distractor: "${p.word}" \u2014 ${p.gloss}`));
      }
    } else {
      prompt = `Which definition most accurately captures the meaning of "${entry.headword}" (${entry.pos || 'word'})?`;
      correctText = entry.meaning;
      optionDetails.push(`Correct (${entry.headword}): ${entry.meaning}`);
      const picked = pickDistractors(flatEntries, idx, 3, `${entry._id}-def-${sessionSeed}`);
      distractorTexts = picked.map((p) => p.meaning);
      picked.forEach((p) => optionDetails.push(`Distractor ("${p.headword}"): ${p.meaning}`));
    }

    const baseOptions = [correctText, ...distractorTexts];
    const finalized = shuffleOptionsWithSeed(
      baseOptions,
      optionDetails,
      `${entry._id}-opts-${mode}-${ladderTier}-${sessionSeed}`
    );

    const safeTags = entry.tags && typeof entry.tags === 'object' ? { ...entry.tags } : {};
    if (!safeTags.urdu_meaning && entry.urdu_meaning) safeTags.urdu_meaning = entry.urdu_meaning;
    if (!safeTags.trick && (entry.trick || entry.memory_hook)) {
      safeTags.trick = entry.trick || entry.memory_hook;
    }

    return {
      id: entry._id,
      answerKey: `${entry._id}::${mode}::${ladderTier}`,
      subjectId,
      topicId,
      subtopicId: entry._subtopicId,
      subtopicTitle: entry._subtopicTitle,
      difficulty: entryDiff,
      prompt,
      options: finalized.options,
      correctIndex: finalized.correctIndex,
      explanation: entry.explanation || entry.meaning || '',
      optionDetails: finalized.optionDetails,
      holisticNote: entry.holistic_note || null,
      tags: safeTags,
      studyRecord: {
        type: 'vocab',
        headword: entry.headword,
        pos: entry.pos || '',
        meaning: entry.meaning || '',
        explanation: entry.explanation || '',
        example: entry.example || '',
        synonyms,
        antonyms
      }
    };
  });
}
