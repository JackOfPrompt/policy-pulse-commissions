import React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const statusConfig: Record<string, { label: string; className: string }> = {
  pending:   { label: 'Pending',   className: 'bg-amber-100 text-amber-700 border-amber-200' },
  approved:  { label: 'Approved',  className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  rejected:  { label: 'Rejected',  className: 'bg-red-100 text-red-700 border-red-200' },
  cancelled: { label: 'Cancelled', className: 'bg-gray-100 text-gray-500 border-gray-200' },
  withdrawn: { label: 'Withdrawn', className: 'bg-gray-100 text-gray-500 border-gray-200' },
};

interface LeaveStatusBadgeProps {
  status: string;
}

const LeaveStatusBadge: React.FC<LeaveStatusBadgeProps> = ({ status }) => {
  const config = statusConfig[status] || { label: status, className: 'bg-gray-100 text-gray-500' };
  return (
    <Badge variant="outline" className={cn('text-xs capitalize', config.className)}>
      {config.label}
    </Badge>
  );
};

export default LeaveStatusBadge;
