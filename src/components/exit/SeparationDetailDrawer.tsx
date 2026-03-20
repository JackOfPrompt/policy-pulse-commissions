import React, { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle, Circle, Minus, AlertCircle } from 'lucide-react';
import { format, isPast, parseISO } from 'date-fns';
import { supabase } from '@/lib/supabase';
import { useOrg } from '@/context/OrgContext';
import { useExit } from '@/hooks/useExit';
import { toast } from 'sonner';
import StarRating from '@/components/performance/StarRating';
import ExitInterviewForm from './ExitInterviewForm';
import type { SeparationRequest, ExitTask, ExitInterview } from '@/types';

interface Props {
  separation: SeparationRequest | null;
  open: boolean;
  onClose: () => void;
  myEmployeeId: string;
  onComplete?: () => void;
}

const SeparationDetailDrawer: React.FC<Props> = ({ separation, open, onClose, myEmployeeId, onComplete }) => {
  const { org } = useOrg();
  const { fetchExitTasks, updateExitTask, completeSeparation, saveExitInterview } = useExit();
  const [tasks, setTasks] = useState<ExitTask[]>([]);
  const [interview, setInterview] = useState<ExitInterview | null>(null);
  const [showInterviewForm, setShowInterviewForm] = useState(false);

  useEffect(() => {
    if (separation && open) {
      loadData();
    }
  }, [separation?.id, open]);

  const loadData = async () => {
    if (!separation || !org?.id) return;
    const t = await fetchExitTasks(separation.id);
    setTasks(t);

    const { data } = await supabase
      .from('exit_interviews')
      .select('*')
      .eq('separation_id', separation.id)
      .eq('org_id', org.id)
      .maybeSingle();
    setInterview(data);
  };

  if (!separation) return null;

  const emp = separation.employee;
  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const totalCount = tasks.length;
  const allDone = totalCount > 0 && completedCount === totalCount;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleTaskStatusChange = async (taskId: string, status: ExitTask['status']) => {
    await updateExitTask(taskId, status);
    const t = await fetchExitTasks(separation.id);
    setTasks(t);
  };

  const handleComplete = async () => {
    if (!separation.employee?.id) return;
    const { error } = await completeSeparation(separation.id, separation.employee.id);
    if (error) toast.error(error.message);
    else {
      toast.success('Exit process completed. Employee status updated to Resigned.');
      onComplete?.();
      onClose();
    }
  };

  const handleSaveInterview = async (data: Partial<ExitInterview>) => {
    const { error } = await saveExitInterview({
      ...data,
      employee_id: separation.employee_id,
      separation_id: separation.id,
      interviewed_by: myEmployeeId,
    });
    if (error) toast.error(error.message);
    else {
      toast.success('Exit interview recorded');
      setShowInterviewForm(false);
      loadData();
    }
  };

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Separation Details</SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-6">
          {/* Employee header */}
          {emp && (
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarFallback className="bg-primary/10 text-primary">
                  {emp.first_name?.[0]}{emp.last_name?.[0]}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold">{emp.first_name} {emp.last_name}</p>
                <p className="text-sm text-muted-foreground">
                  {emp.employee_code}
                  {(emp as any).departments?.name && ` · ${(emp as any).departments.name}`}
                  {(emp as any).designations?.title && ` · ${(emp as any).designations.title}`}
                </p>
              </div>
              <Badge className="ml-auto capitalize">{separation.separation_type}</Badge>
              <Badge variant="outline" className="capitalize">{separation.status}</Badge>
            </div>
          )}

          {/* Dates info */}
          <div className="grid grid-cols-2 gap-3 text-sm rounded-lg bg-muted/50 p-4">
            <div>
              <span className="text-muted-foreground">Requested</span>
              <p className="font-medium">{format(new Date(separation.requested_date), 'PPP')}</p>
            </div>
            {separation.last_working_day && (
              <div>
                <span className="text-muted-foreground">Last Working Day</span>
                <p className="font-medium text-primary">{format(new Date(separation.last_working_day), 'PPP')}</p>
              </div>
            )}
          </div>

          {/* Exit Checklist */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold">Exit Checklist</h3>
              <span className="text-sm text-muted-foreground">{completedCount} of {totalCount} completed</span>
            </div>
            <Progress value={progressPercent} className="mb-4" />

            {allDone && separation.status === 'approved' && (
              <div className="mb-4 rounded-lg bg-success/10 p-3 text-sm text-success flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                All tasks complete! You can now finalize this separation.
              </div>
            )}

            <div className="space-y-2">
              {tasks.map(task => {
                const isOverdue = task.due_date && task.status === 'pending' && isPast(parseISO(task.due_date));
                return (
                  <div key={task.id} className="flex items-center gap-3 rounded-lg border p-3">
                    {task.status === 'completed' ? (
                      <CheckCircle className="h-5 w-5 text-success shrink-0" />
                    ) : task.status === 'skipped' ? (
                      <Minus className="h-5 w-5 text-muted-foreground shrink-0" />
                    ) : (
                      <Circle className="h-5 w-5 text-warning shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${task.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}>
                        {task.title}
                      </p>
                      {task.due_date && (
                        <p className={`text-xs ${isOverdue ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                          {isOverdue && <AlertCircle className="inline h-3 w-3 mr-1" />}
                          Due: {format(new Date(task.due_date), 'MMM d')}
                        </p>
                      )}
                    </div>
                    {separation.status === 'approved' && (
                      <Select
                        value={task.status}
                        onValueChange={(v) => handleTaskStatusChange(task.id, v as ExitTask['status'])}
                      >
                        <SelectTrigger className="w-28 h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="completed">Complete</SelectItem>
                          <SelectItem value="skipped">Skip</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                );
              })}
            </div>

            {allDone && separation.status === 'approved' && (
              <Button className="mt-4 w-full" onClick={handleComplete}>
                Mark Separation Complete
              </Button>
            )}
          </div>

          {/* Exit Interview */}
          <div>
            <h3 className="font-semibold mb-3">Exit Interview</h3>
            {interview ? (
              <div className="rounded-lg bg-muted/50 p-4 space-y-3 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div><span className="text-muted-foreground">Date</span><p>{interview.interview_date ? format(new Date(interview.interview_date), 'PPP') : 'N/A'}</p></div>
                  <div><span className="text-muted-foreground">Reason</span><p>{interview.reason_for_leaving || 'N/A'}</p></div>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {[
                    { label: 'Satisfaction', value: interview.job_satisfaction },
                    { label: 'Manager', value: interview.manager_rating },
                    { label: 'Environment', value: interview.work_env_rating },
                    { label: 'Compensation', value: interview.compensation_rating },
                    { label: 'Growth', value: interview.growth_rating },
                  ].map(r => (
                    <div key={r.label} className="text-center">
                      <span className="text-xs text-muted-foreground">{r.label}</span>
                      <p className="font-semibold">{r.value || '-'}/5</p>
                    </div>
                  ))}
                </div>
                {interview.detailed_feedback && (
                  <div><span className="text-muted-foreground">Feedback</span><p>{interview.detailed_feedback}</p></div>
                )}
              </div>
            ) : showInterviewForm ? (
              <ExitInterviewForm
                onSave={handleSaveInterview}
                onCancel={() => setShowInterviewForm(false)}
              />
            ) : (
              <div className="text-center py-4">
                <p className="text-sm text-muted-foreground mb-2">Exit interview not conducted</p>
                <Button variant="outline" size="sm" onClick={() => setShowInterviewForm(true)}>
                  Record Interview
                </Button>
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default SeparationDetailDrawer;
