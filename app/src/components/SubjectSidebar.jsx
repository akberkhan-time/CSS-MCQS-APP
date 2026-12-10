import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Library,
  PanelLeftClose,
  PanelLeftOpen,
  X
} from 'lucide-react';

const SUBJECT_INITIALS_MAP = {
  'english-precis': 'EP',
  'english-essay': 'EE',
  'general-science': 'GS',
  'current-affairs': 'CA',
  'pakistan-affairs': 'PA',
  'islamic-studies': 'IS',
  'political-science-1': 'P1',
  'political-science-2': 'P2',
  'constitutional-law': 'CL',
  criminology: 'CR',
  sociology: 'SO',
  'gender-studies': 'GD',
  pashto: 'PS',
  'islamic-history': 'IH'
};

function getSubjectInitials(subject) {
  if (!subject) return 'CS';
  if (SUBJECT_INITIALS_MAP[subject.id]) return SUBJECT_INITIALS_MAP[subject.id];
  const label = (subject.shortTitle || subject.title || '').trim();
  const words = label.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return label.slice(0, 2).toUpperCase() || 'CS';
}

export default function SubjectSidebar({
  manifest,
  activeSubjectId,
  activeTopicId,
  lastTopicBySubject = {},
  onSelectTopic,
  mobileOpen,
  onCloseMobile,
  collapsed = false,
  onToggleCollapse
}) {
  const [expandedSubjectId, setExpandedSubjectId] = useState(activeSubjectId);

  useEffect(() => {
    setExpandedSubjectId(activeSubjectId);
  }, [activeSubjectId]);

  const compulsoryList = manifest?.compulsory || [];
  const optionalList = manifest?.optional || [];
  const totalSubjects = compulsoryList.length + optionalList.length;

  const getPreferredTopicId = (subject) => {
    const topics = subject?.topics || [];
    if (topics.length === 0) return null;
    const savedId = lastTopicBySubject?.[subject.id];
    return savedId && topics.some((t) => t.id === savedId) ? savedId : topics[0].id;
  };

  const handleSubjectClick = (subject) => {
    if (expandedSubjectId === subject.id) {
      setExpandedSubjectId(null);
    } else {
      setExpandedSubjectId(subject.id);
      if (subject.id !== activeSubjectId && subject.topics?.length > 0) {
        const targetId = getPreferredTopicId(subject); if (targetId) onSelectTopic(subject.id, targetId);
      }
    }
  };

  const handleRailSubjectClick = (subject) => {
    if (subject.id === activeSubjectId) {
      onToggleCollapse?.();
    } else if (subject.topics?.length > 0) {
      const targetId = getPreferredTopicId(subject); if (targetId) onSelectTopic(subject.id, targetId);
    }
  };

  const renderGroup = (label, subjects) => (
    <div className="mb-4">
      <div className="px-3 mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {label}
      </div>
      <div className="space-y-1">
        {subjects.map((subject) => {
          const isSubjectActive = subject.id === activeSubjectId;
          const isExpanded = expandedSubjectId === subject.id;

          return (
            <div key={subject.id}>
              <button
                type="button"
                onClick={() => handleSubjectClick(subject)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-sm font-semibold transition-colors ${
                  isSubjectActive
                    ? 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
                    : 'text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="whitespace-normal break-words leading-snug">
                  {subject.shortTitle || subject.title}
                </span>
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 shrink-0 opacity-75" />
                ) : (
                  <ChevronRight className="w-4 h-4 shrink-0 opacity-55" />
                )}
              </button>

              {isExpanded && Array.isArray(subject.topics) && (
                <div className="mt-1 mb-2 ml-3 pl-2.5 border-l-2 border-slate-200 dark:border-slate-800 space-y-1">
                  {subject.topics.map((topic) => {
                    const isTopicActive = isSubjectActive && topic.id === activeTopicId;
                    const isPastPaper = topic.id === 'past-papers';
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => {
                          onSelectTopic(subject.id, topic.id);
                          onCloseMobile?.();
                        }}
                        className={`w-full flex items-start gap-2 px-2.5 py-2 rounded-md text-left text-xs transition-colors ${
                          isTopicActive
                            ? 'bg-indigo-600 text-white font-bold shadow-xs'
                            : isPastPaper
                            ? 'text-amber-800 font-semibold hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/40'
                            : 'text-slate-700 font-medium hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-75 shrink-0 mt-1.5" />
                        <span className="whitespace-normal break-words leading-snug">
                          {topic.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderRailButtons = (subjects) =>
    subjects.map((subject) => {
      const isSubjectActive = subject.id === activeSubjectId;
      const initials = getSubjectInitials(subject);
      return (
        <button
          key={subject.id}
          type="button"
          onClick={() => handleRailSubjectClick(subject)}
          title={subject.title}
          aria-label={subject.title}
          className={`w-10 h-10 rounded-xl text-xs font-extrabold tracking-tight flex items-center justify-center transition-all shrink-0 ${
            isSubjectActive
              ? 'bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-500/30'
              : 'bg-slate-100/80 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
          }`}
        >
          {initials}
        </button>
      );
    });

  const expandedSidebarContent = (
    <aside className="flex flex-col h-full w-[272px] max-w-[85vw] lg:min-w-[272px] lg:max-w-[272px] bg-white border-r border-slate-200 dark:bg-slate-900 dark:border-slate-800 select-none overflow-x-hidden">
      <div className="flex items-center justify-between px-4 h-12 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Library className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200 truncate">
            Subjects ({totalSubjects || 14})
          </span>
        </div>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors shrink-0"
            title="Collapse to Subject Initials Rail"
            aria-label="Collapse Sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}

        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-3">
        {renderGroup(`Compulsory (${compulsoryList.length})`, compulsoryList)}
        {renderGroup(`Optional (${optionalList.length})`, optionalList)}
      </div>

      <div className="px-4 py-1.5 border-t border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0">
        <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
        <span className="truncate">FPSC CSS Syllabus Bank</span>
      </div>
    </aside>
  );

  const collapsedRailContent = (
    <aside className="flex flex-col items-center h-full w-16 min-w-[64px] max-w-[64px] bg-white border-r border-slate-200 dark:bg-slate-900 dark:border-slate-800 select-none overflow-x-hidden">
      <div className="w-full h-12 flex items-center justify-center border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="w-10 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-indigo-400 transition-colors"
          title="Expand Sidebar & Main Topics"
          aria-label="Expand Sidebar"
        >
          <PanelLeftOpen className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 w-full overflow-y-auto overflow-x-hidden py-2.5 flex flex-col items-center gap-1.5">
        <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Comp
        </span>
        {renderRailButtons(compulsoryList)}

        <div className="w-7 my-1 border-t border-slate-200 dark:border-slate-800" />

        <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Opt
        </span>
        {renderRailButtons(optionalList)}
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block shrink-0 h-full">
        {collapsed ? collapsedRailContent : expandedSidebarContent}
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{expandedSidebarContent}</div>
        </div>
      )}
    </>
  );
}
