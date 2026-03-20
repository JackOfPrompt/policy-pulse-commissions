import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Users, CheckCircle, Clock, ArrowRight, UserPlus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useGroup, GroupStats } from '@/hooks/useGroup';
import { supabase } from '@/lib/supabase';
import LoadingSpinner from '@/components/shared/LoadingSpinner';

export default function GroupDashboardPage() {
  const navigate = useNavigate();
  const { group, fetchGroupStats, selectSubsidiary, fetchTransfers } = useGroup();
  const [stats, setStats] = useState<GroupStats | null>(null);
  const [recentJoiners, setRecentJoiners] = useState<any[]>([]);
  const [pendingTransfers, setPendingTransfers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const s = await fetchGroupStats();
      setStats(s);
      const transfers = await fetchTransfers('pending');
      setPendingTransfers(transfers.slice(0, 5));
      setLoading(false);
    };
    load();
  }, [fetchGroupStats, fetchTransfers]);

  if (loading) return <LoadingSpinner />;

  const kpis = [
    { icon: Building2, label: 'Subsidiaries', value: stats?.total_subsidiaries ?? 0, color: 'text-indigo-600' },
    { icon: Users, label: 'Total Employees', value: stats?.total_employees ?? 0, sub: stats?.shared_employees ? `+ ${stats.shared_employees} shared` : undefined, color: 'text-blue-600' },
    { icon: CheckCircle, label: 'Present Today', value: stats?.present_today ?? 0, color: 'text-emerald-600' },
    { icon: Clock, label: 'Pending Leaves', value: stats?.pending_leaves ?? 0, sub: stats?.pending_transfers ? `${stats.pending_transfers} transfers pending` : undefined, color: 'text-amber-600' },
  ];

  const handleSwitchToOrg = (orgId: string) => {
    selectSubsidiary(orgId);
    navigate('/dashboard');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{group?.name || 'Group Dashboard'}</h1>
          <p className="text-sm text-muted-foreground">Overview of all subsidiaries</p>
        </div>
      </div>

      {/* Subsidiary pills */}
      <div className="flex flex-wrap gap-2">
        {stats?.subsidiaries?.map((s: any) => (
          <button
            key={s.id}
            onClick={() => handleSwitchToOrg(s.id)}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium hover:bg-accent transition-colors"
          >
            <span className="text-xs font-bold text-indigo-600">[{s.code || s.subsidiary_code || '?'}]</span>
            {s.name}
          </button>
        ))}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className={`rounded-lg bg-muted p-2 ${kpi.color}`}>
                  <kpi.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{kpi.value}</p>
                  <p className="text-xs text-muted-foreground">{kpi.label}</p>
                  {kpi.sub && <p className="text-xs text-muted-foreground mt-0.5">{kpi.sub}</p>}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Subsidiary comparison table */}
      <Card>
        <CardHeader>
          <CardTitle>Subsidiary Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="pb-3 font-medium">Company</th>
                  <th className="pb-3 font-medium text-right">Employees</th>
                  <th className="pb-3 font-medium text-right">Present</th>
                  <th className="pb-3 font-medium text-right">Pending Leaves</th>
                  <th className="pb-3 font-medium text-right">Invoice</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {stats?.subsidiaries?.map((s: any) => (
                  <tr key={s.id} className="border-b border-border last:border-0">
                    <td className="py-3 font-medium text-foreground">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-indigo-600">[{s.code || s.subsidiary_code || '?'}]</span>
                        {s.name}
                      </div>
                    </td>
                    <td className="py-3 text-right">{s.active_employees ?? 0}</td>
                    <td className="py-3 text-right">
                      {s.present_today ?? 0}
                      {s.active_employees > 0 && (
                        <span className="text-muted-foreground ml-1">
                          ({Math.round(((s.present_today ?? 0) / s.active_employees) * 100)}%)
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">{s.pending_leaves ?? 0}</td>
                    <td className="py-3 text-right">
                      {s.invoice_amount ? (
                        <div className="flex items-center justify-end gap-2">
                          <span>₹{Number(s.invoice_amount).toLocaleString('en-IN')}</span>
                          <Badge variant={s.invoice_status === 'paid' ? 'default' : s.invoice_status === 'overdue' ? 'destructive' : 'secondary'}>
                            {s.invoice_status || 'N/A'}
                          </Badge>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <Button variant="ghost" size="sm" onClick={() => handleSwitchToOrg(s.id)}>
                        Open <ArrowRight className="h-3 w-3 ml-1" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Bottom section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Transfers */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pending Transfers</CardTitle>
          </CardHeader>
          <CardContent>
            {pendingTransfers.length === 0 ? (
              <p className="text-sm text-muted-foreground">No pending transfers ✓</p>
            ) : (
              <div className="space-y-3">
                {pendingTransfers.map((t: any) => (
                  <div key={t.id} className="flex items-center gap-3 text-sm border-b border-border pb-3 last:border-0">
                    <span className="font-medium text-foreground">
                      {t.employee?.first_name} {t.employee?.last_name}
                    </span>
                    <Badge variant="outline" className="text-xs">{t.from_org?.subsidiary_code}</Badge>
                    <span className="text-muted-foreground">→</span>
                    <Badge variant="outline" className="text-xs">{t.to_org?.subsidiary_code}</Badge>
                    <span className="text-muted-foreground ml-auto text-xs">{t.transfer_date}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
