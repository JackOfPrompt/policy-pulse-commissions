import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useOrg } from '@/context/OrgContext';
import { PerformanceCycle, Goal, PerformanceReview, GoalStatus, ReviewStatus } from '@/types';

export function usePerformance() {
  const { org } = useOrg();
  const [cycles, setCycles] = useState<PerformanceCycle[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [reviews, setReviews] = useState<PerformanceReview[]>([]);
  const [loading, setLoading] = useState(false);

  // ── Cycles ─────────────────────────────────────────────────
  const fetchCycles = useCallback(async () => {
    if (!org?.id) return [];
    const { data } = await supabase
      .from('performance_cycles')
      .select('*')
      .eq('org_id', org.id)
      .order('start_date', { ascending: false });
    setCycles((data || []) as unknown as PerformanceCycle[]);
    return (data || []) as unknown as PerformanceCycle[];
  }, [org]);

  const upsertCycle = useCallback(async (cycle: Partial<PerformanceCycle>) => {
    if (!org?.id) return { data: null, error: { message: 'No org' } };
    const { data, error } = await supabase
      .from('performance_cycles')
      .upsert({ org_id: org.id, ...cycle } as any)
      .select()
      .single();
    if (!error) await fetchCycles();
    return { data, error };
  }, [org, fetchCycles]);

  const closeCycle = useCallback(async (cycleId: string) => {
    if (!org?.id) return { data: null, error: { message: 'No org' } };
    const { data, error } = await supabase
      .from('performance_cycles')
      .update({ status: 'closed' })
      .eq('id', cycleId)
      .eq('org_id', org.id)
      .select()
      .single();
    if (!error) await fetchCycles();
    return { data, error };
  }, [org, fetchCycles]);

  // ── Goals ──────────────────────────────────────────────────
  const fetchGoals = useCallback(async (filters?: {
    employeeId?: string;
    cycleId?: string;
    status?: GoalStatus;
  }) => {
    if (!org?.id) return [];
    setLoading(true);
    let query = supabase
      .from('goals')
      .select(`
        *,
        employee:employees!employee_id(
          id, first_name, last_name, employee_code, profile_photo_url
        ),
        cycle:performance_cycles(name, status)
      `)
      .eq('org_id', org.id)
      .order('created_at', { ascending: false });

    if (filters?.employeeId) query = query.eq('employee_id', filters.employeeId);
    if (filters?.cycleId) query = query.eq('cycle_id', filters.cycleId);
    if (filters?.status) query = query.eq('status', filters.status);

    const { data } = await query;
    setGoals((data || []) as unknown as Goal[]);
    setLoading(false);
    return (data || []) as unknown as Goal[];
  }, [org]);

  const upsertGoal = useCallback(async (goal: Partial<Goal>) => {
    if (!org?.id) return { data: null, error: { message: 'No org' } };
    const { data, error } = await supabase
      .from('goals')
      .upsert({ org_id: org.id, ...goal } as any)
      .select(`
        *,
        employee:employees!employee_id(
          id, first_name, last_name, employee_code, profile_photo_url
        )
      `)
      .single();
    if (!error) {
      const typedData = data as unknown as Goal;
      setGoals(prev => {
        const idx = prev.findIndex(g => g.id === typedData.id);
        return idx >= 0 ? prev.map(g => g.id === typedData.id ? typedData : g) : [typedData, ...prev];
      });
    }
    return { data, error };
  }, [org]);

  const updateGoalProgress = useCallback(async (
    goalId: string,
    progress: number,
    status?: GoalStatus
  ) => {
    if (!org?.id) return { data: null, error: { message: 'No org' } };
    const update: Record<string, unknown> = { progress };
    if (status) update.status = status;
    else if (progress === 100) update.status = 'completed';
    else if (progress >= 50) update.status = 'on_track';

    const { data, error } = await supabase
      .from('goals')
      .update(update)
      .eq('id', goalId)
      .eq('org_id', org.id)
      .select()
      .single();

    if (!error) setGoals(prev => prev.map(g => g.id === goalId ? { ...g, ...data } as Goal : g));
    return { data, error };
  }, [org]);

  const deleteGoal = useCallback(async (goalId: string) => {
    if (!org?.id) return { error: { message: 'No org' } };
    const { error } = await supabase
      .from('goals')
      .delete()
      .eq('id', goalId)
      .eq('org_id', org.id);
    if (!error) setGoals(prev => prev.filter(g => g.id !== goalId));
    return { error };
  }, [org]);

  // ── Reviews ────────────────────────────────────────────────
  const fetchReviews = useCallback(async (filters?: {
    employeeId?: string;
    reviewerId?: string;
    cycleId?: string;
    status?: ReviewStatus;
  }) => {
    if (!org?.id) return [];
    setLoading(true);
    let query = supabase
      .from('performance_reviews')
      .select(`
        *,
        employee:employees!employee_id(
          id, first_name, last_name, employee_code, profile_photo_url,
          departments(name), designations(title)
        ),
        reviewer:employees!reviewer_id(id, first_name, last_name),
        cycle:performance_cycles(name, status)
      `)
      .eq('org_id', org.id)
      .order('created_at', { ascending: false });

    if (filters?.employeeId) query = query.eq('employee_id', filters.employeeId);
    if (filters?.reviewerId) query = query.eq('reviewer_id', filters.reviewerId);
    if (filters?.cycleId) query = query.eq('cycle_id', filters.cycleId);
    if (filters?.status) query = query.eq('status', filters.status);

    const { data } = await query;
    setReviews((data || []) as unknown as PerformanceReview[]);
    setLoading(false);
    return (data || []) as unknown as PerformanceReview[];
  }, [org]);

  const submitSelfReview = useCallback(async (
    reviewId: string,
    selfRating: number,
    selfComments: string
  ) => {
    if (!org?.id) return { data: null, error: { message: 'No org' } };
    const { data, error } = await supabase
      .from('performance_reviews')
      .update({
        self_rating: selfRating,
        self_comments: selfComments,
        status: 'self_submitted',
      })
      .eq('id', reviewId)
      .eq('org_id', org.id)
      .select()
      .single();
    if (!error) setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, ...data } as PerformanceReview : r));
    return { data, error };
  }, [org]);

  const submitManagerReview = useCallback(async (
    reviewId: string,
    managerRating: number,
    managerComments: string,
    strengths: string,
    improvementAreas: string,
    finalRating: number
  ) => {
    if (!org?.id) return { data: null, error: { message: 'No org' } };
    const { data, error } = await supabase
      .from('performance_reviews')
      .update({
        manager_rating: managerRating,
        manager_comments: managerComments,
        strengths,
        improvement_areas: improvementAreas,
        final_rating: finalRating,
        status: 'completed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', reviewId)
      .eq('org_id', org.id)
      .select()
      .single();
    if (!error) setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, ...data } as PerformanceReview : r));
    return { data, error };
  }, [org]);

  // ── Bulk: initiate reviews for all employees in a cycle ────
  const initiateReviews = useCallback(async (cycleId: string) => {
    if (!org?.id) return { error: { message: 'No org' }, count: 0 };
    // Fetch all active employees
    const { data: employees } = await supabase
      .from('employees')
      .select('id, manager_id')
      .eq('org_id', org.id)
      .eq('employment_status', 'active');

    if (!employees?.length) return { error: { message: 'No active employees' }, count: 0 };

    // Create one review per employee (manager review type)
    const reviewRows = employees
      .filter(emp => emp.manager_id) // only employees who have a manager
      .map(emp => ({
        org_id: org.id,
        cycle_id: cycleId,
        employee_id: emp.id,
        reviewer_id: emp.manager_id,
        review_type: 'manager',
        status: 'pending',
      }));

    const { error } = await supabase
      .from('performance_reviews')
      .insert(reviewRows);

    return { error, count: reviewRows.length };
  }, [org]);

  // ── Analytics ──────────────────────────────────────────────
  const getPerformanceStats = useCallback(async (cycleId?: string) => {
    if (!org?.id) return { total_reviews: 0, completed: 0, pending: 0, average_rating: 0, rating_distribution: [] };
    let query = supabase
      .from('performance_reviews')
      .select('final_rating, status')
      .eq('org_id', org.id);
    if (cycleId) query = query.eq('cycle_id', cycleId);

    const { data } = await query;
    const completed = (data || []).filter(r => r.status === 'completed' && r.final_rating);

    return {
      total_reviews: data?.length || 0,
      completed: completed.length,
      pending: (data || []).filter(r => r.status === 'pending').length,
      average_rating: completed.length
        ? +(completed.reduce((s, r) => s + (r.final_rating || 0), 0) / completed.length).toFixed(2)
        : 0,
      rating_distribution: [1, 2, 3, 4, 5].map(r => ({
        rating: r,
        count: completed.filter(c => Math.round(c.final_rating || 0) === r).length,
      })),
    };
  }, [org]);

  return {
    cycles,
    goals,
    reviews,
    loading,
    fetchCycles,
    upsertCycle,
    closeCycle,
    fetchGoals,
    upsertGoal,
    updateGoalProgress,
    deleteGoal,
    fetchReviews,
    submitSelfReview,
    submitManagerReview,
    initiateReviews,
    getPerformanceStats,
  };
}
