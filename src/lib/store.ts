import {
  User,
  UserRole,
  AuditLog,
  OtpRecord,
  AuthSession,
  College,
  Guardian,
  StudentProfile,
  StudentAcademics,
  Certificate,
  Skill,
  StudentSkillSelection,
  StudentChecklist,
  InAppNotification,
  AcademicVerificationStatus,
  AssessmentConfig,
  AssessmentQuestion,
  AssessmentAttempt,
  AssessmentAnswer,
  SkillScore,
  InternCard,
  Company,
  Internship,
  Application,
  ApplicationStatus,
  ApplicationStatusHistoryItem,
  Interview,
  InternshipEnrollment,
  InternshipFeedback,
  CardFeedbackSummary,
  SkillDemandInsightItem,
  NotificationPreference,
  SkillMatchBreakdownItem,
  MatchEvaluationResult,
} from '../types';
import { checkEligibility, scoreMatch, evaluateCandidateMatch } from './matching';
import {
  SEED_COLLEGES,
  SEED_SKILLS,
  SEED_GUARDIANS,
  SEED_STUDENTS_DATA,
} from './studentData';
import { ALL_ASSESSMENT_QUESTIONS, ASSESSMENT_CONFIGS } from './seeds/questions';
import { evaluatorClient } from './evaluator';

class MemoryStore {
  private users: User[] = [];
  private passwords: Record<string, string> = {};
  private audits: AuditLog[] = [];
  private otps: Record<string, OtpRecord> = {};
  private rateLimits: Record<string, { count: number; resetAt: number }> = {};
  private session: AuthSession | null = null;
  private dispatchedLogs: { id: string; type: 'email' | 'phone'; recipient: string; subject: string; body: string; timestamp: string }[] = [];

  // Entities
  private colleges: College[] = [];
  private guardians: Guardian[] = [];
  private skills: Skill[] = [];
  private studentProfiles: Record<string, StudentProfile> = {};
  private studentAcademics: Record<string, StudentAcademics> = {};
  private certificates: Record<string, Certificate[]> = {};
  private studentSkills: Record<string, StudentSkillSelection[]> = {};
  private notifications: InAppNotification[] = [];

  // Part 4: Assessments
  private questions: AssessmentQuestion[] = [];
  private configs: AssessmentConfig[] = [];
  private attempts: Record<string, AssessmentAttempt> = {}; // attemptId -> attempt
  private studentSkillScores: Record<string, SkillScore[]> = {}; // studentId -> scores

  // Part 5: Intern Cards
  private internCards: Record<string, InternCard> = {}; // studentId -> InternCard

  // Part 6: Companies & Internships
  private companies: Company[] = [];
  private internships: Internship[] = [];

  // Part 7 & 8: Applications, Interviews, Enrollments & Feedback
  private applications: Application[] = [];
  private interviews: Interview[] = [];
  private enrollments: InternshipEnrollment[] = [];
  private feedbackList: InternshipFeedback[] = [];
  private notificationPreferences: Record<string, NotificationPreference> = {};

  constructor() {
    this.init();
  }

  private init() {
    // 1. Colleges
    const storedColleges = localStorage.getItem('internhub_colleges');
    this.colleges = storedColleges ? JSON.parse(storedColleges) : [...SEED_COLLEGES];

    // 2. Skills
    this.skills = [...SEED_SKILLS];

    // 3. Guardians
    const storedGuardians = localStorage.getItem('internhub_guardians');
    this.guardians = storedGuardians ? JSON.parse(storedGuardians) : [...SEED_GUARDIANS];

    // 4. Questions & Configs
    this.questions = [...ALL_ASSESSMENT_QUESTIONS];
    this.configs = [...ASSESSMENT_CONFIGS];

    // 5. Load Students Data
    SEED_STUDENTS_DATA.forEach((s) => {
      this.studentProfiles[s.user.id] = { ...s.profile };
      this.studentAcademics[s.user.id] = { ...s.academics };
      this.certificates[s.user.id] = [...s.certificates];
      this.studentSkills[s.user.id] = [...s.skills];
    });

    // 6. Users
    const storedUsers = localStorage.getItem('internhub_users');
    if (storedUsers) {
      try {
        this.users = JSON.parse(storedUsers);
      } catch {
        this.loadDefaultUsers();
      }
    } else {
      this.loadDefaultUsers();
    }

    // Default demo passwords for all users
    this.users.forEach((u) => {
      this.passwords[u.email.toLowerCase()] = 'Demo@1234';
    });

    // 7. Audits
    const storedAudits = localStorage.getItem('internhub_audits');
    if (storedAudits) {
      try {
        this.audits = JSON.parse(storedAudits);
      } catch {
        this.audits = [];
      }
    }

    // 8. Session
    const storedSession = localStorage.getItem('internhub_session');
    if (storedSession) {
      try {
        this.session = JSON.parse(storedSession);
      } catch {
        this.session = null;
      }
    }

    // 9. Notifications
    const storedNotifs = localStorage.getItem('internhub_notifs');
    if (storedNotifs) {
      try {
        this.notifications = JSON.parse(storedNotifs);
      } catch {
        this.notifications = [];
      }
    }

    // 10. Load Attempts & Scores
    const storedScores = localStorage.getItem('internhub_scores');
    if (storedScores) {
      try {
        this.studentSkillScores = JSON.parse(storedScores);
      } catch {
        this.studentSkillScores = {};
      }
    } else {
      // Seed pre-assessed score for Aarav Deshmukh for demo
      this.studentSkillScores['usr-student-01'] = [
        {
          id: 'sc-01',
          studentId: 'usr-student-01',
          skillId: 'sk-js',
          skillName: 'JavaScript (ES2024)',
          score: 84,
          componentBreakdown: [
            { component: 'Syntax & Semantics', score: 90, questionsCount: 2 },
            { component: 'Async & Event Loop', score: 80, questionsCount: 3 },
            { component: 'Closures & Prototypes', score: 82, questionsCount: 2 },
          ],
          attemptId: 'att-seed-01',
          assessmentVersion: 'v1',
          assessedAt: '2026-09-15T10:30:00Z',
        },
        {
          id: 'sc-02',
          studentId: 'usr-student-01',
          skillId: 'sk-react',
          skillName: 'React & Frontend Architecture',
          score: 79,
          componentBreakdown: [
            { component: 'Components & JSX', score: 85, questionsCount: 2 },
            { component: 'Hooks & State', score: 75, questionsCount: 3 },
            { component: 'Reconciliation & Keys', score: 78, questionsCount: 2 },
          ],
          attemptId: 'att-seed-02',
          assessmentVersion: 'v1',
          assessedAt: '2026-09-17T14:10:00Z',
        },
      ];
    }

    // 11. Seed Companies & Internships (Part 6)
    this.initCompaniesAndInternships();

    // 12. Seed Applications, Interviews, Enrollments & Feedback (Part 7 & 8)
    this.initApplicationsAndFeedback();

    // 13. Rebuild cards for all seeded students
    this.rebuildAllInternCards();
  }

  private loadDefaultUsers() {
    this.users = [
      ...SEED_STUDENTS_DATA.map((s) => s.user),
      {
        id: 'usr-guardian-01',
        email: 'guardian@demo.internhub.test',
        fullName: 'Prof. Ananya Kulkarni',
        phone: '+919876543211',
        role: 'guardian',
        emailVerified: true,
        phoneVerified: true,
        isActive: true,
        collegeId: 'col-01',
        collegeName: 'Pune Institute of Computer Technology',
        department: 'Computer Engineering',
        createdAt: '2026-08-20T09:00:00Z',
        updatedAt: '2026-08-20T09:00:00Z',
      },
      {
        id: 'usr-guardian-02',
        email: 'deepak.joshi@pict.edu',
        fullName: 'Prof. Deepak Joshi',
        role: 'guardian',
        emailVerified: true,
        phoneVerified: true,
        isActive: true,
        collegeId: 'col-01',
        collegeName: 'Pune Institute of Computer Technology',
        department: 'Electronics & Telecommunication',
        createdAt: '2026-08-22T10:00:00Z',
        updatedAt: '2026-08-22T10:00:00Z',
      },
      {
        id: 'usr-college-01',
        email: 'college@demo.internhub.test',
        fullName: 'Dr. Rajeshwar Iyer',
        phone: '+919876543212',
        role: 'college_admin',
        emailVerified: true,
        phoneVerified: true,
        isActive: true,
        collegeId: 'col-01',
        collegeName: 'Pune Institute of Computer Technology',
        department: 'Dean of Academic Partnerships',
        createdAt: '2026-08-15T10:00:00Z',
        updatedAt: '2026-08-15T10:00:00Z',
      },
      {
        id: 'usr-company-01',
        email: 'company@demo.internhub.test',
        fullName: 'Vikramaditya Sengupta',
        phone: '+919876543213',
        role: 'company',
        emailVerified: true,
        phoneVerified: true,
        isActive: true,
        companyId: 'comp-01',
        companyName: 'Sahyadri Cloud Systems Pvt Ltd',
        createdAt: '2026-08-25T11:00:00Z',
        updatedAt: '2026-08-25T11:00:00Z',
      },
      {
        id: 'usr-admin-01',
        email: 'admin@demo.internhub.test',
        fullName: 'Pooja Narayan',
        phone: '+919876543214',
        role: 'super_admin',
        emailVerified: true,
        phoneVerified: true,
        isActive: true,
        createdAt: '2026-08-01T08:00:00Z',
        updatedAt: '2026-08-01T08:00:00Z',
      },
    ];
    this.saveUsers();
  }

