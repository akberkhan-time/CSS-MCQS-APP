import { normalizeTopicData } from '../engines/index.js';

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function resolveTopicUrl(subjectId, topic) {
  return topic.dataPath || topic.dataFile || `/data/${subjectId}/${topic.id}.json`;
}

/**
 * Fetches selected topic JSON files within a subject, normalizes them,
 * applies category + difficulty filtering, randomizes order, and slices to requested count.
 */
export async function buildExamSession({
  subject,
  topicIds,
  selectedCategoryKeys = [],
  difficultyMix = 'MIX',
  questionCount = 20,
  durationMinutes = 20,
  vocabFocus = 'mixed',
  vocabModes
}) {
  const selectedTopics = (subject?.topics || []).filter((t) =>
    topicIds.includes(t.id)
  );

  // Build lookup of allowed category IDs per topic when specific categories are checked
  const allowedByTopic = new Map();
  if (Array.isArray(selectedCategoryKeys) && selectedCategoryKeys.length > 0) {
    selectedCategoryKeys.forEach((key) => {
      const [tId, catId] = String(key).split('::');
      if (tId && catId) {
        if (!allowedByTopic.has(tId)) allowedByTopic.set(tId, new Set());
        allowedByTopic.get(tId).add(catId.toUpperCase());
      }
    });
  }

  const examSeed = Date.now();

  const normalizedPools = await Promise.all(
    selectedTopics.map(async (topic) => {
      const res = await fetch(resolveTopicUrl(subject.id, topic));
      if (!res.ok) return [];
      const raw = await res.json();
      let items = normalizeTopicData(topic.engineType, raw, {
        subjectId: subject.id,
        topicId: topic.id,
        vocabFocus,
        vocabModes,
        selectedDifficulty: difficultyMix !== 'MIX' ? difficultyMix : 'ALL',
        sessionSeed: examSeed
      }).map((q) => ({
        ...q,
        topicTitle: topic.title
      }));

      // If specific categories were checked for this topic, filter to those categories
      const topicAllowedCats = allowedByTopic.get(topic.id);
      if (topicAllowedCats && topicAllowedCats.size > 0) {
        items = items.filter((q) => {
          const match = String(q.subtopicId || '').match(/^(C\d+)[-_]/i);
          return match ? topicAllowedCats.has(match[1].toUpperCase()) : false;
        });
      }

      return items;
    })
  );

  let pool = normalizedPools.flat();

  if (difficultyMix !== 'MIX') {
    const filtered = pool.filter((q) => q.difficulty === difficultyMix);
    if (filtered.length > 0) {
      pool = filtered;
    }
  }

  const randomized = shuffleArray(pool).slice(0, Math.max(1, questionCount));

  return {
    examId: `exam-${Date.now()}`,
    subjectId: subject.id,
    subjectTitle: subject.title,
    topicTitles: selectedTopics.map((t) => t.title),
    durationSeconds: Math.max(1, durationMinutes) * 60,
    startedAt: Date.now(),
    questions: randomized
  };
}
