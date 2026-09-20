import React, { useState } from 'react';
import { InternCard as InternCardType, SkillScore } from '../types';
import { ShieldCheck, Clock, AlertTriangle, Printer, Sparkles, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

interface InternCardProps {
  card: InternCardType;
  variant?: 'full' | 'compact';
  onTakeAssessment?: () => void;
  onGoToVerification?: () => void;
}

export const InternCard: React.FC<InternCardProps> = ({
  card,
  variant = 'full',
  onTakeAssessment,
  onGoToVerification,
}) => {
  const [expandedSkillId, setExpandedSkillId] = useState<string | null>(null);

  const isVerified = card.verificationStatus === 'VERIFIED';
  const isPending = card.verificationStatus === 'PENDING';
  const isRejected = card.verificationStatus === 'REJECTED';

  const handlePrint = () => {
    window.print();
  };

  // ==========================================
  // COMPACT VARIANT (For Applicant lists / summary)
  // ==========================================
  if (variant === 'compact') {
    return (
      <div id={`intern-card-compact-${card.studentId}`} className="border border-[var(--color-line)] bg-[var(--color-surface)] p-4 rounded-xs shadow-2xs hover:border-[var(--color-ink-muted)] transition-colors">
        <div className="flex items-start justify-between">
          <div>
            <h4 className="font-serif font-medium text-base text-[var(--color-ink)]">{card.studentName}</h4>
            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
              {card.course}, {card.branch} • {card.collegeName}
            </p>
          </div>
          {isVerified ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-mono bg-[var(--color-leaf)]/10 text-[var(--color-leaf)] border border-[var(--color-leaf)]/20 rounded-xs">
              <ShieldCheck className="w-3 h-3" />
              Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-mono bg-[var(--color-paper)] text-[var(--color-ink-muted)] border border-[var(--color-line)] rounded-xs">
              {card.unverifiedReason || 'Unverified'}
            </span>
          )}
        </div>

        <div className="mt-3 pt-3 border-t border-[var(--color-line)] flex items-center justify-between text-xs font-mono">
          <span className="text-[var(--color-ink-muted)]">{card.skillsAssessedCount} skill{card.skillsAssessedCount === 1 ? '' : 's'} assessed</span>
          <div className="text-[var(--color-ink)] font-medium">
            Overall: <span className="text-[var(--color-chai)]">{card.overallScore !== null ? `${card.overallScore}/100` : '—'}</span>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // FULL SIGNATURE OBJECT VARIANT
  // ==========================================
  return (
    <div id="intern-card-full-container" className="space-y-6">
      {/* Print / Action bar */}
      <div className="flex justify-between items-center no-print">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-muted)]">Verified Talent Artifact</span>
          <h2 className="text-xl font-serif font-medium text-[var(--color-ink)]">The Intern Card</h2>
        </div>
        <button
          id="btn-print-card"
          onClick={handlePrint}
          className="flex items-center gap-2 px-3 py-1.5 border border-[var(--color-line)] text-xs font-mono text-[var(--color-ink)] hover:bg-[var(--color-paper)] transition-colors cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          Print / Export PDF
        </button>
      </div>

      {/* The Physical Card Object */}
      <div
        id="intern-card-object"
        className="bg-[var(--color-surface)] border-2 border-[var(--color-line)] p-8 sm:p-10 rounded-sm shadow-sm relative overflow-hidden print:border-black print:shadow-none print:m-0"
        style={{ minHeight: '520px' }}
      >
        {/* Subtle Watermark Stamp effect in top right */}
        <div className="absolute top-6 right-8">
          {isVerified ? (
            <div className="border-2 border-[var(--color-leaf)] px-3 py-1 text-center rotate-[-3deg] bg-[var(--color-leaf)]/5 rounded-xs">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--color-leaf)] block font-semibold">COLLEGE VERIFIED</span>
              <span className="text-[9px] font-mono text-[var(--color-leaf)] block">
                {card.verifiedAt ? new Date(card.verifiedAt).toLocaleDateString('en-IN') : 'AUTONOMOUS'}
              </span>
            </div>
          ) : isPending ? (
            <div className="border border-[var(--color-turmeric)] px-3 py-1 text-center bg-[var(--color-turmeric)]/5 rounded-xs">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--color-turmeric)] block font-semibold">VERIFICATION PENDING</span>
              <span className="text-[9px] font-mono text-[var(--color-turmeric)] block">{card.unverifiedReason}</span>
            </div>
          ) : isRejected ? (
            <div className="border border-[var(--color-brick)] px-3 py-1 text-center bg-[var(--color-brick)]/5 rounded-xs">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--color-brick)] block font-semibold">ACTION REQUIRED</span>
              <span className="text-[9px] font-mono text-[var(--color-brick)] block">Rejected by Guardian</span>
            </div>
          ) : (
            <div className="border border-[var(--color-line)] px-3 py-1 text-center bg-[var(--color-paper)] rounded-xs">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--color-ink-muted)] block">UNSUBMITTED</span>
              <span className="text-[9px] font-mono text-[var(--color-ink-muted)] block">Profile incomplete</span>
            </div>
          )}
        </div>

        {/* Card Header */}
        <div className="border-b border-[var(--color-line)] pb-6 max-w-xl">
          <span className="text-[10px] font-mono tracking-widest uppercase text-[var(--color-chai)]">InternHub Accredited Candidate</span>
          <h1 className="text-3xl sm:text-4xl font-serif font-medium text-[var(--color-ink)] mt-1">{card.studentName}</h1>
          
          <div className="mt-2 text-xs text-[var(--color-ink-muted)] space-y-0.5">
            <p className="font-medium text-[var(--color-ink)] text-sm">
              {card.collegeName}
            </p>
            <p>
              {card.course} in {card.branch} • Year {card.year}
            </p>
            <p className="font-mono text-[11px]">
              Enrolment: {card.enrolmentNumber}
            </p>
          </div>
        </div>

        {/* Core Metrics: Overall score & assessed counts */}
        <div className="py-6 border-b border-[var(--color-line)] grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-muted)] block">Composite Score</span>
            <div className="text-3xl font-mono font-medium text-[var(--color-chai)] mt-1">
              {card.overallScore !== null ? `${card.overallScore}` : '—'}
              <span className="text-xs text-[var(--color-ink-muted)] font-normal font-sans"> / 100</span>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-muted)] block">Skills Verified</span>
            <div className="text-3xl font-mono font-medium text-[var(--color-ink)] mt-1">
              {card.skillsAssessedCount}
              <span className="text-xs text-[var(--color-ink-muted)] font-normal font-sans"> domains</span>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-muted)] block">Academic Status</span>
            <div className={`text-sm font-medium mt-2 flex items-center gap-1 ${
              isVerified ? 'text-[var(--color-leaf)]' : isPending ? 'text-[var(--color-turmeric)]' : 'text-[var(--color-ink-muted)]'
            }`}>
              {isVerified && <ShieldCheck className="w-4 h-4" />}
              {isPending && <Clock className="w-4 h-4" />}
              {isRejected && <AlertTriangle className="w-4 h-4" />}
              {isVerified ? 'Verified' : isPending ? 'Pending' : isRejected ? 'Rejected' : 'Unsubmitted'}
            </div>
          </div>

          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-muted)] block">Card Revision</span>
            <div className="text-sm font-mono text-[var(--color-ink)] mt-2">
              v{card.version}.0 (IST)
            </div>
          </div>
        </div>

        {/* Skill Breakdown Table */}
        <div className="py-6 border-b border-[var(--color-line)] space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">Verified Skill Matrix</span>
            <span className="text-[10px] font-mono text-[var(--color-ink-muted)]">Evaluated at Temperature 0</span>
          </div>

          {card.skillScores.length === 0 ? (
            <div className="p-6 bg-[var(--color-paper)] border border-dashed border-[var(--color-line)] rounded-xs text-center space-y-2">
              <p className="text-xs text-[var(--color-ink-muted)]">No skill assessments taken yet.</p>
              {onTakeAssessment && (
                <button
                  onClick={onTakeAssessment}
                  className="text-xs text-[var(--color-chai)] underline font-medium cursor-pointer"
                >
                  Take your first assessment to populate your card →
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {card.skillScores.map((score: SkillScore) => {
                const isExpanded = expandedSkillId === score.id;
                return (
                  <div key={score.id} className="border border-[var(--color-line)] bg-[var(--color-surface)] rounded-xs overflow-hidden">
                    <div
                      onClick={() => setExpandedSkillId(isExpanded ? null : score.id)}
                      className="p-3 flex items-center justify-between cursor-pointer hover:bg-[var(--color-paper)]/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-[var(--color-ink)]">{score.skillName}</span>
                        <span className="text-[10px] font-mono text-[var(--color-ink-muted)] bg-[var(--color-paper)] px-1.5 py-0.5 border border-[var(--color-line)]">
                          {score.assessmentVersion}
                        </span>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-1.5 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-full overflow-hidden hidden sm:block">
                            <div className="h-full bg-[var(--color-chai)]" style={{ width: `${score.score}%` }} />
                          </div>
                          <span className="text-sm font-mono font-medium text-[var(--color-ink)]">{score.score}/100</span>
                        </div>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-[var(--color-ink-muted)]" /> : <ChevronDown className="w-4 h-4 text-[var(--color-ink-muted)]" />}
                      </div>
                    </div>

                    {/* Detailed subcomponent drawer */}
                    {isExpanded && (
                      <div className="p-4 bg-[var(--color-paper)] border-t border-[var(--color-line)] space-y-3">
                        <div className="text-[11px] font-mono text-[var(--color-ink-muted)]">Sub-component Performance Breakdown:</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {score.componentBreakdown.map((comp) => (
                            <div key={comp.component} className="bg-[var(--color-surface)] p-2.5 border border-[var(--color-line)] rounded-xs text-xs">
                              <div className="flex justify-between font-medium text-[var(--color-ink)]">
                                <span>{comp.component}</span>
                                <span className="font-mono text-[var(--color-chai)]">{comp.score}/100</span>
                              </div>
                              <div className="w-full h-1 bg-[var(--color-paper)] rounded-full overflow-hidden mt-1.5">
                                <div className="h-full bg-[var(--color-chai)]" style={{ width: `${comp.score}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="text-[10px] text-[var(--color-ink-muted)] font-mono text-right">
                          Assessed on {new Date(score.assessedAt).toLocaleString('en-IN')} IST
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Card Footer */}
        <div className="pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center text-[10px] font-mono text-[var(--color-ink-muted)] gap-2">
          <div>
            Last updated: {new Date(card.lastUpdatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} IST
          </div>
          <div>
            InternHub Signature Cryptographic Fingerprint: {card.id.slice(0, 16)}
          </div>
        </div>
      </div>

      {/* Actionable Gaps / Improvement recommendations for student */}
      <div className="bg-[var(--color-paper)] border border-[var(--color-line)] p-5 rounded-md no-print space-y-3">
        <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[var(--color-chai)]" />
          Fastest ways to strengthen your Intern Card
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {!isVerified && (
            <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs flex items-start justify-between">
              <div>
                <span className="font-medium text-[var(--color-ink)] block">Complete Academic Verification</span>
                <span className="text-[var(--color-ink-muted)] text-[11px] mt-0.5 block">
                  Earn the college verified green stamp by getting your marksheet verified by your guardian.
                </span>
              </div>
              {onGoToVerification && (
                <button onClick={onGoToVerification} className="text-[var(--color-chai)] underline text-xs font-mono cursor-pointer ml-2">
                  Verify →
                </button>
              )}
            </div>
          )}

          {card.skillsAssessedCount < 4 && (
            <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs flex items-start justify-between">
              <div>
                <span className="font-medium text-[var(--color-ink)] block">Assess More Core Skills</span>
                <span className="text-[var(--color-ink-muted)] text-[11px] mt-0.5 block">
                  Take evaluations in Python, SQL, or Git to expand your verified matrix for hiring companies.
                </span>
              </div>
              {onTakeAssessment && (
                <button onClick={onTakeAssessment} className="text-[var(--color-chai)] underline text-xs font-mono cursor-pointer ml-2">
                  Assess →
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
