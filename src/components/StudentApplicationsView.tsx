import React, { useState, useEffect } from 'react';
import {
  Application,
  Interview,
  InternshipFeedback,
  MatchEvaluationResult,
  SkillMatchBreakdownItem,
  User,
  ApplicationStatus,
} from '../types';
import { apiClient } from '../lib/api';
import { Button, Badge, Card, EmptyState } from './Primitives';
import {
  Briefcase,
  Clock,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Video,
  MapPin,
  Star,
  ChevronRight,
  Award,
  ArrowRight,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';

interface StudentApplicationsViewProps {
  currentUser: User;
  onExploreInternships: () => void;
  onViewAssessment: () => void;
}

export const StudentApplicationsView: React.FC<StudentApplicationsViewProps> = ({
  currentUser,
  onExploreInternships,
  onViewAssessment,
}) => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [selectedFeedback, setSelectedFeedback] = useState<InternshipFeedback | null>(null);
  const [matchData, setMatchData] = useState<MatchEvaluationResult | null>(null);
  const [loading, setLoading] = useState(true);

  // Modal / Action state
  const [rescheduleNote, setRescheduleNote] = useState('');
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    const [apps, ivs] = await Promise.all([
      apiClient.getStudentApplications(currentUser.id),
      apiClient.getInterviewsForStudent(currentUser.id),
    ]);
    setApplications(apps);
    setInterviews(ivs);

    if (apps.length > 0) {
      const active = selectedApp ? apps.find((a) => a.id === selectedApp.id) || apps[0] : apps[0];
      setSelectedApp(active);
    } else {
      setSelectedApp(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [currentUser.id]);

  useEffect(() => {
    if (!selectedApp) {
      setSelectedFeedback(null);
      setMatchData(null);
      return;
    }

    // Load feedback if completed or feedback submitted
    apiClient.getFeedbackForStudent(currentUser.id).then((list) => {
      const fb = list.find((f) => f.applicationId === selectedApp.id);
      setSelectedFeedback(fb || null);
    });

    // Load real-time match fit breakdown
    apiClient.getInternshipMatchForStudent(currentUser.id, selectedApp.internshipId).then((res) => {
      setMatchData(res);
    });
  }, [selectedApp, currentUser.id]);

  const handleWithdraw = async (applicationId: string) => {
    if (!confirm('Are you sure you want to withdraw this application? This action cannot be undone.')) {
      return;
    }
    const res = await apiClient.withdrawApplication(applicationId, currentUser.id);
    if (res.success) {
      setActionNotice('Application withdrawn.');
      loadData();
    } else {
      setActionNotice(res.error || 'Failed to withdraw application.');
    }
  };

  const handleInterviewResponse = async (
    interviewId: string,
    response: 'CONFIRMED' | 'RESCHEDULE_REQUESTED',
    note?: string
  ) => {
    const res = await apiClient.respondToInterview(interviewId, currentUser.id, response, note);
    if (res.success) {
      setActionNotice(
        response === 'CONFIRMED'
          ? 'Interview confirmed! Company has been notified.'
          : 'Reschedule request submitted to recruiter.'
      );
      setShowRescheduleModal(false);
      setRescheduleNote('');
      loadData();
    } else {
      setActionNotice(res.error || 'Failed to record response.');
    }
  };

  const getStatusBadge = (status: ApplicationStatus) => {
    switch (status) {
      case 'APPLIED':
        return <Badge variant="neutral">Under Review</Badge>;
      case 'SHORTLISTED':
        return <Badge variant="turmeric">Shortlisted</Badge>;
      case 'INTERVIEW':
        return <Badge variant="chai">Interview</Badge>;
      case 'SELECTED':
        return <Badge variant="leaf">Offer Extended</Badge>;
      case 'INTERNSHIP_STARTED':
        return <Badge variant="leaf">Active Internship</Badge>;
      case 'INTERNSHIP_COMPLETED':
      case 'FEEDBACK_PENDING':
        return <Badge variant="turmeric">Feedback Pending</Badge>;
      case 'FEEDBACK_SUBMITTED':
        return <Badge variant="leaf">Completed & Verified</Badge>;
      case 'REJECTED':
        return <Badge variant="brick">Not Selected</Badge>;
      case 'WITHDRAWN':
        return <Badge variant="neutral">Withdrawn</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-xs font-mono text-[var(--color-ink-muted)]">
        Loading applications and interview pipeline...
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] p-8 rounded-xs text-center space-y-4">
        <Briefcase className="w-10 h-10 text-[var(--color-chai)] mx-auto opacity-70" />
        <div>
          <h3 className="text-lg font-serif font-medium text-[var(--color-ink)]">No Active Applications</h3>
          <p className="text-xs text-[var(--color-ink-muted)] max-w-md mx-auto mt-1">
            Browse verified internships matched to your verified skills and academic record.
          </p>
        </div>
        <Button variant="primary" onClick={onExploreInternships}>
          Explore Opportunities
        </Button>
      </div>
    );
  }

  const selectedInterview = selectedApp
    ? interviews.find((iv) => iv.applicationId === selectedApp.id)
    : undefined;

  return (
    <div id="student-applications-view" className="space-y-6">
      {/* Top Banner & Notices */}
      {actionNotice && (
        <div className="p-3 bg-[var(--color-chai)]/10 border border-[var(--color-chai)]/30 text-[var(--color-chai)] text-xs rounded-xs flex justify-between items-center">
          <span>{actionNotice}</span>
          <button onClick={() => setActionNotice(null)} className="font-mono text-[10px] underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Split: Left Master List / Right Detail Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Applications List */}
        <div className="lg:col-span-5 space-y-3">
          {applications.map((app) => {
            const isSelected = selectedApp?.id === app.id;
            const hasInterview = interviews.some((iv) => iv.applicationId === app.id);

            return (
              <div
                key={app.id}
                id={`application-item-${app.id}`}
                onClick={() => setSelectedApp(app)}
                className={`p-4 border rounded-xs transition-all cursor-pointer bg-[var(--color-surface)] ${
                  isSelected
                    ? 'border-[var(--color-chai)] shadow-xs ring-1 ring-[var(--color-chai)]/20'
                    : 'border-[var(--color-line)] hover:border-[var(--color-ink-muted)]'
                }`}
              >
                <div className="flex justify-between items-start gap-2 mb-1.5">
                  <div>
                    <h4 className="text-sm font-medium text-[var(--color-ink)] leading-snug">
                      {app.internshipTitle}
                    </h4>
                    <p className="text-xs text-[var(--color-ink-muted)]">{app.companyName}</p>
                  </div>
                  {getStatusBadge(app.status)}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--color-line)] mt-2 text-[11px] font-mono text-[var(--color-ink-muted)]">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Applied {new Date(app.appliedAt).toLocaleDateString('en-IN')}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {app.matchScoreSnapshot !== undefined && (
                      <span className="font-semibold text-[var(--color-chai)]">
                        {Math.round(app.matchScoreSnapshot)}% fit
                      </span>
                    )}
                    {hasInterview && (
                      <span className="px-1.5 py-0.5 bg-[var(--color-turmeric)]/20 text-[var(--color-turmeric)] text-[10px] rounded-xs font-semibold">
                        Interview
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Selected Application Deep-Dive */}
        <div className="lg:col-span-7">
          {selectedApp ? (
            <div className="bg-[var(--color-surface)] border border-[var(--color-line)] p-6 rounded-xs shadow-2xs space-y-6">
              {/* Header */}
              <div className="border-b border-[var(--color-line)] pb-4">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-serif font-medium text-[var(--color-ink)]">
                        {selectedApp.internshipTitle}
                      </h3>
                      {getStatusBadge(selectedApp.status)}
                    </div>
                    <p className="text-sm text-[var(--color-ink-muted)] mt-1">
                      {selectedApp.companyName} • Application ID: {selectedApp.id}
                    </p>
                  </div>

                  {/* Withdraw Button if still in early pipeline */}
                  {['APPLIED', 'SHORTLISTED', 'INTERVIEW'].includes(selectedApp.status) && (
                    <button
                      id="btn-withdraw-application"
                      onClick={() => handleWithdraw(selectedApp.id)}
                      className="text-xs font-mono text-[var(--color-brick)] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Withdraw
                    </button>
                  )}
                </div>

                <div className="mt-3 text-xs text-[var(--color-ink-muted)]">
                  Timeline:{' '}
                  <span className="font-mono text-[var(--color-ink)]">
                    Submitted on {new Date(selectedApp.appliedAt).toLocaleDateString('en-IN')}
                  </span>
                  {selectedApp.updatedAt && (
                    <span>
                      {' '}
                      • Last updated {new Date(selectedApp.updatedAt).toLocaleDateString('en-IN')}
                    </span>
                  )}
                </div>
              </div>

              {/* 1. INTERVIEW NOTICE & ACTION (IF ACTIVE) */}
              {selectedInterview && (
                <div className="p-4 bg-[var(--color-paper)] border-2 border-[var(--color-chai)]/40 rounded-xs space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-ink)]">
                      <Clock className="w-4 h-4 text-[var(--color-chai)]" />
                      <span>Interview Round</span>
                    </div>
                    <span
                      className={`text-[11px] font-mono px-2 py-0.5 rounded-xs ${
                        selectedInterview.studentStatus === 'CONFIRMED'
                          ? 'bg-[var(--color-leaf)]/10 text-[var(--color-leaf)] font-medium'
                          : selectedInterview.studentStatus === 'RESCHEDULE_REQUESTED'
                          ? 'bg-[var(--color-turmeric)]/10 text-[var(--color-turmeric)]'
                          : 'bg-[var(--color-paper)] text-[var(--color-ink-muted)]'
                      }`}
                    >
                      Status: {selectedInterview.studentStatus.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs">
                      <div className="text-[10px] font-mono text-[var(--color-ink-muted)] uppercase mb-1">
                        Scheduled Date & Time
                      </div>
                      <div className="font-medium text-[var(--color-ink)] flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[var(--color-chai)]" />
                        {new Date(selectedInterview.scheduledAt).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </div>
                    </div>

                    <div className="p-2.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs">
                      <div className="text-[10px] font-mono text-[var(--color-ink-muted)] uppercase mb-1">
                        Venue / Mode ({selectedInterview.mode})
                      </div>
                      <div className="font-medium text-[var(--color-ink)] flex items-center gap-1.5 truncate">
                        {selectedInterview.mode === 'ONLINE' ? (
                          <Video className="w-3.5 h-3.5 text-[var(--color-leaf)] flex-shrink-0" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5 text-[var(--color-chai)] flex-shrink-0" />
                        )}
                        <span className="truncate">{selectedInterview.meetingLinkOrPlace}</span>
                      </div>
                    </div>
                  </div>

                  {selectedInterview.notes && (
                    <div className="p-2.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs text-xs">
                      <span className="font-mono text-[10px] text-[var(--color-ink-muted)] uppercase block mb-0.5">
                        Preparation Notes from Recruiter:
                      </span>
                      <p className="text-[var(--color-ink)]">{selectedInterview.notes}</p>
                    </div>
                  )}

                  {/* Actions for student */}
                  {selectedInterview.studentStatus === 'PENDING_CONFIRMATION' && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        id="btn-confirm-interview"
                        onClick={() => handleInterviewResponse(selectedInterview.id, 'CONFIRMED')}
                        className="px-3 py-1.5 bg-[var(--color-leaf)] text-[var(--color-surface)] text-xs font-medium rounded-xs cursor-pointer flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Confirm Attendance
                      </button>
                      <button
                        id="btn-request-reschedule"
                        onClick={() => setShowRescheduleModal(true)}
                        className="px-3 py-1.5 bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[var(--color-turmeric)] text-[var(--color-ink)] text-xs rounded-xs cursor-pointer"
                      >
                        Request Reschedule
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* 2. APPLICATION STATUS TIMELINE */}
              <div className="space-y-3">
                <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">
                  Application Progress
                </span>

                <div className="p-3.5 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xs space-y-2 text-xs">
                  {selectedApp.statusHistory.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <div className="w-2 h-2 rounded-full bg-[var(--color-chai)] mt-1 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-[var(--color-ink)]">{item.status.replace(/_/g, ' ')}</span>
                          <span className="text-[10px] font-mono text-[var(--color-ink-muted)]">
                            {new Date(item.changedAt).toLocaleString('en-IN', {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </span>
                        </div>
                        {item.note && (
                          <p className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">{item.note}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. VERIFIED EMPLOYER FEEDBACK & INTERN CARD UPDATE (IF COMPLETED) */}
              {selectedFeedback && (
                <div className="p-4 bg-[var(--color-paper)] border border-[var(--color-leaf)]/30 rounded-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-[var(--color-line)] pb-2">
                    <div className="flex items-center gap-1.5 text-sm font-medium text-[var(--color-leaf)]">
                      <Award className="w-4 h-4" />
                      <span>Verified Employer Feedback & Intern Card Endorsement</span>
                    </div>
                    <span className="text-[10px] font-mono text-[var(--color-ink-muted)]">
                      Submitted by {selectedFeedback.companyName}
                    </span>
                  </div>

                  {/* Rating Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                    <div className="p-2 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs">
                      <div className="text-[10px] font-mono text-[var(--color-ink-muted)] uppercase">Overall</div>
                      <div className="text-base font-semibold text-[var(--color-chai)] flex items-center justify-center gap-1 mt-0.5">
                        <Star className="w-3.5 h-3.5 fill-[var(--color-chai)]" />
                        {selectedFeedback.overallAverage.toFixed(1)}/5
                      </div>
                    </div>
                    <div className="p-2 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs">
                      <div className="text-[10px] font-mono text-[var(--color-ink-muted)] uppercase">Technical</div>
                      <div className="text-base font-semibold text-[var(--color-chai)] flex items-center justify-center gap-1 mt-0.5">
                        {selectedFeedback.technicalSkills}/5
                      </div>
                    </div>
                    <div className="p-2 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs">
                      <div className="text-[10px] font-mono text-[var(--color-ink-muted)] uppercase">Communication</div>
                      <div className="text-base font-semibold text-[var(--color-chai)] flex items-center justify-center gap-1 mt-0.5">
                        {selectedFeedback.communication}/5
                      </div>
                    </div>
                    <div className="p-2 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs">
                      <div className="text-[10px] font-mono text-[var(--color-ink-muted)] uppercase">Ownership</div>
                      <div className="text-base font-semibold text-[var(--color-chai)] flex items-center justify-center gap-1 mt-0.5">
                        {selectedFeedback.ownershipReliability}/5
                      </div>
                    </div>
                    <div className="p-2 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs">
                      <div className="text-[10px] font-mono text-[var(--color-ink-muted)] uppercase">Learning</div>
                      <div className="text-base font-semibold text-[var(--color-chai)] flex items-center justify-center gap-1 mt-0.5">
                        {selectedFeedback.learningSpeed}/5
                      </div>
                    </div>
                  </div>

                  {selectedFeedback.strengths && (
                    <div className="text-xs text-[var(--color-ink)] bg-[var(--color-surface)] p-3 border border-[var(--color-line)] rounded-xs">
                      <span className="font-mono text-[10px] uppercase text-[var(--color-ink-muted)] block mb-1">
                        Supervisor Endorsement & Strengths:
                      </span>
                      "{selectedFeedback.strengths}"
                    </div>
                  )}

                  {selectedFeedback.areasForImprovement && (
                    <div className="text-xs text-[var(--color-ink-muted)] bg-[var(--color-surface)] p-3 border border-[var(--color-line)] rounded-xs">
                      <span className="font-mono text-[10px] uppercase text-[var(--color-ink-muted)] block mb-1">
                        Recommended Growth Areas:
                      </span>
                      "{selectedFeedback.areasForImprovement}"
                    </div>
                  )}
                </div>
              )}

              {/* 4. MATCH ENGINE BREAKDOWN */}
              {matchData && matchData.breakdown && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b border-[var(--color-line)] pb-2">
                    <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">
                      Matching Engine Fit Analysis
                    </span>
                    <span className="text-xs font-mono font-semibold text-[var(--color-chai)]">
                      {Math.round(matchData.matchScore)}% Compatibility
                    </span>
                  </div>

                  <div className="space-y-2">
                    {matchData.breakdown.map((sk) => (
                      <div
                        key={sk.skillId}
                        className="p-2.5 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xs flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-[var(--color-ink)]">{sk.skillName}</span>
                            {sk.isRequired && (
                              <span className="text-[10px] text-[var(--color-chai)] font-mono">• Required</span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-[var(--color-ink-muted)]">
                            Role requirement: {sk.requiredLevel}/100 • Your verified score: {sk.studentScore || 0}/100
                          </div>
                        </div>

                        <div>
                          {sk.meetsRequirement ? (
                            <span className="px-2 py-0.5 bg-[var(--color-leaf)]/10 text-[var(--color-leaf)] text-[10px] font-mono rounded-xs">
                              Passed ✓
                            </span>
                          ) : (
                            <div className="text-right">
                              <span className="text-[10px] font-mono text-[var(--color-turmeric)] block">
                                Gap of {Math.max(0, sk.requiredLevel - (sk.studentScore || 0))} pts
                              </span>
                              <button
                                onClick={onViewAssessment}
                                className="text-[10px] font-mono text-[var(--color-chai)] underline cursor-pointer"
                              >
                                Retake test →
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Student Application Cover Note */}
              {selectedApp.note && (
                <div className="text-xs text-[var(--color-ink-muted)] border-t border-[var(--color-line)] pt-3">
                  <span className="font-mono text-[10px] uppercase text-[var(--color-ink)] block mb-0.5">
                    Your Application Cover Note:
                  </span>
                  {selectedApp.note}
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 text-center bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs text-xs text-[var(--color-ink-muted)]">
              Select an application from the list to view status, interview schedules, and match analysis.
            </div>
          )}
        </div>
      </div>

      {/* Reschedule Request Modal */}
      {showRescheduleModal && selectedInterview && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-[var(--color-surface)] border border-[var(--color-line)] max-w-md w-full p-6 rounded-xs shadow-xl space-y-4">
            <h3 className="text-base font-serif font-medium text-[var(--color-ink)]">
              Request Interview Reschedule
            </h3>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Please state your conflict or alternative proposed dates for {selectedInterview.companyName}.
            </p>
            <textarea
              rows={3}
              required
              value={rescheduleNote}
              onChange={(e) => setRescheduleNote(e.target.value)}
              placeholder="e.g., I have an end-semester lab exam scheduled on Friday. Would Monday morning work instead?"
              className="w-full p-2 border border-[var(--color-line)] bg-[var(--color-paper)] text-xs text-[var(--color-ink)]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setShowRescheduleModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() =>
                  handleInterviewResponse(
                    selectedInterview.id,
                    'RESCHEDULE_REQUESTED',
                    rescheduleNote
                  )
                }
              >
                Send Request
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
