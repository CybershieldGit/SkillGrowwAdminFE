'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { platformApi } from '@/lib/api-services';
import type { Organization } from '@/types';
import { Building2, ChevronRight, Rocket, Trash2, Loader2 } from 'lucide-react';

export default function OrganizationsPage() {
  const [list, setList] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchList = useCallback(async () => {
    try {
      const res = await platformApi.listOrgs();
      const data = res.data?.data;
      setList(Array.isArray(data) ? data : []);
    } catch {
      setList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await platformApi.listOrgs();
        const data = res.data?.data;
        if (!cancelled) setList(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) setList([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-800">Organizations</h2>
          <p className="text-slate-500 text-sm mt-1">Manage tenants. Onboard new organisations and assign super admins.</p>
        </div>
        <Link
          href="/organizations/new"
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium"
        >
          <Rocket className="w-4 h-4" />
          Onboard organisation
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {list.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Building2 className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p>No organizations yet.</p>
            <Link href="/organizations/new" className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium">
              <Rocket className="w-4 h-4" />
              Onboard your first organisation
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {list.map((org) => (
              <li key={org._id} className="flex items-center gap-2">
                <Link
                  href={`/organizations/${org._id}`}
                  className="flex flex-1 items-center justify-between px-4 py-4 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-800">{org.name}</p>
                      <p className="text-sm text-slate-500">{org.contactPersonName} · {org.contactPersonNumber}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400" />
                </Link>
                <button
                  type="button"
                  onClick={async (e) => {
                    e.preventDefault();
                    if (!window.confirm(`Delete "${org.name}" and all its data? This cannot be undone.`)) return;
                    setDeletingId(org._id);
                    try {
                      await platformApi.deleteOrg(org._id);
                      await fetchList();
                    } finally {
                      setDeletingId(null);
                    }
                  }}
                  disabled={deletingId !== null}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50"
                  title="Delete organisation"
                >
                  {deletingId === org._id ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Trash2 className="w-5 h-5" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
