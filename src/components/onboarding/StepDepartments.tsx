import React, { useState, useEffect } from 'react';
import { Loader2, Plus, Pencil, Trash2, X, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

const QUICK_DEPTS = ['HR', 'Finance', 'Operations', 'Sales', 'Marketing', 'IT', 'Admin', 'Legal'];

interface Dept {
  id: string;
  name: string;
}

interface Props {
  orgId: string;
  onNext: () => void;
  onBack: () => void;
}

const StepDepartments: React.FC<Props> = ({ orgId, onNext, onBack }) => {
  const [departments, setDepartments] = useState<Dept[]>([]);
  const [newDept, setNewDept] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchDepts = async () => {
    const { data } = await supabase
      .from('departments')
      .select('id, name')
      .eq('org_id', orgId)
      .order('name');
    if (data) setDepartments(data);
  };

  useEffect(() => {
    fetchDepts();
  }, [orgId]);

  const addDept = async (name: string) => {
    if (!name.trim()) return;
    if (departments.some((d) => d.name.toLowerCase() === name.toLowerCase())) {
      toast.error('Department already exists');
      return;
    }
    setIsAdding(true);
    const { error } = await supabase.from('departments').insert({ org_id: orgId, name: name.trim() });
    if (error) {
      toast.error(error.message);
    } else {
      setNewDept('');
      await fetchDepts();
    }
    setIsAdding(false);
  };

  const updateDept = async (id: string) => {
    if (!editName.trim()) return;
    const { error } = await supabase.from('departments').update({ name: editName.trim() }).eq('id', id);
    if (error) toast.error(error.message);
    else {
      setEditingId(null);
      await fetchDepts();
    }
  };

  const deleteDept = async () => {
    if (!deleteId) return;
    const { error } = await supabase.from('departments').delete().eq('id', deleteId);
    if (error) toast.error(error.message);
    else await fetchDepts();
    setDeleteId(null);
  };

  const handleContinue = () => {
    if (departments.length === 0) {
      toast.error('Add at least one department to continue');
      return;
    }
    onNext();
  };

  return (
    <div>
      <h2 className="font-display text-xl font-semibold text-foreground">Create your departments</h2>
      <p className="mt-1 text-sm text-muted-foreground">Add at least one department to organize your team</p>

      {/* Quick add chips */}
      <div className="mt-4 flex flex-wrap gap-2">
        {QUICK_DEPTS.filter((d) => !departments.some((dep) => dep.name.toLowerCase() === d.toLowerCase())).map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => addDept(d)}
            className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary"
          >
            + {d}
          </button>
        ))}
      </div>

      {/* Add form */}
      <div className="mt-4 flex gap-2">
        <Input
          placeholder="Department name"
          value={newDept}
          onChange={(e) => setNewDept(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addDept(newDept))}
        />
        <Button onClick={() => addDept(newDept)} disabled={isAdding || !newDept.trim()} size="sm">
          {isAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
          Add
        </Button>
      </div>

      {/* Department list */}
      <div className="mt-4 space-y-2">
        {departments.map((dept) => (
          <div
            key={dept.id}
            className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-2.5"
          >
            {editingId === dept.id ? (
              <div className="flex flex-1 items-center gap-2">
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-8"
                  onKeyDown={(e) => e.key === 'Enter' && updateDept(dept.id)}
                />
                <Button size="sm" variant="ghost" onClick={() => updateDept(dept.id)}>
                  <Check className="h-4 w-4 text-success" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <>
                <span className="text-sm font-medium text-foreground">{dept.name}</span>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingId(dept.id);
                      setEditName(dept.name);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleteId(dept.id)}>
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </>
            )}
          </div>
        ))}
        {departments.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No departments yet. Add one above or click a suggestion.
          </p>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete department?"
        description="This action cannot be undone."
        onConfirm={deleteDept}
      />

      <div className="flex justify-between pt-6">
        <Button variant="outline" onClick={onBack}>Back</Button>
        <Button onClick={handleContinue}>Continue</Button>
      </div>
    </div>
  );
};

export default StepDepartments;
