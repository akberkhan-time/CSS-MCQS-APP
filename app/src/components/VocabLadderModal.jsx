import React from 'react';
import { X, ListOrdered } from 'lucide-react';

export default function VocabLadderModal({ isOpen, onClose, questions }) {
  if (!isOpen) return null;

  const vocabItems = questions.filter((q) => q.studyRecord?.type === 'vocab');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs">
      <div className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListOrdered className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Ascending Synonym & Antonym Ladder
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {vocabItems.map((item) => {
            const rec = item.studyRecord;
            return (
              <div
                key={item.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2"
              >
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {rec.headword}
                    </span>
                    <span className="ml-2 text-xs italic text-indigo-600 dark:text-indigo-400">
                      ({rec.pos})
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">{item.subtopicTitle}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{rec.meaning}</p>

                {rec.synonyms?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                      Intensity Ladder:
                    </span>
                    {rec.synonyms.map((s, i) => (
                      <React.Fragment key={i}>
                        <span className="px-2 py-0.5 rounded bg-emerald-100/80 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200 text-xs font-medium">
                          {s.word}
                        </span>
                        {i < rec.synonyms.length - 1 && (
                          <span className="text-slate-400 text-xs">→</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
