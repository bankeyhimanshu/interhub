// Core Types for InternHub

export type UserRole = 'student' | 'guardian' | 'college_admin' | 'company' | 'super_admin';

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  role: UserRole;
  emailVerified: boolean;
  phoneVerified: boolean;
  emailVerifiedAt?: string;
  phoneVerifiedAt?: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
  // Metadata depending on role
  collegeId?: string;
  collegeName?: string;
  companyId?: string;
  companyName?: string;
  department?: string;
  designation?: string;
}

export interface College {
  id: string;
  name: string;
  city: string;
  state: string;
  address?: string;
  officialDomain: string;
  website?: string;
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED';
  adminUserId?: string;
  adminName?: string;
  adminEmail?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Guardian {
  id: string;
  userId: string;
  collegeId: string;
  fullName: string;
  email: string;
  designation: string;
  department: string;
  assignedBranches: string[];
  assignedYears: number[];
  isActive: boolean;
  createdAt: string;
  inviteToken?: string;
  inviteExpiresAt?: string;
}

export interface StudentProfile {
  id: string;
  userId: string;
  fullName: string;
  dateOfBirth?: string;
  gender?: 'female' | 'male' | 'non_binary' | 'prefer_not_to_say';
  city: string;
  state: string;
  bio?: string;
  portfolioUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  updatedAt: string;
}

export type AcademicVerificationStatus = 'UNSUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface StudentAcademics {
  id: string;
  studentId: string;
  collegeId?: string;
  collegeNameOther?: string;
  course: string; // e.g. B.Tech, BCA, MCA, M.Tech
  branch: string; // e.g. Computer Science, Information Technology, Electronics
  enrolmentNumber: string;
  year: number; // 1, 2, 3, 4
  semester: number; // 1 to 8
  scoringType: 'CGPA' | 'PERCENTAGE';
  scoreValue?: number; // e.g. 8.42 or 84.2
  expectedGraduationYear: number;
  verificationStatus: AcademicVerificationStatus;
  guardianId?: string;
  submittedAt?: string;
  reviewedByGuardianId?: string;
  reviewedAt?: string;
  reviewerNote?: string;
  daysWaiting?: number;
  updatedAt: string;
}

export interface Certificate {
  id: string;
  studentId: string;
  title: string;
  issuer: string;
  issueDate: string;
  credentialUrl?: string;
  fileName: string;
  fileKey: string;
  contentType: string;
  fileSizeBytes: number;
  createdAt: string;
}

export interface Skill {
  id: string;
  name: string;
  slug: string;
  domain: 'Web Development' | 'Programming Foundations' | 'Data & AI' | 'Cloud & Systems' | 'Mobile Development';
  isActive: boolean;
  description?: string;
}

export interface StudentSkillSelection {
  skillId: string;
  skillName: string;
  domain: string;
  selectedAt: string;
}

// ----------------------------------------------------
// PART 4: ASSESSMENTS & SCORING
// ----------------------------------------------------

export type QuestionType = 'MCQ_SINGLE' | 'SHORT_ANSWER';

export interface RubricCriterion {
  id: string;
  description: string;
  weight: number; // weights sum to 1.0
  whatGoodLooksLike: string;
  commonMistakes: string[];
}

export interface AssessmentQuestion {
  id: string;
  skillId: string;
  component: string; // e.g., 'Syntax & Semantics', 'Async & Event Loop', 'State Management'
  type: QuestionType;
  difficulty: 1 | 2 | 3;
  prompt: string;
  options?: { id: string; text: string }[];
  correctOptionId?: string; // Hidden when serving to student
  rubric?: RubricCriterion[]; // Hidden when serving to student
  explanation: string; // Shown after results
  isActive: boolean;
}

export interface AssessmentConfig {
  id: string;
  skillId: string;
  skillName: string;
  version: string; // e.g. 'v1'
  status: 'ACTIVE' | 'ARCHIVED';
  durationMinutes: number;
  cooldownDays: number; // e.g. 14 days retake cooldown
  questionMix: {
    mcqCount: number;
    shortAnswerCount: number;
    totalQuestions: number;
  };
}

export type AttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'EVALUATION_PENDING' | 'SCORED' | 'EXPIRED';

export interface EvaluationCriterionResult {
  criterionId: string;
  marksEarned: number; // 0 to 1
  weight: number;
  quotedEvidence: string;
  feedback: string;
}

export interface ShortAnswerEvaluation {
  rawModelOutput?: string;
  criteriaMarks: EvaluationCriterionResult[];
  modelName: string;
  promptVersion: string;
  evaluatedAt: string;
  earnedPoints: number; // 0 to 100
}

