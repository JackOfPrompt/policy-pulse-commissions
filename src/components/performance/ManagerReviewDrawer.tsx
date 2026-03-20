import React, { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import StarRating from './StarRating';
import { toast } from 'sonner';
import type { PerformanceReview, Goal } from '@/types';

interface ManagerReviewDrawerProps {
  open: boolean;
  onClose: () => void;
  review: PerformanceReview | null;
  goals: Goal[];
  onSubmit: (
    reviewId: string,
    managerRating: number,
    managerComments: string,
    strengths: string,
    improvementAreas: string,
    finalRating: number
  ) => Promise<{ data: any; error: any }>;
  onRefetch: () => void;
}

const ManagerReviewDrawer: React.FC<ManagerReviewDrawerProps> = ({
  open, onClose, review, goals, onSubmit, onRefetch
}) => {
  const [managerRating, setManagerRating] = useState(0);
  const [managerComments, setManagerComments] = useState('');
  const [strengths, setStrengths] = useState('');
  const [improvementAreas, setImprovementAreas] = useState('');
  const [finalRating, setFinalRating] = useState(0);
  const [saving, setSaving] = useState(false);

  const employee = review?.employee;
  const initials = employee ? `${employee.first_name?.[0] || ''}${employee.last_name?.[0] || ''}`.toUpperCase() : 'U';

  const handleSubmit = async () => {
    if (!review) return;
    if (!managerRating || !finalRating) { toast.error('Please provide ratings'); return; }
    setSaving(true);
    const { error } = await onSubmit(review.id, managerRating, managerComments, strengths, improvementAreas, finalRating);
    setSaving(false);
    if (error) toast.error(error.message);
    else {
      toast.success('Review submitted');
      onClose();
      onRefetch();
    }
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Manager Review</SheetTitle>
        </SheetHeader>

        {review && (
          <div className="space-y-6 mt-4">
            {/* Employee info */}
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary text-primary-foreground text-sm">{initials}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium text-foreground">{employee?.first_name} {employee?.last_name}</p>
                <p className="text-xs text-muted-foreground">{employee?.employee_code}</p>
              </div>
            </div>

            {/* Self assessment (read-only) */}
            {review.self_rating && (
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="pt-4 space-y-2">
                  <p className="text-sm font-medium text-primary">Self Assessment</p>
                  <StarRating value={review.self_rating} readonly size="sm" />
                  {review.self_comments && (
                    <p className="text-sm text-muted-foreground">{review.self_comments}</p>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Employee goals */}
            {goals.length > 0 && (
              <div className="space-y-2">
                <Label>Employee Goals</Label>
                {goals.map(g => (
                  <div key={g.id} className="flex items-center gap-3 p-2 rounded-lg border">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{g.title}</p>
                      <Progress value={g.progress} className="h-1.5 mt-1" />
                    </div>
                    <span className="text-xs text-muted-foreground">{g.progress}%</span>
                  </div>
                ))}
              </div>
            )}

            {/* Manager inputs */}
            <div className="space-y-4">
              <div>
                <Label>Manager Rating *</Label>
                <StarRating value={managerRating} onChange={setManagerRating} size="lg" />
              </div>
              <div>
                <Label>Manager Comments</Label>
                <Textarea value={managerComments} onChange={(e) => setManagerComments(e.target.value)} rows={3} />
              </div>
              <div>
                <Label>Strengths</Label>
                <Textarea value={strengths} onChange={(e) => setStrengths(e.target.value)} rows={2} />
              </div>
              <div>
                <Label>Areas for Improvement</Label>
                <Textarea value={improvementAreas} onChange={(e) => setImprovementAreas(e.target.value)} rows={2} />
              </div>
              <div>
                <Label>Final Rating *</Label>
                <StarRating value={finalRating} onChange={setFinalRating} size="lg" />
              </div>
            </div>
          </div>
        )}

        <SheetFooter className="mt-6">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={saving}>{saving ? 'Submitting...' : 'Submit Review'}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

export default ManagerReviewDrawer;
