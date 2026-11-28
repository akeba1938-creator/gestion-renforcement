import { UserRole } from '../models/user.model';

/**
 * Single source of truth for frontend route & navigation visibility by role.
 *
 * IMPORTANT: Frontend role filtering is strictly for UI ergonomics so users do
 * not see menu links leading to /forbidden. Authorization is always enforced
 * server-side on every /api/v1 endpoint.
 */
export const ADMIN_ROLES: readonly UserRole[] = [
  'ADMIN_SAAS',
  'PROMOTER',
  'DIRECTOR',
  'SECRETARY',
  'CASHIER',
  'CENSOR',
];

/**
 * Roles allowed inside the authenticated app shell (Admin roles + Teacher for /absences, /grades, /import).
 */
export const SHELL_ROLES: readonly UserRole[] = [...ADMIN_ROLES, 'TEACHER'];

/**
 * Roles allowed inside the Parent / Student portal shell.
 */
export const PORTAL_ROLES: readonly UserRole[] = ['PARENT', 'STUDENT'];

export const ROUTE_ROLES = {
  dashboard: ADMIN_ROLES,
  students: ['PROMOTER', 'DIRECTOR', 'SECRETARY', 'CASHIER', 'CENSOR'] as readonly UserRole[],
  grades: ['PROMOTER', 'DIRECTOR', 'CENSOR', 'TEACHER'] as readonly UserRole[],
  attendance: ['PROMOTER', 'DIRECTOR', 'SECRETARY', 'CENSOR', 'TEACHER'] as readonly UserRole[],
  finance: ['ADMIN_SAAS', 'PROMOTER', 'DIRECTOR', 'SECRETARY', 'CASHIER'] as readonly UserRole[],
  documents: ['PROMOTER', 'DIRECTOR', 'SECRETARY', 'CENSOR'] as readonly UserRole[],
  import: ['PROMOTER', 'DIRECTOR', 'SECRETARY', 'CENSOR', 'TEACHER'] as readonly UserRole[],
  settings: ['ADMIN_SAAS', 'PROMOTER', 'DIRECTOR'] as readonly UserRole[],
  portal: PORTAL_ROLES,
} as const;
