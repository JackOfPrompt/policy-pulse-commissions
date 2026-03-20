import React from 'react';
import { Pin, Paperclip, Pencil, Trash2, PinOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';
import type { Announcement } from '@/types';

const typeBadgeColors: Record<string, string> = {
  general: 'bg-muted text-muted-foreground',
  policy: 'bg-blue-100 text-blue-700',
  event: 'bg-purple-100 text-purple-700',
  urgent: 'bg-red-100 text-red-700',
  birthday: 'bg-pink-100 text-pink-700',
  work_anniversary: 'bg-amber-100 text-amber-700',
};

const typeIcons: Record<string, string> = {
  general: '📢',
  policy: '📋',
  event: '🎉',
  urgent: '🚨',
  birthday: '🎂',
  work_anniversary: '🏆',
};

interface Props {
  announcement: Announcement;
  isHR: boolean;
  onClick: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onTogglePin?: () => void;
}

const AnnouncementCard: React.FC<Props> = ({
  announcement,
  isHR,
  onClick,
  onEdit,
  onDelete,
  onTogglePin,
}) => {
  const isUnread = announcement.is_read === false;
  const creatorName = announcement.creator
    ? `${announcement.creator.first_name} ${announcement.creator.last_name}`
    : 'System';
  const creatorInitials = announcement.creator
    ? `${announcement.creator.first_name?.[0] || ''}${announcement.creator.last_name?.[0] || ''}`
    : 'S';

  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative cursor-pointer rounded-lg border bg-card p-4 transition-all hover:shadow-md',
        isUnread ? 'border-l-4 border-l-primary border-t-border border-r-border border-b-border' : 'border-border'
      )}
    >
      {/* Pinned badge */}
      {announcement.is_pinned && (
        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-xs font-medium text-warning">
          <Pin className="h-3 w-3" /> Pinned
        </div>
      )}

      {/* Type badge */}
      <div className="mb-2 flex items-center gap-2">
        <Badge variant="secondary" className={cn('text-xs', typeBadgeColors[announcement.type])}>
          {typeIcons[announcement.type]} {announcement.type.replace('_', ' ')}
        </Badge>
      </div>

      {/* Title */}
      <h3 className={cn(
        'text-base font-semibold',
        isUnread ? 'text-primary' : 'text-foreground'
      )}>
        {announcement.title}
      </h3>

      {/* Body preview */}
      <p className="mt-1.5 text-sm text-muted-foreground line-clamp-3">
        {announcement.body}
      </p>

      {/* Attachment */}
      {announcement.attachment_url && (
        <div className="mt-2 flex items-center gap-1 text-xs text-primary">
          <Paperclip className="h-3 w-3" /> View attachment
        </div>
      )}

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Avatar className="h-5 w-5">
            <AvatarFallback className="bg-primary/10 text-[10px] text-primary">
              {creatorInitials}
            </AvatarFallback>
          </Avatar>
          <span>{creatorName}</span>
          <span>·</span>
          <span>{formatDistanceToNow(new Date(announcement.published_at), { addSuffix: true })}</span>
        </div>

        {/* HR actions */}
        {isHR && (
          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100"
            onClick={e => e.stopPropagation()}>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onTogglePin}>
              {announcement.is_pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onEdit}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={onDelete}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnnouncementCard;
