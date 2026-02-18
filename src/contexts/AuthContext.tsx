'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '@/lib/api-services';
import type { User, AuthResponse } from '@/types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (countryCode: string, phoneNumber: string, otp: string, name?: string, orgId?: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await authApi.getProfile();
      if (res.data?.success && res.data?.data?.user) {
        setUser(res.data.data.user);
        if (typeof window !== 'undefined') {
          localStorage.setItem('user', JSON.stringify(res.data.data.user));
        }
      }
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    const stored = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    if (token && stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (
    countryCode: string,
    phoneNumber: string,
    otp: string,
    name?: string,
    orgId?: string
  ) => {
    const res = await authApi.verifyOtp(
      { countryCode, phoneNumber, otp, name },
      orgId || undefined
    );
    const data = res.data?.data as (AuthResponse['token'] & { user: User }) | undefined;
    if (!data?.token || !data?.user) throw new Error('Invalid response');
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', data.token.accessToken);
      localStorage.setItem('refresh_token', data.token.refreshToken);
      localStorage.setItem('user', JSON.stringify(data.user));
      if (orgId) localStorage.setItem('x_org_id', orgId);
      else localStorage.removeItem('x_org_id');
    }
    setUser(data.user);
  };

  const logout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      localStorage.removeItem('x_org_id');
    }
    setUser(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (ctx === undefined) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
