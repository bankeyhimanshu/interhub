import React, { useState, useEffect } from 'react';
import { apiClient } from '../lib/api';
import { User, College } from '../types';
import { Card, Badge, Button } from './Primitives';
import {
  Briefcase,
  Users,
  CheckCircle2,
  Award,
  Star,
  Search,
  Filter,
  TrendingUp,
  Building2,
} from 'lucide-react';

interface CollegeInternshipTrackerProps {
  collegeId: string;
  collegeName?: string;
}

export const CollegeInternshipTracker: React.FC<CollegeInternshipTrackerProps> = ({
  collegeId,
  collegeName,
}) => {
  const [data, setData] = useState<any | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const res = await apiClient.getCollegeInternshipTracking(
      collegeId,
      selectedBranch !== 'ALL' ? selectedBranch : undefined,
      selectedYear !== 'ALL' ? Number(selectedYear) : undefined
    );
    setData(res);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [collegeId, selectedBranch, selectedYear]);

  const filteredItems = (data?.items || []).filter((item: any) => {
    const matchesSearch =
      item.student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.roleTitle.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  return (
    <div id="college-internship-tracker" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[var(--color-line)] pb-4">
        <div>
          <h3 className="text-xl font-serif font-medium text-[var(--color-ink)]">
            Student Internship Placements & Industry Feedback
          </h3>
          <p className="text-xs text-[var(--color-ink-muted)] mt-1">
            Real-time institution analytics for student industry immersions, offers, and employer feedback.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="p-1.5 border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] rounded-xs"
          >
            <option value="ALL">All Branches</option>
            <option value="Computer Engineering">Computer Engineering</option>
            <option value="Information Technology">Information Technology</option>
            <option value="Electronics & Telecom">Electronics & Telecom</option>
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="p-1.5 border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] rounded-xs"
          >
            <option value="ALL">All Years</option>
            <option value="2">Year 2</option>
            <option value="3">Year 3</option>
            <option value="4">Year 4</option>
          </select>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs shadow-2xs">
          <span className="text-[10px] font-mono uppercase text-[var(--color-ink-muted)]">
            Total Placed / Active
          </span>
          <div className="text-2xl font-serif font-semibold text-[var(--color-ink)] mt-1">
            {data?.summary?.totalEnrolled || 0}
          </div>
        </div>

        <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs shadow-2xs">
          <span className="text-[10px] font-mono uppercase text-[var(--color-ink-muted)]">
            Currently In-Tenure
          </span>
          <div className="text-2xl font-serif font-semibold text-[var(--color-leaf)] mt-1">
            {data?.summary?.activeCount || 0}
          </div>
        </div>

        <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs shadow-2xs">
          <span className="text-[10px] font-mono uppercase text-[var(--color-ink-muted)]">
            Completed with Feedback
          </span>
          <div className="text-2xl font-serif font-semibold text-[var(--color-chai)] mt-1">
            {data?.summary?.completedCount || 0}
          </div>
        </div>

        <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs shadow-2xs">
          <span className="text-[10px] font-mono uppercase text-[var(--color-ink-muted)]">
            Avg Employer Rating
          </span>
          <div className="text-2xl font-serif font-semibold text-[var(--color-turmeric)] mt-1 flex items-center gap-1.5">
            <Star className="w-5 h-5 fill-[var(--color-turmeric)] text-[var(--color-turmeric)]" />
            <span>{data?.summary?.averageRating ? data.summary.averageRating.toFixed(1) : '—'}</span>
            <span className="text-xs font-mono text-[var(--color-ink-muted)] font-normal">/ 5.0</span>
          </div>
        </div>
      </div>

      {/* Roster & Outcomes Table */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xs shadow-2xs p-4 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">
            Enrolled Student Directory & Supervisor Endorsements
          </h4>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[var(--color-ink-muted)] absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search student or enterprise..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-[var(--color-line)] bg-[var(--color-paper)] text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-chai)] rounded-xs"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-[var(--color-ink-muted)]">
            Loading placement records...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--color-ink-muted)]">
            No active student placement records match the filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-line)] bg-[var(--color-paper)] text-[var(--color-ink-muted)] font-mono text-[11px] uppercase">
                  <th className="p-3">Student</th>
                  <th className="p-3">Branch & Year</th>
                  <th className="p-3">Enterprise Host</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Tenure Status</th>
                  <th className="p-3 text-right">Employer Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-line)]">
                {filteredItems.map((item: any) => (
                  <tr key={item.enrollment.id} className="hover:bg-[var(--color-paper)]/50">
                    <td className="p-3 font-medium text-[var(--color-ink)]">
                      {item.student.fullName}
                      <span className="block text-[10px] font-mono text-[var(--color-ink-muted)]">
                        {item.academics.enrolmentNumber}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[11px] text-[var(--color-ink-muted)]">
                      {item.academics.branch} • Yr {item.academics.year}
                    </td>
                    <td className="p-3 font-medium text-[var(--color-ink)]">
                      {item.companyName}
                    </td>
                    <td className="p-3 text-[var(--color-ink)]">
                      {item.roleTitle}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono rounded-xs ${
                          item.enrollment.status === 'COMPLETED'
                            ? 'bg-[var(--color-leaf)]/10 text-[var(--color-leaf)] font-medium'
                            : 'bg-[var(--color-turmeric)]/10 text-[var(--color-turmeric)]'
                        }`}
                      >
                        {item.enrollment.status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      {item.feedback ? (
                        <div className="inline-flex items-center gap-1 font-mono font-semibold text-[var(--color-chai)]">
                          <Star className="w-3.5 h-3.5 fill-[var(--color-chai)]" />
                          <span>{item.feedback.ratings.overallPerformance}/5</span>
                        </div>
                      ) : (
                        <span className="text-[10px] font-mono text-[var(--color-ink-muted)]">
                          In Progress
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
