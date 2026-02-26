'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { platformApi } from '@/lib/api-services';
import type { Organization, CreateOrganizationDto, AssignSuperAdminDto, ModuleKeyInfo, OrgModuleInfo } from '@/types';
import type { User } from '@/types';
import { ArrowLeft, Shield, Loader2, Users, Trash2 } from 'lucide-react';

export default function OrganizationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuperAdmin, setShowSuperAdmin] = useState(false);
  const [superAdmin, setSuperAdmin] = useState<AssignSuperAdminDto>({
    email: '',
    name: '',
    countryCode: '+91',
    phoneNumber: '',
  });
  const [moduleKeys, setModuleKeys] = useState<ModuleKeyInfo[]>([]);
  const [orgModules, setOrgModules] = useState<OrgModuleInfo[]>([]);
  const [modulesLoading, setModulesLoading] = useState(false);
  const [moduleToggling, setModuleToggling] = useState<string | null>(null);
  const [orgUsers, setOrgUsers] = useState<(User & { _id?: string; id?: string; createdAt?: string })[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [roleUpdating, setRoleUpdating] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  function getUserId(u: User & { _id?: unknown; id?: string }): string {
    const raw = (u as { _id?: unknown })._id;
    return typeof raw === 'string' ? raw : (raw && typeof raw === 'object' && 'toString' in raw ? (raw as { toString: () => string }).toString() : '') || (u.id ?? '');
  }

  const fetchOrgUsers = useCallback(async (orgId: string) => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const res = await platformApi.getOrgUsers(orgId);
      const list = res.data?.data ?? [];
      setOrgUsers(Array.isArray(list) ? list : []);
    } catch {
      setOrgUsers([]);
      setUsersError('Failed to load users.');
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const fetchOrgModules = useCallback(async (orgId: string) => {
    setModulesLoading(true);
    try {
      const [keysRes, modulesRes] = await Promise.all([
        platformApi.getModuleKeys(),
        platformApi.getOrgModules(orgId),
      ]);
      setModuleKeys(keysRes.data?.data ?? []);
      setOrgModules(modulesRes.data?.data ?? []);
    } catch {
      setModuleKeys([]);
      setOrgModules([]);
    } finally {
      setModulesLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await platformApi.getOrg(id);
        const orgData = res.data?.data ?? null;
        setOrg(orgData);
        if (orgData && !cancelled) {
          await Promise.all([fetchOrgModules(id), fetchOrgUsers(id)]);
        }
      } catch {
        if (!cancelled) setOrg(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id, fetchOrgModules, fetchOrgUsers]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;
    setError(null);
    setSaving(true);
    try {
      const dto: Partial<CreateOrganizationDto> = {
        name: org.name,
        contactPersonName: org.contactPersonName,
        contactPersonNumber: org.contactPersonNumber,
        gstNumber: org.gstNumber,
        address: org.address,
        billingDetails: org.billingDetails,
      };
      await platformApi.updateOrg(id, dto);
      const res = await platformApi.getOrg(id);
      setOrg(res.data?.data ?? null);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!org) return;
    const confirmed = window.confirm(
      `Delete "${org.name}" and all its data (users, cohorts, courses, modules, chapters, orders, permissions)? This cannot be undone.`
    );
    if (!confirmed) return;
    setDeleting(true);
    setError(null);
    try {
      await platformApi.deleteOrg(id);
      router.push('/organizations');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const handleAssignSuperAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await platformApi.assignSuperAdmin(id, superAdmin);
      setShowSuperAdmin(false);
      setSuperAdmin({ email: '', name: '', countryCode: '+91', phoneNumber: '' });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Assign failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-600 border-t-transparent" />
      </div>
    );
  }
  if (!org) {
    return (
      <div className="text-center py-12 text-slate-500">
        <p>Organization not found.</p>
        <Link href="/organizations" className="mt-2 inline-block text-emerald-600 hover:underline">
          Back to list
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/organizations" className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-800">
        <ArrowLeft className="w-4 h-4" />
        Back to organizations
      </Link>
      <h2 className="text-xl font-semibold text-slate-800">{org.name}</h2>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      <form onSubmit={handleUpdate} className="space-y-4 bg-white rounded-xl border border-slate-200 p-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
          <input
            required
            value={org.name}
            onChange={(e) => setOrg((o) => (o ? { ...o, name: e.target.value } : o))}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contact person *</label>
            <input
              required
              value={org.contactPersonName}
              onChange={(e) => setOrg((o) => (o ? { ...o, contactPersonName: e.target.value } : o))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contact number *</label>
            <input
              required
              value={org.contactPersonNumber}
              onChange={(e) => setOrg((o) => (o ? { ...o, contactPersonNumber: e.target.value } : o))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">GST number</label>
          <input
            value={org.gstNumber ?? ''}
            onChange={(e) => setOrg((o) => (o ? { ...o, gstNumber: e.target.value } : o))}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 font-medium"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="font-medium text-slate-800 mb-2">Super admin</h3>
        {!showSuperAdmin ? (
          <button
            type="button"
            onClick={() => setShowSuperAdmin(true)}
            className="text-sm text-emerald-600 hover:underline"
          >
            Assign initial SUPER_ADMIN to this org
          </button>
        ) : (
          <form onSubmit={handleAssignSuperAdmin} className="space-y-4 mt-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
              <input
                required
                value={superAdmin.name}
                onChange={(e) => setSuperAdmin((s) => ({ ...s, name: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                placeholder="Admin User"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                required
                value={superAdmin.email}
                onChange={(e) => setSuperAdmin((s) => ({ ...s, email: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                placeholder="admin@acme.com"
              />
            </div>
            <div className="flex gap-2">
              <input
                value={superAdmin.countryCode}
                onChange={(e) => setSuperAdmin((s) => ({ ...s, countryCode: e.target.value }))}
                className="w-20 px-2 py-2 border border-slate-300 rounded-lg"
                placeholder="+91"
              />
              <input
                required
                value={superAdmin.phoneNumber}
                onChange={(e) => setSuperAdmin((s) => ({ ...s, phoneNumber: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg"
                placeholder="9876543210"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 font-medium"
              >
                Assign
              </button>
              <button
                type="button"
                onClick={() => setShowSuperAdmin(false)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="font-medium text-slate-800 mb-1 flex items-center gap-2">
          <Users className="w-4 h-4 text-emerald-600" />
          Users in this organisation
        </h3>
        <p className="text-sm text-slate-500 mb-4">
          List of users and their roles. You can change a user&apos;s role (e.g. promote to SUPER_ADMIN if they were created as USER by mistake).
        </p>
        {usersLoading ? (
          <div className="flex items-center gap-2 text-slate-500 py-4">
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading…
          </div>
        ) : usersError ? (
          <p className="text-red-600 py-4 text-sm">{usersError}</p>
        ) : orgUsers.length === 0 ? (
          <p className="text-slate-500 py-4">No users in this organisation yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-600">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email / Phone</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orgUsers.map((u) => {
                  const uid = getUserId(u);
                  return (
                    <tr key={uid} className="border-b border-slate-100">
                      <td className="py-2 pr-4 font-medium text-slate-800">{u.name ?? '—'}</td>
                      <td className="py-2 pr-4 text-slate-600">
                        {u.email ? `${u.email} · ` : ''}
                        {u.countryCode && u.phoneNumber ? `${u.countryCode} ${u.phoneNumber}` : '—'}
                      </td>
                      <td className="py-2 pr-4">
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                          u.role === 'SUPER_ADMIN' ? 'bg-emerald-100 text-emerald-800' :
                          u.role === 'ADMIN' ? 'bg-sky-100 text-sky-800' :
                          u.role === 'PLATFORM_OWNER' ? 'bg-amber-100 text-amber-800' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {u.role ?? 'USER'}
                        </span>
                      </td>
                      <td className="py-2">
                        <select
                          value={u.role ?? 'USER'}
                          disabled={roleUpdating === uid}
                          onChange={async (e) => {
                            const newRole = e.target.value;
                            if (newRole === (u.role ?? 'USER')) return;
                            setRoleUpdating(uid);
                            try {
                              await platformApi.setOrgUserRole(id, uid, newRole);
                              await fetchOrgUsers(id);
                            } finally {
                              setRoleUpdating(null);
                            }
                          }}
                          className="text-sm border border-slate-300 rounded px-2 py-1 bg-white"
                        >
                          <option value="USER">USER</option>
                          <option value="ADMIN">ADMIN</option>
                          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="font-medium text-slate-800 mb-1 flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-600" />
          Feature permissions
        </h3>
        <p className="text-sm text-slate-500 mb-4">
          Enable or disable features for this organisation. When enabled, the SUPER_ADMIN gets full permissions for that feature (courses, cohorts, content modules, etc.).
        </p>
        {modulesLoading ? (
          <div className="flex items-center gap-2 text-slate-500 py-4">
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading…
          </div>
        ) : (
          <ul className="space-y-3">
            {moduleKeys.map((mk) => {
              const state = orgModules.find((m) => m.moduleKey === mk.key);
              const enabled = state?.enabled ?? false;
              const toggling = moduleToggling === mk.key;
              return (
                <li
                  key={mk.key}
                  className="flex items-center justify-between gap-4 py-2 px-3 rounded-lg border border-slate-100 hover:bg-slate-50"
                >
                  <div>
                    <p className="font-medium text-slate-800">{mk.label}</p>
                    {mk.permissions.length > 0 && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        {mk.permissions.slice(0, 3).join(', ')}
                        {mk.permissions.length > 3 ? '…' : ''}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={toggling}
                    onClick={async () => {
                      setModuleToggling(mk.key);
                      try {
                        if (enabled) {
                          await platformApi.disableOrgModule(id, mk.key);
                        } else {
                          await platformApi.enableOrgModule(id, mk.key);
                        }
                        await fetchOrgModules(id);
                      } finally {
                        setModuleToggling(null);
                      }
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-50 ${
                      enabled ? 'bg-emerald-600' : 'bg-slate-200'
                    }`}
                    role="switch"
                    aria-checked={enabled}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition ${
                        enabled ? 'translate-x-5' : 'translate-x-1'
                      }`}
                    />
                    {toggling && (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="bg-white rounded-xl border border-red-200 p-6">
        <h3 className="font-medium text-red-800 mb-1">Danger zone</h3>
        <p className="text-sm text-slate-600 mb-4">
          Permanently delete this organisation and all associated data. This cannot be undone.
        </p>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium"
        >
          {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          Delete organisation
        </button>
      </div>
    </div>
  );
}
