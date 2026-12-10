import React from 'react';
import {
  Award,
  Lightbulb,
  BookMarked,
  AlertTriangle,
  Tag,
  Volume2,
  GitBranch,
  Layers,
  PenTool,
  Languages,
  Video,
  Sparkles,
  ExternalLink
} from 'lucide-react';

const INLINE_PILL_STYLES = {
  past_paper: {
    label: 'Past Paper',
    icon: Award,
    classes:
      'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/55 dark:text-indigo-200 dark:border-indigo-800/70'
  },
  urdu_meaning: {
    label: 'Urdu',
    icon: BookMarked,
    dir: 'auto',
    classes:
      'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/55 dark:text-emerald-200 dark:border-emerald-800/70'
  },
  related_urdu_idiom: {
    label: 'Urdu Equivalent',
    icon: BookMarked,
    dir: 'auto',
    classes:
      'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/55 dark:text-emerald-200 dark:border-emerald-800/70'
  },
  trick: {
    label: 'Memory Hook',
    icon: Lightbulb,
    classes:
      'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/55 dark:text-amber-200 dark:border-amber-800/70'
  },
  rule: {
    label: 'Exam Rule',
    icon: Lightbulb,
    classes:
      'bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950/55 dark:text-sky-200 dark:border-sky-800/70'
  },
  confusables: {
    label: 'Confusable Trap',
    icon: AlertTriangle,
    classes:
      'bg-rose-50 text-rose-900 border-rose-200 dark:bg-rose-950/55 dark:text-rose-200 dark:border-rose-800/70'
  },
  pronunciation: {
    label: 'Pronunciation',
    icon: Volume2,
    classes:
      'bg-violet-50 text-violet-900 border-violet-200 dark:bg-violet-950/55 dark:text-violet-200 dark:border-violet-800/70'
  },
  register: {
    label: 'Register',
    icon: Tag,
    classes:
      'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
  }
};

const RICH_CARD_STYLES = {
  simple_explanation: {
    label: 'Plain-English Breakdown',
    icon: Sparkles,
    wrapper:
      'bg-sky-50/75 border-sky-200/90 text-slate-800 dark:bg-sky-950/30 dark:border-sky-800/70 dark:text-slate-200',
    title: 'text-sky-800 dark:text-sky-300'
  },
  root_etymology: {
    label: 'Word Root & Etymology',
    icon: GitBranch,
    wrapper:
      'bg-violet-50/70 border-violet-200/90 text-slate-800 dark:bg-violet-950/30 dark:border-violet-800/70 dark:text-slate-200',
    title: 'text-violet-800 dark:text-violet-300'
  },
  css_usage_tip: {
    label: 'CSS Essay & Precis Usage Tip',
    icon: PenTool,
    wrapper:
      'bg-indigo-50/75 border-indigo-200/90 text-slate-800 dark:bg-indigo-950/35 dark:border-indigo-800/70 dark:text-slate-200',
    title: 'text-indigo-800 dark:text-indigo-300'
  },
  memory_tip: {
    label: 'Visual Memory Tip',
    icon: Lightbulb,
    wrapper:
      'bg-amber-50/80 border-amber-200/90 text-amber-950 dark:bg-amber-950/35 dark:border-amber-800/70 dark:text-amber-100',
    title: 'text-amber-800 dark:text-amber-300'
  }
};

const ARRAY_CHIP_LABELS = {
  related_english_idioms: 'Related English Idioms',
  collocations: 'Common Collocations'
};

function formatKeyLabel(key) {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function parseTimestampToSeconds(ts) {
  if (!ts || typeof ts !== 'string') return 0;
  const parts = ts
    .trim()
    .split(':')
    .map((n) => parseInt(n, 10))
    .filter((n) => !Number.isNaN(n));
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 1) return parts[0];
  return 0;
}

