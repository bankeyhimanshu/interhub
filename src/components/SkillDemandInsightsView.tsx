import React, { useState, useEffect } from 'react';
import { apiClient } from '../lib/api';
import { SkillDemandInsightItem, User, SkillScore } from '../types';
import { Card, Badge, Button } from './Primitives';
import {
  TrendingUp,
  Award,
  BookOpen,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Layers,
  BarChart2,
  Sparkles,
  Search,
} from 'lucide-react';

interface SkillDemandInsightsViewProps {
  currentUser: User;
  onTakeAssessment: (skillId?: string) => void;
}

export const SkillDemandInsightsView: React.FC<SkillDemandInsightsViewProps> = ({
  currentUser,
  onTakeAssessment,
}) => {
  const [insights, setInsights] = useState<SkillDemandInsightItem[]>([]);
  const [studentGaps, setStudentGaps] = useState<any | null>(null);
  const [includeExternal, setIncludeExternal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const [insightData, gapsData] = await Promise.all([
      apiClient.getSkillDemandInsights(includeExternal),
      apiClient.getStudentSkillGaps(currentUser.id),
    ]);
    setInsights(insightData);
    setStudentGaps(gapsData);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [currentUser.id, includeExternal]);

  const filteredInsights = insights.filter((i) =>
    i.skillName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.domain.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div id="skill-demand-insights-view" className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-serif font-medium text-[var(--color-ink)]">
              Skill Demand & Market Benchmarks
            </h2>
            <span className="px-2 py-0.5 bg-[var(--color-chai)]/10 text-[var(--color-chai)] text-[10px] font-mono rounded-xs">
              Live Aggregation
            </span>
          </div>
          <p className="text-xs text-[var(--color-ink-muted)] mt-1">
            Real-time analytics synthesized from verified company requirements and candidate match outcomes.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-mono text-[var(--color-ink-muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={includeExternal}
              onChange={(e) => setIncludeExternal(e.target.checked)}
              className="accent-[var(--color-chai)]"
            />
            <span>Include Industry Reference Benchmarks</span>
          </label>
        </div>
      </div>

      {/* 1. PERSONALIZED SKILL GAP SUMMARY BANNER */}
      {studentGaps && (
        <div className="p-5 bg-[var(--color-surface)] border border-[var(--color-chai)]/30 rounded-xs shadow-xs space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--color-chai)]" />
              <h3 className="text-sm font-medium text-[var(--color-ink)] font-serif">
                Your Readiness & Growth Opportunities
              </h3>
            </div>
            <span className="text-xs font-mono text-[var(--color-ink-muted)]">
              {studentGaps.readySkills?.length || 0} Ready • {studentGaps.gapSkills?.length || 0} In Progress
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Ready Skills */}
            <div className="p-3 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xs space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-leaf)]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Competitive Ready Skills (Meets/Exceeds Industry Benchmarks)</span>
              </div>
              {studentGaps.readySkills && studentGaps.readySkills.length > 0 ? (
                <div className="space-y-1.5">
                  {studentGaps.readySkills.map((sk: any) => (
                    <div
                      key={sk.skillId}
                      className="flex justify-between items-center text-xs p-1.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs"
                    >
                      <span className="font-medium text-[var(--color-ink)]">{sk.skillName}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-[var(--color-leaf)] font-medium">
                          {sk.score}/100
                        </span>
                        <span className="text-[10px] font-mono text-[var(--color-ink-muted)]">
                          (Demand: {sk.openingsRequiring} roles)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--color-ink-muted)] italic">
                  Take more skill assessments to verify your proficiencies against market openings.
                </p>
              )}
            </div>

            {/* Gap Skills */}
            <div className="p-3 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xs space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-turmeric)]">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>High Impact Skills to Unlock (Tested Below Benchmark or Not Yet Tested)</span>
              </div>
              {studentGaps.gapSkills && studentGaps.gapSkills.length > 0 ? (
                <div className="space-y-1.5">
                  {studentGaps.gapSkills.slice(0, 3).map((sk: any) => (
                    <div
                      key={sk.skillId}
                      className="flex justify-between items-center text-xs p-1.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs"
                    >
                      <div>
                        <span className="font-medium text-[var(--color-ink)]">{sk.skillName}</span>
                        <span className="text-[10px] font-mono text-[var(--color-ink-muted)] ml-2">
                          Target: {sk.avgRequiredLevel}/100
                        </span>
                      </div>
                      <button
                        onClick={() => onTakeAssessment(sk.skillId)}
                        className="text-[10px] font-mono text-[var(--color-chai)] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        Take Test →
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Great job! You are aligned with key employer skill benchmarks.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. DEMAND BENCHMARKS TABLE */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-[var(--color-line)] pb-3">
          <div>
            <h3 className="text-sm font-medium text-[var(--color-ink)] uppercase tracking-wider font-mono">
              Market Skill Taxonomy & Posting Frequency
            </h3>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Sorted by hiring demand across currently open enterprise postings.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[var(--color-ink-muted)] absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search skill or category..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-[var(--color-line)] bg-[var(--color-paper)] text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-chai)]"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-[var(--color-ink-muted)]">
            Analyzing platform demand statistics...
          </div>
        ) : filteredInsights.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--color-ink-muted)]">
            No matching skills found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-line)] bg-[var(--color-paper)] text-[var(--color-ink-muted)] font-mono text-[11px] uppercase">
                  <th className="p-3">Skill</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Active Postings</th>
                  <th className="p-3">Avg Assessed Score</th>
                  <th className="p-3">Avg Employer Rating</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-line)]">
                {filteredInsights.map((item) => {
                  return (
                    <tr key={item.skillId} className="hover:bg-[var(--color-paper)]/60 transition-colors">
                      <td className="p-3 font-medium text-[var(--color-ink)]">
                        <div className="flex items-center gap-2">
                          <span>{item.skillName}</span>
                          {(item.demandIntensity === 'CRITICAL' || item.demandIntensity === 'HIGH') && (
                            <span className="px-1.5 py-0.2 bg-[var(--color-chai)]/10 text-[var(--color-chai)] text-[9px] font-mono rounded-xs">
                              {item.demandIntensity}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 font-mono text-[var(--color-ink-muted)] text-[11px]">
                        {item.domain}
                      </td>
                      <td className="p-3 font-mono font-medium text-[var(--color-ink)]">
                        {item.postingsCount} roles ({item.openingsCount} openings)
                      </td>
                      <td className="p-3 font-mono">
                        <span className="text-[var(--color-ink)] font-medium">
                          {Math.round(item.averageAssessedScore)}
                        </span>
                        <span className="text-[var(--color-ink-muted)]"> / 100</span>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-[var(--color-paper)] border border-[var(--color-line)] h-2 rounded-xs overflow-hidden">
                            <div
                              className="bg-[var(--color-chai)] h-full"
                              style={{ width: `${Math.min(100, (item.averageEmployerRating / 5) * 100)}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-mono text-[var(--color-ink-muted)]">
                            {item.averageEmployerRating > 0 ? `${item.averageEmployerRating.toFixed(1)} / 5` : 'N/A'}
                          </span>
                        </div>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => onTakeAssessment(item.skillId)}
                          className="px-2.5 py-1 text-[11px] font-mono bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[var(--color-chai)] text-[var(--color-ink)] rounded-xs cursor-pointer inline-flex items-center gap-1"
                        >
                          Assess Skill
                          <ArrowRight className="w-3 h-3 text-[var(--color-chai)]" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
