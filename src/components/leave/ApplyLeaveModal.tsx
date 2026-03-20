import React, { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { Check, Loader2, ArrowLeft, ArrowRight, FileText } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLeave } from '@/hooks/useLeave';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { LeaveType, LeaveBalance } from '@/types';

interface ApplyLeaveModalProps {
  employeeId: string;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  preselectedDate?: string;
}

type Step = 'select_type' | 'select_dates' | 'review';

const ApplyLeaveModal: React.FC<ApplyLeaveModalProps> = ({
  employeeId,
  open,
  onClose,
  onSuccess,
  preselectedDate,
}) => {
  const { org } = useAuth();
  const leave = useLeave();

  const [step, setStep] = useState<Step>('select_type');
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [loading, setLoading] = useState(true);

  // Step 1
  const [selectedType, setSelectedType] = useState<LeaveType | null>(null);

  // Step 2
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [session, setSession] = useState<'morning' | 'afternoon'>('morning');
  const [reason, setReason] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploading, setUploading] = useState(false);

  // Calculation
  const [calculatedDays, setCalculatedDays] = useState(0);
  const [sandwichDays, setSandwichDays] = useState(0);

  // Submit
  const [submitting, setSubmitting] = useState(false);

  // Fetch data when opened
  useEffect(() => {
    if (!open || !employeeId) return;
    setLoading(true);
    Promise.all([
      leave.getLeaveTypes(),
      leave.getLeaveBalances(employeeId, new Date().getFullYear()),
    ])
      .then(([types, bals]) => {
        setLeaveTypes(types);
        setBalances(bals);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [open, employeeId]);

  // Pre-fill date
  useEffect(() => {
    if (preselectedDate) {
      setFromDate(preselectedDate);
      setToDate(preselectedDate);
    }
  }, [preselectedDate]);

  // Live day calculation
  useEffect(() => {
    if (!fromDate || !toDate) {
      setCalculatedDays(0);
      setSandwichDays(0);
      return;
    }
    const calc = async () => {
      try {
        const { data: settings } = await supabase
          .from('org_settings')
          .select('working_days, sandwich_rule_enabled')
          .eq('org_id', org?.id || '')
          .single();

        const result = await leave.calculateLeaveDays(fromDate, toDate, isHalfDay, {
          working_days: settings?.working_days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
          sandwich_rule_enabled: settings?.sandwich_rule_enabled ?? true,
        });
        setCalculatedDays(result.days);
        setSandwichDays(result.sandwichDaysAdded);
      } catch {
        setCalculatedDays(0);
        setSandwichDays(0);
      }
    };
    calc();
  }, [fromDate, toDate, isHalfDay, org?.id]);

  const selectedBalance = balances.find((b) => b.leave_type_id === selectedType?.id);
  const currentBalance = selectedBalance?.balance ?? 0;
  const isLOP = selectedType?.code === 'LOP';
  const totalDays = calculatedDays + sandwichDays;
  const insufficientBalance = !isLOP && totalDays > currentBalance;

  const resetState = () => {
    setStep('select_type');
    setSelectedType(null);
    setFromDate('');
    setToDate('');
    setIsHalfDay(false);
    setSession('morning');
    setReason('');
    setDocumentUrl('');
    setUploadedFileName('');
    setCalculatedDays(0);
    setSandwichDays(0);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !org?.id) return;
    setUploading(true);
    const fileName = `${org.id}/${employeeId}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from('leave-docs').upload(fileName, file);
    if (!error) {
      const { data: urlData } = supabase.storage.from('leave-docs').getPublicUrl(fileName);
      setDocumentUrl(urlData.publicUrl);
      setUploadedFileName(file.name);
    } else {
      toast.error('Upload failed: ' + error.message);
    }
    setUploading(false);
  };

  const handleSubmit = async () => {
    if (!selectedType) return;
    setSubmitting(true);
    try {
      await leave.applyLeave({
        leave_type_id: selectedType.id,
        from_date: fromDate,
        to_date: isHalfDay ? fromDate : toDate,
        is_half_day: isHalfDay,
        half_day_session: isHalfDay ? session : undefined,
        reason: reason || '',
      });
      toast.success('Leave applied! Awaiting approval from your manager.');
      onSuccess?.();
      handleClose();
    } catch (err: any) {
      toast.error(err.message);
    }
    setSubmitting(false);
  };

  const today = format(new Date(), 'yyyy-MM-dd');

  return (
    <Sheet open={open} onOpenChange={(o) => !o && handleClose()}>
      <SheetContent className="overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Apply for Leave</SheetTitle>
        </SheetHeader>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2 my-4">
          {(['select_type', 'select_dates', 'review'] as Step[]).map((s, i) => (
            <div
              key={s}
              className={cn(
                'h-2.5 w-2.5 rounded-full transition-colors',
                step === s ? 'bg-primary' : 'bg-border'
              )}
            />
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* STEP 1 — SELECT TYPE */}
            {step === 'select_type' && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-foreground">What type of leave?</p>
                <div className="space-y-2">
                  {leaveTypes.map((lt) => {
                    const bal = balances.find((b) => b.leave_type_id === lt.id);
                    const balance = bal?.balance ?? 0;
                    const isLopType = lt.code === 'LOP';
                    const hasBalance = isLopType || balance > 0;
                    const isSelected = selectedType?.id === lt.id;

                    return (
                      <button
                        key={lt.id}
                        disabled={!hasBalance}
                        onClick={() => {
                          setSelectedType(lt);
                          setStep('select_dates');
                        }}
                        className={cn(
                          'w-full rounded-xl border p-4 text-left transition-all',
                          isSelected
                            ? 'border-2 border-primary bg-primary/5'
                            : hasBalance
                            ? 'border-border bg-card hover:border-primary/40'
                            : 'border-border bg-muted cursor-not-allowed opacity-60'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge className="bg-primary text-primary-foreground text-[10px] px-1.5">
                              {lt.code}
                            </Badge>
                            <span className="font-medium text-sm text-foreground">{lt.name}</span>
                          </div>
                          <span className={cn('text-sm font-semibold', hasBalance ? 'text-foreground' : 'text-muted-foreground')}>
                            {isLopType ? '∞ (unpaid)' : `${balance} days`}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {lt.is_paid ? 'Paid' : 'Unpaid'}
                          {lt.carry_forward ? ' • Carry forward' : ''}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2 — SELECT DATES */}
            {step === 'select_dates' && selectedType && (
              <div className="space-y-4">
                <p className="text-sm font-medium text-foreground">Select your dates</p>

                {/* Info bar */}
                <div className="rounded-lg bg-primary/5 border border-primary/20 p-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">{selectedType.name}</span>
                  <Badge variant="outline" className="text-xs">
                    {isLOP ? '∞' : `${currentBalance} days available`}
                  </Badge>
                </div>

                {/* Half day toggle */}
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Apply for half day only</Label>
                  <Switch
                    checked={isHalfDay}
                    onCheckedChange={(v) => {
                      setIsHalfDay(v);
                      if (v) setToDate(fromDate);
                    }}
                  />
                </div>

                {isHalfDay ? (
                  <>
                    <div>
                      <Label className="text-xs text-muted-foreground">Date</Label>
                      <input
                        type="date"
                        min={today}
                        value={fromDate}
                        onChange={(e) => {
                          setFromDate(e.target.value);
                          setToDate(e.target.value);
                        }}
                        className="mt-1 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Session</Label>
                      <Select value={session} onValueChange={(v) => setSession(v as 'morning' | 'afternoon')}>
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="morning">Morning (first half)</SelectItem>
                          <SelectItem value="afternoon">Afternoon (second half)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs text-muted-foreground">From Date</Label>
                      <input
                        type="date"
                        min={today}
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">To Date</Label>
                      <input
                        type="date"
                        min={fromDate || today}
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground"
                      />
                    </div>
                  </div>
                )}

                {/* Calculation result */}
                {calculatedDays > 0 && (
                  <div className="rounded-lg border border-border bg-muted/50 p-3">
                    <p className="text-sm font-medium text-foreground">
                      {totalDays} working day{totalDays !== 1 ? 's' : ''}
                    </p>
                    {fromDate && (
                      <p className="text-xs text-muted-foreground mt-1">
                        From: {format(parseISO(fromDate), 'EEE dd MMM')}
                        {!isHalfDay && toDate && ` → To: ${format(parseISO(toDate), 'EEE dd MMM')}`}
                      </p>
                    )}
                  </div>
                )}

                {/* Sandwich warning */}
                {sandwichDays > 0 && (
                  <div className="rounded-lg border border-warning/30 bg-warning/10 p-3">
                    <p className="text-xs text-warning">
                      Sandwich rule applied: {sandwichDays} weekend/holiday day(s) included as leave days per your company policy.
                    </p>
                  </div>
                )}

                {/* Balance check */}
                {calculatedDays > 0 && !isLOP && (
                  <p className={cn('text-xs font-medium', insufficientBalance ? 'text-destructive' : 'text-success')}>
                    {insufficientBalance
                      ? `✗ Insufficient balance. You have ${currentBalance} days but requested ${totalDays} days.`
                      : `✓ Available balance: ${currentBalance} days → Remaining after this: ${currentBalance - totalDays} days`}
                  </p>
                )}

                {/* Reason */}
                <div>
                  <Label className="text-xs text-muted-foreground">Reason for leave (optional)</Label>
                  <Textarea
                    placeholder="Reason for leave..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                    className="mt-1"
                  />
                </div>

                {/* Document upload */}
                {selectedType.requires_document && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Supporting Document (required)</Label>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleFileUpload}
                      className="mt-1 block w-full text-sm text-muted-foreground file:mr-4 file:rounded-lg file:border-0 file:bg-primary/10 file:px-4 file:py-2 file:text-sm file:font-medium file:text-primary hover:file:bg-primary/20"
                    />
                    {uploading && <Loader2 className="mt-2 h-4 w-4 animate-spin text-primary" />}
                    {uploadedFileName && (
                      <div className="flex items-center gap-2 mt-2 text-sm text-success">
                        <Check size={14} />
                        {uploadedFileName}
                        <button onClick={() => { setDocumentUrl(''); setUploadedFileName(''); }} className="text-muted-foreground hover:text-destructive">✕</button>
                      </div>
                    )}
                  </div>
                )}

                {/* Buttons */}
                <div className="flex justify-between pt-2">
                  <Button variant="ghost" onClick={() => setStep('select_type')}>
                    <ArrowLeft className="mr-1 h-4 w-4" /> Back
                  </Button>
                  <Button
                    onClick={() => setStep('review')}
                    disabled={!fromDate || (!isHalfDay && !toDate) || calculatedDays <= 0 || insufficientBalance}
                  >
                    Continue <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 3 — REVIEW */}
            {step === 'review' && selectedType && (
              <div className="space-y-4">
                <p className="text-sm font-medium text-foreground">Review your request</p>

                <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 space-y-3">
                  <div className="flex justify-between">
                    <span className="text-xs text-muted-foreground">Leave Type</span>
                    <span className="text-sm font-medium text-foreground">
                      {selectedType.name} ({selectedType.code}) — {selectedType.is_paid ? 'Paid' : 'Unpaid'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-muted-foreground">From</span>
                    <span className="text-sm text-foreground">
                      {fromDate ? format(parseISO(fromDate), 'EEEE, dd MMMM yyyy') : '—'}
                    </span>
                  </div>
                  {!isHalfDay && (
                    <div className="flex justify-between">
                      <span className="text-xs text-muted-foreground">To</span>
                      <span className="text-sm text-foreground">
                        {toDate ? format(parseISO(toDate), 'EEEE, dd MMMM yyyy') : '—'}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-xs text-muted-foreground">Duration</span>
                    <span className="text-sm font-medium text-foreground">
                      {totalDays} working day{totalDays !== 1 ? 's' : ''}
                    </span>
                  </div>
                  {isHalfDay && (
                    <div className="flex justify-between">
                      <span className="text-xs text-muted-foreground">Session</span>
                      <span className="text-sm text-foreground capitalize">{session}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-xs text-muted-foreground">Reason</span>
                    <span className="text-sm text-foreground max-w-[200px] text-right">
                      {reason || 'Not specified'}
                    </span>
                  </div>
                  {uploadedFileName && (
                    <div className="flex justify-between">
                      <span className="text-xs text-muted-foreground">Document</span>
                      <span className="text-sm text-primary flex items-center gap-1">
                        <FileText className="h-3 w-3" /> {uploadedFileName}
                      </span>
                    </div>
                  )}
                  {!isLOP && (
                    <div className="flex justify-between">
                      <span className="text-xs text-muted-foreground">Balance after approval</span>
                      <span className="text-sm font-medium text-foreground">
                        {currentBalance - totalDays} days remaining
                      </span>
                    </div>
                  )}
                </div>

                {sandwichDays > 0 && (
                  <div className="rounded-lg border border-warning/30 bg-warning/10 p-3">
                    <p className="text-xs text-warning">
                      Note: Includes {sandwichDays} non-working day(s) due to sandwich rule.
                    </p>
                  </div>
                )}

                <div className="flex justify-between pt-2">
                  <Button variant="ghost" onClick={() => setStep('select_dates')}>
                    <ArrowLeft className="mr-1 h-4 w-4" /> Edit
                  </Button>
                  <Button onClick={handleSubmit} disabled={submitting} className="flex-1 ml-3">
                    {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Submit Application
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default ApplyLeaveModal;
