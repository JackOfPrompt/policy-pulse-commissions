import React, { createContext, useContext } from 'react';
import { useAuth } from './AuthContext';
import type { Organization } from '@/types';

interface OrgContextType {
  org: Organization | null;
  orgId: string | null;
}

const OrgContext = createContext<OrgContextType>({
  org: null,
  orgId: null,
});

export const useOrg = () => {
  const context = useContext(OrgContext);
  if (!context) throw new Error('useOrg must be used within OrgProvider');
  return context;
};

export const OrgProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { org } = useAuth();

  return (
    <OrgContext.Provider value={{ org, orgId: org?.id ?? null }}>
      {children}
    </OrgContext.Provider>
  );
};
