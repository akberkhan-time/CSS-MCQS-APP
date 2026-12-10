import React, { useState, useEffect, useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { normalizeTopicData } from './engines/index.js';
import {
  useSubjectStorage,
  readStoredNavigationPrefs,
  STUDY_NOTE_FIELD_OPTIONS,
  DEFAULT_STUDY_NOTE_FIELDS
} from './hooks/useSubjectStorage.js';
import { useQuizEngine } from './hooks/useQuizEngine.js';
import { useFullscreen } from './hooks/useFullscreen.js';
import SubjectSidebar from './components/SubjectSidebar.jsx';
import ControlSidebar from './components/ControlSidebar.jsx';
import TopHeader from './components/TopHeader.jsx';
import WorkspaceBar from './components/WorkspaceBar.jsx';
import PracticeStage from './components/PracticeStage.jsx';
import StudyNotesView from './components/StudyNotesView.jsx';
import ReviewWorkspaceModal from './components/ReviewWorkspaceModal.jsx';
import RapidDrillModal from './components/RapidDrillModal.jsx';
import PrintStudyGuide from './components/PrintStudyGuide.jsx';
import ExamSetupModal from './exam/ExamSetupModal.jsx';
import ExamRunnerView from './exam/ExamRunnerView.jsx';
import ExamResultView from './exam/ExamResultView.jsx';

export default function App() {
  const initialNav = useMemo(() => readStoredNavigationPrefs(), []);
  const [manifest, setManifest] = useState(null);
  const [activeSubjectId, setActiveSubjectId] = useState(initialNav.lastSubjectId);
  const [activeTopicId, setActiveTopicId] = useState(initialNav.lastTopicId);
  const [rawTopicJson, setRawTopicJson] = useState(null);
  const [loadingTopic, setLoadingTopic] = useState(true);

  const [workspaceMode, setWorkspaceMode] = useState('practice');
  const [selectedSubtopics, setSelectedSubtopics] = useState([]);
  const [selectedDifficulties, setSelectedDifficulties] = useState([]);
  const [mobileLeftSidebarOpen, setMobileLeftSidebarOpen] = useState(false);
  const [mobileRightSidebarOpen, setMobileRightSidebarOpen] = useState(false);

  const [reviewModal, setReviewModal] = useState({ open: false, tab: 'review' });
  const [rapidDrillOpen, setRapidDrillOpen] = useState(false);
  const [examSetupOpen, setExamSetupOpen] = useState(false);
  const [activeExamSession, setActiveExamSession] = useState(null);
  const [examResult, setExamResult] = useState(null);
  const { isFullscreen, isImmersiveFallback, toggleFullscreen } = useFullscreen();

  const {
    prefs,
    updatePref,
    persistActiveLocation,
    subjectState,
    recordAnswer,
    toggleStar,
    saveNote,
    globalStudySeconds,
    incrementTimer,
    resetGlobalTimer,
    resetProgressByScope,
    downloadBackup
  } = useSubjectStorage(activeSubjectId);

  useEffect(() => {
    fetch('/data/subjects.json')
      .then((res) => res.json())
      .then((data) => setManifest(data))
      .catch((err) => console.error('Failed to load subjects.json:', err));
  }, []);

  const allSubjects = useMemo(() => {
    if (!manifest) return [];
    return [...(manifest.compulsory || []), ...(manifest.optional || [])];
  }, [manifest]);

  useEffect(() => {
    if (allSubjects.length === 0) return;
    const foundSubj =
      allSubjects.find((s) => s.id === activeSubjectId) || allSubjects[0];
    if (foundSubj.id !== activeSubjectId) {
      setActiveSubjectId(foundSubj.id);
    }
    const topics = foundSubj.topics || [];
    if (topics.length > 0 && !topics.some((t) => t.id === activeTopicId)) {
      const savedForSubj = prefs.lastTopicBySubject?.[foundSubj.id];
      const nextTopic =
        topics.find((t) => t.id === savedForSubj)?.id || topics[0].id;
      setActiveTopicId(nextTopic);
    }
  }, [allSubjects, activeSubjectId, activeTopicId, prefs.lastTopicBySubject]);

  const activeSubject = useMemo(
    () => allSubjects.find((s) => s.id === activeSubjectId) || allSubjects[0] || null,
    [allSubjects, activeSubjectId]
  );

  const activeTopic = useMemo(() => {
    if (!activeSubject) return null;
    return (
      activeSubject.topics?.find((t) => t.id === activeTopicId) ||
      activeSubject.topics?.[0] ||
      null
    );
  }, [activeSubject, activeTopicId]);

  useEffect(() => {
    setSelectedSubtopics([]);
    setSelectedDifficulties([]);
  }, [activeSubject?.id, activeTopic?.id]);

  useEffect(() => {
    if (!activeSubject || !activeTopic) return;
    let cancelled = false;
    setLoadingTopic(true);

    const url =
      activeTopic.dataPath ||
      activeTopic.dataFile ||
      `/data/${activeSubject.id}/${activeTopic.id}.json`;

    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} loading ${url}`);
        return res.json();
      })
      .then((json) => {
        if (!cancelled) {
          setRawTopicJson(json);
          setLoadingTopic(false);
        }
      })
      .catch((err) => {
        console.error('Failed to load topic JSON:', err);
        if (!cancelled) {
          setRawTopicJson(null);
          setLoadingTopic(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeSubject, activeTopic]);

  useEffect(() => {
    if (activeExamSession) return undefined;
    const interval = setInterval(() => {
      if (!document.hidden) {
        incrementTimer();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [activeExamSession, incrementTimer]);

  const singleEngineDifficulty =
    selectedDifficulties.length === 1 ? selectedDifficulties[0] : 'ALL';

  const allQuestions = useMemo(() => {
    if (!rawTopicJson || !activeSubject || !activeTopic) return [];
    return normalizeTopicData(activeTopic.engineType, rawTopicJson, {
      subjectId: activeSubject.id,
      topicId: activeTopic.id,
      vocabFocus: prefs.vocabFocus,
      vocabModes: prefs.vocabModes,
      selectedDifficulty: singleEngineDifficulty,
      sessionSeed: subjectState.sessionSeed || 0
    });
  }, [
    rawTopicJson,
    activeSubject,
    activeTopic,
    prefs.vocabFocus,
    prefs.vocabModes,
    singleEngineDifficulty,
    subjectState.sessionSeed
  ]);

  const subtopics = useMemo(() => {
    const map = new Map();
    allQuestions.forEach((q) => {
      if (!map.has(q.subtopicId)) {
        map.set(q.subtopicId, { id: q.subtopicId, title: q.subtopicTitle, count: 0 });
      }
      map.get(q.subtopicId).count += 1;
    });
    return Array.from(map.values());
  }, [allQuestions]);

  const difficultyCounts = useMemo(() => {
    const counts = { E: 0, M: 0, H: 0 };
    allQuestions.forEach((q) => {
      if (
        Array.isArray(selectedSubtopics) &&
        selectedSubtopics.length > 0 &&
        !selectedSubtopics.includes(q.subtopicId)
      ) {
        return;
      }
      if (q.difficulty in counts) {
        counts[q.difficulty] += 1;
      }
    });
    return counts;
  }, [allQuestions, selectedSubtopics]);

  const filteredQuestions = useMemo(() => {
    return allQuestions.filter((q) => {
      if (
        Array.isArray(selectedSubtopics) &&
        selectedSubtopics.length > 0 &&
        !selectedSubtopics.includes(q.subtopicId)
      ) {
        return false;
      }
      if (
        Array.isArray(selectedDifficulties) &&
        selectedDifficulties.length > 0 &&
        !selectedDifficulties.includes(q.difficulty)
      ) {
        return false;
      }
      return true;
    });
  }, [allQuestions, selectedSubtopics, selectedDifficulties]);

  const quiz = useQuizEngine({
    questions: filteredQuestions,
    subjectState,
    prefs,
    recordAnswer
  });

  const solvedInTopic = useMemo(
    () =>
      allQuestions.filter((q) => {
        const key = q.answerKey || q.id;
        return (
          typeof subjectState.answers?.[key] === 'number' ||
          typeof subjectState.answers?.[q.id] === 'number'
        );
      }).length,
    [allQuestions, subjectState.answers]
  );

  const solvedInFiltered = useMemo(
    () =>
      filteredQuestions.filter((q) => {
        const key = q.answerKey || q.id;
        return (
          typeof subjectState.answers?.[key] === 'number' ||
          typeof subjectState.answers?.[q.id] === 'number'
        );
      }).length,
    [filteredQuestions, subjectState.answers]
  );

  const activeFilterCount = useMemo(() => {
    const mergedFields = { ...DEFAULT_STUDY_NOTE_FIELDS, ...(prefs.studyNotesFields || {}) };
    const disabledFields = STUDY_NOTE_FIELD_OPTIONS.some((f) => mergedFields[f.id] === false);
    return (
      (selectedSubtopics.length > 0 ? 1 : 0) +
      (selectedDifficulties.length > 0 ? 1 : 0) +
      (disabledFields ? 1 : 0)
    );
  }, [selectedSubtopics, selectedDifficulties, prefs.studyNotesFields]);

  const activeSubtopicCrumb = useMemo(() => {
    if (!Array.isArray(selectedSubtopics) || selectedSubtopics.length === 0) return null;
    if (selectedSubtopics.length === 1) {
      const found = subtopics.find((s) => s.id === selectedSubtopics[0]);
      return found ? found.title : '1 Subtopic';
    }
    return `${selectedSubtopics.length} Subtopics`;
  }, [selectedSubtopics, subtopics]);

  useEffect(() => {
    if (!activeSubject?.id || !activeTopic?.id) return;
    if (
      prefs.lastSubjectId !== activeSubject.id ||
      prefs.lastTopicId !== activeTopic.id ||
      prefs.lastTopicBySubject?.[activeSubject.id] !== activeTopic.id
    ) {
      persistActiveLocation(activeSubject.id, activeTopic.id);
    }
  }, [
    activeSubject?.id,
    activeTopic?.id,
    prefs.lastSubjectId,
    prefs.lastTopicId,
    prefs.lastTopicBySubject,
    persistActiveLocation
  ]);

  const handleSelectTopic = (subjectId, topicId) => {
    setActiveSubjectId(subjectId);
    setActiveTopicId(topicId);
    persistActiveLocation(subjectId, topicId);
  };

  if (activeExamSession) {
    return (
      <ExamRunnerView
        session={activeExamSession}
        onFinishExam={(res) => {
          setActiveExamSession(null);
          setExamResult(res);
        }}
        onCancelExam={() => setActiveExamSession(null)}
      />
    );
  }

  if (examResult) {
    return (
      <ExamResultView
        result={examResult}
        onExitToWorkspace={() => setExamResult(null)}
      />
    );
  }

  const currentQ = quiz.currentQuestion;
  const isCurrentStarred = currentQ ? Boolean(subjectState.starred?.[currentQ.id]) : false;

  return (
    <div className="h-[100dvh] h-screen flex overflow-hidden bg-slate-100/70 dark:bg-slate-950">
      {/* Left Sidebar: Curriculum & Subjects */}
      <SubjectSidebar
        manifest={manifest}
        lastTopicBySubject={prefs.lastTopicBySubject}
        activeSubjectId={activeSubject?.id}
        activeTopicId={activeTopic?.id}
        onSelectTopic={handleSelectTopic}
        mobileOpen={mobileLeftSidebarOpen}
        onCloseMobile={() => setMobileLeftSidebarOpen(false)}
        collapsed={Boolean(prefs.sidebarCollapsed)}
        onToggleCollapse={() => updatePref('sidebarCollapsed', !prefs.sidebarCollapsed)}
      />

      {/* Center Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Slim 48px Top Header: Left Toggle + Logo | Center Study Timer | Right Toggle */}
        <TopHeader
          studySeconds={globalStudySeconds}
          onResetTimer={resetGlobalTimer}
          onOpenMobileLeftSidebar={() => setMobileLeftSidebarOpen(true)}
          onOpenMobileRightSidebar={() => setMobileRightSidebarOpen(true)}
          activeFilterCount={activeFilterCount}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
        />

        {/* Desktop-Only Second Row Action Bar */}
        <WorkspaceBar
          workspaceMode={workspaceMode}
          onChangeMode={setWorkspaceMode}
          onOpenRapidDrill={() => setRapidDrillOpen(true)}
          currentIndex={quiz.currentIndex}
          totalFiltered={filteredQuestions.length}
          onPrev={quiz.goPrev}
          onNext={quiz.goNext}
          onJumpTo={quiz.goToIndex}
        />

        {/* Independent Scrollable Question & Study Canvas */}
        <main className="study-scale-area flex-1 min-w-0 overflow-y-auto overflow-x-hidden overscroll-contain">
          {loadingTopic ? (
            <div className="max-w-3xl mx-auto my-12 p-8 text-center text-sm font-semibold text-slate-500">
              Loading topic bank...
            </div>
          ) : workspaceMode === 'practice' ? (
            <PracticeStage
              question={currentQ}
              questionNumber={quiz.currentIndex + 1}
              totalQuestions={filteredQuestions.length}
              displayedOptions={quiz.displayedOptions}
              savedOrigIdx={quiz.savedOrigIdx}
              isAnswered={quiz.isAnswered}
              shouldRevealExplanation={quiz.shouldRevealExplanation}
              instantCheck={prefs.instantCheck}
              showCheckButton={Boolean(prefs.showCheckButton)}
              visibleFields={prefs.studyNotesFields}
              isStarred={isCurrentStarred}
              noteText={currentQ ? subjectState.notes?.[currentQ.id] : ''}
              onSelectOption={quiz.selectOption}
              onRevealCurrent={quiz.revealCurrentQuestion}
              onToggleStar={toggleStar}
              onSaveNote={saveNote}
            />
          ) : (
            <StudyNotesView
              questions={filteredQuestions}
              starredMap={subjectState.starred}
              onToggleStar={toggleStar}
              visibleFields={prefs.studyNotesFields}
              onChangeVisibleFields={(nextFields) =>
                updatePref('studyNotesFields', nextFields)
              }
            />
          )}
        </main>

        {/* Bottom Narrow Status Bar */}
        {prefs.showFooterBar !== false && !isImmersiveFallback && (
          <footer className="h-7 bg-white border-t border-slate-200 dark:bg-slate-900 dark:border-slate-800 px-3 sm:px-5 flex items-center justify-between gap-3 shrink-0 text-[11px] select-none z-20">
            <div className="flex items-center gap-1 min-w-0 font-bold text-slate-700 dark:text-slate-300 truncate">
              <span className="truncate">
                {activeSubject?.shortTitle || activeSubject?.title || 'Loading...'}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-indigo-600 dark:text-indigo-400 truncate">
                {activeTopic?.title || ''}
              </span>
              {activeSubtopicCrumb && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="text-slate-500 dark:text-slate-400 font-semibold truncate">
                    {activeSubtopicCrumb}
                  </span>
                </>
              )}
            </div>

            <div className="inline-flex items-center px-2 py-0.2 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60 shrink-0 tabular-nums">
              {solvedInTopic}/{allQuestions.length} Solved
            </div>
          </footer>
        )}
      </div>

      {/* Right Sidebar: Filters, Show Fields, Practice Options, Themes & Tools */}
      <ControlSidebar
        allSubjects={allSubjects}
        activeSubjectId={activeSubject?.id}
        subjectTitle={activeSubject?.shortTitle || activeSubject?.title || 'Loading...'}
        engineType={activeTopic?.engineType || 'fixed-mcq'}
        prefs={prefs}
        updatePref={updatePref}
        subtopics={subtopics}
        selectedSubtopics={selectedSubtopics}
        onChangeSubtopics={setSelectedSubtopics}
        selectedDifficulties={selectedDifficulties}
        onChangeDifficulties={setSelectedDifficulties}
        difficultyCounts={difficultyCounts}
        isCurrentStarred={isCurrentStarred}
        onToggleCurrentStar={() => currentQ && toggleStar(currentQ.id)}
        onOpenCreateExam={() => setExamSetupOpen(true)}
        onOpenReview={() => setReviewModal({ open: true, tab: 'review' })}
        onOpenStats={() => setReviewModal({ open: true, tab: 'stats' })}
        onPrintGuide={() => window.print()}
        onDownloadBackup={downloadBackup}
        onResetProgressByScope={resetProgressByScope}
        mobileOpen={mobileRightSidebarOpen}
        onCloseMobile={() => setMobileRightSidebarOpen(false)}
        collapsed={Boolean(prefs.rightSidebarCollapsed)}
        onToggleCollapse={() =>
          updatePref('rightSidebarCollapsed', !prefs.rightSidebarCollapsed)
        }
      />

      <ReviewWorkspaceModal
        isOpen={reviewModal.open}
        initialTab={reviewModal.tab}
        onClose={() => setReviewModal((prev) => ({ ...prev, open: false }))}
        subjectTitle={activeSubject?.title || ''}
        topicTitle={activeTopic?.title || ''}
        questions={allQuestions}
        subjectState={subjectState}
        onJumpToQuestion={(idx) => {
          setSelectedSubtopics([]);
          setSelectedDifficulties([]);
          setWorkspaceMode('practice');
          quiz.goToIndex(idx);
        }}
      />
      <RapidDrillModal
        isOpen={rapidDrillOpen}
        onClose={() => setRapidDrillOpen(false)}
        subjectId={activeSubjectId}
        subjectTitle={activeSubject?.title || ''}
        topicId={activeTopicId}
        topicTitle={activeTopic?.title || ''}
        engineType={activeTopic?.engineType || 'fixed-mcq'}
        rawTopicJson={rawTopicJson}
        filteredQuestions={filteredQuestions}
        vocabModes={prefs.vocabModes}
        starredMap={subjectState.starred}
        onToggleStar={toggleStar}
      />

      <ExamSetupModal
        isOpen={examSetupOpen}
        onClose={() => setExamSetupOpen(false)}
        subject={activeSubject}
        activeTopicId={activeTopic?.id}
        vocabFocus={prefs.vocabFocus}
        vocabModes={prefs.vocabModes}
        onStartExam={(session) => setActiveExamSession(session)}
      />

      <PrintStudyGuide
        subjectTitle={activeSubject?.title || ''}
        topicTitle={activeTopic?.title || ''}
        questions={filteredQuestions}
      />
    </div>
  );
}