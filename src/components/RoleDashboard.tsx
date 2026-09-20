import React from 'react';
import { Card, Button, Badge } from './Primitives';
import { User } from '../types';
import {
  GraduationCap,
  ShieldCheck,
  Award,
  CheckCircle,
  Building,
  Users,
  Briefcase,
  Clock,
  ArrowRight,
} from 'lucide-react';

interface RoleDashboardProps {
  user: User;
  onNavigate: (path: string) => void;
}

export function RoleDashboard({ user, onNavigate }: RoleDashboardProps) {
  switch (user.role) {
    case 'student':
      return (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4DCCB] pb-4">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#1F1A17]">Welcome, {user.fullName}</h2>
              <p className="text-[14px] text-[#6B6259]">
                {user.collegeName || 'Pune Institute of Computer Technology'} • {user.department || 'Computer Engineering'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="leaf">CONTACT VERIFIED</Badge>
              <Button variant="primary" size="sm" onClick={() => onNavigate('/student/academics')}>
                Academic Profile & Verification <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">ACADEMICS STATUS</div>
              <div className="flex items-center gap-2 mt-2">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#A8741A]" />
                <span className="font-medium text-[15px] text-[#1F1A17]">Verification Flow Ready</span>
              </div>
              <p className="text-[13px] text-[#6B6259] mt-2">
                Manage your course credentials, upload official semester marksheets, and submit for faculty guardian sign-off.
              </p>
              <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => onNavigate('/student/academics')}>
                Open Verification Workspace
              </Button>
            </Card>

            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">INTERN CARD</div>
              <div className="flex items-center gap-2 mt-2">
                <Award className="w-5 h-5 text-[#B4532A]" />
                <span className="font-medium text-[15px] text-[#1F1A17]">Ready for Assessments</span>
              </div>
              <p className="text-[13px] text-[#6B6259] mt-2">
                Configure your focus skills and build your verified talent passport before applying to open roles.
              </p>
              <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => onNavigate('/student/academics')}>
                Select Focus Skills
              </Button>
            </Card>

            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">OPPORTUNITIES PIPELINE</div>
              <div className="flex items-center gap-2 mt-2">
                <Briefcase className="w-5 h-5 text-[#2F6B4F]" />
                <span className="font-medium text-[15px] text-[#1F1A17]">Matched Openings</span>
              </div>
              <p className="text-[13px] text-[#6B6259] mt-2">
                Direct matching with verified employers based on institution approval and benchmarked skill cards.
              </p>
            </Card>
          </div>
        </div>
      );

    case 'guardian':
      return (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4DCCB] pb-4">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#1F1A17]">Guardian Workspace: {user.fullName}</h2>
              <p className="text-[14px] text-[#6B6259]">
                {user.collegeName} • Faculty Verification Officer
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="chai">FACULTY GUARDIAN</Badge>
              <Button variant="primary" size="sm" onClick={() => onNavigate('/guardian')}>
                Open Verification Queue <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">DEPARTMENT VERIFICATION QUEUE</div>
              <div className="text-2xl font-mono font-bold text-[#1F1A17] mt-1">Pending Review</div>
              <p className="text-[13px] text-[#6B6259] mt-2">
                Review academic records and official university gazette marksheets for students assigned to your branch and year.
              </p>
              <Button variant="primary" size="sm" className="mt-3" onClick={() => onNavigate('/guardian')}>
                Review Submissions
              </Button>
            </Card>

            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">INTERNSHIP OVERSIGHT</div>
              <div className="text-2xl font-mono font-bold text-[#1F1A17] mt-1">Active Batches</div>
              <p className="text-[13px] text-[#6B6259] mt-2">
                Monitor student internship attendance and progress once candidates are placed with verified companies.
              </p>
            </Card>
          </div>
        </div>
      );

    case 'college_admin':
      return (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4DCCB] pb-4">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#1F1A17]">College Administration Portal</h2>
              <p className="text-[14px] text-[#6B6259]">{user.collegeName}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="chai">COLLEGE ADMIN</Badge>
              <Button variant="primary" size="sm" onClick={() => onNavigate('/college')}>
                Manage Institution <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        </div>
      );

    case 'company':
      return (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4DCCB] pb-4">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#1F1A17]">{user.companyName || 'Company Portal'}</h2>
              <p className="text-[14px] text-[#6B6259]">
                Representative: {user.fullName} • Status: Active
              </p>
            </div>
            <Badge variant="leaf">VERIFIED COMPANY</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">ACTIVE POSTINGS</div>
              <div className="text-2xl font-mono font-bold text-[#1F1A17] mt-1">2 Open</div>
            </Card>
            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">APPLICANTS WAITING</div>
              <div className="text-2xl font-mono font-bold text-[#1F1A17] mt-1">17 Cards</div>
            </Card>
            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">ACTIVE INTERNS</div>
              <div className="text-2xl font-mono font-bold text-[#2F6B4F] mt-1">4 Enrolled</div>
            </Card>
          </div>

          <Card>
            <h3 className="font-heading text-lg font-medium text-[#1F1A17] mb-2">Applicant Intern Cards & Strict Privacy</h3>
            <p className="text-[14px] text-[#6B6259]">
              Companies can only inspect Intern Cards for students who have explicitly applied to their postings.
            </p>
          </Card>
        </div>
      );

    case 'super_admin':
      return (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4DCCB] pb-4">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#1F1A17]">Platform Administration</h2>
              <p className="text-[14px] text-[#6B6259]">
                Super Admin Console • Smart India Hackathon 2026
              </p>
            </div>
            <Badge variant="brick">SUPER ADMIN</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">INSTITUTIONS</div>
              <div className="text-2xl font-mono font-bold text-[#1F1A17] mt-1">Accredited</div>
            </Card>
            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">GUARDIAN QUEUES</div>
              <div className="text-2xl font-mono font-bold text-[#2F6B4F] mt-1">Active</div>
            </Card>
            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">AUDIT LOGS</div>
              <div className="text-2xl font-mono font-bold text-[#1F1A17] mt-1">Streamed</div>
            </Card>
            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">RBAC MATRIX</div>
              <div className="text-2xl font-mono font-bold text-[#B4532A] mt-1">Enforced</div>
            </Card>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => onNavigate('/admin/approvals')}>
              Review College Approvals
            </Button>
            <Button variant="secondary" onClick={() => onNavigate('/admin/rbac-test')}>
              Inspect RBAC Matrix
            </Button>
            <Button variant="secondary" onClick={() => onNavigate('/admin/audit')}>
              Inspect Audit Log Stream
            </Button>
          </div>
        </div>
      );
  }
}