function buildVideoUrl(videoId, timestamp) {
  if (!videoId || typeof videoId !== 'string') return null;
  const clean = videoId.trim();
  if (!clean) return null;
  const secs = parseTimestampToSeconds(timestamp);
  if (/^https?:\/\//i.test(clean)) {
    return secs > 0 ? `${clean}${clean.includes('?') ? '&' : '?'}t=${secs}` : clean;
  }
  return `https://www.youtube.com/watch?v=${encodeURIComponent(clean)}${
    secs > 0 ? `&t=${secs}s` : ''
  }`;
}

function hasUsableValue(val) {
  if (val === null || val === undefined) return false;
  if (typeof val === 'string') return val.trim().length > 0;
  if (typeof val === 'number' || typeof val === 'boolean') return true;
  if (Array.isArray(val)) return val.some(hasUsableValue);
  if (typeof val === 'object') return Object.values(val).some(hasUsableValue);
  return false;
}

export default function TagMetadataRenderer({ tags, excludeKeys = [] }) {
  if (!tags || typeof tags !== 'object') return null;

  const excluded = new Set(excludeKeys);
  const validEntries = Object.entries(tags).filter(
    ([key, val]) => !excluded.has(key) && hasUsableValue(val)
  );

  if (validEntries.length === 0) return null;

  const inlinePills = [];
  const arrayBlocks = [];
  const richCards = [];
  let pashtoData = null;
  let sourceVideo = null;
  let videoTimestamp = null;

  validEntries.forEach(([key, value]) => {
    if (key === 'source_video') {
      sourceVideo = String(value).trim();
      return;
    }
    if (key === 'timestamp') {
      videoTimestamp = String(value).trim();
      return;
    }
    if (key === 'pashto_related') {
      pashtoData = value;
      return;
    }
    if (Array.isArray(value)) {
      const items = value
        .map((v) => (v !== null && v !== undefined ? String(v).trim() : ''))
        .filter(Boolean);
      if (items.length > 0) {
        arrayBlocks.push({ key, label: ARRAY_CHIP_LABELS[key] || formatKeyLabel(key), items });
      }
      return;
    }
    if (typeof value === 'object') {
      richCards.push({
        key,
        label: formatKeyLabel(key),
        objectEntries: Object.entries(value).filter(([, v]) => hasUsableValue(v))
      });
      return;
    }

    const strVal = String(value).trim();
    if (!strVal) return;

    if (RICH_CARD_STYLES[key] || strVal.length > 115) {
      richCards.push({ key, text: strVal });
    } else {
      inlinePills.push({ key, text: strVal });
    }
  });

  const videoUrl = buildVideoUrl(sourceVideo, videoTimestamp);

  return (
    <div className="space-y-2.5 pt-1">
      {/* 1. Compact & Medium Exam Rule / Hook / Confusable / Urdu / Phonetic Pills */}
      {inlinePills.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {inlinePills.map(({ key, text }) => {
            const preset = INLINE_PILL_STYLES[key];
            const Icon = preset?.icon || Tag;
            const label = preset?.label || formatKeyLabel(key);
            const badgeClass =
              preset?.classes ||
              'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';

            return (
              <div
                key={key}
                dir={preset?.dir || 'auto'}
                className={`inline-flex items-start gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs leading-relaxed ${badgeClass}`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-85" />
                <div>
                  <span className="font-extrabold mr-1">{label}:</span>
                  <span className="font-medium">{text}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. Array Chip Lists (Related English Idioms, Common Collocations, etc.) */}
      {arrayBlocks.map(({ key, label, items }) => (
        <div
          key={key}
          className="p-2.5 rounded-xl bg-slate-50/90 border border-slate-200/90 dark:bg-slate-800/50 dark:border-slate-700/80 space-y-1.5"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>{label}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {items.map((chip, idx) => (
              <span
                key={idx}
                className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-white text-slate-800 border border-slate-200 shadow-2xs dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700"
              >
                {chip}
              </span>
            ))}
          </div>
        </div>
      ))}

      {/* 3. Rich Multi-Sentence Guidance Cards (Simple Explanation, Etymology, CSS Usage Tip, Memory Tip) */}
      {richCards.map((card) => {
        const preset = RICH_CARD_STYLES[card.key];
        const Icon = preset?.icon || Sparkles;
        const label = preset?.label || card.label || formatKeyLabel(card.key);
        const wrapperClass =
          preset?.wrapper ||
          'bg-slate-50/90 border-slate-200 text-slate-800 dark:bg-slate-800/50 dark:border-slate-700 dark:text-slate-200';
        const titleClass = preset?.title || 'text-slate-700 dark:text-slate-300';

        return (
          <div
            key={card.key}
            className={`p-3 rounded-xl border space-y-1 ${wrapperClass}`}
          >
            <div
              className={`flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider ${titleClass}`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </div>
            {card.text && (
              <p className="text-xs sm:text-[13px] font-medium leading-relaxed">
                {card.text}
              </p>
            )}
            {card.objectEntries && (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-xs">
                {card.objectEntries.map(([subK, subV]) => (
                  <div key={subK}>
                    <dt className="font-extrabold text-slate-600 dark:text-slate-400 inline mr-1">
                      {formatKeyLabel(subK)}:
                    </dt>
                    <dd dir="auto" className="inline font-medium">
                      {Array.isArray(subV) ? subV.join(', ') : String(subV)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        );
      })}

      {/* 4. Dedicated Pashto Parallel / Proverb Card */}
      {pashtoData && (
        <div className="p-3.5 rounded-xl bg-teal-50/75 border border-teal-200/90 dark:bg-teal-950/30 dark:border-teal-800/70 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-800 dark:text-teal-300">
              <Languages className="w-3.5 h-3.5 shrink-0" />
              <span>Pashto Equivalent & Proverb</span>
            </div>
            {typeof pashtoData === 'object' && pashtoData.roman && (
              <span className="text-[11px] font-semibold italic text-teal-700 dark:text-teal-300">
                {pashtoData.roman}
              </span>
            )}
          </div>

          {typeof pashtoData === 'string' ? (
            <p
              dir="auto"
              className="text-sm font-bold text-teal-950 dark:text-teal-100 leading-relaxed"
            >
              {pashtoData}
            </p>
          ) : (
            <div className="space-y-1.5">
              {pashtoData.pashto && (
                <p
                  dir="rtl"
                  lang="ps"
                  className="text-base sm:text-lg font-bold text-teal-950 dark:text-teal-100 leading-relaxed"
                >
                  {pashtoData.pashto}
                </p>
              )}

              {(pashtoData.roman || pashtoData.pronunciation) && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-teal-900 dark:text-teal-200">
                  {pashtoData.roman && (
                    <span className="font-bold">{pashtoData.roman}</span>
                  )}
                  {pashtoData.pronunciation && (
                    <span className="px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900/80 border border-teal-200/80 dark:border-teal-800 text-[11px] font-mono text-slate-700 dark:text-slate-300">
                      /{pashtoData.pronunciation}/
                    </span>
                  )}
                </div>
              )}

              {pashtoData.urdu_meaning && (
                <p
                  dir="rtl"
                  lang="ur"
                  className="text-xs sm:text-sm font-semibold text-emerald-950 dark:text-emerald-200 bg-white/70 dark:bg-slate-900/60 px-2.5 py-1.5 rounded-lg border border-teal-200/60 dark:border-teal-800/60"
                >
                  {pashtoData.urdu_meaning}
                </p>
              )}

              {pashtoData.english_meaning && (
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {pashtoData.english_meaning}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. Source Lecture Video & Timestamp Reference */}
      {(sourceVideo || videoTimestamp) && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {videoUrl ? (
            <a
              href={videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 dark:bg-slate-800 dark:hover:bg-indigo-950/60 dark:text-slate-300 dark:hover:text-indigo-300 dark:border-slate-700 transition-colors"
            >
              <Video className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>
                Lecture Ref: {sourceVideo}
                {videoTimestamp ? ` @ ${videoTimestamp}` : ''}
              </span>
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
              <Video className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Timestamp: {videoTimestamp}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}