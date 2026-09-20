import { memoryStore } from './store';
import { UserRole, User } from '../types';

export interface RoutePermission {
  path: string;
  allowedRoles: UserRole[];
  description: string;
}

export const ROUTE_PERMISSIONS: RoutePermission[] = [
  {
    path: '/student',
    allowedRoles: ['student'],
    description: 'Student portal: profile, assessments, Intern Card, and applications',
  },
  {
    path: '/guardian',
    allowedRoles: ['guardian'],
    description: 'Guardian portal: student academic verification queue and batch progress',
  },
  {
    path: '/college',
    allowedRoles: ['college_admin'],
    description: 'College admin portal: guardian roster, student-guardian mapping, verification overview',
  },
  {
    path: '/company',
    allowedRoles: ['company'],
    description: 'Company portal: internship postings, applicant Intern Cards, pipeline, feedback',
  },
  {
    path: '/admin',
    allowedRoles: ['super_admin'],
    description: 'Super admin portal: college & company approvals, platform metrics, audit logs',
  },
];

export function canAccessRoute(user: User | null | undefined, path: string): { allowed: boolean; reason?: string } {
  if (!user) {
    return { allowed: false, reason: 'Authentication required. Please sign in.' };
  }

  const matched = ROUTE_PERMISSIONS.find((rp) => path.startsWith(rp.path));
  if (!matched) {
    return { allowed: true };
  }

  if (matched.allowedRoles.includes(user.role)) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: `Role '${user.role}' is not authorized to access ${matched.path}. Requires: ${matched.allowedRoles.join(', ')}.`,
  };
}

// Module ownership helper patterns as required by SKILL.md Section 4
export function canViewInternCard(requester: User, studentId: string, hasStudentAppliedToCompany: boolean = false): boolean {
  if (requester.role === 'super_admin') return true;
  if (requester.role === 'student' && requester.id === studentId) return true;
  if (requester.role === 'guardian') return true; // within college
  if (requester.role === 'college_admin') return true; // within college
  if (requester.role === 'company') {
    // "A company must never be able to read the Intern Card of a student who didn't apply to them."
    return hasStudentAppliedToCompany;
  }
  return false;
}

export function canDecideVerification(requester: User, isStudentAssignedToGuardian: boolean): boolean {
  if (requester.role === 'guardian') {
    return isStudentAssignedToGuardian;
  }
  return false;
}

export function canPostInternship(requester: User, isCompanyVerified: boolean): boolean {
  return requester.role === 'company' && isCompanyVerified;
}
