'use client';

import { useState, useEffect } from 'react';
import { modulesApi } from '@/lib/api-services';
import type { Module } from '@/types';
import { Layers } from 'lucide-react';

export default function ModulesPage() {
  const [list, setList] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await modulesApi.list();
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

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-slate-800">Modules</h2>
      <p className="text-slate-500 text-sm">
        Content modules from the backend (public list). Enable modules for your org via backend API POST /org/modules/enable.
      </p>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-600 border-t-transparent" />
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {list.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <Layers className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p>No modules found.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {list.map((m) => (
                <li key={m._id} className="px-4 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center">
                    <Layers className="w-4 h-4 text-slate-500" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-800">{m.name ?? m._id}</p>
                    {m.courseId && (
                      <p className="text-xs text-slate-500">Course: {m.courseId}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
