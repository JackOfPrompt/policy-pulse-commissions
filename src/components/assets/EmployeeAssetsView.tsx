import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Laptop, Smartphone, CreditCard, Car, Package, Check, ChevronDown, History } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAssets } from '@/hooks/useAssets';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import EmptyState from '@/components/shared/EmptyState';
import { toast } from 'sonner';
import { format } from 'date-fns';

const TYPE_ICONS: Record<string, React.ElementType> = {
  Laptop: Laptop, 'Mobile Phone': Smartphone, 'SIM Card': CreditCard,
  'Access Card': CreditCard, Vehicle: Car,
};

const CONDITION_COLORS: Record<string, string> = {
  new: 'bg-indigo-100 text-indigo-700',
  good: 'bg-green-100 text-green-700',
  fair: 'bg-amber-100 text-amber-700',
  damaged: 'bg-red-100 text-red-700',
};

const EmployeeAssetsView: React.FC = () => {
  const { orgUser } = useAuth();
  const { fetchAssignments, signAcknowledgement } = useAssets();
  const [activeAssets, setActiveAssets] = useState<any[]>([]);
  const [pastAssets, setPastAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);

  const load = async () => {
    if (!orgUser?.employee_id) return;
    setLoading(true);
    const all = await fetchAssignments({ employeeId: orgUser.employee_id });
    setActiveAssets(all.filter((a: any) => !a.returned_on));
    setPastAssets(all.filter((a: any) => a.returned_on));
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [orgUser?.employee_id]);

  const handleSign = async (assignmentId: string) => {
    const { error } = await signAcknowledgement(assignmentId);
    if (error) toast.error('Failed to sign');
    else { toast.success('Acknowledgement signed'); load(); }
  };

  if (loading) return <LoadingSpinner />;

  if (activeAssets.length === 0 && pastAssets.length === 0) {
    return <EmptyState icon={Package} title="No assets assigned to you yet" description="Assets assigned to you will appear here." />;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">My Assets</h2>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {activeAssets.map((a: any) => {
          const asset = a.asset;
          const typeName = asset?.asset_type?.name || '';
          const Icon = TYPE_ICONS[typeName] || Package;
          return (
            <Card key={a.id}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                    <Icon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm">{asset?.asset_code}</p>
                    <p className="text-xs text-muted-foreground">
                      {[asset?.brand, asset?.model].filter(Boolean).join(' ') || typeName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className={CONDITION_COLORS[a.condition_at_assign] || ''}>
                    {a.condition_at_assign || 'N/A'}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    Since {format(new Date(a.assigned_on), 'dd MMM yyyy')}
                  </span>
                </div>
                {a.acknowledgement_signed ? (
                  <div className="flex items-center gap-1.5 text-xs text-green-600">
                    <Check className="h-3.5 w-3.5" /> Acknowledged
                  </div>
                ) : (
                  <Button size="sm" onClick={() => handleSign(a.id)}>
                    Sign Acknowledgement
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {pastAssets.length > 0 && (
        <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="gap-2">
              <History className="h-4 w-4" />
              Past Assets ({pastAssets.length})
              <ChevronDown className={`h-4 w-4 transition-transform ${historyOpen ? 'rotate-180' : ''}`} />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="mt-3 space-y-2">
              {pastAssets.map((a: any) => {
                const asset = a.asset;
                return (
                  <div key={a.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                    <Package className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{asset?.asset_code} — {[asset?.brand, asset?.model].filter(Boolean).join(' ')}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(a.assigned_on), 'dd MMM yyyy')} → {format(new Date(a.returned_on), 'dd MMM yyyy')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
};

export default EmployeeAssetsView;
