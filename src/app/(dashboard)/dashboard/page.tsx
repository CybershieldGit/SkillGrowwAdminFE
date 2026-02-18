'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useOrg } from '@/contexts/OrgContext';
import {
  canAccessOrganizations,
  canOnboardOrganisation,
  canAccessUsers,
  canAccessCohorts,
  canAccessCourses,
  canAccessModules,
  isPlatformOwner,
} from '@/lib/rbac';
import { Building2, Users, GraduationCap, BookOpen, Layers, Rocket } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const { user } = useAuth();
  const { organizations, currentOrgId } = useOrg();
  const isPlatform = isPlatformOwner(user);

  const cards: {
    href: string;
    icon: typeof Building2;
    title: string;
    description: string;
    visible: boolean;
    highlight?: boolean;
  }[] = [
    {
      href: '/organizations',
      icon: Building2,
      title: 'Organisations',
      description: `${organizations.length} tenant(s)`,
      visible: canAccessOrganizations(user),
    },
    {
      href: '/organizations/new',
      icon: Rocket,
      title: 'Onboard organisation',
      description: 'Create tenant & assign super admin',
      visible: canOnboardOrganisation(user),
      highlight: true,
    },
    {
      href: '/users',
      icon: Users,
      title: 'Users',
      description: 'Create & manage users',
      visible: canAccessUsers(user),
    },
    {
      href: '/cohorts',
      icon: GraduationCap,
      title: 'Cohorts',
      description: 'Manage cohorts',
      visible: canAccessCohorts(user),
    },
    {
      href: '/courses',
      icon: BookOpen,
      title: 'Courses',
      description: 'View courses',
      visible: canAccessCourses(user),
    },
    {
      href: '/modules',
      icon: Layers,
      title: 'Modules',
      description: 'Content modules',
      visible: canAccessModules(user),
    },
  ].filter((c) => c.visible);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-slate-800">
          Welcome, {user?.name || user?.phoneNumber || 'Admin'}
        </h2>
        <p className="text-slate-500 mt-1">Role: {user?.role}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className={`p-4 rounded-xl border transition-all ${
                card.highlight
                  ? 'bg-emerald-50 border-emerald-200 hover:border-emerald-400 hover:shadow-md'
                  : 'bg-white border-slate-200 hover:border-emerald-300 hover:shadow-md'
              }`}
            >
              <Icon
                className={`w-8 h-8 mb-2 ${card.highlight ? 'text-emerald-600' : 'text-emerald-600'}`}
              />
              <h3 className="font-medium text-slate-800">{card.title}</h3>
              <p className="text-sm text-slate-500 mt-1">{card.description}</p>
            </Link>
          );
        })}
      </div>

      {isPlatform && !currentOrgId && (
        <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          You are viewing as platform owner. Select an organisation from the sidebar to act in a
          tenant context, or onboard a new one.
        </div>
      )}
      {!isPlatform && currentOrgId && (
        <div className="p-4 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-sm">
          Scoped to your organisation. All actions apply to this tenant.
        </div>
      )}
    </div>
  );
}
