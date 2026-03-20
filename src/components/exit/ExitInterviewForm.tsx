import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import StarRating from '@/components/performance/StarRating';
import { Loader2 } from 'lucide-react';
import type { ExitInterview } from '@/types';

interface Props {
  onSave: (data: Partial<ExitInterview>) => Promise<void>;
  onCancel: () => void;
}

const ExitInterviewForm: React.FC<Props> = ({ onSave, onCancel }) => {
  const [saving, setSaving] = useState(false);
  const [interviewDate, setInterviewDate] = useState(new Date().toISOString().split('T')[0]);
  const [reasonForLeaving, setReasonForLeaving] = useState('');
  const [jobSatisfaction, setJobSatisfaction] = useState(0);
  const [managerRating, setManagerRating] = useState(0);
  const [workEnvRating, setWorkEnvRating] = useState(0);
  const [compensationRating, setCompensationRating] = useState(0);
  const [growthRating, setGrowthRating] = useState(0);
  const [wouldRecommend, setWouldRecommend] = useState(false);
  const [rehireRecommended, setRehireRecommended] = useState(false);
  const [detailedFeedback, setDetailedFeedback] = useState('');
  const [confidentialNotes, setConfidentialNotes] = useState('');

  const handleSave = async () => {
    setSaving(true);
    await onSave({
      interview_date: interviewDate,
      reason_for_leaving: reasonForLeaving,
      job_satisfaction: jobSatisfaction || undefined,
      manager_rating: managerRating || undefined,
      work_env_rating: workEnvRating || undefined,
      compensation_rating: compensationRating || undefined,
      growth_rating: growthRating || undefined,
      would_recommend_org: wouldRecommend,
      rehire_recommended: rehireRecommended,
      detailed_feedback: detailedFeedback || undefined,
      confidential_notes: confidentialNotes || undefined,
    });
    setSaving(false);
  };

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <div className="space-y-1.5">
        <Label>Interview Date</Label>
        <Input type="date" value={interviewDate} onChange={e => setInterviewDate(e.target.value)} />
      </div>

      <div className="space-y-1.5">
        <Label>Reason for Leaving</Label>
        <Textarea value={reasonForLeaving} onChange={e => setReasonForLeaving(e.target.value)} rows={3} />
      </div>

      <div className="space-y-3">
        <Label className="text-base font-semibold">Ratings</Label>
        {[
          { label: 'Overall Job Satisfaction', value: jobSatisfaction, set: setJobSatisfaction },
          { label: 'Manager Relationship', value: managerRating, set: setManagerRating },
          { label: 'Work Environment', value: workEnvRating, set: setWorkEnvRating },
          { label: 'Compensation & Benefits', value: compensationRating, set: setCompensationRating },
          { label: 'Growth & Learning', value: growthRating, set: setGrowthRating },
        ].map(r => (
          <div key={r.label} className="flex items-center justify-between">
            <span className="text-sm">{r.label}</span>
            <StarRating value={r.value} onChange={r.set} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex items-center gap-3">
          <Switch checked={wouldRecommend} onCheckedChange={setWouldRecommend} />
          <Label className="text-sm">Would recommend org</Label>
        </div>
        <div className="flex items-center gap-3">
          <Switch checked={rehireRecommended} onCheckedChange={setRehireRecommended} />
          <Label className="text-sm">Recommend for rehire</Label>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Detailed Feedback</Label>
        <Textarea value={detailedFeedback} onChange={e => setDetailedFeedback(e.target.value)} rows={4} />
      </div>

      <div className="space-y-1.5">
        <Label>Confidential Notes <span className="text-xs text-muted-foreground">(visible to HR only)</span></Label>
        <Textarea value={confidentialNotes} onChange={e => setConfidentialNotes(e.target.value)} rows={3} />
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
        <Button onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
          Save Interview
        </Button>
      </div>
    </div>
  );
};

export default ExitInterviewForm;
