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
  CreateCourseDto,
  ContentModule,
  CreateModuleDto,
  Chapter,
  CreateChapterDto,
  UploadedFile,
  CompleteUploadResponseData,
  VideoProcessingStatus,
  ModuleKeyInfo,
  OrgModuleInfo,
  PermissionInfo,
  UserPermissions,
} from '@/types';

const X_ORG_ID = 'x-org-id';

// ----- Auth -----
export const authApi = {
  requestOtp: (body: { countryCode: string; phoneNumber: string }, orgId?: string) =>
    api.post<ApiResponse<{ isNewUser: boolean }>>('/v1/auth/request-otp', body, {
      headers: orgId ? { [X_ORG_ID]: orgId } : {},
    }),

  resendOtp: (body: { countryCode: string; phoneNumber: string }, orgId?: string) =>
    api.post<ApiResponse<{ isNewUser: boolean; message: string }>>('/v1/auth/resend-otp', body, {
      headers: orgId ? { [X_ORG_ID]: orgId } : {},
    }),

  verifyOtp: (
    body: { countryCode: string; phoneNumber: string; otp: string; name?: string },
    orgId?: string
  ) =>
    api.post<ApiResponse<AuthResponse['token'] & { user: User }>>('/v1/auth/verify-otp', body, {
      headers: orgId ? { [X_ORG_ID]: orgId } : {},
    }),

  getProfile: () => api.get<ApiResponse<{ user: User }>>('/v1/auth/profile'),
};

// ----- Platform (PLATFORM_OWNER only) -----
export const platformApi = {
  listOrgs: () => api.get<ApiResponse<Organization[]>>('/v1/platform/orgs'),
  getOrg: (orgId: string) => api.get<ApiResponse<Organization>>(`/v1/platform/orgs/${orgId}`),
  getOrgUsers: (orgId: string) =>
    api.get<ApiResponse<(User & { _id: string; createdAt?: string })[]>>(`/v1/platform/orgs/${orgId}/users`),
  setOrgUserRole: (orgId: string, userId: string, role: string) =>
    api.patch<ApiResponse<User>>(`/v1/platform/orgs/${orgId}/users/${userId}/role`, { role }),
  createOrg: (dto: CreateOrganizationDto) =>
    api.post<ApiResponse<Organization>>('/v1/platform/orgs', dto),
  createOrgWithSuperAdmin: (body: {
    organization: CreateOrganizationDto;
    superAdmin: AssignSuperAdminDto;
  }) => api.post<ApiResponse<{ organization: Organization; user: User }>>('/v1/platform/orgs/with-super-admin', body),
  updateOrg: (orgId: string, dto: Partial<CreateOrganizationDto>) =>
    api.patch<ApiResponse<Organization>>(`/v1/platform/orgs/${orgId}`, dto),
  deleteOrg: (orgId: string) =>
    api.delete<ApiResponse<{ deleted: string }>>(`/v1/platform/orgs/${orgId}`),
  assignSuperAdmin: (orgId: string, dto: AssignSuperAdminDto) =>
    api.post<ApiResponse<User>>(`/v1/platform/orgs/${orgId}/super-admin`, dto),

  // Feature modules: control which features (and thus permissions) an org and its SUPER_ADMIN have
  getModuleKeys: () =>
    api.get<ApiResponse<ModuleKeyInfo[]>>('/v1/platform/orgs/module-keys'),
  getOrgModules: (orgId: string) =>
    api.get<ApiResponse<OrgModuleInfo[]>>(`/v1/platform/orgs/${orgId}/modules`),
  enableOrgModule: (orgId: string, moduleKey: string) =>
    api.post<ApiResponse<{ enabled: string }>>(`/v1/platform/orgs/${orgId}/modules/${moduleKey}/enable`),
  disableOrgModule: (orgId: string, moduleKey: string) =>
    api.post<ApiResponse<{ disabled: string }>>(`/v1/platform/orgs/${orgId}/modules/${moduleKey}/disable`),
};

// ----- Org admin (tenant-scoped; requires x-org-id) -----
export const orgApi = {
  listUsers: () =>
    api.get<ApiResponse<(User & { _id: string; createdAt?: string })[]>>('/v1/org/users'),

  createUser: (body: {
    email?: string;
    name?: string;
    countryCode: string;
    phoneNumber: string;
  }) => api.post<ApiResponse<User>>('/v1/org/users', body),

  setUserRole: (userId: string, role: string) =>
    api.patch<ApiResponse<User>>(`/v1/org/users/${userId}/role`, { role }),

  grantPermissions: (userId: string, permissions: string[]) =>
    api.post<ApiResponse<User>>('/v1/org/permissions/grant', { userId, permissions }),

  enableModule: (moduleKey: string) =>
    api.post<ApiResponse<{ enabled: string }>>('/v1/org/modules/enable', { moduleKey }),

  listModules: () =>
    api.get<ApiResponse<{ modules: string[] }>>('/v1/org/modules'),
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
    api.get<ApiResponse<Course[]>>('/v1/courses', { params }),
  listAdmin: () => api.get<ApiResponse<Course[]>>('/v1/admin/courses'),
  myCourses: () => api.get<ApiResponse<Course[]>>('/v1/courses/my-courses'),
  get: (id: string) => api.get<ApiResponse<Course>>(`/v1/courses/${id}`),
  getAdmin: (id: string) => api.get<ApiResponse<Course>>(`/v1/admin/courses/${id}`),
  create: (dto: CreateCourseDto) => api.post<ApiResponse<Course>>('/v1/admin/course', dto),
  update: (id: string, dto: Partial<CreateCourseDto>) =>
    api.patch<ApiResponse<Course>>(`/v1/admin/course/${id}`, dto),
  delete: (id: string) => api.delete<ApiResponse<Course>>(`/v1/admin/course/${id}`),
};