export interface AssessmentAnswer {
  questionId: string;
  answerOptionId?: string; // for MCQ
  answerText?: string; // for short answer
  isFlaggedForLater?: boolean;
  isCorrect?: boolean; // computed on submit for MCQ
  evaluation?: ShortAnswerEvaluation;
  earnedPoints?: number;
}

export interface AssessmentAttempt {
  id: string;
  studentId: string;
  skillId: string;
  skillName: string;
  assessmentVersion: string;
  status: AttemptStatus;
  startedAt: string;
  expiresAt: string;
  submittedAt?: string;
  questionIds: string[];
  currentAnswers: Record<string, AssessmentAnswer>;
  currentPosition: number;
  mcqPoints?: number;
  shortAnswerPoints?: number;
  totalScore?: number; // 0 to 100
}

export interface ComponentBreakdown {
  component: string;
  score: number; // 0 to 100
  questionsCount: number;
}

export interface SkillScore {
  id: string;
  studentId: string;
  skillId: string;
  skillName: string;
  score: number; // 0 to 100
  componentBreakdown: ComponentBreakdown[];
  attemptId: string;
  assessmentVersion: string;
  assessedAt: string;
}

// ----------------------------------------------------
// PART 5: INTERN CARD
// ----------------------------------------------------

export interface InternCard {
  id: string;
  studentId: string;
  studentName: string;
  collegeName: string;
  course: string;
  branch: string;
  year: number;
  enrolmentNumber: string;
  verificationStatus: AcademicVerificationStatus;
  verifiedAt?: string;
  unverifiedReason?: string;
  overallScore: number | null; // 0 to 100
  skillsAssessedCount: number;
  skillScores: SkillScore[];
  feedbackSummary: Record<string, any>;
  lastUpdatedAt: string;
  version: number;
}

// ----------------------------------------------------
// PART 6: COMPANIES & INTERNSHIP POSTINGS
// ----------------------------------------------------

export type CompanyVerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';

export interface Company {
  id: string;
  representativeUserId: string;
  name: string;
  website: string;
  industry: string;
  sizeBand: '1-10' | '11-50' | '51-200' | '201-500' | '500+';
  city: string;
  about: string;
  workEmailDomain: string;
  cinOrGst?: string;
  linkedInUrl?: string;
  verificationStatus: CompanyVerificationStatus;
  reviewerUserId?: string;
  reviewedAt?: string;
  reviewerNote?: string;
  createdAt: string;
  updatedAt: string;
}

export type WorkMode = 'ONSITE' | 'REMOTE' | 'HYBRID';
export type InternshipStatus = 'DRAFT' | 'APPLICATION_OPEN' | 'CLOSED' | 'TAKEN_DOWN';

export interface InternshipSkillRequirement {
  skillId: string;
  skillName: string;
  minimumLevel: number; // 0 to 100, default 60
  weight: number; // 1 to 5
  isRequired: boolean;
}

