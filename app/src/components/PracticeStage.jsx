import React, { useMemo } from 'react';
import { Star, Check, X, StickyNote, FileText, BookOpenCheck, Sparkles, Eye } from 'lucide-react';
import ExplanationCard from './ExplanationCard.jsx';
import EnrichmentBlocks, { hasEnrichmentData } from './EnrichmentBlocks.jsx';
import TagMetadataRenderer from './TagMetadataRenderer.jsx';
import { buildParsedOptions } from '../utils/optionParser.js';

const DIFFICULTY_BADGES = {
  E: {
    label: 'Easy',
    classes:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
  },
  M: {
    label: 'Medium',
    classes:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
  },
  H: {
    label: 'Hard',
    classes:
      'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
  }
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export default function PracticeStage({
  question,
  questionNumber,
  totalQuestions,
  displayedOptions = [],
  savedOrigIdx,
  isAnswered,
  shouldRevealExplanation,
  instantCheck,
  showCheckButton = false,
  visibleFields = {},
  isStarred,
  noteText,
  onSelectOption,
  onRevealCurrent,
  onToggleStar,
  onSaveNote
}) {
  const parsedByOrigIdx = useMemo(() => buildParsedOptions(question), [question]);

  if (!question) {
    return (
      <div className="max-w-3xl mx-auto my-12 p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
        <p className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-400">
          No questions match the active Subtopic or Difficulty filter.
        </p>
      </div>
    );
  }

  const diffBadge = DIFFICULTY_BADGES[question.difficulty] || DIFFICULTY_BADGES.M;
  const promptText = question.prompt || question.question || '';
  const isVocabItem = question.studyRecord?.type === 'vocab';
  const pastPaperBadge = question.tags?.past_paper;
  const paperBadge = question.extra?.paper;
  const hasEnrichedContent = hasEnrichmentData(question);
  const hasCustomTags = Boolean(
    question.tags &&
      Object.entries(question.tags).some(
        ([k, v]) => k !== 'past_paper' && v !== null && v !== undefined && String(v).trim() !== ''
      )
  );

  const showHolistic = visibleFields.holisticNote !== false && Boolean(question.holisticNote);
  const showExplanation = visibleFields.explanation !== false && Boolean(question.explanation);
  const showTags = visibleFields.customTags !== false && hasCustomTags;

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-3 sm:py-4">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-300/90 dark:border-slate-700 p-3.5 sm:p-6 min-w-0">
        {/* Card Meta Header */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              #{questionNumber} of {totalQuestions}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
              {question.subtopicTitle}
            </span>
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${diffBadge.classes}`}
            >
              {diffBadge.label}
            </span>
            {pastPaperBadge && (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800/70">
                <FileText className="w-3 h-3 shrink-0" />
                <span>{pastPaperBadge}</span>
              </span>
            )}
            {paperBadge && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {paperBadge}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleStar(question.id)}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            title={isStarred ? 'Remove Star' : 'Star this question'}
            aria-label="Star question"
          >
            <Star
              className={`w-4 h-4 ${
                isStarred ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
              }`}
            />
          </button>
        </div>

        {/* Question Prompt */}
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug mb-4">
          {promptText}
        </h2>

        {/* 2x2 Options Grid with Non-Squeezing Option Tag Strip */}
        <div className="practice-options-grid grid grid-cols-1 md:grid-cols-2 gap-3">
          {displayedOptions.map((opt, idx) => {
            const isCorrectOpt = opt.origIdx === question.correctIndex;
            const isChosenOpt = savedOrigIdx === opt.origIdx;
            const parsed = parsedByOrigIdx?.[opt.origIdx];
            const rawOptExp = question.option_explanations?.[opt.origIdx];
            const optTag = question.option_tags?.[opt.origIdx];

            const glossTerm = parsed?.term || '';
            const glossText = parsed?.gloss || rawOptExp || '';

            let cardStyle =
              'border-slate-200 bg-slate-50/70 hover:bg-indigo-50/50 hover:border-indigo-300 text-slate-900 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800 dark:text-slate-100';
            let badgeStyle =
              'bg-white border-slate-300 text-slate-700 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200';
            let dividerStyle = 'border-slate-200/80 dark:border-slate-700/80';

            if (shouldRevealExplanation) {
              if (isCorrectOpt) {
                cardStyle =
                  'border-emerald-500 bg-emerald-50/90 text-emerald-950 dark:border-emerald-500/80 dark:bg-emerald-950/45 dark:text-emerald-100 shadow-2xs';
                badgeStyle = 'bg-emerald-600 border-emerald-600 text-white';
                dividerStyle = 'border-emerald-200/90 dark:border-emerald-800/70';
              } else if (isChosenOpt && !isCorrectOpt) {
                cardStyle =
                  'border-rose-500 bg-rose-50/90 text-rose-950 dark:border-rose-500/80 dark:bg-rose-950/45 dark:text-rose-100 shadow-2xs';
                badgeStyle = 'bg-rose-600 border-rose-600 text-white';
                dividerStyle = 'border-rose-200/90 dark:border-rose-800/70';
              } else {
                cardStyle =
                  'border-slate-200/90 bg-slate-50/50 text-slate-700 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300';
                dividerStyle = 'border-slate-200/70 dark:border-slate-800';
              }
            } else if (isChosenOpt) {
              cardStyle =
                'border-indigo-600 bg-indigo-50/85 text-indigo-950 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-100 ring-1 ring-indigo-500/30';
              badgeStyle = 'bg-indigo-600 border-indigo-600 text-white';
            }

            const hasInlineGloss =
              shouldRevealExplanation &&
              visibleFields.answer !== false &&
              Boolean(glossTerm || glossText);

            return (
              <button
                key={`${question.id}-opt-${opt.origIdx}`}
                type="button"
                disabled={shouldRevealExplanation}
                onClick={() => onSelectOption(opt.origIdx)}
                className={`flex flex-col justify-between p-3 sm:p-3.5 rounded-xl border text-left transition-all ${cardStyle} ${
                  shouldRevealExplanation ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                {/* Row 1: Full-Width Option Content (Never Squeezed by Status/Tag Badges) */}
                <div className="flex items-start gap-2.5 w-full">
                  <span
                    className={`w-6 h-6 rounded-md border text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${badgeStyle}`}
                  >
                    {shouldRevealExplanation && isCorrectOpt ? (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    ) : shouldRevealExplanation && isChosenOpt && !isCorrectOpt ? (
                      <X className="w-3.5 h-3.5 stroke-[3]" />
                    ) : (
                      OPTION_LETTERS[idx] || idx + 1
                    )}
                  </span>
                  <span className="flex-1 min-w-0 text-sm sm:text-[15px] font-semibold leading-snug break-words">
                    {opt.text}
                  </span>
                </div>

                {/* Row 2: Dedicated Low-Profile Status & Option Tag Strip */}
                {(shouldRevealExplanation || isChosenOpt) && (
                  <div className="pl-8 mt-1.5 flex flex-wrap items-center gap-1.5 w-full">
                    {shouldRevealExplanation ? (
                      <>
                        <span
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                            isCorrectOpt
                              ? 'bg-emerald-600 text-white'
                              : isChosenOpt
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-200/90 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {isCorrectOpt ? 'Correct' : isChosenOpt ? 'Your Choice' : 'Incorrect'}
                        </span>
                        {optTag && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/85 text-slate-600 border border-slate-200/90 dark:bg-slate-900/90 dark:text-slate-300 dark:border-slate-700">
                            {optTag}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-600 text-white">
                        Saved Choice
                      </span>
                    )}
                  </div>
                )}

                {/* Row 3: Inline Option Analysis inside the same option box */}
                {hasInlineGloss && (
                  <div
                    className={`mt-2 pt-2 border-t ${dividerStyle} pl-8 text-xs leading-relaxed w-full`}
                  >
                    {glossTerm && (
                      <span
                        className={`font-extrabold mr-1.5 ${
                          isCorrectOpt
                            ? 'text-emerald-900 dark:text-emerald-200'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {glossTerm}:
                      </span>
                    )}
                    {glossText && (
                      <span
                        className={
                          isCorrectOpt
                            ? 'font-semibold text-emerald-900/90 dark:text-emerald-200/90'
                            : isChosenOpt
                            ? 'font-medium text-rose-900/90 dark:text-rose-200/90'
                            : 'font-medium text-slate-600 dark:text-slate-400'
                        }
                      >
                        {glossText}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Optional Manual Check Answer Button (Controlled in Options -> Show Check Answer Button) */}
        {!instantCheck && isAnswered && !shouldRevealExplanation && showCheckButton && (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={onRevealCurrent}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs transition-colors"
            >
              <Eye className="w-4 h-4" />
              <span>Check Answer</span>
            </button>
          </div>
        )}

        {/* Structured Explanation, Custom Tags & Enrichment Cards */}
        {shouldRevealExplanation && (
          isVocabItem ? (
            <ExplanationCard question={question} visibleFields={visibleFields} />
          ) : (
            (showHolistic || showExplanation || showTags || hasEnrichedContent) && (
              <div className="mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  <BookOpenCheck className="w-4 h-4" />
                  <span>Concept Analysis & Revision</span>
                </div>

                {showHolistic && (
                  <div className="flex items-start gap-2.5 rounded-xl bg-amber-50/90 border border-amber-200/90 dark:bg-amber-950/40 dark:border-amber-800/70 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-amber-950 dark:text-amber-200 leading-relaxed">
                    <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <p>{question.holisticNote}</p>
                  </div>
                )}

                {showExplanation && (
                  <p className="text-sm sm:text-[15px] font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                    {question.explanation}
                  </p>
                )}

                {showTags && (
                  <TagMetadataRenderer
                    tags={question.tags}
                    excludeKeys={['past_paper']}
                  />
                )}

                <EnrichmentBlocks question={question} visibleFields={visibleFields} />
              </div>
            )
          )
        )}

        {/* Compact Personal Mnemonic / Revision Note */}
        <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <StickyNote className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={noteText || ''}
              onChange={(e) => onSaveNote(question.id, e.target.value)}
              placeholder="Add personal mnemonic or quick revision note..."
              className="w-full bg-transparent text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}