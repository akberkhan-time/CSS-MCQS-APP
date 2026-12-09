import React from 'react';
import {
  AlertTriangle,
  BarChart2,
  BookMarked,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  Gavel,
  GitCompareArrows,
  History,
  Lightbulb,
  ListChecks,
  PenTool,
  Quote,
  Repeat,
  Scale,
  Sparkles
} from 'lucide-react';

function asNonEmptyString(val) {
  if (typeof val === 'string' && val.trim().length > 0) return val.trim();
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  return null;
}

function asStringArray(val) {
  if (Array.isArray(val)) {
    return val
      .map((item) => asNonEmptyString(item))
      .filter(Boolean);
  }
  const single = asNonEmptyString(val);
  return single ? [single] : [];
}

function asObject(val) {
  return val && typeof val === 'object' && !Array.isArray(val) ? val : null;
}

function isFieldVisible(visibleFields, key) {
  if (!visibleFields || typeof visibleFields !== 'object') return true;
  return visibleFields[key] !== false;
}

export function hasEnrichmentData(question, visibleFields = null) {
  if (!question) return false;
  const extra = asObject(question.extra) || {};
  const tags = asObject(question.tags) || {};

  if (
    isFieldVisible(visibleFields, 'metaBadges') &&
    (asNonEmptyString(tags.past_paper) ||
      asNonEmptyString(extra.paper) ||
      asNonEmptyString(extra.syllabus_link) ||
      asStringArray(extra.repeated_years).length > 0 ||
      extra.is_time_sensitive === true ||
      asNonEmptyString(extra.as_of_year))
  ) {
    return true;
  }
  if (isFieldVisible(visibleFields, 'fact_check_alert') && asNonEmptyString(extra.fact_check_alert))
    return true;
  if (
    isFieldVisible(visibleFields, 'legal_reference') &&
    asStringArray(extra.legal_reference).length > 0
  )
    return true;
  if (
    isFieldVisible(visibleFields, 'academic_definition') &&
    (asObject(extra.academic_definition) || asNonEmptyString(extra.academic_definition))
  )
    return true;
  if (
    isFieldVisible(visibleFields, 'case_study') &&
    (asObject(extra.case_study) || asNonEmptyString(extra.case_study))
  )
    return true;
  if (
    isFieldVisible(visibleFields, 'comparison') &&
    (asObject(extra.comparison) || asNonEmptyString(extra.comparison))
  )
    return true;
  if (isFieldVisible(visibleFields, 'statistics') && asStringArray(extra.statistics).length > 0)
    return true;
  if (
    isFieldVisible(visibleFields, 'historical_context') &&
    asNonEmptyString(extra.historical_context)
  )
    return true;
  if (isFieldVisible(visibleFields, 'example') && asNonEmptyString(extra.example)) return true;
  if (
    isFieldVisible(visibleFields, 'scholarly_reference') &&
    asStringArray(extra.scholarly_reference).length > 0
  )
    return true;
  if (isFieldVisible(visibleFields, 'key_facts') && asStringArray(extra.key_facts).length > 0)
    return true;
  if (isFieldVisible(visibleFields, 'memory_hook') && asNonEmptyString(extra.memory_hook))
    return true;
  if (isFieldVisible(visibleFields, 'essay_angle') && asNonEmptyString(extra.essay_angle))
    return true;

  return false;
}

