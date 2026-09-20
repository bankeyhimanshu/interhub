import {
  User,
  UserRole,
  AuthSession,
  StudentProfile,
  StudentAcademics,
  Certificate,
  StudentSkillSelection,
  StudentChecklist,
  College,
  Guardian,
  Skill,
  AssessmentConfig,
  AssessmentQuestion,
  AssessmentAttempt,
  SkillScore,
  InternCard,
  Company,
  Internship,
  Application,
  ApplicationStatus,
  Interview,
  InternshipEnrollment,
  InternshipFeedback,
  MatchEvaluationResult,
  SkillDemandInsightItem,
  NotificationPreference,
} from '../types';
import { memoryStore } from './store';

export const apiClient = {
  // Auth
  async me(): Promise<{ user: User | null }> {
    const session = memoryStore.getSession();
    return { user: session ? session.user : null };
  },

  async login(email: string, pass: string): Promise<{ session?: AuthSession; error?: string }> {
    return memoryStore.login(email, pass);
  },

  async register(payload: {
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
    return memoryStore.register(payload);
  },

  async logout(): Promise<void> {
    memoryStore.logout();
  },

  async sendOtp(contact: string, type: 'email' | 'phone') {
    return memoryStore.sendOtp(contact, type);
  },

  async verifyOtp(contact: string, code: string) {
    return memoryStore.verifyOtp(contact, code);
  },

  switchRole(role: UserRole, specificEmail?: string): AuthSession {
    return memoryStore.switchDemoUser(role, specificEmail);
  },

  // Part 2: Student
  async getStudentProfile(studentId: string): Promise<StudentProfile> {
    return memoryStore.getStudentProfile(studentId);
  },

  async updateStudentProfile(studentId: string, updates: Partial<StudentProfile>): Promise<StudentProfile> {
    return memoryStore.updateStudentProfile(studentId, updates);
  },

  async getStudentAcademics(studentId: string): Promise<StudentAcademics> {
    return memoryStore.getStudentAcademics(studentId);
  },

  async updateStudentAcademics(studentId: string, updates: Partial<StudentAcademics>): Promise<{ academics: StudentAcademics; statusFlipped: boolean }> {
    return memoryStore.updateStudentAcademics(studentId, updates);
  },

  async getStudentCertificates(studentId: string): Promise<Certificate[]> {
    return memoryStore.getStudentCertificates(studentId);
  },

  async addCertificate(studentId: string, cert: Omit<Certificate, 'id' | 'studentId' | 'createdAt'>): Promise<Certificate> {
    return memoryStore.addCertificate(studentId, cert);
  },

  async deleteCertificate(studentId: string, certId: string): Promise<boolean> {
    return memoryStore.deleteCertificate(studentId, certId);
  },

  async getStudentSkills(studentId: string): Promise<StudentSkillSelection[]> {
    return memoryStore.getStudentSkills(studentId);
  },

  async setStudentSkills(studentId: string, skillIds: string[]): Promise<StudentSkillSelection[]> {
    return memoryStore.setStudentSkills(studentId, skillIds);
  },

  async getStudentChecklist(studentId: string): Promise<StudentChecklist> {
    return memoryStore.getStudentChecklist(studentId);
  },

  async submitForVerification(studentId: string): Promise<{ success: boolean; error?: string; academics?: StudentAcademics }> {
    return memoryStore.submitForVerification(studentId);
  },

  // Part 3: College & Guardian
  async getColleges(): Promise<College[]> {
    return memoryStore.getColleges();
  },

  async getSkills(): Promise<Skill[]> {
    return memoryStore.getSkills();
  },

  async getGuardianQueue(guardianUserId: string) {
    return memoryStore.getGuardianQueue(guardianUserId);
  },

  async getAssignedStudents(guardianUserId: string) {
    return memoryStore.getAssignedStudents(guardianUserId);
  },

  async decideVerification(guardianUserId: string, studentId: string, decision: 'APPROVE' | 'REJECT', note?: string) {
    return memoryStore.decideVerification(guardianUserId, studentId, decision, note);
  },

  async getCollegeAdminOverview(adminUserId: string) {
    return memoryStore.getCollegeAdminOverview(adminUserId);
  },

  async assignGuardianToStudent(studentId: string, guardianId: string) {
    return memoryStore.assignGuardianToStudent(studentId, guardianId);
  },

  async bulkAssignGuardians(studentIds: string[], guardianId: string) {
    return memoryStore.bulkAssignGuardians(studentIds, guardianId);
  },

  async inviteGuardian(collegeId: string, fullName: string, email: string, department: string, branches: string[], years: number[]) {
    return memoryStore.inviteGuardian(collegeId, fullName, email, department, branches, years);
  },

  async updateCollegeStatus(collegeId: string, status: 'ACTIVE' | 'SUSPENDED', note?: string) {
    return memoryStore.updateCollegeStatus(collegeId, status, note);
  },

  // Part 4: Assessments
  async getAssessmentConfigs(): Promise<AssessmentConfig[]> {
    return memoryStore.getAssessmentConfigs();
  },

  async getSkillScores(studentId: string): Promise<SkillScore[]> {
    return memoryStore.getSkillScores(studentId);
  },

  async getStudentAttemptHistory(studentId: string): Promise<AssessmentAttempt[]> {
    return memoryStore.getStudentAttemptHistory(studentId);
  },

  async startAssessmentAttempt(studentId: string, skillId: string) {
    return memoryStore.startAssessmentAttempt(studentId, skillId);
  },

  async autosaveAnswer(attemptId: string, questionId: string, answer: { optionId?: string; text?: string; isFlagged?: boolean }) {
    return memoryStore.autosaveAnswer(attemptId, questionId, answer);
  },

  async submitAssessmentAttempt(attemptId: string) {
    return memoryStore.submitAssessmentAttempt(attemptId);
  },

  // Part 5: Intern Card
  async getInternCard(studentId: string): Promise<InternCard> {
    return memoryStore.getInternCard(studentId);
  },

  async rebuildInternCard(studentId: string): Promise<InternCard> {
    return memoryStore.rebuildInternCard(studentId);
  },

  // Part 6: Companies & Internships
  async getCompanies(): Promise<Company[]> {
    return memoryStore.getCompanies();
  },

  async getCompany(companyId: string): Promise<Company | undefined> {
    return memoryStore.getCompany(companyId);
  },

  async getCompanyByUserId(userId: string): Promise<Company | undefined> {
    return memoryStore.getCompanyByUserId(userId);
  },

  async updateCompanyProfile(companyId: string, updates: Partial<Company>): Promise<Company | null> {
    return memoryStore.updateCompanyProfile(companyId, updates);
  },

  async decideCompanyVerification(companyId: string, decision: 'VERIFIED' | 'REJECTED' | 'SUSPENDED', note?: string) {
    return memoryStore.decideCompanyVerification(companyId, decision, note);
  },

  async getInternships(filters?: { search?: string; skillIds?: string[]; workMode?: string; city?: string }) {
    return memoryStore.getInternships(filters);
  },

  async getCompanyPostings(companyId: string) {
    return memoryStore.getCompanyPostings(companyId);
  },

  async createInternshipPosting(companyId: string, data: any) {
    return memoryStore.createInternshipPosting(companyId, data);
  },

  async updateInternshipStatus(internshipId: string, status: 'APPLICATION_OPEN' | 'CLOSED' | 'TAKEN_DOWN', reason?: string) {
    return memoryStore.updateInternshipStatus(internshipId, status, reason);
  },

  getAudits() {
    return memoryStore.getAudits();
  },

  getDispatchedLogs() {
    return memoryStore.getDispatchedLogs();
  },

  getNotifications(userId: string) {
    return memoryStore.getNotifications(userId);
  },

  markNotificationRead(notifId: string) {
    return memoryStore.markNotificationRead(notifId);
  },

  markAllNotificationsRead(userId: string) {
    return memoryStore.markAllNotificationsRead(userId);
  },

  // Part 7: Applications & Pipeline
  async getStudentApplications(studentId: string): Promise<Application[]> {
    return memoryStore.getStudentApplications(studentId);
  },

  async getCompanyApplications(companyId: string, internshipId?: string): Promise<Application[]> {
    return memoryStore.getCompanyApplications(companyId, internshipId);
  },

  async getApplicationById(applicationId: string): Promise<Application | undefined> {
    return memoryStore.getApplicationById(applicationId);
  },

  async applyForInternship(studentId: string, internshipId: string, note?: string) {
    return memoryStore.applyForInternship(studentId, internshipId, note);
  },

  async withdrawApplication(applicationId: string, studentId: string) {
    return memoryStore.withdrawApplication(applicationId, studentId);
  },

  async updateApplicationStatus(
    applicationId: string,
    newStatus: ApplicationStatus,
    actor: User,
    note?: string,
    rejectionReason?: string
  ) {
    return memoryStore.updateApplicationStatus(applicationId, newStatus, actor, note, rejectionReason);
  },

  async bulkUpdateApplications(
    applicationIds: string[],
    newStatus: ApplicationStatus,
    actor: User,
    note?: string,
    rejectionReason?: string
  ) {
    return memoryStore.bulkUpdateApplications(applicationIds, newStatus, actor, note, rejectionReason);
  },

  // Interviews
  async getInterviewsForStudent(studentId: string): Promise<Interview[]> {
    return memoryStore.getInterviewsForStudent(studentId);
  },

  async getInterviewsForCompany(companyId: string): Promise<Interview[]> {
    return memoryStore.getInterviewsForCompany(companyId);
  },

  async getInterviewByApplicationId(applicationId: string): Promise<Interview | undefined> {
    return memoryStore.getInterviewByApplicationId(applicationId);
  },

  async scheduleInterview(
    applicationId: string,
    companyUser: User,
    data: { mode: 'ONLINE' | 'ONSITE'; scheduledAt: string; meetingLinkOrPlace: string; notes: string }
  ) {
    return memoryStore.scheduleInterview(applicationId, companyUser, data);
  },

  async respondToInterview(
    interviewId: string,
    studentId: string,
    response: 'CONFIRMED' | 'RESCHEDULE_REQUESTED',
    note?: string
  ) {
    return memoryStore.respondToInterview(interviewId, studentId, response, note);
  },

  // Enrollments & Feedback (Part 8)
  async getStudentEnrollments(studentId: string): Promise<InternshipEnrollment[]> {
    return memoryStore.getStudentEnrollments(studentId);
  },

  async getCompanyEnrollments(companyId: string): Promise<InternshipEnrollment[]> {
    return memoryStore.getCompanyEnrollments(companyId);
  },

  async getFeedbackForStudent(studentId: string): Promise<InternshipFeedback[]> {
    return memoryStore.getFeedbackForStudent(studentId);
  },

  async getFeedbackForEnrollment(enrollmentId: string): Promise<InternshipFeedback | undefined> {
    return memoryStore.getFeedbackForEnrollment(enrollmentId);
  },

  async submitInternshipFeedback(enrollmentId: string, companyUser: User, feedbackData: any) {
    return memoryStore.submitInternshipFeedback(enrollmentId, companyUser, feedbackData);
  },

  async updateInternshipFeedback(feedbackId: string, companyUser: User, feedbackData: any) {
    return memoryStore.updateInternshipFeedback(feedbackId, companyUser, feedbackData);
  },

  async getInternCardWithAccessCheck(studentId: string, actor: User) {
    return memoryStore.getInternCardWithAccessCheck(studentId, actor);
  },

  // Matching
  async getStudentMatchedInternships(studentId: string) {
    return memoryStore.getStudentMatchedInternships(studentId);
  },

  async getInternshipMatchForStudent(studentId: string, internshipId: string) {
    return memoryStore.getInternshipMatchForStudent(studentId, internshipId);
  },

  // Insights & Tracking (Part 8)
  async getSkillDemandInsights(includeExternalSample = false): Promise<SkillDemandInsightItem[]> {
    return memoryStore.getSkillDemandInsights(includeExternalSample);
  },

  async getStudentSkillGaps(studentId: string) {
    return memoryStore.getStudentSkillGaps(studentId);
  },

  async getCollegeInternshipTracking(collegeId: string, branch?: string, year?: number) {
    return memoryStore.getCollegeInternshipTracking(collegeId, branch, year);
  },

  async getGuardianInternshipTracking(guardianId: string) {
    return memoryStore.getGuardianInternshipTracking(guardianId);
  },

  // Preferences
  getNotificationPreferences(userId: string): NotificationPreference {
    return memoryStore.getNotificationPreferences(userId);
  },

  updateNotificationPreferences(userId: string, prefs: Partial<NotificationPreference>): NotificationPreference {
    return memoryStore.updateNotificationPreferences(userId, prefs);
  },
};
