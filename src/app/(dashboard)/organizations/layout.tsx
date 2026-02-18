import { RequirePlatformOwner } from '@/components/RequireRole';

export default function OrganizationsLayout({
  children,
}: { children: React.ReactNode }) {
  return <RequirePlatformOwner>{children}</RequirePlatformOwner>;
}
