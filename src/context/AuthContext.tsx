import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { fetchMyHousehold, type HouseholdMembership } from '../lib/api';

interface AuthContextValue {
  session: Session | null;
  loading: boolean;
  household: HouseholdMembership | null;
  householdId: string | null;
  householdLoading: boolean;
  refreshHousehold: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [household, setHousehold] = useState<HouseholdMembership | null>(null);
  const [householdLoading, setHouseholdLoading] = useState(false);

  async function loadHousehold() {
    setHouseholdLoading(true);
    try {
      const h = await fetchMyHousehold();
      setHousehold(h);
    } finally {
      setHouseholdLoading(false);
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) {
      loadHousehold();
    } else {
      setHousehold(null);
    }
  }, [session?.user?.id]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      loading,
      household,
      householdId: household?.householdId ?? null,
      householdLoading,
      refreshHousehold: loadHousehold,
      signOut: async () => {
        await supabase.auth.signOut();
      },
    }),
    [session, loading, household, householdLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>.');
  return ctx;
}
