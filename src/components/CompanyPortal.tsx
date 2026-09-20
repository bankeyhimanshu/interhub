import React, { useState, useEffect } from 'react';
import { apiClient } from '../lib/api';
import { User, Company, Internship, Skill } from '../types';
import { Building2, Plus, CheckCircle2, Clock, XCircle, AlertCircle, Eye, FileText, MapPin, Calendar, Users, Briefcase } from 'lucide-react';
import { CompanyPipelineView } from './CompanyPipelineView';

interface CompanyPortalProps {
  currentUser: User;
  initialTab?: 'dashboard' | 'pipeline' | 'new_posting' | 'profile';
}

export const CompanyPortal: React.FC<CompanyPortalProps> = ({ currentUser, initialTab = 'dashboard' }) => {
  const [company, setCompany] = useState<Company | null>(null);
  const [postings, setPostings] = useState<Internship[]>([]);
  const [skillsTaxonomy, setSkillsTaxonomy] = useState<Skill[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'pipeline' | 'new_posting' | 'profile'>(initialTab);
  const [pipelinePostingFilter, setPipelinePostingFilter] = useState<string>('ALL');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  // New posting form state with autosave support
  const [postingForm, setPostingForm] = useState({
    title: '',
    description: '',
    responsibilities: '',
    workMode: 'HYBRID' as 'ONSITE' | 'REMOTE' | 'HYBRID',
    city: 'Pune',
    durationWeeks: 16,
    startDate: '',
    stipendMinInr: 20000,
    stipendMaxInr: 25000,
    isUnpaid: false,
    openings: 2,
    applicationDeadline: '',
    allowedBranches: ['Computer Engineering', 'Information Technology'],
    minimumYear: 3,
    minimumCgpa: 7.0,
    requiresVerification: true,
    skills: [
      { skillId: 'sk-js', skillName: 'JavaScript', minimumLevel: 70, weight: 5, isRequired: true },
      { skillId: 'sk-react', skillName: 'React', minimumLevel: 65, weight: 4, isRequired: true },
    ],
  });

  const loadData = async () => {
    const [cList, sList] = await Promise.all([
      apiClient.getCompanies(),
      apiClient.getSkills(),
    ]);
    setSkillsTaxonomy(sList);

    const comp = cList.find((c) => c.representativeUserId === currentUser.id) || cList[0];
    if (comp) {
      setCompany(comp);
      const myPostings = await apiClient.getCompanyPostings(comp.id);
      setPostings(myPostings);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUser]);

  const handlePublishPosting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    setErrorMsg('');
    setSuccessMsg('');

    if (company.verificationStatus !== 'VERIFIED') {
      setErrorMsg('Your enterprise account is not yet verified by Super Admin. You cannot publish postings.');
      return;
    }

    const payload = {
      title: postingForm.title.trim(),
      description: postingForm.description.trim(),
      responsibilities: postingForm.responsibilities.split('\n').filter((l) => l.trim().length > 0),
      workMode: postingForm.workMode,
      city: postingForm.city.trim(),
      durationWeeks: Number(postingForm.durationWeeks),
      startDate: postingForm.startDate,
      stipendMinInr: postingForm.isUnpaid ? 0 : Number(postingForm.stipendMinInr),
      stipendMaxInr: postingForm.isUnpaid ? 0 : Number(postingForm.stipendMaxInr),
      isUnpaid: postingForm.isUnpaid,
      openings: Number(postingForm.openings),
      applicationDeadline: postingForm.applicationDeadline,
      allowedBranches: postingForm.allowedBranches,
      minimumYear: Number(postingForm.minimumYear),
      minimumCgpa: Number(postingForm.minimumCgpa) || undefined,
      requiresVerification: postingForm.requiresVerification,
      status: 'APPLICATION_OPEN' as const,
      skills: postingForm.skills,
    };

    const res = await apiClient.createInternshipPosting(company.id, payload);
    if (!res.success) {
      setErrorMsg(res.error || 'Failed to publish internship.');
      return;
    }

    setSuccessMsg('Internship posting published successfully and is now open for students!');
    setActiveTab('dashboard');
    loadData();
  };

  const handleClosePosting = async (internshipId: string) => {
    await apiClient.updateInternshipStatus(internshipId, 'CLOSED');
    loadData();
  };

  if (!company) {
    return (
      <div className="p-8 text-center text-sm text-[var(--color-ink-muted)]">
        Loading enterprise workspace...
      </div>
    );
  }

  const isVerified = company.verificationStatus === 'VERIFIED';
  const isPending = company.verificationStatus === 'PENDING';
  const isRejected = company.verificationStatus === 'REJECTED';
  const isSuspended = company.verificationStatus === 'SUSPENDED';

  return (
    <div id="company-portal" className="space-y-6">
      {/* Verification Status Banner */}
      {isPending && (
        <div className="p-4 bg-[var(--color-turmeric)]/10 border border-[var(--color-turmeric)]/30 rounded-xs flex items-start gap-3">
          <Clock className="w-5 h-5 text-[var(--color-turmeric)] flex-shrink-0 mt-0.5" />
          <div className="text-xs text-[var(--color-ink)]">
            <span className="font-medium text-sm block">Company Verification Under Review</span>
            Super Admins are verifying your corporate filings (work email domain, GSTIN/CIN). You can explore the portal and draft postings, but postings cannot be published until verified.
          </div>
        </div>
      )}

      {isSuspended && (
        <div className="p-4 bg-[var(--color-brick)]/10 border border-[var(--color-brick)]/30 rounded-xs flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[var(--color-brick)] flex-shrink-0 mt-0.5" />
          <div className="text-xs text-[var(--color-ink)]">
            <span className="font-medium text-sm block">Company Suspended</span>
            This company profile has been suspended by the platform administrator. All active postings have been temporarily closed.
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[var(--color-line)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-serif font-medium text-[var(--color-ink)]">{company.name}</h1>
            {isVerified && (
              <span className="px-2 py-0.5 bg-[var(--color-leaf)]/10 border border-[var(--color-leaf)]/20 text-[var(--color-leaf)] text-xs font-mono rounded-xs">
                Verified Enterprise
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--color-ink-muted)] mt-1">
            {company.industry} • {company.city} • Domain: {company.workEmailDomain}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            id="tab-btn-dashboard"
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1.5 text-xs font-medium border rounded-xs transition-colors cursor-pointer ${
              activeTab === 'dashboard'
                ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-surface)]'
                : 'border-[var(--color-line)] text-[var(--color-ink)] hover:bg-[var(--color-paper)]'
            }`}
          >
            Postings ({postings.length})
          </button>
          <button
            id="tab-btn-pipeline"
            onClick={() => {
              setPipelinePostingFilter('ALL');
              setActiveTab('pipeline');
            }}
            className={`px-3 py-1.5 text-xs font-medium border rounded-xs transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'pipeline'
                ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-surface)]'
                : 'border-[var(--color-line)] text-[var(--color-ink)] hover:bg-[var(--color-paper)]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Applicant Pipeline
          </button>
          <button
            id="tab-btn-new-posting"
            onClick={() => setActiveTab('new_posting')}
            disabled={!isVerified}
            className={`px-3 py-1.5 text-xs font-medium border rounded-xs transition-colors flex items-center gap-1.5 cursor-pointer ${
              !isVerified
                ? 'opacity-40 cursor-not-allowed border-[var(--color-line)] text-[var(--color-ink-muted)]'
                : activeTab === 'new_posting'
                ? 'border-[var(--color-chai)] bg-[var(--color-chai)] text-[var(--color-surface)]'
                : 'border-[var(--color-chai)] text-[var(--color-chai)] hover:bg-[var(--color-chai)]/10'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            New Internship
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-[var(--color-brick)]/10 border border-[var(--color-brick)]/20 text-[var(--color-brick)] text-xs rounded-xs">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="p-3 bg-[var(--color-leaf)]/10 border border-[var(--color-leaf)]/20 text-[var(--color-leaf)] text-xs rounded-xs">
          {successMsg}
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 1: POSTINGS DASHBOARD */}
      {/* ========================================== */}
      {activeTab === 'dashboard' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">Active & Closed Postings</h3>
            <span className="text-xs text-[var(--color-ink-muted)] font-mono">{postings.length} total roles</span>
          </div>

          {postings.length === 0 ? (
            <div className="p-12 text-center bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs space-y-3">
              <Briefcase className="w-8 h-8 text-[var(--color-ink-muted)] mx-auto" />
              <p className="text-sm text-[var(--color-ink)] font-serif">No internships posted yet</p>
              <p className="text-xs text-[var(--color-ink-muted)] max-w-sm mx-auto">
                Post an opportunity specifying required verified skill thresholds and view vetted student Intern Cards.
              </p>
              {isVerified && (
                <button
                  onClick={() => setActiveTab('new_posting')}
                  className="mt-2 px-4 py-2 bg-[var(--color-chai)] text-[var(--color-surface)] text-xs font-medium rounded-xs cursor-pointer"
                >
                  Create First Posting →
                </button>
              )}
            </div>
          ) : (
            <div className="border border-[var(--color-line)] bg-[var(--color-surface)] rounded-xs overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--color-line)] bg-[var(--color-paper)]/50 font-mono text-[var(--color-ink-muted)]">
                    <th className="p-3">Title & Mode</th>
                    <th className="p-3">Stipend (INR/mo)</th>
                    <th className="p-3">Openings</th>
                    <th className="p-3">Deadline</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Applicants</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-line)]">
                  {postings.map((p) => (
                    <tr key={p.id} className="hover:bg-[var(--color-paper)]/40 transition-colors">
                      <td className="p-3">
                        <span className="font-medium text-[var(--color-ink)] block">{p.title}</span>
                        <span className="text-[10px] text-[var(--color-ink-muted)] font-mono">{p.workMode} • {p.city}</span>
                      </td>
                      <td className="p-3 font-mono">
                        {p.isUnpaid ? 'Unpaid' : `₹${p.stipendMinInr.toLocaleString()} - ₹${p.stipendMaxInr.toLocaleString()}`}
                      </td>
                      <td className="p-3 font-mono">{p.openings}</td>
                      <td className="p-3 font-mono text-[var(--color-ink-muted)]">
                        {new Date(p.applicationDeadline).toLocaleDateString('en-IN')}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 text-[10px] font-mono rounded-xs ${
                          p.status === 'APPLICATION_OPEN'
                            ? 'bg-[var(--color-leaf)]/10 text-[var(--color-leaf)]'
                            : 'bg-[var(--color-paper)] text-[var(--color-ink-muted)]'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="p-3 font-mono">
                        <button
                          onClick={() => {
                            setPipelinePostingFilter(p.id);
                            setActiveTab('pipeline');
                          }}
                          className="text-[var(--color-chai)] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Users className="w-3 h-3" />
                          <span>{p.applicantsCount || 0} applied</span>
                        </button>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setPipelinePostingFilter(p.id);
                              setActiveTab('pipeline');
                            }}
                            className="text-[11px] font-medium text-[var(--color-ink)] hover:text-[var(--color-chai)] cursor-pointer"
                          >
                            Review Applicants →
                          </button>
                          {p.status === 'APPLICATION_OPEN' && (
                            <button
                              id={`btn-close-${p.id}`}
                              onClick={() => handleClosePosting(p.id)}
                              className="text-[11px] text-[var(--color-brick)] hover:underline font-mono cursor-pointer"
                            >
                              Close
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* TAB: APPLICANT PIPELINE & INTERVIEWS */}
      {/* ========================================== */}
      {activeTab === 'pipeline' && company && (
        <CompanyPipelineView
          currentUser={currentUser}
          company={company}
          postings={postings}
          preselectedPostingId={pipelinePostingFilter}
        />
      )}

      {/* ========================================== */}
      {/* TAB 2: NEW POSTING FORM & LIVE PREVIEW */}
      {/* ========================================== */}
      {activeTab === 'new_posting' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Input Form */}
          <form onSubmit={handlePublishPosting} className="bg-[var(--color-surface)] border border-[var(--color-line)] p-6 rounded-md shadow-xs space-y-4">
            <h3 className="text-lg font-serif font-medium text-[var(--color-ink)] border-b border-[var(--color-line)] pb-3">
              Create Internship Posting
            </h3>

            <div>
              <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">Role Title *</label>
              <input
                id="post-title"
                type="text"
                required
                value={postingForm.title}
                onChange={(e) => setPostingForm({ ...postingForm, title: e.target.value })}
                placeholder="e.g. Full Stack Engineering Intern (React/Node)"
                className="w-full p-2.5 border border-[var(--color-line)] text-xs text-[var(--color-ink)] bg-[var(--color-surface)] focus:border-[var(--color-chai)] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">Work Mode</label>
                <select
                  id="post-work-mode"
                  value={postingForm.workMode}
                  onChange={(e) => setPostingForm({ ...postingForm, workMode: e.target.value as any })}
                  className="w-full p-2.5 border border-[var(--color-line)] text-xs text-[var(--color-ink)] bg-[var(--color-surface)]"
                >
                  <option value="HYBRID">Hybrid</option>
                  <option value="ONSITE">Onsite</option>
                  <option value="REMOTE">Remote</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">City Location</label>
                <input
                  id="post-city"
                  type="text"
                  value={postingForm.city}
                  onChange={(e) => setPostingForm({ ...postingForm, city: e.target.value })}
                  className="w-full p-2.5 border border-[var(--color-line)] text-xs text-[var(--color-ink)] bg-[var(--color-surface)]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">About the Role</label>
              <textarea
                id="post-description"
                rows={3}
                required
                value={postingForm.description}
                onChange={(e) => setPostingForm({ ...postingForm, description: e.target.value })}
                placeholder="Overview of project focus and day-to-day impact..."
                className="w-full p-2.5 border border-[var(--color-line)] text-xs text-[var(--color-ink)] bg-[var(--color-surface)]"
              />
            </div>

            <div>
              <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">Key Responsibilities (one per line)</label>
              <textarea
                id="post-responsibilities"
                rows={3}
                value={postingForm.responsibilities}
                onChange={(e) => setPostingForm({ ...postingForm, responsibilities: e.target.value })}
                placeholder="Build robust React dashboard interfaces&#10;Write unit and integration tests&#10;Collaborate with product designers"
                className="w-full p-2.5 border border-[var(--color-line)] text-xs text-[var(--color-ink)] bg-[var(--color-surface)]"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">Duration (Wks)</label>
                <input
                  id="post-duration"
                  type="number"
                  min={4}
                  max={52}
                  value={postingForm.durationWeeks}
                  onChange={(e) => setPostingForm({ ...postingForm, durationWeeks: Number(e.target.value) })}
                  className="w-full p-2.5 border border-[var(--color-line)] text-xs font-mono text-[var(--color-ink)] bg-[var(--color-surface)]"
                />
              </div>
              <div>
                <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">Openings *</label>
                <input
                  id="post-openings"
                  type="number"
                  min={1}
                  required
                  value={postingForm.openings}
                  onChange={(e) => setPostingForm({ ...postingForm, openings: Number(e.target.value) })}
                  className="w-full p-2.5 border border-[var(--color-line)] text-xs font-mono text-[var(--color-ink)] bg-[var(--color-surface)]"
                />
              </div>
              <div>
                <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">Min. Year</label>
                <input
                  id="post-min-year"
                  type="number"
                  min={1}
                  max={4}
                  value={postingForm.minimumYear}
                  onChange={(e) => setPostingForm({ ...postingForm, minimumYear: Number(e.target.value) })}
                  className="w-full p-2.5 border border-[var(--color-line)] text-xs font-mono text-[var(--color-ink)] bg-[var(--color-surface)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">Application Deadline *</label>
                <input
                  id="post-deadline"
                  type="date"
                  required
                  value={postingForm.applicationDeadline}
                  onChange={(e) => setPostingForm({ ...postingForm, applicationDeadline: e.target.value })}
                  className="w-full p-2.5 border border-[var(--color-line)] text-xs font-mono text-[var(--color-ink)] bg-[var(--color-surface)]"
                />
              </div>
              <div>
                <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">Internship Start Date *</label>
                <input
                  id="post-start-date"
                  type="date"
                  required
                  value={postingForm.startDate}
                  onChange={(e) => setPostingForm({ ...postingForm, startDate: e.target.value })}
                  className="w-full p-2.5 border border-[var(--color-line)] text-xs font-mono text-[var(--color-ink)] bg-[var(--color-surface)]"
                />
              </div>
            </div>

            {/* Stipend Inputs */}
            <div className="border-t border-[var(--color-line)] pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-[var(--color-ink-muted)]">Monthly Stipend (INR)</span>
                <label className="flex items-center gap-2 text-xs font-mono text-[var(--color-ink-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={postingForm.isUnpaid}
                    onChange={(e) => setPostingForm({ ...postingForm, isUnpaid: e.target.checked })}
                    className="accent-[var(--color-chai)]"
                  />
                  Unpaid (Academic credit only)
                </label>
              </div>

              {!postingForm.isUnpaid && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <input
                      id="post-stipend-min"
                      type="number"
                      placeholder="Min (e.g. 20000)"
                      value={postingForm.stipendMinInr}
                      onChange={(e) => setPostingForm({ ...postingForm, stipendMinInr: Number(e.target.value) })}
                      className="w-full p-2.5 border border-[var(--color-line)] text-xs font-mono text-[var(--color-ink)] bg-[var(--color-surface)]"
                    />
                  </div>
                  <div>
                    <input
                      id="post-stipend-max"
                      type="number"
                      placeholder="Max (e.g. 25000)"
                      value={postingForm.stipendMaxInr}
                      onChange={(e) => setPostingForm({ ...postingForm, stipendMaxInr: Number(e.target.value) })}
                      className="w-full p-2.5 border border-[var(--color-line)] text-xs font-mono text-[var(--color-ink)] bg-[var(--color-surface)]"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[var(--color-line)] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className="px-4 py-2 border border-[var(--color-line)] text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-paper)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="btn-publish-posting"
                type="submit"
                className="px-5 py-2 bg-[var(--color-chai)] text-[var(--color-surface)] text-xs font-medium hover:bg-opacity-90 transition-colors cursor-pointer"
              >
                Publish Posting
              </button>
            </div>
          </form>

          {/* Right: Live Preview */}
          <div className="space-y-3">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)] flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" />
              Live Candidate View Preview
            </span>

            <div className="bg-[var(--color-surface)] border-2 border-[var(--color-line)] p-6 rounded-sm shadow-xs space-y-4">
              <div className="border-b border-[var(--color-line)] pb-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-xl font-serif font-medium text-[var(--color-ink)]">
                      {postingForm.title || 'Untitled Internship Role'}
                    </h3>
                    <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                      {company.name} • {postingForm.workMode} ({postingForm.city})
                    </p>
                  </div>
                  <span className="text-xs font-mono font-medium text-[var(--color-leaf)] bg-[var(--color-leaf)]/10 px-2 py-0.5 rounded-xs">
                    {company.verificationStatus === 'VERIFIED' ? 'Verified Enterprise' : 'Verification Pending'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                <div className="p-2.5 bg-[var(--color-paper)] rounded-xs">
                  <span className="text-[var(--color-ink-muted)] block text-[10px]">Stipend</span>
                  <span className="font-medium text-[var(--color-ink)]">
                    {postingForm.isUnpaid ? 'Unpaid' : `₹${postingForm.stipendMinInr.toLocaleString()}/mo`}
                  </span>
                </div>
                <div className="p-2.5 bg-[var(--color-paper)] rounded-xs">
                  <span className="text-[var(--color-ink-muted)] block text-[10px]">Duration</span>
                  <span className="font-medium text-[var(--color-ink)]">{postingForm.durationWeeks} Wks</span>
                </div>
                <div className="p-2.5 bg-[var(--color-paper)] rounded-xs">
                  <span className="text-[var(--color-ink-muted)] block text-[10px]">Openings</span>
                  <span className="font-medium text-[var(--color-ink)]">{postingForm.openings}</span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-[var(--color-ink-muted)]">About the Role</span>
                <p className="text-xs text-[var(--color-ink)] leading-relaxed">
                  {postingForm.description || 'Provide a description of your internship to show candidates here...'}
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-mono uppercase text-[var(--color-ink-muted)]">Target Skill Benchmarks</span>
                <div className="flex flex-wrap gap-1.5">
                  {postingForm.skills.map((s) => (
                    <span key={s.skillId} className="px-2 py-1 bg-[var(--color-paper)] border border-[var(--color-line)] text-[11px] font-mono text-[var(--color-ink)] rounded-xs">
                      {s.skillName}: min {s.minimumLevel}/100 {s.isRequired && '• Required'}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
