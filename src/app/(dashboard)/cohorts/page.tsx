'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { cohortsApi } from '@/lib/api-services';
import type { Cohort } from '@/types';
import { Plus, GraduationCap, ChevronRight } from 'lucide-react';

export default function CohortsPage() {
  const [list, setList] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await cohortsApi.listAdmin();
        const data = res.data?.data;
        setList(Array.isArray(data) ? data : []);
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
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-800">Cohorts</h2>
        <Link
          href="/cohorts/new"
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium"
        >
          <Plus className="w-4 h-4" />
          Create cohort
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {list.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <GraduationCap className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p>No cohorts yet.</p>
            <Link href="/cohorts/new" className="mt-2 inline-block text-emerald-600 hover:underline">
              Create the first one
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {list.map((c) => (
              <li key={c._id}>
                <Link
                  href={`/cohorts/${c._id}`}
                  className="flex items-center justify-between px-4 py-4 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                      <GraduationCap className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-800">{c.name}</p>
                      <p className="text-sm text-slate-500">
                        {c.isActive !== false ? 'Active' : 'Inactive'}
                        {c.description ? ` · ${c.description.slice(0, 50)}…` : ''}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
