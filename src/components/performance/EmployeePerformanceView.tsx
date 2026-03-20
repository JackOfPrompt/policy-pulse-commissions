import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, Plus, Target, Pencil, Trash2, Info } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useOrg } from '@/context/OrgContext';
import { usePerformance } from '@/hooks/usePerformance';
import { supabase } from '@/lib/supabase';
import GoalModal from './GoalModal';
import ManagerReviewDrawer from './ManagerReviewDrawer';
import StarRating from './StarRating';
import { toast } from 'sonner';
import EmptyState from '@/components/shared/EmptyState';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import type { Goal, PerformanceReview } from '@/types';

const STATUS_COLORS: Record<string, string> = {
  on_track: 'bg-emerald-100 text-emerald-700',
  at_risk: 'bg-amber-100 text-amber-700',
  completed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-muted text-muted-foreground',
};

const EmployeePerformanceView: React.FC = () => {
  const { orgUser, role } = useAuth();
  const { org } = useOrg();
  const perf = usePerformance();
  const isManager = role === 'manager';

  const [selectedCycleId, setSelectedCycleId] = useState<string>('__all__');
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deleteGoalId, setDeleteGoalId] = useState<string | null>(null);

  // Self review state
  const [selfRating, setSelfRating] = useState(0);
  const [selfComments, setSelfComments] = useState('');
  const [submittingSelf, setSubmittingSelf] = useState(false);

  // Manager tab
  const [directReports, setDirectReports] = useState<any[]>([]);
  const [pendingReviews, setPendingReviews] = useState<PerformanceReview[]>([]);
  const [reviewDrawerOpen, setReviewDrawerOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<PerformanceReview | null>(null);
  const [reviewGoals, setReviewGoals] = useState<Goal[]>([]);

  const myEmployeeId = orgUser?.employee_id;

  useEffect(() => {
    perf.fetchCycles();
  }, []);

  useEffect(() => {
    if (myEmployeeId) {
      perf.fetchGoals({ employeeId: myEmployeeId, cycleId: selectedCycleId === '__all__' ? undefined : selectedCycleId });
      perf.fetchReviews({ employeeId: myEmployeeId });
    }
  }, [myEmployeeId, selectedCycleId]);

  useEffect(() => {
    if (isManager && myEmployeeId && org?.id) {
      supabase
        .from('employees')
        .select('id, first_name, last_name, profile_photo_url, designations(title)')
        .eq('org_id', org.id)
        .eq('manager_id', myEmployeeId)
        .eq('employment_status', 'active')
        .then(({ data }) => setDirectReports(data || []));

      perf.fetchReviews({ reviewerId: myEmployeeId, status: 'self_submitted' })
        .then((data) => setPendingReviews(data as unknown as PerformanceReview[]));
    }
  }, [isManager, myEmployeeId, org?.id]);

  // Debounced progress update
  const handleProgressUpdate = useMemo(
    () => {
      let timer: ReturnType<typeof setTimeout>;
      return (goalId: string, progress: number) => {
        clearTimeout(timer);
        timer = setTimeout(async () => {
          await perf.updateGoalProgress(goalId, progress);
        }, 500);
      };
    },
    [perf.updateGoalProgress]
  );

  const overallProgress = perf.goals.length
    ? Math.round(
        perf.goals.reduce((sum, g) => sum + g.progress * g.weightage, 0) /
        perf.goals.reduce((sum, g) => sum + g.weightage, 0)
      )
    : 0;

  const weightageTotal = perf.goals.reduce((sum, g) => sum + g.weightage, 0);

  const myPendingSelfReview = perf.reviews.find(
    (r) => r.employee_id === myEmployeeId && r.status === 'pending'
  );
  const completedReviews = perf.reviews.filter(
    (r) => r.employee_id === myEmployeeId && r.status === 'completed'
  );

  const handleDeleteGoal = async () => {
    if (!deleteGoalId) return;
    const { error } = await perf.deleteGoal(deleteGoalId);
    if (error) toast.error('Failed to delete');
    else toast.success('Goal deleted');
    setDeleteGoalId(null);
  };

  const handleSelfSubmit = async () => {
    if (!myPendingSelfReview || !selfRating) { toast.error('Please select a rating'); return; }
    setSubmittingSelf(true);
    const { error } = await perf.submitSelfReview(myPendingSelfReview.id, selfRating, selfComments);
    setSubmittingSelf(false);
    if (error) toast.error(error.message);
    else {
      toast.success('Self review submitted');
      perf.fetchReviews({ employeeId: myEmployeeId! });
    }
  };

  const openManagerReview = async (review: PerformanceReview) => {
    setSelectedReview(review);
    // Fetch this employee's goals
    const goals = await perf.fetchGoals({ employeeId: review.employee_id });
    setReviewGoals(goals as Goal[]);
    setReviewDrawerOpen(true);
  };

  return (
    <>
      <Tabs defaultValue="goals" className="space-y-4">
        <TabsList>
          <TabsTrigger value="goals">My Goals</TabsTrigger>
          <TabsTrigger value="reviews">My Reviews</TabsTrigger>
          {isManager && <TabsTrigger value="team">My Team</TabsTrigger>}
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        {/* TAB 1: MY GOALS */}
        <TabsContent value="goals" className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h3 className="text-lg font-semibold">My Goals</h3>
            <div className="flex items-center gap-2">
              <Select value={selectedCycleId} onValueChange={setSelectedCycleId}>
                <SelectTrigger className="w-48"><SelectValue placeholder="All cycles" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All cycles</SelectItem>
                  {perf.cycles.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button size="sm" onClick={() => { setEditingGoal(null); setGoalModalOpen(true); }}>
                <Plus className="h-4 w-4 mr-1" /> Add Goal
              </Button>
            </div>
          </div>

          {perf.goals.length > 0 && (
            <Card>
              <CardContent className="pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">Overall Progress</span>
                  <span className="font-semibold">{overallProgress}%</span>
                </div>
                <Progress value={overallProgress} className="h-3" />
                {weightageTotal !== 100 && perf.goals.length > 0 && (
                  <div className="flex items-center gap-1 text-xs text-amber-600">
                    <AlertTriangle className="h-3 w-3" />
                    Goal weightages sum to {weightageTotal}% (should be 100%)
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {perf.goals.length === 0 ? (
            <EmptyState icon={Target} title="No goals yet" description="Add your first goal for this cycle." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {perf.goals.map((goal) => (
                <Card key={goal.id}>
                  <CardContent className="pt-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate">{goal.title}</p>
                        {goal.target && <p className="text-xs text-muted-foreground truncate">{goal.target}</p>}
                      </div>
                      <div className="flex items-center gap-1">
                        <Badge variant="outline" className="text-xs">{goal.weightage}%</Badge>
                        <Badge className={`text-xs ${STATUS_COLORS[goal.status]}`}>
                          {goal.status.replace('_', ' ')}
                        </Badge>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span>Progress</span>
                        <span>{goal.progress}%</span>
                      </div>
                      <Progress value={goal.progress} className="h-2" />
                    </div>
                    <input
                      type="range" min={0} max={100} step={5}
                      defaultValue={goal.progress}
                      onChange={(e) => handleProgressUpdate(goal.id, parseInt(e.target.value))}
                      className="w-full accent-primary"
                    />
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditingGoal(goal); setGoalModalOpen(true); }}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteGoalId(goal.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: MY REVIEWS */}
        <TabsContent value="reviews" className="space-y-4">
          {myPendingSelfReview && (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="pt-4 space-y-4">
                <div className="flex items-center gap-2 text-primary">
                  <Info className="h-4 w-4" />
                  <span className="text-sm font-medium">Your manager has initiated a performance review. Please complete your self-assessment.</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-medium mb-1">Self Rating</p>
                    <StarRating value={selfRating} onChange={setSelfRating} size="lg" />
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-1">How do you rate your overall performance this period?</p>
                    <textarea
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      rows={3}
                      value={selfComments}
                      onChange={(e) => setSelfComments(e.target.value)}
                    />
                  </div>
                  <Button onClick={handleSelfSubmit} disabled={submittingSelf}>
                    {submittingSelf ? 'Submitting...' : 'Submit Self Review'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {completedReviews.length === 0 && !myPendingSelfReview && (
            <EmptyState icon={Target} title="No reviews yet" description="Reviews will appear here once your manager initiates one." />
          )}

          {completedReviews.map((r) => (
            <Card key={r.id}>
              <CardContent className="pt-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{r.cycle?.name || 'Review'}</p>
                  <StarRating value={r.final_rating || 0} readonly size="md" />
                </div>
                <p className="text-xs text-muted-foreground">Reviewed by: {r.reviewer?.first_name} {r.reviewer?.last_name}</p>
                {r.strengths && <p className="text-sm"><span className="font-medium">Strengths:</span> {r.strengths}</p>}
                {r.improvement_areas && <p className="text-sm"><span className="font-medium">Areas for improvement:</span> {r.improvement_areas}</p>}
                {r.completed_at && <p className="text-xs text-muted-foreground">Completed: {new Date(r.completed_at).toLocaleDateString()}</p>}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* TAB 3: MY TEAM (managers only) */}
        {isManager && (
          <TabsContent value="team" className="space-y-6">
            <h3 className="text-lg font-semibold">Direct Reports</h3>
            {directReports.length === 0 ? (
              <EmptyState icon={Target} title="No direct reports" description="Employees assigned to you will appear here." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {directReports.map((emp) => (
                  <Card key={emp.id}>
                    <CardContent className="pt-4 flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                          {emp.first_name?.[0]}{emp.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">{emp.first_name} {emp.last_name}</p>
                        <p className="text-xs text-muted-foreground">{emp.designations?.title || ''}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {pendingReviews.length > 0 && (
              <>
                <h3 className="text-lg font-semibold">Reviews to Complete</h3>
                <div className="space-y-3">
                  {pendingReviews.map((r) => (
                    <Card key={r.id}>
                      <CardContent className="pt-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                              {r.employee?.first_name?.[0]}{r.employee?.last_name?.[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">{r.employee?.first_name} {r.employee?.last_name}</p>
                            <Badge variant="outline" className="text-xs">Self review submitted</Badge>
                          </div>
                        </div>
                        <Button size="sm" onClick={() => openManagerReview(r)}>Complete Review</Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </TabsContent>
        )}

        {/* TAB 4: HISTORY */}
        <TabsContent value="history" className="space-y-4">
          <h3 className="text-lg font-semibold">Review History</h3>
          {perf.reviews.filter(r => r.employee_id === myEmployeeId).length === 0 ? (
            <EmptyState icon={Target} title="No history" description="Your past reviews will appear here." />
          ) : (
            perf.reviews
              .filter(r => r.employee_id === myEmployeeId)
              .map((r) => (
                <Card key={r.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{r.cycle?.name || 'Review'}</p>
                        <p className="text-xs text-muted-foreground capitalize">{r.status.replace('_', ' ')}</p>
                      </div>
                      {r.final_rating && <StarRating value={r.final_rating} readonly size="sm" />}
                    </div>
                  </CardContent>
                </Card>
              ))
          )}
        </TabsContent>
      </Tabs>

      <GoalModal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        goal={editingGoal}
        cycles={perf.cycles}
        employeeId={myEmployeeId || ''}
        onSave={perf.upsertGoal}
        onRefetch={() => perf.fetchGoals({ employeeId: myEmployeeId!, cycleId: selectedCycleId === '__all__' ? undefined : selectedCycleId })}
      />

      <ManagerReviewDrawer
        open={reviewDrawerOpen}
        onClose={() => setReviewDrawerOpen(false)}
        review={selectedReview}
        goals={reviewGoals}
        onSubmit={perf.submitManagerReview}
        onRefetch={() => {
          perf.fetchReviews({ reviewerId: myEmployeeId!, status: 'self_submitted' })
            .then((data) => setPendingReviews(data as unknown as PerformanceReview[]));
        }}
      />

      <ConfirmDialog
        open={!!deleteGoalId}
        onOpenChange={(open) => !open && setDeleteGoalId(null)}
        title="Delete Goal"
        description="Are you sure you want to delete this goal? This cannot be undone."
        onConfirm={handleDeleteGoal}
      />
    </>
  );
};

export default EmployeePerformanceView;
