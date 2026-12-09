import { normalizeFixedMcqTopic } from './fixedMcqEngine.js';

/**
 * Quantitative & Analytical Ability Engine
 * Currently delegates to fixed MCQ normalization for static ability items,
 * and serves as the dedicated extension point for future parametric formula generators.
 */
export function normalizeMathAbilityTopic(rawTopic, context) {
  return normalizeFixedMcqTopic(rawTopic, context);
}
