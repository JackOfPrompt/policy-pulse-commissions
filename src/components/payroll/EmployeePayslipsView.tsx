import React, { useState, useEffect, useCallback } from 'react';
import { CalendarDays, Eye, Printer, Banknote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/context/AuthContext';
import { usePayroll } from '@/hooks/usePayroll';
import { formatINR } from '@/lib/payrollCalculator';
import type { Payslip } from '@/types';
import PayslipViewer from './PayslipViewer';
import PageHeader from '@/components/layout/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import LoadingSpinner from '@/components/shared/LoadingSpinner';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const EmployeePayslipsView: React.FC = () => {
  const { org, orgUser } = useAuth();
  const { fetchEmployeePayslips } = usePayroll();
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewingPayslip, setViewingPayslip] = useState<Payslip | null>(null);

  const now = new Date();
  const currentYear = now.getFullYear();
  const years = [currentYear, currentYear - 1, currentYear - 2];
  const [selectedYear, setSelectedYear] = useState(String(currentYear));

  useEffect(() => {
    if (!orgUser?.employee_id) return;
    setLoading(true);
    fetchEmployeePayslips(orgUser.employee_id).then(data => {
      setPayslips(data);
      setLoading(false);
    });
  }, [orgUser?.employee_id, fetchEmployeePayslips]);

  const yearPayslips = payslips.filter(p => p.year === parseInt(selectedYear));

  // Current month summary
  const currentMonthPayslip = payslips.find(
    p => p.month === now.getMonth() + 1 && p.year === currentYear
  );

  return (
    <>
      <PageHeader title="My Payslips" description="View and download your monthly payslips" />

      {/* Current month summary */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            {MONTHS[now.getMonth()]} {currentYear}
          </h3>
          {currentMonthPayslip ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">Days Present / Working</p>
                <p className="text-lg font-bold text-foreground">{currentMonthPayslip.days_present} / {currentMonthPayslip.working_days}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Gross Salary</p>
                <p className="text-lg font-bold text-foreground">{formatINR(currentMonthPayslip.gross_salary)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Deductions</p>
                <p className="text-lg font-bold text-foreground">{formatINR(currentMonthPayslip.total_deductions)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Net Pay</p>
                <p className="text-lg font-bold text-primary">{formatINR(currentMonthPayslip.net_salary)}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Payroll not processed yet for this month</p>
          )}
        </CardContent>
      </Card>

      {/* Year tabs */}
      <Tabs value={selectedYear} onValueChange={setSelectedYear}>
        <TabsList>
          {years.map(y => (
            <TabsTrigger key={y} value={String(y)}>{y}</TabsTrigger>
          ))}
        </TabsList>

        {years.map(y => (
          <TabsContent key={y} value={String(y)} className="mt-4">
            {loading ? <LoadingSpinner /> : yearPayslips.length === 0 ? (
              <EmptyState icon={Banknote} title="No payslips" description={`No payslips found for ${y}`} />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {yearPayslips.map(p => (
                  <Card key={p.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <CalendarDays className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm font-medium text-foreground">{MONTHS[p.month - 1]} {p.year}</span>
                          </div>
                          <p className="mt-2 text-2xl font-bold text-foreground">{formatINR(p.net_salary)}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Gross: {formatINR(p.gross_salary)} • Deductions: {formatINR(p.total_deductions)}
                          </p>
                        </div>
                        <Badge variant={p.is_published ? 'default' : 'secondary'}
                          className={p.is_published ? 'bg-success text-success-foreground' : ''}>
                          {p.is_published ? 'Published' : 'Processing'}
                        </Badge>
                      </div>
                      <div className="mt-4 flex gap-2">
                        <Button size="sm" variant="outline" className="flex-1" onClick={() => setViewingPayslip(p)}>
                          <Eye className="mr-1 h-3.5 w-3.5" /> View
                        </Button>
                        <Button size="sm" variant="ghost" className="flex-1" onClick={() => { setViewingPayslip(p); setTimeout(() => window.print(), 500); }}>
                          <Printer className="mr-1 h-3.5 w-3.5" /> Download
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Payslip viewer dialog */}
      {viewingPayslip && org && (
        <Dialog open={!!viewingPayslip} onOpenChange={() => setViewingPayslip(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <PayslipViewer payslip={viewingPayslip} org={org} />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};

export default EmployeePayslipsView;
