'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { modulesApi } from '@/lib/api-services';
import type { ContentModule } from '@/types';
import { Layers, ChevronRight, Plus, Trash2, Loader2 } from 'lucide-react';

export default function ModulesPage() {
  const [list, setList] = useState<ContentModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchModules = async () => {
    setLoading(true);
    try {
      const res = await modulesApi.listAdmin();
      const data = res.data?.data;
      setList(Array.isArray(data) ? data : []);
    } catch {
      setList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchModules(); }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this module? This cannot be undone.')) return;
    setDeleting(id);
    try {
      await modulesApi.delete(id);
      setList((prev) => prev.filter((m) => m._id !== id));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-800">Modules</h2>
          <p className="text-slate-500 text-sm mt-1">Manage content modules in your organisation.</p>
        </div>
        <Link
          href="/modules/new"
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium text-sm"
        >
          <Plus className="w-4 h-4" />
          Create module
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {list.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <Layers className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p>No modules yet. Create your first module.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {list.map((m) => (
                <li key={m._id} className="flex items-center justify-between px-4 py-4 hover:bg-slate-50">
                  <Link href={`/modules/${m._id}`} className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                      <Layers className="w-5 h-5 text-slate-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 truncate">{m.title}</p>
                      <p className="text-sm text-slate-500">
                        Order: {m.order ?? 0} · {m.duration ?? 0} min · {m.isActive !== false ? 'Active' : 'Inactive'}
                        {m.courseId ? ` · Course: ${m.courseId}` : ''}
                      </p>
                    </div>
                  </Link>
                  <div className="flex items-center gap-2 ml-3">
                    <button
                      onClick={() => handleDelete(m._id)}
                      disabled={deleting === m._id}
                      className="p-2 text-slate-400 hover:text-red-600 disabled:opacity-50"
                      title="Delete module"
                    >
                      {deleting === m._id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    </button>
                    <Link href={`/modules/${m._id}`}>
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </Link>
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
