import React from 'react';
import { cn } from '@/lib/utils';

type StatusVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface StatusBadgeProps {
  status: string;
  variant?: StatusVariant;
  className?: string;
}

const variantMap: Record<string, StatusVariant> = {
  active: 'success',
  approved: 'success',
  present: 'success',
  confirmed: 'success',
  trial: 'info',
  pending: 'warning',
  on_probation: 'warning',
  half_day: 'warning',
  late: 'warning',
  on_notice: 'warning',
  rejected: 'danger',
  terminated: 'danger',
  resigned: 'danger',
  absconded: 'danger',
  absent: 'danger',
  cancelled: 'neutral',
  withdrawn: 'neutral',
  suspended: 'danger',
};

const variantStyles: Record<StatusVariant, string> = {
  success: 'bg-success/10 text-success border-success/20',
  warning: 'bg-warning/10 text-warning border-warning/20',
  danger: 'bg-destructive/10 text-destructive border-destructive/20',
  info: 'bg-secondary/10 text-secondary border-secondary/20',
  neutral: 'bg-muted text-muted-foreground border-border',
};

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, variant, className }) => {
  const resolvedVariant = variant ?? variantMap[status] ?? 'neutral';
  const label = status.replace(/_/g, ' ');

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize',
        variantStyles[resolvedVariant],
        className
      )}
    >
      {label}
    </span>
  );
};

export default StatusBadge;
