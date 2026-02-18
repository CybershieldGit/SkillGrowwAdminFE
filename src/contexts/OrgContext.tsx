'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { platformApi } from '@/lib/api-services';
import type { Organization } from '@/types';
import { useAuth } from './AuthContext';

interface OrgContextType {
  organizations: Organization[];
  currentOrgId: string | null;
  setCurrentOrgId: (id: string | null) => void;
  refetchOrgs: () => Promise<void>;
  loading: boolean;
}

const OrgContext = createContext<OrgContextType | undefined>(undefined);

export function OrgProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [currentOrgId, setCurrentOrgIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refetchOrgs = useCallback(async () => {
    if (user?.role !== 'PLATFORM_OWNER') {
      setOrganizations([]);
      setLoading(false);
      return;
    }
    try {
      const res = await platformApi.listOrgs();
      const list = res.data?.data ?? [];
      setOrganizations(Array.isArray(list) ? list : []);
    } catch {
      setOrganizations([]);
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    if (!user) {
      setOrganizations([]);
      setCurrentOrgIdState(null);
      setLoading(false);
      return;
    }
    if (user.role === 'PLATFORM_OWNER') {
      setLoading(true);
      refetchOrgs();
    } else {
      const orgId = user.organizationId ?? null;
      setCurrentOrgIdState(orgId);
      setOrganizations([]);
      setLoading(false);
      if (typeof window !== 'undefined' && orgId) {
        localStorage.setItem('x_org_id', orgId);
      }
    }
  }, [user, refetchOrgs]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = localStorage.getItem('x_org_id');
    if (stored && (user?.organizationId === stored || user?.role === 'PLATFORM_OWNER')) {
      setCurrentOrgIdState(stored);
    }
  }, [user]);

  const setCurrentOrgId = useCallback((id: string | null) => {
    setCurrentOrgIdState(id);
    if (typeof window !== 'undefined') {
      if (id) localStorage.setItem('x_org_id', id);
      else localStorage.removeItem('x_org_id');
    }
  }, []);

  return (
    <OrgContext.Provider
      value={{
        organizations,
        currentOrgId,
        setCurrentOrgId,
        refetchOrgs,
        loading,
      }}
    >
      {children}
    </OrgContext.Provider>
  );
}

export function useOrg() {
  const ctx = useContext(OrgContext);
  if (ctx === undefined) throw new Error('useOrg must be used within OrgProvider');
  return ctx;
}
