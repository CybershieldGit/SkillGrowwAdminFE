'use client';

import { useState, useEffect, useCallback } from 'react';
import { orgApi, platformApi } from '@/lib/api-services';
import { useAuth } from '@/contexts/AuthContext';
import { useOrg } from '@/contexts/OrgContext';
import { isPlatformOwner, isSuperAdmin } from '@/lib/rbac';
import type { User } from '@/types';
import { UserPlus, Loader2, Users } from 'lucide-react';

type OrgUser = User & { _id?: string; id?: string };

function getUserId(u: OrgUser): string {
  const raw = (u as { _id?: unknown })._id;
  return typeof raw === 'string' ? raw : (raw && typeof raw === 'object' && 'toString' in raw ? (raw as { toString: () => string }).toString() : '') || (u.id ?? '');
}

export default function UsersPage() {
  const { user } = useAuth();
  const { currentOrgId, organizations } = useOrg();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    countryCode: '+91',
    phoneNumber: '',
  });
  const [orgUsers, setOrgUsers] = useState<OrgUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [roleUpdating, setRoleUpdating] = useState<string | null>(null);

  const platformOwnerNoOrg = isPlatformOwner(user) && !currentOrgId;
  const platformOwnerWithOrg = isPlatformOwner(user) && !!currentOrgId;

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

  useEffect(() => {
    if (platformOwnerWithOrg && currentOrgId) {
      fetchOrgUsers(currentOrgId);
    } else {
      setOrgUsers([]);
      setUsersError(null);
    }
  }, [platformOwnerWithOrg, currentOrgId, fetchOrgUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess(null);
    setLoading(true);
    try {
      await orgApi.createUser({
        name: form.name.trim() || undefined,
        email: form.email.trim() || undefined,
        countryCode: form.countryCode.replace('+', '').trim() || '91',
        phoneNumber: form.phoneNumber.replace(/\D/g, '').slice(0, 10),
      });
      setSuccess('User created. They can sign in via OTP with this phone number.');
      setForm({ name: '', email: '', countryCode: '+91', phoneNumber: '' });
      if (currentOrgId) fetchOrgUsers(currentOrgId);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-slate-800">Users</h2>
      <p className="text-slate-500 text-sm">
        Create users in your organisation. They sign in with phone OTP. Users are created in the
        organisation selected in the sidebar.
      </p>

      {platformOwnerNoOrg && (
        <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          Select an organisation from the sidebar to create users in that tenant and see the user list.
        </div>
      )}

      {platformOwnerWithOrg && (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-medium text-slate-800 mb-1 flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-600" />
            Users in {organizations.find((o) => o._id === currentOrgId)?.name ?? 'this organisation'}
          </h3>
          {usersLoading ? (
            <div className="flex items-center gap-2 text-slate-500 py-6">
              <Loader2 className="w-5 h-5 animate-spin" />
              Loading users…
            </div>
          ) : usersError ? (
            <p className="text-red-600 py-4 text-sm">{usersError}</p>
          ) : orgUsers.length === 0 ? (
            <p className="text-slate-500 py-4">No users in this organisation yet. Create one below.</p>
          ) : (
            <div className="overflow-x-auto mt-2">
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
                              if (newRole === (u.role ?? 'USER') || !currentOrgId) return;
                              setRoleUpdating(uid);
                              try {
                                await platformApi.setOrgUserRole(currentOrgId, uid, newRole);
                                await fetchOrgUsers(currentOrgId);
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
      )}

      {success && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          {success}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-6 max-w-md">
        <h3 className="font-medium text-slate-800 mb-4 flex items-center gap-2">
          <UserPlus className="w-5 h-5" />
          Create user
        </h3>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
              placeholder="Full name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
              placeholder="user@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Phone *</label>
            <div className="flex gap-2">
              <input
                value={form.countryCode}
                onChange={(e) => setForm((f) => ({ ...f, countryCode: e.target.value }))}
                className="w-20 px-2 py-2 border border-slate-300 rounded-lg"
                placeholder="+91"
              />
              <input
                required
                value={form.phoneNumber}
                onChange={(e) => setForm((f) => ({ ...f, phoneNumber: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                placeholder="9876543210"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading || platformOwnerNoOrg}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 font-medium"
          >
            {loading ? 'Creating…' : 'Create user'}
          </button>
        </form>
      </div>

      {(isSuperAdmin(user) || isPlatformOwner(user)) && (
        <div className="text-sm text-slate-500">
          As {user?.role} you can also promote users to ADMIN or grant permissions via the backend APIs (PATCH /org/users/:userId/role, POST /org/permissions/grant). A dedicated UI for role/permission management can be added later.
        </div>
      )}
    </div>
  );
}
