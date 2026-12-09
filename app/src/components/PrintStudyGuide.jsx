import React from 'react';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export default function PrintStudyGuide({
  subjectTitle,
  topicTitle,
  questions = []
}) {
  return (
    <div id="print-study-guide" className="hidden print:block">
      <div className="border-b-2 border-slate-900 pb-2 mb-4">
        <h1 className="text-lg font-extrabold">
          CSS Prep Hub — {subjectTitle} ({topicTitle})
        </h1>
        <p className="text-xs text-slate-600">
          Total Entries: {questions.length}
        </p>
      </div>

      <div className="space-y-4">
        {questions.map((q, idx) => {
          const extra = q.extra || {};
          const correctLetter = OPTION_LETTERS[q.correctIndex] || 'A';
          const correctText = q.options?.[q.correctIndex] || '';

          return (
            <div key={q.id} className="border-b border-slate-300 pb-3 break-inside-avoid">
              <div className="text-xs font-bold text-slate-500">
                #{idx + 1} · {q.subtopicTitle}
                {q.tags?.past_paper ? ` · ${q.tags.past_paper}` : ''}
              </div>
              <div className="text-sm font-bold mt-0.5">{q.question}</div>
              <div className="text-xs font-extrabold mt-1">
                Answer: ({correctLetter}) {correctText}
              </div>
              {q.explanation && (
                <p className="text-xs mt-1 leading-relaxed">{q.explanation}</p>
              )}
              {extra.academic_definition?.definition && (
                <p className="text-xs mt-1 italic">
                  Definition ({extra.academic_definition.term || 'Term'}):{' '}
                  {extra.academic_definition.definition}
                </p>
              )}
              {Array.isArray(extra.legal_reference) && extra.legal_reference.length > 0 && (
                <p className="text-xs mt-1">
                  Legal References: {extra.legal_reference.join('; ')}
                </p>
              )}
              {extra.case_study?.title && (
                <p className="text-xs mt-1">
                  Case Study: {extra.case_study.title}{' '}
                  {extra.case_study.year ? `(${extra.case_study.year})` : ''} —{' '}
                  {extra.case_study.takeaway}
                </p>
              )}
              {extra.comparison?.versus && (
                <p className="text-xs mt-1">
                  Comparison vs. {extra.comparison.versus}: {extra.comparison.difference}
                </p>
              )}
              {extra.memory_hook && (
                <p className="text-xs font-semibold mt-1">
                  Memory Hook: {extra.memory_hook}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
