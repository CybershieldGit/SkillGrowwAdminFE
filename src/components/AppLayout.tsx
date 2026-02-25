'use client';

import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useOrg } from '@/contexts/OrgContext';
import {
  LayoutDashboard,
  Building2,
  Users,
  ShieldCheck,
  GraduationCap,
  BookOpen,
  Layers,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  List,
  Rocket,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import {
  canAccessOrganizations,
  canOnboardOrganisation,
  canAccessUsers,
  canAccessPermissions,
  canAccessCohorts,
  canAccessCourses,
  canAccessModules,
  canSwitchOrganization,
} from '@/lib/rbac';

type NavLink = {
  type: 'link';
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
  visible: (user: { role?: string; organizationId?: string | null } | null) => boolean;
};

type NavGroup = {
  type: 'group';
  name: string;
  icon: typeof Building2;
  visible: (user: { role?: string; organizationId?: string | null } | null) => boolean;
  children: { name: string; href: string; icon: typeof List }[];
};

const navItems: (NavLink | NavGroup)[] = [
  { type: 'link', name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, visible: () => true },
  {
    type: 'group',
    name: 'Organisation',
    icon: Building2,
    visible: canAccessOrganizations,
    children: [
      { name: 'All organisations', href: '/organizations', icon: List },
      { name: 'Onboard new', href: '/organizations/new', icon: Rocket },
    ],
  },
  { type: 'link', name: 'Users', href: '/users', icon: Users, visible: canAccessUsers },
  { type: 'link', name: 'Permissions', href: '/permissions', icon: ShieldCheck, visible: canAccessPermissions },
  { type: 'link', name: 'Cohorts', href: '/cohorts', icon: GraduationCap, visible: canAccessCohorts },
  { type: 'link', name: 'Courses', href: '/courses', icon: BookOpen, visible: canAccessCourses },
  { type: 'link', name: 'Modules', href: '/modules', icon: Layers, visible: canAccessModules },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const { organizations, currentOrgId, setCurrentOrgId, loading: orgLoading } = useOrg();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [orgDropdownOpen, setOrgDropdownOpen] = useState(false);

  const visibleNav = navItems.filter((item) => item.visible(user));
  const showOrgSwitcher = canSwitchOrganization(user);
  const isOrgPath = pathname === '/organizations' || pathname.startsWith('/organizations/');
  const [orgGroupOpen, setOrgGroupOpen] = useState(isOrgPath);
  useEffect(() => {
    if (isOrgPath) setOrgGroupOpen(true);
  }, [isOrgPath]);

  useEffect(() => {
    if (loading) return;
    if (!user) router.push('/login');
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-emerald-600 border-t-transparent" />
      </div>
    );
  }

  if (!user) return null;

  const displayName = user.name || user.email || (user.phoneNumber ? `${user.countryCode || ''} ${user.phoneNumber}` : 'User');

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile overlay */}
      <div className={`fixed inset-0 z-40 lg:hidden ${sidebarOpen ? '' : 'pointer-events-none'}`}>
        <div
          className={`fixed inset-0 bg-slate-900/50 transition-opacity ${sidebarOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
        <div
          className={`fixed inset-y-0 left-0 w-64 bg-white shadow-xl transition-transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="flex h-14 items-center justify-between px-4 border-b border-slate-200">
            <span className="font-semibold text-slate-800">GrowSkill Admin</span>
            <button type="button" onClick={() => setSidebarOpen(false)} className="p-2 text-slate-500 hover:text-slate-700">
              <X className="w-5 h-5" />
            </button>
          </div>
          <nav className="p-3 space-y-1">
            {visibleNav.map((item) => {
              if (item.type === 'group') {
                const open = item.name === 'Organisation' ? orgGroupOpen : false;
                const setOpen = item.name === 'Organisation' ? setOrgGroupOpen : () => {};
                return (
                  <div key={item.name}>
                    <button
                      type="button"
                      onClick={() => setOpen((o) => !o)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <span className="flex items-center gap-3">
                        <item.icon className="w-5 h-5 shrink-0" />
                        {item.name}
                      </span>
                      <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-90' : ''}`} />
                    </button>
                    {open && (
                      <div className="ml-6 mt-1 space-y-1">
                        {item.children.map((child) => {
                          const active =
                            child.href === '/organizations'
                              ? pathname === '/organizations' || (pathname.startsWith('/organizations/') && !pathname.startsWith('/organizations/new'))
                              : pathname.startsWith('/organizations/new');
                          return (
                            <Link
                              key={child.href}
                              href={child.href}
                              onClick={() => setSidebarOpen(false)}
                              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
                                active ? 'bg-emerald-50 text-emerald-700 font-medium' : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              <child.icon className="w-4 h-4 shrink-0" />
                              {child.name}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium ${
                    active ? 'bg-emerald-50 text-emerald-700' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
          <div className="absolute bottom-0 left-0 right-0 border-t border-slate-200 p-3 bg-white">
            <p className="text-xs text-slate-500 truncate px-2">{displayName}</p>
            <p className="text-xs text-slate-400 truncate px-2">{user.role}</p>
            <button
              type="button"
              onClick={() => { logout(); }}
              className="mt-2 w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex h-14 items-center px-4 border-b border-slate-200">
          <span className="font-semibold text-slate-800">GrowSkill Admin</span>
        </div>
        {showOrgSwitcher && (
          <div className="px-3 py-2 border-b border-slate-100">
            <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">Organization</label>
            <div className="relative mt-1">
              <button
                type="button"
                onClick={() => setOrgDropdownOpen((o) => !o)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left"
              >
                <span className="truncate">
                  {currentOrgId
                    ? organizations.find((o) => o._id === currentOrgId)?.name ?? currentOrgId
                    : 'All / Select'}
                </span>
                <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${orgDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {orgDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-10" aria-hidden onClick={() => setOrgDropdownOpen(false)} />
                  <div className="absolute z-20 top-full left-0 right-0 mt-1 py-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-auto">
                    <button
                      type="button"
                      onClick={() => { setCurrentOrgId(null); setOrgDropdownOpen(false); }}
                      className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
                    >
                      — None (platform only)
                    </button>
                    {organizations.map((org) => (
                      <button
                        key={org._id}
                        type="button"
                        onClick={() => { setCurrentOrgId(org._id); setOrgDropdownOpen(false); }}
                        className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 truncate"
                      >
                        {org.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
        {!showOrgSwitcher && currentOrgId && !orgLoading && (
          <div className="px-3 py-2 border-b border-slate-100">
            <p className="text-xs text-slate-500 truncate">
              {organizations.find((o) => o._id === currentOrgId)?.name ?? currentOrgId}
            </p>
          </div>
        )}
        <nav className="flex-1 p-3 space-y-1 overflow-auto">
          {visibleNav.map((item) => {
            if (item.type === 'group') {
              const open = item.name === 'Organisation' ? orgGroupOpen : false;
              const setOpen = item.name === 'Organisation' ? setOrgGroupOpen : () => {};
              return (
                <div key={item.name}>
                  <button
                    type="button"
                    onClick={() => setOpen((o) => !o)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <span className="flex items-center gap-3">
                      <item.icon className="w-5 h-5 shrink-0" />
                      {item.name}
                    </span>
                    <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-90' : ''}`} />
                  </button>
                  {open && (
                    <div className="ml-6 mt-1 space-y-1">
                      {item.children.map((child) => {
                        const active =
                          child.href === '/organizations'
                            ? pathname === '/organizations' || (pathname.startsWith('/organizations/') && !pathname.startsWith('/organizations/new'))
                            : pathname.startsWith('/organizations/new');
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
                              active ? 'bg-emerald-50 text-emerald-700 font-medium' : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            <child.icon className="w-4 h-4 shrink-0" />
                            {child.name}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium ${
                  active ? 'bg-emerald-50 text-emerald-700' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {item.name}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-200 p-3">
          <p className="text-sm font-medium text-slate-800 truncate">{displayName}</p>
          <p className="text-xs text-slate-500">{user.role}</p>
          <button
            type="button"
            onClick={() => logout()}
            className="mt-2 w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-4 border-b border-slate-200 bg-white px-4 lg:px-8">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 text-slate-500 hover:text-slate-700"
          >
            <Menu className="w-6 h-6" />
          </button>
          <h1 className="text-lg font-semibold text-slate-800 truncate">
            {pathname === '/dashboard' ? 'Dashboard' : pathname.split('/').filter(Boolean)[0]?.replace(/-/g, ' ') ?? 'Admin'}
          </h1>
        </header>
        <main className="p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
