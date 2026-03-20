import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/layout/PageHeader';
import StatusBadge from '@/components/shared/StatusBadge';
import EmptyState from '@/components/shared/EmptyState';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Search, Plus, Users, LayoutGrid, List, ChevronLeft, ChevronRight } from 'lucide-react';
import { EMPLOYMENT_TYPES, EMPLOYMENT_STATUSES } from '@/lib/constants';
import { format } from 'date-fns';
import type { Department, Designation } from '@/types';

interface EmployeeRow {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  employee_code: string;
  employment_status: string;
  employment_type: string;
  date_of_joining: string;
  profile_photo_url: string | null;
  department_id: string | null;
  designation_id: string | null;
  departments: { name: string } | null;
  designations: { title: string } | null;
}

const PAGE_SIZE = 20;

const EmployeesPage = () => {
  const { org } = useAuth();
  const navigate = useNavigate();

  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (!org?.id) return;
    supabase.from('departments').select('*').eq('org_id', org.id).then(({ data }) => {
      if (data) setDepartments(data as Department[]);
    });
  }, [org?.id]);

  useEffect(() => {
    if (!org?.id) return;
    fetchEmployees();
  }, [org?.id, searchTerm, departmentFilter, statusFilter, typeFilter, page]);

  const fetchEmployees = async () => {
    if (!org?.id) return;
    setLoading(true);

    let query = supabase
      .from('employees')
      .select(`
        id, first_name, last_name, email, employee_code,
        employment_status, employment_type, date_of_joining,
        profile_photo_url, department_id, designation_id,
        departments(name),
        designations(title)
      `, { count: 'exact' })
      .eq('org_id', org.id)
      .order('created_at', { ascending: false });

    if (searchTerm) {
      query = query.or(
        `first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,employee_code.ilike.%${searchTerm}%`
      );
    }
    if (departmentFilter && departmentFilter !== 'all') query = query.eq('department_id', departmentFilter);
    if (statusFilter && statusFilter !== 'all') query = query.eq('employment_status', statusFilter);
    if (typeFilter && typeFilter !== 'all') query = query.eq('employment_type', typeFilter);

    query = query.range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

    const { data, count, error } = await query;
    if (!error && data) {
      setEmployees(data as unknown as EmployeeRow[]);
      setTotalCount(count ?? 0);
    }
    setLoading(false);
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const getInitials = (first: string, last: string) =>
    `${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase();

  const renderTableView = () => (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employee</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Department</TableHead>
            <TableHead>Designation</TableHead>
            <TableHead>Joining Date</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {employees.map((emp) => (
            <TableRow
              key={emp.id}
              className="cursor-pointer hover:bg-accent/50"
              onClick={() => navigate(`/employees/${emp.id}`)}
            >
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={emp.profile_photo_url ?? undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs">
                      {getInitials(emp.first_name, emp.last_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-foreground">{emp.first_name} {emp.last_name}</p>
                    <p className="text-xs text-muted-foreground">{emp.email}</p>
                  </div>
                </div>
              </TableCell>
              <TableCell className="font-mono text-sm">{emp.employee_code}</TableCell>
              <TableCell>{emp.departments?.name ?? '—'}</TableCell>
              <TableCell>{emp.designations?.title ?? '—'}</TableCell>
              <TableCell>{format(new Date(emp.date_of_joining), 'dd MMM yyyy')}</TableCell>
              <TableCell><StatusBadge status={emp.employment_status} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  const renderCardView = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {employees.map((emp) => (
        <Card
          key={emp.id}
          className="p-4 cursor-pointer hover:shadow-md transition-shadow border-border"
          onClick={() => navigate(`/employees/${emp.id}`)}
        >
          <div className="flex flex-col items-center text-center gap-3">
            <Avatar className="h-16 w-16">
              <AvatarImage src={emp.profile_photo_url ?? undefined} />
              <AvatarFallback className="bg-primary/10 text-primary text-lg">
                {getInitials(emp.first_name, emp.last_name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-foreground">{emp.first_name} {emp.last_name}</p>
              <p className="text-sm text-muted-foreground">{emp.designations?.title ?? '—'}</p>
              <p className="text-xs text-muted-foreground">{emp.departments?.name ?? '—'}</p>
            </div>
            <StatusBadge status={emp.employment_status} />
          </div>
        </Card>
      ))}
    </div>
  );

  const renderSkeleton = () => (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-lg" />
      ))}
    </div>
  );

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-foreground">Employees</h1>
            <Badge variant="secondary" className="text-sm">{totalCount}</Badge>
          </div>
          <Button onClick={() => navigate('/employees/add')}>
            <Plus className="h-4 w-4 mr-2" /> Add Employee
          </Button>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col md:flex-row gap-3 items-start md:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search employees..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }}
              className="pl-10"
            />
          </div>

          <Select value={departmentFilter} onValueChange={(v) => { setDepartmentFilter(v); setPage(0); }}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map((d) => (
                <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(0); }}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {EMPLOYMENT_STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setPage(0); }}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {EMPLOYMENT_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex items-center gap-1 border border-border rounded-lg p-1">
            <Button
              variant={viewMode === 'table' ? 'secondary' : 'ghost'}
              size="icon"
              className="h-8 w-8"
              onClick={() => setViewMode('table')}
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === 'card' ? 'secondary' : 'ghost'}
              size="icon"
              className="h-8 w-8"
              onClick={() => setViewMode('card')}
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          renderSkeleton()
        ) : employees.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No employees found"
            description={searchTerm || departmentFilter !== 'all' || statusFilter !== 'all'
              ? "Try adjusting your search or filters."
              : "Add your first employee to get started."}
            actionLabel="Add Employee"
            onAction={() => navigate('/employees/add')}
          />
        ) : viewMode === 'table' ? (
          renderTableView()
        ) : (
          renderCardView()
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, totalCount)} of {totalCount}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span>Page {page + 1} of {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
};

export default EmployeesPage;
