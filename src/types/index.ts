// Aligned with growskill-be API responses and entities

export const ROLES = {
  PLATFORM_OWNER: 'PLATFORM_OWNER',
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  USER: 'USER',
} as const;
export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export interface User {
  id: string;
  countryCode?: string;
  phoneNumber?: string;
  name?: string;
  email?: string;
  isVerified?: boolean;
  role?: UserRole;
  permissions?: string[];
  organizationId?: string | null;
}

export interface AuthToken {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

export interface AuthResponse {
  token: AuthToken;
  user: User;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface Organization {
  _id: string;
  name: string;
  gstNumber?: string;
  address?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  contactPersonName: string;
  contactPersonNumber: string;
  billingDetails?: {
    companyName?: string;
    billingEmail?: string;
    billingAddress?: Record<string, unknown>;
    notes?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateOrganizationDto {
  name: string;
  gstNumber?: string;
  address?: Organization['address'];
  contactPersonName: string;
  contactPersonNumber: string;
  billingDetails?: Organization['billingDetails'];
}

export interface AssignSuperAdminDto {
  email: string;
  name: string;
  countryCode: string;
  phoneNumber: string;
}

export interface Cohort {
  _id: string;
  name: string;
  organizationId?: string;
  description?: string;
  displayOrder?: number;
  countryCode?: string;
  isVisibleOnHomePage?: boolean;
  isActive?: boolean;
  startDate?: string;
  endDate?: string;
  icon?: { mobile?: unknown; web?: unknown };
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateCohortDto {
  name: string;
  description?: string;
  displayOrder?: number;
  countryCode?: string;
  isVisibleOnHomePage?: boolean;
  startDate?: string;
  endDate?: string;
  icon?: { mobile?: unknown; web?: unknown };
}

export interface Course {
  _id: string;
  title: string;
  description?: string;
  organizationId?: string;
  instructorId?: string;
  cohortId?: string;
  isPublished?: boolean;
  fee?: { amount: number; discount: number; total: number };
  enrollmentCount?: number;
  thumbnail?: string;
  category?: string;
  rating?: number;
  totalRatings?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateCourseDto {
  title: string;
  description?: string;
  fee?: { amount: number; discount?: number };
  cohortId?: string;
  isPublished?: boolean;
  thumbnail?: string;
  category?: string;
}

export interface ContentModule {
  _id: string;
  title: string;
  description?: string;
  organizationId?: string;
  courseId?: string;
  order?: number;
  duration?: number;
  isActive?: boolean;
  content?: string;
  videoUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateModuleDto {
  title: string;
  description?: string;
  courseId?: string;
  order?: number;
  duration?: number;
  isActive?: boolean;
  content?: string;
  videoUrl?: string;
}

export interface Chapter {
  _id: string;
  organizationId?: string;
  moduleId: string;
  title: string;
  description?: string;
  order?: number;
  isActive?: boolean;
  content?: string;
  videoUrl?: string;
  pdfUrl?: string;
  thumbnail?: string;
  duration?: number;
  contentType?: 'video' | 'pdf' | 'text' | 'mixed';
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateChapterDto {
  moduleId: string;
  title: string;
  description?: string;
  order?: number;
  isActive?: boolean;
  content?: string;
  videoUrl?: string;
  pdfUrl?: string;
  thumbnail?: string;
  duration?: number;
  contentType?: 'video' | 'pdf' | 'text' | 'mixed';
}

export interface PermissionInfo {
  key: string;
  group: string;
  label: string;
}

export interface UserPermissions {
  userId: string;
  role: string;
  assignedPermissions: string[];
  effectivePermissions: string[];
}

export interface UploadedFile {
  _id?: string;
  name: string;
  key: string;
  baseUrl: string;
  imgUrl: string;
  mimeType?: string;
  size?: number;
}

/** POST /v1/files/upload/complete — extended for video → HLS */
export interface CompleteUploadResponseData {
  fileId: string;
  file: UploadedFile & { _id?: string; createdAt?: string; updatedAt?: string };
  videoProcessingId?: string;
  hlsMasterUrl?: string;
  videoProcessingStatus?: 'pending' | 'failed_to_enqueue';
}

export interface VideoProcessingStatus {
  videoProcessingId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  masterPlaylistUrl: string | null;
  chapterId: string | null;
  moduleId: string | null;
  errorMessage: string | null;
  durationSeconds?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

/** @deprecated Use ContentModule instead */
export interface Module {
  _id: string;
  name?: string;
  courseId?: string;
  [key: string]: unknown;
}

export const PERMISSIONS = {
  ORG_READ: 'org:read',
  ORG_UPDATE: 'org:update',
  USER_CREATE: 'user:create',
  USER_READ: 'user:read',
  USER_UPDATE: 'user:update',
  USER_DELETE: 'user:delete',
  USER_ASSIGN_ROLE_ADMIN: 'user:assign_role_admin',
  PERMISSION_GRANT: 'permission:grant',
  MODULE_CREATE: 'module:create',
  MODULE_READ: 'module:read',
  MODULE_UPDATE: 'module:update',
  MODULE_DELETE: 'module:delete',
  CHAPTER_CREATE: 'chapter:create',
  CHAPTER_READ: 'chapter:read',
  CHAPTER_UPDATE: 'chapter:update',
  CHAPTER_DELETE: 'chapter:delete',
  COURSE_CREATE: 'course:create',
  COURSE_READ: 'course:read',
  COURSE_UPDATE: 'course:update',
  COURSE_DELETE: 'course:delete',
  COHORT_CREATE: 'cohort:create',
  COHORT_READ: 'cohort:read',
  COHORT_UPDATE: 'cohort:update',
  COHORT_DELETE: 'cohort:delete',
} as const;

export const MODULE_KEYS = {
  COURSES: 'courses',
  COHORTS: 'cohorts',
  MODULES: 'modules',
  CHAPTERS: 'chapters',
  ASSESSMENTS: 'assessments',
} as const;

/** From GET /platform/orgs/module-keys */
export interface ModuleKeyInfo {
  key: string;
  label: string;
  permissions: string[];
}

/** From GET /platform/orgs/:orgId/modules */
export interface OrgModuleInfo {
  moduleKey: string;
  enabled: boolean;
  enabledAt?: string;
  enabledByUserId?: string;
}
