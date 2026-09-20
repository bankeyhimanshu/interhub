import React, { useState, useEffect } from 'react';
import { User, StudentAcademics, StudentProfile, Certificate } from '../types';
import { apiClient } from '../lib/api';
import { Card, Button, Badge, Table, TableHead, TableRow, TableCell, EmptyState, Field, Input } from './Primitives';
import {
  CheckCircle,
  XCircle,
  FileText,
  UserCheck,
  AlertTriangle,
  Clock,
  ExternalLink,
  ChevronRight,
  Send,
} from 'lucide-react';

interface GuardianQueueProps {
  user: User;
}

export function GuardianQueue({ user }: GuardianQueueProps) {
  const [queue, setQueue] = useState<any[]>([]);
  const [assignedStudents, setAssignedStudents] = useState<any[]>([]);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [reviewAction, setReviewAction] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [reviewerNote, setReviewerNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    loadQueue();
  }, [user.id]);

  const loadQueue = async () => {
    const q = await apiClient.getGuardianQueue(user.id);
    setQueue(q);
    const assigned = await apiClient.getAssignedStudents(user.id);
    setAssignedStudents(assigned);
    if (q.length > 0 && !selectedItem) {
      setSelectedItem(q[0]);
    }
  };

  const handleDecide = async (decision: 'APPROVE' | 'REJECT') => {
    if (!selectedItem) return;
    setErrorMsg('');
    setSuccessMsg('');

    if (decision === 'REJECT' && (!reviewerNote || reviewerNote.trim().length < 10)) {
      setErrorMsg('Please provide a specific rejection note (minimum 10 characters) to help the student correct their submission.');
      return;
    }

    const res = await apiClient.decideVerification(
      user.id,
      selectedItem.student.id,
      decision,
      decision === 'REJECT' ? reviewerNote : reviewerNote || 'Verified against institute academic gazette.'
    );

    if (!res.success) {
      setErrorMsg(res.error || 'Failed to submit decision.');
    } else {
      setSuccessMsg(`Student ${selectedItem.student.fullName} marked as ${decision === 'APPROVE' ? 'VERIFIED' : 'REJECTED'}.`);
      setReviewAction(null);
      setReviewerNote('');
      setSelectedItem(null);
      await loadQueue();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4DCCB] pb-4">
        <div>
          <h2 className="font-heading text-2xl font-bold text-[#1F1A17]">Guardian Verification Queue</h2>
          <p className="text-[14px] text-[#6B6259]">
            Review academic records and marksheets for students assigned to you from your department.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={queue.length > 0 ? 'turmeric' : 'leaf'}>
            {queue.length} PENDING DECISION
          </Badge>
          <Badge variant="neutral">
            {assignedStudents.length} TOTAL ASSIGNED
          </Badge>
        </div>
      </div>

      {successMsg && (
        <div className="p-3 bg-[#2F6B4F]/10 border border-[#2F6B4F]/30 rounded-[6px] text-[13px] text-[#2F6B4F] flex items-center justify-between">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg('')} className="text-xs font-mono">✕</button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-[#A63D2F]/10 border border-[#A63D2F]/30 rounded-[6px] text-[13px] text-[#A63D2F]">
          {errorMsg}
        </div>
      )}

      {queue.length === 0 ? (
        <EmptyState
          title="Verification Queue is Clear"
          description="You have reviewed all pending student submissions for your branch and batch. New student submissions will appear here automatically."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: List of Pending Students */}
          <div className="space-y-2">
            <div className="text-xs font-mono uppercase text-[#6B6259] mb-1">Students Awaiting Review</div>
            {queue.map((item) => {
              const isSelected = selectedItem?.student.id === item.student.id;
              return (
                <div
                  key={item.student.id}
                  onClick={() => {
                    setSelectedItem(item);
                    setReviewAction(null);
                    setReviewerNote('');
                    setErrorMsg('');
                  }}
                  className={`p-3.5 rounded-[6px] border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#B4532A] bg-[#FFFDF8] shadow-sm'
                      : 'border-[#E4DCCB] bg-[#FFFDF8]/70 hover:bg-[#FFFDF8]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[14px] text-[#1F1A17]">{item.student.fullName}</span>
                    <span className="text-[11px] font-mono text-[#A8741A] bg-[#A8741A]/10 px-1.5 py-0.5 rounded">
                      Day {item.academics.daysWaiting || 1}
                    </span>
                  </div>
                  <div className="text-[12px] text-[#6B6259] mt-0.5">
                    {item.academics.enrolmentNumber} • Sem {item.academics.semester}
                  </div>
                  <div className="text-[12px] font-mono text-[#1F1A17] mt-1">
                    Declared: {item.academics.scoreValue} {item.academics.scoringType}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Detailed Side-by-Side Review Panel */}
          {selectedItem && (
            <div className="lg:col-span-2 space-y-4">
              <Card>
                <div className="flex items-center justify-between border-b border-[#E4DCCB] pb-3 mb-4">
                  <div>
                    <h3 className="font-heading text-lg font-bold text-[#1F1A17]">
                      {selectedItem.student.fullName}
                    </h3>
                    <p className="text-[12px] font-mono text-[#6B6259]">
                      Enrolment: {selectedItem.academics.enrolmentNumber} • Registered Email: {selectedItem.student.email}
                    </p>
                  </div>
                  <Badge variant="turmeric">
                    WAITING {selectedItem.academics.daysWaiting || 1} DAYS
                  </Badge>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px] mb-5">
                  <div className="p-2.5 bg-[#F7F3EA] rounded border border-[#E4DCCB]">
                    <div className="text-[11px] font-mono text-[#6B6259]">COURSE</div>
                    <div className="font-medium text-[#1F1A17]">{selectedItem.academics.course}</div>
                  </div>
                  <div className="p-2.5 bg-[#F7F3EA] rounded border border-[#E4DCCB]">
                    <div className="text-[11px] font-mono text-[#6B6259]">BRANCH</div>
                    <div className="font-medium text-[#1F1A17] truncate">{selectedItem.academics.branch}</div>
                  </div>
                  <div className="p-2.5 bg-[#F7F3EA] rounded border border-[#E4DCCB]">
                    <div className="text-[11px] font-mono text-[#6B6259]">YEAR / SEMESTER</div>
                    <div className="font-medium text-[#1F1A17]">
                      Year {selectedItem.academics.year}, Sem {selectedItem.academics.semester}
                    </div>
                  </div>
                  <div className="p-2.5 bg-[#F7F3EA] rounded border border-[#E4DCCB]">
                    <div className="text-[11px] font-mono text-[#6B6259]">DECLARED SCORE</div>
                    <div className="font-medium text-[#1F1A17]">
                      {selectedItem.academics.scoreValue} {selectedItem.academics.scoringType}
                    </div>
                  </div>
                </div>

                {/* Certificates / Marksheets side-by-side */}
                <div className="mb-6">
                  <div className="text-xs font-mono uppercase text-[#6B6259] mb-2">Uploaded Marksheets & Proofs</div>
                  {selectedItem.certificates.length === 0 ? (
                    <div className="p-3 bg-[#A8741A]/10 border border-[#A8741A]/30 rounded text-xs text-[#A8741A]">
                      Notice: Student did not upload an attached marksheet PDF. You may approve if cross-referenced against your internal university ledger, or reject with a request to upload.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {selectedItem.certificates.map((c: Certificate) => (
                        <div key={c.id} className="p-3 border border-[#E4DCCB] rounded-[6px] bg-[#F7F3EA]/50 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-[#B4532A]" />
                            <div>
                              <div className="font-medium text-[13px] text-[#1F1A17]">{c.title}</div>
                              <div className="text-[11px] text-[#6B6259]">Issued by {c.issuer} on {c.issueDate}</div>
                            </div>
                          </div>
                          <span className="text-xs font-mono text-[#6B6259]">
                            {c.fileName} ({(c.fileSizeBytes / 1024 / 1024).toFixed(2)} MB)
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Decision controls */}
                <div className="border-t border-[#E4DCCB] pt-4">
                  {reviewAction === null ? (
                    <div className="flex gap-3">
                      <Button
                        variant="primary"
                        onClick={() => setReviewAction('APPROVE')}
                        className="bg-[#2F6B4F] hover:bg-[#25563f] border-[#2F6B4F]"
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Approve & Verify
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => setReviewAction('REJECT')}
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Reject with Reason
                      </Button>
                    </div>
                  ) : reviewAction === 'APPROVE' ? (
                    <div className="space-y-3 bg-[#2F6B4F]/5 p-4 rounded-[6px] border border-[#2F6B4F]/30">
                      <div className="text-sm font-medium text-[#2F6B4F]">Confirm Academic Approval</div>
                      <Field label="Optional internal ledger verification note" id="approve-note">
                        <Input
                          id="approve-note"
                          placeholder="e.g. Verified against institute examination ledger."
                          value={reviewerNote}
                          onChange={(e) => setReviewerNote(e.target.value)}
                        />
                      </Field>
                      <div className="flex gap-2">
                        <Button variant="primary" onClick={() => handleDecide('APPROVE')} className="bg-[#2F6B4F] hover:bg-[#25563f] border-[#2F6B4F]">
                          Confirm Verification
                        </Button>
                        <Button variant="ghost" onClick={() => setReviewAction(null)}>Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 bg-[#A63D2F]/5 p-4 rounded-[6px] border border-[#A63D2F]/30">
                      <div className="text-sm font-medium text-[#A63D2F]">Provide Specific Rejection Reason (Required)</div>
                      <Field label="Rejection Note (shown to student)" required id="reject-note" hint="Minimum 10 characters explaining what needs correction.">
                        <Input
                          id="reject-note"
                          required
                          placeholder="e.g. Marksheet is illegible. Please upload clear scan of Sem 4 marksheet."
                          value={reviewerNote}
                          onChange={(e) => setReviewerNote(e.target.value)}
                        />
                      </Field>
                      <div className="flex gap-2">
                        <Button variant="destructive" onClick={() => handleDecide('REJECT')}>
                          Confirm Rejection
                        </Button>
                        <Button variant="ghost" onClick={() => setReviewAction(null)}>Cancel</Button>
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
