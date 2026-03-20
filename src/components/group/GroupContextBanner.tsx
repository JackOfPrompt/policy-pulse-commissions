import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useGroup } from '@/hooks/useGroup';
import { useAuth } from '@/context/AuthContext';

export default function GroupContextBanner() {
  const { isGroupAdmin } = useAuth();
  const { subsidiaries } = useGroup();
  const navigate = useNavigate();
  const selectedOrgId = sessionStorage.getItem('group_selected_org');

  if (!isGroupAdmin || !selectedOrgId) return null;

  const org = subsidiaries.find((s) => s.id === selectedOrgId);

  return (
    <div className="sticky top-0 z-50 bg-indigo-50 border-b border-indigo-200 px-6 py-2.5 flex items-center justify-between text-sm dark:bg-indigo-950/50 dark:border-indigo-800">
      <div className="flex items-center gap-3">
        <span className="text-indigo-400 text-xs font-semibold uppercase tracking-wide">
          Group view
        </span>
        <span className="text-indigo-900 font-semibold dark:text-indigo-100">
          {org?.name || 'Subsidiary'}
        </span>
        {org?.subsidiary_code && (
          <span className="bg-indigo-100 text-indigo-600 text-xs px-2 py-0.5 rounded-full font-semibold dark:bg-indigo-800 dark:text-indigo-200">
            {org.subsidiary_code}
          </span>
        )}
      </div>
      <button
        onClick={() => {
          sessionStorage.removeItem('group_selected_org');
          navigate('/group/dashboard');
        }}
        className="text-indigo-600 hover:text-indigo-900 font-medium flex items-center gap-1 dark:text-indigo-300 dark:hover:text-indigo-100"
      >
        ← Group Dashboard
      </button>
    </div>
  );
}
