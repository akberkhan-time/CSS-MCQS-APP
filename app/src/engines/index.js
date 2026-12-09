import { normalizeVocabTopic } from './vocabEngine.js';
import { normalizeFixedMcqData } from './fixedMcqEngine.js';

export function normalizeTopicData(engineType, rawTopicJson, options = {}) {
  if (!rawTopicJson) return [];
  if (engineType === 'vocab') {
    return normalizeVocabTopic(rawTopicJson, options);
  }
  return normalizeFixedMcqData(rawTopicJson, options);
}

export default { normalizeTopicData };
