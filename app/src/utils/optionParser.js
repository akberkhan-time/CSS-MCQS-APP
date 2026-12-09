export function parseOptionDetail(detail, idx, isCorrectFallback = false) {
  const raw = String(detail || '').trim();
  const hasExplicitStatus = /^(correct|distractor|incorrect)\b/i.test(raw);
  const isCorrect = hasExplicitStatus ? /^correct\b/i.test(raw) : isCorrectFallback;

  const cleaned = raw
    .replace(/^(correct|distractor|incorrect|option\s*[a-d0-9]*)\s*:?\s*/i, '')
    .trim();

  if (!cleaned) {
    return {
      index: idx,
      isCorrect,
      term: '',
      gloss: ''
    };
  }

  const match = cleaned.match(
    /^["\u201C(]?([^"\u201D)\u2014\-?]+?)["\u201D)]?\s*(?:\u2014|--|-|:|\?)\s*(.+)$/
  );
  if (match) {
    return {
      index: idx,
      isCorrect,
      term: match[1].trim(),
      gloss: match[2].trim()
    };
  }

  return {
    index: idx,
    isCorrect,
    term: '',
    gloss: cleaned.replace(/^["\u201C]|["\u201D]$/g, '')
  };
}

export function buildParsedOptions(question) {
  if (!question) return [];
  const options = Array.isArray(question.options) ? question.options : [];
  const correctIndex = typeof question.correctIndex === 'number' ? question.correctIndex : 0;
  const details = Array.isArray(question.optionDetails) ? question.optionDetails : null;

  return options.map((optText, idx) => {
    const isCorrect = idx === correctIndex;
    if (details && typeof details[idx] === 'string' && details[idx].trim()) {
      const parsed = parseOptionDetail(details[idx], idx, isCorrect);
      const normOpt = String(optText || '').trim().toLowerCase();
      const normTerm = String(parsed.term || '').trim().toLowerCase();
      const showTerm = parsed.term && normTerm !== normOpt ? parsed.term : '';
      return {
        index: idx,
        isCorrect,
        term: showTerm,
        gloss: parsed.gloss
      };
    }
    return {
      index: idx,
      isCorrect,
      term: '',
      gloss: ''
    };
  });
}