  private initCompaniesAndInternships() {
    const storedCompanies = localStorage.getItem('internhub_companies');
    if (storedCompanies) {
      this.companies = JSON.parse(storedCompanies);
    } else {
      this.companies = [
        {
          id: 'comp-01',
          representativeUserId: 'usr-company-01',
          name: 'Sahyadri Cloud Systems Pvt Ltd',
          website: 'https://sahyadri-cloud.example.in',
          industry: 'Enterprise Software & Cloud Infrastructure',
          sizeBand: '51-200',
          city: 'Pune',
          about: 'Building resilient hybrid cloud telemetry and API integration tooling for Indian enterprises.',
          workEmailDomain: 'sahyadri-cloud.example.in',
          cinOrGst: 'U72900PN2021PTC198421',
          verificationStatus: 'VERIFIED',
          reviewedAt: '2026-08-26T10:00:00Z',
          reviewerNote: 'Verified GSTIN and corporate registrar filing.',
          createdAt: '2026-08-25T11:00:00Z',
          updatedAt: '2026-08-26T10:00:00Z',
        },
        {
          id: 'comp-02',
          representativeUserId: 'usr-comp-02',
          name: 'Vyoma Health Intelligence',
          website: 'https://vyoma-health.example.in',
          industry: 'Healthcare Technology',
          sizeBand: '11-50',
          city: 'Bengaluru',
          about: 'AI and computer vision models for primary health diagnostic centers in tier-2 districts.',
          workEmailDomain: 'vyoma-health.example.in',
          cinOrGst: '29AAACV1234M1Z5',
          verificationStatus: 'VERIFIED',
          reviewedAt: '2026-08-28T14:00:00Z',
          reviewerNote: 'Verified ministry startup registration.',
          createdAt: '2026-08-27T09:00:00Z',
          updatedAt: '2026-08-28T14:00:00Z',
        },
        {
          id: 'comp-03',
          representativeUserId: 'usr-comp-03',
          name: 'Nagarik Fintech Labs',
          website: 'https://nagarik-fin.example.in',
          industry: 'FinTech & Banking Services',
          sizeBand: '11-50',
          city: 'Mumbai',
          about: 'Next-generation UPI reconciliation engines and automated fraud prevention.',
          workEmailDomain: 'nagarik-fin.example.in',
          verificationStatus: 'PENDING',
          createdAt: '2026-09-18T11:00:00Z',
          updatedAt: '2026-09-18T11:00:00Z',
        },
      ];
      this.saveCompanies();
    }

    const storedInternships = localStorage.getItem('internhub_internships');
    if (storedInternships) {
      this.internships = JSON.parse(storedInternships);
    } else {
      this.internships = [
        {
          id: 'int-01',
          companyId: 'comp-01',
          companyName: 'Sahyadri Cloud Systems Pvt Ltd',
          companyVerified: true,
          title: 'Full Stack Engineering Intern (TypeScript & React)',
          description: 'Join our telemetry platform team to build real-time monitoring canvases, distributed query explorers, and responsive developer tooling.',
          responsibilities: [
            'Develop high-throughput React dashboards and canvas visualizers with clean component hierarchies.',
            'Integrate microservices and REST API telemetry endpoints with robust error boundary handling.',
            'Collaborate on automated unit testing and component regression suites.',
          ],
          workMode: 'HYBRID',
          city: 'Pune',
          durationWeeks: 24,
          startDate: '2026-10-15',
          stipendMinInr: 25000,
          stipendMaxInr: 32000,
          isUnpaid: false,
          openings: 3,
          applicationDeadline: '2026-10-05',
          allowedBranches: ['Computer Engineering', 'Information Technology', 'Electronics & Telecommunication'],
          minimumYear: 3,
          minimumCgpa: 7.5,
          requiresVerification: true,
          status: 'APPLICATION_OPEN',
          skills: [
            { skillId: 'sk-js', skillName: 'JavaScript', minimumLevel: 70, weight: 5, isRequired: true },
            { skillId: 'sk-react', skillName: 'React', minimumLevel: 65, weight: 4, isRequired: true },
            { skillId: 'sk-git', skillName: 'Git', minimumLevel: 60, weight: 3, isRequired: false },
          ],
          applicantsCount: 5,
          createdAt: '2026-09-01T10:00:00Z',
          updatedAt: '2026-09-01T10:00:00Z',
        },
        {
          id: 'int-02',
          companyId: 'comp-02',
          companyName: 'Vyoma Health Intelligence',
          companyVerified: true,
          title: 'Python Backend & Data Pipeline Intern',
          description: 'Engineer robust ETL workflows and asynchronous message processing for healthcare diagnostic data feeds.',
          responsibilities: [
            'Construct scalable ingestion scripts in Python using asyncio and PostgreSQL.',
            'Optimize database schemas, write query indexes and maintain high data integrity.',
            'Build automated sanity checks for medical image metadata feeds.',
          ],
          workMode: 'REMOTE',
          city: 'Bengaluru',
          durationWeeks: 16,
          startDate: '2026-11-01',
          stipendMinInr: 30000,
          stipendMaxInr: 35000,
          isUnpaid: false,
          openings: 2,
          applicationDeadline: '2026-10-10',
          allowedBranches: ['Computer Engineering', 'Data Science & AI', 'Information Technology'],
          minimumYear: 3,
          minimumCgpa: 7.0,
          requiresVerification: true,
          status: 'APPLICATION_OPEN',
          skills: [
            { skillId: 'sk-py', skillName: 'Python', minimumLevel: 70, weight: 5, isRequired: true },
            { skillId: 'sk-sql', skillName: 'SQL', minimumLevel: 65, weight: 4, isRequired: true },
          ],
          applicantsCount: 8,
          createdAt: '2026-09-05T12:00:00Z',
          updatedAt: '2026-09-05T12:00:00Z',
        },
        {
          id: 'int-03',
          companyId: 'comp-01',
          companyName: 'Sahyadri Cloud Systems Pvt Ltd',
          companyVerified: true,
          title: 'Systems & Cloud Infrastructure Intern',
          description: 'Help automate multi-region cloud cluster deployment pipelines and container security scans.',
          responsibilities: [
            'Maintain Terraform configurations and CI/CD pipelines.',
            'Implement automated container vulnerability checks.',
          ],
          workMode: 'ONSITE',
          city: 'Pune',
          durationWeeks: 20,
          startDate: '2026-10-20',
          stipendMinInr: 28000,
          stipendMaxInr: 32000,
          isUnpaid: false,
          openings: 2,
          applicationDeadline: '2026-10-12',
          allowedBranches: ['Computer Engineering', 'Information Technology', 'Electrical Engineering'],
          minimumYear: 3,
          requiresVerification: true,
          status: 'APPLICATION_OPEN',
          skills: [
            { skillId: 'sk-git', skillName: 'Git', minimumLevel: 65, weight: 4, isRequired: true },
            { skillId: 'sk-py', skillName: 'Python', minimumLevel: 60, weight: 3, isRequired: false },
          ],
          applicantsCount: 3,
          createdAt: '2026-09-10T14:00:00Z',
          updatedAt: '2026-09-10T14:00:00Z',
        },
      ];
      this.saveInternships();
    }
  }

  // Persistence Helpers
  public saveUsers() {
    localStorage.setItem('internhub_users', JSON.stringify(this.users));
  }
  public saveAudits() {
    localStorage.setItem('internhub_audits', JSON.stringify(this.audits));
  }
  public saveColleges() {
    localStorage.setItem('internhub_colleges', JSON.stringify(this.colleges));
  }
  public saveGuardians() {
    localStorage.setItem('internhub_guardians', JSON.stringify(this.guardians));
  }
  public saveNotifications() {
    localStorage.setItem('internhub_notifs', JSON.stringify(this.notifications));
  }
  public saveScores() {
    localStorage.setItem('internhub_scores', JSON.stringify(this.studentSkillScores));
  }
  public saveCompanies() {
    localStorage.setItem('internhub_companies', JSON.stringify(this.companies));
  }
  public saveInternships() {
    localStorage.setItem('internhub_internships', JSON.stringify(this.internships));
  }

  // Session & Core getters
  public getSession(): AuthSession | null {
    return this.session;
  }
  public setSession(session: AuthSession | null) {
    this.session = session;
    if (session) {
      localStorage.setItem('internhub_session', JSON.stringify(session));
    } else {
      localStorage.removeItem('internhub_session');
    }
  }
  public getUsers(): User[] {
    return this.users;
  }
  public getColleges(): College[] {
    return this.colleges;
  }
  public getSkills(): Skill[] {
    return this.skills;
  }
  public getGuardians(): Guardian[] {
    return this.guardians;
  }
  public getAudits(): AuditLog[] {
    return this.audits;
  }
  public getNotifications(userId: string): InAppNotification[] {
    return this.notifications.filter((n) => n.userId === userId);
  }

  public markNotificationRead(notifId: string): void {
    const notif = this.notifications.find((n) => n.id === notifId);
    if (notif) {
      notif.read = true;
      this.saveNotifications();
    }
  }

  public markAllNotificationsRead(userId: string): void {
    this.notifications.forEach((n) => {
      if (n.userId === userId) n.read = true;
    });
    this.saveNotifications();
  }

  public audit(action: string, entityType: string, entityId?: string, details?: Record<string, any>, user?: User) {
    const log: AuditLog = {
      id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      userId: user?.id || this.session?.user.id,
      userEmail: user?.email || this.session?.user.email,
      action,
      entityType,
      entityId,
      details,
      ipAddress: '127.0.0.1 (preview)',
      createdAt: new Date().toISOString(),
    };
    this.audits.unshift(log);
    if (this.audits.length > 200) this.audits.pop();
    this.saveAudits();
    return log;
  }

  public checkRateLimit(key: string, maxRequests: number = 5, windowMs: number = 60000): { allowed: boolean; remaining: number; resetSec: number } {
    const now = Date.now();
    const entry = this.rateLimits[key];
    if (!entry || now > entry.resetAt) {
      this.rateLimits[key] = { count: 1, resetAt: now + windowMs };
      return { allowed: true, remaining: maxRequests - 1, resetSec: Math.ceil(windowMs / 1000) };
    }
    if (entry.count >= maxRequests) {
      const resetSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      return { allowed: false, remaining: 0, resetSec };
    }
    entry.count += 1;
    return { allowed: true, remaining: maxRequests - entry.count, resetSec: Math.ceil((entry.resetAt - now) / 1000) };
  }