export default function EnrichmentBlocks({ question, visibleFields = null }) {
  if (!question) return null;

  const extra = asObject(question.extra) || {};
  const tags = asObject(question.tags) || {};

  // Metadata strip fields
  const pastPaper = asNonEmptyString(tags.past_paper);
  const paper = asNonEmptyString(extra.paper);
  const syllabusLink = asNonEmptyString(extra.syllabus_link);
  const repeatedYears = asStringArray(extra.repeated_years);
  const isTimeSensitive = Boolean(extra.is_time_sensitive);
  const asOfYear = asNonEmptyString(extra.as_of_year);

  const showMetaBadges =
    isFieldVisible(visibleFields, 'metaBadges') &&
    Boolean(
      pastPaper ||
        paper ||
        syllabusLink ||
        repeatedYears.length > 0 ||
        isTimeSensitive ||
        asOfYear
    );

  // Specialized blocks
  const factCheckAlert = isFieldVisible(visibleFields, 'fact_check_alert')
    ? asNonEmptyString(extra.fact_check_alert)
    : null;

  const legalRefs = isFieldVisible(visibleFields, 'legal_reference')
    ? asStringArray(extra.legal_reference)
    : [];

  const rawDefObj = asObject(extra.academic_definition);
  const defTerm = rawDefObj ? asNonEmptyString(rawDefObj.term) : null;
  const defText = rawDefObj
    ? asNonEmptyString(rawDefObj.definition)
    : asNonEmptyString(extra.academic_definition);
  const defSource = rawDefObj ? asNonEmptyString(rawDefObj.source) : null;
  const hasAcademicDef =
    isFieldVisible(visibleFields, 'academic_definition') && Boolean(defText || defTerm);

  const rawCaseObj = asObject(extra.case_study);
  const caseTitle = rawCaseObj ? asNonEmptyString(rawCaseObj.title) : null;
  const caseYear = rawCaseObj ? asNonEmptyString(rawCaseObj.year) : null;
  const caseTakeaway = rawCaseObj
    ? asNonEmptyString(rawCaseObj.takeaway)
    : asNonEmptyString(extra.case_study);
  const hasCaseStudy =
    isFieldVisible(visibleFields, 'case_study') && Boolean(caseTitle || caseTakeaway);

  const rawCompObj = asObject(extra.comparison);
  const compVersus = rawCompObj ? asNonEmptyString(rawCompObj.versus) : null;
  const compDiff = rawCompObj
    ? asNonEmptyString(rawCompObj.difference)
    : asNonEmptyString(extra.comparison);
  const hasComparison =
    isFieldVisible(visibleFields, 'comparison') && Boolean(compVersus || compDiff);

  const statistics = isFieldVisible(visibleFields, 'statistics')
    ? asStringArray(extra.statistics)
    : [];

  const historicalContext = isFieldVisible(visibleFields, 'historical_context')
    ? asNonEmptyString(extra.historical_context)
    : null;

  const exampleText = isFieldVisible(visibleFields, 'example')
    ? asNonEmptyString(extra.example)
    : null;

  const scholarlyRefs = isFieldVisible(visibleFields, 'scholarly_reference')
    ? asStringArray(extra.scholarly_reference)
    : [];

  const keyFacts = isFieldVisible(visibleFields, 'key_facts')
    ? asStringArray(extra.key_facts)
    : [];

  const memoryHook = isFieldVisible(visibleFields, 'memory_hook')
    ? asNonEmptyString(extra.memory_hook)
    : null;

  const essayAngle = isFieldVisible(visibleFields, 'essay_angle')
    ? asNonEmptyString(extra.essay_angle)
    : null;

  const hasAnyBlock =
    showMetaBadges ||
    factCheckAlert ||
    legalRefs.length > 0 ||
    hasAcademicDef ||
    hasCaseStudy ||
    hasComparison ||
    statistics.length > 0 ||
    historicalContext ||
    exampleText ||
    scholarlyRefs.length > 0 ||
    keyFacts.length > 0 ||
    memoryHook ||
    essayAngle;

  if (!hasAnyBlock) return null;

  return (
    <div className="space-y-3 pt-1">
      {/* 1. Provenance, Syllabus & Temporal Metadata Chips */}
      {showMetaBadges && (
        <div className="flex flex-wrap items-center gap-1.5">
          {pastPaper && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-extrabold bg-indigo-50 text-indigo-800 border border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800/70">
              <FileText className="w-3 h-3 shrink-0" />
              <span>{pastPaper}</span>
            </span>
          )}

          {paper && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
              <span>{paper}</span>
            </span>
          )}

          {syllabusLink && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-slate-50 text-slate-700 border border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700">
              <BookOpen className="w-3 h-3 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Syllabus: {syllabusLink}</span>
            </span>
          )}

          {repeatedYears.length > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/70">
              <Repeat className="w-3 h-3 shrink-0" />
              <span>Repeated: {repeatedYears.join(', ')}</span>
            </span>
          )}

          {(isTimeSensitive || asOfYear) && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                isTimeSensitive
                  ? 'bg-rose-50 text-rose-800 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800/70'
                  : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
              }`}
            >
              {isTimeSensitive ? (
                <Clock className="w-3 h-3 shrink-0" />
              ) : (
                <Calendar className="w-3 h-3 shrink-0" />
              )}
              <span>
                {isTimeSensitive ? 'Time-Sensitive' : ''}
                {isTimeSensitive && asOfYear ? ' · ' : ''}
                {asOfYear ? `As of ${asOfYear}` : ''}
              </span>
            </span>
          )}
        </div>
      )}

      {/* 2. Fact-Check / Official Key Audit Alert */}
      {factCheckAlert && (
        <div className="p-3 rounded-xl bg-amber-50/90 border border-amber-300/80 dark:bg-amber-950/40 dark:border-amber-700/70 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed text-amber-950 dark:text-amber-100">
            <span className="font-extrabold uppercase tracking-wider text-[10px] block text-amber-800 dark:text-amber-300 mb-0.5">
              Key Audit Note
            </span>
            <span>{factCheckAlert}</span>
          </div>
        </div>
      )}

      {/* 3. Legal & Constitutional Reference Pills */}
      {legalRefs.length > 0 && (
        <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200 dark:bg-slate-800/50 dark:border-slate-700/80 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            <Scale className="w-3.5 h-3.5 shrink-0" />
            <span>Legal & Statutory References</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {legalRefs.map((ref, idx) => (
              <span
                key={idx}
                className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-white text-slate-800 border border-slate-200 shadow-2xs dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700"
              >
                {ref}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 4. Academic Definition Quote Block */}
      {hasAcademicDef && (
        <div className="pl-3.5 pr-3 py-2.5 rounded-r-xl border-l-4 border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            <Quote className="w-3.5 h-3.5 shrink-0" />
            <span>{defTerm || 'Academic Definition'}</span>
          </div>
          {defText && (
            <p className="text-xs sm:text-[13px] font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
              “{defText}”
            </p>
          )}
          {defSource && (
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              — {defSource}
            </div>
          )}
        </div>
      )}

      {/* 5. Case Study / Landmark Precedent Box */}
      {hasCaseStudy && (
        <div className="p-3 rounded-xl bg-white border border-slate-200 dark:bg-slate-900/90 dark:border-slate-700/80 shadow-2xs space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
              <Gavel className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>{caseTitle || 'Case Study'}</span>
            </div>
            {caseYear && (
              <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {caseYear}
              </span>
            )}
          </div>
          {caseTakeaway && (
            <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
              {caseTakeaway}
            </p>
          )}
        </div>
      )}

      {/* 6. Key Distinction / Comparison Mini-Box */}
      {hasComparison && (
        <div className="p-3 rounded-xl bg-slate-50/90 border border-slate-200 dark:bg-slate-800/50 dark:border-slate-700/80 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
            <GitCompareArrows className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Key Distinction</span>
            {compVersus && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                vs. {compVersus}
              </span>
            )}
          </div>
          {compDiff && (
            <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
              {compDiff}
            </p>
          )}
        </div>
      )}

      {/* 7. Verified Statistics & Quantitative Data */}
      {statistics.length > 0 && (
        <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/80 dark:bg-emerald-950/25 dark:border-emerald-800/60 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
            <BarChart2 className="w-3.5 h-3.5 shrink-0" />
            <span>Verified Data & Figures</span>
          </div>
          <ul className="space-y-1">
            {statistics.map((stat, idx) => (
              <li
                key={idx}
                className="text-xs sm:text-[13px] font-semibold text-slate-800 dark:text-slate-200 flex items-start gap-2 leading-relaxed"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0 mt-2" />
                <span>{stat}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 8. Historical Context */}
      {historicalContext && (
        <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200 dark:bg-slate-800/50 dark:border-slate-700/80 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <History className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Historical Context</span>
          </div>
          <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
            {historicalContext}
          </p>
        </div>
      )}

      {/* 9. Concrete Example Callout */}
      {exampleText && (
        <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200/80 dark:bg-sky-950/25 dark:border-sky-800/60 flex items-start gap-2.5">
          <Lightbulb className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-[13px] text-slate-800 dark:text-slate-200 leading-relaxed">
            <span className="font-extrabold text-sky-900 dark:text-sky-300 mr-1.5">
              For Example:
            </span>
            <span>{exampleText}</span>
          </div>
        </div>
      )}

      {/* 10. Scholarly References */}
      {scholarlyRefs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
            <BookMarked className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Sources:</span>
          </span>
          {scholarlyRefs.map((src, idx) => (
            <span
              key={idx}
              className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
            >
              {src}
            </span>
          ))}
        </div>
      )}

      {/* 11. High-Yield Key Facts */}
      {keyFacts.length > 0 && (
        <div className="p-3 rounded-xl bg-white border border-slate-200 dark:bg-slate-900/70 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <ListChecks className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>High-Yield Key Facts</span>
          </div>
          <ul className="space-y-1">
            {keyFacts.map((fact, idx) => (
              <li
                key={idx}
                className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 flex items-start gap-2 leading-relaxed"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mt-2" />
                <span>{fact}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 12. Memory Hook / Mnemonic */}
      {memoryHook && (
        <div className="px-3 py-2 rounded-xl bg-indigo-50/80 border border-indigo-200/80 dark:bg-indigo-950/40 dark:border-indigo-800/70 flex items-start gap-2">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <div className="text-xs font-bold text-indigo-950 dark:text-indigo-200 leading-relaxed">
            <span className="uppercase tracking-wider text-[10px] font-extrabold text-indigo-700 dark:text-indigo-400 mr-1.5">
              Memory Hook:
            </span>
            <span>{memoryHook}</span>
          </div>
        </div>
      )}

      {/* 13. CSS Subjective Essay Angle */}
      {essayAngle && (
        <div className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200/90 dark:bg-slate-800/40 dark:border-slate-700/80 flex items-start gap-2">
          <PenTool className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <span className="font-extrabold text-slate-900 dark:text-white mr-1.5">
              CSS Essay Angle:
            </span>
            <span>{essayAngle}</span>
          </div>
        </div>
      )}
    </div>
  );
}
