import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { calculateSalaryBreakdown, formatINR } from '@/lib/payrollCalculator';
import type { SalaryStructure, SalaryComponent } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Plus,
  Trash2,
  Copy,
  Pencil,
  GripVertical,
  Save,
  X,
  FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// ── Types ────────────────────────────────────────────────────

interface ComponentRow {
  id?: string;
  name: string;
  type: 'earning' | 'deduction' | 'employer_contribution';
  calculation_type: 'fixed' | 'percentage_of_basic' | 'percentage_of_ctc' | 'percentage_of_gross';
  value: number;
  is_taxable: boolean;
}

// ── Presets ───────────────────────────────────────────────────

const PRESETS: Record<string, Partial<ComponentRow>> = {
  Basic: { name: 'Basic Salary', type: 'earning', calculation_type: 'percentage_of_ctc', value: 40, is_taxable: true },
  HRA: { name: 'HRA', type: 'earning', calculation_type: 'percentage_of_basic', value: 40, is_taxable: false },
  'Special Allowance': { name: 'Special Allowance', type: 'earning', calculation_type: 'fixed', value: 0, is_taxable: true },
  'PF Employee': { name: 'PF (Employee)', type: 'deduction', calculation_type: 'percentage_of_basic', value: 12, is_taxable: false },
  'PF Employer': { name: 'PF (Employer)', type: 'employer_contribution', calculation_type: 'percentage_of_basic', value: 12, is_taxable: false },
  'ESIC Employee': { name: 'ESIC (Employee)', type: 'deduction', calculation_type: 'percentage_of_gross', value: 0.75, is_taxable: false },
  'ESIC Employer': { name: 'ESIC (Employer)', type: 'employer_contribution', calculation_type: 'percentage_of_gross', value: 3.25, is_taxable: false },
  TDS: { name: 'TDS', type: 'deduction', calculation_type: 'fixed', value: 0, is_taxable: false },
  'Professional Tax': { name: 'Professional Tax', type: 'deduction', calculation_type: 'fixed', value: 200, is_taxable: false },
  Bonus: { name: 'Bonus', type: 'earning', calculation_type: 'fixed', value: 0, is_taxable: true },
};

const TYPE_COLORS: Record<string, string> = {
  earning: 'bg-success/10 text-success',
  deduction: 'bg-destructive/10 text-destructive',
  employer_contribution: 'bg-secondary/10 text-secondary',
};

const TYPE_LABELS: Record<string, string> = {
  earning: 'Earning',
  deduction: 'Deduction',
  employer_contribution: 'Employer',
};

const CALC_LABELS: Record<string, string> = {
  fixed: 'Fixed Amount',
  percentage_of_basic: '% of Basic',
  percentage_of_ctc: '% of CTC',
  percentage_of_gross: '% of Gross',
};

// ── Main Component ──────────────────────────────────────────

