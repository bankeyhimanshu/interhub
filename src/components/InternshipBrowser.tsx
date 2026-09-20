import React, { useState, useEffect } from 'react';
import { apiClient } from '../lib/api';
import { Internship, Skill, SkillScore, User, Application, MatchEvaluationResult } from '../types';
import {
  Search,
  Filter,
  MapPin,
  Calendar,
  Clock,
  DollarSign,
  CheckCircle2,
  ChevronRight,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  X,
  Send,
} from 'lucide-react';

interface InternshipBrowserProps {
  currentUser: User;
  onSelectSkillForAssessment?: (skillId: string) => void;
  onAppliedSuccess?: () => void;
}

export const InternshipBrowser: React.FC<InternshipBrowserProps> = ({
  currentUser,
  onSelectSkillForAssessment,
  onAppliedSuccess,
}) => {
  const [internships, setInternships] = useState<Internship[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [studentScores, setStudentScores] = useState<SkillScore[]>([]);
  const [selectedInternship, setSelectedInternship] = useState<Internship | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [matchData, setMatchData] = useState<MatchEvaluationResult | null>(null);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [selectedWorkMode, setSelectedWorkMode] = useState<string>('ALL');
  const [selectedCity, setSelectedCity] = useState<string>('ALL');
  const [selectedSkillId, setSelectedSkillId] = useState<string>('ALL');
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);

  // Apply Modal State
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [studentNote, setStudentNote] = useState('');
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);

  const loadData = async () => {
    const [allSkills, scores, myApps] = await Promise.all([
      apiClient.getSkills(),
      apiClient.getSkillScores(currentUser.id),
      apiClient.getStudentApplications(currentUser.id),
    ]);
    setSkills(allSkills);
    setStudentScores(scores);
    setApplications(myApps);

    const list = await apiClient.getInternships({
      search: search.trim() || undefined,
      workMode: selectedWorkMode !== 'ALL' ? selectedWorkMode : undefined,
      city: selectedCity !== 'ALL' ? selectedCity : undefined,
      skillIds: selectedSkillId !== 'ALL' ? [selectedSkillId] : undefined,
    });
    setInternships(list);
    if (list.length > 0 && !selectedInternship) {
      setSelectedInternship(list[0]);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUser.id, search, selectedWorkMode, selectedCity, selectedSkillId]);

  useEffect(() => {
    if (selectedInternship) {
      apiClient
        .getInternshipMatchForStudent(currentUser.id, selectedInternship.id)
        .then((res) => setMatchData(res));
    } else {
      setMatchData(null);
    }
  }, [selectedInternship, currentUser.id]);

  const uniqueCities = Array.from(new Set(internships.map((i) => i.city)));

  const existingApp = selectedInternship
    ? applications.find((a) => a.internshipId === selectedInternship.id)
    : undefined;

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInternship) return;
    setApplyError(null);
    setApplySuccess(null);

    const res = await apiClient.applyForInternship(
      currentUser.id,
      selectedInternship.id,
      studentNote.trim() || undefined
    );

    if (res.success) {
      setApplySuccess('Application submitted successfully! Your verified Intern Card was shared.');
      setIsApplyModalOpen(false);
      setStudentNote('');
      await loadData();
      if (onAppliedSuccess) {
        onAppliedSuccess();
      }
    } else {
      setApplyError(res.error || 'Failed to submit application.');
    }
  };

  return (
    <div id="internship-browser" className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-medium text-[var(--color-ink)]">Browse Internships</h2>
        <p className="text-sm text-[var(--color-ink-muted)] mt-1">
          Explore vetted opportunities with transparent skill expectations. Compare your verified scores directly against role benchmarks.
        </p>
      </div>

      {applySuccess && (
        <div className="p-3 bg-[var(--color-leaf)]/10 border border-[var(--color-leaf)]/20 text-[var(--color-leaf)] text-xs rounded-xs flex items-center justify-between">
          <span>{applySuccess}</span>
          <button onClick={() => setApplySuccess(null)} className="font-mono text-[10px] underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Mobile Filter Toggle */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3 top-3" />
          <input
            id="input-internship-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by role title, enterprise name, or skill keywords..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] focus:border-[var(--color-chai)] focus:outline-none rounded-xs"
          />
        </div>
        <button
          onClick={() => setIsDrawerOpen(!isDrawerOpen)}
          className="lg:hidden px-3 py-2 border border-[var(--color-line)] text-xs font-mono flex items-center gap-1.5 text-[var(--color-ink)] bg-[var(--color-surface)]"
        >
          <Filter className="w-3.5 h-3.5" />
          Filters
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar Filters */}
        <div className={`lg:col-span-3 space-y-6 ${isDrawerOpen ? 'block' : 'hidden lg:block'}`}>
          <div className="bg-[var(--color-surface)] border border-[var(--color-line)] p-4 rounded-xs shadow-2xs space-y-4">
            <div className="flex justify-between items-center border-b border-[var(--color-line)] pb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">Filters</span>
              <button
                onClick={() => {
                  setSearch('');
                  setSelectedWorkMode('ALL');
                  setSelectedCity('ALL');
                  setSelectedSkillId('ALL');
                }}
                className="text-[10px] font-mono text-[var(--color-chai)] hover:underline cursor-pointer"
              >
                Reset All
              </button>
            </div>

            {/* Work Mode */}
            <div>
              <label className="text-[11px] font-mono text-[var(--color-ink-muted)] block mb-1">Work Mode</label>
              <select
                value={selectedWorkMode}
                onChange={(e) => setSelectedWorkMode(e.target.value)}
                className="w-full p-2 border border-[var(--color-line)] bg-[var(--color-paper)] text-xs text-[var(--color-ink)] font-mono"
              >
                <option value="ALL">All Modes</option>
                <option value="ONSITE">Onsite</option>
                <option value="HYBRID">Hybrid</option>
                <option value="REMOTE">Remote</option>
              </select>
            </div>

            {/* City */}
            <div>
              <label className="text-[11px] font-mono text-[var(--color-ink-muted)] block mb-1">Location</label>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full p-2 border border-[var(--color-line)] bg-[var(--color-paper)] text-xs text-[var(--color-ink)] font-mono"
              >
                <option value="ALL">All Cities</option>
                {uniqueCities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            {/* Skill */}
            <div>
              <label className="text-[11px] font-mono text-[var(--color-ink-muted)] block mb-1">Required Skill</label>
              <select
                value={selectedSkillId}
                onChange={(e) => setSelectedSkillId(e.target.value)}
                className="w-full p-2 border border-[var(--color-line)] bg-[var(--color-paper)] text-xs text-[var(--color-ink)] font-mono"
              >
                <option value="ALL">All Skills</option>
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.domain})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Center: Internship List */}
        <div className="lg:col-span-4 space-y-3">
          {internships.length === 0 ? (
            <div className="p-8 text-center bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs text-xs text-[var(--color-ink-muted)]">
              No matching postings found. Try adjusting your search query or filters.
            </div>
          ) : (
            internships.map((item) => {
              const isSelected = selectedInternship?.id === item.id;
              const hasApplied = applications.some((a) => a.internshipId === item.id);

              return (
                <div
                  key={item.id}
                  id={`internship-card-${item.id}`}
                  onClick={() => setSelectedInternship(item)}
                  className={`p-4 border rounded-xs transition-all cursor-pointer bg-[var(--color-surface)] ${
                    isSelected
                      ? 'border-[var(--color-chai)] shadow-xs ring-1 ring-[var(--color-chai)]/20'
                      : 'border-[var(--color-line)] hover:border-[var(--color-ink-muted)]'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 mb-1">
                    <h4 className="text-sm font-medium text-[var(--color-ink)] leading-snug">{item.title}</h4>
                    {hasApplied && (
                      <span className="px-1.5 py-0.5 bg-[var(--color-leaf)]/10 text-[var(--color-leaf)] text-[10px] font-mono rounded-xs flex-shrink-0">
                        Applied ✓
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[var(--color-ink-muted)] font-serif">{item.companyName}</p>

                  <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-mono text-[var(--color-ink-muted)]">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {item.city} ({item.workMode})
                    </span>
                    <span className="flex items-center gap-1">
                      <DollarSign className="w-3 h-3" />
                      {item.isUnpaid
                        ? 'Unpaid'
                        : `₹${(item.stipendMinInr / 1000).toFixed(0)}k - ₹${(item.stipendMaxInr / 1000).toFixed(0)}k/mo`}
                    </span>
                  </div>

                  {/* Skills badges preview */}
                  <div className="mt-3 flex flex-wrap gap-1">
                    {item.skills.slice(0, 3).map((sk) => (
                      <span
                        key={sk.skillId}
                        className="px-1.5 py-0.5 bg-[var(--color-paper)] border border-[var(--color-line)] text-[10px] text-[var(--color-ink)] font-mono rounded-xs"
                      >
                        {sk.skillName} ({sk.minimumLevel})
                      </span>
                    ))}
                    {item.skills.length > 3 && (
                      <span className="text-[10px] text-[var(--color-ink-muted)] font-mono self-center">
                        +{item.skills.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Detail Pane */}
        <div className="lg:col-span-5">
          {selectedInternship ? (
            <div className="bg-[var(--color-surface)] border border-[var(--color-line)] p-6 rounded-xs shadow-2xs space-y-6">
              {/* Header */}
              <div className="border-b border-[var(--color-line)] pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-serif font-medium text-[var(--color-ink)]">
                      {selectedInternship.title}
                    </h3>
                    <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                      {selectedInternship.companyName} • {selectedInternship.city} ({selectedInternship.workMode})
                    </p>
                  </div>
                  <span className="px-2 py-0.5 bg-[var(--color-leaf)]/10 text-[var(--color-leaf)] border border-[var(--color-leaf)]/20 text-[10px] font-mono rounded-xs">
                    {selectedInternship.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-4 text-xs font-mono text-[var(--color-ink)]">
                  <div>
                    <span className="text-[10px] uppercase text-[var(--color-ink-muted)] block">Duration</span>
                    {selectedInternship.durationWeeks} weeks
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-[var(--color-ink-muted)] block">Monthly Stipend</span>
                    {selectedInternship.isUnpaid
                      ? 'Unpaid'
                      : `₹${selectedInternship.stipendMinInr.toLocaleString()} - ₹${selectedInternship.stipendMaxInr.toLocaleString()}`}
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-[var(--color-ink-muted)] block">Openings</span>
                    {selectedInternship.openings} slots
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-[var(--color-ink-muted)] block">Deadline</span>
                    {new Date(selectedInternship.applicationDeadline).toLocaleDateString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Match Fit Score & Hard Eligibility Check */}
              {matchData && (
                <div className="p-3.5 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xs space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">
                      Your Compatibility Fit
                    </span>
                    <span className="text-sm font-mono font-semibold text-[var(--color-chai)]">
                      {Math.round(matchData.matchScore)}% Fit
                    </span>
                  </div>

                  {/* Eligibility check alerts */}
                  {matchData.eligibility?.eligible ? (
                    <div className="flex items-center gap-1.5 text-xs text-[var(--color-leaf)]">
                      <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>You meet all hard eligibility filters (Branch, Year, CGPA, Verification).</span>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-[var(--color-brick)]">
                        <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>Eligibility issues detected:</span>
                      </div>
                      <ul className="text-[11px] text-[var(--color-brick)] list-disc pl-5 font-mono">
                        {matchData.eligibility?.failedReasons?.map((err: string, idx: number) => (
                          <li key={idx}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* About Role & Responsibilities */}
              <div className="space-y-2 text-xs">
                <span className="text-[10px] font-mono uppercase text-[var(--color-ink-muted)]">About the Role</span>
                <p className="text-[var(--color-ink)] leading-relaxed">{selectedInternship.description}</p>
                {selectedInternship.responsibilities.length > 0 && (
                  <div className="pt-2">
                    <span className="text-[10px] font-mono uppercase text-[var(--color-ink-muted)] block mb-1">
                      Key Responsibilities
                    </span>
                    <ul className="space-y-1 text-[var(--color-ink)] list-disc pl-4 leading-relaxed">
                      {selectedInternship.responsibilities.map((r, idx) => (
                        <li key={idx}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Skill Requirements vs Student Current Score */}
              <div className="border-t border-[var(--color-line)] pt-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">
                    Skill Benchmarks
                  </span>
                  <span className="text-[10px] font-mono text-[var(--color-ink-muted)]">Your Score</span>
                </div>

                <div className="space-y-2">
                  {selectedInternship.skills.map((req) => {
                    const studentScore = studentScores.find((s) => s.skillId === req.skillId);
                    const meetsBenchmark = studentScore ? studentScore.score >= req.minimumLevel : false;

                    return (
                      <div
                        key={req.skillId}
                        className="p-2.5 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xs flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-[var(--color-ink)]">{req.skillName}</span>
                            {req.isRequired && (
                              <span className="text-[10px] text-[var(--color-chai)] font-mono">• Required</span>
                            )}
                          </div>
                          <span className="text-[10px] font-mono text-[var(--color-ink-muted)]">
                            Target Benchmark: {req.minimumLevel}/100
                          </span>
                        </div>

                        <div>
                          {studentScore ? (
                            <div className="text-right">
                              <span
                                className={`font-mono font-medium ${
                                  meetsBenchmark ? 'text-[var(--color-leaf)]' : 'text-[var(--color-turmeric)]'
                                }`}
                              >
                                {studentScore.score}/100
                              </span>
                              <span className="text-[10px] block font-mono text-[var(--color-ink-muted)]">
                                {meetsBenchmark ? 'Meets req.' : 'Below benchmark'}
                              </span>
                            </div>
                          ) : (
                            <div className="text-right">
                              <span className="text-[10px] font-mono text-[var(--color-ink-muted)] block">
                                Not assessed
                              </span>
                              {onSelectSkillForAssessment && (
                                <button
                                  onClick={() => onSelectSkillForAssessment(req.skillId)}
                                  className="text-[10px] font-mono text-[var(--color-chai)] underline cursor-pointer"
                                >
                                  Take test →
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action */}
              <div className="pt-4 border-t border-[var(--color-line)]">
                {existingApp ? (
                  <div className="p-3 bg-[var(--color-leaf)]/10 border border-[var(--color-leaf)]/20 rounded-xs text-xs text-[var(--color-leaf)] flex justify-between items-center">
                    <div>
                      <span className="font-semibold block">Application Active</span>
                      <span className="text-[11px]">
                        Status: <strong>{existingApp.status}</strong> • Applied on{' '}
                        {new Date(existingApp.appliedAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="p-3 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xs text-xs text-[var(--color-ink-muted)] mb-3">
                      Applying shares your verified <strong>Intern Card</strong> (academics + scores) directly with{' '}
                      {selectedInternship.companyName}.
                    </div>
                    <button
                      id="btn-apply-internship"
                      onClick={() => {
                        setApplyError(null);
                        setIsApplyModalOpen(true);
                      }}
                      className="w-full py-2.5 bg-[var(--color-chai)] text-[var(--color-surface)] text-xs font-medium rounded-xs hover:bg-opacity-90 transition-colors cursor-pointer"
                    >
                      Apply with Verified Intern Card
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs text-xs text-[var(--color-ink-muted)]">
              Select an internship to view verified requirements and job details.
            </div>
          )}
        </div>
      </div>

      {/* Apply Confirmation Modal */}
      {isApplyModalOpen && selectedInternship && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-[var(--color-surface)] border border-[var(--color-line)] max-w-md w-full p-6 rounded-xs shadow-xl space-y-4">
            <div className="flex justify-between items-start border-b border-[var(--color-line)] pb-3">
              <div>
                <h3 className="text-base font-serif font-medium text-[var(--color-ink)]">
                  Submit Application
                </h3>
                <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                  Role: {selectedInternship.title} at {selectedInternship.companyName}
                </p>
              </div>
              <button
                onClick={() => setIsApplyModalOpen(false)}
                className="text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {applyError && (
              <div className="p-2.5 bg-[var(--color-brick)]/10 border border-[var(--color-brick)]/20 text-[var(--color-brick)] text-xs rounded-xs">
                {applyError}
              </div>
            )}

            <form onSubmit={handleApply} className="space-y-3">
              <div>
                <label className="text-xs font-mono text-[var(--color-ink-muted)] block mb-1">
                  Cover Note / Pitch (Optional)
                </label>
                <textarea
                  rows={3}
                  value={studentNote}
                  onChange={(e) => setStudentNote(e.target.value)}
                  placeholder="Highlight your passion for this company's products, relevant projects, or upcoming availability..."
                  className="w-full p-2.5 border border-[var(--color-line)] text-xs text-[var(--color-ink)] bg-[var(--color-paper)] focus:outline-none focus:border-[var(--color-chai)]"
                />
              </div>

              <div className="p-2.5 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xs text-[11px] text-[var(--color-ink-muted)] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--color-leaf)] flex-shrink-0 mt-0.5" />
                <span>
                  Your application will include your cryptographically hashed Intern Card payload, verified
                  academic record, and verified skill scores.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-line)]">
                <button
                  type="button"
                  onClick={() => setIsApplyModalOpen(false)}
                  className="px-3 py-1.5 border border-[var(--color-line)] text-xs rounded-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[var(--color-chai)] text-[var(--color-surface)] text-xs font-medium rounded-xs hover:opacity-90 flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3 h-3" />
                  Confirm & Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
