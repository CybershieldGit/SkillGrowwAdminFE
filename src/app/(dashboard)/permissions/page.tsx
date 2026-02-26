'use client';

import { useState, useEffect, useCallback } from 'react';
import { permissionsApi, platformApi, orgApi } from '@/lib/api-services';
import { useAuth } from '@/contexts/AuthContext';
import { useOrg } from '@/contexts/OrgContext';
import { isPlatformOwner } from '@/lib/rbac';
import type { User, PermissionInfo, UserPermissions } from '@/types';
import { ShieldCheck, Loader2, Users, Check, Save } from 'lucide-react';

type OrgUser = User & { _id?: string; id?: string };

function getUserId(u: OrgUser): string {
  const raw = (u as { _id?: unknown })._id;
  return typeof raw === 'string'
    ? raw
    : (raw && typeof raw === 'object' && 'toString' in raw
        ? (raw as { toString: () => string }).toString()
        : '') || (u.id ?? '');
}

function groupBy<T>(arr: T[], keyFn: (x: T) => string): Record<string, T[]> {
  const out: Record<string, T[]> = {};
  for (const x of arr) {
    const k = keyFn(x);
    if (!out[k]) out[k] = [];
    out[k].push(x);
  }
  return out;
}

export default function PermissionsPage() {
  const { user } = useAuth();
  const { currentOrgId, organizations } = useOrg();
  const [users, setUsers] = useState<OrgUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [userPerms, setUserPerms] = useState<UserPermissions | null>(null);
  const [permLoading, setPermLoading] = useState(false);
  const [orgPermKeys, setOrgPermKeys] = useState<string[]>([]);
  const [available, setAvailable] = useState<PermissionInfo[]>([]);
  const [metaLoading, setMetaLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedAssigned, setSelectedAssigned] = useState<Set<string>>(new Set());

  const platformOwnerNoOrg = isPlatformOwner(user) && !currentOrgId;
  const platformOwnerWithOrg = isPlatformOwner(user) && !!currentOrgId;

  const fetchUsers = useCallback(async () => {
    if (!currentOrgId && !platformOwnerWithOrg) return;
    setUsersLoading(true);
    setUsersError(null);
    try {
      if (platformOwnerWithOrg && currentOrgId) {
        const res = await platformApi.getOrgUsers(currentOrgId);
        const list = res.data?.data ?? [];
        setUsers(Array.isArray(list) ? list : []);
      } else {
        const res = await orgApi.listUsers();
        const list = res.data?.data ?? [];
        setUsers(Array.isArray(list) ? list : []);
      }
    } catch {
      setUsers([]);
      setUsersError('Failed to load users.');
    } finally {
      setUsersLoading(false);
    }
  }, [currentOrgId, platformOwnerWithOrg]);

  useEffect(() => {
    if (platformOwnerWithOrg && currentOrgId) {
      fetchUsers();
    } else if (!isPlatformOwner(user) && currentOrgId) {
      fetchUsers();
    } else {
      setUsers([]);
      setUsersError(null);
    }
  }, [platformOwnerWithOrg, currentOrgId, user?.role, fetchUsers]);

  // Load available permissions once (works without org for PLATFORM_OWNER)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const availRes = await permissionsApi.listAvailable();
        if (!cancelled) {
          setAvailable(Array.isArray(availRes.data?.data) ? availRes.data.data : []);
        }
      } catch {
        if (!cancelled) setAvailable([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load org permissions only when we have tenant context (avoids 400 when PLATFORM_OWNER has no org selected)
  useEffect(() => {
    if (!currentOrgId) {
      setOrgPermKeys([]);
      return;
    }
    let cancelled = false;
    setMetaLoading(true);
    permissionsApi
      .listOrgPermissions()
      .then((res) => {
        if (!cancelled) {
          setOrgPermKeys(res.data?.data?.permissions ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) setOrgPermKeys([]);
      })
      .finally(() => {
        if (!cancelled) setMetaLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentOrgId]);

  useEffect(() => {
    if (!selectedUserId) {
      setUserPerms(null);
      setSelectedAssigned(new Set());
      return;
    }
    let cancelled = false;
    setPermLoading(true);
    permissionsApi
      .getUserPermissions(selectedUserId)
      .then((res) => {
        const data = res.data?.data;
        if (!cancelled && data) {
          setUserPerms(data);
          setSelectedAssigned(new Set(data.assignedPermissions ?? []));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUserPerms(null);
          setSelectedAssigned(new Set());
        }
      })
      .finally(() => {
        if (!cancelled) setPermLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedUserId]);

  const handleToggle = (key: string) => {
    setSelectedAssigned((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleSave = async () => {
    if (!selectedUserId) return;
    setSaving(true);
    try {
      await permissionsApi.set(selectedUserId, Array.from(selectedAssigned));
      const res = await permissionsApi.getUserPermissions(selectedUserId);
      const data = res.data?.data;
      if (data) setUserPerms(data);
    } finally {
      setSaving(false);
    }
  };

  const hasChanges =
    userPerms &&
    (selectedAssigned.size !== userPerms.assignedPermissions.length ||
      userPerms.assignedPermissions.some((p) => !selectedAssigned.has(p)));

  const availableByGroup = groupBy(available, (a) => a.group);
  const orgSet = new Set(orgPermKeys);

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
        <ShieldCheck className="w-6 h-6 text-emerald-600" />
        Permissions
      </h2>
      <p className="text-slate-600 text-sm">
        Manage permissions for users in your organisation. Only permissions available to the org (from enabled
        modules) can be assigned. Effective permissions include role-based read access for enabled modules.
      </p>

      {platformOwnerNoOrg && (
        <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          Select an organisation from the sidebar to manage permissions for that tenant.
        </div>
      )}

      {!platformOwnerNoOrg && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <h3 className="font-medium text-slate-800 px-4 py-3 border-b border-slate-200 flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-500" />
              Users
            </h3>
            {usersLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
              </div>
            ) : usersError ? (
              <p className="p-4 text-red-600 text-sm">{usersError}</p>
            ) : users.length === 0 ? (
              <p className="p-4 text-slate-500 text-sm">No users in this organisation.</p>
            ) : (
              <ul className="divide-y divide-slate-100 max-h-[400px] overflow-y-auto">
                {users.map((u) => {
                  const uid = getUserId(u);
                  const isSelected = selectedUserId === uid;
                  return (
                    <li key={uid}>
                      <button
                        type="button"
                        onClick={() => setSelectedUserId(uid)}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                          isSelected ? 'bg-emerald-50 border-l-2 border-emerald-600' : ''
                        }`}
                      >
                        <p className="font-medium text-slate-800 truncate">{u.name ?? '—'}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {u.email ?? (u.phoneNumber ? `${u.countryCode ?? ''} ${u.phoneNumber}` : uid)}
                        </p>
                        <span
                          className={`inline-flex mt-1 px-2 py-0.5 rounded text-xs font-medium ${
                            u.role === 'SUPER_ADMIN'
                              ? 'bg-emerald-100 text-emerald-800'
                              : u.role === 'ADMIN'
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {u.role ?? 'USER'}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
            {!selectedUserId ? (
              <div className="p-12 text-center text-slate-500">
                <ShieldCheck className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                <p>Select a user to view and edit their permissions.</p>
              </div>
            ) : permLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
              </div>
            ) : (
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-slate-800">Assigned permissions</h3>
                  {hasChanges && (
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={saving}
                      className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 text-sm font-medium"
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      Save
                    </button>
                  )}
                </div>
                <p className="text-slate-500 text-sm">
                  Only permissions available to your organisation (from enabled modules) are shown. Check the ones
                  this user should have; effective permissions also include read access from their role.
                </p>
                {metaLoading ? (
                  <div className="flex items-center gap-2 text-slate-500 py-4">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Loading…
                  </div>
                ) : (
                  <div className="space-y-4">
                    {Object.entries(availableByGroup).map(([group, items]) => {
                      const inOrg = items.filter((i) => orgSet.has(i.key));
                      if (inOrg.length === 0) return null;
                      return (
                        <div key={group}>
                          <h4 className="text-sm font-medium text-slate-600 mb-2 capitalize">{group}</h4>
                          <div className="flex flex-wrap gap-2">
                            {inOrg.map((item) => (
                              <label
                                key={item.key}
                                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={selectedAssigned.has(item.key)}
                                  onChange={() => handleToggle(item.key)}
                                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                />
                                <span className="text-sm text-slate-700">{item.label || item.key}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {userPerms && (
                  <>
                    <h3 className="font-medium text-slate-800 pt-4 border-t border-slate-200">
                      Effective permissions (read-only)
                    </h3>
                    <p className="text-slate-500 text-sm">
                      What this user can do: assigned above plus role-based read access for enabled modules.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {userPerms.effectivePermissions.map((key) => (
                        <span
                          key={key}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 text-slate-700 text-xs"
                        >
                          <Check className="w-3 h-3 text-emerald-600" />
                          {key}
                        </span>
                      ))}
                      {userPerms.effectivePermissions.length === 0 && (
                        <span className="text-slate-500 text-sm">None</span>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
