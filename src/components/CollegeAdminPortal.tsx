import React, { useState, useEffect } from 'react';
import { User, College, Guardian, StudentAcademics } from '../types';
import { apiClient } from '../lib/api';
import { Card, Button, Badge, Table, TableHead, TableRow, TableCell, Field, Input, Select, EmptyState } from './Primitives';
import { CollegeInternshipTracker } from './CollegeInternshipTracker';
import {
  Building2,
  Users,
  UserCheck,
  AlertTriangle,
  Clock,
  Send,
  CheckCircle,
  Plus,
  Briefcase,
} from 'lucide-react';

interface CollegeAdminPortalProps {
  user: User;
}

export function CollegeAdminPortal({ user }: CollegeAdminPortalProps) {
  const [overview, setOverview] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'mapping' | 'guardians' | 'placements'>('overview');

  // Mapping state
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [targetGuardianId, setTargetGuardianId] = useState<string>('');
  const [mappingNotice, setMappingNotice] = useState<string | null>(null);

  // Invite guardian modal state
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteDept, setInviteDept] = useState('Computer Engineering');
  const [inviteBranches, setInviteBranches] = useState<string[]>(['Computer Engineering']);
  const [inviteNotice, setInviteNotice] = useState<string | null>(null);

  useEffect(() => {
    loadOverview();
  }, [user.id]);

  const loadOverview = async () => {
    const data = await apiClient.getCollegeAdminOverview(user.id);
    setOverview(data);
    if (data?.guardians && data.guardians.length > 0 && !targetGuardianId) {
      setTargetGuardianId(data.guardians[0].id);
    }
  };

  const handleBulkAssign = async () => {
    if (selectedStudentIds.length === 0 || !targetGuardianId) return;
    const count = await apiClient.bulkAssignGuardians(selectedStudentIds, targetGuardianId);
    setMappingNotice(`Successfully assigned ${count} student(s) to designated faculty guardian.`);
    setSelectedStudentIds([]);
    await loadOverview();
  };

  const handleInviteGuardian = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName || !inviteEmail || !overview?.college.id) return;

    await apiClient.inviteGuardian(
      overview.college.id,
      inviteName,
      inviteEmail,
      inviteDept,
      inviteBranches,
      [1, 2, 3, 4]
    );

    setInviteNotice(`Invitation dispatched to ${inviteEmail}. Single-use activation token generated.`);
    setInviteName('');
    setInviteEmail('');
    setShowInviteModal(false);
    await loadOverview();
  };

  if (!overview) {
    return (
      <Card>
        <EmptyState
          title="College Record Loading"
          description="Connecting to academic administrative records for your institution..."
        />
      </Card>
    );
  }

  const { college, guardians, students, unmappedStudents, longestWaiting, statusCounts } = overview;

  return (
    <div className="space-y-6">
      {/* College Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4DCCB] pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading text-2xl font-bold text-[#1F1A17]">{college.name}</h2>
            <Badge variant="leaf">ACCREDITED CAMPUS</Badge>
          </div>
          <p className="text-[14px] text-[#6B6259]">
            {college.city}, {college.state} • Domain: <span className="font-mono">{college.officialDomain}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="primary" size="sm" onClick={() => setShowInviteModal(true)}>
            <Plus className="w-4 h-4 mr-1.5" /> Invite Faculty Guardian
          </Button>
        </div>
      </div>

      {mappingNotice && (
        <div className="p-3 bg-[#2F6B4F]/10 border border-[#2F6B4F]/30 rounded-[6px] text-[13px] text-[#2F6B4F] flex items-center justify-between">
          <span>{mappingNotice}</span>
          <button onClick={() => setMappingNotice(null)} className="text-xs font-mono">✕</button>
        </div>
      )}

      {inviteNotice && (
        <div className="p-3 bg-[#2F6B4F]/10 border border-[#2F6B4F]/30 rounded-[6px] text-[13px] text-[#2F6B4F] flex items-center justify-between">
          <span>{inviteNotice}</span>
          <button onClick={() => setInviteNotice(null)} className="text-xs font-mono">✕</button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-[#E4DCCB] space-x-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-3 py-2 border-b-2 font-medium text-sm transition-colors cursor-pointer ${
            activeTab === 'overview'
              ? 'border-[#B4532A] text-[#B4532A]'
              : 'border-transparent text-[#6B6259] hover:text-[#1F1A17]'
          }`}
        >
          College Overview
        </button>
        <button
          onClick={() => setActiveTab('mapping')}
          className={`px-3 py-2 border-b-2 font-medium text-sm transition-colors cursor-pointer ${
            activeTab === 'mapping'
              ? 'border-[#B4532A] text-[#B4532A]'
              : 'border-transparent text-[#6B6259] hover:text-[#1F1A17]'
          }`}
        >
          Student-Guardian Mapping ({unmappedStudents.length} Unmapped)
        </button>
        <button
          onClick={() => setActiveTab('guardians')}
          className={`px-3 py-2 border-b-2 font-medium text-sm transition-colors cursor-pointer ${
            activeTab === 'guardians'
              ? 'border-[#B4532A] text-[#B4532A]'
              : 'border-transparent text-[#6B6259] hover:text-[#1F1A17]'
          }`}
        >
          Guardians Roster ({guardians.length})
        </button>
        <button
          onClick={() => setActiveTab('placements')}
          className={`px-3 py-2 border-b-2 font-medium text-sm transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'placements'
              ? 'border-[#B4532A] text-[#B4532A]'
              : 'border-transparent text-[#6B6259] hover:text-[#1F1A17]'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          Internships & Placements
        </button>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Top Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">TOTAL ENROLLED</div>
              <div className="text-2xl font-mono font-bold text-[#1F1A17]">{students.length}</div>
              <div className="text-[12px] text-[#6B6259] mt-1">Active student accounts</div>
            </Card>

            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">VERIFIED</div>
              <div className="text-2xl font-mono font-bold text-[#2F6B4F]">
                {statusCounts.VERIFIED || 0}
              </div>
              <div className="text-[12px] text-[#6B6259] mt-1">Credentials confirmed</div>
            </Card>

            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">PENDING REVIEW</div>
              <div className="text-2xl font-mono font-bold text-[#A8741A]">
                {statusCounts.PENDING || 0}
              </div>
              <div className="text-[12px] text-[#6B6259] mt-1">Awaiting guardian review</div>
            </Card>

            <Card>
              <div className="text-xs font-mono text-[#6B6259] uppercase mb-1">UNMAPPED</div>
              <div className="text-2xl font-mono font-bold text-[#A63D2F]">
                {unmappedStudents.length}
              </div>
              <div className="text-[12px] text-[#6B6259] mt-1">Need guardian assignment</div>
            </Card>
          </div>

          {/* Slow approvals / Longest waiting watchlist */}
          {longestWaiting.length > 0 && (
            <Card>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#A8741A]" />
                  <h3 className="font-heading text-lg font-medium text-[#1F1A17]">
                    Longest-Waiting Verification Requests
                  </h3>
                </div>
                <Badge variant="turmeric">{longestWaiting.length} In Queue</Badge>
              </div>
              <p className="text-[13px] text-[#6B6259] mb-4">
                Students who have submitted marksheets and are waiting for guardian approval. Scheduled reminder jobs automatically trigger when waiting exceeds 5 days.
              </p>

              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell isHeader>Student</TableCell>
                    <TableCell isHeader>Branch & Year</TableCell>
                    <TableCell isHeader>Enrolment Number</TableCell>
                    <TableCell isHeader>Waiting Time</TableCell>
                    <TableCell isHeader>Guardian</TableCell>
                  </TableRow>
                </TableHead>
                <tbody>
                  {longestWaiting.map((item: any) => (
                    <TableRow key={item.student.id}>
                      <TableCell className="font-medium text-[#1F1A17]">
                        {item.student.fullName}
                      </TableCell>
                      <TableCell className="text-[#6B6259]">
                        {item.academics.branch} (Year {item.academics.year})
                      </TableCell>
                      <TableCell className="font-mono text-xs text-[#1F1A17]">
                        {item.academics.enrolmentNumber}
                      </TableCell>
                      <TableCell>
                        <span className={`font-mono text-xs font-semibold px-2 py-0.5 rounded ${
                          item.daysWaiting >= 5
                            ? 'bg-[#A63D2F]/10 text-[#A63D2F]'
                            : 'bg-[#A8741A]/10 text-[#A8741A]'
                        }`}>
                          {item.daysWaiting} days {item.daysWaiting >= 5 ? '(Overdue reminder fired)' : ''}
                        </span>
                      </TableCell>
                      <TableCell className="text-[#6B6259]">
                        {guardians.find((g: any) => g.id === item.academics.guardianId)?.fullName || (
                          <span className="text-[#A63D2F] font-medium">Unassigned</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </tbody>
              </Table>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'mapping' && (
        <Card>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-heading text-lg font-medium text-[#1F1A17]">
                Student to Faculty Guardian Assignment
              </h3>
              <p className="text-[13px] text-[#6B6259]">
                Map incoming student cohorts individually or in bulk to departmental faculty guardians.
              </p>
            </div>

            {selectedStudentIds.length > 0 && (
              <div className="flex items-center gap-2 p-2 bg-[#F7F3EA] rounded border border-[#E4DCCB]">
                <span className="text-xs font-mono text-[#1F1A17]">{selectedStudentIds.length} selected</span>
                <Select
                  value={targetGuardianId}
                  onChange={(e) => setTargetGuardianId(e.target.value)}
                  className="py-1 text-xs"
                >
                  {guardians.map((g: any) => (
                    <option key={g.id} value={g.id}>{g.fullName} ({g.department})</option>
                  ))}
                </Select>
                <Button size="sm" variant="primary" onClick={handleBulkAssign}>
                  Assign
                </Button>
              </div>
            )}
          </div>

          <Table>
            <TableHead>
              <TableRow>
                <TableCell isHeader className="w-10">
                  <input
                    type="checkbox"
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedStudentIds(students.map((s: any) => s.student.id));
                      } else {
                        setSelectedStudentIds([]);
                      }
                    }}
                    checked={selectedStudentIds.length === students.length && students.length > 0}
                  />
                </TableCell>
                <TableCell isHeader>Student Name</TableCell>
                <TableCell isHeader>Enrolment</TableCell>
                <TableCell isHeader>Branch / Year</TableCell>
                <TableCell isHeader>Verification Status</TableCell>
                <TableCell isHeader>Assigned Guardian</TableCell>
              </TableRow>
            </TableHead>
            <tbody>
              {students.map((item: any) => {
                const isSelected = selectedStudentIds.includes(item.student.id);
                return (
                  <TableRow key={item.student.id}>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedStudentIds([...selectedStudentIds, item.student.id]);
                          } else {
                            setSelectedStudentIds(selectedStudentIds.filter((id) => id !== item.student.id));
                          }
                        }}
                      />
                    </TableCell>
                    <TableCell className="font-medium text-[#1F1A17]">
                      {item.student.fullName}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[#6B6259]">
                      {item.academics.enrolmentNumber || '—'}
                    </TableCell>
                    <TableCell className="text-[#6B6259]">
                      {item.academics.branch} (Year {item.academics.year})
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          item.academics.verificationStatus === 'VERIFIED'
                            ? 'leaf'
                            : item.academics.verificationStatus === 'PENDING'
                            ? 'turmeric'
                            : item.academics.verificationStatus === 'REJECTED'
                            ? 'brick'
                            : 'neutral'
                        }
                      >
                        {item.academics.verificationStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {item.guardianName ? (
                        <span className="text-[13px] text-[#1F1A17]">{item.guardianName}</span>
                      ) : (
                        <span className="text-[12px] text-[#A63D2F] font-mono font-medium">Unmapped</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </tbody>
          </Table>
        </Card>
      )}

      {activeTab === 'guardians' && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading text-lg font-medium text-[#1F1A17]">Department Faculty Guardians</h3>
              <p className="text-[13px] text-[#6B6259]">
                Authorized faculty members who evaluate and verify student marksheet submissions.
              </p>
            </div>
            <Button size="sm" variant="primary" onClick={() => setShowInviteModal(true)}>
              <Plus className="w-4 h-4 mr-1" /> Add Guardian
            </Button>
          </div>

          <Table>
            <TableHead>
              <TableRow>
                <TableCell isHeader>Faculty Guardian</TableCell>
                <TableCell isHeader>Department</TableCell>
                <TableCell isHeader>Assigned Branches</TableCell>
                <TableCell isHeader>Assigned Years</TableCell>
                <TableCell isHeader>Status</TableCell>
              </TableRow>
            </TableHead>
            <tbody>
              {guardians.map((g: any) => (
                <TableRow key={g.id}>
                  <TableCell>
                    <div className="font-medium text-[#1F1A17]">{g.fullName}</div>
                    <div className="text-xs font-mono text-[#6B6259]">{g.email}</div>
                  </TableCell>
                  <TableCell className="text-[#6B6259]">{g.department}</TableCell>
                  <TableCell className="text-xs text-[#1F1A17]">
                    {g.assignedBranches?.join(', ') || 'All Branches'}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-[#6B6259]">
                    {g.assignedYears?.map((y: number) => `Yr ${y}`).join(', ') || '1-4'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={g.isActive ? 'leaf' : 'neutral'}>
                      {g.isActive ? 'ACTIVE' : 'INACTIVE'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </tbody>
          </Table>
        </Card>
      )}

      {/* Placements & Feedback Analytics Tab */}
      {activeTab === 'placements' && college && (
        <CollegeInternshipTracker collegeId={college.id} collegeName={college.name} />
      )}

      {/* Modal: Invite Guardian */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF8] border border-[#E4DCCB] rounded-[8px] max-w-md w-full p-6 shadow-md">
            <h3 className="font-heading text-xl font-bold text-[#1F1A17] mb-1">
              Invite Faculty Guardian
            </h3>
            <p className="text-[13px] text-[#6B6259] mb-4">
              A single-use invite token with password setup link will be dispatched to their official email.
            </p>

            <form onSubmit={handleInviteGuardian} className="space-y-4">
              <Field label="Full Name with Title" required id="inv-name">
                <Input
                  id="inv-name"
                  required
                  placeholder="e.g. Prof. Snehal Deshpande"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                />
              </Field>

              <Field label="Official College Email" required id="inv-email">
                <Input
                  id="inv-email"
                  type="email"
                  required
                  placeholder={`faculty@${college.officialDomain}`}
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </Field>

              <Field label="Department" required id="inv-dept">
                <Input
                  id="inv-dept"
                  required
                  value={inviteDept}
                  onChange={(e) => setInviteDept(e.target.value)}
                />
              </Field>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E4DCCB]">
                <Button type="button" variant="ghost" onClick={() => setShowInviteModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Send Invitation
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
