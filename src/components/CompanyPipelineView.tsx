import React, { useState, useEffect } from 'react';
import {
  Application,
  Interview,
  Internship,
  InternshipEnrollment,
  InternshipFeedback,
  User,
  Company,
  InternCard as InternCardType,
  ApplicationStatus,
} from '../types';
import { apiClient } from '../lib/api';
import { Button, Badge, Card, EmptyState } from './Primitives';
import { InternCard } from './InternCard';
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  Calendar,
  Video,
  MapPin,
  Clock,
  XCircle,
  Award,
  Star,
  Eye,
  Sliders,
  AlertCircle,
  Send,
  X,
  ChevronRight,
  Briefcase,
} from 'lucide-react';

interface CompanyPipelineViewProps {
  currentUser: User;
  company: Company;
  postings: Internship[];
  preselectedPostingId?: string;
}

export const CompanyPipelineView: React.FC<CompanyPipelineViewProps> = ({
  currentUser,
  company,
  postings,
  preselectedPostingId,
}) => {
  const [selectedPostingId, setSelectedPostingId] = useState<string>(preselectedPostingId || 'ALL');
  const [applications, setApplications] = useState<Application[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [enrollments, setEnrollments] = useState<InternshipEnrollment[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAppIds, setSelectedAppIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [activeInterviewApp, setActiveInterviewApp] = useState<Application | null>(null);
  const [interviewForm, setInterviewForm] = useState({
    mode: 'ONLINE' as 'ONLINE' | 'ONSITE',
    scheduledAt: '',
    meetingLinkOrPlace: '',
    notes: '',
  });

  const [activeFeedbackEnrollment, setActiveFeedbackEnrollment] = useState<InternshipEnrollment | null>(null);
  const [feedbackForm, setFeedbackForm] = useState({
    technicalSkills: 5,
    communication: 5,
    ownershipReliability: 5,
    learningSpeed: 5,
    professionalism: 5,
    strengths: 'Strong foundational problem solving, proactive communication, clean code architecture',
    areasForImprovement: 'Further depth in production CI/CD pipelines and distributed systems monitoring',
    wouldHostAgain: true,
  });

  // Intern Card Drawer / Modal
  const [inspectingCard, setInspectingCard] = useState<InternCardType | null>(null);
  const [inspectError, setInspectError] = useState<string | null>(null);

  // Status Alerts
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    const [apps, ivs, enrs] = await Promise.all([
      apiClient.getCompanyApplications(company.id, selectedPostingId !== 'ALL' ? selectedPostingId : undefined),
      apiClient.getInterviewsForCompany(company.id),
      apiClient.getCompanyEnrollments(company.id),
    ]);
    setApplications(apps);
    setInterviews(ivs);
    setEnrollments(enrs);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [company.id, selectedPostingId]);

  const handleStatusChange = async (
    applicationId: string,
    newStatus: ApplicationStatus,
    rejectionReason?: string
  ) => {
    setActionNotice(null);
    setActionError(null);
    const res = await apiClient.updateApplicationStatus(
      applicationId,
      newStatus,
      currentUser,
      undefined,
      rejectionReason
    );
    if (res.success) {
      setActionNotice(`Application successfully transitioned to ${newStatus}.`);
      loadData();
    } else {
      setActionError(res.error || 'Failed to update application status.');
    }
  };

  const handleBulkStatus = async (newStatus: ApplicationStatus) => {
    if (selectedAppIds.length === 0) return;
    setActionNotice(null);
    setActionError(null);
    const res = await apiClient.bulkUpdateApplications(selectedAppIds, newStatus, currentUser);
    if (res.success) {
      setActionNotice(`Batch action completed: ${res.updatedCount} applications updated to ${newStatus}.`);
      setSelectedAppIds([]);
      loadData();
    } else {
      setActionError('Failed to perform bulk update.');
    }
  };

  const handleScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInterviewApp) return;
    setActionNotice(null);
    setActionError(null);

    const res = await apiClient.scheduleInterview(activeInterviewApp.id, currentUser, interviewForm);
    if (res.success) {
      setActionNotice('Interview scheduled successfully! Candidate has received an in-app invite.');
      setActiveInterviewApp(null);
      setInterviewForm({ mode: 'ONLINE', scheduledAt: '', meetingLinkOrPlace: '', notes: '' });
      loadData();
    } else {
      setActionError(res.error || 'Failed to schedule interview.');
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFeedbackEnrollment) return;
    setActionNotice(null);
    setActionError(null);

    const payload = {
      technicalSkills: Number(feedbackForm.technicalSkills),
      communication: Number(feedbackForm.communication),
      ownershipReliability: Number(feedbackForm.ownershipReliability),
      learningSpeed: Number(feedbackForm.learningSpeed),
      professionalism: Number(feedbackForm.professionalism),
      skillRatings: [],
      strengths: feedbackForm.strengths,
      areasForImprovement: feedbackForm.areasForImprovement,
      wouldHostAgain: feedbackForm.wouldHostAgain,
    };

    const res = await apiClient.submitInternshipFeedback(
      activeFeedbackEnrollment.id,
      currentUser,
      payload
    );

    if (res.success) {
      setActionNotice('Verified employer feedback submitted! The student Intern Card has been updated with feedback credentials.');
      setActiveFeedbackEnrollment(null);
      loadData();
    } else {
      setActionError(res.error || 'Failed to submit feedback.');
    }
  };

  const handleViewStudentCard = async (studentId: string) => {
    setInspectError(null);
    const res = await apiClient.getInternCardWithAccessCheck(studentId, currentUser);
    if (res.card) {
      setInspectingCard(res.card);
    } else {
      setInspectError(res.error || 'Permission denied or Intern Card not found.');
    }
  };

  // Filtered applications
  const filteredApps = applications.filter((app) => {
    const matchesPosting = selectedPostingId === 'ALL' || app.internshipId === selectedPostingId;
    const matchesStatus = statusFilter === 'ALL' || app.status === statusFilter;
    const matchesSearch =
      app.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.studentCollege.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.internshipTitle.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesPosting && matchesStatus && matchesSearch;
  });

  const getStatusBadge = (status: ApplicationStatus) => {
    switch (status) {
      case 'APPLIED':
        return <Badge variant="neutral">New Application</Badge>;
      case 'SHORTLISTED':
        return <Badge variant="turmeric">Shortlisted</Badge>;
      case 'INTERVIEW':
        return <Badge variant="chai">Interview</Badge>;
      case 'SELECTED':
        return <Badge variant="leaf">Selected</Badge>;
      case 'INTERNSHIP_STARTED':
        return <Badge variant="leaf">Intern Active</Badge>;
      case 'INTERNSHIP_COMPLETED':
      case 'FEEDBACK_PENDING':
        return <Badge variant="turmeric">Awaiting Feedback</Badge>;
      case 'FEEDBACK_SUBMITTED':
        return <Badge variant="leaf">Completed</Badge>;
      case 'REJECTED':
        return <Badge variant="brick">Rejected</Badge>;
      case 'WITHDRAWN':
        return <Badge variant="neutral">Withdrawn</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  return (
    <div id="company-pipeline-view" className="space-y-6">
      {/* Top Header & Posting Selector */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[var(--color-line)] pb-4">
        <div>
          <h2 className="text-2xl font-serif font-medium text-[var(--color-ink)]">
            Applicant Pipeline & Evaluations
          </h2>
          <p className="text-xs text-[var(--color-ink-muted)] mt-1">
            Evaluate verified student cards, schedule interview rounds, and submit official completion feedback.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-mono text-[var(--color-ink-muted)]">Posting:</label>
          <select
            id="select-pipeline-posting"
            value={selectedPostingId}
            onChange={(e) => setSelectedPostingId(e.target.value)}
            className="p-1.5 border border-[var(--color-line)] bg-[var(--color-surface)] text-xs text-[var(--color-ink)] font-mono rounded-xs"
          >
            <option value="ALL">All Postings ({postings.length})</option>
            {postings.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.applicantsCount || 0})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Action Alerts */}
      {actionNotice && (
        <div className="p-3 bg-[var(--color-leaf)]/10 border border-[var(--color-leaf)]/20 text-[var(--color-leaf)] text-xs rounded-xs flex justify-between items-center">
          <span>{actionNotice}</span>
          <button onClick={() => setActionNotice(null)} className="font-mono text-[10px] underline">
            Dismiss
          </button>
        </div>
      )}
      {actionError && (
        <div className="p-3 bg-[var(--color-brick)]/10 border border-[var(--color-brick)]/20 text-[var(--color-brick)] text-xs rounded-xs flex justify-between items-center">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="font-mono text-[10px] underline">
            Dismiss
          </button>
        </div>
      )}
      {inspectError && (
        <div className="p-3 bg-[var(--color-brick)]/10 border border-[var(--color-brick)]/20 text-[var(--color-brick)] text-xs rounded-xs">
          {inspectError}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        {/* Status Pills */}
        <div className="flex flex-wrap gap-1 text-xs">
          {[
            { id: 'ALL', label: 'All' },
            { id: 'APPLIED', label: 'New' },
            { id: 'SHORTLISTED', label: 'Shortlisted' },
            { id: 'INTERVIEW', label: 'Interviews' },
            { id: 'SELECTED', label: 'Selected' },
            { id: 'INTERNSHIP_STARTED', label: 'Active Interns' },
            { id: 'FEEDBACK_PENDING', label: 'Pending Feedback' },
            { id: 'FEEDBACK_SUBMITTED', label: 'Completed' },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`px-2.5 py-1 rounded-xs font-mono text-[11px] transition-colors cursor-pointer ${
                statusFilter === st.id
                  ? 'bg-[var(--color-chai)] text-[var(--color-surface)] font-medium'
                  : 'bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--color-ink-muted)] absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search candidate or college..."
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-chai)] rounded-xs"
          />
        </div>
      </div>

      {/* Bulk Action Controls */}
      {selectedAppIds.length > 0 && (
        <div className="p-3 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xs flex items-center justify-between text-xs">
          <span className="font-mono text-[var(--color-ink)]">
            {selectedAppIds.length} candidate(s) selected
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => handleBulkStatus('SHORTLISTED')}
              className="px-3 py-1 bg-[var(--color-turmeric)] text-[var(--color-ink)] font-medium rounded-xs cursor-pointer"
            >
              Bulk Shortlist
            </button>
            <button
              onClick={() => handleBulkStatus('REJECTED')}
              className="px-3 py-1 bg-[var(--color-brick)] text-[var(--color-surface)] font-medium rounded-xs cursor-pointer"
            >
              Bulk Reject
            </button>
            <button
              onClick={() => setSelectedAppIds([])}
              className="px-2 py-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] text-[11px]"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Candidates Table */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs font-mono text-[var(--color-ink-muted)]">
            Loading candidate pipeline...
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="p-12 text-center text-xs text-[var(--color-ink-muted)]">
            No applicants match the current filter selection.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-line)] bg-[var(--color-paper)] text-[var(--color-ink-muted)] font-mono text-[11px] uppercase">
                  <th className="p-3 w-8">
                    <input
                      type="checkbox"
                      checked={
                        selectedAppIds.length > 0 &&
                        selectedAppIds.length === filteredApps.length
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedAppIds(filteredApps.map((a) => a.id));
                        } else {
                          setSelectedAppIds([]);
                        }
                      }}
                      className="accent-[var(--color-chai)]"
                    />
                  </th>
                  <th className="p-3">Candidate</th>
                  <th className="p-3">Applied Role</th>
                  <th className="p-3">Match Score</th>
                  <th className="p-3">Academics</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-line)]">
                {filteredApps.map((app) => {
                  const isSelected = selectedAppIds.includes(app.id);
                  const relatedInterview = interviews.find((iv) => iv.applicationId === app.id);
                  const relatedEnrollment = enrollments.find((enr) => enr.applicationId === app.id);

                  return (
                    <tr
                      key={app.id}
                      className={`hover:bg-[var(--color-paper)]/50 transition-colors ${
                        isSelected ? 'bg-[var(--color-chai)]/5' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedAppIds([...selectedAppIds, app.id]);
                            } else {
                              setSelectedAppIds(selectedAppIds.filter((id) => id !== app.id));
                            }
                          }}
                          className="accent-[var(--color-chai)]"
                        />
                      </td>

                      {/* Candidate Name & Card Link */}
                      <td className="p-3">
                        <div className="font-medium text-[var(--color-ink)] flex items-center gap-1.5">
                          <span>{app.studentName}</span>
                          <button
                            id={`btn-view-card-${app.id}`}
                            onClick={() => handleViewStudentCard(app.studentId)}
                            title="Inspect verified tamper-proof Intern Card"
                            className="text-[var(--color-chai)] hover:text-[var(--color-ink)] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-[11px] text-[var(--color-ink-muted)]">
                          {app.studentCollege}
                        </div>
                      </td>

                      {/* Role */}
                      <td className="p-3">
                        <div className="font-medium text-[var(--color-ink)]">
                          {app.internshipTitle}
                        </div>
                        <div className="text-[10px] font-mono text-[var(--color-ink-muted)]">
                          {new Date(app.appliedAt).toLocaleDateString('en-IN')}
                        </div>
                      </td>

                      {/* Match Fit Score */}
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono font-medium text-xs ${
                              (app.matchScoreSnapshot || 0) >= 75
                                ? 'text-[var(--color-leaf)]'
                                : (app.matchScoreSnapshot || 0) >= 50
                                ? 'text-[var(--color-chai)]'
                                : 'text-[var(--color-ink-muted)]'
                            }`}
                          >
                            {Math.round(app.matchScoreSnapshot || 0)}%
                          </span>
                          <div className="w-12 bg-[var(--color-line)] h-1.5 rounded-xs overflow-hidden">
                            <div
                              className="bg-[var(--color-chai)] h-full"
                              style={{ width: `${Math.min(100, app.matchScoreSnapshot || 0)}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Academics */}
                      <td className="p-3 font-mono text-[11px] text-[var(--color-ink)]">
                        <div>
                          {app.studentBranch} • Yr {app.studentYear}
                        </div>
                        <div className="text-[10px] text-[var(--color-ink-muted)]">
                          CGPA: {(app.studentCgpa || 0).toFixed(2)}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="p-3">
                        <div>{getStatusBadge(app.status)}</div>
                        {relatedInterview && (
                          <div className="text-[10px] font-mono text-[var(--color-chai)] mt-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(relatedInterview.scheduledAt).toLocaleDateString('en-IN')} (
                            {relatedInterview.studentStatus})
                          </div>
                        )}
                      </td>

                      {/* Pipeline Action Controls */}
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* 1. Stage: APPLIED -> Shortlist */}
                          {app.status === 'APPLIED' && (
                            <button
                              id={`btn-shortlist-${app.id}`}
                              onClick={() => handleStatusChange(app.id, 'SHORTLISTED')}
                              className="px-2.5 py-1 text-[11px] font-medium bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[var(--color-turmeric)] text-[var(--color-turmeric)] rounded-xs cursor-pointer"
                            >
                              Shortlist
                            </button>
                          )}

                          {/* 2. Stage: SHORTLISTED -> Schedule Interview */}
                          {app.status === 'SHORTLISTED' && (
                            <button
                              id={`btn-schedule-${app.id}`}
                              onClick={() => {
                                setActiveInterviewApp(app);
                                setInterviewForm({
                                  mode: 'ONLINE',
                                  scheduledAt: new Date(Date.now() + 2 * 24 * 3600 * 1000)
                                    .toISOString()
                                    .slice(0, 16),
                                  meetingLinkOrPlace: 'https://meet.google.com/xyz-demo-meet',
                                  notes: 'Technical discussion on React component architecture & state design.',
                                });
                              }}
                              className="px-2.5 py-1 text-[11px] font-medium bg-[var(--color-chai)] text-[var(--color-surface)] rounded-xs cursor-pointer flex items-center gap-1"
                            >
                              <Calendar className="w-3 h-3" />
                              Schedule Interview
                            </button>
                          )}

                          {/* 3. Stage: INTERVIEW -> Select / Offer */}
                          {app.status === 'INTERVIEW' && (
                            <button
                              id={`btn-select-${app.id}`}
                              onClick={() => handleStatusChange(app.id, 'SELECTED')}
                              className="px-2.5 py-1 text-[11px] font-medium bg-[var(--color-leaf)] text-[var(--color-surface)] rounded-xs cursor-pointer flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Extend Offer
                            </button>
                          )}

                          {/* 4. Stage: SELECTED -> Start Internship */}
                          {app.status === 'SELECTED' && (
                            <button
                              id={`btn-start-${app.id}`}
                              onClick={() => handleStatusChange(app.id, 'INTERNSHIP_STARTED')}
                              className="px-2.5 py-1 text-[11px] font-medium bg-[var(--color-leaf)] text-[var(--color-surface)] rounded-xs cursor-pointer"
                            >
                              Commence Internship
                            </button>
                          )}

                          {/* 5. Stage: INTERNSHIP_STARTED -> Mark Completed & Submit Feedback */}
                          {app.status === 'INTERNSHIP_STARTED' && relatedEnrollment && (
                            <button
                              id={`btn-complete-${app.id}`}
                              onClick={() => {
                                handleStatusChange(app.id, 'FEEDBACK_PENDING');
                                setActiveFeedbackEnrollment(relatedEnrollment);
                              }}
                              className="px-2.5 py-1 text-[11px] font-medium bg-[var(--color-turmeric)] text-[var(--color-ink)] rounded-xs cursor-pointer"
                            >
                              Complete & Review
                            </button>
                          )}

                          {/* 6. Stage: FEEDBACK_PENDING -> Open Feedback Form */}
                          {app.status === 'FEEDBACK_PENDING' && relatedEnrollment && (
                            <button
                              id={`btn-feedback-${app.id}`}
                              onClick={() => setActiveFeedbackEnrollment(relatedEnrollment)}
                              className="px-2.5 py-1 text-[11px] font-medium bg-[var(--color-chai)] text-[var(--color-surface)] rounded-xs cursor-pointer flex items-center gap-1"
                            >
                              <Award className="w-3 h-3" />
                              Submit Feedback
                            </button>
                          )}

                          {/* Reject Option (if not already completed/rejected) */}
                          {!['REJECTED', 'WITHDRAWN', 'FEEDBACK_SUBMITTED'].includes(app.status) && (
                            <button
                              onClick={() => {
                                const reason = prompt('Optional constructive rejection note for the candidate:');
                                handleStatusChange(app.id, 'REJECTED', reason || undefined);
                              }}
                              className="px-2 py-1 text-[11px] font-mono text-[var(--color-brick)] hover:underline cursor-pointer"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: SCHEDULE INTERVIEW */}
      {/* ========================================================================= */}
      {activeInterviewApp && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-[var(--color-surface)] border border-[var(--color-line)] max-w-lg w-full p-6 rounded-xs shadow-xl space-y-4">
            <div className="flex justify-between items-start border-b border-[var(--color-line)] pb-3">
              <div>
                <h3 className="text-base font-serif font-medium text-[var(--color-ink)]">
                  Schedule Interview Round
                </h3>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Candidate: {activeInterviewApp.studentName} ({activeInterviewApp.internshipTitle})
                </p>
              </div>
              <button
                onClick={() => setActiveInterviewApp(null)}
                className="text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleScheduleInterview} className="space-y-3">
              <div>
                <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">
                  Interview Mode *
                </label>
                <select
                  value={interviewForm.mode}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, mode: e.target.value as any })
                  }
                  className="w-full p-2 border border-[var(--color-line)] bg-[var(--color-paper)] text-xs text-[var(--color-ink)]"
                >
                  <option value="ONLINE">Online Video Call (Google Meet / Zoom)</option>
                  <option value="ONSITE">Onsite Office Venue</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">
                  Date and Time *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={interviewForm.scheduledAt}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, scheduledAt: e.target.value })
                  }
                  className="w-full p-2 border border-[var(--color-line)] bg-[var(--color-paper)] text-xs text-[var(--color-ink)] font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">
                  {interviewForm.mode === 'ONLINE' ? 'Video Meeting Link *' : 'Office Location Address *'}
                </label>
                <input
                  type="text"
                  required
                  value={interviewForm.meetingLinkOrPlace}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, meetingLinkOrPlace: e.target.value })
                  }
                  placeholder={
                    interviewForm.mode === 'ONLINE'
                      ? 'https://meet.google.com/abc-def-ghi'
                      : 'Tower 4, Level 6, Tech Park, Pune'
                  }
                  className="w-full p-2 border border-[var(--color-line)] bg-[var(--color-paper)] text-xs text-[var(--color-ink)]"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">
                  Notes & Preparation Guidelines for Candidate
                </label>
                <textarea
                  rows={3}
                  value={interviewForm.notes}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, notes: e.target.value })
                  }
                  placeholder="Outline key agenda items, live coding requirements, or portfolio presentation expectation."
                  className="w-full p-2 border border-[var(--color-line)] bg-[var(--color-paper)] text-xs text-[var(--color-ink)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-line)]">
                <Button variant="ghost" onClick={() => setActiveInterviewApp(null)}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit">
                  Dispatch Interview Invitation
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: VERIFIED INTERNSHIP FEEDBACK & CARD ENDORSEMENT */}
      {/* ========================================================================= */}
      {activeFeedbackEnrollment && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto">
          <div className="bg-[var(--color-surface)] border border-[var(--color-line)] max-w-2xl w-full p-6 rounded-xs shadow-xl space-y-4 my-8">
            <div className="flex justify-between items-start border-b border-[var(--color-line)] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-[var(--color-chai)]" />
                  <h3 className="text-base font-serif font-medium text-[var(--color-ink)]">
                    Submit Verified Employer Feedback
                  </h3>
                </div>
                <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                  Intern: {activeFeedbackEnrollment.studentName} • Enrollment ID: {activeFeedbackEnrollment.id}
                </p>
              </div>
              <button
                onClick={() => setActiveFeedbackEnrollment(null)}
                className="text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xs text-xs text-[var(--color-ink-muted)]">
              <strong>Notice:</strong> Submissions are permanently locked 48 hours after posting to maintain academic integrity and trust. Ratings appear on the candidate's verified <strong>Intern Card</strong>.
            </div>

            <form onSubmit={handleSubmitFeedback} className="space-y-4 text-xs">
              {/* 5 Performance Dimensions */}
              <div className="border border-[var(--color-line)] p-3 rounded-xs bg-[var(--color-paper)]/50 space-y-3">
                <span className="font-mono uppercase text-[10px] text-[var(--color-ink-muted)] block">
                  Standardized Performance Dimensions (1 to 5 scale)
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-medium text-[var(--color-ink)] block mb-1">
                      Technical Skills: {feedbackForm.technicalSkills} / 5
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={feedbackForm.technicalSkills}
                      onChange={(e) =>
                        setFeedbackForm({
                          ...feedbackForm,
                          technicalSkills: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[var(--color-chai)]"
                    />
                  </div>

                  <div>
                    <label className="font-medium text-[var(--color-ink)] block mb-1">
                      Communication: {feedbackForm.communication} / 5
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={feedbackForm.communication}
                      onChange={(e) =>
                        setFeedbackForm({
                          ...feedbackForm,
                          communication: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[var(--color-chai)]"
                    />
                  </div>

                  <div>
                    <label className="font-medium text-[var(--color-ink)] block mb-1">
                      Ownership & Reliability: {feedbackForm.ownershipReliability} / 5
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={feedbackForm.ownershipReliability}
                      onChange={(e) =>
                        setFeedbackForm({
                          ...feedbackForm,
                          ownershipReliability: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[var(--color-chai)]"
                    />
                  </div>

                  <div>
                    <label className="font-medium text-[var(--color-ink)] block mb-1">
                      Learning Speed: {feedbackForm.learningSpeed} / 5
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={feedbackForm.learningSpeed}
                      onChange={(e) =>
                        setFeedbackForm({
                          ...feedbackForm,
                          learningSpeed: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[var(--color-chai)]"
                    />
                  </div>

                  <div>
                    <label className="font-medium text-[var(--color-ink)] block mb-1">
                      Professionalism: {feedbackForm.professionalism} / 5
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={feedbackForm.professionalism}
                      onChange={(e) =>
                        setFeedbackForm({
                          ...feedbackForm,
                          professionalism: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[var(--color-chai)]"
                    />
                  </div>
                </div>
              </div>

              {/* Observed Strengths & Improvement */}
              <div>
                <label className="font-mono text-[var(--color-ink-muted)] block mb-1">
                  Key Strengths Observed *
                </label>
                <textarea
                  rows={2}
                  required
                  value={feedbackForm.strengths}
                  onChange={(e) =>
                    setFeedbackForm({ ...feedbackForm, strengths: e.target.value })
                  }
                  className="w-full p-2 border border-[var(--color-line)] bg-[var(--color-paper)] text-[var(--color-ink)]"
                />
              </div>

              <div>
                <label className="font-mono text-[var(--color-ink-muted)] block mb-1">
                  Areas for Future Development *
                </label>
                <textarea
                  rows={2}
                  required
                  value={feedbackForm.areasForImprovement}
                  onChange={(e) =>
                    setFeedbackForm({ ...feedbackForm, areasForImprovement: e.target.value })
                  }
                  className="w-full p-2 border border-[var(--color-line)] bg-[var(--color-paper)] text-[var(--color-ink)]"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="would-host-again"
                  checked={feedbackForm.wouldHostAgain}
                  onChange={(e) =>
                    setFeedbackForm({ ...feedbackForm, wouldHostAgain: e.target.checked })
                  }
                  className="accent-[var(--color-chai)]"
                />
                <label htmlFor="would-host-again" className="font-medium text-[var(--color-ink)]">
                  Our organization would gladly host or hire this candidate again.
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-line)]">
                <Button variant="ghost" onClick={() => setActiveFeedbackEnrollment(null)}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit">
                  Seal & Publish Feedback
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DRAWER / MODAL 3: CANDIDATE INTERN CARD INSPECTOR */}
      {/* ========================================================================= */}
      {inspectingCard && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto">
          <div className="bg-[var(--color-surface)] border border-[var(--color-line)] max-w-3xl w-full p-6 rounded-xs shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-[var(--color-line)] pb-3">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-[var(--color-chai)]" />
                <h3 className="text-base font-serif font-medium text-[var(--color-ink)]">
                  Verified Candidate Intern Card
                </h3>
              </div>
              <button
                onClick={() => setInspectingCard(null)}
                className="text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <InternCard card={inspectingCard} variant="full" />

            <div className="flex justify-end pt-2">
              <Button variant="primary" onClick={() => setInspectingCard(null)}>
                Close Inspector
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
