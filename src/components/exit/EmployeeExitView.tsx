import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import { useExit } from '@/hooks/useExit';
import { supabase } from '@/lib/supabase';
import { useOrg } from '@/context/OrgContext';
import ResignationModal from './ResignationModal';
import { CheckCircle, Circle, Minus, Clock, FileText } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import type { SeparationRequest, ExitTask } from '@/types';

const statusColors: Record<string, string> = {
  pending: 'bg-warning/10 text-warning',
  approved: 'bg-blue-100 text-blue-700',
  rejected: 'bg-destructive/10 text-destructive',
  completed: 'bg-success/10 text-success',
};

const EmployeeExitView: React.FC = () => {
  const { orgUser } = useAuth();
  const { org } = useOrg();
  const { fetchSeparations, submitResignation, fetchExitTasks } = useExit();
  const [mySeparation, setMySeparation] = useState<SeparationRequest | null>(null);
  const [tasks, setTasks] = useState<ExitTask[]>([]);
  const [resignOpen, setResignOpen] = useState(false);
  const [noticePeriod, setNoticePeriod] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [orgUser?.employee_id]);

  const loadData = async () => {
    if (!orgUser?.employee_id || !org?.id) return;
    setLoading(false);

    const seps = await fetchSeparations({ employeeId: orgUser.employee_id });
    const active = seps.find(s => ['pending', 'approved'].includes(s.status));
    setMySeparation(active || null);

    if (active) {
      const t = await fetchExitTasks(active.id);
      setTasks(t);
    }

    // Get notice period from org settings
    const { data: settings } = await supabase
      .from('org_settings')
      .select('notice_period_days')
      .eq('org_id', org.id)
      .single();
    if (settings?.notice_period_days) setNoticePeriod(settings.notice_period_days);
  };

  if (loading) return null;

  if (!mySeparation) {
    return (
      <div className="flex items-center justify-center py-16">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center space-y-4">
            <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
            <h2 className="text-lg font-semibold text-foreground">Thinking of leaving?</h2>
            <p className="text-sm text-muted-foreground">
              Submit your resignation request here. HR will review and confirm your last working day.
            </p>
            <Button onClick={() => setResignOpen(true)}>Submit Resignation</Button>
          </CardContent>
        </Card>

        <ResignationModal
          open={resignOpen}
          onClose={() => setResignOpen(false)}
          noticePeriodDays={noticePeriod}
          onSubmit={async (date, reason) => {
            const { error } = await submitResignation(
              orgUser!.employee_id!,
              date,
              reason,
              noticePeriod
            );
            if (!error) {
              setResignOpen(false);
              loadData();
            }
            return { error };
          }}
        />
      </div>
    );
  }

  const daysRemaining = mySeparation.last_working_day
    ? differenceInDays(new Date(mySeparation.last_working_day), new Date())
    : null;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Resignation Status</h2>
            <Badge className={statusColors[mySeparation.status]}>
              {mySeparation.status}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Type</span>
              <p className="font-medium capitalize">{mySeparation.separation_type}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Requested Date</span>
              <p className="font-medium">{format(new Date(mySeparation.requested_date), 'PPP')}</p>
            </div>
            {mySeparation.last_working_day && (
              <div>
                <span className="text-muted-foreground">Last Working Day</span>
                <p className="font-medium text-primary">
                  {format(new Date(mySeparation.last_working_day), 'PPP')}
                </p>
              </div>
            )}
            {daysRemaining !== null && mySeparation.status === 'approved' && (
              <div>
                <span className="text-muted-foreground">Days Remaining</span>
                <p className={`font-bold text-lg ${daysRemaining <= 3 ? 'text-destructive' : 'text-foreground'}`}>
                  {daysRemaining}
                </p>
              </div>
            )}
          </div>

          {mySeparation.reason && (
            <div className="text-sm">
              <span className="text-muted-foreground">Reason</span>
              <p className="mt-1">{mySeparation.reason}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {tasks.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <h3 className="text-base font-semibold mb-4">Exit Checklist</h3>
            <div className="space-y-3">
              {tasks.map(task => (
                <div key={task.id} className="flex items-center gap-3 text-sm">
                  {task.status === 'completed' ? (
                    <CheckCircle className="h-5 w-5 text-success shrink-0" />
                  ) : task.status === 'skipped' ? (
                    <Minus className="h-5 w-5 text-muted-foreground shrink-0" />
                  ) : (
                    <Circle className="h-5 w-5 text-warning shrink-0" />
                  )}
                  <span className={task.status === 'completed' ? 'line-through text-muted-foreground' : ''}>
                    {task.title}
                  </span>
                  {task.due_date && (
                    <span className="ml-auto text-xs text-muted-foreground">
                      Due: {format(new Date(task.due_date), 'MMM d')}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default EmployeeExitView;
