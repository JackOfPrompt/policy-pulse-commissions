import React, { useEffect, useState } from 'react';
import { Calendar, Plus, Trash2, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { useGroup, GroupHoliday, GroupLeaveType } from '@/hooks/useGroup';
import LoadingSpinner from '@/components/shared/LoadingSpinner';

export default function GroupPoliciesPage() {
  const { fetchGroupHolidays, upsertGroupHoliday, deleteGroupHoliday, fetchGroupLeaveTypes, syncLeaveTypesToOrg, subsidiaries, fetchSubsidiaries } = useGroup();
  const [holidays, setHolidays] = useState<GroupHoliday[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<GroupLeaveType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddHoliday, setShowAddHoliday] = useState(false);
  const [holidayForm, setHolidayForm] = useState({ name: '', date: '', holiday_type: 'national' });

  useEffect(() => {
    const load = async () => {
      await fetchSubsidiaries();
      const [h, lt] = await Promise.all([fetchGroupHolidays(), fetchGroupLeaveTypes()]);
      setHolidays(h);
      setLeaveTypes(lt);
      setLoading(false);
    };
    load();
  }, [fetchGroupHolidays, fetchGroupLeaveTypes, fetchSubsidiaries]);

  const handleAddHoliday = async () => {
    if (!holidayForm.name || !holidayForm.date) return toast.error('Fill required fields');
    const { error } = await upsertGroupHoliday(holidayForm);
    if (error) toast.error('Failed');
    else {
      toast.success('Holiday added');
      setShowAddHoliday(false);
      setHolidayForm({ name: '', date: '', holiday_type: 'national' });
      setHolidays(await fetchGroupHolidays());
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    const { error } = await deleteGroupHoliday(id);
    if (error) toast.error('Failed');
    else { toast.success('Deleted'); setHolidays(await fetchGroupHolidays()); }
  };

  const handleSyncAll = async () => {
    for (const s of subsidiaries) {
      await syncLeaveTypesToOrg(s.id);
    }
    toast.success('Leave types synced to all subsidiaries!');
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Shared Policies</h1>
        <p className="text-sm text-muted-foreground">Group-level holidays and leave types</p>
      </div>

      <Tabs defaultValue="holidays">
        <TabsList>
          <TabsTrigger value="holidays">Holidays ({holidays.length})</TabsTrigger>
          <TabsTrigger value="leave-types">Leave Types ({leaveTypes.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="holidays" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setShowAddHoliday(true)}>
              <Plus className="h-4 w-4 mr-2" /> Add Holiday
            </Button>
          </div>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {holidays.map((h) => (
                  <div key={h.id} className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="font-medium text-sm text-foreground">{h.date}</p>
                        <p className="text-sm text-foreground">{h.name}</p>
                      </div>
                      <Badge variant="outline" className="text-xs capitalize">{h.holiday_type}</Badge>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteHoliday(h.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
                {holidays.length === 0 && (
                  <p className="p-6 text-center text-muted-foreground">No group holidays defined</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Dialog open={showAddHoliday} onOpenChange={setShowAddHoliday}>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle>Add Group Holiday</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Name *</Label>
                  <Input value={holidayForm.name} onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Date *</Label>
                  <Input type="date" value={holidayForm.date} onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select value={holidayForm.holiday_type} onValueChange={(v) => setHolidayForm({ ...holidayForm, holiday_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="national">National</SelectItem>
                      <SelectItem value="regional">Regional</SelectItem>
                      <SelectItem value="optional">Optional</SelectItem>
                      <SelectItem value="group">Group</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowAddHoliday(false)}>Cancel</Button>
                  <Button onClick={handleAddHoliday}>Add Holiday</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="leave-types" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button variant="outline" onClick={handleSyncAll}>
              <RefreshCw className="h-4 w-4 mr-2" /> Sync All → All Companies
            </Button>
          </div>
          <Card>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="p-3 font-medium">Type</th>
                    <th className="p-3 font-medium">Code</th>
                    <th className="p-3 font-medium text-right">Days</th>
                    <th className="p-3 font-medium">Carry Forward</th>
                    <th className="p-3 font-medium">Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {leaveTypes.map((lt) => (
                    <tr key={lt.id} className="border-b border-border last:border-0">
                      <td className="p-3 font-medium text-foreground">{lt.name}</td>
                      <td className="p-3 text-muted-foreground">{lt.code}</td>
                      <td className="p-3 text-right">{lt.days_per_year}</td>
                      <td className="p-3">{lt.carry_forward ? `✓ max ${lt.max_carry_forward}` : '✗'}</td>
                      <td className="p-3">{lt.is_paid ? '✓' : '✗'}</td>
                    </tr>
                  ))}
                  {leaveTypes.length === 0 && (
                    <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No group leave types</td></tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
