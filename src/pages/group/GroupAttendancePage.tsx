import React, { useEffect, useState } from 'react';
import { Calendar, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { useGroup } from '@/hooks/useGroup';
import LoadingSpinner from '@/components/shared/LoadingSpinner';

export default function GroupAttendancePage() {
  const { fetchGroupAttendanceReport } = useGroup();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [report, setReport] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const data = await fetchGroupAttendanceReport(date);
      setReport(data);
      setLoading(false);
    };
    load();
  }, [date, fetchGroupAttendanceReport]);

  const totals = report.reduce(
    (acc, r) => ({
      total: acc.total + Number(r.total_active || 0),
      present: acc.present + Number(r.present || 0),
      late: acc.late + Number(r.late || 0),
      absent: acc.absent + Number(r.absent || 0),
      on_leave: acc.on_leave + Number(r.on_leave || 0),
      not_marked: acc.not_marked + Number(r.not_marked || 0),
    }),
    { total: 0, present: 0, late: 0, absent: 0, on_leave: 0, not_marked: 0 }
  );
  const totalPct = totals.total > 0 ? Math.round(((totals.present + totals.late) / totals.total) * 100) : 0;

  const getColor = (pct: number) => pct >= 90 ? 'text-emerald-600' : pct >= 75 ? 'text-amber-600' : 'text-destructive';

  const handleExportCSV = () => {
    const headers = 'Company,Code,Total,Present,Late,Absent,On Leave,Unmarked,Att%\n';
    const rows = report.map((r: any) =>
      `${r.org_name},${r.subsidiary_code},${r.total_active},${r.present},${r.late},${r.absent},${r.on_leave},${r.not_marked},${r.attendance_pct}%`
    ).join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `group-attendance-${date}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Group Attendance</h1>
          <p className="text-sm text-muted-foreground">Daily comparison across all subsidiaries</p>
        </div>
        <div className="flex items-center gap-3">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-auto" />
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            <Download className="h-4 w-4 mr-1" /> Export CSV
          </Button>
        </div>
      </div>

      {loading ? <LoadingSpinner /> : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="p-3 font-medium">Company</th>
                    <th className="p-3 font-medium text-right">Total</th>
                    <th className="p-3 font-medium text-right">Present</th>
                    <th className="p-3 font-medium text-right">Late</th>
                    <th className="p-3 font-medium text-right">Absent</th>
                    <th className="p-3 font-medium text-right">Leave</th>
                    <th className="p-3 font-medium text-right">Unmarked</th>
                    <th className="p-3 font-medium text-right">Att%</th>
                    <th className="p-3 font-medium w-32"></th>
                  </tr>
                </thead>
                <tbody>
                  {report.map((r: any) => {
                    const pct = Number(r.attendance_pct || 0);
                    return (
                      <tr key={r.org_id} className="border-b border-border last:border-0 hover:bg-muted/50">
                        <td className="p-3 font-medium text-foreground">
                          {r.org_name} <span className="text-xs text-muted-foreground">[{r.subsidiary_code}]</span>
                        </td>
                        <td className="p-3 text-right">{r.total_active}</td>
                        <td className="p-3 text-right text-emerald-600 font-medium">{r.present}</td>
                        <td className="p-3 text-right text-amber-600">{r.late}</td>
                        <td className="p-3 text-right text-destructive">{r.absent}</td>
                        <td className="p-3 text-right">{r.on_leave}</td>
                        <td className="p-3 text-right text-muted-foreground">{r.not_marked}</td>
                        <td className={`p-3 text-right font-bold ${getColor(pct)}`}>{pct}%</td>
                        <td className="p-3">
                          <Progress value={pct} className="h-2" />
                        </td>
                      </tr>
                    );
                  })}
                  {report.length > 0 && (
                    <tr className="bg-muted/30 font-semibold">
                      <td className="p-3 text-foreground">GROUP TOTAL</td>
                      <td className="p-3 text-right">{totals.total}</td>
                      <td className="p-3 text-right text-emerald-600">{totals.present}</td>
                      <td className="p-3 text-right text-amber-600">{totals.late}</td>
                      <td className="p-3 text-right text-destructive">{totals.absent}</td>
                      <td className="p-3 text-right">{totals.on_leave}</td>
                      <td className="p-3 text-right text-muted-foreground">{totals.not_marked}</td>
                      <td className={`p-3 text-right font-bold ${getColor(totalPct)}`}>{totalPct}%</td>
                      <td className="p-3"><Progress value={totalPct} className="h-2" /></td>
                    </tr>
                  )}
                  {report.length === 0 && (
                    <tr><td colSpan={9} className="p-6 text-center text-muted-foreground">No attendance data for this date</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
