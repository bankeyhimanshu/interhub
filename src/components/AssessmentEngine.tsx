import React, { useState, useEffect } from 'react';
import { apiClient } from '../lib/api';
import { AssessmentConfig, AssessmentAttempt, AssessmentQuestion, SkillScore } from '../types';
import { Clock, CheckCircle2, AlertCircle, Bookmark, ArrowRight, ArrowLeft, Send, Sparkles, BookOpen, RotateCcw } from 'lucide-react';

interface AssessmentEngineProps {
  studentId: string;
  onCardUpdated?: () => void;
}

export const AssessmentEngine: React.FC<AssessmentEngineProps> = ({ studentId, onCardUpdated }) => {
  const [configs, setConfigs] = useState<AssessmentConfig[]>([]);
  const [scores, setScores] = useState<SkillScore[]>([]);
  const [selectedSkillId, setSelectedSkillId] = useState<string>('sk-js');
  
  // Attempt runtime state
  const [activeAttempt, setActiveAttempt] = useState<AssessmentAttempt | null>(null);
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [timeLeftSec, setTimeLeftSec] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, { optionId?: string; text?: string; isFlagged?: boolean }>>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitResult, setSubmitResult] = useState<SkillScore | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const loadData = async () => {
    const [cList, sList] = await Promise.all([
      apiClient.getAssessmentConfigs(),
      apiClient.getSkillScores(studentId),
    ]);
    setConfigs(cList);
    setScores(sList);
  };

  useEffect(() => {
    loadData();
  }, [studentId]);

  // Timer countdown
  useEffect(() => {
    if (!activeAttempt || activeAttempt.status !== 'IN_PROGRESS' || timeLeftSec <= 0) return;
    const interval = setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmit(); // Auto-submit on expiry
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [activeAttempt, timeLeftSec]);

  const handleStart = async (skillId: string) => {
    setErrorMsg('');
    const res = await apiClient.startAssessmentAttempt(studentId, skillId);
    if (!res.success) {
      setErrorMsg(res.error || 'Failed to start assessment.');
      return;
    }

    if (res.attempt && res.questions) {
      setActiveAttempt(res.attempt);
      setQuestions(res.questions);
      setCurrentIndex(0);
      setSubmitResult(null);

      // Initialize answers from attempt
      const initialAns: Record<string, { optionId?: string; text?: string; isFlagged?: boolean }> = {};
      Object.keys(res.attempt.currentAnswers || {}).forEach((qid) => {
        const a = res.attempt!.currentAnswers[qid];
        initialAns[qid] = {
          optionId: a.answerOptionId,
          text: a.answerText,
          isFlagged: a.isFlaggedForLater,
        };
      });
      setAnswers(initialAns);

      // Remaining duration
      const expiresAt = new Date(res.attempt.expiresAt).getTime();
      const remainingSec = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      setTimeLeftSec(remainingSec);
    }
  };

  const handleOptionSelect = (optId: string) => {
    const currQ = questions[currentIndex];
    if (!currQ || !activeAttempt) return;

    const updated = {
      ...answers,
      [currQ.id]: {
        ...answers[currQ.id],
        optionId: optId,
      },
    };
    setAnswers(updated);
    apiClient.autosaveAnswer(activeAttempt.id, currQ.id, { optionId: optId });
  };

  const handleTextChange = (text: string) => {
    const currQ = questions[currentIndex];
    if (!currQ || !activeAttempt) return;

    const updated = {
      ...answers,
      [currQ.id]: {
        ...answers[currQ.id],
        text,
      },
    };
    setAnswers(updated);
    apiClient.autosaveAnswer(activeAttempt.id, currQ.id, { text });
  };

  const handleToggleFlag = () => {
    const currQ = questions[currentIndex];
    if (!currQ || !activeAttempt) return;

    const isFlagged = !answers[currQ.id]?.isFlagged;
    const updated = {
      ...answers,
      [currQ.id]: {
        ...answers[currQ.id],
        isFlagged,
      },
    };
    setAnswers(updated);
    apiClient.autosaveAnswer(activeAttempt.id, currQ.id, { isFlagged });
  };

  const handleSubmit = async () => {
    if (!activeAttempt) return;
    setIsSubmitting(true);
    setShowConfirmModal(false);

    const res = await apiClient.submitAssessmentAttempt(activeAttempt.id);
    setIsSubmitting(false);

    if (res.success && res.score) {
      setSubmitResult(res.score);
      setActiveAttempt(null);
      await loadData();
      if (onCardUpdated) onCardUpdated();
    } else {
      setErrorMsg(res.error || 'Failed to score assessment.');
    }
  };

  // Format timer
  const minutes = Math.floor(timeLeftSec / 60);
  const seconds = timeLeftSec % 60;
  const timeFormatted = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  // ==========================================
  // VIEW: RESULTS PAGE
  // ==========================================
  if (submitResult) {
    return (
      <div id="assessment-results" className="max-w-3xl mx-auto space-y-6">
        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] p-8 rounded-md shadow-xs">
          <div className="flex items-center justify-between pb-6 border-b border-[var(--color-line)]">
            <div>
              <span className="text-xs uppercase tracking-widest text-[var(--color-leaf)] font-medium">Evaluation Complete</span>
              <h2 className="text-3xl font-serif font-medium text-[var(--color-ink)] mt-1">{submitResult.skillName}</h2>
              <p className="text-sm text-[var(--color-ink-muted)] mt-1">
                Version {submitResult.assessmentVersion} • Assessed at {new Date(submitResult.assessedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>
            <div className="text-right">
              <div className="text-4xl font-mono font-medium text-[var(--color-chai)]">
                {submitResult.score}<span className="text-xl text-[var(--color-ink-muted)] font-normal">/100</span>
              </div>
              <span className="text-xs font-mono text-[var(--color-ink-muted)]">Verified Score</span>
            </div>
          </div>

          {/* Component breakdown */}
          <div className="py-6 border-b border-[var(--color-line)]">
            <h3 className="text-sm font-medium uppercase tracking-wider text-[var(--color-ink-muted)] mb-4">Competency Breakdown</h3>
            <div className="space-y-4">
              {submitResult.componentBreakdown.map((c) => (
                <div key={c.component} className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--color-ink)] font-medium">{c.component}</span>
                    <span className="font-mono text-[var(--color-ink)]">{c.score}/100</span>
                  </div>
                  <div className="w-full h-2 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[var(--color-chai)]"
                      style={{ width: `${c.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Transparent Scoring Explainer */}
          <div className="pt-6">
            <div className="bg-[var(--color-paper)] p-4 rounded-sm border border-[var(--color-line)]">
              <h4 className="text-sm font-serif font-medium text-[var(--color-ink)] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--color-chai)]" />
                How this score is calculated
              </h4>
              <p className="text-xs text-[var(--color-ink-muted)] mt-1 leading-relaxed">
                Scores combine deterministic objective MCQs and rubric-based qualitative short answer evaluations.
                Each written answer is checked against verified domain criteria with strict quotation of evidence and zero tolerance for prompt injection.
                This score is permanently appended to your live <strong>Intern Card</strong>.
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                id="btn-back-to-lobby"
                onClick={() => setSubmitResult(null)}
                className="px-4 py-2 border border-[var(--color-line)] text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-paper)] transition-colors cursor-pointer"
              >
                Back to Assessment Lobby
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW: ACTIVE ATTEMPT SCREEN
  // ==========================================
  if (activeAttempt && questions.length > 0) {
    const currentQ = questions[currentIndex];
    const currentAns = answers[currentQ.id] || {};
    const answeredCount = Object.keys(answers).filter((qid) => answers[qid].optionId || (answers[qid].text && answers[qid].text!.trim().length > 0)).length;

    return (
      <div id="assessment-active-screen" className="max-w-4xl mx-auto space-y-6">
        {/* Top bar with server timer & question navigator */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] p-4 rounded-md shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-sm font-serif font-medium text-[var(--color-ink)]">
              {activeAttempt.skillName}
            </span>
            <span className="text-xs font-mono text-[var(--color-ink-muted)] bg-[var(--color-paper)] px-2 py-0.5 border border-[var(--color-line)]">
              Question {currentIndex + 1} of {questions.length}
            </span>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-xs font-mono">
              <Clock className={`w-4 h-4 ${timeLeftSec < 120 ? 'text-[var(--color-brick)] animate-pulse' : 'text-[var(--color-ink-muted)]'}`} />
              <span className={`font-medium ${timeLeftSec < 120 ? 'text-[var(--color-brick)]' : 'text-[var(--color-ink)]'}`}>
                {timeFormatted}
              </span>
            </div>

            <div className="text-xs text-[var(--color-leaf)] flex items-center gap-1.5 font-mono">
              <span className="w-2 h-2 rounded-full bg-[var(--color-leaf)] inline-block"></span>
              Autosaved
            </div>
          </div>
        </div>

        {/* Question Navigator Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {questions.map((q, idx) => {
            const hasAnswer = answers[q.id]?.optionId || (answers[q.id]?.text && answers[q.id]?.text!.trim().length > 0);
            const isFlagged = answers[q.id]?.isFlagged;
            const isCurrent = idx === currentIndex;

            return (
              <button
                key={q.id}
                id={`nav-q-${idx}`}
                onClick={() => setCurrentIndex(idx)}
                className={`relative px-3 py-1.5 text-xs font-mono rounded-xs border transition-all cursor-pointer ${
                  isCurrent
                    ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-surface)]'
                    : hasAnswer
                    ? 'border-[var(--color-leaf)] bg-[var(--color-leaf)]/10 text-[var(--color-leaf)]'
                    : 'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-muted)]'
                }`}
              >
                {idx + 1}
                {isFlagged && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--color-turmeric)]"></span>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Question Box */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] p-8 rounded-md shadow-xs space-y-6">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--color-ink-muted)]">
            <span>Component: {currentQ.component}</span>
            <div className="flex items-center gap-2">
              <span>Difficulty: {currentQ.difficulty}/3</span>
              <button
                id="btn-toggle-flag"
                onClick={handleToggleFlag}
                className={`flex items-center gap-1 px-2 py-0.5 border text-xs cursor-pointer transition-colors ${
                  currentAns.isFlagged
                    ? 'border-[var(--color-turmeric)] bg-[var(--color-turmeric)]/10 text-[var(--color-turmeric)]'
                    : 'border-[var(--color-line)] text-[var(--color-ink-muted)] hover:border-[var(--color-ink)]'
                }`}
              >
                <Bookmark className="w-3 h-3" />
                {currentAns.isFlagged ? 'Flagged' : 'Flag for later'}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-serif font-medium text-[var(--color-ink)] leading-snug">
              {currentQ.prompt}
            </h3>

            {/* MCQ Options */}
            {currentQ.type === 'MCQ_SINGLE' && currentQ.options && (
              <div className="space-y-2.5 pt-2">
                {currentQ.options.map((opt) => {
                  const isSelected = currentAns.optionId === opt.id;
                  return (
                    <div
                      key={opt.id}
                      id={`opt-${opt.id}`}
                      onClick={() => handleOptionSelect(opt.id)}
                      className={`p-4 border rounded-xs text-sm cursor-pointer transition-all flex items-start gap-3 ${
                        isSelected
                          ? 'border-[var(--color-chai)] bg-[var(--color-chai)]/5 text-[var(--color-ink)] font-medium shadow-2xs'
                          : 'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-ink-muted)]'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center flex-shrink-0 ${
                        isSelected ? 'border-[var(--color-chai)] bg-[var(--color-chai)]' : 'border-[var(--color-line)]'
                      }`}>
                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-surface)]" />}
                      </div>
                      <span className="leading-relaxed">{opt.text}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Short Answer Editor */}
            {currentQ.type === 'SHORT_ANSWER' && (
              <div className="space-y-2 pt-2">
                <textarea
                  id="txt-short-answer"
                  value={currentAns.text || ''}
                  onChange={(e) => handleTextChange(e.target.value)}
                  placeholder="Provide a clear, concise technical explanation addressing the core principles and trade-offs..."
                  rows={6}
                  className="w-full p-4 border border-[var(--color-line)] rounded-xs text-sm text-[var(--color-ink)] bg-[var(--color-surface)] focus:border-[var(--color-chai)] focus:outline-none leading-relaxed"
                />
                <div className="flex justify-between text-xs font-mono text-[var(--color-ink-muted)]">
                  <span>Aim for 2–4 substantive sentences. Evaluated against specific criteria rubric.</span>
                  <span>{(currentAns.text || '').length} characters</span>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-6 border-t border-[var(--color-line)]">
            <button
              id="btn-prev-q"
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="flex items-center gap-2 px-4 py-2 border border-[var(--color-line)] text-sm font-medium text-[var(--color-ink)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--color-paper)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                id="btn-next-q"
                onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                className="flex items-center gap-2 px-5 py-2 bg-[var(--color-ink)] text-[var(--color-surface)] text-sm font-medium hover:bg-opacity-90 transition-colors cursor-pointer"
              >
                Next Question
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                id="btn-open-submit-modal"
                onClick={() => setShowConfirmModal(true)}
                className="flex items-center gap-2 px-5 py-2 bg-[var(--color-chai)] text-[var(--color-surface)] text-sm font-medium hover:bg-opacity-90 transition-colors cursor-pointer"
              >
                Review & Submit
                <Send className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Submit Confirmation Modal */}
        {showConfirmModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div className="bg-[var(--color-surface)] border border-[var(--color-line)] max-w-md w-full p-6 rounded-md shadow-lg space-y-4">
              <h3 className="text-xl font-serif font-medium text-[var(--color-ink)]">Ready to submit?</h3>
              <p className="text-sm text-[var(--color-ink-muted)]">
                You have answered <strong>{answeredCount}</strong> of <strong>{questions.length}</strong> questions.
                {answeredCount < questions.length && (
                  <span className="block text-[var(--color-brick)] mt-1">
                    Warning: You have {questions.length - answeredCount} unanswered question(s). Unanswered questions earn 0 points.
                  </span>
                )}
              </p>

              <div className="flex justify-end gap-3 pt-4 border-t border-[var(--color-line)]">
                <button
                  id="btn-cancel-submit"
                  onClick={() => setShowConfirmModal(false)}
                  className="px-4 py-2 border border-[var(--color-line)] text-sm text-[var(--color-ink)] hover:bg-[var(--color-paper)] transition-colors cursor-pointer"
                >
                  Keep Working
                </button>
                <button
                  id="btn-confirm-submit"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[var(--color-chai)] text-[var(--color-surface)] text-sm font-medium hover:bg-opacity-90 transition-colors cursor-pointer flex items-center gap-2"
                >
                  {isSubmitting ? 'Evaluating with Rubric...' : 'Yes, Submit Assessment'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // VIEW: ASSESSMENT LOBBY
  // ==========================================
  const activeConfig = configs.find((c) => c.skillId === selectedSkillId) || configs[0];
  const currentSkillScore = scores.find((s) => s.skillId === selectedSkillId);

  return (
    <div id="assessment-lobby" className="space-y-8">
      <div>
        <h2 className="text-2xl font-serif font-medium text-[var(--color-ink)]">Skill Assessments</h2>
        <p className="text-sm text-[var(--color-ink-muted)] mt-1">
          Traceable skill evaluations. Choose a domain to assess your proficiency, earn a verified score, and update your Intern Card.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-[var(--color-brick)]/10 border border-[var(--color-brick)]/20 text-[var(--color-brick)] text-sm rounded-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Skill Selector Roster */}
        <div className="lg:col-span-1 space-y-2">
          <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">Available Assessments</span>
          <div className="space-y-2">
            {configs.map((cfg) => {
              const scoreEntry = scores.find((s) => s.skillId === cfg.skillId);
              const isSelected = cfg.skillId === selectedSkillId;

              return (
                <div
                  key={cfg.id}
                  id={`skill-btn-${cfg.skillId}`}
                  onClick={() => { setSelectedSkillId(cfg.skillId); setErrorMsg(''); }}
                  className={`p-4 border rounded-xs cursor-pointer transition-all ${
                    isSelected
                      ? 'border-[var(--color-ink)] bg-[var(--color-surface)] shadow-xs'
                      : 'border-[var(--color-line)] bg-[var(--color-paper)]/50 hover:border-[var(--color-ink-muted)]'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-sm font-medium text-[var(--color-ink)]">{cfg.skillName}</h4>
                      <span className="text-xs text-[var(--color-ink-muted)] font-mono">{cfg.durationMinutes} mins • {cfg.questionMix.totalQuestions} questions</span>
                    </div>
                    {scoreEntry ? (
                      <span className="font-mono text-sm font-medium text-[var(--color-leaf)] bg-[var(--color-leaf)]/10 px-2 py-0.5 rounded-xs">
                        {scoreEntry.score}/100
                      </span>
                    ) : (
                      <span className="text-xs font-mono text-[var(--color-ink-muted)]">Not taken</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Skill Detail & Launch Card */}
        {activeConfig && (
          <div className="lg:col-span-2 bg-[var(--color-surface)] border border-[var(--color-line)] p-6 rounded-md shadow-xs space-y-6">
            <div className="border-b border-[var(--color-line)] pb-4 flex justify-between items-start">
              <div>
                <span className="text-xs font-mono text-[var(--color-chai)] uppercase tracking-wider">Assessment Specification</span>
                <h3 className="text-2xl font-serif font-medium text-[var(--color-ink)] mt-1">{activeConfig.skillName}</h3>
                <p className="text-xs text-[var(--color-ink-muted)] mt-1">Version {activeConfig.version} • Anti-prompt injection hardened</p>
              </div>
              {currentSkillScore && (
                <div className="text-right">
                  <span className="text-xs font-mono text-[var(--color-ink-muted)]">Current Score</span>
                  <div className="text-2xl font-mono font-medium text-[var(--color-chai)]">{currentSkillScore.score}/100</div>
                </div>
              )}
            </div>

            {/* Assessment Details Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xs">
                <span className="text-[var(--color-ink-muted)] block font-mono">Duration</span>
                <span className="font-medium text-[var(--color-ink)] text-sm">{activeConfig.durationMinutes} Minutes</span>
              </div>
              <div className="p-3 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xs">
                <span className="text-[var(--color-ink-muted)] block font-mono">Question Mix</span>
                <span className="font-medium text-[var(--color-ink)] text-sm">
                  {activeConfig.questionMix.mcqCount} MCQ + {activeConfig.questionMix.shortAnswerCount} Written
                </span>
              </div>
              <div className="p-3 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xs">
                <span className="text-[var(--color-ink-muted)] block font-mono">Cooldown Rule</span>
                <span className="font-medium text-[var(--color-ink)] text-sm">{activeConfig.cooldownDays} Days Retake Interval</span>
              </div>
            </div>

            {/* What to expect */}
            <div className="space-y-3">
              <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">Assessment Protocol</h4>
              <ul className="text-xs text-[var(--color-ink)] space-y-2 leading-relaxed">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[var(--color-leaf)] flex-shrink-0 mt-0.5" />
                  <span>The timer is authoritative and held server-side. Auto-saves continuously in background.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[var(--color-leaf)] flex-shrink-0 mt-0.5" />
                  <span>Written questions are evaluated against strict rubric criteria with evidence quotations.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[var(--color-leaf)] flex-shrink-0 mt-0.5" />
                  <span>No intrusive proctoring cameras; evaluations reward substantive technical clarity and precise execution.</span>
                </li>
              </ul>
            </div>

            <div className="pt-4 border-t border-[var(--color-line)] flex items-center justify-between">
              <div className="text-xs text-[var(--color-ink-muted)]">
                {currentSkillScore ? (
                  <span>Assessed on {new Date(currentSkillScore.assessedAt).toLocaleDateString()}</span>
                ) : (
                  <span>Ready for first attempt</span>
                )}
              </div>

              <button
                id="btn-start-assessment"
                onClick={() => handleStart(activeConfig.skillId)}
                className="px-6 py-2.5 bg-[var(--color-chai)] text-[var(--color-surface)] text-sm font-medium rounded-xs hover:bg-opacity-90 transition-colors cursor-pointer flex items-center gap-2"
              >
                {currentSkillScore ? <RotateCcw className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                {currentSkillScore ? 'Retake Assessment' : 'Start Assessment'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
