import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { useGroup } from '@/hooks/useGroup';
import { supabase } from '@/lib/supabase';
import LoadingSpinner from '@/components/shared/LoadingSpinner';

export default function SubsidiaryDetailPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const { selectSubsidiary, syncLeaveTypesToOrg } = useGroup();
  const [org, setOrg] = useState<any>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orgId) return;
    const load = async () => {
      const { data: orgData } = await supabase.from('organizations').select('*').eq('id', orgId).single();
      setOrg(orgData);
      const { data: emps } = await supabase
        .from('employees')
        .select('id, first_name, last_name, employee_code, employment_status, date_of_joining, is_group_level, department:departments(name), designation:designations(title)')
        .eq('org_id', orgId)
        .eq('employment_status', 'active')
        .order('first_name');
      setEmployees(emps || []);
      setLoading(false);
    };
    load();
  }, [orgId]);

  const handleSync = async () => {
    if (!orgId) return;
    const { error } = await syncLeaveTypesToOrg(orgId);
    if (error) toast.error('Sync failed');
    else toast.success('Leave types synced!');
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/group/subsidiaries')}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            {org?.subsidiary_code && <Badge variant="outline" className="font-bold">{org.subsidiary_code}</Badge>}
            <h1 className="text-2xl font-bold text-foreground">{org?.name}</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {org?.slug} · {org?.city}, {org?.state} · {org?.status}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleSync}>
            <RefreshCw className="h-4 w-4 mr-1" /> Sync Leave Types
          </Button>
          <Button size="sm" onClick={() => { selectSubsidiary(orgId!); navigate('/dashboard'); }}>
            Switch to this org →
          </Button>
        </div>
      </div>

      <Tabs defaultValue="employees">
        <TabsList>
          <TabsTrigger value="employees">Employees ({employees.length})</TabsTrigger>
          <TabsTrigger value="overview">Overview</TabsTrigger>
        </TabsList>

        <TabsContent value="employees" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th className="p-3 font-medium">Name</th>
                      <th className="p-3 font-medium">Code</th>
                      <th className="p-3 font-medium">Department</th>
                      <th className="p-3 font-medium">Designation</th>
                      <th className="p-3 font-medium">Shared</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((e) => (
                      <tr key={e.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                        <td className="p-3 font-medium text-foreground">{e.first_name} {e.last_name}</td>
                        <td className="p-3 text-muted-foreground">{e.employee_code}</td>
                        <td className="p-3 text-muted-foreground">{e.department?.name || '—'}</td>
                        <td className="p-3 text-muted-foreground">{e.designation?.title || '—'}</td>
                        <td className="p-3">
                          {e.is_group_level && (
                            <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full">⭐ Group</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="overview" className="mt-4">
          <Card>
            <CardContent className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-foreground">{employees.length}</p>
                  <p className="text-xs text-muted-foreground">Active Employees</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-foreground">{employees.filter(e => e.is_group_level).length}</p>
                  <p className="text-xs text-muted-foreground">Shared Employees</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
