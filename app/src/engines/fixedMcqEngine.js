function normalizeDifficulty(rawDiff) {
  const val = String(rawDiff || '').trim().toLowerCase();
  if (val === 'e' || val === 'easy') return 'E';
  if (val === 'h' || val === 'hard') return 'H';
  return 'M';
}

const EXTRA_KEYS = [
  'paper',
  'syllabus_link',
  'repeated_years',
  'academic_definition',
  'example',
  'case_study',
  'statistics',
  'legal_reference',
  'scholarly_reference',
  'comparison',
  'historical_context',
  'key_facts',
  'memory_hook',
  'essay_angle',
  'is_time_sensitive',
  'as_of_year',
  'fact_check_alert'
];

export function normalizeFixedMcqData(rawJson, options = {}) {
  if (!rawJson || !Array.isArray(rawJson.sections)) return [];

  const subjectId = options.subjectId || rawJson.subjectId || 'unknown-subject';
  const topicId = options.topicId || rawJson.topicId || 'unknown-topic';
  const normalized = [];

  rawJson.sections.forEach((section, secIdx) => {
    const subtopicId = section.subtopicId || `sec-${secIdx + 1}`;
    const subtopicTitle = section.subtopicTitle || `Section ${secIdx + 1}`;
    const items = Array.isArray(section.items) ? section.items : [];

    items.forEach((item, itemIdx) => {
      if (!item || (!item.question && !item.prompt)) return;

      const id = item.id || `${subjectId}-${topicId}-${subtopicId}-${itemIdx + 1}`;
      const rawExtra = item.extra && typeof item.extra === 'object' ? { ...item.extra } : {};

      EXTRA_KEYS.forEach((k) => {
        if (rawExtra[k] === undefined && item[k] !== undefined) {
          rawExtra[k] = item[k];
        }
      });

      const rawTags = item.tags && typeof item.tags === 'object' ? { ...item.tags } : {};
      if (!rawTags.past_paper && typeof item.past_paper === 'string') {
        rawTags.past_paper = item.past_paper;
      }

      const opts = Array.isArray(item.options) ? item.options.map((o) => String(o)) : [];
      const optExps = Array.isArray(item.option_explanations)
        ? item.option_explanations.map((e) => (typeof e === 'string' ? e : ''))
        : [];
      const optTags = Array.isArray(item.option_tags)
        ? item.option_tags.map((t) => (typeof t === 'string' ? t : ''))
        : [];

      const safeCorrectIdx =
        typeof item.correctIndex === 'number' &&
        item.correctIndex >= 0 &&
        item.correctIndex < opts.length
          ? item.correctIndex
          : 0;

      const stemText = String(item.question || item.prompt);
      const rawHolistic =
        typeof item.holistic_note === 'string'
          ? item.holistic_note.trim()
          : typeof item.holisticNote === 'string'
          ? item.holisticNote.trim()
          : '';

      normalized.push({
        id,
        answerKey: id,
        subjectId,
        topicId,
        subtopicId,
        subtopicTitle,
        difficulty: normalizeDifficulty(item.difficulty),
        difficultyLabel: item.difficulty || 'medium',
        prompt: stemText,
        question: stemText,
        options: opts,
        correctIndex: safeCorrectIdx,
        explanation: typeof item.explanation === 'string' ? item.explanation : '',
        holisticNote: rawHolistic || null,
        option_explanations: optExps,
        option_tags: optTags,
        tags: rawTags,
        extra: rawExtra
      });
    });
  });

  return normalized;
}

export default { normalizeFixedMcqData };