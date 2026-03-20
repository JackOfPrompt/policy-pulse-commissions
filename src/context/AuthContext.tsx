import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Organization, OrgUser } from '@/types';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  orgUser: OrgUser | null;
  org: Organization | null;
  role: OrgUser['role'] | null;
  isLoading: boolean;
  isGroupAdmin: boolean;
  groupId: string | null;
  groupRole: 'group_super_admin' | 'group_hr_admin' | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  orgUser: null,
  org: null,
  role: null,
  isLoading: true,
  isGroupAdmin: false,
  groupId: null,
  groupRole: null,
  signOut: async () => {},
});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [orgUser, setOrgUser] = useState<OrgUser | null>(null);
  const [org, setOrg] = useState<Organization | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGroupAdmin, setIsGroupAdmin] = useState(false);
  const [groupId, setGroupId] = useState<string | null>(null);
  const [groupRole, setGroupRole] = useState<'group_super_admin' | 'group_hr_admin' | null>(null);

  const clearOrgData = () => {
    setOrgUser(null);
    setOrg(null);
    setIsGroupAdmin(false);
    setGroupId(null);
    setGroupRole(null);
  };

  const fetchOrgData = async (userId: string) => {
    try {
      const { data: orgUserData, error: orgUserError } = await supabase
        .from('org_users')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .single();

      if (orgUserError || !orgUserData) {
        clearOrgData();
      } else {
        setOrgUser(orgUserData as unknown as OrgUser);

        const { data: orgData } = await supabase
          .from('organizations')
          .select('*')
          .eq('id', orgUserData.org_id)
          .single();

        setOrg(orgData ? (orgData as unknown as Organization) : null);
      }

      // Check group membership
      const { data: gu } = await supabase
        .from('group_users')
        .select('group_id, role')
        .eq('user_id', userId)
        .eq('is_active', true)
        .maybeSingle();

      setIsGroupAdmin(!!gu);
      setGroupId(gu?.group_id || null);
      setGroupRole((gu?.role as 'group_super_admin' | 'group_hr_admin') || null);
    } catch (error) {
      clearOrgData();
      console.error('Error fetching org data:', error);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const hydrateAuth = async (nextSession: Session | null) => {
      if (!isMounted) return;

      setIsLoading(true);
      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (nextSession?.user) {
        await fetchOrgData(nextSession.user.id);
      } else {
        clearOrgData();
      }

      if (isMounted) {
        setIsLoading(false);
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      void hydrateAuth(newSession);
    });

    void supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      void hydrateAuth(currentSession);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    clearOrgData();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        orgUser,
        org,
        role: orgUser?.role ?? null,
        isLoading,
        isGroupAdmin,
        groupId,
        groupRole,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
