'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { canAccessOrganizations } from '@/lib/rbac';

/**
 * Redirects to /dashboard if the current user is not a PLATFORM_OWNER.
 * Use on organization-level pages (list, new, [id]).
 */
export function RequirePlatformOwner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (!canAccessOrganizations(user)) {
      router.replace('/dashboard');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-600 border-t-transparent" />
      </div>
    );
  }

  if (!canAccessOrganizations(user)) {
    return null;
  }

  return <>{children}</>;
}