const SalaryStructureBuilder: React.FC = () => {
  const { org } = useAuth();
  const [structures, setStructures] = useState<SalaryStructure[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Editor state
  const [editing, setEditing] = useState(false);
  const [structureName, setStructureName] = useState('');
  const [description, setDescription] = useState('');
  const [components, setComponents] = useState<ComponentRow[]>([]);
  const [sampleCTC, setSampleCTC] = useState(600000);
  const [saving, setSaving] = useState(false);

  // ── Fetch structures ────────────────────────────────────────
  const fetchStructures = useCallback(async () => {
    if (!org) return;
    setLoading(true);
    const { data } = await supabase
      .from('salary_structures')
      .select('*, components:salary_components(*)')
      .eq('org_id', org.id)
      .order('name');
    setStructures((data as SalaryStructure[]) || []);
    setLoading(false);
  }, [org]);

  useEffect(() => {
    fetchStructures();
  }, [fetchStructures]);

  // ── Select a structure for editing ──────────────────────────
  const handleSelect = (structure: SalaryStructure) => {
    setSelectedId(structure.id);
    setStructureName(structure.name);
    setDescription(structure.description || '');
    setComponents(
      (structure.components || [])
        .sort((a, b) => a.display_order - b.display_order)
        .map((c) => ({
          id: c.id,
          name: c.name,
          type: c.type as ComponentRow['type'],
          calculation_type: c.calculation_type as ComponentRow['calculation_type'],
          value: c.value,
          is_taxable: c.is_taxable,
        }))
    );
    setEditing(true);
  };

  const handleCreateNew = () => {
    setSelectedId(null);
    setStructureName('');
    setDescription('');
    setComponents([]);
    setEditing(true);
  };

  const handleDuplicate = (structure: SalaryStructure) => {
    setSelectedId(null);
    setStructureName(structure.name + ' (Copy)');
    setDescription(structure.description || '');
    setComponents(
      (structure.components || [])
        .sort((a, b) => a.display_order - b.display_order)
        .map((c) => ({
          name: c.name,
          type: c.type as ComponentRow['type'],
          calculation_type: c.calculation_type as ComponentRow['calculation_type'],
          value: c.value,
          is_taxable: c.is_taxable,
        }))
    );
    setEditing(true);
  };

  const handleDelete = async (id: string) => {
    if (!org) return;
    const { error } = await supabase
      .from('salary_structures')
      .update({ is_active: false })
      .eq('id', id)
      .eq('org_id', org.id);
    if (error) toast.error(error.message);
    else {
      toast.success('Structure deleted');
      if (selectedId === id) {
        setEditing(false);
        setSelectedId(null);
      }
      fetchStructures();
    }
  };

  // ── Component row operations ────────────────────────────────
  const addComponent = (preset?: Partial<ComponentRow>) => {
    setComponents((prev) => [
      ...prev,
      {
        name: preset?.name || '',
        type: preset?.type || 'earning',
        calculation_type: preset?.calculation_type || 'fixed',
        value: preset?.value ?? 0,
        is_taxable: preset?.is_taxable ?? true,
      },
    ]);
  };

  const updateComponent = (index: number, field: keyof ComponentRow, value: any) => {
    setComponents((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [field]: value } : c))
    );
  };

  const removeComponent = (index: number) => {
    setComponents((prev) => prev.filter((_, i) => i !== index));
  };

  const moveComponent = (from: number, to: number) => {
    if (to < 0 || to >= components.length) return;
    setComponents((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  // ── Save ────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!org) return;
    if (!structureName.trim()) {
      toast.error('Structure name is required');
      return;
    }
    setSaving(true);

    const structureData: any = {
      name: structureName.trim(),
      description: description.trim() || null,
      is_active: true,
    };
    if (selectedId) structureData.id = selectedId;

    // Upsert structure
    const { data: saved, error } = await supabase
      .from('salary_structures')
      .upsert({ org_id: org.id, ...structureData })
      .select()
      .single();

    if (error) {
      toast.error(error.message);
      setSaving(false);
      return;
    }

    // Replace components
    await supabase
      .from('salary_components')
      .delete()
      .eq('structure_id', saved.id)
      .eq('org_id', org.id);

    if (components.length > 0) {
      const { error: compError } = await supabase.from('salary_components').insert(
        components.map((c, i) => ({
          org_id: org.id,
          structure_id: saved.id,
          name: c.name,
          type: c.type,
          calculation_type: c.calculation_type,
          value: c.value,
          is_taxable: c.is_taxable,
          display_order: i + 1,
        }))
      );
      if (compError) {
        toast.error(compError.message);
        setSaving(false);
        return;
      }
    }

    toast.success('Salary structure saved!');
    setSelectedId(saved.id);
    setSaving(false);
    fetchStructures();
  };

  // ── CTC Preview ─────────────────────────────────────────────
  const preview = useMemo(() => {
    return calculateSalaryBreakdown(sampleCTC);
  }, [sampleCTC]);

  // ── Render ──────────────────────────────────────────────────
  return (
    <div className="flex gap-6 min-h-[600px]">
      {/* LEFT PANEL: Structure List */}
      <div className="w-[40%] shrink-0 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-foreground">Salary Structures</h3>
          <Button size="sm" onClick={handleCreateNew}>
            <Plus className="mr-1.5 h-4 w-4" />
            Create New
          </Button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : structures.length === 0 ? (
          <Card className="flex flex-col items-center justify-center p-8 text-center">
            <FileText className="h-10 w-10 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">No salary structures yet</p>
            <Button variant="link" size="sm" onClick={handleCreateNew}>
              Create your first structure
            </Button>
          </Card>
        ) : (
          <div className="space-y-2">
            {structures.map((s) => (
              <Card
                key={s.id}
                className={cn(
                  'cursor-pointer p-4 transition-all hover:shadow-md',
                  selectedId === s.id && 'ring-2 ring-primary'
                )}
                onClick={() => handleSelect(s)}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-foreground">{s.name}</p>
                    {s.description && (
                      <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                        {s.description}
                      </p>
                    )}
                    <Badge variant="secondary" className="mt-2 text-xs">
                      {s.components?.length || 0} components
                    </Badge>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelect(s);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDuplicate(s);
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(s.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* RIGHT PANEL: Editor */}
      <div className="flex-1 space-y-4">
        {!editing ? (
          <Card className="flex h-full items-center justify-center p-12">
            <div className="text-center">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-3 text-sm text-muted-foreground">
                Select a structure to edit or create a new one
              </p>
            </div>
          </Card>
        ) : (
          <>
            {/* Header */}
            <Card className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1 space-y-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Structure Name *</label>
                    <Input
                      value={structureName}
                      onChange={(e) => setStructureName(e.target.value)}
                      placeholder="e.g. Standard Full-Time"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Description</label>
                    <Textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Optional description..."
                      className="mt-1"
                      rows={2}
                    />
                  </div>
                </div>
                <div className="ml-4 flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditing(false)}>
                    <X className="mr-1.5 h-3.5 w-3.5" />
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleSave} disabled={saving}>
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                    {saving ? 'Saving...' : 'Save'}
                  </Button>
                </div>
              </div>
            </Card>

            {/* Quick-add presets */}
            <Card className="p-3">
              <p className="mb-2 text-xs font-medium text-muted-foreground">Quick Add Presets</p>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(PRESETS).map(([key, preset]) => (
                  <Button
                    key={key}
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => addComponent(preset)}
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    {key}
                  </Button>
                ))}
              </div>
            </Card>

            {/* Component Table */}
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="px-2 py-2.5 text-left font-medium text-muted-foreground w-8">#</th>
                      <th className="px-2 py-2.5 text-left font-medium text-muted-foreground">Component</th>
                      <th className="px-2 py-2.5 text-left font-medium text-muted-foreground w-28">Type</th>
                      <th className="px-2 py-2.5 text-left font-medium text-muted-foreground w-36">Calculation</th>
                      <th className="px-2 py-2.5 text-left font-medium text-muted-foreground w-24">Value</th>
                      <th className="px-2 py-2.5 text-center font-medium text-muted-foreground w-16">Taxable</th>
                      <th className="px-2 py-2.5 text-center font-medium text-muted-foreground w-20">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {components.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                          No components yet. Use presets above or add manually.
                        </td>
                      </tr>
                    ) : (
                      components.map((comp, idx) => (
                        <tr key={idx} className="border-b border-border last:border-0 hover:bg-muted/30">
                          <td className="px-2 py-2">
                            <div className="flex items-center gap-1">
                              <button
                                className="cursor-grab text-muted-foreground hover:text-foreground"
                                onMouseDown={() => {}}
                                title="Drag to reorder"
                              >
                                <GripVertical className="h-3.5 w-3.5" />
                              </button>
                              <span className="text-xs text-muted-foreground">{idx + 1}</span>
                            </div>
                          </td>
                          <td className="px-2 py-2">
                            <Input
                              value={comp.name}
                              onChange={(e) => updateComponent(idx, 'name', e.target.value)}
                              className="h-8 text-sm"
                              placeholder="Component name"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <Select
                              value={comp.type}
                              onValueChange={(v) => updateComponent(idx, 'type', v)}
                            >
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="earning">Earning</SelectItem>
                                <SelectItem value="deduction">Deduction</SelectItem>
                                <SelectItem value="employer_contribution">Employer</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="px-2 py-2">
                            <Select
                              value={comp.calculation_type}
                              onValueChange={(v) => updateComponent(idx, 'calculation_type', v)}
                            >
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="fixed">Fixed Amount</SelectItem>
                                <SelectItem value="percentage_of_basic">% of Basic</SelectItem>
                                <SelectItem value="percentage_of_ctc">% of CTC</SelectItem>
                                <SelectItem value="percentage_of_gross">% of Gross</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="px-2 py-2">
                            <Input
                              type="number"
                              value={comp.value}
                              onChange={(e) => updateComponent(idx, 'value', parseFloat(e.target.value) || 0)}
                              className="h-8 text-sm"
                            />
                          </td>
                          <td className="px-2 py-2 text-center">
                            <Switch
                              checked={comp.is_taxable}
                              onCheckedChange={(v) => updateComponent(idx, 'is_taxable', v)}
                            />
                          </td>
                          <td className="px-2 py-2 text-center">
                            <div className="flex justify-center gap-0.5">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => moveComponent(idx, idx - 1)}
                                disabled={idx === 0}
                              >
                                ↑
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => moveComponent(idx, idx + 1)}
                                disabled={idx === components.length - 1}
                              >
                                ↓
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive hover:text-destructive"
                                onClick={() => removeComponent(idx)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-border p-3">
                <Button variant="outline" size="sm" onClick={() => addComponent()}>
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  Add Component
                </Button>
              </div>
            </Card>

            {/* CTC Preview */}
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-foreground">Live CTC Preview</h4>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-muted-foreground">Sample Annual CTC:</label>
                  <Input
                    type="number"
                    value={sampleCTC}
                    onChange={(e) => setSampleCTC(parseInt(e.target.value) || 0)}
                    className="h-8 w-40 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 text-sm">
                {/* Earnings */}
                <div className="space-y-2">
                  <p className="font-medium text-success">Earnings</p>
                  <div className="space-y-1.5 text-muted-foreground">
                    <div className="flex justify-between">
                      <span>Gross Salary</span>
                      <span className="font-medium text-foreground">{formatINR(preview.gross_salary)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span>Basic (40%)</span>
                      <span>{formatINR(preview.basic)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span>HRA (40% of Basic)</span>
                      <span>{formatINR(preview.hra)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span>Special Allowance</span>
                      <span>{formatINR(preview.special_allowance)}</span>
                    </div>
                  </div>
                </div>

                {/* Deductions */}
                <div className="space-y-2">
                  <p className="font-medium text-destructive">Deductions</p>
                  <div className="space-y-1.5 text-muted-foreground">
                    <div className="flex justify-between text-xs">
                      <span>PF (Employee)</span>
                      <span>{formatINR(preview.pf_employee)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span>ESIC</span>
                      <span>
                        {formatINR(preview.esic_employee)}
                        {preview.esic_employee === 0 && (
                          <span className="ml-1 text-muted-foreground/60">(gross &gt; ₹21k)</span>
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span>TDS</span>
                      <span>{formatINR(preview.tds_monthly)}</span>
                    </div>
                    <div className="flex justify-between border-t border-border pt-1">
                      <span>Total Deductions</span>
                      <span className="font-medium text-foreground">{formatINR(preview.total_deductions)}</span>
                    </div>
                  </div>
                </div>

                {/* Net & Employer */}
                <div className="space-y-2">
                  <p className="font-medium text-primary">Net & Employer Cost</p>
                  <div className="space-y-1.5 text-muted-foreground">
                    <div className="flex justify-between">
                      <span className="font-medium">Net Salary</span>
                      <span className="font-bold text-foreground text-base">{formatINR(preview.net_salary)}</span>
                    </div>
                    <div className="flex justify-between text-xs border-t border-border pt-1">
                      <span>PF (Employer)</span>
                      <span>{formatINR(preview.pf_employer)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span>ESIC (Employer)</span>
                      <span>{formatINR(preview.esic_employer)}</span>
                    </div>
                    <div className="flex justify-between border-t border-border pt-1">
                      <span className="font-medium">Total CTC</span>
                      <span className="font-semibold text-foreground">{formatINR(preview.total_ctc)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default SalaryStructureBuilder;
