import { ROLES } from '@/types';

/** Minimal user shape for RBAC (role + organizationId). Accepts full User or nav-style minimal object. */
export type UserForRbac = { role?: string; organizationId?: string | null } | null;

/**
 * PLATFORM_OWNER can see and do everything (all orgs, all features).
 * Other roles are scoped to their organization; visibility is role-based.
 */
export function isPlatformOwner(user: UserForRbac): boolean {
  return user?.role === ROLES.PLATFORM_OWNER;
}

export function isSuperAdmin(user: UserForRbac): boolean {
  return user?.role === ROLES.SUPER_ADMIN;
}

export function isAdminOrAbove(user: UserForRbac): boolean {
  return (
    user?.role === ROLES.PLATFORM_OWNER ||
    user?.role === ROLES.SUPER_ADMIN ||
    user?.role === ROLES.ADMIN
  );
}

/** Platform-level: create/list/edit organizations and assign super admins. Only PLATFORM_OWNER. */
export function canAccessOrganizations(user: UserForRbac): boolean {
  return isPlatformOwner(user);
}

/** Organisation onboarding: create org + assign super admin. Only PLATFORM_OWNER. */
export function canOnboardOrganisation(user: UserForRbac): boolean {
  return isPlatformOwner(user);
}

/** Create/manage users in org. Requires org context; SUPER_ADMIN/ADMIN/PLATFORM_OWNER (when in org). */
export function canAccessUsers(user: UserForRbac): boolean {
  if (!user) return false;
  if (isPlatformOwner(user)) return true;
  return !!user.organizationId;
}

/** Cohorts: org-scoped. Any authenticated user with org can view; create/update/delete by permission on backend. */
export function canAccessCohorts(user: UserForRbac): boolean {
  if (!user) return false;
  if (isPlatformOwner(user)) return true;
  return !!user.organizationId;
}

/** Courses: org-scoped. */
export function canAccessCourses(user: UserForRbac): boolean {
  if (!user) return false;
  if (isPlatformOwner(user)) return true;
  return !!user.organizationId;
}

/** Modules: list is public on backend; admin view for all authenticated. */
export function canAccessModules(user: UserForRbac): boolean {
  if (!user) return false;
  if (isPlatformOwner(user)) return true;
  return !!user.organizationId;
}

/** Permissions management: grant/revoke/set user permissions. Same visibility as Users (org context or PO). */
export function canAccessPermissions(user: UserForRbac): boolean {
  return canAccessUsers(user);
}

/** Whether the user should see the org switcher (PLATFORM_OWNER with orgs or when they can onboard). */
export function canSwitchOrganization(user: UserForRbac): boolean {
  return isPlatformOwner(user);
}
