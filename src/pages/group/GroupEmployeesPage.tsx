import React, { useEffect, useState } from 'react';
import { Users, Search, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { useGroup } from '@/hooks/useGroup';
import LoadingSpinner from '@/components/shared/LoadingSpinner';

export default function GroupEmployeesPage() {
  const { fetchGroupEmployees, subsidiaries, fetchSubsidiaries, markEmployeeAsShared, isGroupSuperAdmin } = useGroup();
  const [employees, setEmployees] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [scope, setScope] = useState('all');
  const [showMarkShared, setShowMarkShared] = useState(false);
  const [markSearch, setMarkSearch] = useState('');
  const [markResults, setMarkResults] = useState<any[]>([]);

  useEffect(() => {
    fetchSubsidiaries();
  }, [fetchSubsidiaries]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const result = await fetchGroupEmployees(scope, search || undefined);
      setEmployees(result.employees || []);
      setTotal(result.total || 0);
      setLoading(false);
    };
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [fetchGroupEmployees, scope, search]);

  const handleMarkShared = async (employeeId: string) => {
    const { error } = await markEmployeeAsShared(employeeId);
    if (error) toast.error(typeof error === 'string' ? error : (error as any).message);
    else {
      toast.success('Employee marked as shared!');
      setShowMarkShared(false);
      // Refresh
      const result = await fetchGroupEmployees(scope, search || undefined);
      setEmployees(result.employees || []);
    }
  };

  const handleSearchForMark = async () => {
    const result = await fetchGroupEmployees('all', markSearch || undefined, 10);
    setMarkResults(result.employees || []);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Group Employees</h1>
          <p className="text-sm text-muted-foreground">All employees across the group</p>
        </div>
        {isGroupSuperAdmin && (
          <Button variant="outline" onClick={() => setShowMarkShared(true)}>
            <Star className="h-4 w-4 mr-2" /> Mark as Shared
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={scope} onValueChange={setScope}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="All companies" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Companies</SelectItem>
            <SelectItem value="shared">Shared Only</SelectItem>
            {subsidiaries.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="p-3 font-medium">Name</th>
                    <th className="p-3 font-medium">Code</th>
                    <th className="p-3 font-medium">Company</th>
                    <th className="p-3 font-medium">Department</th>
                    <th className="p-3 font-medium">Designation</th>
                    <th className="p-3 font-medium">Shared</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((e: any) => (
                    <tr key={e.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                      <td className="p-3 font-medium text-foreground">{e.first_name} {e.last_name}</td>
                      <td className="p-3 text-muted-foreground">{e.employee_code}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          {e.subsidiary_code && <Badge variant="outline" className="text-xs">{e.subsidiary_code}</Badge>}
                          <span className="text-muted-foreground">{e.org_name}</span>
                        </div>
                      </td>
                      <td className="p-3 text-muted-foreground">{e.department || '—'}</td>
                      <td className="p-3 text-muted-foreground">{e.designation || '—'}</td>
                      <td className="p-3">
                        {e.is_group_level && (
                          <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full">⭐ Group</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {employees.length === 0 && (
                    <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No employees found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Mark as Shared Modal */}
      <Dialog open={showMarkShared} onOpenChange={setShowMarkShared}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Mark Employee as Shared</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input placeholder="Search by name or code..." value={markSearch} onChange={(e) => setMarkSearch(e.target.value)} />
              <Button variant="outline" onClick={handleSearchForMark}>Search</Button>
            </div>
            <div className="max-h-60 overflow-y-auto space-y-2">
              {markResults.map((e: any) => (
                <div key={e.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="font-medium text-sm">{e.first_name} {e.last_name} ({e.employee_code})</p>
                    <p className="text-xs text-muted-foreground">{e.org_name}</p>
                  </div>
                  {e.is_group_level ? (
                    <Badge>Already shared</Badge>
                  ) : (
                    <Button size="sm" onClick={() => handleMarkShared(e.id)}>Mark Shared</Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
