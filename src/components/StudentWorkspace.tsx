import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { apiClient } from '../lib/api';
import { InternCard } from './InternCard';
import { AssessmentEngine } from './AssessmentEngine';
import { InternshipBrowser } from './InternshipBrowser';
import { StudentPortal } from './StudentPortal';
import { StudentApplicationsView } from './StudentApplicationsView';
import { SkillDemandInsightsView } from './SkillDemandInsightsView';
import { InternCard as InternCardType } from '../types';
import { Award, BookOpen, Briefcase, FileCheck, Clock, Sparkles } from 'lucide-react';

interface StudentWorkspaceProps {
  user: User;
  initialTab?: 'card' | 'applications' | 'assessments' | 'internships' | 'insights' | 'academics';
}

export const StudentWorkspace: React.FC<StudentWorkspaceProps> = ({ user, initialTab = 'card' }) => {
  const [activeTab, setActiveTab] = useState<'card' | 'applications' | 'assessments' | 'internships' | 'insights' | 'academics'>(initialTab);
  const [card, setCard] = useState<InternCardType | null>(null);
  const [activeApplicationsCount, setActiveApplicationsCount] = useState<number>(0);

  const loadData = async () => {
    const [c, apps] = await Promise.all([
      apiClient.getInternCard(user.id),
      apiClient.getStudentApplications(user.id),
    ]);
    setCard(c);
    const active = apps.filter(
      (a) => !['REJECTED', 'WITHDRAWN', 'COMPLETED', 'INTERNSHIP_COMPLETED'].includes(a.status)
    ).length;
    setActiveApplicationsCount(active);
  };

  useEffect(() => {
    loadData();
  }, [user.id]);

  return (
    <div id="student-workspace" className="space-y-6">
      {/* Workspace Navigation Bar */}
      <div className="flex border-b border-[var(--color-line)] space-x-1 sm:space-x-3 overflow-x-auto text-xs sm:text-sm font-medium">
        <button
          id="tab-my-card"
          onClick={() => setActiveTab('card')}
          className={`flex items-center gap-1.5 py-3 px-3 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'card'
              ? 'border-[var(--color-chai)] text-[var(--color-chai)] font-semibold'
              : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
          }`}
        >
          <Award className="w-4 h-4" />
          My Intern Card
        </button>

        <button
          id="tab-applications"
          onClick={() => setActiveTab('applications')}
          className={`flex items-center gap-1.5 py-3 px-3 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'applications'
              ? 'border-[var(--color-chai)] text-[var(--color-chai)] font-semibold'
              : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
          }`}
        >
          <Clock className="w-4 h-4" />
          Applications & Interviews
          {activeApplicationsCount > 0 && (
            <span className="px-1.5 py-0.2 bg-[var(--color-chai)] text-[var(--color-surface)] text-[10px] rounded-full font-mono font-bold">
              {activeApplicationsCount}
            </span>
          )}
        </button>

        <button
          id="tab-assessments"
          onClick={() => setActiveTab('assessments')}
          className={`flex items-center gap-1.5 py-3 px-3 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'assessments'
              ? 'border-[var(--color-chai)] text-[var(--color-chai)] font-semibold'
              : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Skill Assessments
        </button>

        <button
          id="tab-internships"
          onClick={() => setActiveTab('internships')}
          className={`flex items-center gap-1.5 py-3 px-3 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'internships'
              ? 'border-[var(--color-chai)] text-[var(--color-chai)] font-semibold'
              : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          Browse Internships
        </button>

        <button
          id="tab-insights"
          onClick={() => setActiveTab('insights')}
          className={`flex items-center gap-1.5 py-3 px-3 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'insights'
              ? 'border-[var(--color-chai)] text-[var(--color-chai)] font-semibold'
              : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Skill Benchmarks & Insights
        </button>

        <button
          id="tab-academics"
          onClick={() => setActiveTab('academics')}
          className={`flex items-center gap-1.5 py-3 px-3 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'academics'
              ? 'border-[var(--color-chai)] text-[var(--color-chai)] font-semibold'
              : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          Academics & Verification
        </button>
      </div>

      {/* Main Workspace Content */}
      <div className="pt-2">
        {activeTab === 'card' && (
          card ? (
            <InternCard
              card={card}
              variant="full"
              onTakeAssessment={() => setActiveTab('assessments')}
              onGoToVerification={() => setActiveTab('academics')}
            />
          ) : (
            <div className="p-8 text-center text-xs text-[var(--color-ink-muted)] font-mono">
              Loading Intern Card...
            </div>
          )
        )}

        {activeTab === 'applications' && (
          <StudentApplicationsView
            currentUser={user}
            onExploreInternships={() => setActiveTab('internships')}
            onViewAssessment={() => setActiveTab('assessments')}
          />
        )}

        {activeTab === 'assessments' && (
          <AssessmentEngine
            studentId={user.id}
            onCardUpdated={loadData}
          />
        )}

        {activeTab === 'internships' && (
          <InternshipBrowser
            currentUser={user}
            onSelectSkillForAssessment={() => setActiveTab('assessments')}
            onAppliedSuccess={() => {
              loadData();
              setActiveTab('applications');
            }}
          />
        )}

        {activeTab === 'insights' && (
          <SkillDemandInsightsView
            currentUser={user}
            onTakeAssessment={() => setActiveTab('assessments')}
          />
        )}

        {activeTab === 'academics' && (
          <StudentPortal user={user} />
        )}
      </div>
    </div>
  );
};
