import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  FilePlus2,
  Clock,
  Layers,
  FolderTree,
  SlidersHorizontal,
  Play,
  Check
} from 'lucide-react';
import { buildExamSession, resolveTopicUrl } from './examBuilder.js';

function shuffleOptionOrder(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function ExamSetupModal({
  isOpen,
  onClose,
  subject,
  activeTopicId,
  vocabFocus,
  vocabModes,
  onStartExam
}) {
  const [selectedTopicIds, setSelectedTopicIds] = useState([activeTopicId]);
  const [selectedCategoryKeys, setSelectedCategoryKeys] = useState([]);
  const [difficultyMix, setDifficultyMix] = useState('MIX');
  const [questionCount, setQuestionCount] = useState(20);
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [isBuilding, setIsBuilding] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [topicJsonMap, setTopicJsonMap] = useState({});
  const fetchedKeysRef = useRef(new Set());

  useEffect(() => {
    if (isOpen && activeTopicId) {
      setSelectedTopicIds([activeTopicId]);
      setSelectedCategoryKeys([]);
      setErrorMsg('');
    }
  }, [isOpen, activeTopicId, subject?.id]);

  useEffect(() => {
    if (!isOpen || !subject) return;
    const topicsToLoad = (subject.topics || []).filter((t) => {
      if (!selectedTopicIds.includes(t.id)) return false;
      const cacheKey = `${subject.id}::${t.id}`;
      return !fetchedKeysRef.current.has(cacheKey);
    });

    if (topicsToLoad.length === 0) return;

    topicsToLoad.forEach(async (topic) => {
      const cacheKey = `${subject.id}::${topic.id}`;
      fetchedKeysRef.current.add(cacheKey);
      try {
        const res = await fetch(resolveTopicUrl(subject.id, topic));
        if (!res.ok) return;
        const json = await res.json();
        setTopicJsonMap((prev) => ({ ...prev, [cacheKey]: json }));
      } catch {
        // Ignore fetch errors for optional section preview
      }
    });
  }, [isOpen, subject, selectedTopicIds]);

  const allTopics = subject?.topics || [];

  const availableCategories = useMemo(() => {
    if (!subject) return [];
    const selectedTopics = allTopics.filter((t) => selectedTopicIds.includes(t.id));
    const list = [];

    selectedTopics.forEach((topic) => {
      const raw = topicJsonMap[`${subject.id}::${topic.id}`];
      const sections = Array.isArray(raw?.sections) ? raw.sections : [];
      const catMap = new Map();

      sections.forEach((sec) => {
        const match = String(sec.subtopicId || '').match(/^(C\d+)[-_]/i);
        if (match) {
          const catId = match[1].toUpperCase();
          if (!catMap.has(catId)) {
            const num = catId.replace(/^C/i, '');
            catMap.set(catId, {
              key: `${topic.id}::${catId}`,
              topicId: topic.id,
              topicTitle: topic.title,
              catId,
              shortLabel: `Group ${num} (${catId})`,
              count: 0
            });
          }
          catMap.get(catId).count += Array.isArray(sec.items) ? sec.items.length : 0;
        }
      });

      catMap.forEach((entry) => list.push(entry));
    });

    return list;
  }, [subject, allTopics, selectedTopicIds, topicJsonMap]);

  const categorizedTopicCount = useMemo(
    () => new Set(availableCategories.map((c) => c.topicId)).size,
    [availableCategories]
  );

  useEffect(() => {
    setSelectedCategoryKeys((prev) => {
      if (prev.length === 0) return prev;
      const validKeys = new Set(availableCategories.map((c) => c.key));
      const next = prev.filter((k) => validKeys.has(k));
      return next.length === availableCategories.length ? [] : next;
    });
  }, [availableCategories]);

  if (!isOpen || !subject) return null;

  const toggleTopic = (id) => {
    setSelectedTopicIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const selectAllTopics = () => {
    setSelectedTopicIds(allTopics.map((t) => t.id));
  };

  const isAllCategories = selectedCategoryKeys.length === 0;

  const toggleCategoryKey = (key) => {
    setSelectedCategoryKeys((prev) => {
      const exists = prev.includes(key);
      let next = exists ? prev.filter((k) => k !== key) : [...prev, key];
      if (next.length === availableCategories.length && availableCategories.length > 0) {
        next = [];
      }
      return next;
    });
  };

  const handleCountChange = (val) => {
    if (val === '') {
      setQuestionCount('');
      return;
    }
    const num = Math.max(1, Math.min(500, Number(val) || 1));
    setQuestionCount(num);
    setDurationMinutes(num);
  };

  const handleDurationChange = (val) => {
    if (val === '') {
      setDurationMinutes('');
      return;
    }
    const num = Math.max(1, Math.min(600, Number(val) || 1));
    setDurationMinutes(num);
  };

  const handleGenerate = async () => {
    setIsBuilding(true);
    setErrorMsg('');
    try {
      const safeCount = Math.max(1, Number(questionCount) || 20);
      const safeMins = Math.max(1, Number(durationMinutes) || 20);

      const session = await buildExamSession({
        subject,
        topicIds: selectedTopicIds,
        selectedCategoryKeys,
        difficultyMix,
        questionCount: safeCount,
        durationMinutes: safeMins,
        vocabFocus,
        vocabModes
      });

      if (!session?.questions || session.questions.length === 0) {
        setErrorMsg('No questions available in the selected scope.');
        setIsBuilding(false);
        return;
      }

      const preparedSession = {
        ...session,
        questions: session.questions.map((q) => {
          const mappedOptions = (q.options || []).map((text, origIdx) => ({
            text,
            origIdx
          }));
          return {
            ...q,
            displayedOptions: shuffleOptions ? shuffleOptionOrder(mappedOptions) : mappedOptions
          };
        })
      };

      onStartExam(preparedSession);
      onClose();
    } catch (err) {
      console.error('Failed to build exam:', err);
      setErrorMsg('Could not load topic files. Check your local data folder.');
    } finally {
      setIsBuilding(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FilePlus2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Create Timed Mock Exam
              </h2>
              <p className="text-xs font-semibold text-slate-500">{subject.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* 1. Main Topic Scope */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                <span>1. Main Topic Scope (Combine 1 or More)</span>
              </label>
              <button
                type="button"
                onClick={selectAllTopics}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Select Entire Subject
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {allTopics.map((topic) => {
                const checked = selectedTopicIds.includes(topic.id);
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => toggleTopic(topic.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors ${
                      checked
                        ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-200'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      readOnly
                      className="rounded text-indigo-600 focus:ring-0"
                    />
                    <span className="truncate">{topic.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1B. Subtopic Groups (when C1/C2 sections exist) */}
          {availableCategories.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  <FolderTree className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Subtopic Groups in Selected Topics</span>
                </label>
                <button
                  type="button"
                  onClick={() => setSelectedCategoryKeys([])}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  All Groups ({availableCategories.length})
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryKeys([])}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left text-xs font-bold transition-colors ${
                    isAllCategories
                      ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-200'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                        isAllCategories
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {isAllCategories && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <span>All Groups</span>
                  </div>
                  <span className="text-[11px] font-bold text-slate-500">
                    {availableCategories.reduce((sum, c) => sum + c.count, 0)}
                  </span>
                </button>

                {availableCategories.map((cat) => {
                  const checked = !isAllCategories && selectedCategoryKeys.includes(cat.key);
                  const displayLabel =
                    categorizedTopicCount > 1
                      ? `${cat.topicTitle} \u00B7 ${cat.shortLabel}`
                      : cat.shortLabel;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => toggleCategoryKey(cat.key)}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors ${
                        checked
                          ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-200'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                            checked
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="truncate">{displayLabel}</span>
                      </div>
                      <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 shrink-0">
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. Difficulty Level */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
              <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-500" />
              <span>2. Difficulty Level</span>
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'MIX', label: 'Balanced Mix' },
                { id: 'E', label: 'Easy' },
                { id: 'M', label: 'Medium' },
                { id: 'H', label: 'Hard' }
              ].map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficultyMix(d.id)}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border transition-colors ${
                    difficultyMix === d.id
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3 & 4. Custom Question Count & Custom Timer (Minutes) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500">
                3. Number of Questions
              </label>
              <div className="flex gap-1.5">
                {[10, 20, 50, 100].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleCountChange(preset)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border ${
                      Number(questionCount) === preset
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={500}
                placeholder="Custom count..."
                value={questionCount}
                onChange={(e) => handleCountChange(e.target.value)}
                onBlur={() => {
                  if (!questionCount || Number(questionCount) < 1) setQuestionCount(20);
                }}
                className="w-full h-9 px-3 rounded-lg text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                <span>4. Exam Time (Minutes)</span>
              </label>
              <div className="flex gap-1.5">
                {[10, 20, 30, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMinutes(mins)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border ${
                      Number(durationMinutes) === mins
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={600}
                placeholder="Custom minutes..."
                value={durationMinutes}
                onChange={(e) => handleDurationChange(e.target.value)}
                onBlur={() => {
                  if (!durationMinutes || Number(durationMinutes) < 1) setDurationMinutes(20);
                }}
                className="w-full h-9 px-3 rounded-lg text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
          </div>

          {/* Shuffle Options Toggle */}
          <button
            type="button"
            onClick={() => setShuffleOptions((v) => !v)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60"
          >
            <span>Shuffle Answer Options (A-D)</span>
            <span
              className={`w-4 h-4 rounded flex items-center justify-center border ${
                shuffleOptions
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            >
              {shuffleOptions && <Check className="w-3 h-3 stroke-[3]" />}
            </span>
          </button>

          {errorMsg && (
            <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isBuilding}
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{isBuilding ? 'Preparing Paper...' : 'Start Exam'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
