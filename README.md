# GrowSkill Admin

Next.js admin portal for the GrowSkill LMS backend (`growskill-be`).

## Features

- **Auth**: Phone OTP login (request OTP → verify OTP). Optional organization ID for tenant-scoped sign-in.
- **Dashboard**: Overview and quick links to Organizations, Users, Cohorts, Courses, Modules.
- **Organizations** (Platform owner only): List, create, edit organizations; create org with initial SUPER_ADMIN; assign SUPER_ADMIN to existing org.
- **Users**: Create users in the current organization (requires tenant context and `user:create`).
- **Cohorts**: List, create, edit, soft-delete cohorts (tenant-scoped; requires cohort permissions).
- **Courses**: List published courses with optional filters (name, cohortId); view course details.
- **Modules**: List content modules from the backend.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local`:

   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3000
   ```

   Point this to your GrowSkill backend (default backend port is 3000).

3. Run the backend (from `growskill-be`) so the API is available.

4. Run the admin app:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3001](http://localhost:3001) (Next.js default port; change if needed).

## Roles

- **PLATFORM_OWNER**: Can manage organizations and switch tenant context. Use the Organizations menu and the org switcher in the sidebar.
- **SUPER_ADMIN / ADMIN / USER**: Scoped to a single organization. Ensure you sign in with that org’s ID (optional field on login) or your user is already linked to an org. The sidebar shows the current org when applicable.

## API Assumptions

- Backend wraps responses as `{ success: true, data: ... }`.
- Auth: `POST /auth/request-otp`, `POST /auth/verify-otp` with optional header `x-org-id`.
- Platform: `GET/POST/PATCH /platform/orgs`, `POST /platform/orgs/with-super-admin`, `POST /platform/orgs/:orgId/super-admin`.
- Org admin: `POST /org/users`, `PATCH /org/users/:userId/role`, `POST /org/permissions/grant`, `POST /org/modules/enable`, `GET /org/modules`.
- Cohorts: `GET/POST/PATCH/DELETE /v1/admin/cohorts` (and `GET /v1/cohorts`).
- Courses: `GET /courses` with query params `name`, `cohortId`.
- All authenticated requests send `Authorization: Bearer <access_token>` and, when set, `x-org-id` from the current org.

## Tech

- Next.js 16 (App Router), TypeScript, Tailwind CSS.
- Axios for API calls; Sonner for toasts; Lucide React for icons.
