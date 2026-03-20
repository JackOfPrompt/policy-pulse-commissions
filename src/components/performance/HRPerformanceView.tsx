import React, { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Plus, BarChart3, Target, ClipboardCheck, Calendar, Search, Trash2, Pencil } from 'lucide-react';
import { usePerformance } from '@/hooks/usePerformance';
import { useAuth } from '@/context/AuthContext';
import GoalModal from './GoalModal';
import StarRating from './StarRating';
import { toast } from 'sonner';
import EmptyState from '@/components/shared/EmptyState';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import type { PerformanceCycle, Goal } from '@/types';

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-700',
  closed: 'bg-muted text-muted-foreground',
  archived: 'bg-amber-100 text-amber-700',
};

const GOAL_STATUS_COLORS: Record<string, string> = {
  on_track: 'bg-emerald-100 text-emerald-700',
  at_risk: 'bg-amber-100 text-amber-700',
  completed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-muted text-muted-foreground',
};

const HRPerformanceView: React.FC = () => {
  const perf = usePerformance();
  const { orgUser } = useAuth();

  const [selectedCycleId, setSelectedCycleId] = useState<string>('__all__');
  const [stats, setStats] = useState<any>(null);

  // Goals tab
  const [goalSearch, setGoalSearch] = useState('');
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [goalEmployeeId, setGoalEmployeeId] = useState('');
  const [deleteGoalId, setDeleteGoalId] = useState<string | null>(null);

  // Cycles tab
  const [cycleModalOpen, setCycleModalOpen] = useState(false);
  const [editingCycle, setEditingCycle] = useState<PerformanceCycle | null>(null);
  const [cycleName, setCycleName] = useState('');
  const [cycleStart, setCycleStart] = useState('');
  const [cycleEnd, setCycleEnd] = useState('');
  const [closeCycleId, setCloseCycleId] = useState<string | null>(null);

  // Initiate reviews
  const [initiatingCycleId, setInitiatingCycleId] = useState<string | null>(null);

  useEffect(() => {
    perf.fetchCycles();
    perf.fetchGoals();
    perf.fetchReviews();
  }, []);

  useEffect(() => {
    perf.getPerformanceStats(selectedCycleId === '__all__' ? undefined : selectedCycleId).then(setStats);
  }, [selectedCycleId]);

  const maxCount = stats?.rating_distribution
    ? Math.max(...stats.rating_distribution.map((r: any) => r.count), 1)
    : 1;

  const handleSaveCycle = async () => {
    if (!cycleName || !cycleStart || !cycleEnd) { toast.error('All fields required'); return; }
    if (new Date(cycleEnd) <= new Date(cycleStart)) { toast.error('End date must be after start date'); return; }
    const { error } = await perf.upsertCycle({
      id: editingCycle?.id,
      name: cycleName, start_date: cycleStart, end_date: cycleEnd, status: 'active',
    });
    if (error) toast.error(error.message);
    else {
      toast.success(editingCycle ? 'Cycle updated' : 'Cycle created');
      setCycleModalOpen(false);
    }
  };

  const handleCloseCycle = async () => {
    if (!closeCycleId) return;
    const { error } = await perf.closeCycle(closeCycleId);
    if (error) toast.error(error.message);
    else toast.success('Cycle closed');
    setCloseCycleId(null);
  };

  const handleInitiateReviews = async () => {
    if (!initiatingCycleId) return;
    const { error, count } = await perf.initiateReviews(initiatingCycleId);
    if (error) toast.error(error.message);
    else toast.success(`Reviews initiated for ${count} employees`);
    setInitiatingCycleId(null);
    perf.fetchReviews();
  };

  const handleDeleteGoal = async () => {
    if (!deleteGoalId) return;
    const { error } = await perf.deleteGoal(deleteGoalId);
    if (error) toast.error('Failed to delete');
    else toast.success('Goal deleted');
    setDeleteGoalId(null);
  };

  const filteredGoals = perf.goals.filter(g => {
    if (goalSearch) {
      const search = goalSearch.toLowerCase();
      const name = `${g.employee?.first_name} ${g.employee?.last_name}`.toLowerCase();
      return g.title.toLowerCase().includes(search) || name.includes(search);
    }
    return true;
  });

  return (
    <>
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
          <TabsTrigger value="reviews">Reviews</TabsTrigger>
          <TabsTrigger value="cycles">Cycles</TabsTrigger>
        </TabsList>

        {/* OVERVIEW */}
        <TabsContent value="overview" className="space-y-6">
          <Select value={selectedCycleId} onValueChange={setSelectedCycleId}>
            <SelectTrigger className="w-56"><SelectValue placeholder="All cycles" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All cycles</SelectItem>
              {perf.cycles.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card><CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold">{stats?.total_reviews || 0}</p>
              <p className="text-xs text-muted-foreground">Total Reviews</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold text-emerald-600">{stats?.completed || 0}</p>
              <p className="text-xs text-muted-foreground">Completed</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold text-amber-600">{stats?.pending || 0}</p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold">{stats?.average_rating || 0} ⭐</p>
              <p className="text-xs text-muted-foreground">Avg Rating</p>
            </CardContent></Card>
          </div>

          {stats?.rating_distribution && (
            <Card>
              <CardHeader><CardTitle className="text-base">Rating Distribution</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {stats.rating_distribution.map((r: any) => (
                  <div key={r.rating} className="flex items-center gap-3">
                    <span className="w-8 text-sm">{r.rating}★</span>
                    <div className="flex-1 bg-muted rounded-full h-4">
                      <div
                        className="bg-primary h-4 rounded-full transition-all"
                        style={{ width: maxCount ? `${(r.count / maxCount) * 100}%` : '0%' }}
                      />
                    </div>
                    <span className="w-8 text-sm text-right">{r.count}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* GOALS */}
        <TabsContent value="goals" className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search goals..." className="pl-9" value={goalSearch} onChange={(e) => setGoalSearch(e.target.value)} />
            </div>
            <Button size="sm" onClick={() => { setEditingGoal(null); setGoalEmployeeId(''); setGoalModalOpen(true); }}>
              <Plus className="h-4 w-4 mr-1" /> Add Goal
            </Button>
          </div>

          {filteredGoals.length === 0 ? (
            <EmptyState icon={Target} title="No goals found" description="Create goals for employees." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-2 font-medium">Employee</th>
                    <th className="pb-2 font-medium">Goal</th>
                    <th className="pb-2 font-medium">Cycle</th>
                    <th className="pb-2 font-medium">Wt.</th>
                    <th className="pb-2 font-medium">Progress</th>
                    <th className="pb-2 font-medium">Status</th>
                    <th className="pb-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGoals.map(g => (
                    <tr key={g.id} className="border-b">
                      <td className="py-2">{g.employee?.first_name} {g.employee?.last_name}</td>
                      <td className="py-2 max-w-[200px] truncate">{g.title}</td>
                      <td className="py-2 text-xs">{(g.cycle as any)?.name || '—'}</td>
                      <td className="py-2">{g.weightage}%</td>
                      <td className="py-2">{g.progress}%</td>
                      <td className="py-2">
                        <Badge className={`text-xs ${GOAL_STATUS_COLORS[g.status]}`}>{g.status.replace('_', ' ')}</Badge>
                      </td>
                      <td className="py-2">
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditingGoal(g); setGoalEmployeeId(g.employee_id); setGoalModalOpen(true); }}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteGoalId(g.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        {/* REVIEWS */}
        <TabsContent value="reviews" className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h3 className="text-lg font-semibold">Performance Reviews</h3>
            <Select value="" onValueChange={(v) => setInitiatingCycleId(v)}>
              <SelectTrigger className="w-56"><SelectValue placeholder="Initiate Review Cycle" /></SelectTrigger>
              <SelectContent>
                {perf.cycles.filter(c => c.status === 'active').map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {perf.reviews.length === 0 ? (
            <EmptyState icon={ClipboardCheck} title="No reviews" description="Initiate a review cycle to get started." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-2 font-medium">Employee</th>
                    <th className="pb-2 font-medium">Reviewer</th>
                    <th className="pb-2 font-medium">Type</th>
                    <th className="pb-2 font-medium">Self</th>
                    <th className="pb-2 font-medium">Manager</th>
                    <th className="pb-2 font-medium">Final</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {perf.reviews.map(r => (
                    <tr key={r.id} className="border-b">
                      <td className="py-2">{r.employee?.first_name} {r.employee?.last_name}</td>
                      <td className="py-2">{r.reviewer?.first_name} {r.reviewer?.last_name}</td>
                      <td className="py-2 capitalize">{r.review_type}</td>
                      <td className="py-2">{r.self_rating ? `${r.self_rating}★` : '—'}</td>
                      <td className="py-2">{r.manager_rating ? `${r.manager_rating}★` : '—'}</td>
                      <td className="py-2">{r.final_rating ? `${r.final_rating}★` : '—'}</td>
                      <td className="py-2">
                        <Badge variant="outline" className="text-xs capitalize">{r.status.replace('_', ' ')}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        {/* CYCLES */}
        <TabsContent value="cycles" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Performance Cycles</h3>
            <Button size="sm" onClick={() => { setEditingCycle(null); setCycleName(''); setCycleStart(''); setCycleEnd(''); setCycleModalOpen(true); }}>
              <Plus className="h-4 w-4 mr-1" /> Add Cycle
            </Button>
          </div>

          {perf.cycles.length === 0 ? (
            <EmptyState icon={Calendar} title="No cycles" description="Create your first performance cycle." />
          ) : (
            <div className="space-y-3">
              {perf.cycles.map(c => (
                <Card key={c.id}>
                  <CardContent className="pt-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(c.start_date).toLocaleDateString()} – {new Date(c.end_date).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`text-xs capitalize ${STATUS_COLORS[c.status]}`}>{c.status}</Badge>
                      {c.status === 'active' && (
                        <>
                          <Button variant="outline" size="sm" onClick={() => {
                            setEditingCycle(c); setCycleName(c.name); setCycleStart(c.start_date); setCycleEnd(c.end_date); setCycleModalOpen(true);
                          }}>Edit</Button>
                          <Button variant="destructive" size="sm" onClick={() => setCloseCycleId(c.id)}>Close</Button>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Cycle Modal */}
      <Dialog open={cycleModalOpen} onOpenChange={(o) => !o && setCycleModalOpen(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCycle ? 'Edit Cycle' : 'Add Performance Cycle'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Cycle Name *</Label>
              <Input value={cycleName} onChange={(e) => setCycleName(e.target.value)} placeholder="e.g. H1 2026" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Start Date *</Label>
                <Input type="date" value={cycleStart} onChange={(e) => setCycleStart(e.target.value)} />
              </div>
              <div>
                <Label>End Date *</Label>
                <Input type="date" value={cycleEnd} onChange={(e) => setCycleEnd(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCycleModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveCycle}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <GoalModal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        goal={editingGoal}
        cycles={perf.cycles}
        employeeId={goalEmployeeId || orgUser?.employee_id || ''}
        onSave={perf.upsertGoal}
        onRefetch={() => perf.fetchGoals()}
      />

      <ConfirmDialog
        open={!!deleteGoalId}
        onOpenChange={(open) => !open && setDeleteGoalId(null)}
        title="Delete Goal"
        description="Are you sure you want to delete this goal?"
        onConfirm={handleDeleteGoal}
      />

      <ConfirmDialog
        open={!!closeCycleId}
        onOpenChange={(open) => !open && setCloseCycleId(null)}
        title="Close Cycle"
        description="Closing a cycle will prevent new reviews from being initiated. Existing reviews can still be completed."
        onConfirm={handleCloseCycle}
      />

      <ConfirmDialog
        open={!!initiatingCycleId}
        onOpenChange={(open) => !open && setInitiatingCycleId(null)}
        title="Initiate Reviews"
        description="This will create manager reviews for all active employees who have a manager assigned."
        onConfirm={handleInitiateReviews}
      />
    </>
  );
};

export default HRPerformanceView;
