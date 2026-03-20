import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Pin, Paperclip, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import type { Announcement } from '@/types';

const typeIcons: Record<string, string> = {
  general: '📢', policy: '📋', event: '🎉', urgent: '🚨', birthday: '🎂', work_anniversary: '🏆',
};

interface Props {
  announcement: Announcement | null;
  open: boolean;
  onClose: () => void;
  isHR: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}

const AnnouncementDetailSheet: React.FC<Props> = ({ announcement, open, onClose, isHR, onEdit, onDelete }) => {
  if (!announcement) return null;

  const creatorName = announcement.creator
    ? `${announcement.creator.first_name} ${announcement.creator.last_name}`
    : 'System';

  const audienceLabel = announcement.audience === 'all'
    ? 'All employees'
    : announcement.audience === 'department'
      ? `${announcement.department?.name || 'Unknown'} department`
      : announcement.audience === 'designation'
        ? `${announcement.designation?.title || 'Unknown'} designation`
        : 'Individual employee';

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="secondary" className="text-xs">
              {typeIcons[announcement.type]} {announcement.type.replace('_', ' ')}
            </Badge>
            {announcement.is_pinned && (
              <Badge variant="outline" className="text-xs text-warning border-warning/30">
                <Pin className="h-3 w-3 mr-1" /> Pinned
              </Badge>
            )}
          </div>
          <SheetTitle className="text-xl text-left">{announcement.title}</SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          {/* Body with line breaks */}
          <div className="whitespace-pre-wrap text-sm text-foreground leading-relaxed">
            {announcement.body}
          </div>

          {/* Attachment */}
          {announcement.attachment_url && (
            <a
              href={announcement.attachment_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              <Paperclip className="h-4 w-4" /> Download attachment
            </a>
          )}

          {/* Meta */}
          <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
            <p>Posted by <span className="font-medium text-foreground">{creatorName}</span></p>
            <p>{format(new Date(announcement.published_at), 'PPP p')}</p>
            <p>Visible to: {audienceLabel}</p>
            {announcement.expires_at && (
              <p>Expires: {format(new Date(announcement.expires_at), 'PPP')}</p>
            )}
          </div>

          {/* HR actions */}
          {isHR && (
            <div className="flex gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={onEdit}>
                <Pencil className="h-4 w-4 mr-1" /> Edit
              </Button>
              <Button variant="outline" size="sm" className="text-destructive" onClick={onDelete}>
                <Trash2 className="h-4 w-4 mr-1" /> Delete
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default AnnouncementDetailSheet;