  public sendOtp(contact: string, type: 'email' | 'phone') {
    const normalized = contact.trim().toLowerCase();
    const now = Date.now();
    const existing = this.otps[normalized];
    if (existing && now < existing.resendAvailableAt) {
      const waitSec = Math.ceil((existing.resendAvailableAt - now) / 1000);
      return { success: false, message: `Please wait ${waitSec} seconds before requesting a new OTP.` };
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    this.otps[normalized] = {
      id: `otp-${Date.now().toString(36)}`,
      contact: normalized,
      type,
      code,
      attempts: 0,
      maxAttempts: 5,
      expiresAt: now + 10 * 60 * 1000,
      resendAvailableAt: now + 45 * 1000,
      verified: false,
    };
    this.dispatchedLogs.unshift({
      id: `dispatch-${Date.now()}`,
      type,
      recipient: contact,
      subject: type === 'email' ? 'Your InternHub verification code' : 'InternHub SMS OTP',
      body: `Your 6-digit verification code is ${code}. It expires in 10 minutes. Do not share this with anyone.`,
      timestamp: new Date().toLocaleTimeString(),
    });
    this.audit('OTP_DISPATCHED', 'contact_verification', normalized, { type, contact: normalized });
    return {
      success: true,
      code,
      message: type === 'email' ? `Verification code sent to ${contact}` : `SMS code sent to ${contact}`,
    };
  }

  public verifyOtp(contact: string, code: string) {
    const normalized = contact.trim().toLowerCase();
    const entry = this.otps[normalized];
    const now = Date.now();
    if (!entry) return { success: false, message: 'No active OTP request found.' };
    if (now > entry.expiresAt) {
      delete this.otps[normalized];
      return { success: false, message: 'The verification code has expired.' };
    }
    if (entry.attempts >= entry.maxAttempts) {
      delete this.otps[normalized];
      return { success: false, message: 'Maximum attempts exceeded. This OTP has been invalidated.' };
    }
    entry.attempts += 1;
    if (entry.code !== code.trim()) {
      const remaining = entry.maxAttempts - entry.attempts;
      return { success: false, message: `Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.` };
    }
    entry.verified = true;
    delete this.otps[normalized];
    const user = this.users.find((u) => u.email.toLowerCase() === normalized || u.phone === normalized);
    if (user) {
      if (entry.type === 'email') {
        user.emailVerified = true;
        user.emailVerifiedAt = new Date().toISOString();
      } else {
        user.phoneVerified = true;
        user.phoneVerifiedAt = new Date().toISOString();
      }
      this.saveUsers();
      if (this.session && this.session.user.id === user.id) {
        this.session.user = { ...user };
        this.setSession(this.session);
      }
    }
    this.audit('OTP_VERIFIED', 'contact_verification', normalized, { type: entry.type });
    return { success: true, message: 'Verification successful.' };
  }

  public register(payload: {
    email: string;
    fullName: string;
    password: string;
    role: 'student' | 'company' | 'college_admin';
    phone?: string;
    collegeId?: string;
    collegeName?: string;
    companyName?: string;
    officialDomain?: string;
  }) {
    const email = payload.email.trim().toLowerCase();
    const rate = this.checkRateLimit(`reg:${email}`, 5, 300000);
    if (!rate.allowed) return { success: false, error: `Too many attempts. Please try again in ${rate.resetSec} seconds.` };
    if (this.users.some((u) => u.email.toLowerCase() === email)) {
      return { success: false, error: 'An account with this email already exists.' };
    }

    let createdCollegeId = payload.collegeId;
    if (payload.role === 'college_admin') {
      const newCol: College = {
        id: `col-${Date.now().toString(36)}`,
        name: payload.collegeName?.trim() || 'New Institution',
        city: 'City',
        state: 'State',
        officialDomain: payload.officialDomain?.trim() || email.split('@')[1] || 'college.edu',
        status: 'PENDING',
        adminName: payload.fullName.trim(),
        adminEmail: email,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.colleges.unshift(newCol);
      this.saveColleges();
      createdCollegeId = newCol.id;
    }

    let createdCompanyId: string | undefined;
    if (payload.role === 'company') {
      const newComp: Company = {
        id: `comp-${Date.now().toString(36)}`,
        representativeUserId: '',
        name: payload.companyName?.trim() || 'New Enterprise',
        website: `https://${email.split('@')[1] || 'company.example'}`,
        industry: 'Information Technology',
        sizeBand: '11-50',
        city: 'Pune',
        about: 'Registered company on InternHub talent platform.',
        workEmailDomain: email.split('@')[1] || 'company.example',
        verificationStatus: 'PENDING',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.companies.unshift(newComp);
      this.saveCompanies();
      createdCompanyId = newComp.id;
    }

    const newUser: User = {
      id: `usr-${Date.now().toString(36)}`,
      email,
      fullName: payload.fullName.trim(),
      phone: payload.phone?.trim(),
      role: payload.role,
      emailVerified: false,
      phoneVerified: false,
      isActive: true,
      collegeId: createdCollegeId,
      collegeName: payload.collegeName?.trim(),
      companyId: createdCompanyId,
      companyName: payload.companyName?.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (createdCompanyId) {
      const comp = this.companies.find((c) => c.id === createdCompanyId);
      if (comp) comp.representativeUserId = newUser.id;
      this.saveCompanies();
    }

    this.users.push(newUser);
    this.passwords[email] = payload.password;
    this.saveUsers();

    if (payload.role === 'student') {
      this.studentProfiles[newUser.id] = {
        id: `prof-${newUser.id}`,
        userId: newUser.id,
        fullName: newUser.fullName,
        city: '',
        state: '',
        updatedAt: new Date().toISOString(),
      };
      this.studentAcademics[newUser.id] = {
        id: `acad-${newUser.id}`,
        studentId: newUser.id,
        collegeId: payload.collegeId,
        course: 'B.Tech',
        branch: 'Computer Engineering',
        enrolmentNumber: '',
        year: 1,
        semester: 1,
        scoringType: 'CGPA',
        expectedGraduationYear: new Date().getFullYear() + 4,
        verificationStatus: 'UNSUBMITTED',
        updatedAt: new Date().toISOString(),
      };
      this.certificates[newUser.id] = [];
      this.studentSkills[newUser.id] = [];
      this.rebuildInternCard(newUser.id);
    }

    this.audit('AUTH_REGISTER', 'user', newUser.id, { role: newUser.role, email }, newUser);
    this.sendOtp(email, 'email');
    return { success: true, user: newUser };
  }

  public login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const rate = this.checkRateLimit(`login:${normalizedEmail}`, 5, 60000);
    if (!rate.allowed) return { success: false, error: `Too many failed login attempts. Please wait ${rate.resetSec} seconds.` };
    const user = this.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user) return { success: false, error: 'Invalid email or password.' };
    const expectedPassword = this.passwords[normalizedEmail] || 'Demo@1234';
    if (password !== expectedPassword) return { success: false, error: 'Invalid email or password.' };
    if (!user.isActive) return { success: false, error: 'This account has been deactivated.' };

    user.lastLoginAt = new Date().toISOString();
    this.saveUsers();

    const session: AuthSession = {
      accessToken: `jwt-acc-${user.id}-${Date.now()}`,
      refreshToken: `jwt-ref-${user.id}-${Date.now()}`,
      csrfToken: `csrf-${Math.random().toString(36).substring(2, 10)}`,
      user: { ...user },
    };
    this.setSession(session);
    this.audit('AUTH_LOGIN', 'session', user.id, { role: user.role, email: user.email }, user);
    return { success: true, session };
  }

  public logout(): void {
    if (this.session) {
      this.audit('AUTH_LOGOUT', 'session', this.session.user.id, { email: this.session.user.email });
    }
    this.setSession(null);
  }

  public switchDemoUser(role: UserRole, specificEmail?: string): AuthSession {
    let target = this.users.find((u) => (specificEmail ? u.email.toLowerCase() === specificEmail.toLowerCase() : u.role === role));
    if (!target) target = this.users.find((u) => u.role === role)!;
    target.lastLoginAt = new Date().toISOString();
    this.saveUsers();
    const session: AuthSession = {
      accessToken: `jwt-acc-${target.id}-${Date.now()}`,
      refreshToken: `jwt-ref-${target.id}-${Date.now()}`,
      csrfToken: `csrf-${Math.random().toString(36).substring(2, 10)}`,
      user: { ...target },
    };
    this.setSession(session);
    this.audit('AUTH_SWITCH_DEMO', 'session', target.id, { switchedToRole: role, email: target.email }, target);
    return session;
  }

  // ==========================================
  // PART 2 & PART 3: STUDENT & VERIFICATION
  // ==========================================

  public getStudentProfile(studentId: string): StudentProfile {
    if (!this.studentProfiles[studentId]) {
      const user = this.users.find((u) => u.id === studentId);
      this.studentProfiles[studentId] = {
        id: `prof-${studentId}`,
        userId: studentId,
        fullName: user?.fullName || 'Student',
        city: '',
        state: '',
        updatedAt: new Date().toISOString(),
      };
    }
    return this.studentProfiles[studentId];
  }

  public updateStudentProfile(studentId: string, updates: Partial<StudentProfile>): StudentProfile {
    const current = this.getStudentProfile(studentId);
    const updated = { ...current, ...updates, updatedAt: new Date().toISOString() };
    this.studentProfiles[studentId] = updated;
    if (updates.fullName) {
      const user = this.users.find((u) => u.id === studentId);
      if (user) {
        user.fullName = updates.fullName;
        this.saveUsers();
      }
    }
    this.audit('STUDENT_PROFILE_UPDATED', 'student_profile', studentId, { fields: Object.keys(updates) });
    this.rebuildInternCard(studentId);
    return updated;
  }

  public getStudentAcademics(studentId: string): StudentAcademics {
    if (!this.studentAcademics[studentId]) {
      const user = this.users.find((u) => u.id === studentId);
      this.studentAcademics[studentId] = {
        id: `acad-${studentId}`,
        studentId,
        collegeId: user?.collegeId,
        course: 'B.Tech',
        branch: 'Computer Engineering',
        enrolmentNumber: '',
        year: 1,
        semester: 1,
        scoringType: 'CGPA',
        expectedGraduationYear: new Date().getFullYear() + 4,
        verificationStatus: 'UNSUBMITTED',
        updatedAt: new Date().toISOString(),
      };
    }
    return this.studentAcademics[studentId];
  }

  public updateStudentAcademics(studentId: string, updates: Partial<StudentAcademics>): { academics: StudentAcademics; statusFlipped: boolean } {
    const current = this.getStudentAcademics(studentId);
    let statusFlipped = false;
    let newStatus = current.verificationStatus;
    if (current.verificationStatus === 'VERIFIED') {
      const watchedKeys: (keyof StudentAcademics)[] = ['collegeId', 'collegeNameOther', 'course', 'branch', 'enrolmentNumber', 'year', 'semester', 'scoreValue'];
      const hasWatchedChanged = watchedKeys.some((k) => updates[k] !== undefined && updates[k] !== current[k]);
      if (hasWatchedChanged) {
        newStatus = 'PENDING';
        statusFlipped = true;
        this.audit('ACADEMICS_VERIFIED_EDIT_FLIPPED', 'student_academics', current.id, {
          previousStatus: 'VERIFIED',
          newStatus: 'PENDING',
          modifiedFields: Object.keys(updates),
        });
      }
    }
    const updated: StudentAcademics = {
      ...current,
      ...updates,
      verificationStatus: newStatus,
      updatedAt: new Date().toISOString(),
    };
    this.studentAcademics[studentId] = updated;
    this.rebuildInternCard(studentId);
    return { academics: updated, statusFlipped };
  }

  public getStudentCertificates(studentId: string): Certificate[] {
    return this.certificates[studentId] || [];
  }

  public addCertificate(studentId: string, cert: Omit<Certificate, 'id' | 'studentId' | 'createdAt'>): Certificate {
    if (!this.certificates[studentId]) this.certificates[studentId] = [];
    const newCert: Certificate = {
      ...cert,
      id: `cert-${Date.now().toString(36)}`,
      studentId,
      createdAt: new Date().toISOString(),
    };
    this.certificates[studentId].push(newCert);
    this.audit('CERTIFICATE_UPLOADED', 'certificate', newCert.id, { title: newCert.title, size: newCert.fileSizeBytes });
    return newCert;
  }

  public deleteCertificate(studentId: string, certId: string): boolean {
    if (!this.certificates[studentId]) return false;
    const len = this.certificates[studentId].length;
    this.certificates[studentId] = this.certificates[studentId].filter((c) => c.id !== certId);
    if (this.certificates[studentId].length < len) {
      this.audit('CERTIFICATE_DELETED', 'certificate', certId);
      return true;
    }
    return false;
  }

  public getStudentSkills(studentId: string): StudentSkillSelection[] {
    return this.studentSkills[studentId] || [];
  }

  public setStudentSkills(studentId: string, skillIds: string[]): StudentSkillSelection[] {
    const selected: StudentSkillSelection[] = skillIds.map((id) => {
      const match = this.skills.find((s) => s.id === id);
      return {
        skillId: id,
        skillName: match ? match.name : id,
        domain: match ? match.domain : 'Other',
        selectedAt: new Date().toISOString(),
      };
    });
    this.studentSkills[studentId] = selected;
    this.audit('STUDENT_SKILLS_UPDATED', 'student_skills', studentId, { count: selected.length });
    return selected;
  }

  public getStudentChecklist(studentId: string): StudentChecklist {
    const profile = this.getStudentProfile(studentId);
    const academics = this.getStudentAcademics(studentId);
    const skills = this.getStudentSkills(studentId);
    const certs = this.getStudentCertificates(studentId);

    const profileComplete = Boolean(profile.fullName && profile.city && profile.state);
    const collegeMapped = Boolean(academics.collegeId && academics.collegeId !== 'other');
    const academicsFilled = Boolean(academics.course && academics.branch && academics.enrolmentNumber && academics.year && academics.semester);
    const skillsSelectedCount = skills.length;
    const certificatesCount = certs.length;

    const missingItems: string[] = [];
    if (!profileComplete) missingItems.push('Complete basic profile (full name, city, state)');
    if (!collegeMapped) {
      if (academics.collegeNameOther) {
        missingItems.push(`Your college "${academics.collegeNameOther}" is unmapped.`);
      } else {
        missingItems.push('Select an accredited college from the list');
      }
    }
    if (!academicsFilled) missingItems.push('Fill academic credentials (enrolment number, course, branch, semester)');
    if (skillsSelectedCount === 0) missingItems.push('Select at least one focus skill');

    const canSubmit = missingItems.length === 0;
    let nextStepPrompt = 'Ready to submit for guardian verification.';
    if (!canSubmit) {
      nextStepPrompt = `Next step: ${missingItems[0]}`;
    } else if (academics.verificationStatus === 'PENDING') {
      nextStepPrompt = `Submitted to your college guardian. Waiting for review.`;
    } else if (academics.verificationStatus === 'VERIFIED') {
      nextStepPrompt = 'Academic credentials verified by college guardian.';
    } else if (academics.verificationStatus === 'REJECTED') {
      nextStepPrompt = 'Verification was rejected. Review guardian feedback, edit details, and resubmit.';
    }

    return {
      profileComplete,
      collegeMapped,
      academicsFilled,
      skillsSelectedCount,
      certificatesCount,
      canSubmit,
      verificationStatus: academics.verificationStatus,
      missingItems,
      nextStepPrompt,
      submittedAt: academics.submittedAt,
      reviewerNote: academics.reviewerNote,
    };
  }

  public submitForVerification(studentId: string) {
    const checklist = this.getStudentChecklist(studentId);
    if (!checklist.canSubmit) return { success: false, error: checklist.missingItems.join('. ') };

    const academics = this.getStudentAcademics(studentId);
    academics.verificationStatus = 'PENDING';
    academics.submittedAt = new Date().toISOString();
    academics.daysWaiting = 1;
    this.studentAcademics[studentId] = academics;
    this.rebuildInternCard(studentId);
    this.audit('ACADEMICS_SUBMITTED_FOR_VERIFICATION', 'student_academics', academics.id);
    return { success: true, academics };
  }

  public getGuardianQueue(guardianUserId: string) {
    const guardian = this.guardians.find((g) => g.userId === guardianUserId);
    if (!guardian) return [];
    const queue: any[] = [];
    Object.keys(this.studentAcademics).forEach((studentId) => {
      const acad = this.studentAcademics[studentId];
      if (acad.guardianId === guardian.id && acad.verificationStatus === 'PENDING') {
        const studentUser = this.users.find((u) => u.id === studentId);
        if (studentUser) {
          queue.push({
            student: studentUser,
            profile: this.getStudentProfile(studentId),
            academics: acad,
            certificates: this.getStudentCertificates(studentId),
            skills: this.getStudentSkills(studentId),
          });
        }
      }
    });
    return queue;
  }

  public getAssignedStudents(guardianUserId: string) {
    const guardian = this.guardians.find((g) => g.userId === guardianUserId);
    if (!guardian) return [];
    const list: any[] = [];
    Object.keys(this.studentAcademics).forEach((studentId) => {
      const acad = this.studentAcademics[studentId];
      if (acad.guardianId === guardian.id) {
        const studentUser = this.users.find((u) => u.id === studentId);
        if (studentUser) list.push({ student: studentUser, academics: acad });
      }
    });
    return list;
  }

  public decideVerification(guardianUserId: string, studentId: string, decision: 'APPROVE' | 'REJECT', reviewerNote?: string) {
    const guardian = this.guardians.find((g) => g.userId === guardianUserId);
    if (!guardian) return { success: false, error: 'Guardian account not found.' };
    const acad = this.studentAcademics[studentId];
    if (!acad) return { success: false, error: 'Academic record not found.' };
    if (decision === 'REJECT' && (!reviewerNote || reviewerNote.trim().length < 10)) {
      return { success: false, error: 'A specific explanation of at least 10 characters is required when rejecting.' };
    }

    const newStatus: AcademicVerificationStatus = decision === 'APPROVE' ? 'VERIFIED' : 'REJECTED';
    acad.verificationStatus = newStatus;
    acad.reviewedByGuardianId = guardian.id;
    acad.reviewedAt = new Date().toISOString();
    acad.reviewerNote = reviewerNote?.trim();
    this.studentAcademics[studentId] = acad;

    this.rebuildInternCard(studentId);

    const studentUser = this.users.find((u) => u.id === studentId);
    if (studentUser) {
      this.notifications.unshift({
        id: `notif-${Date.now()}`,
        userId: studentId,
        title: decision === 'APPROVE' ? 'Academic Verification Approved' : 'Action Required: Verification Rejected',
        message:
          decision === 'APPROVE'
            ? `Your academic credentials have been verified by ${guardian.fullName}. Your Intern Card now displays a verified stamp.`
            : `Verification rejected: "${reviewerNote}". Please update your details and resubmit.`,
        type: decision === 'APPROVE' ? 'VERIFICATION_APPROVED' : 'VERIFICATION_REJECTED',
        read: false,
        createdAt: new Date().toISOString(),
      });
      this.saveNotifications();
    }

    this.audit(decision === 'APPROVE' ? 'VERIFICATION_APPROVED' : 'VERIFICATION_REJECTED', 'student_academics', acad.id, {
      studentId,
      guardianId: guardian.id,
      note: reviewerNote,
    });
    return { success: true };
  }

  public getCollegeAdminOverview(adminUserId: string) {
    const adminUser = this.users.find((u) => u.id === adminUserId);
    if (!adminUser || !adminUser.collegeId) return null;
    const college = this.colleges.find((c) => c.id === adminUser.collegeId);
    if (!college) return null;

    const collegeGuardians = this.guardians.filter((g) => g.collegeId === college.id);
    const statusCounts: Record<AcademicVerificationStatus, number> = { UNSUBMITTED: 0, PENDING: 0, VERIFIED: 0, REJECTED: 0 };
    const students: any[] = [];
    const unmappedStudents: any[] = [];
    const longestWaiting: any[] = [];

    this.users.forEach((u) => {
      if (u.role === 'student' && u.collegeId === college.id) {
        const acad = this.getStudentAcademics(u.id);
        statusCounts[acad.verificationStatus] = (statusCounts[acad.verificationStatus] || 0) + 1;
        const assignedGuardian = collegeGuardians.find((g) => g.id === acad.guardianId);
        students.push({ student: u, academics: acad, guardianName: assignedGuardian?.fullName });
        if (!acad.guardianId) unmappedStudents.push({ student: u, academics: acad });
        if (acad.verificationStatus === 'PENDING') {
          longestWaiting.push({ student: u, academics: acad, daysWaiting: acad.daysWaiting || 1 });
        }
      }
    });

    longestWaiting.sort((a, b) => b.daysWaiting - a.daysWaiting);
    return { college, guardians: collegeGuardians, students, unmappedStudents, longestWaiting, statusCounts };
  }

  public assignGuardianToStudent(studentId: string, guardianId: string) {
    const acad = this.studentAcademics[studentId];
    if (!acad) return false;
    acad.guardianId = guardianId;
    this.audit('GUARDIAN_MANUALLY_MAPPED', 'student_academics', acad.id, { studentId, guardianId });
    return true;
  }

  public bulkAssignGuardians(studentIds: string[], guardianId: string) {
    let count = 0;
    studentIds.forEach((id) => {
      if (this.assignGuardianToStudent(id, guardianId)) count++;
    });
    this.audit('BULK_GUARDIAN_MAPPED', 'student_academics', guardianId, { studentCount: count });
    return count;
  }

  public inviteGuardian(collegeId: string, fullName: string, email: string, department: string, branches: string[], years: number[]) {
    const newGrd: Guardian = {
      id: `grd-${Date.now().toString(36)}`,
      userId: `usr-inv-${Date.now().toString(36)}`,
      collegeId,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      designation: 'Faculty Guardian',
      department: department.trim(),
      assignedBranches: branches,
      assignedYears: years,
      isActive: true,
      inviteToken: `tok-${Math.random().toString(36).substring(2, 12)}`,
      inviteExpiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    };
    this.guardians.push(newGrd);
    this.saveGuardians();
    this.users.push({
      id: newGrd.userId,
      email: newGrd.email,
      fullName: newGrd.fullName,
      role: 'guardian',
      emailVerified: true,
      phoneVerified: false,
      isActive: true,
      collegeId,
      department: newGrd.department,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    this.passwords[newGrd.email] = 'Demo@1234';
    this.saveUsers();
    this.audit('GUARDIAN_INVITED', 'guardian', newGrd.id, { email: newGrd.email, collegeId });
    return newGrd;
  }

  public updateCollegeStatus(collegeId: string, status: 'ACTIVE' | 'SUSPENDED', note?: string) {
    const col = this.colleges.find((c) => c.id === collegeId);
    if (!col) return false;
    col.status = status;
    this.saveColleges();
    this.audit('COLLEGE_STATUS_UPDATED', 'college', collegeId, { status, note });
    return true;
  }

  // ==========================================
  // PART 4: ASSESSMENT ENGINE & SCORING
  // ==========================================

  public getAssessmentConfigs(): AssessmentConfig[] {
    return this.configs;
  }

  public getSkillScores(studentId: string): SkillScore[] {
    return this.studentSkillScores[studentId] || [];
  }

  public getStudentAttemptHistory(studentId: string): AssessmentAttempt[] {
    return Object.values(this.attempts).filter((a) => a.studentId === studentId);
  }

  public getAssessmentQuestionsForAttempt(questionIds: string[]): AssessmentQuestion[] {
    return questionIds.map((qid) => {
      const q = this.questions.find((x) => x.id === qid)!;
      // Sanitize: strip correctOptionId and rubric when serving active test
      return {
        id: q.id,
        skillId: q.skillId,
        component: q.component,
        type: q.type,
        difficulty: q.difficulty,
        prompt: q.prompt,
        options: q.options,
        explanation: '', // hidden during attempt
        isActive: q.isActive,
      };
    });
  }

  public startAssessmentAttempt(studentId: string, skillId: string): { success: boolean; attempt?: AssessmentAttempt; questions?: AssessmentQuestion[]; error?: string } {
    const config = this.configs.find((c) => c.skillId === skillId);
    if (!config) return { success: false, error: 'Assessment config not found for this skill.' };

    // Check cooldown rule
    const existingScores = this.getSkillScores(studentId);
    const existingScore = existingScores.find((s) => s.skillId === skillId);
    if (existingScore) {
      const assessedTime = new Date(existingScore.assessedAt).getTime();
      const cooldownMs = config.cooldownDays * 24 * 3600 * 1000;
      const eligibleTime = assessedTime + cooldownMs;
      if (Date.now() < eligibleTime) {
        const daysLeft = Math.ceil((eligibleTime - Date.now()) / (24 * 3600 * 1000));
        return { success: false, error: `You are in retake cooldown for ${config.skillName}. You can retake in ${daysLeft} days.` };
      }
    }

    // Check active attempt
    const existingAttempt = Object.values(this.attempts).find(
      (a) => a.studentId === studentId && a.skillId === skillId && a.status === 'IN_PROGRESS'
    );
    if (existingAttempt) {
      // Return resume
      return {
        success: true,
        attempt: existingAttempt,
        questions: this.getAssessmentQuestionsForAttempt(existingAttempt.questionIds),
      };
    }

    // Select question mix
    const skillQuestions = this.questions.filter((q) => q.skillId === skillId && q.isActive);
    const mcqs = skillQuestions.filter((q) => q.type === 'MCQ_SINGLE');
    const shortAnswers = skillQuestions.filter((q) => q.type === 'SHORT_ANSWER');

    // Shuffle and slice
    const selectedMcqs = [...mcqs].sort(() => Math.random() - 0.5).slice(0, config.questionMix.mcqCount);
    const selectedShort = [...shortAnswers].sort(() => Math.random() - 0.5).slice(0, config.questionMix.shortAnswerCount);
    const chosenQuestions = [...selectedMcqs, ...selectedShort];

    const now = Date.now();
    const expiresAt = new Date(now + config.durationMinutes * 60 * 1000).toISOString();

    const newAttempt: AssessmentAttempt = {
      id: `att-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      studentId,
      skillId,
      skillName: config.skillName,
      assessmentVersion: config.version,
      status: 'IN_PROGRESS',
      startedAt: new Date(now).toISOString(),
      expiresAt,
      questionIds: chosenQuestions.map((q) => q.id),
      currentAnswers: {},
      currentPosition: 0,
    };

    this.attempts[newAttempt.id] = newAttempt;
    this.audit('ASSESSMENT_ATTEMPT_STARTED', 'assessment_attempt', newAttempt.id, { skillId, version: config.version });

    return {
      success: true,
      attempt: newAttempt,
      questions: this.getAssessmentQuestionsForAttempt(newAttempt.questionIds),
    };
  }

  public autosaveAnswer(attemptId: string, questionId: string, answer: { optionId?: string; text?: string; isFlagged?: boolean }) {
    const attempt = this.attempts[attemptId];
    if (!attempt || attempt.status !== 'IN_PROGRESS') return false;

    if (!attempt.currentAnswers[questionId]) {
      attempt.currentAnswers[questionId] = { questionId };
    }

    if (answer.optionId !== undefined) attempt.currentAnswers[questionId].answerOptionId = answer.optionId;
    if (answer.text !== undefined) attempt.currentAnswers[questionId].answerText = answer.text;
    if (answer.isFlagged !== undefined) attempt.currentAnswers[questionId].isFlaggedForLater = answer.isFlagged;

    return true;
  }

  public async submitAssessmentAttempt(attemptId: string): Promise<{ success: boolean; score?: SkillScore; error?: string }> {
    const attempt = this.attempts[attemptId];
    if (!attempt) return { success: false, error: 'Attempt not found.' };
    if (attempt.status === 'SCORED') {
      const existing = (this.studentSkillScores[attempt.studentId] || []).find((s) => s.attemptId === attemptId);
      return { success: true, score: existing };
    }

    attempt.submittedAt = new Date().toISOString();
    attempt.status = 'SUBMITTED';

    // 1. Mark MCQs
    let totalMcqPoints = 0;
    let mcqCount = 0;

    const componentScores: Record<string, { totalPoints: number; maxPoints: number; count: number }> = {};

    for (const qid of attempt.questionIds) {
      const q = this.questions.find((x) => x.id === qid);
      if (!q) continue;

      if (!componentScores[q.component]) {
        componentScores[q.component] = { totalPoints: 0, maxPoints: 0, count: 0 };
      }
      componentScores[q.component].count += 1;
      componentScores[q.component].maxPoints += 100;

      const ans = attempt.currentAnswers[qid] || { questionId: qid };

      if (q.type === 'MCQ_SINGLE') {
        mcqCount++;
        const isCorrect = ans.answerOptionId === q.correctOptionId;
        ans.isCorrect = isCorrect;
        ans.earnedPoints = isCorrect ? 100 : 0;
        totalMcqPoints += ans.earnedPoints;
        componentScores[q.component].totalPoints += ans.earnedPoints;
      } else if (q.type === 'SHORT_ANSWER') {
        // Evaluate with rubric LLM evaluator
        try {
          const evalResult = await evaluatorClient.evaluateShortAnswer({
            question: q,
            studentAnswer: ans.answerText || '',
          });
          ans.evaluation = evalResult;
          ans.earnedPoints = evalResult.earnedPoints;
          componentScores[q.component].totalPoints += evalResult.earnedPoints;
        } catch {
          ans.earnedPoints = 50; // fallback partial score
          componentScores[q.component].totalPoints += 50;
        }
      }
      attempt.currentAnswers[qid] = ans;
    }

    // 2. Roll up final score across all questions
    const totalQuestions = attempt.questionIds.length;
    let aggregatePoints = 0;
    for (const qid of attempt.questionIds) {
      aggregatePoints += attempt.currentAnswers[qid]?.earnedPoints || 0;
    }

    const finalScore = Math.round(aggregatePoints / Math.max(1, totalQuestions));
    attempt.totalScore = finalScore;
    attempt.status = 'SCORED';

    // 3. Component breakdown roll-up
    const breakdown = Object.keys(componentScores).map((compName) => {
      const c = componentScores[compName];
      return {
        component: compName,
        score: Math.round(c.totalPoints / Math.max(1, c.count)),
        questionsCount: c.count,
      };
    });

    const newSkillScore: SkillScore = {
      id: `sc-${Date.now().toString(36)}`,
      studentId: attempt.studentId,
      skillId: attempt.skillId,
      skillName: attempt.skillName,
      score: finalScore,
      componentBreakdown: breakdown,
      attemptId: attempt.id,
      assessmentVersion: attempt.assessmentVersion,
      assessedAt: new Date().toISOString(),
    };

    if (!this.studentSkillScores[attempt.studentId]) {
      this.studentSkillScores[attempt.studentId] = [];
    }

    // Replace previous score for same skill
    this.studentSkillScores[attempt.studentId] = [
      ...this.studentSkillScores[attempt.studentId].filter((s) => s.skillId !== attempt.skillId),
      newSkillScore,
    ];
    this.saveScores();

    // Rebuild Intern Card (Part 5 Event hook)
    this.rebuildInternCard(attempt.studentId);

    // In-app notification
    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: attempt.studentId,
      title: `Assessment Completed: ${attempt.skillName}`,
      message: `You earned a verified score of ${finalScore}/100. Your Intern Card has been updated.`,
      type: 'ASSESSMENT_SCORED',
      read: false,
      createdAt: new Date().toISOString(),
    });
    this.saveNotifications();

    this.audit('ASSESSMENT_SCORED', 'skill_score', newSkillScore.id, {
      studentId: attempt.studentId,
      skillId: attempt.skillId,
      score: finalScore,
    });

    return { success: true, score: newSkillScore };
  }

  // ==========================================
  // PART 5: THE INTERN CARD
  // ==========================================

  public rebuildInternCard(studentId: string): InternCard {
    const user = this.users.find((u) => u.id === studentId);
    const academics = this.getStudentAcademics(studentId);
    const college = academics.collegeId ? this.colleges.find((c) => c.id === academics.collegeId) : null;
    const scores = this.getSkillScores(studentId);

    let overallScore: number | null = null;
    if (scores.length > 0) {
      const sum = scores.reduce((acc, s) => acc + s.score, 0);
      overallScore = Math.round(sum / scores.length);
    }

    let unverifiedReason: string | undefined;
    if (academics.verificationStatus === 'UNSUBMITTED') {
      unverifiedReason = 'Not submitted yet';
    } else if (academics.verificationStatus === 'PENDING') {
      unverifiedReason = `Waiting on guardian (${academics.daysWaiting || 1} day${(academics.daysWaiting || 1) === 1 ? '' : 's'})`;
    } else if (academics.verificationStatus === 'REJECTED') {
      unverifiedReason = academics.reviewerNote || 'Sent back for corrections';
    }

    const previousCard = this.internCards[studentId];
    const newVersion = previousCard ? previousCard.version + 1 : 1;

    // Part 8: Aggregate feedback summary for the Intern Card
    const studentFeedback = this.feedbackList.filter((fb) => fb.studentId === studentId);
    let feedbackSummary: Record<string, any> = {};
    if (studentFeedback.length > 0) {
      const avgOverall =
        studentFeedback.reduce((acc, f) => acc + f.overallAverage, 0) / studentFeedback.length;
      const techAvg =
        studentFeedback.reduce((acc, f) => acc + f.technicalSkills, 0) / studentFeedback.length;
      const commAvg =
        studentFeedback.reduce((acc, f) => acc + f.communication, 0) / studentFeedback.length;
      const ownAvg =
        studentFeedback.reduce((acc, f) => acc + f.ownershipReliability, 0) / studentFeedback.length;
      const lrnAvg =
        studentFeedback.reduce((acc, f) => acc + f.learningSpeed, 0) / studentFeedback.length;
      const profAvg =
        studentFeedback.reduce((acc, f) => acc + f.professionalism, 0) / studentFeedback.length;

      const skillObservations: Array<{ skillName: string; companyName: string; rating: number; observedAt: string }> = [];
      studentFeedback.forEach((fb) => {
        fb.skillRatings?.forEach((sr) => {
          skillObservations.push({
            skillName: sr.skillName,
            companyName: fb.companyName,
            rating: sr.rating,
            observedAt: fb.submittedAt,
          });
        });
      });

      feedbackSummary = {
        averageRating: Number(avgOverall.toFixed(1)),
        completedInternshipsCount: studentFeedback.length,
        dimensionAverages: {
          technicalSkills: Number(techAvg.toFixed(1)),
          communication: Number(commAvg.toFixed(1)),
          ownershipReliability: Number(ownAvg.toFixed(1)),
          learningSpeed: Number(lrnAvg.toFixed(1)),
          professionalism: Number(profAvg.toFixed(1)),
        },
        skillObservations,
        recentTestimonials: studentFeedback.map((fb) => ({
          companyName: fb.companyName,
          internshipTitle: fb.internshipTitle,
          strengths: fb.strengths,
          areasForImprovement: fb.areasForImprovement,
          wouldHostAgain: fb.wouldHostAgain,
          submittedAt: fb.submittedAt,
        })),
      };
    }

    const card: InternCard = {
      id: `card-${studentId}`,
      studentId,
      studentName: user?.fullName || 'Student',
      collegeName: college?.name || academics.collegeNameOther || 'Accredited Institution',
      course: academics.course,
      branch: academics.branch,
      year: academics.year,
      enrolmentNumber: academics.enrolmentNumber || 'ENROLMENT-PENDING',
      verificationStatus: academics.verificationStatus,
      verifiedAt: academics.reviewedAt,
      unverifiedReason,
      overallScore,
      skillsAssessedCount: scores.length,
      skillScores: scores,
      feedbackSummary,
      lastUpdatedAt: new Date().toISOString(),
      version: newVersion,
    };

    this.internCards[studentId] = card;
    return card;
  }

  public rebuildAllInternCards(): void {
    this.users.filter((u) => u.role === 'student').forEach((s) => {
      this.rebuildInternCard(s.id);
    });
  }

  public getInternCard(studentId: string): InternCard {
    if (!this.internCards[studentId]) {
      return this.rebuildInternCard(studentId);
    }
    return this.internCards[studentId];
  }

  // ==========================================
  // PART 6: COMPANIES & INTERNSHIP POSTINGS
  // ==========================================

  public getCompanies(): Company[] {
    return this.companies;
  }

  public getCompany(companyId: string): Company | undefined {
    return this.companies.find((c) => c.id === companyId);
  }

  public getCompanyByUserId(userId: string): Company | undefined {
    return this.companies.find((c) => c.representativeUserId === userId);
  }

  public updateCompanyProfile(companyId: string, updates: Partial<Company>): Company | null {
    const comp = this.companies.find((c) => c.id === companyId);
    if (!comp) return null;
    Object.assign(comp, updates, { updatedAt: new Date().toISOString() });
    this.saveCompanies();
    this.audit('COMPANY_PROFILE_UPDATED', 'company', companyId, { fields: Object.keys(updates) });
    return comp;
  }

  public decideCompanyVerification(companyId: string, decision: 'VERIFIED' | 'REJECTED' | 'SUSPENDED', note?: string) {
    const comp = this.companies.find((c) => c.id === companyId);
    if (!comp) return false;
    comp.verificationStatus = decision;
    comp.reviewedAt = new Date().toISOString();
    comp.reviewerNote = note;
    comp.updatedAt = new Date().toISOString();

    // If company is suspended, close its open postings
    if (decision === 'SUSPENDED') {
      this.internships.forEach((i) => {
        if (i.companyId === companyId && i.status === 'APPLICATION_OPEN') {
          i.status = 'CLOSED';
        }
      });
      this.saveInternships();
    }

    this.saveCompanies();
    this.audit('COMPANY_VERIFICATION_DECIDED', 'company', companyId, { status: decision, note });
    return true;
  }

  public getInternships(filters?: {
    search?: string;
    skillIds?: string[];
    workMode?: string;
    city?: string;
    onlyEligible?: boolean;
    studentId?: string;
  }): Internship[] {
    let list = this.internships.filter((i) => i.status === 'APPLICATION_OPEN');

    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.companyName.toLowerCase().includes(q) ||
          i.skills.some((s) => s.skillName.toLowerCase().includes(q))
      );
    }

    if (filters?.workMode && filters.workMode !== 'ALL') {
      list = list.filter((i) => i.workMode === filters.workMode);
    }

    if (filters?.city && filters.city !== 'ALL') {
      list = list.filter((i) => i.city.toLowerCase() === filters.city!.toLowerCase());
    }

    if (filters?.skillIds && filters.skillIds.length > 0) {
      list = list.filter((i) => i.skills.some((s) => filters.skillIds!.includes(s.skillId)));
    }

    return list;
  }

  public getCompanyPostings(companyId: string): Internship[] {
    return this.internships.filter((i) => i.companyId === companyId);
  }

  public createInternshipPosting(companyId: string, data: Omit<Internship, 'id' | 'companyId' | 'companyName' | 'companyVerified' | 'createdAt' | 'updatedAt' | 'applicantsCount'>): { success: boolean; internship?: Internship; error?: string } {
    const comp = this.companies.find((c) => c.id === companyId);
    if (!comp) return { success: false, error: 'Company account not found.' };

    // Validation rules from SKILL.md Section 6 / instructions:
    // - deadline before start date
    // - openings at least 1
    // - stipend max not below min
    // - at least one required skill
    if (new Date(data.applicationDeadline).getTime() >= new Date(data.startDate).getTime()) {
      return { success: false, error: 'Application deadline must be strictly before the internship start date.' };
    }
    if (data.openings < 1) {
      return { success: false, error: 'Openings count must be at least 1.' };
    }
    if (data.stipendMaxInr < data.stipendMinInr) {
      return { success: false, error: 'Maximum stipend cannot be less than minimum stipend.' };
    }
    const hasRequiredSkill = data.skills.some((s) => s.isRequired);
    if (!hasRequiredSkill) {
      return { success: false, error: 'At least one required skill must be specified.' };
    }

    const newPosting: Internship = {
      ...data,
      id: `int-${Date.now().toString(36)}`,
      companyId: comp.id,
      companyName: comp.name,
      companyVerified: comp.verificationStatus === 'VERIFIED',
      applicantsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.internships.unshift(newPosting);
    this.saveInternships();

    this.audit('INTERNSHIP_POSTED', 'internship', newPosting.id, { title: newPosting.title, companyId: comp.id });
    return { success: true, internship: newPosting };
  }

  public updateInternshipStatus(internshipId: string, status: 'APPLICATION_OPEN' | 'CLOSED' | 'TAKEN_DOWN', reason?: string): boolean {
    const post = this.internships.find((i) => i.id === internshipId);
    if (!post) return false;
    post.status = status;
    if (reason) post.takenDownReason = reason;
    post.updatedAt = new Date().toISOString();
    this.saveInternships();
    this.audit('INTERNSHIP_STATUS_CHANGED', 'internship', internshipId, { status, reason });
    return true;
  }

  // =========================================================================
  // PART 7: APPLICATIONS, PIPELINE STATE MACHINE & INTERVIEW SCHEDULING
  // =========================================================================

  private saveApplications(): void {
    try {
      localStorage.setItem('internhub_applications', JSON.stringify(this.applications));
    } catch {}
  }

  private saveInterviews(): void {
    try {
      localStorage.setItem('internhub_interviews', JSON.stringify(this.interviews));
    } catch {}
  }

  private saveEnrollments(): void {
    try {
      localStorage.setItem('internhub_enrollments', JSON.stringify(this.enrollments));
    } catch {}
  }

  private saveFeedback(): void {
    try {
      localStorage.setItem('internhub_feedback', JSON.stringify(this.feedbackList));
    } catch {}
  }

  private saveNotificationPreferences(): void {
    try {
      localStorage.setItem('internhub_notif_prefs', JSON.stringify(this.notificationPreferences));
    } catch {}
  }

  private initApplicationsAndFeedback(): void {
    // 1. Notification Preferences
    const storedPrefs = localStorage.getItem('internhub_notif_prefs');
    if (storedPrefs) {
      try {
        this.notificationPreferences = JSON.parse(storedPrefs);
      } catch {}
    }

    // 2. Feedback List
    const storedFeedback = localStorage.getItem('internhub_feedback');
    if (storedFeedback) {
      try {
        this.feedbackList = JSON.parse(storedFeedback);
      } catch {}
    } else {
      // Seed feedback from completed internship for Aarav Deshmukh
      this.feedbackList = [
        {
          id: 'fb-seed-01',
          enrollmentId: 'enr-seed-01',
          applicationId: 'app-seed-past-01',
          studentId: 'usr-student-01',
          companyId: 'comp-01',
          companyName: 'Sahyadri Cloud Systems Pvt Ltd',
          internshipTitle: 'Junior Cloud Infrastructure Trainee',
          technicalSkills: 4.8,
          communication: 4.6,
          ownershipReliability: 4.9,
          learningSpeed: 4.7,
          professionalism: 4.8,
          overallAverage: 4.8,
          skillRatings: [
            { skillId: 'sk-js', skillName: 'JavaScript (ES2024)', rating: 4.8 },
            { skillId: 'sk-react', skillName: 'React & Frontend Architecture', rating: 4.6 },
          ],
          strengths:
            'Aarav demonstrated exceptional diligence in tracing async state bugs and authored concise test specifications for our telemetry SDK.',
          areasForImprovement:
            'Can continue developing deeper fluency with distributed tracing conventions and schema migrations.',
          wouldHostAgain: true,
          submittedAt: '2026-09-02T16:00:00Z',
          lockedAt: '2026-09-04T16:00:00Z',
          updatedAt: '2026-09-02T16:00:00Z',
        },
      ];
    }

    // 3. Enrollments
    const storedEnrollments = localStorage.getItem('internhub_enrollments');
    if (storedEnrollments) {
      try {
        this.enrollments = JSON.parse(storedEnrollments);
      } catch {}
    } else {
      this.enrollments = [
        {
          id: 'enr-seed-01',
          applicationId: 'app-seed-past-01',
          internshipId: 'int-past-01',
          internshipTitle: 'Junior Cloud Infrastructure Trainee',
          studentId: 'usr-student-01',
          studentName: 'Aarav Deshmukh',
          companyId: 'comp-01',
          companyName: 'Sahyadri Cloud Systems Pvt Ltd',
          startDate: '2026-06-01',
          plannedEndDate: '2026-08-31',
          actualCompletionDate: '2026-08-31',
          status: 'COMPLETED',
          createdAt: '2026-06-01T09:00:00Z',
          updatedAt: '2026-08-31T17:00:00Z',
        },
      ];
    }

    // 4. Interviews
    const storedInterviews = localStorage.getItem('internhub_interviews');
    if (storedInterviews) {
      try {
        this.interviews = JSON.parse(storedInterviews);
      } catch {}
    } else {
      this.interviews = [
        {
          id: 'intvw-seed-01',
          applicationId: 'app-seed-01',
          internshipId: 'int-01',
          studentId: 'usr-student-01',
          companyId: 'comp-01',
          companyName: 'Sahyadri Cloud Systems Pvt Ltd',
          internshipTitle: 'Frontend Systems Engineering Intern',
          mode: 'ONLINE',
          scheduledAt: '2026-09-22T14:30:00Z',
          meetingLinkOrPlace: 'https://meet.jit.si/internhub-pict-sahyadri-101',
          notes:
            '30-minute architectural discussion with the Frontend Infrastructure Lead. Please be prepared to review state reconciliation and component profiling.',
          studentStatus: 'CONFIRMED',
          createdAt: '2026-09-19T09:00:00Z',
          updatedAt: '2026-09-19T10:15:00Z',
        },
      ];
    }

    // 5. Applications
    const storedApps = localStorage.getItem('internhub_applications');
    if (storedApps) {
      try {
        this.applications = JSON.parse(storedApps);
      } catch {}
    } else {
      this.applications = [
        {
          id: 'app-seed-01',
          internshipId: 'int-01',
          internshipTitle: 'Frontend Systems Engineering Intern',
          companyId: 'comp-01',
          companyName: 'Sahyadri Cloud Systems Pvt Ltd',
          studentId: 'usr-student-01',
          studentName: 'Aarav Deshmukh',
          studentEmail: 'aarav.deshmukh@pict.edu',
          studentCollege: 'Pune Institute of Computer Technology',
          studentBranch: 'Computer Engineering',
          studentYear: 3,
          studentCgpa: 8.8,
          studentVerified: true,
          note: 'I maintain open source build tools and have verified scores in modern JavaScript and React.',
          status: 'INTERVIEW',
          matchScoreSnapshot: 83,
          matchBreakdownSnapshot: [
            {
              skillId: 'sk-js',
              skillName: 'JavaScript (ES2024)',
              studentScore: 84,
              requiredLevel: 75,
              weight: 5,
              isRequired: true,
              meetsRequirement: true,
              statusText: "JavaScript (ES2024): you're at 84, they want 75",
              companyObservedBonus: 2.5,
            },
            {
              skillId: 'sk-react',
              skillName: 'React & Frontend Architecture',
              studentScore: 79,
              requiredLevel: 70,
              weight: 4,
              isRequired: true,
              meetsRequirement: true,
              statusText: "React & Frontend Architecture: you're at 79, they want 70",
              companyObservedBonus: 2.2,
            },
          ],
          eligibilitySnapshot: [],
          statusHistory: [
            {
              status: 'APPLIED',
              changedAt: '2026-09-18T10:00:00Z',
              changedByUserId: 'usr-student-01',
              changedByName: 'Aarav Deshmukh',
            },
            {
              status: 'SHORTLISTED',
              changedAt: '2026-09-18T14:30:00Z',
              changedByUserId: 'usr-company-01',
              changedByName: 'Vikramaditya Sengupta',
              note: 'Verified credentials and solid React percentile.',
            },
            {
              status: 'INTERVIEW',
              changedAt: '2026-09-19T09:00:00Z',
              changedByUserId: 'usr-company-01',
              changedByName: 'Vikramaditya Sengupta',
              note: 'Invited for technical discussion.',
            },
          ],
          appliedAt: '2026-09-18T10:00:00Z',
          updatedAt: '2026-09-19T09:00:00Z',
        },
        {
          id: 'app-seed-02',
          internshipId: 'int-02',
          internshipTitle: 'Full Stack Health Informatics Intern',
          companyId: 'comp-02',
          companyName: 'Vyoma Health Intelligence',
          studentId: 'usr-student-01',
          studentName: 'Aarav Deshmukh',
          studentEmail: 'aarav.deshmukh@pict.edu',
          studentCollege: 'Pune Institute of Computer Technology',
          studentBranch: 'Computer Engineering',
          studentYear: 3,
          studentCgpa: 8.8,
          studentVerified: true,
          note: 'Excited about HL7 integration pipelines and healthcare telemetry.',
          status: 'APPLIED',
          matchScoreSnapshot: 76,
          matchBreakdownSnapshot: [
            {
              skillId: 'sk-js',
              skillName: 'JavaScript (ES2024)',
              studentScore: 84,
              requiredLevel: 70,
              weight: 4,
              isRequired: true,
              meetsRequirement: true,
              statusText: "JavaScript (ES2024): you're at 84, they want 70",
            },
          ],
          eligibilitySnapshot: [],
          statusHistory: [
            {
              status: 'APPLIED',
              changedAt: '2026-09-19T11:00:00Z',
              changedByUserId: 'usr-student-01',
              changedByName: 'Aarav Deshmukh',
            },
          ],
          appliedAt: '2026-09-19T11:00:00Z',
          updatedAt: '2026-09-19T11:00:00Z',
        },
        {
          id: 'app-seed-03',
          internshipId: 'int-01',
          internshipTitle: 'Frontend Systems Engineering Intern',
          companyId: 'comp-01',
          companyName: 'Sahyadri Cloud Systems Pvt Ltd',
          studentId: 'usr-student-02',
          studentName: 'Priya Patel',
          studentEmail: 'priya.patel@pict.edu',
          studentCollege: 'Pune Institute of Computer Technology',
          studentBranch: 'Information Technology',
          studentYear: 3,
          studentCgpa: 9.1,
          studentVerified: true,
          note: 'Deep interest in web performance, asset bundling, and accessible component design.',
          status: 'SHORTLISTED',
          matchScoreSnapshot: 78,
          matchBreakdownSnapshot: [],
          eligibilitySnapshot: [],
          statusHistory: [
            {
              status: 'APPLIED',
              changedAt: '2026-09-18T12:00:00Z',
              changedByUserId: 'usr-student-02',
              changedByName: 'Priya Patel',
            },
            {
              status: 'SHORTLISTED',
              changedAt: '2026-09-19T10:00:00Z',
              changedByUserId: 'usr-company-01',
              changedByName: 'Vikramaditya Sengupta',
              note: 'High academic standing and verified branch eligibility.',
            },
          ],
          appliedAt: '2026-09-18T12:00:00Z',
          updatedAt: '2026-09-19T10:00:00Z',
        },
        {
          id: 'app-seed-04',
          internshipId: 'int-01',
          internshipTitle: 'Frontend Systems Engineering Intern',
          companyId: 'comp-01',
          companyName: 'Sahyadri Cloud Systems Pvt Ltd',
          studentId: 'usr-student-03',
          studentName: 'Rohan Kulkarni',
          studentEmail: 'rohan.kulkarni@pict.edu',
          studentCollege: 'Pune Institute of Computer Technology',
          studentBranch: 'Electronics & Telecommunication',
          studentYear: 2,
          studentCgpa: 8.4,
          studentVerified: true,
          status: 'APPLIED',
          matchScoreSnapshot: 65,
          matchBreakdownSnapshot: [],
          eligibilitySnapshot: [],
          statusHistory: [
            {
              status: 'APPLIED',
              changedAt: '2026-09-19T15:00:00Z',
              changedByUserId: 'usr-student-03',
              changedByName: 'Rohan Kulkarni',
            },
          ],
          appliedAt: '2026-09-19T15:00:00Z',
          updatedAt: '2026-09-19T15:00:00Z',
        },
      ];
    }

    // Recalculate applicant counts on internships
    this.internships.forEach((inst) => {
      const activeCount = this.applications.filter(
        (a) => a.internshipId === inst.id && a.status !== 'WITHDRAWN'
      ).length;
      inst.applicantsCount = activeCount;
    });
    this.saveInternships();
  }

  // --- APPLICATION QUERIES ---

  public getStudentApplications(studentId: string): Application[] {
    return this.applications
      .filter((a) => a.studentId === studentId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  public getCompanyApplications(companyId: string, internshipId?: string): Application[] {
    return this.applications
      .filter((a) => a.companyId === companyId && (!internshipId || a.internshipId === internshipId))
      .sort((a, b) => {
        // Default sort: highest match score snapshot descending
        return b.matchScoreSnapshot - a.matchScoreSnapshot;
      });
  }

  public getApplicationById(applicationId: string): Application | undefined {
    return this.applications.find((a) => a.id === applicationId);
  }

  // --- APPLICATION ACTIONS ---

  public applyForInternship(
    studentId: string,
    internshipId: string,
    note?: string
  ): { success: boolean; application?: Application; error?: string } {
    const studentUser = this.users.find((u) => u.id === studentId);
    if (!studentUser) return { success: false, error: 'Student user not found.' };

    const internship = this.internships.find((i) => i.id === internshipId);
    if (!internship) return { success: false, error: 'Internship posting not found.' };

    if (internship.status !== 'APPLICATION_OPEN') {
      return { success: false, error: 'This internship is no longer accepting new applications.' };
    }

    // Check duplicate
    const existing = this.applications.find(
      (a) => a.studentId === studentId && a.internshipId === internshipId && a.status !== 'WITHDRAWN'
    );
    if (existing) {
      return { success: false, error: 'You have already submitted an active application for this role.' };
    }

    const academics = this.getStudentAcademics(studentId);
    const eligibility = checkEligibility(academics, internship);
    if (!eligibility.eligible) {
      return {
        success: false,
        error: `Eligibility requirements not met: ${eligibility.failedReasons.join('; ')}`,
      };
    }

    // Score match snapshot
    const studentScores = this.getSkillScores(studentId);
    const pastFeedback = this.getFeedbackForStudent(studentId);
    const { matchScore, breakdown } = scoreMatch(studentScores, internship.skills, pastFeedback);

    const now = new Date().toISOString();
    const newApplication: Application = {
      id: `app-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      internshipId: internship.id,
      internshipTitle: internship.title,
      companyId: internship.companyId,
      companyName: internship.companyName,
      studentId,
      studentName: studentUser.fullName,
      studentEmail: studentUser.email,
      studentCollege: academics.collegeId ? (this.colleges.find((c) => c.id === academics.collegeId)?.name || 'Accredited Institution') : academics.collegeNameOther || 'Accredited Institution',
      studentBranch: academics.branch,
      studentYear: academics.year,
      studentCgpa: academics.scoreValue,
      studentVerified: academics.verificationStatus === 'VERIFIED',
      note: note?.trim() || undefined,
      status: 'APPLIED',
      matchScoreSnapshot: matchScore,
      matchBreakdownSnapshot: breakdown,
      eligibilitySnapshot: [],
      statusHistory: [
        {
          status: 'APPLIED',
          changedAt: now,
          changedByUserId: studentId,
          changedByName: studentUser.fullName,
          note: 'Application submitted through InternHub portal.',
        },
      ],
      appliedAt: now,
      updatedAt: now,
    };

    this.applications.unshift(newApplication);
    this.saveApplications();

    // Increment internship applicant count
    internship.applicantsCount = (internship.applicantsCount || 0) + 1;
    this.saveInternships();

    // Notify company
    const company = this.companies.find((c) => c.id === internship.companyId);
    if (company) {
      this.sendNotification(
        company.representativeUserId,
        'New Application Received',
        `${studentUser.fullName} applied for ${internship.title} (Match Score: ${matchScore}%).`,
        'INTERNSHIP_NEW',
        'emailApplications',
        `New Application: ${studentUser.fullName} for ${internship.title}`,
        `Candidate ${studentUser.fullName} has applied for ${internship.title} with a verified match score of ${matchScore}%.`
      );
    }

    this.audit('APPLICATION_SUBMITTED', 'application', newApplication.id, {
      internshipId,
      studentId,
      matchScore,
    });

    return { success: true, application: newApplication };
  }

  public withdrawApplication(
    applicationId: string,
    studentId: string
  ): { success: boolean; error?: string } {
    const app = this.applications.find((a) => a.id === applicationId && a.studentId === studentId);
    if (!app) return { success: false, error: 'Application record not found.' };

    if (['SELECTED', 'INTERNSHIP_STARTED', 'INTERNSHIP_COMPLETED', 'FEEDBACK_PENDING', 'FEEDBACK_SUBMITTED'].includes(app.status)) {
      return {
        success: false,
        error: 'Cannot withdraw an application after selection or during an active internship. Please contact your college placement cell.',
      };
    }

    if (app.status === 'WITHDRAWN') {
      return { success: false, error: 'This application has already been withdrawn.' };
    }

    const now = new Date().toISOString();
    app.status = 'WITHDRAWN';
    app.updatedAt = now;
    app.statusHistory.push({
      status: 'WITHDRAWN',
      changedAt: now,
      changedByUserId: studentId,
      changedByName: app.studentName,
      note: 'Candidate withdrew application.',
    });

    this.saveApplications();

    // Update applicants count
    const internship = this.internships.find((i) => i.id === app.internshipId);
    if (internship && (internship.applicantsCount || 0) > 0) {
      internship.applicantsCount = Math.max(0, (internship.applicantsCount || 1) - 1);
      this.saveInternships();
    }

    this.audit('APPLICATION_WITHDRAWN', 'application', app.id, { studentId });
    return { success: true };
  }

  public updateApplicationStatus(
    applicationId: string,
    newStatus: ApplicationStatus,
    actor: User,
    note?: string,
    rejectionReason?: string
  ): { success: boolean; application?: Application; error?: string } {
    const app = this.applications.find((a) => a.id === applicationId);
    if (!app) return { success: false, error: 'Application record not found.' };

    const internship = this.internships.find((i) => i.id === app.internshipId);
    if (!internship) return { success: false, error: 'Associated internship not found.' };

    // Access check: Only associated company or super_admin
    if (actor.role === 'company' && actor.companyId !== app.companyId) {
      return { success: false, error: 'Unauthorized: Cannot modify applications for another company.' };
    }

    // Validation: Rejection requires reason
    if (newStatus === 'REJECTED' && (!rejectionReason || !rejectionReason.trim())) {
      return { success: false, error: 'Rejection reason is required for institutional transparency.' };
    }

    // State machine check & openings validation
    if (newStatus === 'SELECTED') {
      const alreadyFilled = this.applications.filter(
        (a) =>
          a.internshipId === app.internshipId &&
          ['SELECTED', 'INTERNSHIP_STARTED', 'INTERNSHIP_COMPLETED', 'FEEDBACK_PENDING', 'FEEDBACK_SUBMITTED'].includes(a.status)
      ).length;

      if (alreadyFilled >= internship.openings) {
        return {
          success: false,
          error: `All ${internship.openings} openings for "${internship.title}" are already filled.`,
        };
      }

      // If this selection fills the last opening, auto-close the internship
      if (alreadyFilled + 1 >= internship.openings) {
        internship.status = 'CLOSED';
        this.saveInternships();
        this.sendNotification(
          actor.id,
          'Internship Openings Filled',
          `All ${internship.openings} openings for "${internship.title}" are now selected. Post has been auto-closed.`,
          'SYSTEM'
        );
      }
    }

    // If starting internship: create enrollment
    if (newStatus === 'INTERNSHIP_STARTED') {
      const now = new Date();
      const plannedEnd = new Date(now.getTime() + (internship.durationWeeks || 8) * 7 * 24 * 60 * 60 * 1000);
      const enrollment: InternshipEnrollment = {
        id: `enr-${Date.now().toString(36)}`,
        applicationId: app.id,
        internshipId: internship.id,
        internshipTitle: internship.title,
        studentId: app.studentId,
        studentName: app.studentName,
        companyId: app.companyId,
        companyName: app.companyName,
        startDate: now.toISOString().split('T')[0],
        plannedEndDate: plannedEnd.toISOString().split('T')[0],
        status: 'ACTIVE',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      this.enrollments.unshift(enrollment);
      this.saveEnrollments();
    }

    // If completing internship: mark enrollment completed and transition application to FEEDBACK_PENDING
    if (newStatus === 'INTERNSHIP_COMPLETED') {
      const enrollment = this.enrollments.find((e) => e.applicationId === app.id && e.status === 'ACTIVE');
      if (enrollment) {
        enrollment.status = 'COMPLETED';
        enrollment.actualCompletionDate = new Date().toISOString().split('T')[0];
        enrollment.updatedAt = new Date().toISOString();
        this.saveEnrollments();
      }
      newStatus = 'FEEDBACK_PENDING';
    }

    const now = new Date().toISOString();
    app.status = newStatus;
    app.updatedAt = now;
    if (rejectionReason) app.rejectionReason = rejectionReason;

    app.statusHistory.push({
      status: newStatus,
      changedAt: now,
      changedByUserId: actor.id,
      changedByName: actor.fullName,
      note: note || (rejectionReason ? `Reason: ${rejectionReason}` : undefined),
    });

    this.saveApplications();

    // Student notification
    const statusLabels: Record<ApplicationStatus, string> = {
      APPLIED: 'Application Submitted',
      SHORTLISTED: 'Shortlisted for Next Stage',
      INTERVIEW: 'Interview Scheduled',
      SELECTED: 'Offer & Selection Extended',
      INTERNSHIP_STARTED: 'Internship Commenced',
      INTERNSHIP_COMPLETED: 'Internship Completed',
      FEEDBACK_PENDING: 'Feedback Owed by Employer',
      FEEDBACK_SUBMITTED: 'Employer Evaluation Published',
      REJECTED: 'Application Decision: Not Selected',
      WITHDRAWN: 'Application Withdrawn',
    };

    this.sendNotification(
      app.studentId,
      `Application Status Update: ${statusLabels[newStatus]}`,
      `${app.companyName} updated your application for "${app.internshipTitle}" to ${statusLabels[newStatus]}.${rejectionReason ? ` Feedback: ${rejectionReason}` : ''}`,
      'SYSTEM',
      'emailApplications',
      `Status Update: ${app.internshipTitle} at ${app.companyName}`,
      `Your application for ${app.internshipTitle} has been updated to: ${statusLabels[newStatus]}.`
    );

    this.audit('APPLICATION_STATUS_CHANGED', 'application', app.id, {
      fromStatus: app.statusHistory[app.statusHistory.length - 2]?.status,
      toStatus: newStatus,
      changedBy: actor.fullName,
    });

    return { success: true, application: app };
  }

  public bulkUpdateApplications(
    applicationIds: string[],
    newStatus: ApplicationStatus,
    actor: User,
    note?: string,
    rejectionReason?: string
  ): { success: boolean; updatedCount: number } {
    let updatedCount = 0;
    applicationIds.forEach((id) => {
      const res = this.updateApplicationStatus(id, newStatus, actor, note, rejectionReason);
      if (res.success) updatedCount++;
    });
    return { success: true, updatedCount };
  }

  // --- INTERVIEW SCHEDULING ---

  public getInterviewsForStudent(studentId: string): Interview[] {
    return this.interviews
      .filter((i) => i.studentId === studentId)
      .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  }

  public getInterviewsForCompany(companyId: string): Interview[] {
    return this.interviews
      .filter((i) => i.companyId === companyId)
      .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  }

  public getInterviewByApplicationId(applicationId: string): Interview | undefined {
    return this.interviews.find((i) => i.applicationId === applicationId);
  }

  public scheduleInterview(
    applicationId: string,
    companyUser: User,
    data: {
      mode: 'ONLINE' | 'ONSITE';
      scheduledAt: string;
      meetingLinkOrPlace: string;
      notes: string;
    }
  ): { success: boolean; interview?: Interview; error?: string } {
    const app = this.applications.find((a) => a.id === applicationId);
    if (!app) return { success: false, error: 'Application not found.' };

    if (!data.scheduledAt || !data.meetingLinkOrPlace) {
      return { success: false, error: 'Scheduled time and meeting place/link are required.' };
    }

    const now = new Date().toISOString();
    const existingIdx = this.interviews.findIndex((i) => i.applicationId === applicationId);

    let interview: Interview;
    if (existingIdx >= 0) {
      interview = {
        ...this.interviews[existingIdx],
        mode: data.mode,
        scheduledAt: data.scheduledAt,
        meetingLinkOrPlace: data.meetingLinkOrPlace,
        notes: data.notes,
        studentStatus: 'PENDING_CONFIRMATION',
        updatedAt: now,
      };
      this.interviews[existingIdx] = interview;
    } else {
      interview = {
        id: `intvw-${Date.now().toString(36)}`,
        applicationId: app.id,
        internshipId: app.internshipId,
        studentId: app.studentId,
        companyId: app.companyId,
        companyName: app.companyName,
        internshipTitle: app.internshipTitle,
        mode: data.mode,
        scheduledAt: data.scheduledAt,
        meetingLinkOrPlace: data.meetingLinkOrPlace,
        notes: data.notes,
        studentStatus: 'PENDING_CONFIRMATION',
        createdAt: now,
        updatedAt: now,
      };
      this.interviews.unshift(interview);
    }
    this.saveInterviews();

    // Transition application to INTERVIEW
    this.updateApplicationStatus(app.id, 'INTERVIEW', companyUser, `Interview scheduled: ${data.notes}`);

    // Direct notification
    this.sendNotification(
      app.studentId,
      'Interview Invitation Received',
      `${app.companyName} scheduled an interview for "${app.internshipTitle}" on ${new Date(data.scheduledAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}.`,
      'SYSTEM',
      'emailInterviews',
      `Interview Invitation: ${app.internshipTitle} with ${app.companyName}`,
      `An interview has been scheduled for ${new Date(data.scheduledAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} (${data.mode}). Location/Link: ${data.meetingLinkOrPlace}. Notes: ${data.notes}`
    );

    return { success: true, interview };
  }

  public respondToInterview(
    interviewId: string,
    studentId: string,
    response: 'CONFIRMED' | 'RESCHEDULE_REQUESTED',
    note?: string
  ): { success: boolean; interview?: Interview; error?: string } {
    const interview = this.interviews.find((i) => i.id === interviewId && i.studentId === studentId);
    if (!interview) return { success: false, error: 'Interview record not found.' };

    interview.studentStatus = response;
    if (note) interview.rescheduleNote = note;
    interview.updatedAt = new Date().toISOString();
    this.saveInterviews();

    const company = this.companies.find((c) => c.id === interview.companyId);
    if (company) {
      this.sendNotification(
        company.representativeUserId,
        response === 'CONFIRMED' ? 'Interview Confirmed by Candidate' : 'Interview Reschedule Requested',
        `Candidate for "${interview.internshipTitle}" responded: ${response === 'CONFIRMED' ? 'Confirmed' : `Reschedule Requested - Note: "${note || 'No reason provided'}"`}`,
        'SYSTEM'
      );
    }

    this.audit('INTERVIEW_RESPONSE', 'interview', interview.id, { response, note });
    return { success: true, interview };
  }

  // --- ENROLLMENTS & FEEDBACK (PART 8) ---

  public getStudentEnrollments(studentId: string): InternshipEnrollment[] {
    return this.enrollments.filter((e) => e.studentId === studentId);
  }

  public getCompanyEnrollments(companyId: string): InternshipEnrollment[] {
    return this.enrollments.filter((e) => e.companyId === companyId);
  }

  public getEnrollmentById(enrollmentId: string): InternshipEnrollment | undefined {
    return this.enrollments.find((e) => e.id === enrollmentId);
  }

  public getFeedbackForEnrollment(enrollmentId: string): InternshipFeedback | undefined {
    return this.feedbackList.find((f) => f.enrollmentId === enrollmentId);
  }

  public getFeedbackForStudent(studentId: string): InternshipFeedback[] {
    return this.feedbackList.filter((f) => f.studentId === studentId);
  }

  public getFeedbackForCompany(companyId: string): InternshipFeedback[] {
    return this.feedbackList.filter((f) => f.companyId === companyId);
  }

  public submitInternshipFeedback(
    enrollmentId: string,
    companyUser: User,
    feedbackData: {
      technicalSkills: number;
      communication: number;
      ownershipReliability: number;
      learningSpeed: number;
      professionalism: number;
      skillRatings: Array<{ skillId: string; skillName: string; rating: number }>;
      strengths: string;
      areasForImprovement: string;
      wouldHostAgain: boolean;
    }
  ): { success: boolean; feedback?: InternshipFeedback; error?: string } {
    const enrollment = this.enrollments.find((e) => e.id === enrollmentId);
    if (!enrollment) return { success: false, error: 'Internship enrollment not found.' };

    if (companyUser.role === 'company' && companyUser.companyId !== enrollment.companyId) {
      return { success: false, error: 'Unauthorized: Cannot submit feedback for another employer.' };
    }

    const ratings = [
      feedbackData.technicalSkills,
      feedbackData.communication,
      feedbackData.ownershipReliability,
      feedbackData.learningSpeed,
      feedbackData.professionalism,
    ];
    if (ratings.some((r) => r < 1 || r > 5)) {
      return { success: false, error: 'All core rating dimensions must be evaluated between 1.0 and 5.0.' };
    }

    const overallAverage = Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1));
    const now = new Date();
    const lockedAt = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();

    const newFeedback: InternshipFeedback = {
      id: `fb-${Date.now().toString(36)}`,
      enrollmentId: enrollment.id,
      applicationId: enrollment.applicationId,
      studentId: enrollment.studentId,
      companyId: enrollment.companyId,
      companyName: enrollment.companyName,
      internshipTitle: enrollment.internshipTitle,
      ...feedbackData,
      overallAverage,
      submittedAt: now.toISOString(),
      lockedAt,
      updatedAt: now.toISOString(),
    };

    this.feedbackList.unshift(newFeedback);
    this.saveFeedback();

    // Mark application as FEEDBACK_SUBMITTED
    const app = this.applications.find((a) => a.id === enrollment.applicationId);
    if (app) {
      app.status = 'FEEDBACK_SUBMITTED';
      app.updatedAt = now.toISOString();
      app.statusHistory.push({
        status: 'FEEDBACK_SUBMITTED',
        changedAt: now.toISOString(),
        changedByUserId: companyUser.id,
        changedByName: companyUser.fullName,
        note: `Host feedback published (Score: ${overallAverage}/5).`,
      });
      this.saveApplications();
    }

    // Rebuild the student's Intern Card so the feedback summary is live immediately!
    this.rebuildInternCard(enrollment.studentId);

    // Notify student
    this.sendNotification(
      enrollment.studentId,
      'Internship Feedback Published',
      `${enrollment.companyName} submitted your verified host employer evaluation for "${enrollment.internshipTitle}" (Overall: ${overallAverage}/5).`,
      'SYSTEM',
      'emailFeedback',
      `Internship Feedback Received: ${enrollment.internshipTitle}`,
      `Your host employer ${enrollment.companyName} has recorded verified feedback on your Intern Card.`
    );

    this.audit('INTERNSHIP_FEEDBACK_SUBMITTED', 'feedback', newFeedback.id, {
      studentId: enrollment.studentId,
      companyId: enrollment.companyId,
      overallAverage,
    });

    return { success: true, feedback: newFeedback };
  }

  public updateInternshipFeedback(
    feedbackId: string,
    companyUser: User,
    feedbackData: Partial<InternshipFeedback>
  ): { success: boolean; feedback?: InternshipFeedback; error?: string } {
    const fb = this.feedbackList.find((f) => f.id === feedbackId);
    if (!fb) return { success: false, error: 'Feedback record not found.' };

    if (companyUser.role === 'company' && companyUser.companyId !== fb.companyId) {
      return { success: false, error: 'Unauthorized.' };
    }

    if (new Date().getTime() > new Date(fb.lockedAt).getTime()) {
      return {
        success: false,
        error: 'Feedback is locked after 48 hours to preserve assessment integrity. Contact support for dispute resolution.',
      };
    }

    Object.assign(fb, feedbackData, { updatedAt: new Date().toISOString() });
    this.saveFeedback();

    this.rebuildInternCard(fb.studentId);
    return { success: true, feedback: fb };
  }

  // --- ACCESS RESTRICTIONS FOR INTERN CARDS ---

  public canCompanyViewStudentCard(companyId: string, studentId: string): boolean {
    return this.applications.some(
      (a) => a.companyId === companyId && a.studentId === studentId && a.status !== 'WITHDRAWN'
    );
  }

  public getInternCardWithAccessCheck(
    studentId: string,
    actor: User
  ): { card: InternCard | null; error?: string } {
    if (actor.role === 'company') {
      if (!actor.companyId || !this.canCompanyViewStudentCard(actor.companyId, studentId)) {
        return {
          card: null,
          error:
            'Access restricted: As a registered company, you may only inspect the Intern Card of candidates who have actively applied to your company postings.',
        };
      }
    }
    return { card: this.getInternCard(studentId) };
  }

  // --- MATCHING CONVENIENCE METHODS ---

  public getStudentMatchedInternships(
    studentId: string
  ): Array<{ internship: Internship; matchResult: MatchEvaluationResult }> {
    const academics = this.getStudentAcademics(studentId);
    const scores = this.getSkillScores(studentId);
    const pastFeedback = this.getFeedbackForStudent(studentId);

    const activeList = this.getInternships().filter((i) => i.status === 'APPLICATION_OPEN');
    const results: Array<{ internship: Internship; matchResult: MatchEvaluationResult }> = [];

    activeList.forEach((inst) => {
      const matchResult = evaluateCandidateMatch(academics, scores, inst, pastFeedback);
      if (matchResult.passedCutoff) {
        results.push({ internship: inst, matchResult });
      }
    });

    return results.sort((a, b) => b.matchResult.matchScore - a.matchResult.matchScore);
  }

  public getInternshipMatchForStudent(
    studentId: string,
    internshipId: string
  ): MatchEvaluationResult | null {
    const internship = this.internships.find((i) => i.id === internshipId);
    if (!internship) return null;

    const academics = this.getStudentAcademics(studentId);
    const scores = this.getSkillScores(studentId);
    const pastFeedback = this.getFeedbackForStudent(studentId);

    return evaluateCandidateMatch(academics, scores, internship, pastFeedback);
  }

  // --- SKILL DEMAND INSIGHTS (PART 8) ---

  public getSkillDemandInsights(includeExternalSample = false): SkillDemandInsightItem[] {
    const insights: SkillDemandInsightItem[] = [];

    this.skills.forEach((skill) => {
      // Postings count & openings
      let postingsCount = 0;
      let openingsCount = 0;
      this.internships.forEach((inst) => {
        if (inst.status === 'APPLICATION_OPEN' || inst.status === 'DRAFT') {
          const req = inst.skills.find((s) => s.skillId === skill.id);
          if (req) {
            postingsCount++;
            openingsCount += inst.openings || 1;
          }
        }
      });

      // Assessed student supply
      let assessedStudentsCount = 0;
      let totalAssessedScore = 0;
      Object.values(this.studentSkillScores).forEach((scoreList) => {
        const sc = scoreList.find((s) => s.skillId === skill.id);
        if (sc) {
          assessedStudentsCount++;
          totalAssessedScore += sc.score;
        }
      });
      const averageAssessedScore =
        assessedStudentsCount > 0 ? Math.round(totalAssessedScore / assessedStudentsCount) : 0;

      // Employer rating
      let employerRatingsSum = 0;
      let employerRatingsCount = 0;
      this.feedbackList.forEach((fb) => {
        const obs = fb.skillRatings?.find((s) => s.skillId === skill.id);
        if (obs) {
          employerRatingsSum += obs.rating;
          employerRatingsCount++;
        }
      });
      const averageEmployerRating =
        employerRatingsCount > 0 ? Number((employerRatingsSum / employerRatingsCount).toFixed(1)) : 0;

      let demandIntensity: SkillDemandInsightItem['demandIntensity'] = 'MODERATE';
      if (postingsCount >= 3 || openingsCount >= 10) demandIntensity = 'CRITICAL';
      else if (postingsCount >= 2 || openingsCount >= 5) demandIntensity = 'HIGH';
      else if (postingsCount >= 1) demandIntensity = 'GROWING';

      // External signal adjustments if sample enabled
      if (includeExternalSample) {
        if (skill.slug === 'react' || skill.slug === 'python') {
          openingsCount += 14;
          demandIntensity = 'CRITICAL';
        }
      }

      insights.push({
        skillId: skill.id,
        skillName: skill.name,
        domain: skill.domain,
        postingsCount,
        openingsCount,
        assessedStudentsCount,
        averageAssessedScore,
        averageEmployerRating,
        demandIntensity,
      });
    });

    return insights.sort((a, b) => b.openingsCount - a.openingsCount);
  }

  public getStudentSkillGaps(studentId: string): {
    gaps: Array<{ skill: Skill; demandIntensity: string; currentScore?: number; requiredByCount: number }>;
    recommendations: string[];
  } {
    const studentScores = this.getSkillScores(studentId);
    const insights = this.getSkillDemandInsights();

    const gaps: Array<{ skill: Skill; demandIntensity: string; currentScore?: number; requiredByCount: number }> = [];
    const recommendations: string[] = [];

    insights.forEach((item) => {
      const skill = this.skills.find((s) => s.id === item.skillId);
      if (!skill) return;

      const userScore = studentScores.find((s) => s.skillId === skill.id);
      if (!userScore) {
        if (item.postingsCount > 0) {
          gaps.push({
            skill,
            demandIntensity: item.demandIntensity,
            currentScore: undefined,
            requiredByCount: item.postingsCount,
          });
          recommendations.push(
            `Take assessment in "${skill.name}": required by ${item.postingsCount} open role${item.postingsCount > 1 ? 's' : ''}.`
          );
        }
      } else if (userScore.score < 70 && item.postingsCount > 0) {
        gaps.push({
          skill,
          demandIntensity: item.demandIntensity,
          currentScore: userScore.score,
          requiredByCount: item.postingsCount,
        });
        recommendations.push(
          `Improve "${skill.name}" from ${userScore.score}% to 75%+ to unlock top match percentiles.`
        );
      }
    });

    return { gaps, recommendations };
  }

  public getCollegeInternshipTracking(
    collegeId: string,
    branch?: string,
    year?: number
  ): {
    cohorts: any[];
    stages: Record<string, number>;
    activeInternships: Array<{
      studentName: string;
      branch: string;
      year: number;
      companyName: string;
      internshipTitle: string;
      stage: ApplicationStatus;
      startDate?: string;
      plannedEndDate?: string;
    }>;
  } {
    const stages: Record<string, number> = {
      APPLIED: 0,
      SHORTLISTED: 0,
      INTERVIEW: 0,
      SELECTED: 0,
      INTERNSHIP_STARTED: 0,
      INTERNSHIP_COMPLETED: 0,
      FEEDBACK_SUBMITTED: 0,
      REJECTED: 0,
    };

    const activeInternships: Array<{
      studentName: string;
      branch: string;
      year: number;
      companyName: string;
      internshipTitle: string;
      stage: ApplicationStatus;
      startDate?: string;
      plannedEndDate?: string;
    }> = [];

    this.applications.forEach((app) => {
      const academics = this.getStudentAcademics(app.studentId);
      if (academics.collegeId !== collegeId) return;

      if (branch && academics.branch !== branch) return;
      if (year && academics.year !== year) return;

      if (stages[app.status] !== undefined) {
        stages[app.status]++;
      }

      const enrollment = this.enrollments.find((e) => e.applicationId === app.id);
      activeInternships.push({
        studentName: app.studentName,
        branch: app.studentBranch,
        year: app.studentYear,
        companyName: app.companyName,
        internshipTitle: app.internshipTitle,
        stage: app.status,
        startDate: enrollment?.startDate,
        plannedEndDate: enrollment?.plannedEndDate,
      });
    });

    return {
      cohorts: [],
      stages,
      activeInternships,
    };
  }

  public getGuardianInternshipTracking(
    guardianId: string
  ): Array<{
    studentId: string;
    studentName: string;
    branch: string;
    year: number;
    application: Application;
    currentStage: ApplicationStatus;
  }> {
    const guardian = this.guardians.find((g) => g.id === guardianId);
    if (!guardian) return [];

    const trackingList: Array<{
      studentId: string;
      studentName: string;
      branch: string;
      year: number;
      application: Application;
      currentStage: ApplicationStatus;
    }> = [];

    this.applications.forEach((app) => {
      const academics = this.getStudentAcademics(app.studentId);
      if (academics.collegeId !== guardian.collegeId) return;
      if (guardian.assignedBranches.length > 0 && !guardian.assignedBranches.includes(academics.branch)) return;
      if (guardian.assignedYears.length > 0 && !guardian.assignedYears.includes(academics.year)) return;

      trackingList.push({
        studentId: app.studentId,
        studentName: app.studentName,
        branch: app.studentBranch,
        year: app.studentYear,
        application: app,
        currentStage: app.status,
      });
    });

    return trackingList;
  }

  // --- NOTIFICATION PREFERENCES & DISPATCH ---

  public getNotificationPreferences(userId: string): NotificationPreference {
    if (!this.notificationPreferences[userId]) {
      this.notificationPreferences[userId] = {
        emailVerifications: true,
        emailApplications: true,
        emailInterviews: true,
        emailMatches: true,
        emailFeedback: true,
      };
      this.saveNotificationPreferences();
    }
    return this.notificationPreferences[userId];
  }

  public updateNotificationPreferences(
    userId: string,
    prefs: Partial<NotificationPreference>
  ): NotificationPreference {
    const current = this.getNotificationPreferences(userId);
    this.notificationPreferences[userId] = { ...current, ...prefs };
    this.saveNotificationPreferences();
    return this.notificationPreferences[userId];
  }

  public sendNotification(
    userId: string,
    title: string,
    message: string,
    type: InAppNotification['type'],
    emailCategory?: keyof NotificationPreference,
    emailSubject?: string,
    emailBody?: string
  ): void {
    const notif: InAppNotification = {
      id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      userId,
      title,
      message,
      type,
      read: false,
      createdAt: new Date().toISOString(),
    };

    this.notifications.unshift(notif);
    this.saveNotifications();

    // Check email dispatch preference
    const user = this.users.find((u) => u.id === userId);
    if (user && emailCategory) {
      const prefs = this.getNotificationPreferences(userId);
      if (prefs[emailCategory]) {
        this.dispatchedLogs.unshift({
          id: `email-${Date.now().toString(36)}`,
          type: 'email',
          recipient: user.email,
          subject: emailSubject || title,
          body: emailBody || message,
          timestamp: new Date().toISOString(),
        });
      }
    }
  }

  public getDispatchedLogs(): Array<{
    id: string;
    type: 'email' | 'phone';
    recipient: string;
    subject: string;
    body: string;
    timestamp: string;
  }> {
    return this.dispatchedLogs;
  }
}

export const memoryStore = new MemoryStore();
