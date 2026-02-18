'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { platformApi } from '@/lib/api-services';
import type { CreateOrganizationDto, AssignSuperAdminDto } from '@/types';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function NewOrganizationPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [withSuperAdmin, setWithSuperAdmin] = useState(true);

  const [org, setOrg] = useState<CreateOrganizationDto>({
    name: '',
    contactPersonName: '',
    contactPersonNumber: '',
    gstNumber: '',
    address: {},
    billingDetails: {},
  });
  const [superAdmin, setSuperAdmin] = useState<AssignSuperAdminDto>({
    email: '',
    name: '',
    countryCode: '+91',
    phoneNumber: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (withSuperAdmin) {
        await platformApi.createOrgWithSuperAdmin({
          organization: { ...org, gstNumber: org.gstNumber || undefined, address: org.address, billingDetails: org.billingDetails },
          superAdmin,
        });
      } else {
        await platformApi.createOrg(org);
      }
      router.push('/organizations');
      router.refresh();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Failed to create organization');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/organizations" className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-800">
        <ArrowLeft className="w-4 h-4" />
        Back to organizations
      </Link>
      <div>
        <h2 className="text-xl font-semibold text-slate-800">Onboard organisation</h2>
        <p className="text-slate-500 text-sm mt-1">
          Create a new tenant and assign an initial SUPER_ADMIN. The super admin can sign in later
          to create <strong>modules</strong>, <strong>cohorts</strong>, and <strong>courses</strong>{' '}
          for this organisation in the LMS.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 bg-white rounded-xl border border-slate-200 p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Organization name *</label>
            <input
              required
              value={org.name}
              onChange={(e) => setOrg((o) => ({ ...o, name: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
              placeholder="Acme Learning"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contact person *</label>
            <input
              required
              value={org.contactPersonName}
              onChange={(e) => setOrg((o) => ({ ...o, contactPersonName: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
              placeholder="John Doe"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contact number *</label>
            <input
              required
              value={org.contactPersonNumber}
              onChange={(e) => setOrg((o) => ({ ...o, contactPersonNumber: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
              placeholder="+919876543210"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">GST number</label>
            <input
              value={org.gstNumber ?? ''}
              onChange={(e) => setOrg((o) => ({ ...o, gstNumber: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
              placeholder="29AABCT1234A1Z5"
            />
          </div>
        </div>

        <div className="border-t border-slate-200 pt-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={withSuperAdmin}
              onChange={(e) => setWithSuperAdmin(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span className="text-sm font-medium text-slate-700">Assign initial SUPER_ADMIN</span>
          </label>
          <p className="text-slate-500 text-xs mt-1 ml-6">
            The super admin can log in to this admin portal and create modules, cohorts, and courses for this organisation.
          </p>
          {withSuperAdmin && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Super admin name *</label>
                <input
                  required={withSuperAdmin}
                  value={superAdmin.name}
                  onChange={(e) => setSuperAdmin((s) => ({ ...s, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                  placeholder="Admin User"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required={withSuperAdmin}
                  value={superAdmin.email}
                  onChange={(e) => setSuperAdmin((s) => ({ ...s, email: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                  placeholder="admin@acme.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone *</label>
                <div className="flex gap-1">
                  <input
                    value={superAdmin.countryCode}
                    onChange={(e) => setSuperAdmin((s) => ({ ...s, countryCode: e.target.value }))}
                    className="w-20 px-2 py-2 border border-slate-300 rounded-lg"
                    placeholder="+91"
                  />
                  <input
                    required={withSuperAdmin}
                    value={superAdmin.phoneNumber}
                    onChange={(e) => setSuperAdmin((s) => ({ ...s, phoneNumber: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    placeholder="9876543210"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 font-medium"
          >
            {loading ? 'Onboarding…' : 'Onboard organisation'}
          </button>
          <Link
            href="/organizations"
            className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
