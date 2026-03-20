import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Pencil, Trash2, X, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

interface Dept {
  id: string;
  name: string;
  parent_id: string | null;
  employee_count?: number;
}

interface Designation {
  id: string;
  title: string;
  level: number | null;
  employee_count?: number;
}

const DepartmentsTab: React.FC = () => {
  const { org } = useAuth();
  const [departments, setDepartments] = useState<Dept[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [loading, setLoading] = useState(true);

  // Dept state
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptParent, setNewDeptParent] = useState<string>('');
  const [addingDept, setAddingDept] = useState(false);
  const [editDeptId, setEditDeptId] = useState<string | null>(null);
  const [editDeptName, setEditDeptName] = useState('');
  const [deleteDeptId, setDeleteDeptId] = useState<string | null>(null);
  const [deleteDeptCount, setDeleteDeptCount] = useState(0);

  // Designation state
  const [newDesigTitle, setNewDesigTitle] = useState('');
  const [newDesigLevel, setNewDesigLevel] = useState<number>(5);
  const [addingDesig, setAddingDesig] = useState(false);
  const [editDesigId, setEditDesigId] = useState<string | null>(null);
  const [editDesigTitle, setEditDesigTitle] = useState('');
  const [deleteDesigId, setDeleteDesigId] = useState<string | null>(null);
  const [deleteDesigCount, setDeleteDesigCount] = useState(0);

  const fetchAll = async () => {
    if (!org) return;
    const [deptRes, desigRes] = await Promise.all([
      supabase.from('departments').select('id, name, parent_id').eq('org_id', org.id).order('name'),
      supabase.from('designations').select('id, title, level').eq('org_id', org.id).order('level'),
    ]);

    const depts = deptRes.data || [];
    const desigs = desigRes.data || [];

    // Get employee counts
    const { data: empData } = await supabase
      .from('employees')
      .select('department_id, designation_id')
      .eq('org_id', org.id)
      .eq('employment_status', 'active');

    const deptCounts: Record<string, number> = {};
    const desigCounts: Record<string, number> = {};
    (empData || []).forEach((e: any) => {
      if (e.department_id) deptCounts[e.department_id] = (deptCounts[e.department_id] || 0) + 1;
      if (e.designation_id) desigCounts[e.designation_id] = (desigCounts[e.designation_id] || 0) + 1;
    });

    setDepartments(depts.map((d) => ({ ...d, employee_count: deptCounts[d.id] || 0 })));
    setDesignations(desigs.map((d) => ({ ...d, employee_count: desigCounts[d.id] || 0 })));
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, [org]);

  const addDept = async () => {
    if (!org || !newDeptName.trim()) return;
    setAddingDept(true);
    const { error } = await supabase.from('departments').insert({
      org_id: org.id,
      name: newDeptName.trim(),
      parent_id: newDeptParent || null,
    });
    if (error) toast.error(error.message);
    else { setNewDeptName(''); setNewDeptParent(''); await fetchAll(); }
    setAddingDept(false);
  };

  const updateDept = async (id: string) => {
    if (!editDeptName.trim()) return;
    const { error } = await supabase.from('departments').update({ name: editDeptName.trim() }).eq('id', id);
    if (error) toast.error(error.message);
    else { setEditDeptId(null); await fetchAll(); }
  };

  const confirmDeleteDept = (dept: Dept) => {
    if ((dept.employee_count || 0) > 0) {
      toast.error(`Cannot delete "${dept.name}" — ${dept.employee_count} employee(s) assigned`);
      return;
    }
    setDeleteDeptId(dept.id);
    setDeleteDeptCount(dept.employee_count || 0);
  };

  const deleteDept = async () => {
    if (!deleteDeptId) return;
    const { error } = await supabase.from('departments').delete().eq('id', deleteDeptId);
    if (error) toast.error(error.message);
    else await fetchAll();
    setDeleteDeptId(null);
  };

  const addDesig = async () => {
    if (!org || !newDesigTitle.trim()) return;
    setAddingDesig(true);
    const { error } = await supabase.from('designations').insert({
      org_id: org.id,
      title: newDesigTitle.trim(),
      level: newDesigLevel,
    });
    if (error) toast.error(error.message);
    else { setNewDesigTitle(''); setNewDesigLevel(5); await fetchAll(); }
    setAddingDesig(false);
  };

  const updateDesig = async (id: string) => {
    if (!editDesigTitle.trim()) return;
    const { error } = await supabase.from('designations').update({ title: editDesigTitle.trim() }).eq('id', id);
    if (error) toast.error(error.message);
    else { setEditDesigId(null); await fetchAll(); }
  };

  const confirmDeleteDesig = (desig: Designation) => {
    if ((desig.employee_count || 0) > 0) {
      toast.error(`Cannot delete "${desig.title}" — ${desig.employee_count} employee(s) assigned`);
      return;
    }
    setDeleteDesigId(desig.id);
    setDeleteDesigCount(desig.employee_count || 0);
  };

  const deleteDesig = async () => {
    if (!deleteDesigId) return;
    const { error } = await supabase.from('designations').delete().eq('id', deleteDesigId);
    if (error) toast.error(error.message);
    else await fetchAll();
    setDeleteDesigId(null);
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="space-y-6">
      {/* Departments */}
      <Card>
        <CardHeader><CardTitle>Departments</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            <Input placeholder="Department name" value={newDeptName} onChange={(e) => setNewDeptName(e.target.value)} className="max-w-xs" />
            <Select value={newDeptParent} onValueChange={setNewDeptParent}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Parent (optional)" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No parent</SelectItem>
                {departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button onClick={addDept} disabled={addingDept || !newDeptName.trim()} size="sm">
              {addingDept ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
              Add
            </Button>
          </div>

          <div className="space-y-2">
            {departments.map((dept) => (
              <div key={dept.id} className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-2.5">
                {editDeptId === dept.id ? (
                  <div className="flex flex-1 items-center gap-2">
                    <Input value={editDeptName} onChange={(e) => setEditDeptName(e.target.value)} className="h-8" onKeyDown={(e) => e.key === 'Enter' && updateDept(dept.id)} />
                    <Button size="sm" variant="ghost" onClick={() => updateDept(dept.id)}><Check className="h-4 w-4 text-primary" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditDeptId(null)}><X className="h-4 w-4" /></Button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{dept.name}</span>
                      <Badge variant="secondary" className="text-xs">{dept.employee_count} employees</Badge>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="ghost" onClick={() => { setEditDeptId(dept.id); setEditDeptName(dept.name); }}><Pencil className="h-3.5 w-3.5 text-muted-foreground" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => confirmDeleteDept(dept)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                    </div>
                  </>
                )}
              </div>
            ))}
            {departments.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No departments yet.</p>}
          </div>
        </CardContent>
      </Card>

      {/* Designations */}
      <Card>
        <CardHeader><CardTitle>Designations</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            <Input placeholder="Designation title" value={newDesigTitle} onChange={(e) => setNewDesigTitle(e.target.value)} className="max-w-xs" />
            <Input type="number" placeholder="Level" value={newDesigLevel} onChange={(e) => setNewDesigLevel(Number(e.target.value))} min={1} max={10} className="w-20" />
            <Button onClick={addDesig} disabled={addingDesig || !newDesigTitle.trim()} size="sm">
              {addingDesig ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
              Add
            </Button>
          </div>

          <div className="space-y-2">
            {designations.map((desig) => (
              <div key={desig.id} className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-2.5">
                {editDesigId === desig.id ? (
                  <div className="flex flex-1 items-center gap-2">
                    <Input value={editDesigTitle} onChange={(e) => setEditDesigTitle(e.target.value)} className="h-8" onKeyDown={(e) => e.key === 'Enter' && updateDesig(desig.id)} />
                    <Button size="sm" variant="ghost" onClick={() => updateDesig(desig.id)}><Check className="h-4 w-4 text-primary" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditDesigId(null)}><X className="h-4 w-4" /></Button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{desig.title}</span>
                      {desig.level && <Badge variant="outline" className="text-xs">L{desig.level}</Badge>}
                      <Badge variant="secondary" className="text-xs">{desig.employee_count} employees</Badge>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="ghost" onClick={() => { setEditDesigId(desig.id); setEditDesigTitle(desig.title); }}><Pencil className="h-3.5 w-3.5 text-muted-foreground" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => confirmDeleteDesig(desig)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                    </div>
                  </>
                )}
              </div>
            ))}
            {designations.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No designations yet.</p>}
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog open={!!deleteDeptId} onOpenChange={(open) => !open && setDeleteDeptId(null)} title="Delete department?" description="This action cannot be undone." onConfirm={deleteDept} destructive />
      <ConfirmDialog open={!!deleteDesigId} onOpenChange={(open) => !open && setDeleteDesigId(null)} title="Delete designation?" description="This action cannot be undone." onConfirm={deleteDesig} destructive />
    </div>
  );
};

export default DepartmentsTab;