export interface Internship {
  id: string;
  companyId: string;
  companyName: string;
  companyVerified: boolean;
  title: string;
  description: string;
  responsibilities: string[];
  workMode: WorkMode;
  city: string;
  durationWeeks: number;
  startDate: string;
  stipendMinInr: number;
  stipendMaxInr: number;
  isUnpaid: boolean;
  openings: number;
  applicationDeadline: string;
  allowedBranches: string[];
  minimumYear: number;
  minimumCgpa?: number;
  requiresVerification: boolean;
  status: InternshipStatus;
  takenDownReason?: string;
  skills: InternshipSkillRequirement[];
  applicantsCount?: number;
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------
// PART 7 & PART 8: MATCHING, APPLICATIONS, ENROLLMENTS & FEEDBACK
// ----------------------------------------------------

export interface SkillMatchBreakdownItem {
  skillId: string;
  skillName: string;
  studentScore?: number;
  requiredLevel: number;
  weight: number;
  isRequired: boolean;
  meetsRequirement: boolean;
  statusText: string; // e.g. "React: you're at 86, they want 70"
  companyObservedBonus?: number; // feedback bonus (up to 5 points)
}

export interface MatchEvaluationResult {
  internshipId: string;
  matchScore: number; // 0 to 100
  passedCutoff: boolean; // matchScore >= 40
  breakdown: SkillMatchBreakdownItem[];
  feedbackBonusTotal: number;
  eligibility: {
    eligible: boolean;
    failedReasons: string[];
  };
}

export type ApplicationStatus =
  | 'APPLIED'
  | 'SHORTLISTED'
  | 'INTERVIEW'
  | 'SELECTED'
  | 'INTERNSHIP_STARTED'
  | 'INTERNSHIP_COMPLETED'
  | 'FEEDBACK_PENDING'
  | 'FEEDBACK_SUBMITTED'
  | 'REJECTED'
  | 'WITHDRAWN';

export interface ApplicationStatusHistoryItem {
  status: ApplicationStatus;
  changedAt: string;
  changedByUserId: string;
  changedByName: string;
  note?: string;
}

export interface Application {
  id: string;
  internshipId: string;
  internshipTitle: string;
  companyId: string;
  companyName: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentCollege: string;
  studentBranch: string;
  studentYear: number;
  studentCgpa?: number;
  studentVerified: boolean;
  note?: string;
  status: ApplicationStatus;
  rejectionReason?: string;
  matchScoreSnapshot: number;
  matchBreakdownSnapshot: SkillMatchBreakdownItem[];
  eligibilitySnapshot: string[];
  statusHistory: ApplicationStatusHistoryItem[];
  appliedAt: string;
  updatedAt: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  internshipId: string;
  studentId: string;
  companyId: string;
  companyName: string;
  internshipTitle: string;
  mode: 'ONLINE' | 'ONSITE';
  scheduledAt: string; // ISO datetime
  meetingLinkOrPlace: string;
  notes: string;
  studentStatus: 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'RESCHEDULE_REQUESTED';
  rescheduleNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InternshipEnrollment {
  id: string;
  applicationId: string;
  internshipId: string;
  internshipTitle: string;
  studentId: string;
  studentName: string;
  companyId: string;
  companyName: string;
  startDate: string;
  plannedEndDate: string;
  actualCompletionDate?: string;
  status: 'ACTIVE' | 'COMPLETED' | 'TERMINATED';
  createdAt: string;
  updatedAt: string;
}

export interface SkillRatingObservation {
  skillId: string;
  skillName: string;
  rating: number; // 1 to 5
}

export interface InternshipFeedback {
  id: string;
  enrollmentId: string;
  applicationId: string;
  studentId: string;
  companyId: string;
  companyName: string;
  internshipTitle: string;
  technicalSkills: number; // 1 to 5
  communication: number; // 1 to 5
  ownershipReliability: number; // 1 to 5
  learningSpeed: number; // 1 to 5
  professionalism: number; // 1 to 5
  overallAverage: number;
  skillRatings: SkillRatingObservation[];
  strengths: string;
  areasForImprovement: string;
  wouldHostAgain: boolean;
  submittedAt: string;
  lockedAt: string; // 48h after submission
  updatedAt: string;
}

export interface CardFeedbackSummary {
  averageRating: number;
  completedInternshipsCount: number;
  dimensionAverages: {
    technicalSkills: number;
    communication: number;
    ownershipReliability: number;
    learningSpeed: number;
    professionalism: number;
  };
  skillObservations: Array<{
    skillName: string;
    companyName: string;
    rating: number;
    observedAt: string;
  }>;
  recentTestimonials: Array<{
    companyName: string;
    internshipTitle: string;
    strengths: string;
    areasForImprovement: string;
    wouldHostAgain: boolean;
    submittedAt: string;
  }>;
}

export interface SkillDemandInsightItem {
  skillId: string;
  skillName: string;
  domain: string;
  postingsCount: number;
  openingsCount: number;
  assessedStudentsCount: number;
  averageAssessedScore: number;
  averageEmployerRating: number;
  demandIntensity: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'GROWING';
}

export interface NotificationPreference {
  emailVerifications: boolean;
  emailApplications: boolean;
  emailInterviews: boolean;
  emailMatches: boolean;
  emailFeedback: boolean;
}

// ----------------------------------------------------
// MISC / AUDIT / SESSION / NOTIFICATIONS
// ----------------------------------------------------

export interface InAppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'VERIFICATION_APPROVED' | 'VERIFICATION_REJECTED' | 'REMINDER' | 'COLLEGE_APPROVED' | 'SYSTEM' | 'ASSESSMENT_SCORED' | 'INTERNSHIP_NEW';
  read: boolean;
  createdAt: string;
}

export interface StudentChecklist {
  profileComplete: boolean;
  collegeMapped: boolean;
  academicsFilled: boolean;
  skillsSelectedCount: number;
  certificatesCount: number;
  canSubmit: boolean;
  verificationStatus: AcademicVerificationStatus;
  missingItems: string[];
  nextStepPrompt: string;
  submittedAt?: string;
  reviewerNote?: string;
}

export interface AuditLog {
  id: string;
  userId?: string;
  userEmail?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, any>;
  ipAddress: string;
  createdAt: string;
}

export interface OtpRecord {
  id: string;
  contact: string;
  type: 'email' | 'phone';
  code: string;
  attempts: number;
  maxAttempts: number;
  expiresAt: number;
  resendAvailableAt: number;
  verified: boolean;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: User;
  csrfToken: string;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
}
