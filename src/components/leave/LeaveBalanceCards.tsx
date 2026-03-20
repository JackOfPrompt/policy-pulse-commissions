import React, { useState, useEffect } from 'react';
import { useLeave } from '@/hooks/useLeave';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { LeaveBalance } from '@/types';

interface LeaveBalanceCardsProps {
  employeeId: string;
  year?: number;
  compact?: boolean;
}

const LeaveBalanceCards: React.FC<LeaveBalanceCardsProps> = ({
  employeeId,
  year,
  compact = false,
}) => {
  const leave = useLeave();
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!employeeId) return;
    setIsLoading(true);
    leave
      .getLeaveBalances(employeeId, year || new Date().getFullYear())
      .then((data) => setBalances(data))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [employeeId, year]);

  if (isLoading) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={cn('shrink-0 rounded-xl border border-border p-4', compact ? 'w-32' : 'w-44')}>
            <Skeleton className="h-4 w-20 mb-2" />
            <Skeleton className="h-16 w-16 rounded-full mx-auto mb-2" />
            <Skeleton className="h-3 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (balances.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No leave balances found for this year
      </p>
    );
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-2">
      {balances.map((bal) => {
        const lt = bal.leave_type;
        const allocated = bal.allocated || 0;
        const used = bal.used || 0;
        const balance = bal.balance ?? 0;
        const isZero = balance <= 0;

        const radius = compact ? 20 : 28;
        const circumference = 2 * Math.PI * radius;
        const usedPercent = allocated > 0 ? used / allocated : 0;
        const strokeDashoffset = circumference - usedPercent * circumference;

        const ringColor =
          isZero
            ? 'hsl(var(--destructive))'
            : balance / allocated > 0.5
            ? 'hsl(var(--success))'
            : balance / allocated > 0.25
            ? 'hsl(var(--warning))'
            : 'hsl(var(--destructive))';

        const svgSize = compact ? 48 : 64;

        return (
          <div
            key={bal.id}
            className={cn(
              'shrink-0 rounded-xl border p-4 shadow-sm transition-colors',
              compact ? 'w-32' : 'w-44',
              isZero
                ? 'border-destructive/30 bg-destructive/5'
                : 'border-border bg-card'
            )}
          >
            {/* Top section */}
            <div className="flex items-start justify-between gap-1">
              <span
                className={cn(
                  'font-semibold text-foreground',
                  compact ? 'text-xs' : 'text-sm'
                )}
              >
                {lt?.name || 'Unknown'}
              </span>
              <Badge
                className="shrink-0 bg-primary text-primary-foreground text-[10px] px-1.5 py-0"
              >
                {lt?.code || '—'}
              </Badge>
            </div>

            {!compact && (
              <div className="mt-1">
                <Badge
                  variant="outline"
                  className={cn(
                    'text-[10px] px-1.5 py-0',
                    lt?.is_paid
                      ? 'border-success/30 text-success'
                      : 'border-border text-muted-foreground'
                  )}
                >
                  {lt?.is_paid ? 'Paid' : 'Unpaid'}
                </Badge>
              </div>
            )}

            {/* SVG progress ring */}
            <div className="flex justify-center my-3">
              <svg width={svgSize} height={svgSize} className="transform -rotate-90">
                <circle
                  cx={svgSize / 2}
                  cy={svgSize / 2}
                  r={radius}
                  fill="none"
                  stroke="hsl(var(--border))"
                  strokeWidth={compact ? 3 : 4}
                />
                <circle
                  cx={svgSize / 2}
                  cy={svgSize / 2}
                  r={radius}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth={compact ? 3 : 4}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center" style={{ width: svgSize, height: svgSize }}>
                <span
                  className={cn(
                    'font-bold',
                    compact ? 'text-sm' : 'text-lg',
                    isZero ? 'text-destructive' : 'text-foreground'
                  )}
                >
                  {balance}
                </span>
                {!compact && (
                  <span className="text-[9px] text-muted-foreground">days left</span>
                )}
              </div>
            </div>

            {/* Bottom stats */}
            {!compact && (
              <>
                <div className="grid grid-cols-3 text-center gap-1">
                  <div>
                    <p className="text-[10px] text-muted-foreground">Allocated</p>
                    <p className="text-sm font-medium text-foreground">{allocated}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">Used</p>
                    <p className="text-sm font-medium text-foreground">{used}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">Balance</p>
                    <p className={cn('text-sm font-medium', isZero ? 'text-destructive' : 'text-foreground')}>
                      {balance}
                    </p>
                  </div>
                </div>

                {balance <= 1 && balance > 0 && (
                  <p className="mt-2 text-center text-[10px] font-medium text-destructive">
                    ⚠ Low balance
                  </p>
                )}
                {isZero && (
                  <p className="mt-2 text-center text-[10px] text-destructive">
                    Apply LOP
                  </p>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default LeaveBalanceCards;
