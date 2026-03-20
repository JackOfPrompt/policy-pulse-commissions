import React, { useState } from 'react';
import { format, parseISO, formatDistanceToNow } from 'date-fns';
import { CalendarDays, Check, X as XIcon, FileText } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import type { LeaveRequest } from '@/types';

interface LeaveRequestCardProps {
  request: LeaveRequest;
  viewMode: 'employee' | 'hr';
  onApprove?: (id: string) => void;
  onReject?: (id: string, note: string) => void;
  onCancel?: (id: string) => void;
  onWithdraw?: (id: string) => void;
  isSelected?: boolean;
  onSelectToggle?: () => void;
}

const statusBorderColor: Record<string, string> = {
  pending: 'border-l-4 border-l-warning',
  approved: 'border-l-4 border-l-success',
  rejected: 'border-l-4 border-l-destructive',
  cancelled: 'border-l-4 border-l-border',
  withdrawn: 'border-l-4 border-l-border',
};

const statusBadgeStyle: Record<string, string> = {
  pending: 'bg-warning/10 text-warning border-warning/20',
  approved: 'bg-success/10 text-success border-success/20',
  rejected: 'bg-destructive/10 text-destructive border-destructive/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
  withdrawn: 'bg-muted text-muted-foreground border-border',
};

const LeaveRequestCard: React.FC<LeaveRequestCardProps> = ({
  request,
  viewMode,
  onApprove,
  onReject,
  onCancel,
  onWithdraw,
  isSelected,
  onSelectToggle,
}) => {
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [rejectNote, setRejectNote] = useState('');

  const emp = (request as any).employee;
  const lt = (request as any).leave_type;
  const actionedBy = (request as any).actioned_by_employee;

  const empName = emp ? `${emp.first_name} ${emp.last_name}` : '—';
  const empCode = emp?.employee_code || '';
  const initials = emp ? `${emp.first_name[0]}${emp.last_name[0]}` : '??';

  const status = request.status || 'pending';

  return (
    <div
      className={cn(
        'rounded-xl border bg-card shadow-sm transition-colors',
        statusBorderColor[status] || 'border-l-4 border-l-border'
      )}
    >
      <div className="p-4 space-y-3">
        {/* Row 1 — Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {viewMode === 'hr' && onSelectToggle && (
              <Checkbox checked={isSelected} onCheckedChange={onSelectToggle} />
            )}
            <Avatar className="h-9 w-9">
              <AvatarFallback className="text-xs bg-primary/10 text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium text-foreground">{empName}</p>
              {empCode && <p className="text-[11px] text-muted-foreground">{empCode}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={cn('text-[10px] capitalize', statusBadgeStyle[status])}>
              {status}
            </Badge>
            {lt?.code && (
              <Badge className="bg-primary text-primary-foreground text-[10px] px-1.5">
                {lt.code}
              </Badge>
            )}
          </div>
        </div>

        {/* Row 2 — Date range */}
        <div className="flex flex-wrap items-center gap-2 text-sm text-foreground">
          <CalendarDays className="h-4 w-4 text-muted-foreground" />
          <span>
            {format(parseISO(request.from_date), 'dd MMM yyyy')} → {format(parseISO(request.to_date), 'dd MMM yyyy')}
          </span>
          <Badge variant="secondary" className="text-[10px]">
            {request.days_requested} day{request.days_requested !== 1 ? 's' : ''}
          </Badge>
          {request.half_day_session && (
            <span className="text-xs text-muted-foreground">({request.half_day_session === 'morning' ? 'Morning' : 'Afternoon'})</span>
          )}
          {request.sandwich_rule_applied && request.sandwich_days_added > 0 && (
            <Badge variant="outline" className="text-[10px] border-warning/30 text-warning bg-warning/10">
              incl. {request.sandwich_days_added} sandwich day(s)
            </Badge>
          )}
        </div>

        {/* Row 3 — Reason */}
        <p className="text-sm text-muted-foreground line-clamp-2">
          {request.reason || <span className="italic">Not specified</span>}
        </p>
        {request.document_url && (
          <a
            href={request.document_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
          >
            <FileText className="h-3 w-3" /> View Document
          </a>
        )}

        {/* Row 4 — Applied info */}
        {request.applied_on && (
          <p className="text-xs text-muted-foreground">
            Applied {formatDistanceToNow(parseISO(request.applied_on), { addSuffix: true })}
          </p>
        )}

        {/* Row 5 — Actioned info */}
        {status === 'approved' && actionedBy && (
          <p className="text-xs text-success">
            ✓ Approved by {actionedBy.first_name} {actionedBy.last_name}
            {request.actioned_on && ` on ${format(parseISO(request.actioned_on), 'dd MMM')}`}
          </p>
        )}
        {status === 'rejected' && (
          <p className="text-xs text-destructive">
            ✗ Rejected{actionedBy ? ` by ${actionedBy.first_name} ${actionedBy.last_name}` : ''}
            {request.rejection_note ? `: ${request.rejection_note}` : ''}
          </p>
        )}

        {/* Row 6 — Actions */}
        {viewMode === 'employee' && status === 'pending' && onCancel && (
          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onCancel(request.id)}>
            Cancel Request
          </Button>
        )}
        {viewMode === 'employee' && status === 'approved' && onWithdraw && (
          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onWithdraw(request.id)}>
            Withdraw
          </Button>
        )}

        {viewMode === 'hr' && status === 'pending' && !showRejectInput && (
          <div className="flex gap-2">
            {onApprove && (
              <Button size="sm" onClick={() => onApprove(request.id)}>
                <Check className="mr-1 h-3.5 w-3.5" /> Approve
              </Button>
            )}
            {onReject && (
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive"
                onClick={() => setShowRejectInput(true)}
              >
                <XIcon className="mr-1 h-3.5 w-3.5" /> Reject
              </Button>
            )}
          </div>
        )}

        {/* Inline rejection */}
        {showRejectInput && (
          <div className="mt-1 space-y-2">
            <Textarea
              placeholder="Reason for rejection (required)"
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              rows={2}
            />
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowRejectInput(false);
                  setRejectNote('');
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={!rejectNote.trim()}
                onClick={() => {
                  onReject?.(request.id, rejectNote);
                  setShowRejectInput(false);
                  setRejectNote('');
                }}
              >
                Confirm Reject
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeaveRequestCard;
