import api from './api';
import type {
  ApiResponse,
  AuthResponse,
  User,
  Organization,
  CreateOrganizationDto,
  AssignSuperAdminDto,
  Cohort,
  CreateCohortDto,
  Course,
  Module,
  ModuleKeyInfo,
  OrgModuleInfo,
} from '@/types';

const X_ORG_ID = 'x-org-id';

// ----- Auth -----
export const authApi = {
  requestOtp: (body: { countryCode: string; phoneNumber: string }, orgId?: string) =>
    api.post<ApiResponse<{ isNewUser: boolean }>>('/auth/request-otp', body, {
      headers: orgId ? { [X_ORG_ID]: orgId } : {},
    }),

  resendOtp: (body: { countryCode: string; phoneNumber: string }, orgId?: string) =>
    api.post<ApiResponse<{ isNewUser: boolean; message: string }>>('/auth/resend-otp', body, {
      headers: orgId ? { [X_ORG_ID]: orgId } : {},
    }),

  verifyOtp: (
    body: { countryCode: string; phoneNumber: string; otp: string; name?: string },
    orgId?: string
  ) =>
    api.post<ApiResponse<AuthResponse['token'] & { user: User }>>('/auth/verify-otp', body, {
      headers: orgId ? { [X_ORG_ID]: orgId } : {},
    }),

  getProfile: () => api.get<ApiResponse<{ user: User }>>('/auth/profile'),
};

// ----- Platform (PLATFORM_OWNER only) -----
export const platformApi = {
  listOrgs: () => api.get<ApiResponse<Organization[]>>('/platform/orgs'),
  getOrg: (orgId: string) => api.get<ApiResponse<Organization>>(`/platform/orgs/${orgId}`),
  getOrgUsers: (orgId: string) =>
    api.get<ApiResponse<(User & { _id: string; createdAt?: string })[]>>(`/platform/orgs/${orgId}/users`),
  setOrgUserRole: (orgId: string, userId: string, role: string) =>
    api.patch<ApiResponse<User>>(`/platform/orgs/${orgId}/users/${userId}/role`, { role }),
  createOrg: (dto: CreateOrganizationDto) =>
    api.post<ApiResponse<Organization>>('/platform/orgs', dto),
  createOrgWithSuperAdmin: (body: {
    organization: CreateOrganizationDto;
    superAdmin: AssignSuperAdminDto;
  }) => api.post<ApiResponse<{ organization: Organization; user: User }>>('/platform/orgs/with-super-admin', body),
  updateOrg: (orgId: string, dto: Partial<CreateOrganizationDto>) =>
    api.patch<ApiResponse<Organization>>(`/platform/orgs/${orgId}`, dto),
  assignSuperAdmin: (orgId: string, dto: AssignSuperAdminDto) =>
    api.post<ApiResponse<User>>(`/platform/orgs/${orgId}/super-admin`, dto),

  // Feature modules: control which features (and thus permissions) an org and its SUPER_ADMIN have
  getModuleKeys: () =>
    api.get<ApiResponse<ModuleKeyInfo[]>>('/platform/orgs/module-keys'),
  getOrgModules: (orgId: string) =>
    api.get<ApiResponse<OrgModuleInfo[]>>(`/platform/orgs/${orgId}/modules`),
  enableOrgModule: (orgId: string, moduleKey: string) =>
    api.post<ApiResponse<{ enabled: string }>>(`/platform/orgs/${orgId}/modules/${moduleKey}/enable`),
  disableOrgModule: (orgId: string, moduleKey: string) =>
    api.post<ApiResponse<{ disabled: string }>>(`/platform/orgs/${orgId}/modules/${moduleKey}/disable`),
};

// ----- Org admin (tenant-scoped; requires x-org-id) -----
export const orgApi = {
  createUser: (body: {
    email?: string;
    name?: string;
    countryCode: string;
    phoneNumber: string;
  }) => api.post<ApiResponse<User>>('/org/users', body),

  setUserRole: (userId: string, role: string) =>
    api.patch<ApiResponse<User>>(`/org/users/${userId}/role`, { role }),

  grantPermissions: (userId: string, permissions: string[]) =>
    api.post<ApiResponse<User>>('/org/permissions/grant', { userId, permissions }),

  enableModule: (moduleKey: string) =>
    api.post<ApiResponse<{ enabled: string }>>('/org/modules/enable', { moduleKey }),

  listModules: () =>
    api.get<ApiResponse<{ modules: string[] }>>('/org/modules'),
};

// ----- Cohorts (tenant-scoped) -----
export const cohortsApi = {
  list: () => api.get<ApiResponse<Cohort[]>>('/v1/cohorts'),
  listAdmin: () => api.get<ApiResponse<Cohort[]>>('/v1/admin/cohorts'),
  get: (id: string) => api.get<ApiResponse<Cohort>>(`/v1/cohorts/${id}`),
  getAdmin: (id: string) => api.get<ApiResponse<Cohort>>(`/v1/admin/cohorts/${id}`),
  create: (dto: CreateCohortDto) => api.post<ApiResponse<Cohort>>('/v1/admin/cohort', dto),
  update: (id: string, dto: Partial<CreateCohortDto>) =>
    api.patch<ApiResponse<Cohort>>(`/v1/admin/cohort/${id}`, dto),
  delete: (id: string) => api.delete<ApiResponse<Cohort>>(`/v1/admin/cohort/${id}`),
};

// ----- Courses (tenant-scoped) -----
export const coursesApi = {
  list: (params?: { name?: string; cohortId?: string }) =>
    api.get<ApiResponse<Course[]>>('/courses', { params }),
  myCourses: () => api.get<ApiResponse<Course[]>>('/courses/my-courses'),
  get: (id: string) => api.get<ApiResponse<Course>>(`/courses/${id}`),
};

// ----- Modules (public in BE; used for content) -----
export const modulesApi = {
  list: () => api.get<ApiResponse<Module[]>>('/modules'),
  get: (id: string) => api.get<ApiResponse<Module>>(`/modules/${id}`),
  byCourse: (courseId: string) =>
    api.get<ApiResponse<Module[]>>(`/modules/course/${courseId}`),
};
