import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Plus, Check, X as XIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { useGroup, EmployeeTransfer } from '@/hooks/useGroup';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import LoadingSpinner from '@/components/shared/LoadingSpinner';

export default function GroupTransfersPage() {
  const { fetchTransfers, initiateTransfer, approveTransfer, completeTransfer, subsidiaries, fetchSubsidiaries, fetchGroupEmployees, isGroupSuperAdmin } = useGroup();
  const [transfers, setTransfers] = useState<EmployeeTransfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('__all__');
  const [showInitiate, setShowInitiate] = useState(false);
  const [confirmComplete, setConfirmComplete] = useState<string | null>(null);

  // Initiate form
  const [step, setStep] = useState(1);
  const [empSearch, setEmpSearch] = useState('');
  const [empResults, setEmpResults] = useState<any[]>([]);
  const [selectedEmp, setSelectedEmp] = useState<any>(null);
  const [transferForm, setTransferForm] = useState({
    to_org_id: '', transfer_date: '', transfer_type: 'permanent', reason: '', new_designation: '', new_ctc: '',
  });

  useEffect(() => { fetchSubsidiaries(); }, [fetchSubsidiaries]);

  const loadTransfers = async () => {
    setLoading(true);
    const status = tab === '__all__' ? undefined : tab;
    const data = await fetchTransfers(status);
    setTransfers(data);
    setLoading(false);
  };

  useEffect(() => { loadTransfers(); }, [tab, fetchTransfers]);

  const handleSearchEmp = async () => {
    const result = await fetchGroupEmployees('all', empSearch, 10);
    setEmpResults(result.employees || []);
  };

  const handleInitiate = async () => {
    if (!selectedEmp || !transferForm.to_org_id || !transferForm.transfer_date || !transferForm.reason) {
      toast.error('Fill all required fields');
      return;
    }
    const { error } = await initiateTransfer({
      employee_id: selectedEmp.id,
      from_org_id: selectedEmp.org_id || subsidiaries.find(s => s.name === selectedEmp.org_name)?.id || '',
      to_org_id: transferForm.to_org_id,
      transfer_date: transferForm.transfer_date,
      reason: transferForm.reason,
      transfer_type: transferForm.transfer_type,
      new_designation: transferForm.new_designation || undefined,
      new_ctc: transferForm.new_ctc ? Number(transferForm.new_ctc) : undefined,
    });
    if (error) toast.error(typeof error === 'string' ? error : (error as any).message);
    else {
      toast.success('Transfer initiated!');
      setShowInitiate(false);
      setStep(1);
      setSelectedEmp(null);
      loadTransfers();
    }
  };

  const handleApprove = async (id: string) => {
    const { error } = await approveTransfer(id);
    if (error) toast.error('Failed to approve');
    else { toast.success('Transfer approved'); loadTransfers(); }
  };

  const handleComplete = async (id: string) => {
    const { error } = await completeTransfer(id);
    if (error) toast.error(typeof error === 'string' ? error : (error as any).message);
    else { toast.success('Transfer completed!'); setConfirmComplete(null); loadTransfers(); }
  };

  const handleReject = async (id: string) => {
    const { error } = await (await import('@/lib/supabase')).supabase
      .from('employee_transfers').update({ status: 'cancelled' }).eq('id', id);
    if (error) toast.error('Failed');
    else { toast.success('Transfer cancelled'); loadTransfers(); }
  };

  const statusColor = (s: string) => {
    switch (s) {
      case 'pending': return 'secondary';
      case 'approved': return 'default';
      case 'completed': return 'default';
      case 'cancelled': return 'destructive';
      default: return 'secondary';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Employee Transfers</h1>
          <p className="text-sm text-muted-foreground">Move employees between group companies</p>
        </div>
        {isGroupSuperAdmin && (
          <Button onClick={() => { setShowInitiate(true); setStep(1); setSelectedEmp(null); }}>
            <Plus className="h-4 w-4 mr-2" /> Initiate Transfer
          </Button>
        )}
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="__all__">All</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? <LoadingSpinner /> : (
        <div className="space-y-4">
          {transfers.length === 0 && (
            <p className="text-center text-muted-foreground py-8">No transfers found</p>
          )}
          {transfers.map((t) => (
            <Card key={t.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <ArrowLeftRight className="h-4 w-4 text-indigo-600" />
                      <span className="font-semibold text-foreground">
                        {t.employee?.first_name} {t.employee?.last_name} ({t.employee?.employee_code})
                      </span>
                      <Badge variant="outline" className="text-xs capitalize">{t.transfer_type}</Badge>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Badge variant="outline">{t.from_org?.subsidiary_code || t.from_org?.name}</Badge>
                      <span className="text-muted-foreground">→</span>
                      <Badge variant="outline">{t.to_org?.subsidiary_code || t.to_org?.name}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Date: {t.transfer_date} · {t.reason}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={statusColor(t.status) as any} className="capitalize">{t.status}</Badge>
                    {t.status === 'pending' && isGroupSuperAdmin && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => handleApprove(t.id)}>
                          <Check className="h-3 w-3 mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleReject(t.id)}>
                          <XIcon className="h-3 w-3 mr-1" /> Reject
                        </Button>
                      </>
                    )}
                    {t.status === 'approved' && isGroupSuperAdmin && (
                      <Button size="sm" onClick={() => setConfirmComplete(t.id)}>
                        Complete Transfer
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Initiate Transfer Modal */}
      <Dialog open={showInitiate} onOpenChange={setShowInitiate}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Initiate Transfer — Step {step}</DialogTitle>
          </DialogHeader>
          {step === 1 ? (
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input placeholder="Search employee..." value={empSearch} onChange={(e) => setEmpSearch(e.target.value)} />
                <Button variant="outline" onClick={handleSearchEmp}>Search</Button>
              </div>
              <div className="max-h-60 overflow-y-auto space-y-2">
                {empResults.map((e: any) => (
                  <button
                    key={e.id}
                    onClick={() => { setSelectedEmp(e); setStep(2); }}
                    className={`w-full text-left rounded-lg border p-3 hover:bg-muted/50 ${selectedEmp?.id === e.id ? 'border-primary bg-primary/5' : 'border-border'}`}
                  >
                    <p className="font-medium text-sm">{e.first_name} {e.last_name} ({e.employee_code})</p>
                    <p className="text-xs text-muted-foreground">{e.org_name} · {e.department}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm">Transferring: <strong>{selectedEmp?.first_name} {selectedEmp?.last_name}</strong> from {selectedEmp?.org_name}</p>
              <div className="space-y-1.5">
                <Label>To Company *</Label>
                <Select value={transferForm.to_org_id} onValueChange={(v) => setTransferForm({ ...transferForm, to_org_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select destination" /></SelectTrigger>
                  <SelectContent>
                    {subsidiaries.filter(s => s.name !== selectedEmp?.org_name).map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Transfer Date *</Label>
                  <Input type="date" value={transferForm.transfer_date} onChange={(e) => setTransferForm({ ...transferForm, transfer_date: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select value={transferForm.transfer_type} onValueChange={(v) => setTransferForm({ ...transferForm, transfer_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="permanent">Permanent</SelectItem>
                      <SelectItem value="deputation">Deputation</SelectItem>
                      <SelectItem value="secondment">Secondment</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Reason *</Label>
                <Textarea value={transferForm.reason} onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })} rows={2} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
                <Button onClick={handleInitiate}>Initiate Transfer</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Complete confirmation */}
      <ConfirmDialog
        open={!!confirmComplete}
        onOpenChange={(o) => !o && setConfirmComplete(null)}
        title="Complete Transfer"
        description="This will permanently move the employee to the new company. Their manager assignment will be cleared."
        onConfirm={() => confirmComplete && handleComplete(confirmComplete)}
      />
    </div>
  );
}
