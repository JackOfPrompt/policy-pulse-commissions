import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import AppShell from '@/components/layout/AppShell';
import StatusBadge from '@/components/shared/StatusBadge';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import EmptyState from '@/components/shared/EmptyState';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isWeekend } from 'date-fns';
import {
  ArrowLeft, Edit, UserX, FileText, Laptop, Calendar,
  Clock, MapPin, Phone, Mail, Building2, Briefcase,
} from 'lucide-react';

const EmployeeDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { org } = useAuth();
  const navigate = useNavigate();

  const [employee, setEmployee] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [attendanceLogs, setAttendanceLogs] = useState<any[]>([]);
  const [leaveBalances, setLeaveBalances] = useState<any[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [payslips, setPayslips] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (!id || !org?.id) return;
    fetchEmployee();
  }, [id, org?.id]);

  useEffect(() => {
    if (!id || !org?.id || !employee) return;
    if (activeTab === 'attendance') fetchAttendance();
    if (activeTab === 'leave') fetchLeave();
    if (activeTab === 'payslips') fetchPayslips();
    if (activeTab === 'assets') fetchAssets();
    if (activeTab === 'documents') fetchDocuments();
  }, [activeTab, id, employee]);

  const fetchEmployee = async () => {
    const { data, error } = await supabase
      .from('employees')
      .select(`*, departments(name), designations(title), manager:employees!employees_manager_id_fkey(first_name, last_name)`)
      .eq('id', id!)
      .single();

    if (error) {
      toast.error('Failed to load employee');
      navigate('/employees');
      return;
    }
    setEmployee(data);
    setLoading(false);
  };

  const fetchAttendance = async () => {
    const now = new Date();
    const start = format(startOfMonth(now), 'yyyy-MM-dd');
    const end = format(endOfMonth(now), 'yyyy-MM-dd');
    const { data } = await supabase
      .from('attendance_logs')
      .select('*')
      .eq('employee_id', id!)
      .gte('date', start)
      .lte('date', end)
      .order('date');
    setAttendanceLogs(data ?? []);
  };

  const fetchLeave = async () => {
    const year = new Date().getFullYear();
    const [balRes, reqRes] = await Promise.all([
      supabase.from('leave_balances')
        .select('*, leave_types(name, code)')
        .eq('employee_id', id!)
        .eq('year', year),
      supabase.from('leave_requests')
        .select('*, leave_types(name)')
        .eq('employee_id', id!)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);
    setLeaveBalances(balRes.data ?? []);
    setLeaveRequests(reqRes.data ?? []);
  };

  const fetchPayslips = async () => {
    const { data } = await supabase
      .from('payslips')
      .select('*')
      .eq('employee_id', id!)
      .order('year', { ascending: false })
      .order('month', { ascending: false })
      .limit(12);
    setPayslips(data ?? []);
  };

  const fetchAssets = async () => {
    const { data } = await supabase
      .from('asset_assignments')
      .select('*, assets(asset_code, brand, model, status, asset_types(name))')
      .eq('employee_id', id!)
      .is('returned_on', null);
    setAssets(data ?? []);
  };

  const fetchDocuments = async () => {
    const { data } = await supabase
      .from('employee_documents')
      .select('*')
      .eq('employee_id', id!)
      .order('created_at', { ascending: false });
    setDocuments(data ?? []);
  };

  if (loading) return <AppShell><LoadingSpinner /></AppShell>;
  if (!employee) return <AppShell><EmptyState title="Employee not found" /></AppShell>;

  const initials = `${employee.first_name?.[0] ?? ''}${employee.last_name?.[0] ?? ''}`.toUpperCase();

  const InfoItem = ({ label, value, icon: Icon }: { label: string; value?: string | null; icon?: any }) => (
    <div className="flex items-start gap-3 py-2">
      {Icon && <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />}
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium text-foreground">{value || '—'}</p>
      </div>
    </div>
  );

  const statusColorMap: Record<string, string> = {
    present: 'bg-success text-success-foreground',
    absent: 'bg-destructive text-destructive-foreground',
    half_day: 'bg-warning text-warning-foreground',
    late: 'bg-warning text-warning-foreground',
    on_leave: 'bg-primary/20 text-primary',
    holiday: 'bg-muted text-muted-foreground',
    weekend: 'bg-muted/50 text-muted-foreground',
  };

  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Back button */}
        <Button variant="ghost" size="sm" onClick={() => navigate('/employees')}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Employees
        </Button>

        {/* Header */}
        <div className="flex flex-col sm:flex-row gap-6 items-start">
          <Avatar className="h-20 w-20">
            <AvatarImage src={employee.profile_photo_url ?? undefined} />
            <AvatarFallback className="bg-primary/10 text-primary text-2xl">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-semibold text-foreground">
                {employee.first_name} {employee.last_name}
              </h1>
              <StatusBadge status={employee.employment_status} />
              <Badge variant="outline" className="capitalize">
                {employee.employment_type?.replace('_', ' ')}
              </Badge>
            </div>
            <p className="text-muted-foreground mt-1">
              {employee.designations?.title ?? '—'} · {employee.departments?.name ?? '—'}
            </p>
            <p className="text-sm text-muted-foreground font-mono">{employee.employee_code}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate(`/employees/add?edit=${employee.id}`)}>
              <Edit className="h-4 w-4 mr-1" /> Edit
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="leave">Leave</TabsTrigger>
            <TabsTrigger value="payslips">Payslips</TabsTrigger>
            <TabsTrigger value="assets">Assets</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview" className="mt-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader><CardTitle className="text-base">Personal Details</CardTitle></CardHeader>
                <CardContent className="space-y-1">
                  <InfoItem label="Email" value={employee.email} icon={Mail} />
                  <InfoItem label="Phone" value={employee.phone} icon={Phone} />
                  <InfoItem label="Date of Birth" value={employee.date_of_birth ? format(new Date(employee.date_of_birth), 'dd MMM yyyy') : null} icon={Calendar} />
                  <InfoItem label="Gender" value={employee.gender} />
                  <InfoItem label="Blood Group" value={employee.blood_group} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Job Details</CardTitle></CardHeader>
                <CardContent className="space-y-1">
                  <InfoItem label="Department" value={employee.departments?.name} icon={Building2} />
                  <InfoItem label="Designation" value={employee.designations?.title} icon={Briefcase} />
                  <InfoItem label="Manager" value={employee.manager ? `${employee.manager.first_name} ${employee.manager.last_name}` : null} />
                  <InfoItem label="Date of Joining" value={format(new Date(employee.date_of_joining), 'dd MMM yyyy')} icon={Calendar} />
                  <InfoItem label="Work Location" value={employee.work_location} icon={MapPin} />
                  <InfoItem label="Probation" value={employee.probation_status?.replace('_', ' ')} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Address</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-sm text-foreground">
                    {[employee.address_line1, employee.address_line2, employee.city, employee.state, employee.pincode]
                      .filter(Boolean).join(', ') || '—'}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Emergency Contact</CardTitle></CardHeader>
                <CardContent className="space-y-1">
                  <InfoItem label="Name" value={employee.emergency_contact_name} />
                  <InfoItem label="Phone" value={employee.emergency_contact_phone} icon={Phone} />
                  <InfoItem label="Relation" value={employee.emergency_contact_relation} />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Attendance */}
          <TabsContent value="attendance" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">This Month's Attendance</CardTitle>
              </CardHeader>
              <CardContent>
                {attendanceLogs.length === 0 ? (
                  <EmptyState title="No attendance records" description="No attendance data for this month." />
                ) : (
                  <div className="grid grid-cols-7 gap-1">
                    {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
                      <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">{d}</div>
                    ))}
                    {(() => {
                      const now = new Date();
                      const days = eachDayOfInterval({ start: startOfMonth(now), end: endOfMonth(now) });
                      const firstDay = days[0].getDay();
                      const cells = [];
                      for (let i = 0; i < firstDay; i++) {
                        cells.push(<div key={`empty-${i}`} />);
                      }
                      days.forEach(day => {
                        const dateStr = format(day, 'yyyy-MM-dd');
                        const log = attendanceLogs.find(l => l.date === dateStr);
                        const status = log?.status ?? (isWeekend(day) ? 'weekend' : '');
                        cells.push(
                          <div
                            key={dateStr}
                            className={`text-center text-xs py-2 rounded ${statusColorMap[status] ?? 'bg-muted/30'}`}
                            title={status || 'No data'}
                          >
                            {format(day, 'd')}
                          </div>
                        );
                      });
                      return cells;
                    })()}
                  </div>
                )}
                <div className="flex flex-wrap gap-3 mt-4 text-xs">
                  {Object.entries({ present: 'Present', absent: 'Absent', half_day: 'Half Day', late: 'Late', on_leave: 'On Leave', holiday: 'Holiday' }).map(([k, v]) => (
                    <div key={k} className="flex items-center gap-1">
                      <div className={`h-3 w-3 rounded ${statusColorMap[k]}`} />
                      <span className="text-muted-foreground">{v}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Leave */}
          <TabsContent value="leave" className="mt-6 space-y-6">
            {leaveBalances.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {leaveBalances.map((bal: any) => {
                  const pct = bal.allocated > 0 ? ((bal.used / bal.allocated) * 100) : 0;
                  return (
                    <Card key={bal.id}>
                      <CardContent className="pt-4 space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-sm">{bal.leave_types?.name ?? 'Leave'}</span>
                          <Badge variant="outline" className="font-mono text-xs">{bal.leave_types?.code}</Badge>
                        </div>
                        <Progress value={pct} className="h-2" />
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Used: {bal.used}</span>
                          <span>Balance: {bal.balance ?? (bal.allocated - bal.used)}</span>
                          <span>Total: {bal.allocated}</span>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            <Card>
              <CardHeader><CardTitle className="text-base">Leave History</CardTitle></CardHeader>
              <CardContent>
                {leaveRequests.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">No leave requests found.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Type</TableHead>
                        <TableHead>From</TableHead>
                        <TableHead>To</TableHead>
                        <TableHead>Days</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {leaveRequests.map((lr: any) => (
                        <TableRow key={lr.id}>
                          <TableCell>{lr.leave_types?.name ?? '—'}</TableCell>
                          <TableCell>{format(new Date(lr.from_date), 'dd MMM yyyy')}</TableCell>
                          <TableCell>{format(new Date(lr.to_date), 'dd MMM yyyy')}</TableCell>
                          <TableCell>{lr.days_requested}</TableCell>
                          <TableCell><StatusBadge status={lr.status} /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payslips */}
          <TabsContent value="payslips" className="mt-6">
            <Card>
              <CardHeader><CardTitle className="text-base">Payslips</CardTitle></CardHeader>
              <CardContent>
                {payslips.length === 0 ? (
                  <EmptyState title="No payslips" description="No payslips generated yet." />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Period</TableHead>
                        <TableHead>Gross</TableHead>
                        <TableHead>Deductions</TableHead>
                        <TableHead>Net</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payslips.map((ps: any) => (
                        <TableRow key={ps.id}>
                          <TableCell>{monthNames[ps.month - 1]} {ps.year}</TableCell>
                          <TableCell>₹{(ps.gross_salary ?? 0).toLocaleString('en-IN')}</TableCell>
                          <TableCell>₹{(ps.total_deductions ?? 0).toLocaleString('en-IN')}</TableCell>
                          <TableCell className="font-medium">₹{(ps.net_salary ?? 0).toLocaleString('en-IN')}</TableCell>
                          <TableCell>
                            <StatusBadge status={ps.is_published ? 'published' : 'draft'} variant={ps.is_published ? 'success' : 'neutral'} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Assets */}
          <TabsContent value="assets" className="mt-6">
            <Card>
              <CardHeader><CardTitle className="text-base">Assigned Assets</CardTitle></CardHeader>
              <CardContent>
                {assets.length === 0 ? (
                  <EmptyState title="No assets assigned" description="No assets currently assigned to this employee." />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Asset Code</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Brand / Model</TableHead>
                        <TableHead>Assigned On</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {assets.map((a: any) => (
                        <TableRow key={a.id}>
                          <TableCell className="font-mono">{a.assets?.asset_code}</TableCell>
                          <TableCell>{a.assets?.asset_types?.name ?? '—'}</TableCell>
                          <TableCell>{[a.assets?.brand, a.assets?.model].filter(Boolean).join(' ') || '—'}</TableCell>
                          <TableCell>{format(new Date(a.assigned_on), 'dd MMM yyyy')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Documents */}
          <TabsContent value="documents" className="mt-6">
            <Card>
              <CardHeader><CardTitle className="text-base">Documents</CardTitle></CardHeader>
              <CardContent>
                {documents.length === 0 ? (
                  <EmptyState title="No documents" description="No documents uploaded for this employee." />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Document</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Uploaded</TableHead>
                        <TableHead>Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {documents.map((doc: any) => (
                        <TableRow key={doc.id}>
                          <TableCell className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            {doc.file_name}
                          </TableCell>
                          <TableCell className="capitalize">{doc.document_type?.replace('_', ' ')}</TableCell>
                          <TableCell>{format(new Date(doc.created_at), 'dd MMM yyyy')}</TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm" asChild>
                              <a href={doc.s3_url} target="_blank" rel="noopener noreferrer">Download</a>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
};

export default EmployeeDetailPage;
