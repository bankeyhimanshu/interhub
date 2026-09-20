import React, { useState, useEffect } from 'react';
import {
  StudentProfile,
  StudentAcademics,
  Certificate,
  StudentSkillSelection,
  StudentChecklist,
  College,
  Skill,
  User,
} from '../types';
import { apiClient } from '../lib/api';
import { Button, Input, Select, Field, Card, Badge, Table, TableHead, TableRow, TableCell, EmptyState } from './Primitives';
import {
  CheckCircle,
  Clock,
  AlertTriangle,
  Upload,
  Trash2,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  FileText,
  Sparkles,
} from 'lucide-react';

interface StudentPortalProps {
  user: User;
  subview?: 'overview' | 'academics' | 'card' | 'opportunities';
}

export function StudentPortal({ user, subview = 'overview' }: StudentPortalProps) {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [academics, setAcademics] = useState<StudentAcademics | null>(null);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<StudentSkillSelection[]>([]);
  const [availableSkills, setAvailableSkills] = useState<Skill[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [checklist, setChecklist] = useState<StudentChecklist | null>(null);

  // Flow step for onboarding / review
  const [activeTab, setActiveTab] = useState<'profile' | 'academics' | 'certificates' | 'skills' | 'submit'>('profile');

  // Editing forms state
  const [profileForm, setProfileForm] = useState<{
    fullName: string;
    city: string;
    state: string;
    dateOfBirth: string;
    gender: 'male' | 'female' | 'non_binary' | 'prefer_not_to_say';
    bio: string;
    githubUrl: string;
    linkedinUrl: string;
    portfolioUrl: string;
  }>({
    fullName: '',
    city: '',
    state: '',
    dateOfBirth: '',
    gender: 'prefer_not_to_say',
    bio: '',
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
  });

  const [academicsForm, setAcademicsForm] = useState({
    collegeId: '',
    collegeNameOther: '',
    course: 'B.Tech',
    branch: 'Computer Engineering',
    enrolmentNumber: '',
    year: 3,
    semester: 5,
    scoringType: 'CGPA' as 'CGPA' | 'PERCENTAGE',
    scoreValue: 8.5,
    expectedGraduationYear: 2027,
  });

  // Certificate upload modal state
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certDate, setCertDate] = useState('');
  const [certFile, setCertFile] = useState<File | null>(null);
  const [certUploadError, setCertUploadError] = useState('');

  // Status message alerts
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [user.id]);

  const loadData = async () => {
    const p = await apiClient.getStudentProfile(user.id);
    setProfile(p);
    setProfileForm({
      fullName: p.fullName || user.fullName,
      city: p.city || '',
      state: p.state || '',
      dateOfBirth: p.dateOfBirth || '',
      gender: p.gender || 'prefer_not_to_say',
      bio: p.bio || '',
      githubUrl: p.githubUrl || '',
      linkedinUrl: p.linkedinUrl || '',
      portfolioUrl: p.portfolioUrl || '',
    });

    const a = await apiClient.getStudentAcademics(user.id);
    setAcademics(a);
    setAcademicsForm({
      collegeId: a.collegeId || '',
      collegeNameOther: a.collegeNameOther || '',
      course: a.course || 'B.Tech',
      branch: a.branch || 'Computer Engineering',
      enrolmentNumber: a.enrolmentNumber || '',
      year: a.year || 3,
      semester: a.semester || 5,
      scoringType: a.scoringType || 'CGPA',
      scoreValue: a.scoreValue || 8.5,
      expectedGraduationYear: a.expectedGraduationYear || 2027,
    });

    const certs = await apiClient.getStudentCertificates(user.id);
    setCertificates(certs);

    const sk = await apiClient.getStudentSkills(user.id);
    setSelectedSkills(sk);

    const allSkills = await apiClient.getSkills();
    setAvailableSkills(allSkills);

    const cols = await apiClient.getColleges();
    setColleges(cols.filter((c) => c.status === 'ACTIVE'));

    const cl = await apiClient.getStudentChecklist(user.id);
    setChecklist(cl);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setNoticeMessage(null);
    const updated = await apiClient.updateStudentProfile(user.id, profileForm);
    setProfile(updated);
    const cl = await apiClient.getStudentChecklist(user.id);
    setChecklist(cl);
    setNoticeMessage('Profile details saved.');
  };

  const handleSaveAcademics = async (e: React.FormEvent) => {
    e.preventDefault();
    setNoticeMessage(null);
    setWarningMessage(null);

    const res = await apiClient.updateStudentAcademics(user.id, academicsForm);
    setAcademics(res.academics);
    const cl = await apiClient.getStudentChecklist(user.id);
    setChecklist(cl);

    if (res.statusFlipped) {
      setWarningMessage(
        'Verified academics field was edited. Status has automatically flipped back to PENDING and logged to audit trail.'
      );
    } else {
      setNoticeMessage('Academic details saved.');
    }
  };

  const handleToggleSkill = async (skillId: string) => {
    const isSelected = selectedSkills.some((s) => s.skillId === skillId);
    let newSkillIds: string[];
    if (isSelected) {
      newSkillIds = selectedSkills.filter((s) => s.skillId !== skillId).map((s) => s.skillId);
    } else {
      newSkillIds = [...selectedSkills.map((s) => s.skillId), skillId];
    }
    const updated = await apiClient.setStudentSkills(user.id, newSkillIds);
    setSelectedSkills(updated);
    const cl = await apiClient.getStudentChecklist(user.id);
    setChecklist(cl);
  };

  const handleUploadCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCertUploadError('');
    if (!certTitle || !certIssuer || !certDate) {
      setCertUploadError('Please specify title, issuer and issue date.');
      return;
    }

    // Mock S3/MinIO upload
    const fileName = certFile ? certFile.name : `${certTitle.toLowerCase().replace(/\s+/g, '_')}.pdf`;
    const fileSize = certFile ? certFile.size : 1200000;

    // Check size rule (5 MB max)
    if (fileSize > 5 * 1024 * 1024) {
      setCertUploadError('File size exceeds the 5 MB limit.');
      return;
    }

    await apiClient.addCertificate(user.id, {
      title: certTitle,
      issuer: certIssuer,
      issueDate: certDate,
      fileName,
      fileKey: `certificates/${user.id}/${Date.now()}_${fileName}`,
      contentType: certFile?.type || 'application/pdf',
      fileSizeBytes: fileSize,
    });

    setCertTitle('');
    setCertIssuer('');
    setCertDate('');
    setCertFile(null);

    const updatedCerts = await apiClient.getStudentCertificates(user.id);
    setCertificates(updatedCerts);
    const cl = await apiClient.getStudentChecklist(user.id);
    setChecklist(cl);
    setNoticeMessage('Certificate uploaded successfully to secure storage.');
  };

  const handleDeleteCert = async (certId: string) => {
    await apiClient.deleteCertificate(user.id, certId);
    const updatedCerts = await apiClient.getStudentCertificates(user.id);
    setCertificates(updatedCerts);
    const cl = await apiClient.getStudentChecklist(user.id);
    setChecklist(cl);
    setNoticeMessage('Certificate removed.');
  };

  const handleSubmitVerification = async () => {
    setErrorMessage(null);
    const res = await apiClient.submitForVerification(user.id);
    if (!res.success) {
      setErrorMessage(res.error || 'Failed to submit.');
    } else {
      setNoticeMessage('Application submitted to your college guardian for verification.');
      await loadData();
    }
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'VERIFIED':
        return <Badge variant="leaf">VERIFIED BY GUARDIAN</Badge>;
      case 'PENDING':
        return <Badge variant="turmeric">WAITING ON GUARDIAN</Badge>;
      case 'REJECTED':
        return <Badge variant="brick">VERIFICATION REJECTED</Badge>;
      default:
        return <Badge variant="neutral">UNSUBMITTED</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Verification lifecycle status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4DCCB] pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading text-2xl font-bold text-[#1F1A17]">{user.fullName}</h2>
            {getStatusBadge(academics?.verificationStatus)}
          </div>
          <p className="text-[14px] text-[#6B6259]">
            {academics?.course} in {academics?.branch} • Year {academics?.year}, Semester {academics?.semester}
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs font-mono text-[#6B6259]">CHECKLIST PROGRESS</div>
          <div className="text-sm font-medium text-[#1F1A17]">
            {checklist?.canSubmit ? '100% Ready' : `${checklist?.missingItems.length ? 4 - checklist.missingItems.length : 0} of 4 Complete`}
          </div>
        </div>
      </div>

      {/* Notifications / Alerts */}
      {noticeMessage && (
        <div className="p-3 bg-[#2F6B4F]/10 border border-[#2F6B4F]/30 rounded-[6px] text-[13px] text-[#2F6B4F] flex items-center justify-between">
          <span>{noticeMessage}</span>
          <button onClick={() => setNoticeMessage(null)} className="text-xs font-mono">✕</button>
        </div>
      )}

      {warningMessage && (
        <div className="p-3 bg-[#A8741A]/10 border border-[#A8741A]/30 rounded-[6px] text-[13px] text-[#A8741A] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{warningMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 bg-[#A63D2F]/10 border border-[#A63D2F]/30 rounded-[6px] text-[13px] text-[#A63D2F]">
          {errorMessage}
        </div>
      )}

      {/* Rejection notice box if applicable */}
      {academics?.verificationStatus === 'REJECTED' && academics.reviewerNote && (
        <div className="p-4 bg-[#A63D2F]/10 border border-[#A63D2F]/30 rounded-[6px]">
          <div className="flex items-center gap-2 text-[#A63D2F] font-medium text-[14px] mb-1">
            <AlertTriangle className="w-4 h-4" />
            Guardian Reviewer Feedback:
          </div>
          <p className="text-[13px] text-[#1F1A17] font-medium italic">"{academics.reviewerNote}"</p>
          <p className="text-[12px] text-[#6B6259] mt-2">
            Please make the necessary corrections to your academic record or marksheets below, then resubmit for review.
          </p>
        </div>
      )}

      {/* Navigation tabs for Onboarding & Profile editing */}
      <div className="flex border-b border-[#E4DCCB] space-x-1 overflow-x-auto text-sm">
        <button
          onClick={() => setActiveTab('profile')}
          className={`px-3 py-2 border-b-2 font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'profile'
              ? 'border-[#B4532A] text-[#B4532A]'
              : 'border-transparent text-[#6B6259] hover:text-[#1F1A17]'
          }`}
        >
          1. Basic Profile
        </button>
        <button
          onClick={() => setActiveTab('academics')}
          className={`px-3 py-2 border-b-2 font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'academics'
              ? 'border-[#B4532A] text-[#B4532A]'
              : 'border-transparent text-[#6B6259] hover:text-[#1F1A17]'
          }`}
        >
          2. Academics & College
        </button>
        <button
          onClick={() => setActiveTab('certificates')}
          className={`px-3 py-2 border-b-2 font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'certificates'
              ? 'border-[#B4532A] text-[#B4532A]'
              : 'border-transparent text-[#6B6259] hover:text-[#1F1A17]'
          }`}
        >
          3. Marksheets & Proofs ({certificates.length})
        </button>
        <button
          onClick={() => setActiveTab('skills')}
          className={`px-3 py-2 border-b-2 font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'skills'
              ? 'border-[#B4532A] text-[#B4532A]'
              : 'border-transparent text-[#6B6259] hover:text-[#1F1A17]'
          }`}
        >
          4. Focus Skills ({selectedSkills.length})
        </button>
        <button
          onClick={() => setActiveTab('submit')}
          className={`px-3 py-2 border-b-2 font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'submit'
              ? 'border-[#B4532A] text-[#B4532A]'
              : 'border-transparent text-[#6B6259] hover:text-[#1F1A17]'
          }`}
        >
          5. Review & Verification
        </button>
      </div>

      {/* Tab 1: Profile */}
      {activeTab === 'profile' && (
        <Card>
          <h3 className="font-heading text-lg font-medium text-[#1F1A17] mb-1">Personal Details</h3>
          <p className="text-[13px] text-[#6B6259] mb-5">
            Your name, location and contact references shown on your candidate profile.
          </p>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Full Name" required id="p-name">
                <Input
                  id="p-name"
                  required
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                />
              </Field>

              <Field label="Date of Birth" id="p-dob">
                <Input
                  id="p-dob"
                  type="date"
                  value={profileForm.dateOfBirth}
                  onChange={(e) => setProfileForm({ ...profileForm, dateOfBirth: e.target.value })}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="City" required id="p-city">
                <Input
                  id="p-city"
                  required
                  placeholder="e.g. Pune"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                />
              </Field>

              <Field label="State" required id="p-state">
                <Input
                  id="p-state"
                  required
                  placeholder="e.g. Maharashtra"
                  value={profileForm.state}
                  onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                />
              </Field>
            </div>

            <Field label="Short Bio" id="p-bio" hint="1 to 2 sentences summarizing your technical focus.">
              <Input
                id="p-bio"
                placeholder="Passionate computer engineering student focusing on TypeScript and distributed systems."
                value={profileForm.bio}
                onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <Field label="GitHub Profile URL" id="p-git">
                <Input
                  id="p-git"
                  placeholder="https://github.com/..."
                  value={profileForm.githubUrl}
                  onChange={(e) => setProfileForm({ ...profileForm, githubUrl: e.target.value })}
                />
              </Field>
              <Field label="LinkedIn Profile URL" id="p-link">
                <Input
                  id="p-link"
                  placeholder="https://linkedin.com/in/..."
                  value={profileForm.linkedinUrl}
                  onChange={(e) => setProfileForm({ ...profileForm, linkedinUrl: e.target.value })}
                />
              </Field>
              <Field label="Portfolio URL" id="p-port">
                <Input
                  id="p-port"
                  placeholder="https://..."
                  value={profileForm.portfolioUrl}
                  onChange={(e) => setProfileForm({ ...profileForm, portfolioUrl: e.target.value })}
                />
              </Field>
            </div>

            <div className="flex justify-between pt-4 border-t border-[#E4DCCB]">
              <span className="text-xs text-[#6B6259]">Changes persist across sessions.</span>
              <div className="flex gap-2">
                <Button type="submit" variant="secondary">Save Profile</Button>
                <Button type="button" variant="primary" onClick={() => setActiveTab('academics')}>
                  Next: Academics <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          </form>
        </Card>
      )}

      {/* Tab 2: Academics */}
      {activeTab === 'academics' && (
        <Card>
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-heading text-lg font-medium text-[#1F1A17]">College & Academic Details</h3>
            {academics?.verificationStatus === 'VERIFIED' && (
              <span className="text-xs font-mono text-[#A8741A] bg-[#A8741A]/10 px-2 py-1 rounded">
                Note: Editing verified fields flips status to PENDING
              </span>
            )}
          </div>
          <p className="text-[13px] text-[#6B6259] mb-5">
            Your enrolment and course details will be cross-checked by your assigned college guardian.
          </p>

          <form onSubmit={handleSaveAcademics} className="space-y-4">
            <Field label="College / Institution" required id="acad-college" hint="Only registered, active colleges can verify credentials.">
              <Select
                id="acad-college"
                required
                value={academicsForm.collegeId}
                onChange={(e) => setAcademicsForm({ ...academicsForm, collegeId: e.target.value })}
              >
                <option value="">-- Select Your College --</option>
                {colleges.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name} ({col.city}, {col.state})
                  </option>
                ))}
                <option value="other">My college is not listed here</option>
              </Select>
            </Field>

            {academicsForm.collegeId === 'other' && (
              <Field
                label="Type your College Name"
                required
                id="acad-other"
                hint="You can complete your profile now, but you cannot submit for verification until your institution is registered on InternHub."
              >
                <Input
                  id="acad-other"
                  required
                  placeholder="Enter full college legal name"
                  value={academicsForm.collegeNameOther}
                  onChange={(e) => setAcademicsForm({ ...academicsForm, collegeNameOther: e.target.value })}
                />
              </Field>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Course / Degree" required id="acad-course">
                <Select
                  id="acad-course"
                  value={academicsForm.course}
                  onChange={(e) => setAcademicsForm({ ...academicsForm, course: e.target.value })}
                >
                  <option value="B.Tech">B.Tech / B.E.</option>
                  <option value="BCA">BCA</option>
                  <option value="MCA">MCA</option>
                  <option value="M.Tech">M.Tech</option>
                  <option value="B.Sc CS">B.Sc Computer Science</option>
                </Select>
              </Field>

              <Field label="Branch / Specialization" required id="acad-branch">
                <Select
                  id="acad-branch"
                  value={academicsForm.branch}
                  onChange={(e) => setAcademicsForm({ ...academicsForm, branch: e.target.value })}
                >
                  <option value="Computer Engineering">Computer Engineering</option>
                  <option value="Information Technology">Information Technology</option>
                  <option value="Electronics & Telecommunication">Electronics & Telecommunication</option>
                  <option value="Data Science & AI">Data Science & AI</option>
                  <option value="Electrical Engineering">Electrical Engineering</option>
                </Select>
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Enrolment / Roll Number" required id="acad-enrol">
                <Input
                  id="acad-enrol"
                  required
                  placeholder="e.g. PICT2023CE042"
                  value={academicsForm.enrolmentNumber}
                  onChange={(e) => setAcademicsForm({ ...academicsForm, enrolmentNumber: e.target.value })}
                />
              </Field>

              <Field label="Current Academic Year" required id="acad-year">
                <Select
                  id="acad-year"
                  value={academicsForm.year}
                  onChange={(e) => setAcademicsForm({ ...academicsForm, year: Number(e.target.value) })}
                >
                  <option value={1}>1st Year</option>
                  <option value={2}>2nd Year</option>
                  <option value={3}>3rd Year</option>
                  <option value={4}>4th Year</option>
                </Select>
              </Field>

              <Field label="Current Semester" required id="acad-sem">
                <Select
                  id="acad-sem"
                  value={academicsForm.semester}
                  onChange={(e) => setAcademicsForm({ ...academicsForm, semester: Number(e.target.value) })}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>Semester {s}</option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Score Format" required id="acad-score-type">
                <Select
                  id="acad-score-type"
                  value={academicsForm.scoringType}
                  onChange={(e) => setAcademicsForm({ ...academicsForm, scoringType: e.target.value as any })}
                >
                  <option value="CGPA">CGPA (out of 10.0)</option>
                  <option value="PERCENTAGE">Percentage (%)</option>
                </Select>
              </Field>

              <Field label={academicsForm.scoringType === 'CGPA' ? 'Current CGPA' : 'Aggregate %'} required id="acad-val">
                <Input
                  id="acad-val"
                  type="number"
                  step="0.01"
                  required
                  placeholder={academicsForm.scoringType === 'CGPA' ? '8.50' : '82.5'}
                  value={academicsForm.scoreValue}
                  onChange={(e) => setAcademicsForm({ ...academicsForm, scoreValue: Number(e.target.value) })}
                />
              </Field>

              <Field label="Expected Graduation Year" required id="acad-grad">
                <Input
                  id="acad-grad"
                  type="number"
                  required
                  value={academicsForm.expectedGraduationYear}
                  onChange={(e) => setAcademicsForm({ ...academicsForm, expectedGraduationYear: Number(e.target.value) })}
                />
              </Field>
            </div>

            <div className="flex justify-between pt-4 border-t border-[#E4DCCB]">
              <Button type="button" variant="outline" onClick={() => setActiveTab('profile')}>
                <ArrowLeft className="w-4 h-4 mr-1" /> Back
              </Button>
              <div className="flex gap-2">
                <Button type="submit" variant="secondary">Save Academics</Button>
                <Button type="button" variant="primary" onClick={() => setActiveTab('certificates')}>
                  Next: Proofs & Marksheets <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          </form>
        </Card>
      )}

      {/* Tab 3: Marksheets & Proofs */}
      {activeTab === 'certificates' && (
        <div className="space-y-6">
          <Card>
            <h3 className="font-heading text-lg font-medium text-[#1F1A17] mb-1">Add Academic Marksheet / Proof</h3>
            <p className="text-[13px] text-[#6B6259] mb-4">
              Upload your semester grade card or university gazette copy for guardian verification. Files are encrypted and served via short-lived signed URLs (5 MB max, PDF/PNG/JPG).
            </p>

            {certUploadError && (
              <div className="mb-4 p-2.5 bg-[#A63D2F]/10 border border-[#A63D2F]/30 rounded-[6px] text-xs text-[#A63D2F]">
                {certUploadError}
              </div>
            )}

            <form onSubmit={handleUploadCertificate} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <Field label="Document / Marksheet Title" required id="cert-title">
                <Input
                  id="cert-title"
                  placeholder="e.g. Sem 4 Official Grade Sheet"
                  value={certTitle}
                  onChange={(e) => setCertTitle(e.target.value)}
                />
              </Field>

              <Field label="Issuing Authority" required id="cert-issuer">
                <Input
                  id="cert-issuer"
                  placeholder="e.g. Savitribai Phule Pune University"
                  value={certIssuer}
                  onChange={(e) => setCertIssuer(e.target.value)}
                />
              </Field>

              <Field label="Issue Date" required id="cert-date">
                <Input
                  id="cert-date"
                  type="date"
                  value={certDate}
                  onChange={(e) => setCertDate(e.target.value)}
                />
              </Field>

              <div className="sm:col-span-2">
                <Field label="Select File (PDF, PNG, JPG)" id="cert-file">
                  <Input
                    id="cert-file"
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setCertFile(e.target.files ? e.target.files[0] : null)}
                  />
                </Field>
              </div>

              <div>
                <Button type="submit" variant="primary" className="w-full">
                  <Upload className="w-4 h-4 mr-2" /> Upload to MinIO
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <h3 className="font-heading text-lg font-medium text-[#1F1A17] mb-3">Uploaded Academic Records</h3>
            {certificates.length === 0 ? (
              <EmptyState
                title="No documents uploaded yet"
                description="Upload at least your most recent semester marksheet so your guardian can review and verify your score."
              />
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell isHeader>Document Title</TableCell>
                    <TableCell isHeader>Issuing Authority</TableCell>
                    <TableCell isHeader>Issue Date</TableCell>
                    <TableCell isHeader>File & Size</TableCell>
                    <TableCell isHeader className="text-right">Action</TableCell>
                  </TableRow>
                </TableHead>
                <tbody>
                  {certificates.map((cert) => (
                    <TableRow key={cert.id}>
                      <TableCell className="font-medium text-[#1F1A17]">{cert.title}</TableCell>
                      <TableCell className="text-[#6B6259]">{cert.issuer}</TableCell>
                      <TableCell className="font-mono text-xs text-[#6B6259]">{cert.issueDate}</TableCell>
                      <TableCell className="font-mono text-xs text-[#1F1A17]">
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-[#B4532A]" />
                          {cert.fileName} ({(cert.fileSizeBytes / 1024 / 1024).toFixed(2)} MB)
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteCert(cert.id)}
                          className="text-[#A63D2F] hover:bg-[#A63D2F]/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </tbody>
              </Table>
            )}

            <div className="flex justify-between pt-5 mt-5 border-t border-[#E4DCCB]">
              <Button type="button" variant="outline" onClick={() => setActiveTab('academics')}>
                <ArrowLeft className="w-4 h-4 mr-1" /> Back
              </Button>
              <Button type="button" variant="primary" onClick={() => setActiveTab('skills')}>
                Next: Focus Skills <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Tab 4: Skills Picker */}
      {activeTab === 'skills' && (
        <Card>
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-heading text-lg font-medium text-[#1F1A17]">Select Focus Skills for Assessment</h3>
            <Badge variant="chai">{selectedSkills.length} Selected</Badge>
          </div>
          <p className="text-[13px] text-[#6B6259] mb-4">
            Pick the programming languages, frameworks and foundations you wish to benchmark. Your Intern Card will display scores for each assessed skill.
          </p>

          {['Web Development', 'Programming Foundations', 'Data & AI', 'Cloud & Systems', 'Mobile Development'].map((domain) => {
            const domainSkills = availableSkills.filter((s) => s.domain === domain);
            return (
              <div key={domain} className="mb-5">
                <div className="text-xs font-mono uppercase text-[#6B6259] mb-2">{domain}</div>
                <div className="flex flex-wrap gap-2">
                  {domainSkills.map((s) => {
                    const isSelected = selectedSkills.some((sel) => sel.skillId === s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleToggleSkill(s.id)}
                        className={`px-3 py-1.5 rounded-[6px] text-xs font-medium border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#B4532A] text-[#FFFDF8] border-[#B4532A]'
                            : 'bg-[#FFFDF8] text-[#1F1A17] border-[#E4DCCB] hover:bg-[#F7F3EA]'
                        }`}
                      >
                        {isSelected && '✓ '}
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex justify-between pt-5 border-t border-[#E4DCCB]">
            <Button type="button" variant="outline" onClick={() => setActiveTab('certificates')}>
              <ArrowLeft className="w-4 h-4 mr-1" /> Back
            </Button>
            <Button type="button" variant="primary" onClick={() => setActiveTab('submit')}>
              Next: Review & Submit <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </Card>
      )}

      {/* Tab 5: Review & Submit */}
      {activeTab === 'submit' && (
        <div className="space-y-6">
          <Card>
            <h3 className="font-heading text-xl font-medium text-[#1F1A17] mb-2">
              Review Credentials & Submit for Guardian Verification
            </h3>
            <p className="text-[14px] text-[#6B6259] mb-5">
              Before submitting, confirm that your declared marksheet matches your college enrolment records.
            </p>

            {/* Checklist items status */}
            <div className="space-y-3 mb-6">
              <div className="flex items-center justify-between p-3 bg-[#F7F3EA] rounded-[6px] border border-[#E4DCCB]">
                <div className="flex items-center gap-2.5">
                  {checklist?.profileComplete ? (
                    <CheckCircle className="w-5 h-5 text-[#2F6B4F]" />
                  ) : (
                    <Clock className="w-5 h-5 text-[#A8741A]" />
                  )}
                  <div>
                    <div className="text-[14px] font-medium text-[#1F1A17]">1. Basic Profile</div>
                    <div className="text-[12px] text-[#6B6259]">
                      {profile?.fullName}, {profile?.city}, {profile?.state}
                    </div>
                  </div>
                </div>
                <Badge variant={checklist?.profileComplete ? 'leaf' : 'turmeric'}>
                  {checklist?.profileComplete ? 'COMPLETE' : 'INCOMPLETE'}
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 bg-[#F7F3EA] rounded-[6px] border border-[#E4DCCB]">
                <div className="flex items-center gap-2.5">
                  {checklist?.collegeMapped ? (
                    <CheckCircle className="w-5 h-5 text-[#2F6B4F]" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-[#A63D2F]" />
                  )}
                  <div>
                    <div className="text-[14px] font-medium text-[#1F1A17]">2. Accredited College</div>
                    <div className="text-[12px] text-[#6B6259]">
                      {academics?.collegeId === 'other'
                        ? `Unmapped: "${academics.collegeNameOther}"`
                        : colleges.find((c) => c.id === academics?.collegeId)?.name || 'Not selected'}
                    </div>
                  </div>
                </div>
                <Badge variant={checklist?.collegeMapped ? 'leaf' : 'brick'}>
                  {checklist?.collegeMapped ? 'MAPPED' : 'UNMAPPED'}
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 bg-[#F7F3EA] rounded-[6px] border border-[#E4DCCB]">
                <div className="flex items-center gap-2.5">
                  {checklist?.academicsFilled ? (
                    <CheckCircle className="w-5 h-5 text-[#2F6B4F]" />
                  ) : (
                    <Clock className="w-5 h-5 text-[#A8741A]" />
                  )}
                  <div>
                    <div className="text-[14px] font-medium text-[#1F1A17]">3. Enrolment & CGPA Details</div>
                    <div className="text-[12px] text-[#6B6259]">
                      {academics?.enrolmentNumber} • {academics?.scoreValue} {academics?.scoringType}
                    </div>
                  </div>
                </div>
                <Badge variant={checklist?.academicsFilled ? 'leaf' : 'turmeric'}>
                  {checklist?.academicsFilled ? 'FILLED' : 'MISSING'}
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 bg-[#F7F3EA] rounded-[6px] border border-[#E4DCCB]">
                <div className="flex items-center gap-2.5">
                  {(checklist?.skillsSelectedCount || 0) > 0 ? (
                    <CheckCircle className="w-5 h-5 text-[#2F6B4F]" />
                  ) : (
                    <Clock className="w-5 h-5 text-[#A8741A]" />
                  )}
                  <div>
                    <div className="text-[14px] font-medium text-[#1F1A17]">4. Focus Skills Selected</div>
                    <div className="text-[12px] text-[#6B6259]">
                      {selectedSkills.map((s) => s.skillName).join(', ') || 'None selected'}
                    </div>
                  </div>
                </div>
                <Badge variant={(checklist?.skillsSelectedCount || 0) > 0 ? 'leaf' : 'turmeric'}>
                  {checklist?.skillsSelectedCount} Skills
                </Badge>
              </div>
            </div>

            {/* Verification State Actions */}
            {academics?.verificationStatus === 'UNSUBMITTED' && (
              <div className="p-4 bg-[#FFFDF8] border border-[#E4DCCB] rounded-[6px] flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-[15px] text-[#1F1A17]">Ready for submission?</div>
                  <p className="text-[13px] text-[#6B6259]">
                    Submitting locks your record in the guardian queue for your college.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="lg"
                  disabled={!checklist?.canSubmit}
                  onClick={handleSubmitVerification}
                >
                  Submit for Verification
                </Button>
              </div>
            )}

            {academics?.verificationStatus === 'PENDING' && (
              <div className="p-4 bg-[#A8741A]/10 border border-[#A8741A]/30 rounded-[6px]">
                <div className="flex items-center gap-2 text-[#A8741A] font-medium text-[15px] mb-1">
                  <Clock className="w-5 h-5" />
                  Waiting on your guardian
                </div>
                <p className="text-[13px] text-[#1F1A17]">
                  Submitted on {new Date(academics.submittedAt || '').toLocaleDateString()}. Waiting for {academics.daysWaiting || 1} day(s).
                </p>
                <p className="text-[12px] text-[#6B6259] mt-2">
                  Colleges review records in batches. A reminder alert automatically fires to your guardian if pending over 5 days.
                </p>
              </div>
            )}

            {academics?.verificationStatus === 'VERIFIED' && (
              <div className="p-4 bg-[#2F6B4F]/10 border border-[#2F6B4F]/30 rounded-[6px]">
                <div className="flex items-center gap-2 text-[#2F6B4F] font-medium text-[15px] mb-1">
                  <CheckCircle className="w-5 h-5" />
                  Academics Officially Verified
                </div>
                <p className="text-[13px] text-[#1F1A17]">
                  Verified on {new Date(academics.reviewedAt || '').toLocaleDateString()}.
                </p>
                {academics.reviewerNote && (
                  <p className="text-[12px] font-mono text-[#2F6B4F] mt-1">Note: {academics.reviewerNote}</p>
                )}
              </div>
            )}

            {academics?.verificationStatus === 'REJECTED' && (
              <div className="p-4 bg-[#A63D2F]/10 border border-[#A63D2F]/30 rounded-[6px] flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-[15px] text-[#A63D2F]">Verification Rejected</div>
                  <p className="text-[13px] text-[#1F1A17]">
                    Review the guardian note, edit your fields above, and click resubmit.
                  </p>
                </div>
                <Button variant="primary" onClick={handleSubmitVerification}>
                  Resubmit for Review
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
