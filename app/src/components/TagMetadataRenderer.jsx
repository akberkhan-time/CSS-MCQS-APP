import React from 'react';
import { Award, Lightbulb, BookMarked, AlertTriangle, Tag } from 'lucide-react';

const KNOWN_TAG_STYLES = {
  past_paper: {
    label: 'Past Paper',
    icon: Award,
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60'
  },
  urdu_meaning: {
    label: 'Urdu',
    icon: BookMarked,
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
  },
  trick: {
    label: 'Hook',
    icon: Lightbulb,
    classes: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'
  },
  rule: {
    label: 'Rule',
    icon: Lightbulb,
    classes: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60'
  },
  confusables: {
    label: 'Confusable',
    icon: AlertTriangle,
    classes: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60'
  }
};

export default function TagMetadataRenderer({ tags, excludeKeys = [] }) {
  if (!tags || typeof tags !== 'object') return null;
  const entries = Object.entries(tags).filter(
    ([key, val]) =>
      !excludeKeys.includes(key) &&
      val !== null &&
      val !== undefined &&
      String(val).trim() !== ''
  );
  if (entries.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 pt-1.5">
      {entries.map(([key, value]) => {
        const preset = KNOWN_TAG_STYLES[key];
        const Icon = preset?.icon || Tag;
        const label =
          preset?.label ||
          key
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase());
        const badgeClass =
          preset?.classes ||
          'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

        const displayVal = Array.isArray(value) ? value.join(', ') : String(value);

        return (
          <div
            key={key}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs ${badgeClass}`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" />
            <span className="font-semibold">{label}:</span>
            <span>{displayVal}</span>
          </div>
        );
      })}
    </div>
  );
}