// ----- Modules (content modules, tenant-scoped admin) -----
export const modulesApi = {
  list: () => api.get<ApiResponse<ContentModule[]>>('/v1/modules'),
  listAdmin: () => api.get<ApiResponse<ContentModule[]>>('/v1/admin/modules'),
  get: (id: string) => api.get<ApiResponse<ContentModule>>(`/v1/modules/${id}`),
  getAdmin: (id: string) => api.get<ApiResponse<ContentModule>>(`/v1/admin/modules/${id}`),
  byCourse: (courseId: string) =>
    api.get<ApiResponse<ContentModule[]>>(`/v1/modules/course/${courseId}`),
  create: (dto: CreateModuleDto) => api.post<ApiResponse<ContentModule>>('/v1/admin/module', dto),
  update: (id: string, dto: Partial<CreateModuleDto>) =>
    api.patch<ApiResponse<ContentModule>>(`/v1/admin/module/${id}`, dto),
  delete: (id: string) => api.delete<ApiResponse<ContentModule>>(`/v1/admin/module/${id}`),
};

// ----- Chapters (content leaf within a module, tenant-scoped admin) -----
export const chaptersApi = {
  list: () => api.get<ApiResponse<Chapter[]>>('/v1/chapters'),
  listAdmin: () => api.get<ApiResponse<Chapter[]>>('/v1/admin/chapters'),
  get: (id: string) => api.get<ApiResponse<Chapter>>(`/v1/chapters/${id}`),
  getAdmin: (id: string) => api.get<ApiResponse<Chapter>>(`/v1/admin/chapters/${id}`),
  byModule: (moduleId: string) =>
    api.get<ApiResponse<Chapter[]>>(`/v1/chapters/module/${moduleId}`),
  byModuleAdmin: (moduleId: string) =>
    api.get<ApiResponse<Chapter[]>>(`/v1/admin/modules/${moduleId}/chapters`),
  create: (dto: CreateChapterDto) => api.post<ApiResponse<Chapter>>('/v1/admin/chapter', dto),
  update: (id: string, dto: Partial<CreateChapterDto>) =>
    api.patch<ApiResponse<Chapter>>(`/v1/admin/chapter/${id}`, dto),
  delete: (id: string) => api.delete<ApiResponse<Chapter>>(`/v1/admin/chapter/${id}`),
};

// ----- Permissions (admin, tenant-scoped) -----
export const permissionsApi = {
  listAvailable: () =>
    api.get<ApiResponse<PermissionInfo[]>>('/v1/admin/permissions/available'),
  listOrgPermissions: () =>
    api.get<ApiResponse<{ permissions: string[] }>>('/v1/admin/permissions/org'),
  getUserPermissions: (userId: string) =>
    api.get<ApiResponse<UserPermissions>>(`/v1/admin/permissions/user/${userId}`),
  grant: (userId: string, permissions: string[]) =>
    api.post<ApiResponse<UserPermissions>>('/v1/admin/permissions/grant', { userId, permissions }),
  revoke: (userId: string, permissions: string[]) =>
    api.post<ApiResponse<UserPermissions>>('/v1/admin/permissions/revoke', { userId, permissions }),
  set: (userId: string, permissions: string[]) =>
    api.post<ApiResponse<UserPermissions>>('/v1/admin/permissions/set', { userId, permissions }),
};

// ----- Files (upload) -----
export const filesApi = {
  initiate: (body: {
    fileName: string;
    mimeType: string;
    folder?: string;
    callbackUrl?: string;
    /** Attach finished HLS URL to this module (module edit page). */
    moduleId?: string;
    /** Attach finished HLS URL to this chapter. */
    chapterId?: string;
  }) =>
    api.post<ApiResponse<{ uploadId: string; fileKey: string; signedUrl: string; expiresIn: number }>>(
      '/v1/files/upload/initiate',
      body,
    ),
  complete: (body: { uploadId: string; fileKey: string; fileSize?: string }) =>
    api.post<ApiResponse<CompleteUploadResponseData>>('/v1/files/upload/complete', body),
  /** Multipart: fields folder, moduleId, chapterId (optional), then file — saves to disk for local HLS transcoding. */
  uploadDirect: (formData: FormData) =>
    api.post<ApiResponse<CompleteUploadResponseData>>('/v1/files/upload/direct', formData),
  get: (id: string) => api.get<ApiResponse<UploadedFile>>(`/v1/files/${id}`),
};

// ----- Video processing (HLS) -----
export const videosApi = {
  getProcessing: (videoProcessingId: string) =>
    api.get<ApiResponse<VideoProcessingStatus>>(`/v1/videos/processing/${videoProcessingId}`),
};
