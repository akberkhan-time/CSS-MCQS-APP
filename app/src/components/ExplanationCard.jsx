import React from 'react';
import { CheckCircle2, Lightbulb, BookMarked, Quote, Sparkles } from 'lucide-react';
import TagMetadataRenderer from './TagMetadataRenderer.jsx';
import EnrichmentBlocks from './EnrichmentBlocks.jsx';

function getTermWord(entry) {
  if (!entry) return '';
  return typeof entry === 'string' ? entry : entry.word || '';
}

function getTermGloss(entry) {
  if (!entry || typeof entry === 'string') return '';
  return entry.gloss || entry.meaning || '';
}

export default function ExplanationCard({ question, visibleFields = {} }) {
  if (!question) return null;

  const {
    studyRecord,
    explanation,
    holisticNote,
    tags = {}
  } = question;

  const isVocab = studyRecord?.type === 'vocab';
  const urduMeaning = tags?.urdu_meaning;
  const memoryHook = tags?.trick;

  const hasBottomContent =
    (isVocab && Boolean(studyRecord.example)) ||
    Boolean(holisticNote) ||
    Boolean(explanation) ||
    Object.keys(tags || {}).some((k) =>
      isVocab ? k !== 'urdu_meaning' && k !== 'trick' : true
    );

  if (!isVocab && !hasBottomContent) return null;

  return (
    <div className="mt-4 rounded-2xl border border-slate-200/90 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/80 p-4 sm:p-5 space-y-4">
      {/* ZONE 1: Vocab Top Heading + Urdu Meaning & Memory Hook */}
      {isVocab && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span className="text-lg sm:text-xl font-extrabold tracking-tight text-indigo-950 dark:text-white">
              {studyRecord.headword}
            </span>
            {studyRecord.pos && (
              <span className="text-xs sm:text-sm italic font-semibold text-indigo-600 dark:text-indigo-400">
                ({studyRecord.pos})
              </span>
            )}
            <span className="text-slate-300 dark:text-slate-600">{'\u2014'}</span>
            <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              {studyRecord.meaning}
            </span>
          </div>

          {(urduMeaning || memoryHook) && (
            <div className="flex flex-wrap items-center gap-2">
              {urduMeaning && (
                <span
                  dir="auto"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs sm:text-sm font-bold bg-emerald-50 text-emerald-950 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/70"
                >
                  <BookMarked className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{urduMeaning}</span>
                </span>
              )}
              {memoryHook && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-950 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/70">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>{memoryHook}</span>
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* ZONE 2: Two Side-by-Side Blocks (Synonyms | Antonyms) */}
      {isVocab && (studyRecord.synonyms?.length > 0 || studyRecord.antonyms?.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="rounded-xl border border-emerald-200/90 bg-white dark:border-emerald-900/50 dark:bg-slate-900/95 p-3.5 space-y-2 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Synonyms
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                {studyRecord.synonyms?.length || 0} terms
              </span>
            </div>

            {studyRecord.synonyms?.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {studyRecord.synonyms.map((syn, idx) => {
                  const word = getTermWord(syn);
                  const gloss = getTermGloss(syn);
                  return (
                    <span
                      key={idx}
                      className="inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-emerald-50/90 border border-emerald-200/80 text-emerald-950 dark:bg-emerald-950/50 dark:border-emerald-800/70 dark:text-emerald-100"
                    >
                      <strong className="font-extrabold text-emerald-800 dark:text-emerald-300">
                        {word}
                      </strong>
                      {gloss && (
                        <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                          ({gloss})
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No synonyms listed</p>
            )}
          </div>

          <div className="rounded-xl border border-rose-200/90 bg-white dark:border-rose-900/50 dark:bg-slate-900/95 p-3.5 space-y-2 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                Antonyms
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                {studyRecord.antonyms?.length || 0} terms
              </span>
            </div>

            {studyRecord.antonyms?.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {studyRecord.antonyms.map((ant, idx) => {
                  const word = getTermWord(ant);
                  const gloss = getTermGloss(ant);
                  return (
                    <span
                      key={idx}
                      className="inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-rose-50/90 border border-rose-200/80 text-rose-950 dark:bg-rose-950/50 dark:border-rose-800/70 dark:text-rose-100"
                    >
                      <strong className="font-extrabold text-rose-800 dark:text-rose-300">
                        {word}
                      </strong>
                      {gloss && (
                        <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                          ({gloss})
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No antonyms listed</p>
            )}
          </div>
        </div>
      )}

      {/* ZONE 3: Full-Width Sentence Example + Holistic Comparison Note + Explanation + Tags */}
      <div className="space-y-3">
        {isVocab && studyRecord.example && (
          <div className="flex items-start gap-2.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 text-xs sm:text-sm italic font-medium text-slate-800 dark:text-slate-200">
            <Quote className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <span>
              {'\u201C'}
              {studyRecord.example}
              {'\u201D'}
            </span>
          </div>
        )}

        {holisticNote && (
          <div className="flex items-start gap-2.5 rounded-xl bg-amber-50/90 border border-amber-200/90 dark:bg-amber-950/40 dark:border-amber-800/70 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-amber-950 dark:text-amber-200 leading-relaxed">
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p>{holisticNote}</p>
          </div>
        )}

        {visibleFields.explanation !== false && explanation && (
          <div className="flex items-start gap-2.5 text-xs sm:text-[15px] font-medium text-slate-800 dark:text-slate-200 leading-relaxed px-0.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" />
            <p>{explanation}</p>
          </div>
        )}

        {visibleFields.customTags !== false && (<TagMetadataRenderer
          tags={tags}
          excludeKeys={isVocab ? ['urdu_meaning', 'trick'] : []}
        />)}
        <EnrichmentBlocks question={question} />
      </div>
    </div>
  );
}
